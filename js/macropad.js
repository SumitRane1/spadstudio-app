// ═══ MACROPAD — talk to the device over USB (ZMK Studio RPC) ═══
//
// RULES (the firmware owns everything else):
//   - Only key positions 0-8 are written, only on content layers 0-3.
//   - FN (position 9), knob push (position 10), knob turn and the two
//     knob-mode layers (4-5) are NEVER written.
//   - All 4 content layers are always written; unused ones are sent blank,
//     so FN never lands on a layer with old keys.
//   - Blank = NONE (&none). Never TRANS: transparent falls through to the
//     Media layer underneath and runs its key.
//   - Layer names are not sent: set_layer_props hangs this firmware.

const Macropad = (() => {

  const KEYS = 9;
  const CONTENT_LAYERS = 4;

  let _statusListeners = [];
  let _busy = false;

  function isSupported() { return WebSerial.isSupported(); }
  function isConnected() { return WebSerial.isConnected(); }
  function isBusy() { return _busy; }

  function onStatus(fn) { _statusListeners.push(fn); }
  function _emit() { _statusListeners.forEach(fn => fn(isConnected())); }

  async function init() {
    if (!isSupported()) return;
    WebSerial.onDisconnect(() => _emit());
    // Plugging the macropad back in reconnects by itself (no popup)
    navigator.serial.addEventListener('connect', async () => {
      try { await WebSerial.reconnectSilently(); } catch (e) { /* ignore */ }
      _emit();
    });
    try { await WebSerial.reconnectSilently(); } catch (e) { /* not paired yet */ }
    _emit();
  }

  async function connect() {
    await StudioRpc.connect();   // shows the browser's device picker the first time
    _emit();
  }

  function _blankToNone(keys) {
    return keys.map(k => (!k || String(k).trim().toUpperCase() === 'TRANS') ? 'NONE' : k);
  }

  function _checkLayout(liveKeymap) {
    const live = liveKeymap.layers || [];
    const knob = live.slice(CONTENT_LAYERS, CONTENT_LAYERS + 2);
    if (live.length < CONTENT_LAYERS + 2 || !knob.every(l => (l.name || '').toUpperCase().includes('KNOB'))) {
      throw new Error('Your macropad has older firmware. Open Help → "Update macropad firmware" first.');
    }
  }

  // Send the whole setup and save it on the macropad.
  // onProgress(percent, text)
  async function save(layers, onProgress = () => {}) {
    if (_busy) return;
    _busy = true;
    try {
      onProgress(5, 'Connecting…');
      await connect();

      onProgress(15, 'Reading macropad…');
      await StudioRpc.loadAllBehaviors();
      const liveKeymap = await StudioRpc.getKeymap();
      _checkLayout(liveKeymap);

      // Check every key before writing anything
      const prepared = [];
      for (let li = 0; li < CONTENT_LAYERS; li++) {
        const layer = layers[li] || { name: `Layer ${li + 1}`, keys: [] };
        const keys = _blankToNone((layer.keys || []).slice(0, KEYS));
        while (keys.length < KEYS) keys.push('NONE');
        const { bindings, unsupported } = ZmkStringTranslator.translateLayer(keys, liveKeymap.layers);
        if (unsupported.length) {
          const u = unsupported[0];
          throw new Error(`Key ${u.index + 1} on "${layer.name}" can't be sent. Please pick another action for it.`);
        }
        prepared.push({ name: layer.name, used: !!layers[li], bindings });
      }

      for (let li = 0; li < CONTENT_LAYERS; li++) {
        const { name, used, bindings } = prepared[li];
        onProgress(25 + Math.round(li * 15), used ? `Sending "${name}"…` : `Clearing unused layer ${li + 1}…`);
        const layerId = liveKeymap.layers[li].id;
        for (let ki = 0; ki < KEYS; ki++) {
          await StudioRpc.setKeyBinding(layerId, ki, bindings[ki]);   // positions 0-8 only
        }
      }

      onProgress(90, 'Saving on the macropad…');
      const result = await StudioRpc.saveChanges();
      if (!result || !result.ok) throw new Error('The macropad could not save. Unplug it, plug it back in, and try again.');

      onProgress(100, 'Saved');
    } finally {
      _busy = false;
      _emit();
    }
  }

  // ── Firmware update: copy a .uf2 file onto the NICENANO drive ──
  // (The bootloader is a USB drive; browsers can't use WebUSB for it.)
  async function installFirmware(file) {
    if (!('showDirectoryPicker' in window)) throw new Error('Please use Chrome or Edge for this.');
    const bytes = await file.arrayBuffer();
    const view = new DataView(bytes);
    if (bytes.byteLength < 512 || view.getUint32(0, true) !== 0x0A324655 || view.getUint32(4, true) !== 0x9E5D5157) {
      throw new Error('That is not a .uf2 firmware file.');
    }
    let dir;
    try {
      dir = await window.showDirectoryPicker({ mode: 'readwrite' });
    } catch (e) {
      if (e.name === 'AbortError') throw new Error('Cancelled.');
      throw e;
    }
    if (!/NICENANO|BOOT/i.test(dir.name) &&
        !confirm(`"${dir.name}" doesn't look like the NICENANO drive. Copy the firmware there anyway?`)) {
      throw new Error('Cancelled.');
    }
    const handle = await dir.getFileHandle(file.name.endsWith('.uf2') ? file.name : 'firmware.uf2', { create: true });
    const writable = await handle.createWritable();
    await writable.write(bytes);
    try {
      await writable.close();
    } catch (e) {
      // The board reboots as soon as it has the file, so the drive vanishes
      // and closing can fail (Windows 0x800703EE). That means it worked.
    }
  }

  return { init, isSupported, isConnected, isBusy, onStatus, connect, save, installFirmware };
})();

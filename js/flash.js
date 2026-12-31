// ═══ FLASH — Step 4: "Send to Device" (auto live-push or compile fallback) ═══
//
// ═══ FIX HISTORY ═══
// Fix (2026-08-24, translator gaps): added C_SLEEP etc. to keycodeTranslator.js
//   / zmkStringTranslator.js, and console.table() logging of exactly which
//   layer/key/code triggers a fallback.
//
// Fix (2026-08-24, THIS FILE — capacity check was comparing the wrong thing):
//   liveKeymap.available_layers is the REMAINING layer capacity (how many
//   MORE layers can still be added), not the total number of layer slots.
//   The old check `state.layers.length > liveKeymap.available_layers`
//   compared your desired layer count directly against leftover capacity,
//   which is wrong — a device that already has 4 pre-allocated layers in
//   use correctly reports available_layers = 0, and ANY keymap using all 4
//   existing layers would fail that check even though nothing new is being
//   added. Fixed to compare against TOTAL capacity (existing + available).
//   This was the actual cause of every "Send to Device" click going to the
//   3-5 min GitHub Actions rebuild, regardless of what was edited.


const Flash = (() => {

  let _isBusy       = false;
  let _uf2Buffer     = null;
  let _liveConnected = false;


  // ════════════════════════════════════════
  //  RENDER
  // ════════════════════════════════════════

  function render() {
    const container = document.getElementById('flash-content');
    if (!container) return;

    const serialOk = WebSerial.isSupported();
    _liveConnected = WebSerial.isConnected();

    container.innerHTML = `
      <div class="flash-panel">

        <div class="flash-connect-banner ${_liveConnected ? 'connected' : ''}">
          <div class="connected-banner">
            <span class="connected-dot"></span>
            <span>
              ${_liveConnected
                ? 'Device connected — changes send instantly'
                : 'Ready — plug in your macropad'}
            </span>
            <span class="badge badge-success" style="margin-left:auto;">⚡ sPadStudio</span>
          </div>
        </div>

        ${!serialOk ? `
        <div class="flash-mode-card" style="border-color:var(--color-warning);">
          <div class="flash-mode-title">⚠️ Browser not supported</div>
          <div class="flash-mode-desc">
            Sending changes to your device requires <strong>Chrome or Edge</strong>.
          </div>
        </div>
        ` : ''}

        <div class="flash-mode-card available">
          <div class="flash-mode-title">
            📤 Send to Device
            <span class="badge badge-success">Instant</span>
          </div>
          <div class="flash-mode-desc">
            Sends your 9 keys on each layer straight to the macropad.
            Changes apply in a few seconds. The FN key and the knob are
            built into the macropad and are never changed.
          </div>

          <div class="flash-instructions">
            <span>1.</span> Plug in your macropad normally — no reset needed<br>
            <span>2.</span> Click Send to Device<br>
            <span>3.</span> Select your macropad from the browser popup (first time only)
          </div>

          <div class="progress-wrap hidden" id="send-progress">
            <div class="progress-bar-wrap">
              <div class="progress-bar-fill" id="send-bar"></div>
            </div>
            <div class="progress-step-label" id="send-step">Waiting…</div>
          </div>

          <div class="flash-btn-row">
            <button class="btn btn-primary btn-lg btn-full" id="btn-send-to-device" ${!serialOk ? 'disabled' : ''}>
              📤 Send to Device
            </button>
            <button class="btn btn-ghost btn-lg hidden" id="btn-cancel-send" title="Cancel">
              ✕ Cancel
            </button>
          </div>
        </div>

        <details class="flash-mode-card">
          <summary style="cursor:pointer; font-weight:600;">
            🔧 First-time device setup (advanced)
          </summary>
          <div class="flash-mode-desc" style="margin-top:var(--space-3);">
            Only needed once, when setting up a brand-new macropad that doesn't
            yet have Studio-enabled firmware installed. This is the ONLY step
            that requires bootloader mode. After this, always use
            <strong>Send to Device</strong> above — you'll never need to
            double-tap reset again.
          </div>

          <div class="flash-instructions">
            <span>1.</span> Double-tap reset on your macropad (enters bootloader mode)<br>
            <span>2.</span> A drive called NICENANO appears on your PC<br>
            <span>3.</span> Click Install Base Firmware and choose the NICENANO drive — Chrome / Edge only
          </div>

          <div class="progress-wrap hidden" id="instant-progress">
            <div class="progress-bar-wrap">
              <div class="progress-bar-fill" id="instant-bar"></div>
            </div>
            <div class="progress-step-label" id="instant-step">Preparing…</div>
          </div>

          <button class="btn btn-ghost btn-lg btn-full" id="btn-instant-flash" ${!('showDirectoryPicker' in window) ? 'disabled' : ''}>
            ⚡ Install Base Firmware
          </button>
        </details>

        <div class="flash-mode-card">
          <div class="flash-mode-title">📄 Export Config</div>
          <div class="flash-mode-desc">
            Download your full configuration as JSON or raw keymap file.
          </div>
          <div class="flash-btn-row">
            <button class="btn btn-ghost btn-full" id="btn-export-json">
              ↓ Download config.json
            </button>
            <button class="btn btn-ghost btn-full" id="btn-export-keymap">
              ↓ Download .keymap
            </button>
          </div>
        </div>

      </div>
    `;

    _bindEvents();
  }


  // ════════════════════════════════════════
  //  EVENTS
  // ════════════════════════════════════════

  function _bindEvents() {
    document.getElementById('btn-send-to-device')?.addEventListener('click', _onSendToDevice);
    document.getElementById('btn-instant-flash')?.addEventListener('click', _onInstantFlash);

    document.getElementById('btn-cancel-send')?.addEventListener('click', () => {
      GitHubFlash.cancel();
      _isBusy = false;
      App.showToast('Cancelled', 'warning');
      render();
    });

    document.getElementById('btn-export-json')?.addEventListener('click', () => {
      _downloadText(State.exportJSON(), 'spad-config.json', 'application/json');
      App.showToast('Config exported', 'success');
    });

    document.getElementById('btn-export-keymap')?.addEventListener('click', () => {
      const validation = KeymapGenerator.validate(State.get());
      if (!validation.valid) {
        App.showToast('Config has errors — fix before exporting', 'error');
        return;
      }
      const content = KeymapGenerator.generate(State.get());
      _downloadText(content, 'macropad.keymap', 'text/plain');
      App.showToast('.keymap exported', 'success');
    });
  }


  // ════════════════════════════════════════
  //  SEND TO DEVICE
  // ════════════════════════════════════════

  async function _onSendToDevice() {
    if (_isBusy) return;
    _isBusy = true;

    const btn       = document.getElementById('btn-send-to-device');
    const cancelBtn = document.getElementById('btn-cancel-send');
    if (btn) btn.disabled = true;
    if (cancelBtn) cancelBtn.classList.remove('hidden');

    try {
      _setProgress(5, 'Connecting to device…');
      await StudioRpc.connect();
      _liveConnected = true;

      _setProgress(15, 'Loading device capabilities…');
      await StudioRpc.loadAllBehaviors((done, total) => {
        _setProgress(15 + Math.floor((done / total) * 10), `Loading behaviors… ${done}/${total}`);
      });
      const liveKeymap = await StudioRpc.getKeymap();

      _setProgress(25, 'Checking what changed…');
      const decision = _decideAction(State.get(), liveKeymap);

      if (decision.action === 'BLOCKED') {
        throw new Error(decision.reason);
      }

      await _pushAllLayersLive(liveKeymap);

      _setProgress(90, 'Saving to device flash…');
      const saveResult = await StudioRpc.saveChanges();
      if (!saveResult.ok) {
        throw new Error('Device rejected save: ' + JSON.stringify(saveResult.err));
      }

      _setProgress(100, '✅ Sent! Changes are live — no reflash needed.');
      App.showToast('Sent to device! ✅', 'success');
      State.set({ isDirty: false });

    } catch (err) {
      _setProgress(0, `❌ ${err.message}`);
      App.showToast(err.message, 'error');
    } finally {
      _isBusy = false;
      if (btn) btn.disabled = false;
      if (cancelBtn) cancelBtn.classList.add('hidden');
    }
  }

  // ═══ FIX (2026-12-31): keys-only live editing ═══
  // The macropad firmware owns the FN key (position 9), the knob push
  // (position 10), the knob turn (sensor bindings) and the two knob-mode
  // layers (VOLUME / BRIGHTNESS). sPadStudio must NEVER write any of them.
  // Before this fix, Send to Device copied every website layer onto the
  // device by position, including FN ("TO 0") and knob push ("C_PP"), and
  // could even overwrite the knob-mode layers. ZMK Studio saves those edits
  // to flash, so they survived reflashing. That caused the FN 0>1>0 loop and
  // the knob push playing/pausing media.
  //
  // Now: only key positions 0-8, only on the 4 content layers, and only if
  // the device runs the expected firmware layout.

  const EDITABLE_KEYS   = 9;   // positions 0-8
  const CONTENT_LAYERS  = 4;   // device layers 0-3
  const KNOB_LAYER_HINT = 'KNOB'; // device layers 4-5 are named "KNOB ..."

  // A blank key must do NOTHING. "TRANS" (transparent) would fall through
  // to the Media layer underneath and run its key, so every blank,
  // transparent or empty key is sent as NONE (&none).
  function _blankToNone(keys) {
    return keys.map(k => (!k || String(k).trim().toUpperCase() === 'TRANS') ? 'NONE' : k);
  }

  function _checkDeviceLayout(liveKeymap) {
    const live = liveKeymap.layers || [];
    if (live.length < CONTENT_LAYERS + 2) {
      return `Your macropad has ${live.length} layers, but this app needs ${CONTENT_LAYERS + 2}. ` +
             'Please install the latest macropad firmware first (see "First-time device setup").';
    }
    const knobLayers = live.slice(CONTENT_LAYERS, CONTENT_LAYERS + 2);
    if (!knobLayers.every(l => (l.name || '').toUpperCase().includes(KNOB_LAYER_HINT))) {
      return 'Your macropad firmware is an older version. ' +
             'Please install the latest macropad firmware first (see "First-time device setup").';
    }
    return null;
  }

  function _decideAction(state, liveKeymap) {
    const layoutError = _checkDeviceLayout(liveKeymap);
    if (layoutError) return { action: 'BLOCKED', reason: layoutError };

    if (state.layers.length > CONTENT_LAYERS) {
      return { action: 'BLOCKED', reason: `Only ${CONTENT_LAYERS} layers are supported. Please remove a layer.` };
    }

    const problems = [];
    state.layers.forEach(layer => {
      const keys = _blankToNone((layer.keys || []).slice(0, EDITABLE_KEYS));
      const { unsupported } = ZmkStringTranslator.translateLayer(keys, liveKeymap.layers);
      unsupported.forEach(u => problems.push({ layer: layer.name, position: `key ${u.index + 1}`, code: u.code }));
    });

    if (problems.length > 0) {
      console.warn('[Flash] Keys that cannot be sent live:');
      console.table(problems);
      const p = problems[0];
      return { action: 'BLOCKED', reason: `"${p.code}" on ${p.layer} (${p.position}) is not supported yet. Please pick another action for that key.` };
    }

    return { action: 'SAVE_ONLY' };
  }

  async function _pushAllLayersLive(liveKeymap) {
    const stateLayers = State.get().layers.slice(0, CONTENT_LAYERS);

    // ALWAYS write all 4 content layers. FN on the device always cycles
    // through 4 layers, so any layer the user didn't create is sent fully
    // blank (NONE). Otherwise it would keep old keys from the firmware
    // defaults or an earlier Send, and those would still run.
    for (let li = 0; li < CONTENT_LAYERS; li++) {
      const stateLayer = stateLayers[li] || { name: `Layer ${li + 1} (unused)`, keys: [] };
      const liveLayer  = liveKeymap.layers[li];   // content layers only (0-3)

      _setProgress(30 + Math.floor((li / CONTENT_LAYERS) * 55),
        stateLayers[li] ? `Sending layer "${stateLayer.name}"…` : `Clearing unused layer ${li + 1}…`);

      // Layer names are NOT sent to the device. Renaming a layer over RPC
      // (set_layer_props) hangs this firmware and the request times out.
      // The device keeps its own fixed layer names; names live in the website.

      const keys = _blankToNone((stateLayer.keys || []).slice(0, EDITABLE_KEYS));
      while (keys.length < EDITABLE_KEYS) keys.push('NONE');
      const { bindings } = ZmkStringTranslator.translateLayer(keys, liveKeymap.layers);

      // Positions 0-8 ONLY. Position 9 (FN) and 10 (knob push) belong to the firmware.
      for (let ki = 0; ki < EDITABLE_KEYS; ki++) {
        const res = await StudioRpc.setKeyBinding(liveLayer.id, ki, bindings[ki]);
        if (res && res !== 'SET_LAYER_BINDING_RESP_OK' && res !== 0) {
          console.warn('[Flash] set_layer_binding returned', res, 'for layer', li, 'key', ki);
        }
      }
    }
  }


  // ════════════════════════════════════════
  //  FIRST-TIME SETUP
  // ════════════════════════════════════════

  async function _onInstantFlash() {
    if (_isBusy) return;
    _isBusy = true;

    const btn = document.getElementById('btn-instant-flash');
    if (btn) btn.disabled = true;

    try {
      _setInstantProgress(10, 'Loading base firmware…');
      const uf2Buffer = await GitHubFlash.flashBase((pct, msg) => _setInstantProgress(pct, msg));

      // The nice!nano bootloader is a USB drive (NICENANO). Browsers can't
      // talk to USB drives over WebUSB, so we write the .uf2 file onto the
      // drive with the folder picker instead.
      _setInstantProgress(55, 'Choose the NICENANO drive in the popup…');
      await GitHubFlash.writeToDevice(uf2Buffer);

      _setInstantProgress(100, '✅ Base firmware installed! Use Send to Device from now on.');
      App.showToast('Base firmware installed! ✅', 'success');

    } catch (err) {
      _setInstantProgress(0, `❌ ${err.message}`);
      App.showToast(err.message, 'error');
    } finally {
      _isBusy = false;
      if (btn) btn.disabled = false;
    }
  }


  // ════════════════════════════════════════
  //  PROGRESS HELPERS
  // ════════════════════════════════════════

  function _setProgress(pct, message) {
    const wrap  = document.getElementById('send-progress');
    const bar   = document.getElementById('send-bar');
    const label = document.getElementById('send-step');
    if (!wrap) return;
    wrap.classList.remove('hidden');
    if (bar)   bar.style.width   = Math.max(0, Math.min(100, pct)) + '%';
    if (label) label.textContent = message;
    if (bar) bar.style.background = (pct === 0 && message.startsWith('❌')) ? 'var(--color-error)' : '';
  }

  function _setInstantProgress(pct, message) {
    const wrap  = document.getElementById('instant-progress');
    const bar   = document.getElementById('instant-bar');
    const label = document.getElementById('instant-step');
    if (!wrap) return;
    wrap.classList.remove('hidden');
    if (bar)   bar.style.width   = Math.max(0, Math.min(100, pct)) + '%';
    if (label) label.textContent = message;
    if (bar) bar.style.background = (pct === 0 && message.startsWith('❌')) ? 'var(--color-error)' : '';
  }


  // ════════════════════════════════════════
  //  INIT
  // ════════════════════════════════════════

  function init() {
    console.log('[Flash] Ready —', SPAD_CONFIG.owner + '/' + SPAD_CONFIG.repo);

    if (WebSerial.isSupported()) {
      WebSerial.reconnectSilently().then(ok => {
        if (ok) _liveConnected = true;
      });
    }
  }


  // ════════════════════════════════════════
  //  UTILS
  // ════════════════════════════════════════

  function _downloadText(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return { render, init };

})();

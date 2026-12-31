// ═══ APP — product stage + label-tape layers ═══
// Click a key on the macropad → a callout opens next to it → pick an action.
// Layers are label-tape strips. Save to macropad sends everything.

const App = (() => {

  const $ = id => document.getElementById(id);
  const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = () => matchMedia('(min-width: 1181px)').matches;

  let selectedKey = null;     // 0-8 or null
  let activeCat = 'All';
  let activeAppCat = null;
  let recording = null;       // { mods: [], key } while recording
  let renaming = false;
  let printIndex = null;      // tape that was just added (plays the print animation)

  // ── helpers ──
  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else if (v === true) node.setAttribute(k, '');
      else if (v !== false && v != null) node.setAttribute(k, v);
    }
    (Array.isArray(children) ? children : [children]).forEach(c => c != null && c !== '' && node.append(c));
    return node;
  }

  let toastTimer = null;
  function toast(message, isError = false) {
    const t = $('toast');
    t.textContent = message;
    t.classList.toggle('is-error', isError);
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, isError ? 6000 : 2400);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('spad_theme', theme); } catch (e) { /* ignore */ }
  }
  function initTheme() {
    let theme = null;
    try { theme = localStorage.getItem('spad_theme'); } catch (e) { /* ignore */ }
    applyTheme(theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  }

  // ════════════════════════════════════════
  //  RENDER
  // ════════════════════════════════════════

  function render() {
    renderTapes();
    renderPad();
    renderCallout();
    renderSaveMsg();
  }

  function renderTapes() {
    const { layers, active } = State.get();
    const strips = layers.map((layer, i) => {
      const isActive = i === active;
      const tape = el('button', {
        class: `tape${printIndex === i ? ' is-printing' : ''}`,
        role: 'tab', 'aria-selected': String(isActive),
        title: isActive ? 'Click to rename this layer' : `Show layer ${i + 1}`,
        onclick: () => {
          if (isActive) { startRename(); return; }
          stopRecording(); selectedKey = null; renaming = false;
          State.setActive(i);
        },
      }, [el('span', { class: 'tape-num', text: String(i + 1) })]);

      if (isActive && renaming) {
        const input = el('input', { class: 'tape-input', value: layer.name, maxlength: '16', 'aria-label': 'Layer name' });
        let finished = false;
        const done = () => { if (finished) return; finished = true; renaming = false; State.renameLayer(i, input.value); };
        input.addEventListener('keydown', e => {
          if (e.key === 'Enter') done();
          if (e.key === 'Escape') { finished = true; renaming = false; render(); }
        });
        input.addEventListener('blur', done);
        input.addEventListener('click', e => e.stopPropagation());
        tape.append(input);
        requestAnimationFrame(() => { input.focus(); input.select(); });
      } else {
        tape.append(layer.name);
      }
      return tape;
    });

    if (layers.length < State.MAX_LAYERS) {
      strips.push(el('button', { class: 'tape-new', text: '+ Add layer', onclick: openAddLayer }));
    }
    $('tapes').replaceChildren(...strips);
    printIndex = null;

  }

  function startRename() { renaming = true; renderTapes(); }

  function removeCurrentLayer() {
    const { layers, active } = State.get();
    if (layers.length <= 1) { toast('Your macropad needs at least one layer.', true); return; }
    if (confirm(`Remove the layer "${layers[active].name}"?`)) { selectedKey = null; State.removeLayer(active); }
  }

  function renderPad() {
    const { layers, active } = State.get();
    const keys = layers[active]?.keys || [];
    $('pad-keys').replaceChildren(...keys.map((zmk, i) => {
      const d = Keycodes.describe(zmk);
      const tone = d.blank ? ' is-blank' : '';
      return el('button', {
        class: `cap${tone}${selectedKey === i ? ' is-selected' : ''}`,
        'aria-label': `Key ${i + 1}: ${d.label}. Click to change.`,
        'aria-expanded': String(selectedKey === i),
        'data-key': String(i),
        onclick: () => selectKey(i),
      }, [
        el('span', { class: 'cap-pos', text: String(i + 1) }),
        el('span', { class: 'cap-label', text: d.label }),
        d.blank ? null : el('span', { class: 'cap-hint', text: d.hint }),
      ]);
    }));
  }

  function renderCallout() {
    const callout = $('callout'), wrap = $('pad-wrap');
    const open = selectedKey !== null;
    callout.hidden = !open;
    wrap.classList.toggle('is-editing', open);
    document.body.classList.toggle('is-editing', open);
    if (!open) { $('leader').hidden = true; return; }

    const { layers, active } = State.get();
    const d = Keycodes.describe(layers[active].keys[selectedKey]);
    $('callout-title').textContent = `Key ${selectedKey + 1}`;
    $('callout-now').replaceChildren(`On ${layers[active].name}: `, el('strong', { text: d.label }), d.hint ? ` (${d.hint})` : '');
    renderCats();
    renderActions();
    positionCallout();
  }

  // Put the callout beside the key's row, with a leader line from the key
  function positionCallout() {
    const leader = $('leader'), callout = $('callout');
    if (selectedKey === null || !wide()) { leader.hidden = true; callout.style.top = ''; return; }
    const wrap = $('pad-wrap');
    const cap = $('pad-keys').querySelector(`[data-key="${selectedKey}"]`);
    if (!cap) return;
    // Key and wrap slide together, so on-screen differences stay correct
    const w = wrap.getBoundingClientRect(), c = cap.getBoundingClientRect();
    const keyMidY = c.top - w.top + c.height / 2;
    const calloutH = Math.min(callout.offsetHeight || 520, 640);
    const top = Math.max(0, Math.min(keyMidY - 70, w.height - calloutH + 40));
    callout.style.top = `${top}px`;
    leader.style.left = `${w.width}px`;            // from the case edge…
    leader.style.top = `${keyMidY - 1}px`;          // …level with the chosen key
    leader.style.width = '44px';
    leader.hidden = false;
  }

  function renderCats() {
    $('action-cats').replaceChildren(...Keycodes.categories.map(cat => el('button', {
      class: 'chip', 'aria-pressed': String(cat === activeCat), text: cat,
      onclick: () => { activeCat = cat; $('action-search').value = ''; renderCats(); renderActions(); },
    })));
  }

  function renderActions() {
    const { layers, active } = State.get();
    const current = layers[active].keys[selectedKey];
    const q = $('action-search').value;
    const items = q ? Keycodes.search(q) : Keycodes.getByCategory(activeCat);
    const list = $('action-list');
    if (!items.length) {
      list.replaceChildren(el('p', { class: 'legend-empty', text: 'Nothing matches. Try another word, or record your own shortcut.' }));
      return;
    }
    list.replaceChildren(...items.map(k => el('button', {
      class: 'legend', role: 'option', 'aria-selected': String(k.zmk === current),
      onclick: () => setKey(k.zmk),
    }, [el('span', { class: 'legend-label', text: k.label }), k.hint ? el('span', { class: 'legend-hint', text: k.hint }) : null])));
  }

  function renderSaveMsg() {
    $('unsent-dot').hidden = !State.get().unsent;
    $('btn-save').title = State.get().unsent ? 'You have changes that are not on the macropad yet' : '';
  }

  // ════════════════════════════════════════
  //  ACTIONS
  // ════════════════════════════════════════

  function selectKey(i) {
    stopRecording();
    renaming = false;
    selectedKey = selectedKey === i ? null : i;   // clicking the same key again closes it
    renderPad();
    renderCallout();
    if (selectedKey !== null && wide()) $('action-search').focus({ preventScroll: true });
  }

  function closeCallout() {
    if (selectedKey === null) return;
    const k = selectedKey;
    stopRecording();
    selectedKey = null;
    renderPad();
    renderCallout();
    $('pad-keys').querySelector(`[data-key="${k}"]`)?.focus();
  }

  function hintDone() {
    try { localStorage.setItem('spad_hint_done', '1'); } catch (e) { /* ignore */ }
    $('pad-hint').hidden = true;
  }

  function setKey(zmk) {
    hintDone();
    State.setKey(selectedKey, zmk);
    const d = Keycodes.describe(zmk);
    toast(d.blank ? `Key ${selectedKey + 1} is now blank` : `Key ${selectedKey + 1}: ${d.label}`);
  }

  async function save() {
    if (!Macropad.isSupported()) { toast('Saving needs Chrome or Edge on a computer.', true); return; }
    const btn = $('btn-save'), msg = $('save-msg'), track = $('save-track'), fill = $('save-fill');
    btn.disabled = true; track.hidden = false; msg.className = 'save-msg';
    $('led').classList.add('is-saving');
    try {
      await Macropad.save(State.get().layers, (pct, text) => { fill.style.width = pct + '%'; msg.textContent = pct < 100 ? 'Saving…' : ''; });
      State.markSent();
      msg.className = 'save-msg is-ok';
      msg.textContent = 'Saved ✓';
      setTimeout(() => { track.hidden = true; fill.style.width = '0'; }, 1200);
      setTimeout(() => { if (msg.classList.contains('is-ok')) msg.textContent = ''; }, 3500);
    } catch (err) {
      const text = /No port selected|NotFoundError/i.test(`${err.name} ${err.message}`)
        ? 'No macropad chosen. Click Save to macropad and pick it from the list.'
        : (err.message || String(err));
      msg.className = 'save-msg is-error';
      msg.textContent = text;
      track.hidden = true; fill.style.width = '0';
    } finally {
      btn.disabled = false;
      $('led').classList.remove('is-saving');
    }
  }

  // ── Recorder ──
  const CODE_TO_ZMK = (() => {
    const map = {
      Enter: 'RET', NumpadEnter: 'RET', Escape: 'ESC', Backspace: 'BSPC', Tab: 'TAB', Space: 'SPACE',
      Minus: 'MINUS', Equal: 'EQUAL', BracketLeft: 'LBKT', BracketRight: 'RBKT', Backslash: 'BACKSLASH',
      Semicolon: 'SEMI', Quote: 'SQT', Backquote: 'GRAVE', Comma: 'COMMA', Period: 'DOT', Slash: 'FSLH',
      CapsLock: 'CAPS', PrintScreen: 'PSCRN', Insert: 'INS', Delete: 'DEL', Home: 'HOME', End: 'END',
      PageUp: 'PG_UP', PageDown: 'PG_DN', ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT',
    };
    for (let c = 65; c <= 90; c++) map['Key' + String.fromCharCode(c)] = String.fromCharCode(c);
    for (let d = 0; d <= 9; d++) map['Digit' + d] = 'N' + d;
    for (let f = 1; f <= 12; f++) map['F' + f] = 'F' + f;
    return map;
  })();

  const MANUAL_KEYS = [
    ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
    ...Array.from({ length: 10 }, (_, i) => 'N' + i),
    ...Array.from({ length: 12 }, (_, i) => 'F' + (i + 1)),
    'RET', 'ESC', 'TAB', 'SPACE', 'BSPC', 'DEL', 'INS', 'HOME', 'END', 'PG_UP', 'PG_DN',
    'UP', 'DOWN', 'LEFT', 'RIGHT', 'MINUS', 'EQUAL', 'LBKT', 'RBKT', 'BACKSLASH',
    'SEMI', 'SQT', 'GRAVE', 'COMMA', 'DOT', 'FSLH', 'PSCRN',
  ];

  function startRecording() {
    recording = { mods: [], key: null };
    $('recorder').hidden = false;
    $('picker').hidden = true;
    $('manual-key').value = '';
    renderManualMods();
    updateRecorder();
    window.addEventListener('keydown', onRecordKey, true);
    positionCallout();
  }

  function stopRecording() {
    window.removeEventListener('keydown', onRecordKey, true);
    recording = null;
    $('recorder').hidden = true;
    $('picker').hidden = false;
  }

  function onRecordKey(e) {
    if (!recording) return;
    if (e.target.closest && e.target.closest('.recorder-manual, .recorder-actions')) return;
    e.preventDefault();
    e.stopPropagation();
    const mods = [];
    if (e.metaKey)  mods.push('LG');
    if (e.ctrlKey)  mods.push('LC');
    if (e.altKey)   mods.push('LA');
    if (e.shiftKey) mods.push('LS');
    recording.mods = mods;
    const key = CODE_TO_ZMK[e.code];
    if (key) { recording.key = key; $('manual-key').value = key; }
    renderManualMods();
    updateRecorder();
  }

  function renderManualMods() {
    $('manual-mods').replaceChildren(...Keycodes.MODS.map(m => el('button', {
      class: 'chip', type: 'button', 'aria-pressed': String(recording.mods.includes(m.zmk)), text: m.name,
      onclick: () => {
        recording.mods = recording.mods.includes(m.zmk) ? recording.mods.filter(x => x !== m.zmk) : [...recording.mods, m.zmk];
        renderManualMods(); updateRecorder();
      },
    })));
  }

  function updateRecorder() {
    const combo = $('recorder-combo');
    if (!recording.key) {
      const names = Keycodes.MODS.filter(m => recording.mods.includes(m.zmk)).map(m => m.name);
      combo.textContent = names.length ? names.join('+') + '+' : 'Waiting';
      $('btn-record-use').disabled = true;
      return;
    }
    combo.textContent = Keycodes.shortcutText(Keycodes.build(recording.mods, recording.key));
    $('btn-record-use').disabled = false;
  }

  function useRecording() {
    if (!recording || !recording.key) return;
    const zmk = Keycodes.build(recording.mods, recording.key);
    stopRecording();
    setKey(zmk);
  }

  // ── Templates & layers ──
  function tapeLabel(text) {
    return el('span', { class: 'tape', 'aria-hidden': 'true', text });
  }

  function openTemplates(firstRun = false) {
    const dlg = $('dlg-templates');
    dlg.querySelector('[data-close]').hidden = firstRun;
    $('tpl-grid').replaceChildren(...Templates.starters.map(t => el('button', {
      class: 'tpl-card',
      onclick: () => {
        if (!firstRun && State.hasSetup() &&
            !confirm(`Replace your setup with "${t.name}"? Download a backup first if you want to keep it.`)) return;
        selectedKey = null;
        State.useTemplate(t);
        dlg.close();
        toast(`Using ${t.name}. Click a key to change it.`);
      },
    }, [
      tapeLabel(t.name),
      el('span', { class: 'tpl-desc', text: t.desc }),
      el('span', { class: 'tpl-desc', text: t.layers.map(l => l.name).join(', ') }),
    ])));
    dlg.showModal();
  }

  function openAddLayer() {
    if (State.get().layers.length >= State.MAX_LAYERS) {
      toast(`The macropad has room for ${State.MAX_LAYERS} layers.`, true);
      return;
    }
    $('new-layer-name').value = '';
    activeAppCat = activeAppCat || Templates.appCategories[0];
    renderAppPresets();
    $('dlg-add-layer').showModal();
    $('new-layer-name').focus();
  }

  function renderAppPresets() {
    $('app-cats').replaceChildren(...Templates.appCategories.map(c => el('button', {
      class: 'chip', 'aria-pressed': String(c === activeAppCat), text: c,
      onclick: () => { activeAppCat = c; renderAppPresets(); },
    })));
    $('app-grid').replaceChildren(...Templates.apps.filter(a => a.category === activeAppCat).map(a => el('button', {
      class: 'tpl-card', onclick: () => addLayer(a.name, a.keys),
    }, [tapeLabel(a.name), el('span', { class: 'tpl-desc', text: a.desc })])));
  }

  function addLayer(name, keys) {
    selectedKey = null;
    const index = State.get().layers.length;
    printIndex = reduceMotion() ? null : index;
    if (State.addLayer(name, keys)) {
      $('dlg-add-layer').close();
      toast(`Printed "${name}". Press FN on the macropad to reach it.`);
    }
  }

  // ── Backup & firmware ──
  function downloadBackup() {
    const blob = new Blob([State.exportJSON()], { type: 'application/json' });
    const a = el('a', { href: URL.createObjectURL(blob), download: 'spad-setup.json' });
    a.click();
    URL.revokeObjectURL(a.href);
    toast('Backup file downloaded');
  }

  async function restoreBackup(file) {
    try {
      selectedKey = null;
      State.importJSON(await file.text());
      toast('Setup restored. Click Save to macropad to use it.');
    } catch (e) {
      toast("That file couldn't be read. Choose a sPad backup file (.json).", true);
    }
  }

  async function installFirmware(file) {
    const out = $('fw-result');
    out.className = 'help-result';
    out.textContent = 'Pick the NICENANO drive in the window that opens.';
    try {
      await Macropad.installFirmware(file);
      out.classList.add('is-ok');
      out.textContent = 'Firmware copied. The macropad restarts by itself in about 10 seconds.';
    } catch (e) {
      out.classList.add('is-error');
      out.textContent = e.message;
    }
  }

  // ════════════════════════════════════════
  //  INIT
  // ════════════════════════════════════════

  function bindEvents() {
    $('btn-save').addEventListener('click', save);
    $('btn-callout-close').addEventListener('click', closeCallout);
    $('btn-add-blank').addEventListener('click', () => {
      const name = $('new-layer-name').value.trim() || `Layer ${State.get().layers.length + 1}`;
      addLayer(name, null);
    });
    $('new-layer-name').addEventListener('keydown', e => { if (e.key === 'Enter') $('btn-add-blank').click(); });
    $('action-search').addEventListener('input', renderActions);
    $('btn-blank').addEventListener('click', () => setKey('NONE'));
    $('btn-record').addEventListener('click', startRecording);
    $('btn-record-cancel').addEventListener('click', () => { stopRecording(); positionCallout(); });
    $('btn-record-use').addEventListener('click', useRecording);
    $('manual-key').addEventListener('change', e => { if (recording) { recording.key = e.target.value || null; updateRecorder(); } });
    $('manual-key').replaceChildren(el('option', { value: '', text: 'Choose a key' }),
      ...MANUAL_KEYS.map(k => el('option', { value: k, text: Keycodes.shortcutText(k) })));

    // Escape closes the callout (but not while recording a shortcut)
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !recording && !document.querySelector('dialog[open]')) closeCallout(); });
    window.addEventListener('resize', positionCallout);

    // Menu
    const menu = $('menu'), menuBtn = $('btn-menu');
    menuBtn.addEventListener('click', e => {
      e.stopPropagation();
      menu.hidden = !menu.hidden;
      menuBtn.setAttribute('aria-expanded', String(!menu.hidden));
    });
    document.addEventListener('click', () => { menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); });
    menu.addEventListener('click', e => {
      const action = e.target.dataset.action;
      if (action === 'templates') openTemplates();
      if (action === 'remove-layer') removeCurrentLayer();
      if (action === 'export') downloadBackup();
      if (action === 'import') $('import-file').click();
      if (action === 'theme') applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
      if (action === 'help') { $('fw-result').textContent = ''; $('dlg-help').showModal(); }
    });
    $('import-file').addEventListener('change', e => { if (e.target.files[0]) restoreBackup(e.target.files[0]); e.target.value = ''; });
    $('fw-file').addEventListener('change', e => { if (e.target.files[0]) installFirmware(e.target.files[0]); e.target.value = ''; });

    document.querySelectorAll('dialog [data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
    $('dlg-templates').addEventListener('cancel', e => { if (!State.hasSetup()) e.preventDefault(); });

    Macropad.onStatus(on => {
      const led = $('led');
      led.classList.toggle('is-on', on);
      led.title = on ? 'Connected' : 'Not connected';
      $('status-text').textContent = on ? 'Macropad connected' : 'Macropad not connected';
    });

    window.addEventListener('beforeunload', e => { if (State.get().unsent) { e.preventDefault(); e.returnValue = ''; } });
  }

  function init() {
    initTheme();
    State.subscribe(render);
    bindEvents();
    Macropad.init();
    const hadSetup = State.load();
    let hintSeen = false;
    try { hintSeen = localStorage.getItem('spad_hint_done') === '1'; } catch (e) { /* ignore */ }
    $('pad-hint').hidden = hintSeen;
    render();
    if (!hadSetup) openTemplates(true);
  }

  document.addEventListener('DOMContentLoaded', init);
  return { toast };
})();

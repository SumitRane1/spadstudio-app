// ═══ APP — the single page: pick a key, choose what it does, save ═══

const App = (() => {

  const $ = id => document.getElementById(id);
  let selectedKey = null;          // 0-8, or null
  let activeCat = 'All';
  let activeAppCat = null;
  let recording = null;            // { mods: [], key: null } while recording

  // ── Small helpers ──
  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else if (v === true) node.setAttribute(k, '');
      else if (v !== false && v != null) node.setAttribute(k, v);
    }
    (Array.isArray(children) ? children : [children]).forEach(c => c && node.append(c));
    return node;
  }

  let toastTimer = null;
  function toast(message, isError = false) {
    const t = $('toast');
    t.textContent = message;
    t.classList.toggle('is-error', isError);
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, isError ? 6000 : 2600);
  }

  // ── Theme ──
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('spad_theme', theme); } catch (e) { /* ignore */ }
  }
  function initTheme() {
    let theme = null;
    try { theme = localStorage.getItem('spad_theme'); } catch (e) { /* ignore */ }
    if (!theme) theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    applyTheme(theme);
  }

  // ════════════════════════════════════════
  //  RENDER
  // ════════════════════════════════════════

  function render() {
    renderTabs();
    renderLayerEdit();
    renderPad();
    renderEditor();
    $('unsent-dot').hidden = !State.get().unsent;
  }

  function renderTabs() {
    const { layers, active } = State.get();
    const tabs = $('layer-tabs');
    tabs.replaceChildren(...layers.map((layer, i) => el('button', {
      class: 'layer-tab', role: 'tab', 'aria-selected': String(i === active),
      onclick: () => { stopRecording(); selectedKey = null; State.setActive(i); },
    }, [el('span', { class: 'layer-num', text: String(i + 1) }), document.createTextNode(layer.name)])));
    $('btn-add-layer').hidden = layers.length >= State.MAX_LAYERS;
  }

  function renderLayerEdit() {
    const { layers, active } = State.get();
    const input = $('layer-name');
    if (document.activeElement !== input) input.value = layers[active]?.name || '';
    $('btn-remove-layer').hidden = layers.length <= 1;
  }

  function renderPad() {
    const { layers, active } = State.get();
    const keys = layers[active]?.keys || [];
    $('pad-keys').replaceChildren(...keys.map((zmk, i) => {
      const d = Keycodes.describe(zmk);
      return el('button', {
        class: `cap${d.blank ? ' is-blank' : ''}${selectedKey === i ? ' is-selected' : ''}`,
        'aria-label': `Key ${i + 1}: ${d.label}`,
        'aria-pressed': String(selectedKey === i),
        onclick: () => selectKey(i),
      }, [
        el('span', { class: 'cap-pos', text: String(i + 1) }),
        el('span', { class: 'cap-label', text: d.label }),
        el('span', { class: 'cap-hint', text: d.blank ? '' : d.hint }),
      ]);
    }));
  }

  function renderEditor() {
    const body = $('editor-body');
    if (selectedKey === null) {
      $('editor-title').textContent = 'Choose a key';
      $('editor-current').textContent = 'Click any key on the macropad to change what it does.';
      body.hidden = true;
      return;
    }
    const { layers, active } = State.get();
    const zmk = layers[active].keys[selectedKey];
    const d = Keycodes.describe(zmk);
    $('editor-title').textContent = `Key ${selectedKey + 1} on ${layers[active].name}`;
    const cur = $('editor-current');
    cur.replaceChildren('Now: ', el('strong', { text: d.label }), d.hint ? ` (${d.hint})` : '');
    body.hidden = false;
    renderCats();
    renderActions();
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
      list.replaceChildren(el('p', { class: 'action-empty', text: 'Nothing found. Try another word, or record your own shortcut below.' }));
      return;
    }
    list.replaceChildren(...items.map(k => el('button', {
      class: 'action', role: 'option', 'aria-selected': String(k.zmk === current),
      onclick: () => setKey(k.zmk),
    }, [el('span', { class: 'action-label', text: k.label }), el('span', { class: 'action-hint', text: k.hint })])));
  }

  // ════════════════════════════════════════
  //  ACTIONS
  // ════════════════════════════════════════

  function selectKey(i) {
    stopRecording();
    selectedKey = i;
    renderPad();
    renderEditor();
    if (matchMedia('(max-width: 860px)').matches) {
      $('editor').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    }
  }

  function setKey(zmk) {
    State.setKey(selectedKey, zmk);
    const d = Keycodes.describe(zmk);
    toast(d.blank ? `Key ${selectedKey + 1} is now blank` : `Key ${selectedKey + 1}: ${d.label}`);
  }

  async function save() {
    if (!Macropad.isSupported()) {
      toast('Saving needs Chrome or Edge on a computer.', true);
      return;
    }
    const bar = $('save-bar'), fill = $('save-bar-fill'), text = $('save-bar-text'), btn = $('btn-save');
    bar.hidden = false; bar.classList.remove('is-error'); btn.disabled = true;
    try {
      await Macropad.save(State.get().layers, (pct, msg) => { fill.style.width = pct + '%'; text.textContent = msg; });
      State.markSent();
      text.textContent = 'Saved on your macropad';
      toast('Saved on your macropad');
      setTimeout(() => { bar.hidden = true; }, 2500);
    } catch (err) {
      const msg = /No port selected|NotFoundError/i.test(err.message || err.name)
        ? 'No macropad chosen. Click Save to macropad and pick it from the list.'
        : (err.message || String(err));
      bar.classList.add('is-error');
      text.textContent = msg;
      toast(msg, true);
    } finally {
      btn.disabled = false;
    }
  }

  // ── Recorder: press a shortcut on the keyboard ──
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
  }

  function stopRecording() {
    window.removeEventListener('keydown', onRecordKey, true);
    recording = null;
    $('recorder').hidden = true;
    $('picker').hidden = false;
  }

  function onRecordKey(e) {
    if (!recording) return;
    // Let people type in the "Key" dropdown and tab around normally
    if (e.target.closest && e.target.closest('.recorder-manual')) return;
    e.preventDefault();
    e.stopPropagation();
    const mods = [];
    if (e.metaKey)  mods.push('LG');
    if (e.ctrlKey)  mods.push('LC');
    if (e.altKey)   mods.push('LA');
    if (e.shiftKey) mods.push('LS');
    recording.mods = mods;
    const key = CODE_TO_ZMK[e.code];
    if (key) recording.key = key;          // modifier-only presses just update the modifiers
    if (key) $('manual-key').value = key;
    renderManualMods();
    updateRecorder();
  }

  function renderManualMods() {
    $('manual-mods').replaceChildren(...Keycodes.MODS.map(m => el('button', {
      class: 'chip', type: 'button', 'aria-pressed': String(recording.mods.includes(m.zmk)), text: m.name,
      onclick: () => {
        recording.mods = recording.mods.includes(m.zmk)
          ? recording.mods.filter(x => x !== m.zmk) : [...recording.mods, m.zmk];
        renderManualMods();
        updateRecorder();
      },
    })));
  }

  function updateRecorder() {
    const combo = $('recorder-combo');
    if (!recording.key) {
      const names = Keycodes.MODS.filter(m => recording.mods.includes(m.zmk)).map(m => m.name);
      combo.textContent = names.length ? names.join('+') + '+…' : 'Waiting…';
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

  // ── Templates ──
  function openTemplates(firstRun = false) {
    const dlg = $('dlg-templates');
    dlg.querySelector('[data-close]').hidden = firstRun;
    $('tpl-grid').replaceChildren(...Templates.starters.map(t => el('button', {
      class: 'tpl-card',
      onclick: () => {
        if (!firstRun && State.hasSetup() &&
            !confirm(`Replace your current setup with "${t.name}"? Your current keys will be lost unless you download a backup first.`)) return;
        selectedKey = null;
        State.useTemplate(t);
        dlg.close();
        toast(`Using "${t.name}". Click a key to change it.`);
      },
    }, [
      el('span', { class: 'tpl-name', text: t.name }),
      el('span', { class: 'tpl-desc', text: t.desc }),
      el('span', { class: 'tpl-desc', text: t.layers.length === 1 ? '1 layer' : `${t.layers.length} layers` }),
    ])));
    dlg.showModal();
  }

  function openAddLayer() {
    if (State.get().layers.length >= State.MAX_LAYERS) {
      toast(`You already have ${State.MAX_LAYERS} layers, the most the macropad supports.`, true);
      return;
    }
    activeAppCat = activeAppCat || Templates.appCategories[0];
    renderAppPresets();
    $('dlg-add-layer').showModal();
  }

  function renderAppPresets() {
    $('app-cats').replaceChildren(...Templates.appCategories.map(c => el('button', {
      class: 'chip', 'aria-pressed': String(c === activeAppCat), text: c,
      onclick: () => { activeAppCat = c; renderAppPresets(); },
    })));
    $('app-grid').replaceChildren(...Templates.apps.filter(a => a.category === activeAppCat).map(a => el('button', {
      class: 'tpl-card',
      onclick: () => addLayer(a.name, a.keys),
    }, [el('span', { class: 'tpl-name', text: a.name }), el('span', { class: 'tpl-desc', text: a.desc })])));
  }

  function addLayer(name, keys) {
    selectedKey = null;
    if (State.addLayer(name, keys)) {
      $('dlg-add-layer').close();
      toast(`Added "${name}". Press FN on the macropad to reach it.`);
    }
  }

  // ── Backup ──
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

  // ── Firmware ──
  async function installFirmware(file) {
    const out = $('fw-result');
    out.className = 'help-result';
    out.textContent = 'Pick the NICENANO drive…';
    try {
      await Macropad.installFirmware(file);
      out.classList.add('is-ok');
      out.textContent = 'Firmware copied. The macropad restarts by itself. Wait about 10 seconds.';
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
    $('btn-add-layer').addEventListener('click', openAddLayer);
    $('btn-add-blank').addEventListener('click', () => addLayer(`Layer ${State.get().layers.length + 1}`, null));
    $('btn-remove-layer').addEventListener('click', () => {
      const { layers, active } = State.get();
      if (confirm(`Remove the layer "${layers[active].name}"?`)) { selectedKey = null; State.removeLayer(active); }
    });
    $('layer-name').addEventListener('change', e => State.renameLayer(State.get().active, e.target.value));
    $('action-search').addEventListener('input', renderActions);
    $('btn-blank').addEventListener('click', () => setKey('NONE'));
    $('btn-record').addEventListener('click', startRecording);
    $('btn-record-cancel').addEventListener('click', stopRecording);
    $('btn-record-use').addEventListener('click', useRecording);
    $('manual-key').addEventListener('change', e => { if (recording) { recording.key = e.target.value || null; updateRecorder(); } });
    $('manual-key').replaceChildren(el('option', { value: '', text: 'Choose a key' }),
      ...MANUAL_KEYS.map(k => el('option', { value: k, text: Keycodes.shortcutText(k) })));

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
      if (action === 'export') downloadBackup();
      if (action === 'import') $('import-file').click();
      if (action === 'theme') applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
      if (action === 'help') { $('fw-result').textContent = ''; $('dlg-help').showModal(); }
    });
    $('import-file').addEventListener('change', e => { if (e.target.files[0]) restoreBackup(e.target.files[0]); e.target.value = ''; });
    $('fw-file').addEventListener('change', e => { if (e.target.files[0]) installFirmware(e.target.files[0]); e.target.value = ''; });

    // Dialog close buttons
    document.querySelectorAll('dialog [data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
    // First-run template picker can't be dismissed without choosing
    $('dlg-templates').addEventListener('cancel', e => { if (!State.hasSetup()) e.preventDefault(); });

    // Connection status
    Macropad.onStatus(on => {
      $('status').classList.toggle('is-on', on);
      $('status-text').textContent = on ? 'Macropad connected' : 'Not connected';
    });

    // Warn before leaving with unsaved changes
    window.addEventListener('beforeunload', e => { if (State.get().unsent) { e.preventDefault(); e.returnValue = ''; } });
  }

  function init() {
    initTheme();
    State.subscribe(render);
    bindEvents();
    Macropad.init();
    if (State.load()) {
      render();
    } else {
      render();
      openTemplates(true);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
  return { toast };
})();

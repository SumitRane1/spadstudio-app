// ═══ STATE — the user's setup: up to 4 layers × 9 keys ═══
//
// FN and the knob are fixed in firmware, so they are not part of the state.
// A blank key is "NONE" (does nothing). The setup is kept in the browser
// (localStorage) so it survives a page reload.

const State = (() => {

  const MAX_LAYERS = 4;
  const KEYS = 9;
  const STORAGE_KEY = 'spad_setup_v2';

  let _state = { templateId: null, layers: [], active: 0, unsent: false };
  const _listeners = [];

  const blankKeys = () => Array(KEYS).fill('NONE');

  function _clean(layers) {
    return (layers || []).slice(0, MAX_LAYERS).map((l, i) => {
      const keys = (l.keys || []).slice(0, KEYS).map(k => (!k || k === 'TRANS') ? 'NONE' : k);
      while (keys.length < KEYS) keys.push('NONE');
      return { name: String(l.name || `Layer ${i + 1}`).slice(0, 24), keys };
    });
  }

  function _save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(_state)); } catch (e) { /* storage unavailable */ }
  }

  function _notify() { _save(); _listeners.forEach(fn => fn(_state)); }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved && Array.isArray(saved.layers) && saved.layers.length) {
        _state = { templateId: saved.templateId || null, layers: _clean(saved.layers), active: 0, unsent: !!saved.unsent };
        return true;
      }
    } catch (e) { /* ignore bad data */ }
    return false;
  }

  function get() { return _state; }
  function hasSetup() { return _state.layers.length > 0; }
  function subscribe(fn) { _listeners.push(fn); }

  function _change(patch, markUnsent = true) {
    _state = { ..._state, ...patch };
    if (markUnsent) _state.unsent = true;
    _notify();
  }

  function useTemplate(template) {
    _change({ templateId: template.id, layers: _clean(template.layers), active: 0 });
  }

  function setActive(i) {
    if (i >= 0 && i < _state.layers.length) _change({ active: i }, false);
  }

  function setKey(keyIndex, zmk) {
    const layers = _state.layers.map(l => ({ ...l, keys: [...l.keys] }));
    layers[_state.active].keys[keyIndex] = zmk || 'NONE';
    _change({ layers });
  }

  function renameLayer(i, name) {
    const layers = _state.layers.map(l => ({ ...l }));
    layers[i].name = String(name || '').trim().slice(0, 24) || `Layer ${i + 1}`;
    _change({ layers });
  }

  function addLayer(name, keys) {
    if (_state.layers.length >= MAX_LAYERS) return false;
    const layers = [..._state.layers, ..._clean([{ name: name || `Layer ${_state.layers.length + 1}`, keys: keys || blankKeys() }])];
    _change({ layers, active: layers.length - 1 });
    return true;
  }

  function removeLayer(i) {
    if (_state.layers.length <= 1) return false;
    const layers = _state.layers.filter((_, j) => j !== i);
    _change({ layers, active: Math.min(_state.active, layers.length - 1) });
    return true;
  }

  function markSent() { _state = { ..._state, unsent: false }; _notify(); }

  // ── Backup file (download / restore) ──
  function exportJSON() {
    return JSON.stringify({ app: 'sPadStudio', version: 2, layers: _state.layers }, null, 2);
  }

  function importJSON(text) {
    const parsed = JSON.parse(text);
    const layers = _clean(parsed.layers);
    if (!layers.length) throw new Error('This file has no layers.');
    _change({ templateId: null, layers, active: 0 });
  }

  return {
    MAX_LAYERS, KEYS,
    load, get, hasSetup, subscribe,
    useTemplate, setActive, setKey, renameLayer, addLayer, removeLayer, markSent,
    exportJSON, importJSON,
  };
})();

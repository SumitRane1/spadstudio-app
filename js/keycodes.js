// ═══ KEYCODES — the actions a user can put on a key ═══
//
// Every action is stored as a ZMK string (e.g. "LC(Z)" = Ctrl+Z).
// `label` is what a non-technical user sees ("Undo"); `hint` is the shortcut.
// Blank = "NONE" (does nothing). Transparent / layer actions are never offered:
// FN and the knob are fixed in the firmware.

const Keycodes = (() => {

  const list = [
    // ── Editing ──
    { label: 'Undo',          zmk: 'LC(Z)',        hint: 'Ctrl+Z',          cat: 'Editing' },
    { label: 'Redo',          zmk: 'LC(Y)',        hint: 'Ctrl+Y',          cat: 'Editing' },
    { label: 'Cut',           zmk: 'LC(X)',        hint: 'Ctrl+X',          cat: 'Editing' },
    { label: 'Copy',          zmk: 'LC(C)',        hint: 'Ctrl+C',          cat: 'Editing' },
    { label: 'Paste',         zmk: 'LC(V)',        hint: 'Ctrl+V',          cat: 'Editing' },
    { label: 'Save',          zmk: 'LC(S)',        hint: 'Ctrl+S',          cat: 'Editing' },
    { label: 'Select all',    zmk: 'LC(A)',        hint: 'Ctrl+A',          cat: 'Editing' },
    { label: 'Find',          zmk: 'LC(F)',        hint: 'Ctrl+F',          cat: 'Editing' },
    { label: 'Print',         zmk: 'LC(P)',        hint: 'Ctrl+P',          cat: 'Editing' },
    { label: 'New',           zmk: 'LC(N)',        hint: 'Ctrl+N',          cat: 'Editing' },
    { label: 'Open',          zmk: 'LC(O)',        hint: 'Ctrl+O',          cat: 'Editing' },
    { label: 'Close tab',     zmk: 'LC(W)',        hint: 'Ctrl+W',          cat: 'Editing' },
    { label: 'Bold',          zmk: 'LC(B)',        hint: 'Ctrl+B',          cat: 'Editing' },
    { label: 'Italic',        zmk: 'LC(I)',        hint: 'Ctrl+I',          cat: 'Editing' },
    { label: 'Zoom in',       zmk: 'LC(EQUAL)',    hint: 'Ctrl+=',          cat: 'Editing' },
    { label: 'Zoom out',      zmk: 'LC(MINUS)',    hint: 'Ctrl+-',          cat: 'Editing' },

    // ── Media ──
    { label: 'Play / pause',  zmk: 'C_PP',         hint: '',                cat: 'Media' },
    { label: 'Next track',    zmk: 'C_NEXT',       hint: '',                cat: 'Media' },
    { label: 'Previous track',zmk: 'C_PREV',       hint: '',                cat: 'Media' },
    { label: 'Volume up',     zmk: 'C_VOL_UP',     hint: '',                cat: 'Media' },
    { label: 'Volume down',   zmk: 'C_VOL_DN',     hint: '',                cat: 'Media' },
    { label: 'Mute',          zmk: 'C_MUTE',       hint: '',                cat: 'Media' },
    { label: 'Brightness up', zmk: 'C_BRI_UP',     hint: '',                cat: 'Media' },
    { label: 'Brightness down',zmk: 'C_BRI_DN',    hint: '',                cat: 'Media' },
    { label: 'Stop',          zmk: 'C_STOP',       hint: '',                cat: 'Media' },
    { label: 'Fast forward',  zmk: 'C_FF',         hint: '',                cat: 'Media' },
    { label: 'Rewind',        zmk: 'C_RW',         hint: '',                cat: 'Media' },

    // ── System (Windows) ──
    { label: 'Screenshot',    zmk: 'LG(LS(S))',    hint: 'Win+Shift+S',     cat: 'System' },
    { label: 'Lock PC',       zmk: 'LG(L)',        hint: 'Win+L',           cat: 'System' },
    { label: 'Show desktop',  zmk: 'LG(D)',        hint: 'Win+D',           cat: 'System' },
    { label: 'Task view',     zmk: 'LG(TAB)',      hint: 'Win+Tab',         cat: 'System' },
    { label: 'File explorer', zmk: 'LG(E)',        hint: 'Win+E',           cat: 'System' },
    { label: 'Run',           zmk: 'LG(R)',        hint: 'Win+R',           cat: 'System' },
    { label: 'Task manager',  zmk: 'LC(LS(ESC))',  hint: 'Ctrl+Shift+Esc',  cat: 'System' },
    { label: 'Close app',     zmk: 'LA(F4)',       hint: 'Alt+F4',          cat: 'System' },
    { label: 'Switch app',    zmk: 'LA(TAB)',      hint: 'Alt+Tab',         cat: 'System' },
    { label: 'Calculator',    zmk: 'C_AL_CALC',    hint: '',                cat: 'System' },
    { label: 'Sleep',         zmk: 'C_SLEEP',      hint: '',                cat: 'System' },

    // ── Navigation ──
    { label: 'Page up',       zmk: 'PG_UP',        hint: 'PgUp',            cat: 'Keys' },
    { label: 'Page down',     zmk: 'PG_DN',        hint: 'PgDn',            cat: 'Keys' },
    { label: 'Home',          zmk: 'HOME',         hint: 'Home',            cat: 'Keys' },
    { label: 'End',           zmk: 'END',          hint: 'End',             cat: 'Keys' },
    { label: 'Arrow up',      zmk: 'UP',           hint: '↑',               cat: 'Keys' },
    { label: 'Arrow down',    zmk: 'DOWN',         hint: '↓',               cat: 'Keys' },
    { label: 'Arrow left',    zmk: 'LEFT',         hint: '←',               cat: 'Keys' },
    { label: 'Arrow right',   zmk: 'RIGHT',        hint: '→',               cat: 'Keys' },
    { label: 'Enter',         zmk: 'RET',          hint: 'Enter',           cat: 'Keys' },
    { label: 'Escape',        zmk: 'ESC',          hint: 'Esc',             cat: 'Keys' },
    { label: 'Space',         zmk: 'SPACE',        hint: 'Space',           cat: 'Keys' },
    { label: 'Tab',           zmk: 'TAB',          hint: 'Tab',             cat: 'Keys' },
    { label: 'Backspace',     zmk: 'BSPC',         hint: 'Backspace',       cat: 'Keys' },
    { label: 'Delete',        zmk: 'DEL',          hint: 'Del',             cat: 'Keys' },
    ...Array.from({ length: 12 }, (_, i) => (
      { label: `F${i + 1}`,   zmk: `F${i + 1}`,    hint: '',                cat: 'Keys' }
    )),

    // ── Design apps ──
    { label: 'Group',         zmk: 'LC(G)',        hint: 'Ctrl+G',          cat: 'Design' },
    { label: 'Ungroup',       zmk: 'LC(LS(G))',    hint: 'Ctrl+Shift+G',    cat: 'Design' },
    { label: 'Bring forward', zmk: 'LC(RBKT)',     hint: 'Ctrl+]',          cat: 'Design' },
    { label: 'Send backward', zmk: 'LC(LBKT)',     hint: 'Ctrl+[',          cat: 'Design' },
    { label: 'Zoom to fit',   zmk: 'LC(N0)',       hint: 'Ctrl+0',          cat: 'Design' },
    { label: 'Deselect',      zmk: 'LC(LS(A))',    hint: 'Ctrl+Shift+A',    cat: 'Design' },

    // ── Coding ──
    { label: 'Comment line',  zmk: 'LC(FSLH)',     hint: 'Ctrl+/',          cat: 'Coding' },
    { label: 'Format code',   zmk: 'LA(LS(F))',    hint: 'Alt+Shift+F',     cat: 'Coding' },
    { label: 'Terminal',      zmk: 'LC(GRAVE)',    hint: 'Ctrl+`',          cat: 'Coding' },
    { label: 'Command palette',zmk: 'LC(LS(P))',   hint: 'Ctrl+Shift+P',    cat: 'Coding' },
    { label: 'Browser dev tools',zmk: 'LC(LS(I))', hint: 'Ctrl+Shift+I',    cat: 'Coding' },
    { label: 'Run / refresh', zmk: 'F5',           hint: 'F5',              cat: 'Coding' },

    // ── Blank ──
    { label: 'Blank',         zmk: 'NONE',         hint: 'Does nothing',    cat: 'Blank' },
  ];

  const categories = ['All', ...new Set(list.map(k => k.cat))];

  // ── Shortcut <-> ZMK string ──
  // Modifiers in ZMK wrap the key: LC(LS(K)) = Ctrl+Shift+K
  // Order = how people write shortcuts: Win+Shift+S, Ctrl+Alt+Del, Ctrl+Shift+K
  const MODS = [
    { zmk: 'LG', name: 'Win'   },
    { zmk: 'LC', name: 'Ctrl'  },
    { zmk: 'LA', name: 'Alt'   },
    { zmk: 'LS', name: 'Shift' },
  ];

  const KEY_NAMES = {
    RET: 'Enter', ENTER: 'Enter', ESC: 'Esc', BSPC: 'Backspace', BACKSPACE: 'Backspace',
    DEL: 'Del', TAB: 'Tab', SPACE: 'Space', PG_UP: 'PgUp', PG_DN: 'PgDn',
    HOME: 'Home', END: 'End', INS: 'Insert', UP: '↑', DOWN: '↓', LEFT: '←', RIGHT: '→',
    MINUS: '-', EQUAL: '=', LBKT: '[', RBKT: ']', BACKSLASH: '\\', SEMI: ';', SQT: "'",
    GRAVE: '`', COMMA: ',', DOT: '.', FSLH: '/', CAPS: 'Caps Lock', PSCRN: 'Print Screen',
  };

  function keyName(base) {
    if (KEY_NAMES[base]) return KEY_NAMES[base];
    const digit = /^N([0-9])$/.exec(base);
    if (digit) return digit[1];
    return base;
  }

  // "LC(LS(K))" -> { mods: ['LC','LS'], key: 'K' }
  function parse(zmk) {
    const mods = [];
    let cur = String(zmk || '').trim();
    for (;;) {
      const m = /^(L[CSAG]|R[CSAG])\((.+)\)$/.exec(cur);
      if (!m) break;
      mods.push(m[1].replace(/^R/, 'L'));
      cur = m[2];
    }
    return { mods, key: cur };
  }

  // (['LC','LS'], 'K') -> "LC(LS(K))"
  function build(mods, key) {
    const order = MODS.map(m => m.zmk).filter(z => mods.includes(z));
    return order.reduceRight((inner, mod) => `${mod}(${inner})`, key);
  }

  function shortcutText(zmk) {
    const { mods, key } = parse(zmk);
    const names = MODS.filter(m => mods.includes(m.zmk)).map(m => m.name);
    return [...names, keyName(key)].join('+');
  }

  // What to show for any stored value, including custom shortcuts
  function describe(zmk) {
    if (!zmk || zmk === 'NONE' || zmk === 'TRANS') {
      return { label: 'Blank', hint: '', blank: true, custom: false, cat: 'Blank' };
    }
    const found = list.find(k => k.zmk === zmk);
    if (found) return { label: found.label, hint: found.hint, blank: false, custom: false, cat: found.cat };
    return { label: shortcutText(zmk), hint: 'Custom shortcut', blank: false, custom: true, cat: 'Custom' };
  }

  function getAll() { return list; }

  function getByCategory(cat) {
    return cat === 'All' ? list : list.filter(k => k.cat === cat);
  }

  function search(query) {
    const q = String(query || '').toLowerCase().trim();
    if (!q) return list;
    return list.filter(k =>
      k.label.toLowerCase().includes(q) ||
      k.hint.toLowerCase().includes(q) ||
      k.cat.toLowerCase().includes(q)
    );
  }

  return { list, categories, MODS, getAll, getByCategory, search, describe, parse, build, shortcutText };
})();

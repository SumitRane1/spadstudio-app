// ═══ TEMPLATES — starting setups and per-app layers ═══
// Keys are ZMK strings (see keycodes.js). "NONE" = blank key.
// Only the 9 keys are stored: FN and the knob are fixed in firmware.

const Templates = (() => {

  // Whole-pad starting setups (1-4 layers each)
  const starters = [
    {
      id: "creative", name: "Creative",
      desc: "Photoshop, Illustrator, Figma. Undo, copy, group, zoom, screenshot.",
      layers: [
        { name: "Creative", keys: ["LC(Z)", "LC(C)", "LC(V)", "LC(S)", "LC(G)", "LC(LS(G))", "LC(MINUS)", "LC(EQUAL)", "LC(A)"] },
        { name: "Extra", keys: ["LG(LS(S))", "LG(L)", "LC(Z)", "LA(F4)", "LG(D)", "LG(TAB)", "C_BRI_DN", "C_BRI_UP", "NONE"] },
      ],
    },
    {
      id: "media", name: "Media",
      desc: "Music, video, streaming. Playback, screenshot, system shortcuts.",
      layers: [
        { name: "Media", keys: ["C_PP", "C_PREV", "C_NEXT", "C_VOL_UP", "C_MUTE", "C_VOL_DN", "C_BRI_UP", "C_BRI_DN", "LG(LS(S))"] },
        { name: "System", keys: ["LG(L)", "LG(D)", "LG(TAB)", "LA(F4)", "LG(R)", "LG(E)", "LC(LS(ESC))", "C_SLEEP", "C_AL_CALC"] },
      ],
    },
    {
      id: "engineer", name: "Engineer",
      desc: "Fusion 360, SolidWorks, FreeCAD, Arduino IDE. CAD, 3D view, upload, verify.",
      layers: [
        { name: "CAD", keys: ["LC(Z)", "LC(Y)", "LC(S)", "LC(C)", "LC(V)", "LC(D)", "F7", "LC(LS(S))", "LC(A)"] },
        { name: "Arduino", keys: ["LC(U)", "LC(R)", "LC(LS(M))", "LC(Z)", "LC(S)", "LC(FSLH)", "F5", "LC(LS(I))", "LC(GRAVE)"] },
      ],
    },
    {
      id: "dev", name: "Developer",
      desc: "VS Code, browser DevTools, terminal. Run, debug, format, comment, zoom.",
      layers: [
        { name: "Code", keys: ["LC(Z)", "LC(FSLH)", "LA(LS(F))", "F5", "F12", "LC(GRAVE)", "LC(C)", "LC(V)", "LC(S)"] },
        { name: "Browser", keys: ["LC(LS(I))", "LC(LS(J))", "LC(LS(C))", "LC(R)", "LC(L)", "LC(T)", "LC(W)", "LC(TAB)", "LC(LS(TAB))"] },
      ],
    },
    {
      id: "custom", name: "Blank",
      desc: "Start empty and set every key yourself.",
      layers: [
        { name: "Layer 1", keys: ["NONE", "NONE", "NONE", "NONE", "NONE", "NONE", "NONE", "NONE", "NONE"] },
      ],
    },
  ];

  // One-layer presets for specific apps, used by "Add layer"
  const apps = [
    { id: "figma", name: "Figma", category: "Design", desc: "Undo, copy, paste, group, component, frames, zoom fit",
      keys: ["LC(Z)", "LC(C)", "LC(V)", "LC(G)", "LC(LS(G))", "LA(LC(K))", "LC(LS(H))", "LC(EQUAL)", "LC(MINUS)"] },
    { id: "photoshop", name: "Photoshop", category: "Design", desc: "Undo, save, flatten, merge, zoom, crop, deselect",
      keys: ["LC(Z)", "LC(S)", "LC(LS(S))", "LC(E)", "LC(LS(E))", "LC(D)", "LC(LS(C))", "LC(EQUAL)", "LC(MINUS)"] },
    { id: "illustrator", name: "Illustrator", category: "Design", desc: "Undo, group, arrange, pathfinder, zoom, outline view",
      keys: ["LC(Z)", "LC(G)", "LC(LS(G))", "LC(S)", "LC(C)", "LC(V)", "LC(LS(RBKT))", "LC(EQUAL)", "LC(MINUS)"] },
    { id: "premiere", name: "Premiere Pro", category: "Design", desc: "Playback, cut, trim, in/out points, export, undo",
      keys: ["SPACE", "LC(Z)", "LC(K)", "LC(M)", "I", "O", "LC(C)", "LC(S)", "LC(LS(M))"] },
    { id: "aftereffects", name: "After Effects", category: "Design", desc: "Play, undo, keyframe, RAM preview, composition, render",
      keys: ["SPACE", "LC(Z)", "LC(S)", "LC(M)", "U", "F9", "LC(LS(H))", "LC(N)", "LC(LS(X))"] },
    { id: "davinci", name: "DaVinci Resolve", category: "Design", desc: "Play, cut, trim, color, undo, export, markers",
      keys: ["SPACE", "LC(Z)", "LC(S)", "LC(B)", "M", "I", "O", "LC(E)", "LC(LS(S))"] },
    { id: "fusion360", name: "Fusion 360", category: "CAD/3D", desc: "Undo, save, extrude, sketch, inspect, export, section",
      keys: ["LC(Z)", "LC(S)", "LC(C)", "E", "S", "F7", "LC(LS(S))", "LC(D)", "F6"] },
    { id: "solidworks", name: "SolidWorks", category: "CAD/3D", desc: "Undo, save, rebuild, sketch, extrude, view, zoom fit",
      keys: ["LC(Z)", "LC(S)", "LC(B)", "S", "E", "SPACE", "F", "LC(LS(Z))", "LC(C)"] },
    { id: "freecad", name: "FreeCAD", category: "CAD/3D", desc: "Undo, save, fit all, sketch, pad, mirror, clone",
      keys: ["LC(Z)", "LC(S)", "V", "LC(EQUAL)", "LC(MINUS)", "LC(C)", "LC(V)", "LC(LS(S))", "LC(A)"] },
    { id: "blender", name: "Blender", category: "CAD/3D", desc: "Undo, grab, rotate, scale, extrude, render, loop cut",
      keys: ["LC(Z)", "G", "R", "S", "E", "LC(R)", "F12", "LC(S)", "TAB"] },
    { id: "kicad", name: "KiCad", category: "CAD/3D", desc: "Undo, save, add wire, route, zoom, edit footprint, DRC",
      keys: ["LC(Z)", "LC(S)", "W", "X", "LC(EQUAL)", "LC(MINUS)", "E", "F", "LC(LS(D))"] },
    { id: "vscode", name: "VS Code", category: "Dev", desc: "Undo, comment, format, run, terminal, debug, multi-cursor",
      keys: ["LC(Z)", "LC(FSLH)", "LA(LS(F))", "F5", "LC(GRAVE)", "LC(LS(P))", "LC(B)", "LC(C)", "LC(S)"] },
    { id: "arduino", name: "Arduino IDE", category: "Dev", desc: "Verify, upload, serial monitor, comment, save, format",
      keys: ["LC(U)", "LC(R)", "LC(LS(M))", "LC(Z)", "LC(S)", "LC(FSLH)", "LC(T)", "LC(LS(L))", "LC(GRAVE)"] },
    { id: "devtools", name: "Chrome DevTools", category: "Dev", desc: "Open DevTools, console, inspect, reload, network, sources",
      keys: ["F12", "LC(LS(I))", "LC(LS(J))", "LC(LS(C))", "LC(R)", "LC(LS(R))", "LC(L)", "LC(U)", "F5"] },
    { id: "terminal", name: "Terminal", category: "Dev", desc: "Copy, paste, clear, interrupt, new tab, find, scroll",
      keys: ["LC(C)", "LC(V)", "LC(L)", "LC(Z)", "LC(T)", "LC(W)", "LC(F)", "PG_UP", "PG_DN"] },
    { id: "word", name: "Word", category: "Office", desc: "Undo, bold, italic, save, print, find, heading styles",
      keys: ["LC(Z)", "LC(B)", "LC(I)", "LC(U)", "LC(S)", "LC(P)", "LC(F)", "LC(H)", "LC(A)"] },
    { id: "excel", name: "Excel", category: "Office", desc: "Undo, sum, filter, freeze, new row, format, find",
      keys: ["LC(Z)", "LA(EQUAL)", "LC(LS(L))", "LC(T)", "LC(S)", "LC(F)", "LC(H)", "LC(EQUAL)", "LC(MINUS)"] },
    { id: "powerpoint", name: "PowerPoint", category: "Office", desc: "Undo, duplicate, slideshow, align, group, save, export",
      keys: ["LC(Z)", "LC(D)", "F5", "LC(G)", "LC(LS(G))", "LC(S)", "LC(C)", "LC(V)", "LA(F4)"] },
    { id: "googledocs", name: "Google Docs", category: "Office", desc: "Undo, bold, comment, heading, find, word count, share",
      keys: ["LC(Z)", "LC(B)", "LC(I)", "LC(LA(M))", "LC(F)", "LC(H)", "LC(S)", "LC(A)", "LC(LS(C))"] },
    { id: "windows", name: "Windows", category: "System", desc: "Screenshot, lock, task view, desktop, run, explorer",
      keys: ["LG(LS(S))", "LG(L)", "LG(TAB)", "LG(D)", "LG(E)", "LG(R)", "LC(LS(ESC))", "LA(F4)", "LG(V)"] },
    { id: "media", name: "Media Controls", category: "System", desc: "Play, skip, volume, mute, brightness, screenshot",
      keys: ["C_PP", "C_PREV", "C_NEXT", "C_VOL_UP", "C_VOL_DN", "C_MUTE", "C_BRI_UP", "C_BRI_DN", "LG(LS(S))"] },
    { id: "browser", name: "Browser", category: "System", desc: "New tab, close, reload, address bar, back, forward, bookmark",
      keys: ["LC(T)", "LC(W)", "LC(R)", "LC(L)", "LA(LEFT)", "LA(RIGHT)", "LC(D)", "LC(LS(TAB))", "LC(TAB)"] },
  ];

  const appCategories = [...new Set(apps.map(a => a.category))];

  return {
    starters, apps, appCategories,
    getStarter: id => starters.find(s => s.id === id) || null,
    getApp:     id => apps.find(a => a.id === id) || null,
  };
})();

// Lingua dell'interfaccia: italiano e inglese
const I18N = {
  it: {
    appTitle: 'Editor Immagini', untitled: 'senza titolo', renameHint: 'Doppio clic per rinominare',
    privacy: 'tutto resta sul tuo dispositivo',
    sourceCode: 'Codice su GitHub', close: 'Chiudi', tabImages: 'Immagini', download: 'Scarica', toBack: 'Dietro', toFront: 'Davanti', tapToAdd: 'Tocca per scegliere le immagini', trySample: 'Prova con un esempio', loadImages: 'Carica immagini dal computer',
    sample1: 'tramonto', sample2: 'valle', sample3: 'notte', sample4: 'dune',
    library: 'Libreria', dropHere: 'Trascina qui le immagini', orBrowse: 'o clicca per sfogliare',
    urlPlaceholder: 'https://… (URL immagine)', add: 'Aggiungi',
    noImages: 'Nessuna immagine', noImagesHint: 'aggiungi file o URL ↑',
    toCanvas: '+ canvas', toCanvasHint: 'Aggiungi al collage', convert: 'converti', convertHint: 'Converti formato', remove: 'Rimuovi',
    snap: 'Snap e guide', noOverlap: 'Evita sovrapposizione', clear: 'Svuota', clearHint: 'Svuota canvas',
    canvasEmpty: 'Canvas vuoto', canvasEmptyHint: "Trascina un'immagine dalla libreria oppure scegli un layout.",
    exportPanel: 'Impostazioni', canvasSize: 'Dimensioni canvas', width: 'Larghezza', height: 'Altezza',
    square: 'Quadrato', vertical: 'Verticale', foldedCard: 'Biglietto A4 piegato', foldedCardPx: '3508×2480 · stampa su metà destra',
    foldedCardHint: 'A4 orizzontale a 300 dpi: disegna sulla metà destra, piega a metà e poi ancora a metà',
    foldBack: 'Retro · resta bianco (dietro la piega 1)', foldFront: 'Fronte · margine sicuro 1 cm',
    fold2: 'Piega 2 · si apre qui (evita volti e testo)', fold1: 'Piega 1 · resta chiusa',
    layout: 'Layout', cols2: '2 colonne', cols3: '3 colonne', grid: 'Griglia',
    selection: 'Selezione', noSelection: "Nessuna selezione · clicca un'immagine sul canvas", layers: 'Livelli', noLayers: '— vuoto —',
    up: 'Su', down: 'Giù', del: 'Elimina', rotShort: 'rot',
    format: 'Formato', quality: 'Qualità', downloadCollage: '↓ Scarica collage',
    shortcuts: 'Scorciatoie', kDrag: 'trascina angolo', kShiftDrag: '⇧+angolo', kRotate: 'ruota ○', kShiftRotate: '⇧+ruota ○', kLayer: 'PagSu / PagGiù', kDel: 'Canc',
    sMove: 'sposta · Shift = 10px', sResize: 'ridimensiona (proporzioni fisse)', sResizeFree: 'ridimensiona libero (deforma)',
    sRotate: 'rotazione libera', sRotateSnap: 'snap a 0° 15° 30° 45°…', sLayer: 'livello su/giù', sDelete: 'rimuovi',
    convertTitle: 'Converti immagine', source: 'Sorgente', target: 'Destinazione', targetFormat: 'Formato destinazione', cancel: 'Annulla', downloadConverted: '↓ Scarica convertita',
    notImage: '"{name}" non è un\'immagine', loadError: 'Errore caricamento {name}', badUrl: 'URL non valido',
    urlBlocked: "Impossibile usare questo URL: il sito non risponde o non permette l'accesso. Salva l'immagine sul PC e caricala da lì.",
    overlapBlocked: 'Posizione non valida: sovrapposizione bloccata', addFirst: 'Aggiungi prima delle immagini',
    layoutPartial: 'Usate le prime {used} immagini su {total}', canvasIsEmpty: 'Canvas vuoto', exporting: 'Esportazione in corso…',
    exported: 'Collage esportato', exportError: "Errore durante l'export: {msg}", convertError: 'Conversione non riuscita',
    overlapOff: 'Modalità: evita sovrapposizione', overlapOn: 'Modalità: consenti sovrapposizione', selectFirst: "Clicca prima un'immagine sul canvas per selezionarla",
  },
  en: {
    appTitle: 'Image Editor', untitled: 'untitled', renameHint: 'Double-click to rename',
    privacy: 'everything stays on your device',
    sourceCode: 'Source on GitHub', close: 'Close', tabImages: 'Images', download: 'Download', toBack: 'To back', toFront: 'To front', tapToAdd: 'Tap to choose images', trySample: 'Try an example', loadImages: 'Load images from your computer',
    sample1: 'sunset', sample2: 'valley', sample3: 'night', sample4: 'dunes',
    library: 'Library', dropHere: 'Drop images here', orBrowse: 'or click to browse',
    urlPlaceholder: 'https://… (image URL)', add: 'Add',
    noImages: 'No images yet', noImagesHint: 'add files or a URL ↑',
    toCanvas: '+ canvas', toCanvasHint: 'Add to the collage', convert: 'convert', convertHint: 'Convert format', remove: 'Remove',
    snap: 'Snap & guides', noOverlap: 'Avoid overlap', clear: 'Clear', clearHint: 'Clear canvas',
    canvasEmpty: 'Empty canvas', canvasEmptyHint: 'Drag an image from the library, or pick a layout.',
    exportPanel: 'Settings', canvasSize: 'Canvas size', width: 'Width', height: 'Height',
    square: 'Square', vertical: 'Vertical', foldedCard: 'Folded A4 card', foldedCardPx: '3508×2480 · prints on right half',
    foldedCardHint: 'Landscape A4 at 300 dpi: design on the right half, fold in half, then in half again',
    foldBack: 'Back · stays blank (behind fold 1)', foldFront: 'Front · 1 cm safe margin',
    fold2: 'Fold 2 · opens here (avoid faces and text)', fold1: 'Fold 1 · stays closed',
    layout: 'Layout', cols2: '2 columns', cols3: '3 columns', grid: 'Grid',
    selection: 'Selection', noSelection: 'Nothing selected · click an image on the canvas', layers: 'Layers', noLayers: '— empty —',
    up: 'Up', down: 'Down', del: 'Delete', rotShort: 'rot',
    format: 'Format', quality: 'Quality', downloadCollage: '↓ Download collage',
    shortcuts: 'Shortcuts', kDrag: 'drag corner', kShiftDrag: '⇧+corner', kRotate: 'rotate ○', kShiftRotate: '⇧+rotate ○', kLayer: 'PgUp / PgDn', kDel: 'Del',
    sMove: 'move · Shift = 10px', sResize: 'resize (fixed proportions)', sResizeFree: 'free resize (distorts)',
    sRotate: 'free rotation', sRotateSnap: 'snap to 0° 15° 30° 45°…', sLayer: 'layer up/down', sDelete: 'remove',
    convertTitle: 'Convert image', source: 'Source', target: 'Target', targetFormat: 'Target format', cancel: 'Cancel', downloadConverted: '↓ Download converted',
    notImage: '"{name}" is not an image', loadError: 'Could not load {name}', badUrl: 'Invalid URL',
    urlBlocked: 'This URL cannot be used: the site is unreachable or does not allow access. Save the image to your computer and load it from there.',
    overlapBlocked: 'Invalid position: overlap is blocked', addFirst: 'Add some images first',
    layoutPartial: 'Used the first {used} of {total} images', canvasIsEmpty: 'The canvas is empty', exporting: 'Exporting…',
    exported: 'Collage exported', exportError: 'Export failed: {msg}', convertError: 'Conversion failed',
    overlapOff: 'Mode: avoid overlap', overlapOn: 'Mode: allow overlap', selectFirst: 'Click an image on the canvas to select it first',
  },
};

let currentLang = (() => {
  try { const saved = localStorage.getItem('lang'); if (I18N[saved]) return saved; } catch {}
  return (navigator.language || '').toLowerCase().startsWith('it') ? 'it' : 'en';
})();

// t('chiave', { n: 3 }) → testo nella lingua corrente, con {n} sostituito
function t(key, vars) {
  return (I18N[currentLang][key] ?? key).replace(/\{(\w+)\}/g, (m, k) => (vars && k in vars ? vars[k] : m));
}

// Testi scritti nell'HTML: data-i18n per il contenuto, data-i18n-<attributo> per gli attributi
function applyI18n() {
  document.documentElement.lang = currentLang;
  document.title = t('appTitle');
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  for (const attr of ['title', 'placeholder', 'aria-label']) {
    document.querySelectorAll(`[data-i18n-${attr}]`).forEach(el => el.setAttribute(attr, t(el.getAttribute(`data-i18n-${attr}`))));
  }
  document.querySelectorAll('[data-lang]').forEach(b => {
    b.classList.toggle('active', b.dataset.lang === currentLang);
    b.setAttribute('aria-pressed', b.dataset.lang === currentLang);
  });
}

function setLang(lang) {
  currentLang = lang;
  try { localStorage.setItem('lang', lang); } catch {}
  applyI18n();
  window.dispatchEvent(new Event('langchange'));
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
  applyI18n();
});

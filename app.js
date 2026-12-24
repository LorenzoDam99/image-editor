/* =========================================================
   Editor Immagini — core app (vanilla JS)
   ========================================================= */

// ---------- State ----------
const state = {
  images: [],          // { id, name, src, format, w, h, status }
  items: [],           // collage items { id, imageId, x, y, w, h, rot, z }
  selectedId: null,
  canvas: { w: 1280, h: 720 },
  fold: null,          // 'card' = A4 piegato: guide di piega visibili solo nell'editor
  exportFormat: 'png',
  exportQuality: 0.92,
  snap: true,
  noOverlap: false,
  zoom: 1,
  nextZ: 1,
  projectName: '',     // vuoto = senza titolo
  convertingId: null,
  convFormat: 'png',
  convQuality: 0.92,
};

const $ = (s, p=document) => p.querySelector(s);
const $$ = (s, p=document) => [...p.querySelectorAll(s)];

const uid = () => Math.random().toString(36).slice(2, 9);
const esc = (s) => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// ---------- Toast ----------
function toast(msg, type='') {
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  const ic = type === 'error' ? '!' : type === 'warn' ? '!' : type === 'ok' ? '✓' : 'i';
  el.innerHTML = `<span class="icon">${ic}</span><span>${esc(msg)}</span>`;
  $('#toasts').appendChild(el);
  const ms = Math.max(2400, String(msg).length * 55); // i messaggi lunghi restano di più
  setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(20px)'; el.style.transition = 'all 0.2s'; }, ms);
  setTimeout(() => el.remove(), ms + 300);
}

// ---------- Image loading ----------
function loadImageMeta(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = rej;
    img.src = src;
  });
}

function detectFormat(name, src) {
  const m = (name || src || '').toLowerCase().match(/\.(png|jpe?g|webp|gif|svg|bmp|avif)(\?|$|#)/);
  if (m) return m[1].replace('jpeg','jpg').toUpperCase();
  if (src && src.startsWith('data:image/')) {
    return src.split(';')[0].split('/')[1].replace('jpeg','jpg').toUpperCase();
  }
  return 'IMG';
}

async function addImageFromFile(file) {
  if (!file.type.startsWith('image/')) {
    toast(t('notImage', { name: file.name }), 'error');
    return;
  }
  const id = uid();
  const reader = new FileReader();
  const placeholder = { id, name: file.name, src: '', format: detectFormat(file.name), w: 0, h: 0, status: 'loading' };
  state.images.push(placeholder);
  renderLibrary();

  reader.onload = async (e) => {
    try {
      const src = e.target.result;
      const meta = await loadImageMeta(src);
      Object.assign(placeholder, { src, w: meta.w, h: meta.h, status: 'ok' });
      renderLibrary();
    } catch {
      placeholder.status = 'error';
      renderLibrary();
      toast(t('loadError', { name: file.name }), 'error');
    }
  };
  reader.onerror = () => {
    placeholder.status = 'error';
    renderLibrary();
  };
  reader.readAsDataURL(file);
}

// L'immagine viene scaricata subito dal browser, senza servizi intermedi: da qui
// in poi è un file locale come gli altri e si può sempre esportare.
async function addImageFromUrl(url) {
  if (!url) return;
  if (!/^(https?:\/\/|data:image\/)/i.test(url)) { toast(t('badUrl'), 'error'); return; }
  try {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const blob = await resp.blob();
    if (!blob.type.startsWith('image/')) throw new Error(blob.type || 'tipo sconosciuto');
    const ext = blob.type.split('/')[1].split('+')[0].replace('jpeg', 'jpg');
    let name = url.startsWith('data:') ? '' : decodeURIComponent(new URL(url).pathname.split('/').pop());
    if (!/\.\w{2,5}$/.test(name)) name = `${name || 'immagine'}.${ext}`;
    addImageFromFile(new File([blob], name, { type: blob.type }));
  } catch (err) {
    console.warn('URL non utilizzabile:', err);
    toast(t('urlBlocked'), 'error');
  }
}

// ---------- Library render ----------
function renderLibrary() {
  const grid = $('#libGrid');
  const empty = $('#libEmpty');
  $('#libCount').textContent = state.images.length;
  if (state.images.length === 0) {
    empty.style.display = '';
    grid.style.display = 'none';
    return;
  }
  empty.style.display = 'none';
  grid.style.display = '';
  grid.innerHTML = '';
  for (const img of state.images) {
    const card = document.createElement('div');
    card.className = 'card' + (img.status === 'loading' ? ' loading' : '') + (img.status === 'error' ? ' error' : '');
    card.draggable = img.status === 'ok';
    card.dataset.imgId = img.id;
    card.innerHTML = `
      <div class="thumb">
        <span class="badge">${img.format}</span>
        ${img.status === 'ok' ? `<img src="${img.src}" alt="">` : ''}
      </div>
      <div class="meta">
        <div class="name" title="${esc(img.name)}">${esc(img.name)}</div>
        <div class="dims">${img.w && img.h ? `${img.w}×${img.h}` : '—'}</div>
      </div>
      <div class="actions">
        <button class="primary" data-act="add" title="${t('toCanvasHint')}">${t('toCanvas')}</button>
        <button data-act="convert" title="${t('convertHint')}">${t('convert')}</button>
        <button class="danger" data-act="remove" title="${t('remove')}">✕</button>
      </div>
    `;
    grid.appendChild(card);

    card.addEventListener('dragstart', (e) => {
      if (img.status !== 'ok') { e.preventDefault(); return; }
      e.dataTransfer.setData('text/x-img-id', img.id);
      e.dataTransfer.effectAllowed = 'copy';
      card.classList.add('dragging');
    });
    card.addEventListener('dragend', () => card.classList.remove('dragging'));

    card.querySelectorAll('button').forEach(b => {
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const act = b.dataset.act;
        if (act === 'add') { addToCanvas(img.id); openPanel(null); }
        else if (act === 'remove') removeImage(img.id);
        else if (act === 'convert') openConvertModal(img.id);
      });
    });
  }
}

function removeImage(id) {
  state.images = state.images.filter(i => i.id !== id);
  state.items = state.items.filter(it => it.imageId !== id);
  if (state.selectedId && !state.items.find(i => i.id === state.selectedId)) state.selectedId = null;
  renderLibrary();
  renderCanvas();
}

// ---------- Canvas ----------
function renderCanvas() {
  const canvas = $('#canvas');
  const wrap = $('#canvasWrap');
  // Compute display scale to fit stage
  const stage = $('#stage');
  const pad = getComputedStyle(stage);
  const stageW = stage.clientWidth - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight);
  const stageH = stage.clientHeight - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom);
  const sX = stageW / state.canvas.w;
  const sY = stageH / state.canvas.h;
  const s = Math.min(1, sX, sY);
  state.zoom = s;
  wrap.style.width = (state.canvas.w * s) + 'px';
  wrap.style.height = (state.canvas.h * s) + 'px';
  canvas.style.width = state.canvas.w + 'px';
  canvas.style.height = state.canvas.h + 'px';
  canvas.style.transform = `scale(${s})`;
  canvas.style.transformOrigin = 'top left';
  wrap.style.setProperty('--inv-zoom', 1 / s);
  const layer = $('#selLayer');
  layer.style.width = canvas.style.width;
  layer.style.height = canvas.style.height;
  layer.style.transform = canvas.style.transform;
  renderFoldGuides();

  $('#canvasInfo').innerHTML = `<b>${state.canvas.w} × ${state.canvas.h}</b> · zoom ${Math.round(s*100)}%`;

  // empty state
  $('#canvasEmpty').style.display = state.items.length === 0 ? '' : 'none';

  // render items
  $$('.c-item', canvas).forEach(e => e.remove());
  for (const it of state.items.sort((a,b) => a.z - b.z)) {
    const img = state.images.find(i => i.id === it.imageId);
    if (!img) continue;
    const el = document.createElement('div');
    el.className = 'c-item';
    el.dataset.id = it.id;
    el.style.left = it.x + 'px';
    el.style.top = it.y + 'px';
    el.style.width = it.w + 'px';
    el.style.height = it.h + 'px';
    el.style.transform = `rotate(${it.rot}deg)`;
    el.style.zIndex = it.z;
    el.innerHTML = `<img src="${img.src}" alt=""><div class="frame"></div>`;
    canvas.appendChild(el);
    bindItem(el, it);
  }
  renderSelection();
  renderInspector();
  renderLayers();
}

// Riquadro e maniglie dell'immagine selezionata, su un livello sopra al canvas
function renderSelection() {
  const layer = $('#selLayer');
  layer.innerHTML = '';
  const it = state.items.find(i => i.id === state.selectedId);
  $('#selBar').hidden = !it;
  if (!it) return;
  const box = document.createElement('div');
  box.className = 'sel-box';
  box.dataset.id = it.id;
  box.innerHTML = ['nw', 'ne', 'sw', 'se', 'rot'].map(k => `<div class="handle ${k}" data-h="${k}"></div>`).join('');
  layer.appendChild(box);
  updateItemEl(it);
  box.querySelectorAll('.handle').forEach(h => {
    h.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary) return; // secondo dito
      e.stopPropagation();
      e.preventDefault();
      const type = h.dataset.h;
      if (type === 'rot') startRotate(e, it);
      else startResize(e, it, type);
    });
  });
}

// ---------- Folded card guides ----------
// A4 orizzontale: si stampa sulla metà destra. Piega 1 (verticale) resta chiusa
// e dà lo spessore, piega 2 (orizzontale) è quella che il destinatario apre.
const FOLD_SAFE_PX = 118; // 10 mm a 300 dpi
function renderFoldGuides() {
  const canvas = $('#canvas');
  $$('.fold-guides', canvas).forEach(e => e.remove());
  if (state.fold !== 'card') return;
  const { w, h } = state.canvas;
  const m = FOLD_SAFE_PX;
  const el = document.createElement('div');
  el.className = 'fold-guides';
  el.innerHTML = `
    <div class="fg-back"></div>
    <div class="fg-label" style="left:${m/2}px; top:${m/2}px;">${t('foldBack')}</div>
    <div class="fg-fold v"></div>
    <div class="fg-fold h"></div>
    <div class="fg-safe" style="left:${w/2 + m}px; top:${m}px; width:${w/2 - 2*m}px; height:${h - 2*m}px;"></div>
    <div class="fg-label" style="left:${w/2 + m/2}px; top:${m/4}px;">${t('foldFront')}</div>
    <div class="fg-label" style="right:${m/2}px; top:calc(50% + ${m/4}px);">${t('fold2')}</div>
    <div class="fg-label" style="left:calc(50% + ${m/4}px); bottom:${m/2}px;">${t('fold1')}</div>
  `;
  canvas.appendChild(el);
}

// ---------- Add to canvas ----------
function addToCanvas(imgId, dropX, dropY) {
  const img = state.images.find(i => i.id === imgId);
  if (!img || img.status !== 'ok') return;
  // Default size: fit within ~40% of canvas, preserving aspect
  const maxW = state.canvas.w * 0.4;
  const maxH = state.canvas.h * 0.4;
  let w = img.w, h = img.h;
  const r = Math.min(maxW / w, maxH / h, 1);
  w *= r; h *= r;
  const x = dropX != null ? dropX - w/2 : (state.canvas.w - w) / 2 + (Math.random()-0.5)*40;
  const y = dropY != null ? dropY - h/2 : (state.canvas.h - h) / 2 + (Math.random()-0.5)*40;
  const item = {
    id: uid(),
    imageId: imgId,
    x: Math.round(clamp(x, 0, state.canvas.w - w)),
    y: Math.round(clamp(y, 0, state.canvas.h - h)),
    w: Math.round(w),
    h: Math.round(h),
    rot: 0,
    z: state.nextZ++,
  };
  state.items.push(item);
  state.selectedId = item.id;
  renderCanvas();
}

function clamp(v, mi, ma) { return Math.max(mi, Math.min(ma, v)); }

// ---------- Item drag / resize / rotate ----------
function bindItem(el, it) {
  el.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) return;
    e.preventDefault();
    state.selectedId = it.id;
    // Non si ridisegna il canvas: togliere l'elemento sotto al dito interromperebbe il trascinamento
    renderSelection();
    renderInspector();
    renderLayers();
    startDrag(e, it);
  });
}

function getStagePoint(e) {
  const rect = $('#canvas').getBoundingClientRect();
  const z = state.zoom;
  return { x: (e.clientX - rect.left) / z, y: (e.clientY - rect.top) / z };
}

// Mouse, dito e penna: chiama move finché non si rilascia (o il sistema interrompe il gesto), poi up
function trackPointer(move, up) {
  const onMove = (e) => { if (e.isPrimary) move(e); };
  const end = (e) => {
    if (!e.isPrimary) return;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', end);
    window.removeEventListener('pointercancel', end);
    up();
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
}

function startDrag(e, it) {
  const start = getStagePoint(e);
  const sx = it.x, sy = it.y;
  const move = (ev) => {
    const p = getStagePoint(ev);
    let nx = sx + (p.x - start.x);
    let ny = sy + (p.y - start.y);
    // snap
    const snapped = applySnap(it, nx, ny);
    nx = snapped.x; ny = snapped.y;
    it.x = Math.round(nx);
    it.y = Math.round(ny);
    updateItemEl(it);
    checkCollisions(it);
    showDimLabel(it);
  };
  const up = () => {
    clearGuides();
    clearDimLabel();
    // resolve invalid placement if anti-overlap
    if (state.noOverlap && hasAnyOverlap(it)) {
      // revert
      it.x = sx; it.y = sy;
      updateItemEl(it);
      toast(t('overlapBlocked'), 'warn');
    }
    // clear collide flag
    document.querySelectorAll('.c-item.collide').forEach(e => e.classList.remove('collide'));
    document.querySelectorAll('.c-item.invalid').forEach(e => e.classList.remove('invalid'));
    renderInspector();
  };
  trackPointer(move, up);
}

function startResize(e, it, corner) {
  const start = getStagePoint(e);
  const s = { x: it.x, y: it.y, w: it.w, h: it.h };
  const aspect = it.w / it.h;
  const move = (ev) => {
    const p = getStagePoint(ev);
    let dx = p.x - start.x;
    let dy = p.y - start.y;
    let nx = s.x, ny = s.y, nw = s.w, nh = s.h;
    if (corner === 'se') { nw = s.w + dx; nh = s.h + dy; }
    else if (corner === 'ne') { nw = s.w + dx; nh = s.h - dy; ny = s.y + dy; }
    else if (corner === 'sw') { nw = s.w - dx; nh = s.h + dy; nx = s.x + dx; }
    else if (corner === 'nw') { nw = s.w - dx; nh = s.h - dy; nx = s.x + dx; ny = s.y + dy; }
    if (ev.shiftKey === false) {
      // keep aspect
      if (Math.abs(nw - s.w) > Math.abs(nh - s.h)) { nh = nw / aspect; }
      else { nw = nh * aspect; }
      if (corner === 'nw') { nx = s.x + s.w - nw; ny = s.y + s.h - nh; }
      if (corner === 'ne') { ny = s.y + s.h - nh; }
      if (corner === 'sw') { nx = s.x + s.w - nw; }
    }
    nw = Math.max(20, nw); nh = Math.max(20, nh);
    it.x = Math.round(nx); it.y = Math.round(ny);
    it.w = Math.round(nw); it.h = Math.round(nh);
    updateItemEl(it);
    showDimLabel(it);
  };
  const up = () => {
    clearDimLabel();
    renderInspector();
  };
  trackPointer(move, up);
}

function startRotate(e, it) {
  const rect = $(`.c-item[data-id="${it.id}"]`).getBoundingClientRect();
  const cx = rect.left + rect.width/2;
  const cy = rect.top + rect.height/2;
  const startA = Math.atan2(e.clientY - cy, e.clientX - cx);
  const sr = it.rot;
  const move = (ev) => {
    const a = Math.atan2(ev.clientY - cy, ev.clientX - cx);
    let deg = sr + (a - startA) * 180 / Math.PI;
    if (ev.shiftKey) deg = Math.round(deg / 15) * 15;
    it.rot = Math.round(deg);
    updateItemEl(it);
    showDimLabel(it);
  };
  const up = () => {
    clearDimLabel();
    renderInspector();
  };
  trackPointer(move, up);
}

function updateItemEl(it) {
  // l'immagine nel canvas e, se è selezionata, il suo riquadro sul livello sopra
  document.querySelectorAll(`.c-item[data-id="${it.id}"], .sel-box[data-id="${it.id}"]`).forEach(el => {
    el.style.left = it.x + 'px';
    el.style.top = it.y + 'px';
    el.style.width = it.w + 'px';
    el.style.height = it.h + 'px';
    el.style.transform = `rotate(${it.rot}deg)`;
  });
}

// ---------- Snap & guides ----------
const SNAP_PX = 6; // distanza di aggancio sullo schermo, uguale a ogni zoom
function applySnap(it, nx, ny) {
  if (!state.snap) { clearGuides(); return { x: nx, y: ny }; }
  const guides = [];
  const thresh = SNAP_PX / state.zoom;
  const w = it.w, h = it.h;
  // candidate edges of moving item
  const movEdges = {
    l: nx, r: nx + w, cx: nx + w/2,
    t: ny, b: ny + h, cy: ny + h/2,
  };
  // canvas edges
  const cx = state.canvas.w / 2;
  const cy = state.canvas.h / 2;
  const verticals = [
    { v: 0, kind: 'canvas' },
    { v: state.canvas.w, kind: 'canvas' },
    { v: cx, kind: 'center' },
  ];
  if (state.fold === 'card') {
    verticals.push({ v: state.canvas.w * 3/4, kind: 'center' });
    verticals.push({ v: cx + FOLD_SAFE_PX, kind: 'canvas' }, { v: state.canvas.w - FOLD_SAFE_PX, kind: 'canvas' });
  }
  const horizontals = [
    { v: 0, kind: 'canvas' },
    { v: state.canvas.h, kind: 'canvas' },
    { v: cy, kind: 'center' },
  ];
  if (state.fold === 'card') {
    horizontals.push({ v: FOLD_SAFE_PX, kind: 'canvas' }, { v: state.canvas.h - FOLD_SAFE_PX, kind: 'canvas' });
  }
  for (const other of state.items) {
    if (other.id === it.id) continue;
    verticals.push({ v: other.x, kind: 'item' });
    verticals.push({ v: other.x + other.w, kind: 'item' });
    verticals.push({ v: other.x + other.w/2, kind: 'item' });
    horizontals.push({ v: other.y, kind: 'item' });
    horizontals.push({ v: other.y + other.h, kind: 'item' });
    horizontals.push({ v: other.y + other.h/2, kind: 'item' });
  }
  let bestX = null;
  for (const g of verticals) {
    for (const [key, val] of [['l', movEdges.l],['r', movEdges.r],['cx', movEdges.cx]]) {
      const d = g.v - val;
      if (Math.abs(d) < thresh && (!bestX || Math.abs(d) < Math.abs(bestX.d))) {
        bestX = { d, key, line: g.v, kind: g.kind };
      }
    }
  }
  let bestY = null;
  for (const g of horizontals) {
    for (const [key, val] of [['t', movEdges.t],['b', movEdges.b],['cy', movEdges.cy]]) {
      const d = g.v - val;
      if (Math.abs(d) < thresh && (!bestY || Math.abs(d) < Math.abs(bestY.d))) {
        bestY = { d, key, line: g.v, kind: g.kind };
      }
    }
  }
  if (bestX) { nx += bestX.d; guides.push({ axis: 'v', pos: bestX.line, kind: bestX.kind }); }
  if (bestY) { ny += bestY.d; guides.push({ axis: 'h', pos: bestY.line, kind: bestY.kind }); }
  drawGuides(guides);
  return { x: nx, y: ny };
}

function drawGuides(guides) {
  clearGuides();
  const canvas = $('#canvas');
  for (const g of guides) {
    const el = document.createElement('div');
    el.className = 'guide ' + g.axis + (g.kind === 'center' ? ' center' : '');
    if (g.axis === 'v') el.style.left = g.pos + 'px';
    else el.style.top = g.pos + 'px';
    canvas.appendChild(el);
  }
}
function clearGuides() {
  document.querySelectorAll('.guide').forEach(e => e.remove());
}

function showDimLabel(it) {
  clearDimLabel();
  const lbl = document.createElement('div');
  lbl.className = 'dimlabel';
  lbl.id = 'dimlabel';
  lbl.textContent = `${Math.round(it.w)} × ${Math.round(it.h)} · ${it.rot}°`;
  lbl.style.left = (it.x) + 'px';
  lbl.style.top = it.y + 'px';
  $('#selLayer').appendChild(lbl);
}
function clearDimLabel() {
  const el = document.getElementById('dimlabel');
  if (el) el.remove();
}

// ---------- Collisions ----------
function rectsOverlap(a, b, margin=0) {
  return !(a.x + a.w + margin <= b.x ||
           b.x + b.w + margin <= a.x ||
           a.y + a.h + margin <= b.y ||
           b.y + b.h + margin <= a.y);
}
function hasAnyOverlap(it) {
  return state.items.some(o => o.id !== it.id && rectsOverlap(it, o));
}
function checkCollisions(it) {
  const PROX = 8;
  let near = false;
  let coll = false;
  for (const o of state.items) {
    if (o.id === it.id) continue;
    if (rectsOverlap(it, o)) { coll = true; break; }
    if (rectsOverlap(it, o, PROX)) near = true;
  }
  const el = document.querySelector(`.c-item[data-id="${it.id}"]`);
  if (!el) return;
  el.classList.toggle('collide', near && !coll);
  el.classList.toggle('invalid', coll && state.noOverlap);
}

// ---------- Inspector & Layers ----------
const ITEM_PRESETS = [
  { label: '640×360',  w: 640,  h: 360  },
  { label: '960×540',  w: 960,  h: 540  },
  { label: '1280×720', w: 1280, h: 720  },
  { label: '480×480',  w: 480,  h: 480  },
  { label: '600×800',  w: 600,  h: 800  },
  { label: '400×300',  w: 400,  h: 300  },
];

function renderInspector() {
  const insp = $('#inspector');
  const sel = state.items.find(i => i.id === state.selectedId);
  if (!sel) {
    insp.className = 'inspector empty';
    insp.textContent = t('noSelection');
    return;
  }
  insp.className = 'inspector';
  insp.innerHTML = `
    <div class="insp-presets">
      ${ITEM_PRESETS.map(p => `<button class="insp-preset" data-w="${p.w}" data-h="${p.h}">${p.label}</button>`).join('')}
    </div>
    <div class="kv">
      <label>x · y</label>
      <input type="number" aria-label="x" data-k="x" value="${sel.x}">
      <input type="number" aria-label="y" data-k="y" value="${sel.y}">
    </div>
    <div class="kv">
      <label>w · h</label>
      <input type="number" aria-label="w" data-k="w" value="${sel.w}">
      <input type="number" aria-label="h" data-k="h" value="${sel.h}">
    </div>
    <div class="kv">
      <label>${t('rotShort')}</label>
      <input type="number" aria-label="rot" data-k="rot" value="${sel.rot}" style="grid-column: span 2;">
    </div>
  `;
  insp.querySelectorAll('input').forEach(inp => {
    inp.addEventListener('change', () => {
      const k = inp.dataset.k;
      const v = parseFloat(inp.value) || 0;
      sel[k] = v;
      renderCanvas();
    });
  });
  insp.querySelectorAll('.insp-preset').forEach(btn => {
    btn.addEventListener('click', () => {
      sel.w = parseInt(btn.dataset.w);
      sel.h = parseInt(btn.dataset.h);
      renderCanvas();
    });
  });
}

function toFront(it) { it.z = state.nextZ++; renderCanvas(); }
function toBack(it) { it.z = Math.min(...state.items.map(i => i.z)) - 1; renderCanvas(); }
function removeItem(it) {
  state.items = state.items.filter(i => i.id !== it.id);
  if (state.selectedId === it.id) state.selectedId = null;
  renderCanvas();
}

function renderLayers() {
  const list = $('#layerList');
  list.innerHTML = '';
  if (state.items.length === 0) {
    list.innerHTML = `<div style="font-family:var(--font-mono);font-size:11px;color:var(--text-3);text-align:center;padding:8px;">${t('noLayers')}</div>`;
    return;
  }
  for (const it of [...state.items].sort((a,b) => b.z - a.z)) {
    const img = state.images.find(i => i.id === it.imageId);
    if (!img) continue;
    const row = document.createElement('div');
    row.className = 'layer-row' + (it.id === state.selectedId ? ' selected' : '');
    row.innerHTML = `
      <div class="thumb-tiny"><img src="${img.src}"></div>
      <span class="name">${esc(img.name)}</span>
      <button class="lyr-btn" data-act="up" title="${t('up')}">↑</button>
      <button class="lyr-btn" data-act="dn" title="${t('down')}">↓</button>
      <button class="lyr-btn" data-act="del" title="${t('del')}">✕</button>
    `;
    row.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      state.selectedId = it.id;
      renderCanvas();
    });
    row.querySelectorAll('button').forEach(b => {
      b.addEventListener('click', () => {
        const act = b.dataset.act;
        if (act === 'up') toFront(it);
        else if (act === 'dn') toBack(it);
        else if (act === 'del') removeItem(it);
      });
    });
    list.appendChild(row);
  }
}

// ---------- Quick layouts ----------
function applyLayout(kind) {
  const okImgs = state.images.filter(i => i.status === 'ok');
  if (okImgs.length < 1) { toast(t('addFirst'), 'warn'); return; }
  state.items = [];
  state.selectedId = null;
  const W = state.canvas.w, H = state.canvas.h;
  const pad = 16;

  let cells = [];
  if (kind === '2col') {
    const cw = (W - 3*pad) / 2;
    cells = [{x:pad,y:pad,w:cw,h:H-2*pad},{x:pad*2+cw,y:pad,w:cw,h:H-2*pad}];
  } else if (kind === '3col') {
    const cw = (W - 4*pad) / 3;
    cells = [0,1,2].map(i => ({x:pad + i*(cw+pad), y:pad, w:cw, h:H-2*pad}));
  } else if (kind === 'grid') {
    const n = okImgs.length;
    const cols = Math.ceil(Math.sqrt(n));
    const rows = Math.ceil(n / cols);
    const cw = (W - (cols+1)*pad) / cols;
    const ch = (H - (rows+1)*pad) / rows;
    for (let r=0;r<rows;r++) for (let c=0;c<cols;c++) {
      cells.push({x:pad + c*(cw+pad), y:pad + r*(ch+pad), w:cw, h:ch});
    }
  }
  okImgs.forEach((img, i) => {
    const cell = cells[i];
    if (!cell) return;
    // Intera e centrata nella cella: le proporzioni della foto non cambiano
    const k = Math.min(cell.w / img.w, cell.h / img.h);
    const w = img.w * k, h = img.h * k;
    state.items.push({
      id: uid(), imageId: img.id,
      x: Math.round(cell.x + (cell.w - w) / 2), y: Math.round(cell.y + (cell.h - h) / 2),
      w: Math.round(w), h: Math.round(h),
      rot: 0, z: state.nextZ++,
    });
  });
  if (okImgs.length > cells.length) toast(t('layoutPartial', { used: cells.length, total: okImgs.length }));
  renderCanvas();
}

// ---------- Export ----------
async function exportCanvas() {
  if (state.items.length === 0) { toast(t('canvasIsEmpty'), 'warn'); return; }
  toast(t('exporting'));
  try {
    const canvas = document.createElement('canvas');
    canvas.width = state.canvas.w;
    canvas.height = state.canvas.h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const sorted = [...state.items].sort((a,b) => a.z - b.z);
    for (const it of sorted) {
      const img = state.images.find(i => i.id === it.imageId);
      if (!img) continue;
      const el = await loadImg(img.src);
      ctx.save();
      ctx.translate(it.x + it.w/2, it.y + it.h/2);
      ctx.rotate(it.rot * Math.PI / 180);
      ctx.drawImage(el, -it.w/2, -it.h/2, it.w, it.h);
      ctx.restore();
    }

    const fmt = state.exportFormat;
    const mime = fmt === 'png' ? 'image/png' : fmt === 'jpg' ? 'image/jpeg' : 'image/webp';
    const baseName = (state.projectName || 'collage').replace(/[\\/:*?"<>|]/g, '_');
    await downloadCanvas(canvas, mime, state.exportQuality, `${baseName}-${state.canvas.w}x${state.canvas.h}.${fmt}`);
    toast(t('exported'), 'ok');
  } catch (err) {
    console.error('exportCanvas error:', err);
    toast(t('exportError', { msg: err.message || err }), 'error');
  }
}

function loadImg(src) {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });
}

// Come file e non come data URL: sui telefoni le immagini grandi non partirebbero
async function downloadCanvas(canvas, mime, quality, filename) {
  const blob = await new Promise(res => canvas.toBlob(res, mime, quality));
  if (!blob) throw new Error(`${canvas.width}×${canvas.height}`);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// ---------- Conversion modal ----------
function openConvertModal(id) {
  const img = state.images.find(i => i.id === id);
  if (!img || img.status !== 'ok') return;
  state.convertingId = id;
  state.convFormat = 'png';
  state.convQuality = 0.92;
  $('#convPreview').innerHTML = `<img src="${img.src}">`;
  $('#convFrom').textContent = `${img.format} · ${img.w}×${img.h}`;
  $('#convName').textContent = img.name;
  updateConvUI();
  $('#convModal').classList.remove('hidden');
}
function updateConvUI() {
  $$('[data-target="convert"] .format-tab').forEach(tab => tab.classList.toggle('active', tab.dataset.fmt === state.convFormat));
  $('#convDest').textContent = state.convFormat.toUpperCase();
  $('#convQualityRow').style.display = state.convFormat === 'png' ? 'none' : '';
  $('#convQVal').textContent = Math.round(state.convQuality * 100) + '%';
  $('#convQ').value = state.convQuality;
}
function closeConvertModal() {
  $('#convModal').classList.add('hidden');
  state.convertingId = null;
}
async function doConvert() {
  const img = state.images.find(i => i.id === state.convertingId);
  if (!img) return;
  try {
    const el = await loadImg(img.src);
    const c = document.createElement('canvas');
    c.width = el.naturalWidth; c.height = el.naturalHeight;
    const ctx = c.getContext('2d');
    if (state.convFormat === 'jpg') { // il JPG non ha trasparenza
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0,0,c.width,c.height);
    }
    ctx.drawImage(el, 0, 0);
    const mime = state.convFormat === 'png' ? 'image/png' : state.convFormat === 'jpg' ? 'image/jpeg' : 'image/webp';
    const base = img.name.replace(/\.[^.]+$/, '');
    await downloadCanvas(c, mime, state.convQuality, `${base}.${state.convFormat}`);
    toast(`${img.name} → ${state.convFormat.toUpperCase()}`, 'ok');
    closeConvertModal();
  } catch (err) {
    console.error('doConvert error:', err);
    toast(t('convertError'), 'error');
  }
}

// Apre un pannello ('left' o 'right') e chiude l'altro; null li chiude entrambi.
// Su computer i pannelli sono sempre visibili e la classe non ha effetto.
function openPanel(side) {
  for (const s of ['left', 'right']) {
    $(`.panel.${s}`).classList.toggle('open', s === side);
    $(`[data-open-panel="${s}"]`).classList.toggle('on', s === side);
  }
  $('#stage').classList.toggle('with-panel', !!side);
}

// ---------- Bindings ----------
function init() {
  // Drop zone
  const dz = $('#dropZone');
  dz.addEventListener('click', () => $('#fileInput').click());
  dz.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#fileInput').click(); }
  });
  $('#fileInput').addEventListener('click', (e) => e.stopPropagation()); // sta dentro la zona: non deve riaprirla
  $('#sampleBtn').addEventListener('click', loadSample);
  dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('dragover'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
  dz.addEventListener('drop', (e) => {
    e.preventDefault();
    dz.classList.remove('dragover');
    [...e.dataTransfer.files].forEach(addImageFromFile);
  });
  $('#fileInput').addEventListener('change', (e) => {
    [...e.target.files].forEach(addImageFromFile);
    e.target.value = '';
  });

  // URL add
  $('#urlAdd').addEventListener('click', () => {
    const v = $('#urlInput').value.trim();
    addImageFromUrl(v);
    $('#urlInput').value = '';
  });
  $('#urlInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') $('#urlAdd').click();
  });

  // Canvas drop
  const stage = $('#stage');
  const canvas = $('#canvas');
  stage.addEventListener('dragover', (e) => {
    if (e.dataTransfer.types.includes('text/x-img-id')) {
      e.preventDefault();
      canvas.classList.add('dropping');
    }
  });
  stage.addEventListener('dragleave', (e) => {
    if (e.target === stage) canvas.classList.remove('dropping');
  });
  stage.addEventListener('drop', (e) => {
    canvas.classList.remove('dropping');
    const id = e.dataTransfer.getData('text/x-img-id');
    if (!id) return;
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const z = state.zoom;
    const x = (e.clientX - rect.left) / z;
    const y = (e.clientY - rect.top) / z;
    addToCanvas(id, x, y);
  });

  // Click canvas blank → deselect
  stage.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.c-item, .canvas-empty .btn')) {
      state.selectedId = null;
      renderCanvas();
    }
  });

  // Canvas size presets
  $$('.preset').forEach(p => {
    p.addEventListener('click', () => {
      const [w, h] = p.dataset.size.split('x').map(Number);
      state.canvas.w = w; state.canvas.h = h;
      state.fold = p.dataset.fold || null;
      $('#cw').value = w; $('#ch').value = h;
      $$('.preset').forEach(x => x.classList.toggle('active', x === p));
      renderCanvas();
    });
  });
  $('#cw').addEventListener('change', () => {
    state.canvas.w = parseInt($('#cw').value) || 100;
    state.fold = null;
    $$('.preset').forEach(x => x.classList.remove('active'));
    renderCanvas();
  });
  $('#ch').addEventListener('change', () => {
    state.canvas.h = parseInt($('#ch').value) || 100;
    state.fold = null;
    $$('.preset').forEach(x => x.classList.remove('active'));
    renderCanvas();
  });

  // Layouts
  $$('.layout-card').forEach(c => {
    c.addEventListener('click', () => { applyLayout(c.dataset.layout); openPanel(null); });
  });

  // Toolbar toggles
  $('#snapToggle').addEventListener('click', () => {
    state.snap = !state.snap;
    $('#snapToggle').classList.toggle('on', state.snap);
  });
  $('#overlapToggle').addEventListener('click', () => {
    state.noOverlap = !state.noOverlap;
    $('#overlapToggle').classList.toggle('on', state.noOverlap);
    toast(t(state.noOverlap ? 'overlapOff' : 'overlapOn'));
  });

  // Export
  $$('#expTabs .format-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      state.exportFormat = tab.dataset.fmt;
      $$('#expTabs .format-tab').forEach(x => x.classList.toggle('active', x === tab));
      $('#expQualityRow').style.display = tab.dataset.fmt === 'png' ? 'none' : '';
    });
  });
  $$('[data-target="convert"] .format-tab').forEach(tab => {
    tab.addEventListener('click', () => { state.convFormat = tab.dataset.fmt; updateConvUI(); });
  });
  $('#expQ').addEventListener('input', () => {
    state.exportQuality = parseFloat($('#expQ').value);
    $('#expQVal').textContent = Math.round(state.exportQuality * 100) + '%';
  });
  $('#exportBtn').addEventListener('click', exportCanvas);
  $('#clearCanvas').addEventListener('click', () => {
    if (state.items.length === 0) return;
    state.items = [];
    state.selectedId = null;
    renderCanvas();
  });

  // Telefono e tablet: barra in basso, pannelli e azioni sull'immagine selezionata
  $$('[data-open-panel]').forEach(btn => btn.addEventListener('click', () => {
    const side = btn.dataset.openPanel;
    openPanel($(`.panel.${side}`).classList.contains('open') ? null : side);
  }));
  $$('[data-close-panel]').forEach(btn => btn.addEventListener('click', () => openPanel(null)));
  $('#mobileExport').addEventListener('click', () => { openPanel(null); exportCanvas(); });
  $$('#selBar button').forEach(btn => btn.addEventListener('click', () => {
    const it = state.items.find(i => i.id === state.selectedId);
    if (it) ({ back: toBack, front: toFront, del: removeItem })[btn.dataset.sel](it);
  }));

  // Convert modal
  $('#convClose').addEventListener('click', closeConvertModal);
  $('#convCancel').addEventListener('click', closeConvertModal);
  $('#convDo').addEventListener('click', doConvert);
  $('#convQ').addEventListener('input', () => {
    state.convQuality = parseFloat($('#convQ').value);
    $('#convQVal').textContent = Math.round(state.convQuality * 100) + '%';
  });

  // Keyboard
  const KB_KEYS = ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Delete','Backspace','[',']','PageUp','PageDown'];
  let _noSelToastAt = 0;
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;
    const sel = state.items.find(i => i.id === state.selectedId);
    if (!sel) {
      if (KB_KEYS.includes(e.key)) {
        e.preventDefault();
        const now = Date.now();
        if (now - _noSelToastAt > 2500) {
          _noSelToastAt = now;
          toast(t('selectFirst'), 'warn');
        }
      }
      return;
    }
    const step = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowLeft') { sel.x -= step; updateItemEl(sel); renderInspector(); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { sel.x += step; updateItemEl(sel); renderInspector(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { sel.y -= step; updateItemEl(sel); renderInspector(); e.preventDefault(); }
    else if (e.key === 'ArrowDown') { sel.y += step; updateItemEl(sel); renderInspector(); e.preventDefault(); }
    else if (e.key === 'Delete' || e.key === 'Backspace') {
      removeItem(sel);
      e.preventDefault();
    }
    else if (e.key === ']' || e.key === 'PageUp') { toFront(sel); e.preventDefault(); }
    else if (e.key === '[' || e.key === 'PageDown') { toBack(sel); e.preventDefault(); }
  });

  // Nome del progetto: doppio clic per cambiarlo, Esc per annullare
  const crumbName = $('#crumbName');
  const showProjectName = () => { crumbName.textContent = state.projectName || t('untitled'); };
  showProjectName();
  crumbName.addEventListener('dblclick', () => {
    const inp = document.createElement('input');
    inp.className = 'crumb-input';
    inp.type = 'text';
    inp.value = state.projectName;
    inp.placeholder = t('untitled');
    crumbName.classList.add('editing');
    crumbName.insertAdjacentElement('afterend', inp);
    inp.focus();
    inp.select();
    let closed = false; // togliere il campo fa scattare anche "blur"
    const close = (save) => {
      if (closed) return;
      closed = true;
      if (save) state.projectName = inp.value.trim();
      showProjectName();
      crumbName.classList.remove('editing');
      inp.remove();
    };
    inp.addEventListener('blur', () => close(true));
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { close(true); e.preventDefault(); }
      if (e.key === 'Escape') close(false);
      e.stopPropagation();
    });
  });

  window.addEventListener('langchange', () => { showProjectName(); renderLibrary(); renderCanvas(); });

  // Resize
  window.addEventListener('resize', () => renderCanvas());

  renderLibrary();
  renderCanvas();
}

// ---------- Esempio ----------
// Quattro paesaggi disegnati al momento, per provare l'editor senza avere foto a portata di mano
function loadSample() {
  const scenes = [
    { key: 'sample1', w: 1600, h: 1000, sky: ['#1e2a5a', '#e8788a', '#ffd9a0'], hills: ['#6b4a7a', '#46336a', '#241c46'], sun: [0.7, 0.42, '#fff1cf'], at: [16, 16, 699, 437] },
    { key: 'sample3', w: 1400, h: 1000, sky: ['#0b1033', '#27306b', '#5a5aa5'], hills: ['#2b2f66', '#1a1d47', '#0b0d26'], sun: [0.25, 0.25, '#f2efe0'], at: [16, 469, 330, 235] },
    { key: 'sample4', w: 1500, h: 1000, sky: ['#f7c873', '#f9e7c0'], hills: ['#d9955a', '#b5653f', '#74382d'], sun: [0.55, 0.3, '#fff8e6'], at: [362, 469, 353, 235] },
    { key: 'sample2', w: 1000, h: 1300, sky: ['#7cc6e8', '#d9f1f5'], hills: ['#8fb8a0', '#4f8a72', '#23594d'], sun: [0.3, 0.22, '#ffffff'], at: [731, 16, 529, 688] },
  ];
  const fits = state.canvas.w === 1280 && state.canvas.h === 720;
  scenes.forEach((s, n) => {
    const c = document.createElement('canvas');
    c.width = s.w; c.height = s.h;
    const g = c.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, s.h);
    s.sky.forEach((col, i) => sky.addColorStop(i / (s.sky.length - 1), col));
    g.fillStyle = sky;
    g.fillRect(0, 0, s.w, s.h);
    g.fillStyle = s.sun[2];
    g.beginPath();
    g.arc(s.w * s.sun[0], s.h * s.sun[1], Math.min(s.w, s.h) * 0.09, 0, Math.PI * 2);
    g.fill();
    s.hills.forEach((col, i) => {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, s.h);
      for (let x = 0; x <= s.w; x += 8) {
        const u = x / s.w;
        g.lineTo(x, s.h * (0.5 + i * 0.14 + Math.sin(u * 5 + n * 2 + i * 1.7) * 0.07 + Math.sin(u * 13 + n + i * 2.3) * 0.025));
      }
      g.lineTo(s.w, s.h);
      g.fill();
    });
    const img = { id: uid(), name: `${t(s.key)}.jpg`, src: c.toDataURL('image/jpeg', 0.9), format: 'JPG', w: s.w, h: s.h, status: 'ok' };
    state.images.push(img);
    if (fits) {
      const [x, y, w, h] = s.at;
      state.items.push({ id: uid(), imageId: img.id, x, y, w, h, rot: 0, z: state.nextZ++ });
    }
  });
  renderLibrary();
  if (fits) renderCanvas();
  else applyLayout('grid');
}

document.addEventListener('DOMContentLoaded', init);

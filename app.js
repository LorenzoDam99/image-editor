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
  showGrid: true,
  snap: true,
  noOverlap: false,
  zoom: 1,
  nextZ: 1,
  convertingId: null,
  convFormat: 'png',
  convQuality: 0.92,
};

const $ = (s, p=document) => p.querySelector(s);
const $$ = (s, p=document) => [...p.querySelectorAll(s)];

const uid = () => Math.random().toString(36).slice(2, 9);

// ---------- Toast ----------
function toast(msg, type='') {
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  const ic = type === 'error' ? '!' : type === 'warn' ? '!' : type === 'ok' ? '✓' : 'i';
  el.innerHTML = `<span class="icon">${ic}</span><span>${msg}</span>`;
  $('#toasts').appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(20px)'; el.style.transition = 'all 0.2s'; }, 2400);
  setTimeout(() => el.remove(), 2700);
}

// ---------- Image loading ----------
function loadImageMeta(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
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
    toast(`"${file.name}" non è un'immagine`, 'error');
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
      toast(`Errore caricamento ${file.name}`, 'error');
    }
  };
  reader.onerror = () => {
    placeholder.status = 'error';
    renderLibrary();
  };
  reader.readAsDataURL(file);
}

async function addImageFromUrl(url) {
  if (!url) return;
  if (!/^https?:\/\//i.test(url) && !url.startsWith('data:')) {
    toast('URL non valido', 'error'); return;
  }
  const id = uid();
  const name = url.split('/').pop().split('?')[0] || 'remote-image';
  const placeholder = { id, name, src: url, format: detectFormat(name, url), w: 0, h: 0, status: 'loading' };
  state.images.push(placeholder);
  renderLibrary();
  try {
    const meta = await loadImageMetaUrl(url);
    Object.assign(placeholder, { w: meta.w, h: meta.h, status: 'ok' });
    renderLibrary();
  } catch {
    placeholder.status = 'error';
    renderLibrary();
    toast('Impossibile caricare l\'URL (link non raggiungibile o non valido)', 'error');
  }
}

function loadImageMetaUrl(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => res({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = rej;
    img.src = src;
  });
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
        <div class="name" title="${img.name}">${img.name}</div>
        <div class="dims">${img.w && img.h ? `${img.w}×${img.h}` : '—'}</div>
      </div>
      <div class="actions">
        <button class="primary" data-act="add" title="Aggiungi al collage">+ canvas</button>
        <button data-act="convert" title="Converti formato">convert</button>
        <button class="danger" data-act="remove" title="Rimuovi">✕</button>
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
        if (act === 'add') addToCanvas(img.id);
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
  const stageW = stage.clientWidth - 56;
  const stageH = stage.clientHeight - 56;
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
  canvas.style.setProperty('--inv-zoom', 1 / s);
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
    el.className = 'c-item' + (state.selectedId === it.id ? ' selected' : '');
    el.dataset.id = it.id;
    el.style.left = it.x + 'px';
    el.style.top = it.y + 'px';
    el.style.width = it.w + 'px';
    el.style.height = it.h + 'px';
    el.style.transform = `rotate(${it.rot}deg)`;
    el.style.zIndex = it.z;
    el.innerHTML = `<img src="${img.src}" alt=""><div class="frame"></div>`;
    if (state.selectedId === it.id) {
      el.innerHTML += `
        <div class="handle nw" data-h="nw"></div>
        <div class="handle ne" data-h="ne"></div>
        <div class="handle sw" data-h="sw"></div>
        <div class="handle se" data-h="se"></div>
        <div class="handle rot" data-h="rot"></div>
      `;
    }
    canvas.appendChild(el);
    bindItem(el, it);
  }
  renderInspector();
  renderLayers();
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
    <div class="fg-label" style="left:${m/2}px; top:${m/2}px;">Retro · resta bianco (dietro la piega 1)</div>
    <div class="fg-fold v"></div>
    <div class="fg-fold h"></div>
    <div class="fg-safe" style="left:${w/2 + m}px; top:${m}px; width:${w/2 - 2*m}px; height:${h - 2*m}px;"></div>
    <div class="fg-label" style="left:${w/2 + m/2}px; top:${m/4}px;">Fronte · margine sicuro 1 cm</div>
    <div class="fg-label" style="right:${m/2}px; top:calc(50% + ${m/4}px);">Piega 2 · si apre qui (evita volti e testo)</div>
    <div class="fg-label" style="left:calc(50% + ${m/4}px); bottom:${m/2}px;">Piega 1 · resta chiusa</div>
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
  // Click select
  el.addEventListener('mousedown', (e) => {
    if (e.target.classList.contains('handle')) return;
    e.preventDefault();
    state.selectedId = it.id;
    renderCanvas();
    startDrag(e, it);
  });

  // Handles
  el.querySelectorAll('.handle').forEach(h => {
    h.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      const type = h.dataset.h;
      if (type === 'rot') startRotate(e, it);
      else startResize(e, it, type);
    });
  });
}

function getStagePoint(e) {
  const rect = $('#canvas').getBoundingClientRect();
  const z = state.zoom;
  return { x: (e.clientX - rect.left) / z, y: (e.clientY - rect.top) / z };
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
    window.removeEventListener('mousemove', move);
    window.removeEventListener('mouseup', up);
    clearGuides();
    clearDimLabel();
    // resolve invalid placement if anti-overlap
    if (state.noOverlap && hasAnyOverlap(it)) {
      // revert
      it.x = sx; it.y = sy;
      updateItemEl(it);
      toast('Posizione non valida: sovrapposizione bloccata', 'warn');
    }
    // clear collide flag
    document.querySelectorAll('.c-item.collide').forEach(e => e.classList.remove('collide'));
    document.querySelectorAll('.c-item.invalid').forEach(e => e.classList.remove('invalid'));
    renderInspector();
  };
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', up);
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
    window.removeEventListener('mousemove', move);
    window.removeEventListener('mouseup', up);
    clearDimLabel();
    renderInspector();
  };
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', up);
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
    window.removeEventListener('mousemove', move);
    window.removeEventListener('mouseup', up);
    clearDimLabel();
    renderInspector();
  };
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', up);
}

function updateItemEl(it) {
  const el = document.querySelector(`.c-item[data-id="${it.id}"]`);
  if (!el) return;
  el.style.left = it.x + 'px';
  el.style.top = it.y + 'px';
  el.style.width = it.w + 'px';
  el.style.height = it.h + 'px';
  el.style.transform = `rotate(${it.rot}deg)`;
}

// ---------- Snap & guides ----------
const SNAP_THRESH = 6;
function applySnap(it, nx, ny) {
  if (!state.snap) { clearGuides(); return { x: nx, y: ny }; }
  const guides = [];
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
      if (Math.abs(d) < SNAP_THRESH && (!bestX || Math.abs(d) < Math.abs(bestX.d))) {
        bestX = { d, key, line: g.v, kind: g.kind };
      }
    }
  }
  let bestY = null;
  for (const g of horizontals) {
    for (const [key, val] of [['t', movEdges.t],['b', movEdges.b],['cy', movEdges.cy]]) {
      const d = g.v - val;
      if (Math.abs(d) < SNAP_THRESH && (!bestY || Math.abs(d) < Math.abs(bestY.d))) {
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
  lbl.style.top = (it.y - 22) + 'px';
  $('#canvas').appendChild(lbl);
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
    insp.innerHTML = 'Nessuna selezione · clicca un\'immagine sul canvas';
    return;
  }
  insp.className = 'inspector';
  insp.innerHTML = `
    <div class="insp-presets">
      ${ITEM_PRESETS.map(p => `<button class="insp-preset" data-w="${p.w}" data-h="${p.h}">${p.label}</button>`).join('')}
    </div>
    <div class="kv">
      <label>x · y</label>
      <input type="number" data-k="x" value="${sel.x}">
      <input type="number" data-k="y" value="${sel.y}">
    </div>
    <div class="kv">
      <label>w · h</label>
      <input type="number" data-k="w" value="${sel.w}">
      <input type="number" data-k="h" value="${sel.h}">
    </div>
    <div class="kv">
      <label>rot</label>
      <input type="number" data-k="rot" value="${sel.rot}" style="grid-column: span 2;">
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

function renderLayers() {
  const list = $('#layerList');
  list.innerHTML = '';
  if (state.items.length === 0) {
    list.innerHTML = '<div style="font-family:var(--font-mono);font-size:10px;color:var(--text-3);text-align:center;padding:8px;">— vuoto —</div>';
    return;
  }
  for (const it of [...state.items].sort((a,b) => b.z - a.z)) {
    const img = state.images.find(i => i.id === it.imageId);
    if (!img) continue;
    const row = document.createElement('div');
    row.className = 'layer-row' + (it.id === state.selectedId ? ' selected' : '');
    row.innerHTML = `
      <div class="thumb-tiny"><img src="${img.src}"></div>
      <span class="name">${img.name}</span>
      <button class="lyr-btn" data-act="up" title="Su">↑</button>
      <button class="lyr-btn" data-act="dn" title="Giù">↓</button>
      <button class="lyr-btn" data-act="del" title="Elimina">✕</button>
    `;
    row.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      state.selectedId = it.id;
      renderCanvas();
    });
    row.querySelectorAll('button').forEach(b => {
      b.addEventListener('click', () => {
        const act = b.dataset.act;
        if (act === 'up') { it.z = state.nextZ++; renderCanvas(); }
        else if (act === 'dn') {
          const minZ = Math.min(...state.items.map(i => i.z));
          it.z = minZ - 1;
          renderCanvas();
        }
        else if (act === 'del') {
          state.items = state.items.filter(i => i.id !== it.id);
          if (state.selectedId === it.id) state.selectedId = null;
          renderCanvas();
        }
      });
    });
    list.appendChild(row);
  }
}

// ---------- Quick layouts ----------
function applyLayout(kind) {
  const okImgs = state.images.filter(i => i.status === 'ok');
  if (kind === 'free') return;
  if (okImgs.length < 1) { toast('Aggiungi prima delle immagini', 'warn'); return; }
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
    state.items.push({
      id: uid(), imageId: img.id,
      x: Math.round(cell.x), y: Math.round(cell.y),
      w: Math.round(cell.w), h: Math.round(cell.h),
      rot: 0, z: state.nextZ++,
    });
  });
  renderCanvas();
}

// ---------- Export ----------
async function exportCanvas() {
  if (state.items.length === 0) { toast('Canvas vuoto', 'warn'); return; }
  toast('Esportazione in corso…');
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
    let data;
    try {
      data = canvas.toDataURL(mime, fmt === 'png' ? undefined : state.exportQuality);
    } catch {
      toast('Export bloccato: una o più immagini da URL esterno non sono esportabili (CORS). Usa file locali.', 'warn');
      return;
    }
    const projectName = ($('#crumbName').textContent.trim() || 'collage').replace(/[\\/:*?"<>|]/g, '_');
    const baseName = projectName === 'untitled' ? 'collage' : projectName;
    downloadDataURL(data, `${baseName}-${state.canvas.w}x${state.canvas.h}.${fmt}`);
    toast('Collage esportato', 'ok');
  } catch (err) {
    console.error('exportCanvas error:', err);
    toast('Errore durante l\'export: ' + (err.message || err), 'error');
  }
}

function loadImgElement(src) {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });
}

async function loadImg(src) {
  // data URL e blob sono già locali, nessun problema CORS
  if (src.startsWith('data:') || src.startsWith('blob:')) {
    return loadImgElement(src);
  }

  // Per URL esterni: scarica tramite proxy CORS → blob URL locale
  // così il canvas non viene "contaminato"
  const proxies = [
    `https://corsproxy.io/?${encodeURIComponent(src)}`,
    `https://api.allorigins.win/raw?url=${encodeURIComponent(src)}`,
  ];
  for (const proxy of proxies) {
    try {
      const resp = await fetch(proxy);
      if (!resp.ok) continue;
      const blob = await resp.blob();
      const blobUrl = URL.createObjectURL(blob);
      const img = await loadImgElement(blobUrl);
      URL.revokeObjectURL(blobUrl);
      return img;
    } catch { /* prova il prossimo */ }
  }

  // Ultimo tentativo diretto (potrebbe taintare il canvas)
  return loadImgElement(src);
}
function downloadDataURL(data, filename) {
  const a = document.createElement('a');
  a.href = data;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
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
  $$('.format-tab').forEach(t => t.classList.toggle('active', t.dataset.fmt === state.convFormat));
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
  const el = await loadImg(img.src);
  const c = document.createElement('canvas');
  c.width = el.naturalWidth; c.height = el.naturalHeight;
  const ctx = c.getContext('2d');
  if (state.convFormat !== 'png') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0,0,c.width,c.height);
  }
  ctx.drawImage(el, 0, 0);
  const mime = state.convFormat === 'png' ? 'image/png' : state.convFormat === 'jpg' ? 'image/jpeg' : 'image/webp';
  try {
    const data = c.toDataURL(mime, state.convFormat === 'png' ? undefined : state.convQuality);
    const base = img.name.replace(/\.[^.]+$/, '');
    downloadDataURL(data, `${base}.${state.convFormat}`);
    toast(`${img.name} → ${state.convFormat.toUpperCase()}`, 'ok');
    closeConvertModal();
  } catch {
    toast('Conversione bloccata: il server non permette l\'accesso all\'immagine (CORS).', 'warn');
  }
}

// ---------- Bindings ----------
function init() {
  // Drop zone
  const dz = $('#dropZone');
  dz.addEventListener('click', () => $('#fileInput').click());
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
  stage.addEventListener('mousedown', (e) => {
    if (!e.target.closest('.c-item')) {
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
    c.addEventListener('click', () => applyLayout(c.dataset.layout));
  });

  // Toolbar toggles
  $('#snapToggle').addEventListener('click', () => {
    state.snap = !state.snap;
    $('#snapToggle').classList.toggle('on', state.snap);
  });
  $('#overlapToggle').addEventListener('click', () => {
    state.noOverlap = !state.noOverlap;
    $('#overlapToggle').classList.toggle('on', state.noOverlap);
    toast(state.noOverlap ? 'Modalità: evita sovrapposizione' : 'Modalità: consenti sovrapposizione');
  });

  // Export
  $$('.format-tab[data-fmt]').forEach(t => {
    t.addEventListener('click', () => {
      const target = t.closest('.format-tabs').dataset.target;
      if (target === 'export') {
        state.exportFormat = t.dataset.fmt;
        $('#expTabs .format-tab').forEach(x => x.classList.toggle('active', x === t));
        $('#expQualityRow').style.display = t.dataset.fmt === 'png' ? 'none' : '';
      } else {
        state.convFormat = t.dataset.fmt;
        updateConvUI();
      }
    });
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
          toast('Clicca prima un\'immagine sul canvas per selezionarla', 'warn');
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
      state.items = state.items.filter(i => i.id !== sel.id);
      state.selectedId = null;
      renderCanvas();
      e.preventDefault();
    }
    else if (e.key === ']' || e.key === 'PageUp') { sel.z = state.nextZ++; renderCanvas(); e.preventDefault(); }
    else if (e.key === '[' || e.key === 'PageDown') {
      const minZ = Math.min(...state.items.map(i => i.z));
      sel.z = minZ - 1; renderCanvas(); e.preventDefault();
    }
  });

  // Rename project (doppio clic su "untitled")
  const crumbName = $('#crumbName');
  crumbName.addEventListener('dblclick', () => {
    const inp = document.createElement('input');
    inp.className = 'crumb-input';
    inp.type = 'text';
    inp.value = crumbName.textContent;
    crumbName.classList.add('editing');
    crumbName.insertAdjacentElement('afterend', inp);
    inp.focus();
    inp.select();
    const save = () => {
      const v = inp.value.trim() || 'untitled';
      crumbName.textContent = v;
      crumbName.classList.remove('editing');
      inp.remove();
    };
    inp.addEventListener('blur', save);
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { save(); e.preventDefault(); }
      if (e.key === 'Escape') { crumbName.classList.remove('editing'); inp.remove(); }
      e.stopPropagation();
    });
  });

  // Resize
  window.addEventListener('resize', () => renderCanvas());

  // Seed demo placeholders
  seedDemo();

  renderLibrary();
  renderCanvas();
}

// ---------- Demo seed ----------
function seedDemo() {
  const demos = [
    { name: 'mountain.jpg', color1: '#7C8FA8', color2: '#4A5A6E', shape: 'mtn', w: 1600, h: 1067 },
    { name: 'gradient-warm.webp', color1: '#E8A87C', color2: '#C38D9E', shape: 'grad', w: 1200, h: 1200 },
    { name: 'studio.png', color1: '#2C2C2E', color2: '#1A1A1C', shape: 'frame', w: 1920, h: 1080 },
    { name: 'leaves.jpg', color1: '#7A8C5C', color2: '#4F6B3F', shape: 'pattern', w: 1400, h: 933 },
  ];
  demos.forEach(d => {
    const c = document.createElement('canvas');
    c.width = d.w; c.height = d.h;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, d.w, d.h);
    g.addColorStop(0, d.color1);
    g.addColorStop(1, d.color2);
    ctx.fillStyle = g;
    ctx.fillRect(0,0,d.w,d.h);
    if (d.shape === 'mtn') {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.moveTo(0, d.h);
      ctx.lineTo(d.w*0.3, d.h*0.4);
      ctx.lineTo(d.w*0.55, d.h*0.65);
      ctx.lineTo(d.w*0.75, d.h*0.3);
      ctx.lineTo(d.w, d.h*0.55);
      ctx.lineTo(d.w, d.h);
      ctx.closePath();
      ctx.fill();
    } else if (d.shape === 'frame') {
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.lineWidth = 4;
      ctx.strokeRect(40, 40, d.w-80, d.h-80);
    } else if (d.shape === 'pattern') {
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      for (let i = 0; i < 40; i++) {
        ctx.beginPath();
        ctx.ellipse(Math.random()*d.w, Math.random()*d.h, 40, 80, Math.random()*Math.PI, 0, Math.PI*2);
        ctx.fill();
      }
    }
    // label
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '600 ' + Math.round(d.w*0.04) + 'px "IBM Plex Sans", sans-serif';
    ctx.fillText(d.name, 32, d.h - 32);
    state.images.push({
      id: uid(),
      name: d.name,
      src: c.toDataURL('image/png'),
      format: d.name.split('.').pop().toUpperCase().replace('JPEG','JPG'),
      w: d.w, h: d.h,
      status: 'ok',
    });
  });
}

document.addEventListener('DOMContentLoaded', init);

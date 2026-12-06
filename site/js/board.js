// Interactive board page.
import { LAYERS, PILLARS, SCALES, REVIEW_CHECKS, CLOUDS } from './data/common.js';
import {
  ZONES, COUNTERPARTS, getZone, zonesFor, flatten, layerCounts, toggleLayer, review, estimateCost,
  equivalentFor, nodesForConcept, encodeState, decodeState,
} from './engine.js';
import { buildScene, drawScene, PALETTES, glyphSvg, glyphFor, esc, safeUrl, KIND } from './render.js';
import { buildSvg, buildDrawio, buildJson, buildMarkdown, download, svgToPngBlob, svgSize } from './export.js';
import { $, $$, mountChrome, applyTheme, storedTheme, toast, money, cloudName } from './ui.js';

const params = new URLSearchParams(location.search);
const s = decodeState(params);
if (params.get('theme') === 'dark' || params.get('theme') === 'light') s.theme = params.get('theme');
else s.theme = storedTheme();
s.tab = s.review ? 'review' : 'details';
s.query = '';
let playing = false;
let timer = null;
let view = { k: 1, x: 0, y: 0 };
let zone = getZone(s.zone);
let scene = null;
let flat = null;

const board = $('#board');
const vp = $('#vp');
const stage = $('#stage');
const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

mountChrome('board.html', { onTheme: (t) => { s.theme = t; syncUrl(); } });
applyTheme(s.theme, false);

// ---------- state helpers ----------
function syncUrl() {
  const q = encodeState({ ...s, review: s.tab === 'review' });
  history.replaceState(null, '', location.pathname + '?' + q);
}
function removedSet() { return new Set(s.rm); }
function nodeById(id) { return flat.nodes.get(id); }

function setZone(id, keepSel = false) {
  zone = getZone(id);
  s.zone = zone.id;
  s.cloud = zone.cloud;
  flat = flatten(zone);
  s.rm = [];
  s.step = 0;
  stopPlay();
  if (!keepSel || !flat.nodes.has(s.sel)) s.sel = '';
  s.query = '';
  $('#q').value = '';
  buildLeft();
  redraw(true);
  renderRight();
  syncUrl();
  document.title = `${zone.name} | AI Landing Zones Explorer`;
}

// ---------- left panel ----------
function buildLeft() {
  const zs = zonesFor(zone.cloud);
  const counts = layerCounts(zone);
  const hubPair = zone.id === 'ai-lz-standalone' || zone.id === 'ai-lz-hub';
  $('#left').innerHTML =
    `<h3>Cloud</h3><div class="seg" role="group" aria-label="Cloud">${Object.keys(CLOUDS).map((c) => `<button data-cloud="${c}" aria-pressed="${zone.cloud === c}">${esc(CLOUDS[c].short)}</button>`).join('')}</div>` +
    `<h3>Architecture</h3><label class="sr-only" for="zone-sel">Architecture</label><select class="field" id="zone-sel">${zs.map((z) => `<option value="${esc(z.id)}"${z.id === zone.id ? ' selected' : ''}>${esc(z.name)}</option>`).join('')}</select>` +
    `<p class="sub" style="margin-top:8px;font-size:13px">${esc(zone.tagline)}</p>` +
    (hubPair ? `<h3>Deployment model</h3><div class="seg" role="group" aria-label="Deployment model"><button data-zone="ai-lz-standalone" aria-pressed="${zone.id === 'ai-lz-standalone'}">Standalone</button><button data-zone="ai-lz-hub" aria-pressed="${zone.id === 'ai-lz-hub'}">Platform hub</button></div>` : '') +
    `<h3>Layers</h3>${Object.entries(LAYERS).map(([k, l]) => `<label class="layer-row"><input type="checkbox" data-layer="${k}"${s.hide.includes(k) ? '' : ' checked'}><span class="dot" style="background:${l.color}"></span>${esc(l.label)}<span class="n">${counts[k] || 0}</span></label>`).join('')}` +
    `<h3>Cost scale</h3><label class="sr-only" for="scale-sel">Cost scale</label><select class="field" id="scale-sel">${Object.entries(SCALES).map(([k, v]) => `<option value="${k}"${k === s.scale ? ' selected' : ''}>${esc(v.label)}</option>`).join('')}</select>` +
    `<h3>What-if</h3><p class="sub" style="font-size:13px;margin:0 0 8px">Remove a control and watch the review score and risks change. Open a component, or use the Review tab.</p><button class="btn sm" id="reset-whatif">Reset removed and layers</button>` +
    `<h3>Legend</h3><div class="tags">${Object.entries(KIND).filter(([k]) => ['mgmt', 'subscription', 'region', 'network', 'subnet'].includes(k)).map(([, v]) => `<span class="chip"><i class="dot" style="background:${v.color}"></i>${esc(v.tag)}</span>`).join('')}<span class="chip"><i class="dot" style="background:var(--accent)"></i>Flow step</span></div>` +
    `<h3>Keyboard</h3><p class="sub" style="font-size:12.5px;margin:0">Tab to a component, Enter to open. <kbd>+</kbd> <kbd>-</kbd> zoom, <kbd>0</kbd> fit, arrows pan, <kbd>[</kbd> <kbd>]</kbd> steps, <kbd>p</kbd> play, <kbd>/</kbd> search, <kbd>Esc</kbd> clear.</p>`;
}

$('#left').addEventListener('click', (e) => {
  const c = e.target.closest('[data-cloud]');
  if (c) return c.dataset.cloud !== zone.cloud && setZone(zonesFor(c.dataset.cloud)[0].id);
  const z = e.target.closest('[data-zone]');
  if (z) return setZone(z.dataset.zone);
  if (e.target.id === 'reset-whatif') {
    s.rm = [];
    s.hide = [];
    buildLeft();
    redraw(true);
    renderRight();
    syncUrl();
  }
});
$('#left').addEventListener('change', (e) => {
  if (e.target.id === 'zone-sel') return setZone(e.target.value);
  if (e.target.id === 'scale-sel') {
    s.scale = e.target.value;
    renderRight();
    return syncUrl();
  }
  if (e.target.dataset.layer) {
    s.hide = toggleLayer(s.hide, e.target.dataset.layer);
    if (s.sel && !scene_has(s.sel)) s.sel = '';
    redraw(true);
    renderRight();
    syncUrl();
  }
});
function scene_has(id) {
  const n = nodeById(id);
  return n && !s.hide.includes(n.layer);
}
$('#mob-left').addEventListener('click', () => {
  const open = $('#left').classList.toggle('open');
  $('#mob-left').setAttribute('aria-expanded', String(open));
});

// ---------- drawing ----------
function redraw(refit) {
  scene = buildScene(zone, s.hide);
  vp.innerHTML = drawScene(zone, scene, { pal: PALETTES.css, removed: s.rm });
  drawMinimap();
  decorate();
  if (refit) fit(false);
  else applyView(false);
  $('#printhead').innerHTML = `<h2 style="margin:0">${esc(cloudName(zone.cloud))}: ${esc(zone.name)}</h2><p style="margin:2px 0 0">${esc(zone.tagline)}</p>`;
}

function neighbors(id) {
  const nodes = new Set([id]);
  const edges = new Set();
  for (const e of zone.edges) {
    if (e.from === id || e.to === id) {
      edges.add(e.id);
      nodes.add(e.from);
      nodes.add(e.to);
    }
  }
  return { nodes, edges };
}

function matches(q) {
  const t = q.trim().toLowerCase();
  if (!t) return [];
  return [...flat.nodes.values()].filter((n) => scene.lay.nodes[n.id] && `${n.label} ${n.desc} ${n.concept || ''} ${LAYERS[n.layer].label} ${(n.controls || []).join(' ')}`.toLowerCase().includes(t)).map((n) => n.id);
}

function decorate() {
  const nodes = $$('.node', vp);
  const edges = $$('.edge', vp);
  const calls = $$('.callout', vp);
  for (const el of [...nodes, ...edges, ...calls]) el.classList.remove('dim', 'rel', 'active', 'hl', 'match');
  nodes.forEach((n) => n.classList.toggle('sel', n.dataset.id === s.sel));
  let keepN = null;
  let keepE = null;
  const step = s.step ? zone.steps.find((x) => x.n === s.step) : null;
  const q = s.query.trim();
  if (step) {
    const ed = zone.edges.find((e) => e.id === step.edge);
    keepN = new Set([ed.from, ed.to]);
    keepE = new Set([ed.id]);
    nodes.forEach((n) => keepN.has(n.dataset.id) && n.classList.add('hl'));
    edges.forEach((n) => n.dataset.edge === ed.id && n.classList.add('active'));
    calls.forEach((c) => +c.dataset.step === s.step && c.classList.add('active'));
  } else if (q) {
    const m = new Set(matches(q));
    keepN = m;
    keepE = new Set();
    nodes.forEach((n) => m.has(n.dataset.id) && n.classList.add('match'));
  } else if (s.sel) {
    const nb = neighbors(s.sel);
    keepN = nb.nodes;
    keepE = nb.edges;
    edges.forEach((e) => keepE.has(e.dataset.edge) && e.classList.add('rel'));
  }
  if (keepN) {
    nodes.forEach((n) => !keepN.has(n.dataset.id) && n.classList.add('dim'));
    edges.forEach((e) => !keepE.has(e.dataset.edge) && e.classList.add('dim'));
    calls.forEach((c) => {
      const st = zone.steps.find((x) => x.n === +c.dataset.step);
      if (!st || !keepE.has(st.edge)) c.classList.add('dim');
    });
  }
  vp.querySelectorAll('.flowdot').forEach((d) => d.remove());
  if (step && !reduceMotion) {
    const line = $(`.edge.active .line`, vp);
    if (line) {
      const NS = 'http://www.w3.org/2000/svg';
      const dot = document.createElementNS(NS, 'circle');
      dot.setAttribute('r', '6');
      dot.setAttribute('class', 'flowdot');
      dot.setAttribute('style', 'fill:var(--accent);stroke:var(--bg);stroke-width:2;pointer-events:none');
      const am = document.createElementNS(NS, 'animateMotion');
      am.setAttribute('dur', '2.4s');
      am.setAttribute('repeatCount', 'indefinite');
      am.setAttribute('path', line.getAttribute('d'));
      dot.appendChild(am);
      vp.appendChild(dot);
    }
  }
  renderPlayer();
  drawMinimapView();
}

// ---------- pan and zoom ----------
function stageSize() {
  const r = stage.getBoundingClientRect();
  return { w: r.width, h: r.height };
}
function applyView(animate) {
  vp.style.transition = animate && !reduceMotion ? 'transform 0.45s ease' : 'none';
  vp.style.transformOrigin = '0 0';
  vp.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.k})`;
  drawMinimapView();
}
function fit(animate = true) {
  const { w, h } = stageSize();
  const lw = scene.lay.width;
  const lh = scene.lay.height;
  const k = Math.max(0.06, Math.min((w - 40) / lw, (h - 150) / lh, 1));
  view = { k, x: (w - lw * k) / 2, y: 62 + (h - 62 - 84 - lh * k) / 2 };
  applyView(animate);
}
function zoomAt(factor, cx, cy, animate = false) {
  const { w, h } = stageSize();
  if (cx === undefined) {
    cx = w / 2;
    cy = h / 2;
  }
  const k = Math.min(3, Math.max(0.06, view.k * factor));
  const f = k / view.k;
  view = { k, x: cx - (cx - view.x) * f, y: cy - (cy - view.y) * f };
  applyView(animate);
}
function centerOn(x, y, k = view.k, animate = true) {
  const { w, h } = stageSize();
  view = { k, x: w / 2 - x * k, y: (h - 40) / 2 - y * k };
  applyView(animate);
}
function revealNode(id) {
  const r = scene.lay.nodes[id];
  if (!r) return;
  const { w, h } = stageSize();
  const sx = view.x + r.x * view.k;
  const sy = view.y + r.y * view.k;
  const visible = sx > 20 && sy > 70 && sx + r.w * view.k < w - 20 && sy + r.h * view.k < h - 90;
  if (!visible || view.k < 0.45) centerOn(r.x + r.w / 2, r.y + r.h / 2, Math.max(view.k, 0.8));
}

const ptrs = new Map();
let drag = null;
let moved = false;
let pinch = 0;
board.addEventListener('pointerdown', (e) => {
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  moved = false;
  if (ptrs.size === 1) drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y, cap: false };
  if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    pinch = Math.hypot(a.x - b.x, a.y - b.y);
  }
});
board.addEventListener('pointermove', (e) => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    const r = stage.getBoundingClientRect();
    if (pinch) zoomAt(d / pinch, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
    pinch = d;
    moved = true;
    return;
  }
  if (!drag || drag.id !== e.pointerId) return;
  const dx = e.clientX - drag.sx;
  const dy = e.clientY - drag.sy;
  if (!moved && Math.hypot(dx, dy) < 5) return;
  if (!moved) {
    moved = true;
    stage.classList.add('panning');
    try { board.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  }
  view.x = drag.vx + dx;
  view.y = drag.vy + dy;
  applyView(false);
});
const endPtr = (e) => {
  ptrs.delete(e.pointerId);
  if (ptrs.size < 2) pinch = 0;
  if (!ptrs.size) {
    drag = null;
    stage.classList.remove('panning');
  }
};
board.addEventListener('pointerup', endPtr);
board.addEventListener('pointercancel', endPtr);
board.addEventListener('wheel', (e) => {
  e.preventDefault();
  const r = stage.getBoundingClientRect();
  zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX - r.left, e.clientY - r.top);
}, { passive: false });

$('.toolbar').addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  if (b.dataset.act === 'zoom-in') zoomAt(1.25, undefined, undefined, true);
  if (b.dataset.act === 'zoom-out') zoomAt(0.8, undefined, undefined, true);
  if (b.dataset.act === 'fit') fit();
  if (b.dataset.act === 'actual') {
    const { w, h } = stageSize();
    const cx = (w / 2 - view.x) / view.k;
    const cy = (h / 2 - view.y) / view.k;
    centerOn(cx, cy, 1);
  }
});
window.addEventListener('resize', () => scene && fit(false));

// ---------- minimap ----------
function drawMinimap() {
  const { lay } = scene;
  const g = Object.values(lay.groups).filter((x) => x.depth <= 2).map((x) => `<rect x="${x.x}" y="${x.y}" width="${x.w}" height="${x.h}" rx="12" style="fill:${(KIND[x.kind] || KIND.group).color};fill-opacity:.12;stroke:${(KIND[x.kind] || KIND.group).color};stroke-width:4"/>`).join('');
  const n = Object.entries(lay.nodes).map(([id, r]) => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="8" style="fill:${LAYERS[nodeById(id).layer].color};fill-opacity:.7"/>`).join('');
  $('#minimap').innerHTML = `<svg viewBox="0 0 ${lay.width} ${lay.height}" preserveAspectRatio="xMidYMid meet">${g}${n}<rect id="mm-view" fill="none" style="stroke:var(--accent);stroke-width:10;fill:var(--accent);fill-opacity:.1"/></svg>`;
}
function drawMinimapView() {
  const r = $('#mm-view');
  if (!r || !scene) return;
  const { w, h } = stageSize();
  r.setAttribute('x', -view.x / view.k);
  r.setAttribute('y', -view.y / view.k);
  r.setAttribute('width', w / view.k);
  r.setAttribute('height', h / view.k);
}
function minimapMove(e) {
  const svg = $('#minimap svg');
  const m = svg.getScreenCTM();
  if (!m) return;
  const pt = svg.createSVGPoint();
  pt.x = e.clientX;
  pt.y = e.clientY;
  const p = pt.matrixTransform(m.inverse());
  centerOn(p.x, p.y, view.k, false);
}
$('#minimap').addEventListener('pointerdown', (e) => {
  minimapMove(e);
  const mv = (ev) => minimapMove(ev);
  const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
  window.addEventListener('pointermove', mv);
  window.addEventListener('pointerup', up);
});

// ---------- tooltip ----------
const tip = $('#tip');
board.addEventListener('pointerover', (e) => {
  const n = e.target.closest('.node');
  const c = e.target.closest('.callout');
  const ed = e.target.closest('.edge');
  let html = '';
  if (c) {
    const st = zone.steps.find((x) => x.n === +c.dataset.step);
    html = `<b>Step ${st.n}</b>${esc(st.text)}`;
  } else if (n) {
    const d = nodeById(n.dataset.id);
    html = `<b>${esc(d.label)}</b>${esc(d.desc.length > 150 ? d.desc.slice(0, 147) + '...' : d.desc)}`;
  } else if (ed) {
    const d = zone.edges.find((x) => x.id === ed.dataset.edge);
    const st = zone.steps.find((x) => x.edge === d.id);
    html = `<b>${esc(d.label)}</b>${st ? esc(st.text) : ''}`;
  }
  tip.style.display = html ? 'block' : 'none';
  tip.innerHTML = html;
});
board.addEventListener('pointermove', (e) => {
  if (tip.style.display !== 'block') return;
  tip.style.left = Math.min(e.clientX + 16, window.innerWidth - 300) + 'px';
  tip.style.top = Math.min(e.clientY + 16, window.innerHeight - 120) + 'px';
});
board.addEventListener('pointerleave', () => (tip.style.display = 'none'));

// ---------- selection and steps ----------
function select(id, reveal = true) {
  s.sel = id || '';
  if (id) {
    s.tab = 'details';
    if (reveal) revealNode(id);
  }
  decorate();
  renderRight();
  syncUrl();
}
board.addEventListener('click', (e) => {
  if (moved) return;
  const c = e.target.closest('.callout');
  if (c) return goStep(+c.dataset.step);
  const n = e.target.closest('.node');
  if (n) return select(n.dataset.id);
  const ed = e.target.closest('.edge');
  if (ed) {
    const st = zone.steps.find((x) => x.edge === ed.dataset.edge);
    if (st) return goStep(st.n);
  }
  if (s.sel || s.step) {
    s.sel = '';
    s.step = 0;
    stopPlay();
    decorate();
    renderRight();
    syncUrl();
  }
});
board.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const c = e.target.closest('.callout');
  const n = e.target.closest('.node');
  if (c) { e.preventDefault(); goStep(+c.dataset.step); }
  else if (n) { e.preventDefault(); select(n.dataset.id); }
});

function goStep(n) {
  const total = zone.steps.length;
  s.step = Math.max(0, Math.min(total, n));
  if (s.step) {
    s.tab = 'flow';
    const st = zone.steps.find((x) => x.n === s.step);
    const rt = scene.routes[st.edge];
    if (rt) {
      const xs = rt.points.map((p) => p.x);
      const ys = rt.points.map((p) => p.y);
      const bw = Math.max(...xs) - Math.min(...xs) + 260;
      const bh = Math.max(...ys) - Math.min(...ys) + 200;
      const { w, h } = stageSize();
      const k = Math.max(0.5, Math.min(1, (w * 0.8) / bw, (h * 0.6) / bh));
      centerOn((Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2, k);
    }
  }
  decorate();
  renderRight();
  syncUrl();
}
function startPlay() {
  if (playing) return;
  playing = true;
  if (!s.step || s.step >= zone.steps.length) goStep(1);
  timer = setInterval(() => {
    if (s.step >= zone.steps.length) return stopPlay();
    goStep(s.step + 1);
  }, 4200);
  renderPlayer();
}
function stopPlay() {
  playing = false;
  clearInterval(timer);
  timer = null;
  if (scene) renderPlayer();
}
function renderPlayer() {
  const total = zone.steps.length;
  const st = zone.steps.find((x) => x.n === s.step);
  $('#player').innerHTML =
    `<button class="btn icon-btn" data-p="prev" aria-label="Previous step"${s.step ? '' : ' disabled'}>&#9664;</button>` +
    `<button class="btn icon-btn primary" data-p="play" aria-label="${playing ? 'Pause' : 'Play walkthrough'}">${playing ? '&#10074;&#10074;' : '&#9654;'}</button>` +
    `<button class="btn icon-btn" data-p="next" aria-label="Next step"${s.step >= total ? ' disabled' : ''}>&#9654;&#10074;</button>` +
    `<div class="cap" aria-live="polite">${st ? `<b>Step ${st.n} of ${total}.</b> ${esc(st.text)}` : `<b>Request flow.</b> ${total} numbered steps. Press play to walk through them.`}<div class="bar"><i style="width:${total ? (s.step / total) * 100 : 0}%"></i></div></div>` +
    (s.step ? `<button class="btn sm" data-p="exit">Exit</button>` : '');
}
$('#player').addEventListener('click', (e) => {
  const b = e.target.closest('[data-p]');
  if (!b) return;
  const a = b.dataset.p;
  if (a === 'play') return playing ? stopPlay() : startPlay();
  stopPlay();
  if (a === 'prev') goStep(s.step - 1);
  if (a === 'next') goStep(s.step + 1);
  if (a === 'exit') goStep(0);
});

// ---------- search ----------
$('#q').addEventListener('input', (e) => {
  s.query = e.target.value;
  decorate();
});
$('#q').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const m = matches(s.query);
    if (m.length) select(m[0]);
  }
  if (e.key === 'Escape') {
    e.target.value = '';
    s.query = '';
    decorate();
    e.target.blur();
  }
});

// ---------- right panel ----------
$('#rtabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab]');
  if (!b) return;
  s.tab = b.dataset.tab;
  renderRight();
  syncUrl();
});
$('#rbody').addEventListener('click', (e) => {
  const t = e.target.closest('[data-act2]');
  if (t) {
    e.preventDefault();
    const a = t.dataset.act2;
    if (a === 'toggle-rm') toggleRemoved(t.dataset.id);
    if (a === 'select') select(t.dataset.id);
    if (a === 'step') { stopPlay(); goStep(+t.dataset.n); }
    if (a === 'scale') { s.scale = t.dataset.v; $('#scale-sel').value = s.scale; renderRight(); syncUrl(); }
    if (a === 'copy') copyLink();
    if (a === 'clear') select('', false);
    return;
  }
  const li = e.target.closest('li[data-n]');
  if (li) { stopPlay(); goStep(+li.dataset.n); }
});
$('#rbody').addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('li[data-n]')) {
    e.preventDefault();
    stopPlay();
    goStep(+e.target.dataset.n);
  }
});

function toggleRemoved(id) {
  const i = s.rm.indexOf(id);
  if (i >= 0) s.rm.splice(i, 1);
  else s.rm.push(id);
  redraw(false);
  renderRight();
  syncUrl();
}

const usedControls = new Set(REVIEW_CHECKS.map((c) => c.control));
const chip = (t, c) => `<span class="chip">${c ? `<i class="dot" style="background:${c}"></i>` : ''}${esc(t)}</span>`;

function renderRight() {
  $$('#rtabs [data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === s.tab)));
  const body = $('#rbody');
  body.setAttribute('aria-labelledby', 'tab-' + s.tab);
  body.innerHTML = { details: detailsHtml, flow: flowHtml, review: reviewHtml, cost: costHtml }[s.tab]();
}

function detailsHtml() {
  if (!s.sel) {
    const regions = zone.regions ? `<h4>Supported regions</h4><div class="tags">${zone.regions.map((r) => chip(r.name)).join('')}</div>` : '';
    const uc = zone.useCases ? `<h4>Use cases</h4>${zone.useCases.map((u) => `<p><b>${esc(u.name)}</b><br><span style="color:var(--muted)">${esc(u.desc)}</span></p>`).join('')}` : '';
    return `<h2>${esc(zone.name)}</h2><div class="tags">${chip(cloudName(zone.cloud))}${(zone.tags || []).map((t) => chip(t)).join('')}</div><p>${esc(zone.summary)}</p><p style="color:var(--muted)">Select any component for its purpose, rationale, IaC module and cross-cloud equivalent. Click a numbered circle to walk through the flow.</p>` +
      `<h4>References</h4>${(zone.docs || []).map((d) => `<div><a href="${esc(safeUrl(d.url))}" target="_blank" rel="noopener noreferrer">${esc(d.label)}</a></div>`).join('')}` + regions + uc;
  }
  const n = nodeById(s.sel);
  const removed = s.rm.includes(n.id);
  const other = zone.cloud === 'azure' ? 'aws' : 'azure';
  const eq = equivalentFor(n, other);
  let cp = '';
  if (eq) {
    const cz = getZone(COUNTERPARTS[zone.id]);
    const hit = cz && cz.cloud === other ? nodesForConcept(cz, n.concept)[0] : null;
    cp = `<h4>${esc(cloudName(other))} equivalent</h4><p><b>${esc(eq.service)}</b></p>${eq.note ? `<p style="color:var(--muted)">${esc(eq.note)}</p>` : ''}${hit ? `<a class="btn sm" href="board.html?zone=${esc(cz.id)}&amp;sel=${esc(hit.id)}">Open in ${esc(cz.name)}</a>` : ''}`;
  }
  const conns = zone.edges.filter((e) => (e.from === n.id || e.to === n.id) && scene.routes[e.id]).map((e) => {
    const out = e.from === n.id;
    const o = nodeById(out ? e.to : e.from);
    return `<div class="ok-row"><span>${out ? '&rarr;' : '&larr;'}</span><span><a href="#" data-act2="select" data-id="${esc(o.id)}">${esc(o.label)}</a><br><small style="color:var(--muted)">${esc(e.label)}</small></span></div>`;
  }).join('');
  return `<div style="display:flex;gap:12px;align-items:center">${`<span class="chip" style="padding:8px;border-radius:12px">${glyphSvg(glyphFor(n), LAYERS[n.layer].color, 26)}</span>`}<div><h2>${esc(n.label)}</h2>${chip(LAYERS[n.layer].label, LAYERS[n.layer].color)}${removed ? ' <span class="chip" style="color:var(--bad)">Removed</span>' : ''}</div></div>` +
    `<p>${esc(n.desc)}</p><h4>Why it is here</h4><p>${esc(n.why)}</p>` +
    `<h4>Details</h4><dl class="kv"><dt>Pillars</dt><dd class="tags">${(n.pillars || []).map((p) => chip(PILLARS[p].label, PILLARS[p].color)).join('') || '-'}</dd>` +
    `<dt>Controls</dt><dd class="tags">${(n.controls || []).map((c) => chip(c)).join('') || '-'}</dd><dt>IaC module</dt><dd>${esc(n.iac)}</dd><dt>Docs</dt><dd><a href="${esc(safeUrl(n.doc))}" target="_blank" rel="noopener noreferrer">Documentation</a></dd><dt>Est. cost</dt><dd>${money(n.cost * SCALES[s.scale].factor)} per month (${esc(SCALES[s.scale].label)})</dd></dl>` +
    cp + (conns ? `<h4>Connections</h4>${conns}` : '') +
    `<h4>What-if</h4><button class="btn" data-act2="toggle-rm" data-id="${esc(n.id)}" aria-pressed="${removed}">${removed ? 'Restore this component' : 'Remove from design'}</button> <button class="btn" data-act2="clear">Close</button>`;
}

function flowHtml() {
  return `<h2>Request flow</h2><p style="color:var(--muted)">Numbered callouts on the board match this list. Use the player to animate.</p><ol class="steps">${zone.steps.map((st) => `<li tabindex="0" data-n="${st.n}"${s.step === st.n ? ' aria-current="true"' : ''}><b>${st.n}</b><span>${esc(st.text)}</span></li>`).join('')}</ol>`;
}

function reviewHtml() {
  const rm = removedSet();
  const base = review(zone, {});
  const cur = review(zone, { removed: rm });
  const d = cur.overall - base.overall;
  const rc = cur.overall >= 80 ? 'var(--good)' : cur.overall >= 60 ? 'var(--warn)' : 'var(--bad)';
  const toggles = [...flat.nodes.values()].filter((n) => scene.lay.nodes[n.id] && (n.controls || []).some((c) => usedControls.has(c)));
  const baseFailedIds = new Set(base.failed.map((c) => c.id));
  const risks = cur.failed.map((c) => {
    const cause = !baseFailedIds.has(c.id) ? base.checks.find((x) => x.id === c.id).providers.filter((id) => rm.has(id)).map((id) => nodeById(id).label) : [];
    return `<div class="risk"><b>${esc(c.title)}</b><small>${esc(PILLARS[c.pillar].label)}, weight ${c.weight}${cause.length ? `. Lost because ${esc(cause.join(', '))} was removed.` : ''}</small><small>Fix: ${esc(c.fix)}</small></div>`;
  }).join('');
  const passed = cur.checks.filter((c) => c.pass).map((c) => `<div class="ok-row"><span style="color:var(--good)">&#10003;</span><span>${esc(c.title)}</span></div>`).join('');
  return `<h2>Well-Architected style review</h2><div class="score"><div class="ring" style="--p:${cur.overall};--rc:${rc}" role="img" aria-label="Score ${cur.overall} of 100"><i>${cur.grade}</i></div><div><div class="big">${cur.overall}<span style="font-size:14px;color:var(--muted)"> / 100</span></div>${d ? `<span class="delta ${d < 0 ? 'neg' : 'pos'}">${d > 0 ? '+' : ''}${d} vs baseline</span>` : '<span style="color:var(--muted)">Baseline design</span>'}</div></div>` +
    `<h4>By pillar</h4>${Object.entries(cur.pillars).filter(([, p]) => p.score !== null).map(([k, p]) => `<div class="pbar"><span>${esc(PILLARS[k].label)}</span><span class="track"><i style="width:${p.score}%;background:${PILLARS[k].color}"></i></span><b>${p.score}</b></div>`).join('')}` +
    `<h4>What-if: remove a control</h4><div class="toggle-list">${toggles.map((n) => `<button data-act2="toggle-rm" data-id="${esc(n.id)}" aria-pressed="${rm.has(n.id)}">${esc(n.label)}</button>`).join('')}</div>` +
    `<h4>Risks (${cur.failed.length})</h4>${risks || '<p>No open risks in the rule set.</p>'}<h4>Passing (${cur.checks.length - cur.failed.length})</h4>${passed}` +
    `<p style="color:var(--muted);font-size:12px;margin-top:14px">A rule passes when at least one remaining component provides the control. This is a heuristic aid, not a formal Well-Architected review.</p>`;
}

function costHtml() {
  const rm = removedSet();
  const base = estimateCost(zone, { scale: s.scale });
  const cur = estimateCost(zone, { scale: s.scale, removed: rm });
  const max = Math.max(1, ...Object.values(cur.byLayer));
  const diff = cur.total - base.total;
  return `<h2>Indicative monthly cost</h2><div class="big">${money(cur.total)}</div>${diff ? `<span class="delta ${diff < 0 ? 'pos' : 'neg'}">${diff > 0 ? '+' : '-'}${money(Math.abs(diff))} vs baseline</span>` : ''}` +
    `<div class="seg" role="group" aria-label="Scale" style="margin:12px 0">${Object.entries(SCALES).map(([k, v]) => `<button data-act2="scale" data-v="${k}" aria-pressed="${k === s.scale}">${esc(v.label)}</button>`).join('')}</div>` +
    `<h4>By layer</h4>${Object.entries(cur.byLayer).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="pbar" style="grid-template-columns:150px 1fr 64px"><span>${esc(LAYERS[k].label)}</span><span class="track"><i style="width:${(v / max) * 100}%;background:${LAYERS[k].color}"></i></span><b>${money(v)}</b></div>`).join('')}` +
    `<h4>Largest items</h4>${cur.items.slice(0, 8).map((i) => `<div class="costrow"><a href="#" data-act2="select" data-id="${esc(i.id)}">${esc(i.label)}</a><b>${money(i.monthly)}</b></div>`).join('')}` +
    `<p style="color:var(--muted);font-size:12px;margin-top:14px">Rough list-price heuristics for a single region, excluding token usage, data transfer and support. Use the vendor pricing calculators for a quote.</p>`;
}

// ---------- export ----------
const menu = $('#export-menu');
$('#export-btn').addEventListener('click', () => {
  const open = menu.classList.toggle('open');
  $('#export-btn').setAttribute('aria-expanded', String(open));
});
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target)) {
    menu.classList.remove('open');
    $('#export-btn').setAttribute('aria-expanded', 'false');
  }
});
function copyLink() {
  const url = location.href;
  (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast('Link copied'), () => toast('Copy failed. Copy the address bar instead.'));
}
$('.pop', menu).addEventListener('click', async (e) => {
  const b = e.target.closest('[data-export]');
  if (!b) return;
  menu.classList.remove('open');
  const st = { ...s, review: s.tab === 'review' };
  const name = zone.id;
  try {
    if (b.dataset.export === 'svg') download(`${name}.svg`, buildSvg(zone, scene, st), 'image/svg+xml');
    if (b.dataset.export === 'png') {
      const svg = buildSvg(zone, scene, st);
      const { width, height } = svgSize(svg);
      download(`${name}.png`, await svgToPngBlob(svg, width, height, 2));
    }
    if (b.dataset.export === 'drawio') download(`${name}.drawio`, buildDrawio(zone, scene, st), 'application/xml');
    if (b.dataset.export === 'json') download(`${name}.json`, buildJson(zone, scene, st), 'application/json');
    if (b.dataset.export === 'md') download(`${name}.md`, buildMarkdown(zone, scene, st, new URL('./', location.href).href), 'text/markdown');
    if (b.dataset.export === 'link') copyLink();
    if (b.dataset.export === 'print') window.print();
  } catch (err) {
    toast('Export failed: ' + err.message);
  }
});
window.addEventListener('beforeprint', () => {
  board.setAttribute('viewBox', `0 0 ${scene.lay.width} ${scene.lay.height}`);
  vp.style.transform = 'none';
});
window.addEventListener('afterprint', () => {
  board.removeAttribute('viewBox');
  applyView(false);
});

// ---------- keyboard ----------
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
  const k = e.key;
  const pan = (dx, dy) => { view.x += dx; view.y += dy; applyView(false); };
  if (k === '+' || k === '=') zoomAt(1.2);
  else if (k === '-' || k === '_') zoomAt(1 / 1.2);
  else if (k === '0') fit();
  else if (k === 'ArrowLeft' && tag !== 'button') pan(80, 0);
  else if (k === 'ArrowRight' && tag !== 'button') pan(-80, 0);
  else if (k === 'ArrowUp' && tag !== 'button') pan(0, 80);
  else if (k === 'ArrowDown' && tag !== 'button') pan(0, -80);
  else if (k === '[') { stopPlay(); goStep(s.step - 1); }
  else if (k === ']') { stopPlay(); goStep(s.step + 1); }
  else if (k === 'p' || k === 'P') (playing ? stopPlay : startPlay)();
  else if (k === '/') { e.preventDefault(); $('#q').focus(); }
  else if (k === 'Escape') {
    s.sel = '';
    s.step = 0;
    stopPlay();
    decorate();
    renderRight();
    syncUrl();
  } else return;
  if (k.startsWith('Arrow') && tag !== 'button') e.preventDefault();
});

// ---------- init ----------
flat = flatten(zone);
buildLeft();
redraw(true);
renderRight();
if (s.step) {
  const tab = s.tab;
  goStep(s.step);
  s.tab = tab;
  renderRight();
} else if (s.sel) revealNode(s.sel);
syncUrl();
document.title = `${zone.name} | AI Landing Zones Explorer`;

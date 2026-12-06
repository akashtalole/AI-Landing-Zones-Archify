// Pure engine: no DOM, importable from Node and the browser.
import { PILLARS, LAYERS, SCALES, REVIEW_CHECKS, EQUIVALENTS } from './data/common.js';
import { AZURE_ZONES } from './data/azure.js';
import { AWS_ZONES } from './data/aws.js';

export const ZONES = [...AZURE_ZONES, ...AWS_ZONES];

// Closest architecture on the other cloud, used by the compare view.
export const COUNTERPARTS = {
  'ai-lz-standalone': 'aws-genai-workload',
  'ai-lz-hub': 'aws-control-tower-lz',
  'agent-lz': 'aws-agentic-lz',
  'ai-gateway-lz': 'aws-ai-gateway',
  'aws-genai-workload': 'ai-lz-standalone',
  'aws-control-tower-lz': 'ai-lz-hub',
  'aws-agentic-lz': 'agent-lz',
  'aws-ai-gateway': 'ai-gateway-lz',
};

export function getZone(id, zones = ZONES) {
  return zones.find((z) => z.id === id) || null;
}

export function zonesFor(cloud, zones = ZONES) {
  return zones.filter((z) => z.cloud === cloud);
}

// ---------- structure helpers ----------

export function flatten(zone) {
  const nodes = new Map();
  const groups = new Map();
  const parent = new Map();
  (function walk(g, parentId) {
    groups.set(g.id, g);
    parent.set(g.id, parentId);
    for (const n of g.nodes || []) {
      nodes.set(n.id, n);
      parent.set(n.id, g.id);
    }
    for (const c of g.groups || []) walk(c, g.id);
  })(zone.root, null);
  return { nodes, groups, parent };
}

export function isVisible(node, opts = {}) {
  const hidden = toSet(opts.hiddenLayers);
  const removed = toSet(opts.removed);
  return !hidden.has(node.layer) && !removed.has(node.id);
}

function toSet(v) {
  return v instanceof Set ? v : new Set(v || []);
}

// Edge numbering derived from steps: edge id -> step number.
export function stepIndex(zone) {
  const m = {};
  for (const s of zone.steps || []) m[s.edge] = s.n;
  return m;
}

// ---------- layers ----------

export function layerCounts(zone) {
  const { nodes } = flatten(zone);
  const out = {};
  for (const k of Object.keys(LAYERS)) out[k] = 0;
  for (const n of nodes.values()) out[n.layer] = (out[n.layer] || 0) + 1;
  return out;
}

export function toggleLayer(hidden, layer) {
  const s = new Set(hidden || []);
  if (s.has(layer)) s.delete(layer);
  else s.add(layer);
  return [...s];
}

// ---------- layout ----------

export const METRICS = { nodeW: 176, nodeH: 64, gap: 40, pad: 24, header: 30 };

function masonry(items, cols, gap) {
  const n = Math.max(1, Math.min(cols, items.length));
  const colH = new Array(n).fill(0);
  const colItems = Array.from({ length: n }, () => []);
  for (const it of items) {
    let c = 0;
    for (let i = 1; i < n; i++) if (colH[i] < colH[c]) c = i;
    colItems[c].push(it);
    colH[c] += it.h + gap;
  }
  const colW = colItems.map((arr) => arr.reduce((m, it) => Math.max(m, it.w), 0));
  let x = 0;
  let totalH = 0;
  colItems.forEach((arr, c) => {
    let y = 0;
    for (const it of arr) {
      it.rx = x;
      it.ry = y;
      y += it.h + gap;
    }
    totalH = Math.max(totalH, y - gap);
    x += colW[c] + gap;
  });
  return { w: Math.max(0, x - gap), h: Math.max(0, totalH) };
}

function measure(group, opts, M) {
  const nodeItems = (group.nodes || [])
    .filter((n) => isVisible(n, opts))
    .map((n) => ({ type: 'node', ref: n, w: M.nodeW, h: M.nodeH }));
  const groupItems = (group.groups || [])
    .map((g) => measure(g, opts, M))
    .filter(Boolean)
    .map((m) => ({ type: 'group', ref: m.group, m, w: m.w, h: m.h }));
  if (!nodeItems.length && !groupItems.length) return null;

  let items;
  if (nodeItems.length && groupItems.length) {
    const cols = Math.min(nodeItems.length, 4);
    const block = masonry(nodeItems, cols, M.gap);
    items = [{ type: 'block', items: nodeItems, w: block.w, h: block.h }, ...groupItems];
  } else {
    items = nodeItems.length ? nodeItems : groupItems;
  }
  const hasGroups = groupItems.length > 0;
  const cols = group.cols || (hasGroups ? Math.min(items.length, 2) : Math.min(items.length, 4));
  const body = masonry(items, cols, M.gap);
  const labelW = group.label.length * 7.2 + 36;
  const w = Math.max(body.w + M.pad * 2, labelW);
  const h = body.h + M.pad * 2 + M.header - 8;
  return { group, items, body, w, h };
}

function place(m, x, y, out, M, depth) {
  out.groups[m.group.id] = { id: m.group.id, label: m.group.label, kind: m.group.kind, depth, x, y, w: m.w, h: m.h };
  const ox = x + (m.w - m.body.w) / 2;
  const oy = y + M.header + M.pad - 8;
  const put = (it, bx, by) => {
    if (it.type === 'node') out.nodes[it.ref.id] = { id: it.ref.id, x: bx, y: by, w: it.w, h: it.h };
    else if (it.type === 'group') place(it.m, bx, by, out, M, depth + 1);
    else {
      for (const n of it.items) put(n, bx + n.rx, by + n.ry);
    }
  };
  for (const it of m.items) put(it, ox + it.rx, oy + it.ry);
}

// Returns {width,height,nodes:{id:{x,y,w,h}},groups:{id:{x,y,w,h,label,kind,depth}}}
export function layout(zone, opts = {}) {
  const M = { ...METRICS, ...(opts.metrics || {}) };
  const root = measure(zone.root, opts, M);
  const out = { width: 0, height: 0, nodes: {}, groups: {} };
  if (!root) return out;
  const margin = 20;
  place(root, margin, margin, out, M, 0);
  out.width = root.w + margin * 2;
  out.height = root.h + margin * 2;
  return out;
}

// ---------- orthogonal routing ----------

const DIRS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

class Heap {
  constructor() {
    this.a = [];
  }
  push(item) {
    const a = this.a;
    a.push(item);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].f <= a[i].f) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop() {
    const a = this.a;
    const top = a[0];
    const last = a.pop();
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        let l = 2 * i + 1;
        const r = l + 1;
        if (l >= a.length) break;
        if (r < a.length && a[r].f < a[l].f) l = r;
        if (a[i].f <= a[l].f) break;
        [a[i], a[l]] = [a[l], a[i]];
        i = l;
      }
    }
    return top;
  }
  get size() {
    return this.a.length;
  }
}

function uniqSorted(arr) {
  return [...new Set(arr.map((v) => Math.round(v * 100) / 100))].sort((a, b) => a - b);
}

function sidePoint(r, side) {
  if (side === 0) return { x: r.x + r.w, y: r.y + r.h / 2 };
  if (side === 1) return { x: r.x + r.w / 2, y: r.y + r.h };
  if (side === 2) return { x: r.x, y: r.y + r.h / 2 };
  return { x: r.x + r.w / 2, y: r.y };
}

function preferredSides(a, b) {
  const dx = b.x + b.w / 2 - (a.x + a.w / 2);
  const dy = b.y + b.h / 2 - (a.y + a.h / 2);
  const h = dx >= 0 ? 0 : 2;
  const v = dy >= 0 ? 1 : 3;
  const first = Math.abs(dx) * 0.6 >= Math.abs(dy) ? [h, v] : [v, h];
  const outA = first[0];
  const inB = (outA + 2) % 4;
  return { outA, inB, alt: first[1] };
}

const insideRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

// Route all visible edges. Returns { edgeId: { points:[{x,y}], label:{x,y}, fallback } }
export function routeEdges(zone, lay, opts = {}) {
  const margin = (opts.metrics && opts.metrics.gap ? opts.metrics.gap : METRICS.gap) / 3;
  const rects = Object.values(lay.nodes);
  const xsRaw = [0, lay.width];
  const ysRaw = [0, lay.height];
  for (const r of rects) {
    xsRaw.push(r.x - margin, r.x, r.x + r.w / 2, r.x + r.w, r.x + r.w + margin);
    ysRaw.push(r.y - margin, r.y, r.y + r.h / 2, r.y + r.h, r.y + r.h + margin);
  }
  const xs = uniqSorted(xsRaw);
  const ys = uniqSorted(ysRaw);
  const xi = new Map(xs.map((v, i) => [v, i]));
  const yi = new Map(ys.map((v, i) => [v, i]));
  const W = xs.length;
  const H = ys.length;
  const key = (i, j) => j * W + i;

  const blockedV = new Uint8Array(W * H);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) for (const r of rects) if (insideRect(xs[i], ys[j], r)) blockedV[key(i, j)] = 1;

  const segBlocked = (i1, j1, i2, j2) => {
    const mx = (xs[i1] + xs[i2]) / 2;
    const my = (ys[j1] + ys[j2]) / 2;
    for (const r of rects) if (insideRect(mx, my, r)) return true;
    return false;
  };

  const used = new Map();
  const result = {};

  const search = (start, goal, startDir) => {
    const si = xi.get(Math.round(start.x * 100) / 100);
    const sj = yi.get(Math.round(start.y * 100) / 100);
    const gi = xi.get(Math.round(goal.x * 100) / 100);
    const gj = yi.get(Math.round(goal.y * 100) / 100);
    if (si === undefined || sj === undefined || gi === undefined || gj === undefined) return null;
    const best = new Map();
    const heap = new Heap();
    const h0 = Math.abs(xs[si] - xs[gi]) + Math.abs(ys[sj] - ys[gj]);
    heap.push({ i: si, j: sj, d: startDir, g: 0, f: h0, prev: null });
    best.set(`${si},${sj},${startDir}`, 0);
    let guard = 0;
    while (heap.size && guard++ < 200000) {
      const cur = heap.pop();
      if (cur.i === gi && cur.j === gj) {
        const pts = [];
        for (let n = cur; n; n = n.prev) pts.push({ x: xs[n.i], y: ys[n.j] });
        return pts.reverse();
      }
      if (best.get(`${cur.i},${cur.j},${cur.d}`) < cur.g) continue;
      for (let d = 0; d < 4; d++) {
        if (d === (cur.d + 2) % 4 && cur.prev) continue;
        const ni = cur.i + DIRS[d][0];
        const nj = cur.j + DIRS[d][1];
        if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue;
        const isGoal = ni === gi && nj === gj;
        if (blockedV[key(ni, nj)] && !isGoal) continue;
        if (segBlocked(cur.i, cur.j, ni, nj)) continue;
        const len = Math.abs(xs[ni] - xs[cur.i]) + Math.abs(ys[nj] - ys[cur.j]);
        const sk = d % 2 === 0 ? `h${Math.min(cur.i, ni)},${cur.j}` : `v${cur.i},${Math.min(cur.j, nj)}`;
        const g = cur.g + len + (d !== cur.d ? 60 : 0) + (used.get(sk) || 0) * 25;
        const bk = `${ni},${nj},${d}`;
        if (best.has(bk) && best.get(bk) <= g) continue;
        best.set(bk, g);
        const f = g + Math.abs(xs[ni] - xs[gi]) + Math.abs(ys[nj] - ys[gj]);
        heap.push({ i: ni, j: nj, d, g, f, prev: cur });
      }
    }
    return null;
  };

  const simplify = (pts) => {
    const out = [pts[0]];
    for (let k = 1; k < pts.length - 1; k++) {
      const a = out[out.length - 1];
      const b = pts[k];
      const c = pts[k + 1];
      if ((a.x === b.x && b.x === c.x) || (a.y === b.y && b.y === c.y)) continue;
      out.push(b);
    }
    out.push(pts[pts.length - 1]);
    return out;
  };

  const markUsed = (pts) => {
    for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k];
      const b = pts[k + 1];
      if (a.y === b.y) {
        const i1 = xi.get(Math.min(a.x, b.x));
        const i2 = xi.get(Math.max(a.x, b.x));
        for (let i = i1; i < i2; i++) used.set(`h${i},${yi.get(a.y)}`, (used.get(`h${i},${yi.get(a.y)}`) || 0) + 1);
      } else {
        const j1 = yi.get(Math.min(a.y, b.y));
        const j2 = yi.get(Math.max(a.y, b.y));
        for (let j = j1; j < j2; j++) used.set(`v${xi.get(a.x)},${j}`, (used.get(`v${xi.get(a.x)},${j}`) || 0) + 1);
      }
    }
  };

  for (const e of zone.edges) {
    const A = lay.nodes[e.from];
    const B = lay.nodes[e.to];
    if (!A || !B) continue;
    const pref = preferredSides(A, B);
    const combos = [[pref.outA, pref.inB], [pref.alt, (pref.alt + 2) % 4], [pref.outA, pref.alt], [pref.alt, pref.inB]];
    for (let s1 = 0; s1 < 4; s1++) for (let s2 = 0; s2 < 4; s2++) combos.push([s1, s2]);
    let pts = null;
    for (const [sa, sb] of combos) {
      const p1 = sidePoint(A, sa);
      const p2 = sidePoint(B, sb);
      const raw = search(p1, p2, sa);
      if (raw && raw.length > 1) {
        pts = simplify(raw);
        break;
      }
    }
    let fallback = false;
    if (!pts) {
      fallback = true;
      const p1 = sidePoint(A, pref.outA);
      const p2 = sidePoint(B, pref.inB);
      pts = simplify([p1, { x: p2.x, y: p1.y }, p2]);
    } else markUsed(pts);
    result[e.id] = { points: pts, label: labelPoint(pts), fallback };
  }
  return result;
}

function labelPoint(pts) {
  let best = 0;
  let bi = 0;
  for (let k = 0; k < pts.length - 1; k++) {
    const len = Math.abs(pts[k + 1].x - pts[k].x) + Math.abs(pts[k + 1].y - pts[k].y);
    if (len > best) {
      best = len;
      bi = k;
    }
  }
  const a = pts[bi];
  const b = pts[bi + 1] || a;
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

// True if any segment of the path passes through the interior of a node other than its endpoints.
export function pathCrossesNode(points, lay, ignore = []) {
  for (let k = 0; k < points.length - 1; k++) {
    const a = points[k];
    const b = points[k + 1];
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    for (const [id, r] of Object.entries(lay.nodes)) {
      if (ignore.includes(id)) continue;
      if (mx > r.x && mx < r.x + r.w && my > r.y && my < r.y + r.h) return id;
    }
  }
  return null;
}

// ---------- equivalents ----------

export function equivalentFor(conceptOrNode, targetCloud) {
  const concept = typeof conceptOrNode === 'string' ? conceptOrNode : conceptOrNode && conceptOrNode.concept;
  const e = concept && EQUIVALENTS[concept];
  if (!e) return null;
  return { concept, label: e.label, service: e[targetCloud], azure: e.azure, aws: e.aws, note: e.note };
}

export function nodesForConcept(zone, concept) {
  const { nodes } = flatten(zone);
  return [...nodes.values()].filter((n) => n.concept === concept);
}

// For each node in `zone`, the equivalent service on `targetCloud` and matching nodes in the counterpart zone.
export function mapZone(zone, targetCloud, zones = ZONES) {
  const cp = getZone(COUNTERPARTS[zone.id], zones);
  const { nodes } = flatten(zone);
  return [...nodes.values()].map((node) => {
    const eq = equivalentFor(node, targetCloud);
    const matches = eq && cp && cp.cloud === targetCloud ? nodesForConcept(cp, node.concept).map((n) => n.id) : [];
    return { node: node.id, concept: node.concept || null, service: eq ? eq.service : null, matches };
  });
}

// ---------- review scorer ----------

export function review(zone, opts = {}) {
  const removed = toSet(opts.removed);
  const { nodes } = flatten(zone);
  const present = [...nodes.values()].filter((n) => !removed.has(n.id));
  const provided = new Map();
  for (const n of present) for (const c of n.controls || []) (provided.get(c) || provided.set(c, []).get(c)).push(n.id);
  const tags = new Set(zone.tags || []);
  const checks = REVIEW_CHECKS.filter((c) => !c.when || c.when.some((t) => tags.has(t))).map((c) => ({
    id: c.id,
    pillar: c.pillar,
    title: c.title,
    weight: c.weight,
    fix: c.fix,
    control: c.control,
    pass: provided.has(c.control),
    providers: provided.get(c.control) || [],
  }));
  const pillars = {};
  for (const p of Object.keys(PILLARS)) pillars[p] = { score: null, got: 0, max: 0, failed: [], passed: [] };
  for (const c of checks) {
    const p = pillars[c.pillar];
    p.max += c.weight;
    if (c.pass) {
      p.got += c.weight;
      p.passed.push(c.id);
    } else p.failed.push(c.id);
  }
  let got = 0;
  let max = 0;
  for (const p of Object.values(pillars)) {
    p.score = p.max ? Math.round((p.got / p.max) * 100) : null;
    got += p.got;
    max += p.max;
  }
  const overall = max ? Math.round((got / max) * 100) : 100;
  const grade = overall >= 90 ? 'A' : overall >= 80 ? 'B' : overall >= 65 ? 'C' : overall >= 50 ? 'D' : 'F';
  return { overall, grade, pillars, checks, failed: checks.filter((c) => !c.pass) };
}

// ---------- cost heuristic ----------

export function estimateCost(zone, opts = {}) {
  const scale = SCALES[opts.scale] ? opts.scale : 'prod';
  const factor = SCALES[scale].factor;
  const removed = toSet(opts.removed);
  const { nodes } = flatten(zone);
  const items = [];
  const byLayer = {};
  let total = 0;
  for (const n of nodes.values()) {
    if (removed.has(n.id)) continue;
    const c = Math.round((n.cost || 0) * factor);
    total += c;
    byLayer[n.layer] = (byLayer[n.layer] || 0) + c;
    if (c > 0) items.push({ id: n.id, label: n.label, layer: n.layer, monthly: c });
  }
  items.sort((a, b) => b.monthly - a.monthly);
  return { scale, total, byLayer, items };
}

// ---------- URL state ----------

export const DEFAULT_STATE = { cloud: 'azure', zone: 'ai-lz-standalone', hide: [], rm: [], sel: '', scale: 'prod', theme: 'light', step: 0, review: false };

const list = (v) => (v ? String(v).split(',').map((s) => s.trim()).filter(Boolean) : []);

export function encodeState(state, zones = ZONES) {
  const s = { ...DEFAULT_STATE, ...state };
  const p = new URLSearchParams();
  const zone = getZone(s.zone, zones);
  if (s.cloud !== DEFAULT_STATE.cloud || (zone && zone.cloud !== DEFAULT_STATE.cloud)) p.set('cloud', s.cloud);
  p.set('zone', s.zone);
  if (s.hide.length) p.set('hide', [...s.hide].join(','));
  if (s.rm.length) p.set('rm', [...s.rm].join(','));
  if (s.sel) p.set('sel', s.sel);
  if (s.scale !== DEFAULT_STATE.scale) p.set('scale', s.scale);
  if (s.theme !== DEFAULT_STATE.theme) p.set('theme', s.theme);
  if (s.step) p.set('step', String(s.step));
  if (s.review) p.set('review', '1');
  return p.toString();
}

// Short aliases accepted for the zone parameter.
export const ZONE_ALIASES = {
  standalone: 'ai-lz-standalone',
  hub: 'ai-lz-hub',
  agent: 'agent-lz',
  gateway: 'ai-gateway-lz',
  'control-tower': 'aws-control-tower-lz',
  genai: 'aws-genai-workload',
  agentcore: 'aws-agentic-lz',
  'aws-gateway': 'aws-ai-gateway',
};

// Accepts a query string, URLSearchParams or plain object. Unknown or invalid values fall back to defaults.
export function decodeState(input, zones = ZONES) {
  let p;
  if (input instanceof URLSearchParams) p = input;
  else if (typeof input === 'string') p = new URLSearchParams(input.replace(/^[?#]/, ''));
  else p = new URLSearchParams(input || {});
  const st = { ...DEFAULT_STATE, hide: [], rm: [] };
  let zone = getZone(ZONE_ALIASES[p.get('zone')] || p.get('zone'), zones);
  const cloud = p.get('cloud');
  if (!zone && (cloud === 'azure' || cloud === 'aws')) zone = zonesFor(cloud, zones)[0];
  if (!zone) zone = getZone(DEFAULT_STATE.zone, zones) || zones[0];
  st.zone = zone.id;
  st.cloud = zone.cloud;
  st.hide = list(p.get('hide')).filter((l) => LAYERS[l]);
  const { nodes } = flatten(zone);
  st.rm = list(p.get('rm')).filter((id) => nodes.has(id));
  const sel = p.get('sel');
  st.sel = sel && nodes.has(sel) ? sel : '';
  st.scale = SCALES[p.get('scale')] ? p.get('scale') : DEFAULT_STATE.scale;
  st.theme = p.get('theme') === 'dark' ? 'dark' : 'light';
  const step = parseInt(p.get('step'), 10);
  st.step = Number.isFinite(step) && step > 0 && step <= (zone.steps || []).length ? step : 0;
  st.review = p.get('review') === '1';
  return st;
}

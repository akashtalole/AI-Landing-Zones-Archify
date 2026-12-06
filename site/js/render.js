// SVG renderer. Pure string output so it runs in the browser and in Node tests.
// Colors are passed through a palette. The live board uses CSS variables, exports use fixed hex values.
import { LAYERS } from './data/common.js';
import { layout, routeEdges, stepIndex } from './engine.js';

export const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const safeUrl = (u) => (/^https:\/\//i.test(u || '') ? u : '#');

export const PALETTES = {
  css: { bg: 'var(--bg)', text: 'var(--text)', muted: 'var(--muted)', node: 'var(--node)', nodeStroke: 'var(--node-stroke)', accent: 'var(--accent)', onAccent: '#ffffff' },
  light: { bg: '#f5f7fb', text: '#1b2433', muted: '#5b6678', node: '#ffffff', nodeStroke: '#c9d1de', accent: '#2563eb', onAccent: '#ffffff' },
  dark: { bg: '#0e131c', text: '#e6ebf5', muted: '#9aa7bd', node: '#1a2332', nodeStroke: '#34425a', accent: '#5b9bff', onAccent: '#0b1220' },
};

export const KIND = {
  tenant: { color: '#64748b', tag: 'Tenant', dash: '' },
  mgmt: { color: '#8a5cd6', tag: 'Management group', dash: '' },
  subscription: { color: '#2f7fd8', tag: 'Subscription', dash: '' },
  account: { color: '#2f7fd8', tag: 'Account', dash: '' },
  ou: { color: '#0e9aa7', tag: 'Org unit', dash: '' },
  region: { color: '#2a9d5c', tag: 'Region', dash: '8 5' },
  network: { color: '#e08a1e', tag: 'Network', dash: '' },
  subnet: { color: '#94a3b8', tag: 'Subnet', dash: '4 4' },
  zone: { color: '#64748b', tag: 'Zone', dash: '4 4' },
  external: { color: '#6b7280', tag: 'External', dash: '2 4' },
  group: { color: '#64748b', tag: 'Group', dash: '' },
};

// ---------- self-drawn glyphs (24x24, stroke only) ----------
const G = {
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-4 3.2-6 7-6s7 2 7 6"/>',
  shield: '<path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  key: '<circle cx="8" cy="12" r="3.5"/><path d="M11.5 12H21M17 12v3M20 12v2"/>',
  db: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l6 6"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
  bot: '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V5M9.5 13h.01M14.5 13h.01M9 16h6"/><circle cx="12" cy="4" r="1"/>',
  cube: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  net: '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M11 7.3L6 16.8M13 7.3l5 9.5M7.5 19h9"/>',
  wall: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 10h18M3 15h18M9 5v5M15 10v5M9 15v4"/>',
  gate: '<path d="M3 8h13M12 4l4 4-4 4M21 16H8M12 12l-4 4 4 4"/>',
  chart: '<path d="M4 20V4M4 20h16"/><path d="M8 15l3-4 3 2 5-7"/>',
  gov: '<path d="M12 3v18M6 21h12M5 7h14"/><path d="M5 7l-3 7a3 3 0 006 0zM19 7l-3 7a3 3 0 006 0z"/>',
  cloud: '<path d="M7 18a4 4 0 010-8 5.5 5.5 0 0110.6 1.4A3.3 3.3 0 0117 18z"/>',
  bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  plug: '<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 01-12 0zM12 17v4"/>',
  badge: '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6.5 16c.5-2 5-2 5 0M14 10h4M14 14h4"/>',
};

const CONCEPT_GLYPH = {
  users: 'user', hybrid: 'cloud', identity: 'badge', 'agent-identity': 'badge', 'managed-identity': 'badge',
  policy: 'gov', 'org-hierarchy': 'gov', cost: 'gov', 'landing-zone-automation': 'gov', 'config-compliance': 'gov', 'data-governance': 'gov',
  firewall: 'wall', waf: 'shield', ddos: 'shield', 'threat-protection': 'shield', cspm: 'shield', 'content-safety': 'shield',
  'private-endpoint': 'plug', 'private-dns': 'net', 'hub-network': 'net', vnet: 'net', edge: 'cloud',
  'api-gateway': 'gate', 'tool-gateway': 'gate', 'model-platform': 'spark', 'ml-platform': 'spark', evaluation: 'spark',
  'agent-service': 'bot', 'agent-framework': 'bot', 'agent-memory': 'bot', 'vector-search': 'search',
  nosql: 'db', 'object-storage': 'db', cache: 'bolt', secrets: 'key', bastion: 'key',
  'container-platform': 'cube', registry: 'cube', functions: 'bolt', 'app-config': 'doc',
  logging: 'chart', tracing: 'chart', audit: 'chart', 'event-stream': 'chart', 'document-ai': 'doc',
};
const LAYER_GLYPH = { identity: 'badge', network: 'net', data: 'db', ai: 'spark', agents: 'cube', security: 'shield', observability: 'chart', governance: 'gov' };

export function glyphFor(node) {
  return CONCEPT_GLYPH[node.concept] || LAYER_GLYPH[node.layer] || 'cloud';
}
export function glyphSvg(name, color, size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${G[name] || G.cloud}</svg>`;
}

// ---------- scene ----------
const sceneCache = new Map();
export function buildScene(zone, hide = []) {
  const key = `${zone.id}|${[...hide].sort().join(',')}`;
  if (sceneCache.has(key)) return sceneCache.get(key);
  const lay = layout(zone, { hiddenLayers: hide });
  const routes = routeEdges(zone, lay);
  const scene = { lay, routes };
  sceneCache.set(key, scene);
  return scene;
}

function wrap(text, max, maxLines) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (cur && (cur + ' ' + w).length > max) {
      lines.push(cur);
      cur = w;
    } else cur = cur ? cur + ' ' + w : w;
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = lines[maxLines - 1].replace(/.{0,2}$/, '') + '...';
  }
  return lines;
}

export function roundedPath(pts, r = 8) {
  if (pts.length < 2) return '';
  let d = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const c = pts[i + 1];
    const l1 = Math.hypot(b.x - a.x, b.y - a.y);
    const l2 = Math.hypot(c.x - b.x, c.y - b.y);
    const rr = Math.min(r, l1 / 2, l2 / 2);
    const p1 = { x: b.x - ((b.x - a.x) / l1) * rr, y: b.y - ((b.y - a.y) / l1) * rr };
    const p2 = { x: b.x + ((c.x - b.x) / l2) * rr, y: b.y + ((c.y - b.y) / l2) * rr };
    d += ` L${p1.x} ${p1.y} Q${b.x} ${b.y} ${p2.x} ${p2.y}`;
  }
  const e = pts[pts.length - 1];
  return d + ` L${e.x} ${e.y}`;
}

function arrowHead(pts, color) {
  const n = pts.length;
  const a = pts[n - 2];
  const b = pts[n - 1];
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const L = 10;
  const spread = 0.5;
  const p = (s) => `${(b.x - L * Math.cos(ang + s)).toFixed(1)} ${(b.y - L * Math.sin(ang + s)).toFixed(1)}`;
  return `<path class="ahead" d="M${p(spread)} L${b.x} ${b.y} L${p(-spread)}" style="fill:none;stroke:${color};stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round"/>`;
}

function nodeSvg(n, r, pal, removed) {
  const color = LAYERS[n.layer].color;
  const cy = r.h / 2;
  const lines = wrap(n.label, 21, 3);
  const lh = 14;
  const y0 = cy - ((lines.length - 1) * lh) / 2 + 4;
  const text = lines.map((t, i) => `<text x="50" y="${y0 + i * lh}" style="fill:${pal.text};font-size:12px;font-weight:600">${esc(t)}</text>`).join('');
  const rm = removed.has(n.id);
  return (
    `<g class="node${rm ? ' removed' : ''}" data-id="${esc(n.id)}" data-layer="${esc(n.layer)}" transform="translate(${r.x} ${r.y})" tabindex="0" role="button" aria-label="${esc(n.label)}, ${esc(LAYERS[n.layer].label)}${rm ? ', removed' : ''}"${rm ? ' opacity="0.5"' : ''}>` +
    `<title>${esc(n.label)}</title>` +
    `<rect class="nbox" width="${r.w}" height="${r.h}" rx="11" style="fill:${pal.node};stroke:${rm ? pal.muted : pal.nodeStroke};stroke-width:1.2"${rm ? ' stroke-dasharray="5 4"' : ''}/>` +
    `<rect x="0" y="12" width="4" height="${r.h - 24}" rx="2" style="fill:${color}"/>` +
    `<circle cx="27" cy="${cy}" r="15" style="fill:${color};fill-opacity:0.14"/>` +
    `<g transform="translate(16 ${cy - 11}) scale(0.92)" style="fill:none;stroke:${color};stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round">${G[glyphFor(n)]}</g>` +
    text +
    (rm ? `<path d="M10 ${r.h - 10} L${r.w - 10} 10" style="stroke:${pal.muted};stroke-width:1.5"/>` : '') +
    `</g>`
  );
}

// Inner SVG markup for the board. o: {pal, removed:Set|array}
export function drawScene(zone, scene, o = {}) {
  const pal = o.pal || PALETTES.css;
  const removed = o.removed instanceof Set ? o.removed : new Set(o.removed || []);
  const { lay, routes } = scene;
  const nodeMap = new Map();
  (function walk(g) {
    for (const n of g.nodes || []) nodeMap.set(n.id, n);
    for (const c of g.groups || []) walk(c);
  })(zone.root);
  const steps = stepIndex(zone);

  let out = '';
  for (const g of Object.values(lay.groups)) {
    const k = KIND[g.kind] || KIND.group;
    const tinted = g.depth === 0 ? 0.03 : 0.045;
    const tagW = g.label.length * 7 + 28;
    out +=
      `<g class="grp" data-group="${esc(g.id)}" data-kind="${esc(g.kind)}">` +
      `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="14" style="fill:${k.color};fill-opacity:${tinted};stroke:${k.color};stroke-width:1.4;stroke-opacity:0.85"${k.dash ? ` stroke-dasharray="${k.dash}"` : ''}/>` +
      `<text x="${g.x + 14}" y="${g.y + 21}" style="fill:${pal.text};font-size:12.5px;font-weight:700">${esc(g.label)}</text>` +
      (g.w > tagW + 90 ? `<text x="${g.x + g.w - 14}" y="${g.y + 21}" text-anchor="end" style="fill:${k.color};font-size:9.5px;font-weight:700;letter-spacing:.08em">${esc(k.tag.toUpperCase())}</text>` : '') +
      `</g>`;
  }

  let edges = '';
  let callouts = '';
  for (const e of zone.edges) {
    const rt = routes[e.id];
    if (!rt || removed.has(e.from) || removed.has(e.to)) continue;
    const color = LAYERS[e.layer] ? LAYERS[e.layer].color : pal.muted;
    const d = roundedPath(rt.points);
    const n = steps[e.id];
    edges +=
      `<g class="edge" data-edge="${esc(e.id)}" data-from="${esc(e.from)}" data-to="${esc(e.to)}"${n ? ` data-step="${n}"` : ''}>` +
      `<title>${esc(e.label)}</title>` +
      `<path class="hit" d="${d}" style="fill:none;stroke:transparent;stroke-width:14"/>` +
      `<path class="line" d="${d}" style="fill:none;stroke:${color};stroke-width:1.7;stroke-opacity:0.9"${e.dashed ? ' stroke-dasharray="6 5"' : ''}/>` +
      arrowHead(rt.points, color) +
      `</g>`;
    if (n) {
      const p = rt.label;
      callouts +=
        `<g class="callout" data-step="${n}" transform="translate(${p.x} ${p.y})" tabindex="0" role="button" aria-label="Step ${n}: ${esc(e.label)}">` +
        `<circle r="11.5" style="fill:${pal.accent};stroke:${pal.bg};stroke-width:2"/>` +
        `<text y="4" text-anchor="middle" style="fill:${pal.onAccent};font-size:11.5px;font-weight:800">${n}</text></g>`;
    }
  }

  let nodes = '';
  for (const [id, r] of Object.entries(lay.nodes)) nodes += nodeSvg(nodeMap.get(id), r, pal, removed);
  return out + edges + nodes + callouts;
}

// Standalone SVG document for export, with a title block and layer legend.
export function svgDocument(zone, scene, o = {}) {
  const theme = o.theme === 'dark' ? 'dark' : 'light';
  const pal = PALETTES[theme];
  const { lay } = scene;
  const top = 78;
  const bottom = 34;
  const W = Math.max(lay.width, 640);
  const H = lay.height + top + bottom;
  const legend = Object.entries(LAYERS)
    .map(([, l], i) => `<g transform="translate(${20 + i * 165} 56)"><circle r="5" cx="5" cy="-4" style="fill:${l.color}"/><text x="16" style="fill:${pal.muted};font-size:11px">${esc(l.label)}</text></g>`)
    .join('');
  const label = (zone.cloud === 'aws' ? 'AWS' : 'Azure') + ' | ' + zone.name;
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Segoe UI, Roboto, Helvetica, Arial, sans-serif">` +
    `<title>${esc(zone.name)}</title><desc>${esc(zone.tagline)}</desc>` +
    `<rect width="${W}" height="${H}" style="fill:${pal.bg}"/>` +
    `<text x="20" y="30" style="fill:${pal.text};font-size:20px;font-weight:700">${esc(label)}</text>` +
    legend +
    `<g transform="translate(0 ${top})">${drawScene(zone, scene, { pal, removed: o.removed })}</g>` +
    `<text x="20" y="${H - 12}" style="fill:${pal.muted};font-size:11px">Independent research project. Not affiliated with Microsoft or AWS. Costs are rough heuristics.</text>` +
    `</svg>`
  );
}

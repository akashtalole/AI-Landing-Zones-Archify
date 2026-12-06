// Export helpers. Builders are pure (testable in Node); download helpers need a browser.
import { LAYERS, PILLARS, SCALES, DISCLAIMER } from './data/common.js';
import { flatten, review, estimateCost, equivalentFor, encodeState } from './engine.js';
import { svgDocument, esc, KIND } from './render.js';

const xmlEsc = esc;

export function buildSvg(zone, scene, state) {
  return svgDocument(zone, scene, { theme: state.theme, removed: state.rm });
}

// draw.io (diagrams.net) uncompressed mxfile. Groups are drawn first so nodes sit on top.
export function buildDrawio(zone, scene, state) {
  const { lay, routes } = scene;
  const removed = new Set(state.rm || []);
  const { nodes } = flatten(zone);
  const ids = new Map();
  let n = 2;
  const idOf = (key) => {
    if (!ids.has(key)) ids.set(key, `c${n++}`);
    return ids.get(key);
  };
  let cells = '<mxCell id="0"/><mxCell id="1" parent="0"/>';
  for (const g of Object.values(lay.groups)) {
    const k = KIND[g.kind] || KIND.group;
    const style = `rounded=1;arcSize=3;whiteSpace=wrap;html=1;fillColor=none;strokeColor=${k.color};strokeWidth=1.5;${k.dash ? 'dashed=1;' : ''}verticalAlign=top;align=left;spacingLeft=12;spacingTop=2;fontStyle=1;fontSize=12;fontColor=#1b2433;`;
    cells += `<mxCell id="${idOf('g:' + g.id)}" value="${xmlEsc(g.label)}" style="${style}" vertex="1" parent="1"><mxGeometry x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" as="geometry"/></mxCell>`;
  }
  for (const [id, r] of Object.entries(lay.nodes)) {
    const node = nodes.get(id);
    const color = LAYERS[node.layer].color;
    const dead = removed.has(id);
    const style = `rounded=1;arcSize=14;whiteSpace=wrap;html=1;fillColor=#ffffff;strokeColor=${color};strokeWidth=2;fontSize=11;fontStyle=1;fontColor=#1b2433;${dead ? 'dashed=1;opacity=40;' : ''}`;
    cells += `<mxCell id="${idOf('n:' + id)}" value="${xmlEsc(node.label)}" style="${style}" vertex="1" parent="1" tooltip="${xmlEsc(node.desc)}"><mxGeometry x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" as="geometry"/></mxCell>`;
  }
  const stepOf = Object.fromEntries((zone.steps || []).map((s) => [s.edge, s.n]));
  for (const e of zone.edges) {
    const rt = routes[e.id];
    if (!rt || removed.has(e.from) || removed.has(e.to)) continue;
    const color = LAYERS[e.layer] ? LAYERS[e.layer].color : '#64748b';
    const mid = rt.points.slice(1, -1);
    const pts = mid.length ? `<Array as="points">${mid.map((p) => `<mxPoint x="${p.x}" y="${p.y}"/>`).join('')}</Array>` : '';
    const value = (stepOf[e.id] ? `${stepOf[e.id]}. ` : '') + e.label;
    const style = `edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;endArrow=open;endSize=8;strokeColor=${color};strokeWidth=1.6;fontSize=10;${e.dashed ? 'dashed=1;' : ''}`;
    cells += `<mxCell id="${idOf('e:' + e.id)}" value="${xmlEsc(value)}" style="${style}" edge="1" parent="1" source="${idOf('n:' + e.from)}" target="${idOf('n:' + e.to)}"><mxGeometry relative="1" as="geometry">${pts}</mxGeometry></mxCell>`;
  }
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n<mxfile host="ai-landing-zones-explorer"><diagram id="${xmlEsc(zone.id)}" name="${xmlEsc(zone.name)}">` +
    `<mxGraphModel dx="1200" dy="800" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="0" pageScale="1" pageWidth="${Math.ceil(lay.width)}" pageHeight="${Math.ceil(lay.height)}" math="0" shadow="0"><root>${cells}</root></mxGraphModel></diagram></mxfile>`
  );
}

export function buildJson(zone, scene, state) {
  const removed = new Set(state.rm || []);
  const { nodes } = flatten(zone);
  const rv = review(zone, { removed });
  const cost = estimateCost(zone, { removed, scale: state.scale });
  const visible = Object.keys(scene.lay.nodes).filter((id) => !removed.has(id));
  return JSON.stringify(
    {
      generator: 'AI Landing Zones Explorer',
      disclaimer: DISCLAIMER,
      zone: { id: zone.id, cloud: zone.cloud, name: zone.name, tagline: zone.tagline, summary: zone.summary, tags: zone.tags },
      state: { hide: state.hide, rm: state.rm, scale: state.scale, query: encodeState(state) },
      nodes: visible.map((id) => {
        const n = nodes.get(id);
        const p = scene.lay.nodes[id];
        return { id, label: n.label, layer: n.layer, concept: n.concept || null, controls: n.controls, pillars: n.pillars, iac: n.iac, doc: n.doc, monthlyUsd: n.cost, x: p.x, y: p.y, w: p.w, h: p.h };
      }),
      edges: zone.edges.filter((e) => !removed.has(e.from) && !removed.has(e.to) && scene.routes[e.id]).map((e) => ({ ...e, step: (zone.steps.find((s) => s.edge === e.id) || {}).n || null })),
      steps: zone.steps,
      review: { overall: rv.overall, grade: rv.grade, pillars: Object.fromEntries(Object.entries(rv.pillars).map(([k, p]) => [k, p.score])), failed: rv.failed.map((c) => ({ id: c.id, title: c.title, fix: c.fix })) },
      cost: { scale: cost.scale, monthlyUsd: cost.total, byLayer: cost.byLayer },
    },
    null,
    2,
  );
}

export function buildMarkdown(zone, scene, state, origin = '') {
  const removed = new Set(state.rm || []);
  const { nodes } = flatten(zone);
  const rv = review(zone, { removed });
  const cost = estimateCost(zone, { removed, scale: state.scale });
  const other = zone.cloud === 'azure' ? 'aws' : 'azure';
  const L = [];
  L.push(`# ${zone.name} (${zone.cloud === 'aws' ? 'AWS' : 'Azure'})`, '', `> ${zone.tagline}`, '', zone.summary, '');
  if (origin) L.push(`Interactive view: ${origin}board.html?${encodeState(state)}`, '');
  L.push('## Components by layer', '');
  for (const [lk, layer] of Object.entries(LAYERS)) {
    const items = Object.keys(scene.lay.nodes).map((id) => nodes.get(id)).filter((n) => n.layer === lk && !removed.has(n.id));
    if (!items.length) continue;
    L.push(`### ${layer.label}`, '');
    for (const n of items) {
      const eq = equivalentFor(n, other);
      L.push(`- **${n.label}**: ${n.desc}${eq ? ` (${other === 'aws' ? 'AWS' : 'Azure'} equivalent: ${eq.service})` : ''}`);
    }
    L.push('');
  }
  L.push('## Request flow', '');
  for (const s of zone.steps) L.push(`${s.n}. ${s.text}`);
  L.push('', `## Review score: ${rv.overall}/100 (grade ${rv.grade})`, '', '| Pillar | Score |', '| --- | --- |');
  for (const [k, p] of Object.entries(rv.pillars)) if (p.score !== null) L.push(`| ${PILLARS[k].label} | ${p.score} |`);
  L.push('');
  if (removed.size) L.push(`Removed components: ${[...removed].map((id) => (nodes.get(id) || { label: id }).label).join(', ')}`, '');
  if (rv.failed.length) {
    L.push('### Risks and recommended fixes', '');
    for (const c of rv.failed) L.push(`- **${c.title}** (${PILLARS[c.pillar].label}): ${c.fix}`);
    L.push('');
  }
  L.push(`## Indicative monthly cost: about $${cost.total.toLocaleString('en-US')} (${SCALES[cost.scale].label})`, '');
  for (const it of cost.items.slice(0, 10)) L.push(`- ${it.label}: $${it.monthly.toLocaleString('en-US')}`);
  L.push('', '## References', '');
  for (const d of zone.docs || []) L.push(`- [${d.label}](${d.url})`);
  L.push('', `_${DISCLAIMER}_`, '');
  return L.join('\n');
}

// ---------- browser helpers ----------
export function download(name, data, type) {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function svgToPngBlob(svgText, width, height, scale = 2) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' }));
    img.onload = () => {
      const k = Math.min(scale, 12000 / Math.max(width, height));
      const c = document.createElement('canvas');
      c.width = Math.round(width * k);
      c.height = Math.round(height * k);
      const ctx = c.getContext('2d');
      ctx.scale(k, k);
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG encoding failed'))), 'image/png');
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('SVG could not be rasterized'));
    };
    img.src = url;
  });
}

export function svgSize(svgText) {
  const m = /width="(\d+(?:\.\d+)?)" height="(\d+(?:\.\d+)?)"/.exec(svgText);
  return { width: m ? +m[1] : 1200, height: m ? +m[2] : 800 };
}

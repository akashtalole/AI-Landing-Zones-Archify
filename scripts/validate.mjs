// Validates the shipped zone data. Exit code 1 on any problem.
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { REFERENCE } from '../site/js/data/reference.js';
import { ZONES, COUNTERPARTS } from '../site/js/engine.js';
import { LAYERS, PILLARS, EQUIVALENTS, REVIEW_CHECKS } from '../site/js/data/common.js';

export function validateZones(zones, { counterparts = {}, equivalents = EQUIVALENTS } = {}) {
  const errors = [];
  const err = (m) => errors.push(m);
  const zoneIds = new Set();
  const controlsProvided = new Set();

  for (const [k, e] of Object.entries(equivalents)) {
    if (!e.azure || !e.aws || !e.label) err(`equivalent ${k}: needs label, azure and aws`);
  }

  for (const z of zones) {
    const at = `zone ${z.id}`;
    if (!z.id) err('zone without id');
    if (zoneIds.has(z.id)) err(`${at}: duplicate zone id`);
    zoneIds.add(z.id);
    if (z.cloud !== 'azure' && z.cloud !== 'aws') err(`${at}: bad cloud`);
    for (const f of ['name', 'tagline', 'summary']) if (!z[f]) err(`${at}: missing ${f}`);
    if (!z.root) {
      err(`${at}: missing root`);
      continue;
    }
    const nodeIds = new Set();
    const groupIds = new Set();
    (function walk(g) {
      if (!g.id) err(`${at}: group without id`);
      if (groupIds.has(g.id) || nodeIds.has(g.id)) err(`${at}: duplicate id ${g.id}`);
      groupIds.add(g.id);
      if (!g.label) err(`${at}: group ${g.id} missing label`);
      for (const n of g.nodes || []) {
        const nat = `${at} node ${n.id}`;
        if (!n.id) err(`${at}: node without id`);
        if (nodeIds.has(n.id) || groupIds.has(n.id)) err(`${at}: duplicate id ${n.id}`);
        nodeIds.add(n.id);
        if (!LAYERS[n.layer]) err(`${nat}: unknown layer ${n.layer}`);
        for (const f of ['label', 'desc', 'why', 'iac', 'doc']) if (!n[f]) err(`${nat}: missing ${f}`);
        if (n.doc && !/^https:\/\//.test(n.doc)) err(`${nat}: doc must be https`);
        if (!Array.isArray(n.pillars) || !n.pillars.length) err(`${nat}: needs pillars`);
        for (const p of n.pillars || []) if (!PILLARS[p]) err(`${nat}: unknown pillar ${p}`);
        if (n.concept && !equivalents[n.concept]) err(`${nat}: equivalent concept ${n.concept} not found`);
        if (!Number.isFinite(n.cost) || n.cost < 0) err(`${nat}: cost must be a finite number >= 0`);
        for (const c of n.controls || []) controlsProvided.add(c);
      }
      for (const c of g.groups || []) walk(c);
    })(z.root);

    const edgeIds = new Set();
    for (const e of z.edges || []) {
      if (edgeIds.has(e.id)) err(`${at}: duplicate edge ${e.id}`);
      edgeIds.add(e.id);
      if (!nodeIds.has(e.from)) err(`${at} edge ${e.id}: from ${e.from} not found`);
      if (!nodeIds.has(e.to)) err(`${at} edge ${e.id}: to ${e.to} not found`);
      if (!LAYERS[e.layer]) err(`${at} edge ${e.id}: unknown layer ${e.layer}`);
      if (!e.label) err(`${at} edge ${e.id}: missing label`);
    }
    const seen = new Set();
    (z.steps || []).forEach((s, i) => {
      if (!edgeIds.has(s.edge)) err(`${at} step ${s.n}: edge ${s.edge} not found`);
      if (s.n !== i + 1) err(`${at} step ${s.n}: steps must be numbered 1..n in order`);
      if (seen.has(s.edge)) err(`${at} step ${s.n}: edge ${s.edge} used twice`);
      seen.add(s.edge);
      if (!s.text) err(`${at} step ${s.n}: missing text`);
    });
    if (!(z.steps || []).length) err(`${at}: needs flow steps`);
    for (const d of z.docs || []) if (!/^https:\/\//.test(d.url || '')) err(`${at}: doc link ${d.label} must be https`);
  }

  for (const [a, b] of Object.entries(counterparts)) {
    if (!zoneIds.has(a)) err(`counterpart ${a} not found`);
    if (!zoneIds.has(b)) err(`counterpart target ${b} not found`);
  }
  for (const c of REVIEW_CHECKS) {
    if (!PILLARS[c.pillar]) err(`review check ${c.id}: unknown pillar`);
    if (zones === ZONES && !controlsProvided.has(c.control)) err(`review check ${c.id}: no node provides control ${c.control}`);
  }
  return errors;
}

export function validateReference(ref = REFERENCE, root = fileURLToPath(new URL('../site/reference/', import.meta.url))) {
  const errors = [];
  for (const [cloud, list] of Object.entries(ref)) {
    const seen = new Set();
    for (const e of list) {
      if (!e.title) errors.push(`reference ${cloud}/${e.file}: missing title`);
      if (seen.has(e.file)) errors.push(`reference ${cloud}/${e.file}: duplicate`);
      seen.add(e.file);
      for (const ext of ['html', 'svg']) {
        if (!existsSync(`${root}${cloud}/${e.file}.${ext}`)) errors.push(`reference ${cloud}/${e.file}.${ext}: file missing`);
      }
    }
  }
  return errors;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const errors = [...validateZones(ZONES, { counterparts: COUNTERPARTS }), ...validateReference()];
  if (errors.length) {
    console.error(`Validation failed with ${errors.length} problem(s):`);
    for (const e of errors) console.error(' - ' + e);
    process.exit(1);
  }
  console.log(`OK: ${ZONES.length} zones validated`);
}

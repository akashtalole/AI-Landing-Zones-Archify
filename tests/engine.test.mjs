import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ZONES, COUNTERPARTS, layout, routeEdges, pathCrossesNode, review, estimateCost,
  encodeState, decodeState, equivalentFor, mapZone, getZone, flatten, toggleLayer, layerCounts,
} from '../site/js/engine.js';
import { validateZones } from '../scripts/validate.mjs';

const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const onBorder = (p, r) =>
  (p.x === r.x || p.x === r.x + r.w) && p.y >= r.y && p.y <= r.y + r.h ||
  (p.y === r.y || p.y === r.y + r.h) && p.x >= r.x && p.x <= r.x + r.w;

test('shipped data validates', () => {
  assert.deepEqual(validateZones(ZONES, { counterparts: COUNTERPARTS }), []);
  assert.equal(ZONES.length, 8);
});

test('validator fails on a broken reference', () => {
  const broken = structuredClone(ZONES.slice(0, 1));
  broken[0].edges[0].to = 'does-not-exist';
  const errs = validateZones(broken);
  assert.ok(errs.some((e) => e.includes('does-not-exist')));
  const badStep = structuredClone(ZONES.slice(0, 1));
  badStep[0].steps[0].edge = 'nope';
  assert.ok(validateZones(badStep).some((e) => e.includes('nope')));
  const badConcept = structuredClone(ZONES.slice(0, 1));
  badConcept[0].root.groups[0].nodes[0].concept = 'ghost';
  assert.ok(validateZones(badConcept).some((e) => e.includes('ghost')));
  const badCost = structuredClone(ZONES.slice(0, 1));
  badCost[0].root.groups[0].nodes[0].cost = NaN;
  assert.ok(validateZones(badCost).some((e) => e.includes('cost')));
});

test('layout places every node without overlap, inside its group', () => {
  for (const z of ZONES) {
    const lay = layout(z);
    const { nodes, parent } = flatten(z);
    assert.equal(Object.keys(lay.nodes).length, nodes.size, z.id);
    const rects = Object.values(lay.nodes);
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) assert.ok(!overlap(rects[i], rects[j]), `${z.id}: ${rects[i].id} overlaps ${rects[j].id}`);
    }
    for (const [id, r] of Object.entries(lay.nodes)) {
      const g = lay.groups[parent.get(id)];
      assert.ok(r.x >= g.x && r.y >= g.y && r.x + r.w <= g.x + g.w && r.y + r.h <= g.y + g.h, `${z.id}: ${id} outside group`);
      assert.ok(r.x + r.w <= lay.width && r.y + r.h <= lay.height);
    }
  }
});

test('hiding a layer removes its nodes from the layout', () => {
  const z = getZone('ai-lz-standalone');
  const full = layout(z);
  const hidden = layout(z, { hiddenLayers: ['ai'] });
  assert.ok(Object.keys(hidden.nodes).length < Object.keys(full.nodes).length);
  assert.ok(!hidden.nodes.foundry);
  assert.deepEqual(toggleLayer(['ai'], 'ai'), []);
  assert.ok(layerCounts(z).ai > 0);
});

test('routes are orthogonal, start and end on the endpoint nodes and avoid other nodes', () => {
  for (const z of ZONES) {
    const lay = layout(z);
    const routes = routeEdges(z, lay);
    for (const e of z.edges) {
      const r = routes[e.id];
      assert.ok(r, `${z.id}:${e.id} routed`);
      assert.ok(!r.fallback, `${z.id}:${e.id} used fallback`);
      const pts = r.points;
      assert.ok(onBorder(pts[0], lay.nodes[e.from]), `${z.id}:${e.id} start`);
      assert.ok(onBorder(pts[pts.length - 1], lay.nodes[e.to]), `${z.id}:${e.id} end`);
      for (let k = 0; k < pts.length - 1; k++) assert.ok(pts[k].x === pts[k + 1].x || pts[k].y === pts[k + 1].y, `${z.id}:${e.id} orthogonal`);
      assert.equal(pathCrossesNode(pts, lay, [e.from, e.to]), null, `${z.id}:${e.id} crosses a node`);
    }
  }
});

test('routes skip edges whose endpoint is hidden', () => {
  const z = getZone('ai-lz-standalone');
  const lay = layout(z, { hiddenLayers: ['ai'] });
  const routes = routeEdges(z, lay);
  assert.equal(routes['e-apim-foundry'], undefined);
  assert.ok(routes['e-users-appgw']);
});

test('review score drops when a control node is removed', () => {
  const z = getZone('ai-lz-standalone');
  const base = review(z);
  assert.ok(base.overall >= 80, `baseline ${base.overall}`);
  const noWaf = review(z, { removed: ['appgw'] });
  assert.ok(noWaf.overall < base.overall);
  assert.ok(noWaf.failed.some((c) => c.id === 'sec-edge'));
  const noKv = review(z, { removed: ['keyvault'] });
  assert.ok(noKv.pillars.security.score < base.pillars.security.score);
  const aws = getZone('aws-genai-workload');
  assert.ok(review(aws, { removed: ['guardrails'] }).failed.some((c) => c.id === 'rai-safety'));
});

test('gateway-only checks apply only to gateway zones', () => {
  const ids = (z) => review(z).checks.map((c) => c.id);
  assert.ok(ids(getZone('ai-gateway-lz')).includes('cost-quota'));
  assert.ok(!ids(getZone('ai-lz-hub')).includes('cost-quota'));
  assert.ok(ids(getZone('agent-lz')).includes('sec-agentid'));
});

test('cost heuristic scales and drops removed nodes', () => {
  const z = getZone('ai-gateway-lz');
  const prod = estimateCost(z);
  const dev = estimateCost(z, { scale: 'dev' });
  const ent = estimateCost(z, { scale: 'enterprise' });
  assert.ok(Number.isFinite(prod.total) && prod.total > 0);
  assert.ok(dev.total < prod.total && prod.total < ent.total);
  assert.ok(estimateCost(z, { removed: ['apim'] }).total < prod.total);
  assert.equal(Object.values(prod.byLayer).reduce((a, b) => a + b, 0), prod.total);
});

test('equivalents lookup across clouds', () => {
  const eq = equivalentFor('model-platform', 'aws');
  assert.match(eq.service, /Bedrock/);
  assert.match(equivalentFor('agent-service', 'azure').service, /Foundry/);
  assert.equal(equivalentFor('nope', 'aws'), null);
  const rows = mapZone(getZone('agent-lz'), 'aws');
  const agent = rows.find((r) => r.node === 'agentsvc');
  assert.match(agent.service, /AgentCore/);
  assert.ok(agent.matches.includes('acruntime'));
  for (const [a, b] of Object.entries(COUNTERPARTS)) assert.notEqual(getZone(a).cloud, getZone(b).cloud);
});

test('state encode and decode round trip', () => {
  const st = { cloud: 'aws', zone: 'aws-agentic-lz', hide: ['data', 'governance'], rm: ['guardrails'], sel: 'acruntime', scale: 'enterprise', theme: 'dark', step: 3, review: true };
  const q = encodeState(st);
  assert.deepEqual(decodeState(q), st);
  assert.deepEqual(decodeState(new URLSearchParams(q)), st);
  assert.deepEqual(decodeState(encodeState(decodeState(''))), decodeState(''));
});

test('decode ignores invalid values', () => {
  const st = decodeState('zone=bogus&hide=zzz,ai&rm=nothing&sel=nothing&scale=huge&theme=x&step=99');
  assert.equal(st.zone, 'ai-lz-standalone');
  assert.deepEqual(st.hide, ['ai']);
  assert.deepEqual(st.rm, []);
  assert.equal(st.sel, '');
  assert.equal(st.scale, 'prod');
  assert.equal(st.step, 0);
  assert.equal(decodeState('cloud=aws').zone, 'aws-control-tower-lz');
});

test('decodeState accepts short zone aliases', () => {
  assert.equal(decodeState('zone=agentcore').zone, 'aws-agentic-lz');
  assert.equal(decodeState('zone=agentcore').cloud, 'aws');
  assert.equal(decodeState('zone=hub').zone, 'ai-lz-hub');
  assert.equal(decodeState('zone=nope').zone, 'ai-lz-standalone');
});

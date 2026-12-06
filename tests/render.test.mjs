import test from 'node:test';
import assert from 'node:assert/strict';
import { ZONES, flatten } from '../site/js/engine.js';
import { buildScene, drawScene, svgDocument, PALETTES } from '../site/js/render.js';
import { buildSvg, buildDrawio, buildJson, buildMarkdown } from '../site/js/export.js';

const state = (z, over = {}) => ({ zone: z.id, cloud: z.cloud, hide: [], rm: [], scale: 'prod', theme: 'light', sel: '', step: 0, review: false, ...over });

for (const zone of ZONES) {
  test(`render and export ${zone.id}`, () => {
    const scene = buildScene(zone, []);
    const inner = drawScene(zone, scene, { pal: PALETTES.css });
    const { nodes } = flatten(zone);
    assert.equal((inner.match(/class="node/g) || []).length, nodes.size);
    assert.equal((inner.match(/class="callout"/g) || []).length, zone.steps.length);
    const svg = buildSvg(zone, scene, state(zone));
    assert.match(svg, /^<\?xml/);
    assert.ok(svg.includes('</svg>'));
    assert.doesNotMatch(svg, /var\(--/);
    const dio = buildDrawio(zone, scene, state(zone));
    assert.ok(dio.includes('<mxfile') && dio.includes('</mxfile>'));
    assert.equal((dio.match(/vertex="1"/g) || []).length, Object.keys(scene.lay.groups).length + nodes.size);
    const js = JSON.parse(buildJson(zone, scene, state(zone)));
    assert.equal(js.nodes.length, nodes.size);
    const md = buildMarkdown(zone, scene, state(zone));
    assert.match(md, /Review score/);
    assert.ok(!md.includes('\u2014'));
  });
}

test('removed nodes drop edges and are ghosted', () => {
  const zone = ZONES.find((z) => z.id === 'ai-lz-standalone');
  const scene = buildScene(zone, []);
  const a = drawScene(zone, scene, { pal: PALETTES.css });
  const b = drawScene(zone, scene, { pal: PALETTES.css, removed: ['firewall'] });
  assert.ok((b.match(/class="edge"/g) || []).length < (a.match(/class="edge"/g) || []).length);
  assert.ok(b.includes('class="node removed"'));
});

test('hiding a layer reflows the scene', () => {
  const zone = ZONES[0];
  const full = buildScene(zone, []);
  const less = buildScene(zone, ['observability']);
  assert.ok(Object.keys(less.lay.nodes).length < Object.keys(full.lay.nodes).length);
  assert.ok(svgDocument(zone, less, { theme: 'dark' }).includes('#0e131c'));
});

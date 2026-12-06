import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { REFERENCE, referenceKind } from '../site/js/data/reference.js';
import { validateReference } from '../scripts/validate.mjs';

test('reference catalog files all exist', () => {
  assert.deepEqual(validateReference(), []);
  assert.ok(REFERENCE.azure.length > 0 && REFERENCE.aws.length > 0);
});

test('every shipped viewer is in the catalog', () => {
  for (const cloud of ['azure', 'aws']) {
    const files = readdirSync(new URL(`../site/reference/${cloud}/`, import.meta.url)).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5)).sort();
    assert.deepEqual(REFERENCE[cloud].map((e) => e.file).sort(), files);
  }
});

test('validateReference reports a missing file', () => {
  const errs = validateReference({ azure: [{ file: 'nope', title: 'x' }] });
  assert.equal(errs.length, 2);
});

test('referenceKind classifies diagrams', () => {
  assert.equal(referenceKind('x.sequence'), 'Sequence');
  assert.equal(referenceKind('x.dataflow'), 'Data flow');
  assert.equal(referenceKind('three-tier'), 'Architecture');
});

test('reference page opens viewers in a new tab', () => {
  const src = readFileSync(new URL('../site/js/reference.js', import.meta.url), 'utf8');
  assert.match(src, /target="_blank" rel="noopener"/);
});

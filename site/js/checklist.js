import { ZONES, getZone, zonesFor, review } from './engine.js';
import { PILLARS, CLOUDS } from './data/common.js';
import { esc } from './render.js';
import { buildMarkdown } from './export.js';
import { buildScene } from './render.js';
import { $, mountChrome } from './ui.js';
import { download } from './export.js';

mountChrome('checklist.html');
const KEY = 'ailz-checklist';
const p = new URLSearchParams(location.search);
let zone = getZone(p.get('zone')) || ZONES[0];
let ticks = {};
try { ticks = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { ticks = {}; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ticks)); } catch (e) { /* ignore */ } };
const mine = () => (ticks[zone.id] = ticks[zone.id] || []);

function fill() {
  $('#cloud-sel').innerHTML = Object.keys(CLOUDS).map((c) => `<option value="${c}"${c === zone.cloud ? ' selected' : ''}>${esc(CLOUDS[c].label)}</option>`).join('');
  $('#zone-sel').innerHTML = zonesFor(zone.cloud).map((z) => `<option value="${esc(z.id)}"${z.id === zone.id ? ' selected' : ''}>${esc(z.name)}</option>`).join('');
  $('#open-board').href = `board.html?zone=${encodeURIComponent(zone.id)}&review=1`;
}

function render() {
  const rv = review(zone, {});
  const manual = new Set(mine());
  const pass = (c) => c.pass || manual.has(c.id);
  let got = 0, max = 0;
  const per = {};
  for (const c of rv.checks) {
    const o = (per[c.pillar] = per[c.pillar] || { got: 0, max: 0 });
    o.max += c.weight;
    max += c.weight;
    if (pass(c)) { o.got += c.weight; got += c.weight; }
  }
  const score = max ? Math.round((got / max) * 100) : 100;
  const rc = score >= 80 ? 'var(--good)' : score >= 60 ? 'var(--warn)' : 'var(--bad)';
  $('#summary').innerHTML = `<h2 style="margin:0 0 4px;font-size:18px">${esc(zone.name)}</h2><p class="sub" style="font-size:13px">${esc(zone.tagline)}</p><div class="score"><div class="ring" style="--p:${score};--rc:${rc}" role="img" aria-label="Score ${score} of 100"><i>${score}</i></div><div><b>${rv.checks.filter(pass).length} of ${rv.checks.length}</b> checks pass<br><span style="color:var(--muted);font-size:12.5px">${rv.checks.filter((c) => c.pass).length} from the design, ${manual.size} ticked manually</span></div></div><h4 style="margin:16px 0 6px;font-size:11.5px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted)">By pillar</h4>` +
    Object.entries(per).map(([k, o]) => { const v = Math.round((o.got / o.max) * 100); return `<div class="pbar"><span>${esc(PILLARS[k].label)}</span><span class="track"><i style="width:${v}%;background:${PILLARS[k].color}"></i></span><b>${v}</b></div>`; }).join('');
  const groups = {};
  for (const c of rv.checks) (groups[c.pillar] = groups[c.pillar] || []).push(c);
  $('#list').innerHTML = Object.entries(groups).map(([k, cs]) => `<h2 class="section" style="margin-top:0;font-size:17px"><span class="dot" style="background:${PILLARS[k].color}"></span> ${esc(PILLARS[k].label)}</h2>` + cs.map((c) => `<label class="check ${pass(c) ? 'pass' : 'fail'}"><input type="checkbox" data-id="${esc(c.id)}"${pass(c) ? ' checked' : ''}${c.pass ? ' disabled' : ''}><span><b>${esc(c.title)}</b><small>${c.pass ? 'Provided by: ' + esc(c.providers.join(', ')) : esc('Fix: ' + c.fix)}</small></span><span class="chip">weight ${c.weight}</span></label>`).join('')).join('');
}

function setZone(id) {
  zone = getZone(id);
  history.replaceState(null, '', '?zone=' + encodeURIComponent(zone.id));
  fill();
  render();
}
$('#cloud-sel').addEventListener('change', (e) => setZone(zonesFor(e.target.value)[0].id));
$('#zone-sel').addEventListener('change', (e) => setZone(e.target.value));
$('#list').addEventListener('change', (e) => {
  const id = e.target.dataset.id;
  if (!id) return;
  const a = mine();
  const i = a.indexOf(id);
  if (e.target.checked && i < 0) a.push(id);
  if (!e.target.checked && i >= 0) a.splice(i, 1);
  save();
  render();
});
$('#reset').addEventListener('click', () => { ticks[zone.id] = []; save(); render(); });
$('#export-md').addEventListener('click', () => {
  const st = { zone: zone.id, cloud: zone.cloud, hide: [], rm: [], scale: 'prod', theme: 'light', sel: '', step: 0, review: true };
  download(`${zone.id}-review.md`, buildMarkdown(zone, buildScene(zone, []), st), 'text/markdown');
});
fill();
render();

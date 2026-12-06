import { ZONES, COUNTERPARTS, getZone, flatten, equivalentFor, nodesForConcept } from './engine.js';
import { EQUIVALENTS, LAYERS } from './data/common.js';
import { esc } from './render.js';
import { $, mountChrome, cloudName } from './ui.js';

mountChrome('compare.html');
const p = new URLSearchParams(location.search);
let zone = getZone(p.get('zone')) || ZONES[0];
let filter = '';

$('#zone-sel').innerHTML = ['azure', 'aws'].map((c) => `<optgroup label="${cloudName(c)}">${ZONES.filter((z) => z.cloud === c).map((z) => `<option value="${esc(z.id)}">${esc(z.name)}</option>`).join('')}</optgroup>`).join('');

function render() {
  $('#zone-sel').value = zone.id;
  const other = zone.cloud === 'azure' ? 'aws' : 'azure';
  const cz = getZone(COUNTERPARTS[zone.id]);
  $('#open-board').href = `board.html?zone=${encodeURIComponent(zone.id)}`;
  $('#open-counter').href = cz ? `board.html?zone=${encodeURIComponent(cz.id)}` : 'board.html';
  $('#open-counter').textContent = cz ? `Open ${cz.name}` : 'Open counterpart';
  const f = filter.trim().toLowerCase();
  const nodes = [...flatten(zone).nodes.values()];
  let rows = '';
  for (const [lk, layer] of Object.entries(LAYERS)) {
    const items = nodes.filter((n) => n.layer === lk).filter((n) => {
      if (!f) return true;
      const eq = equivalentFor(n, other);
      return `${n.label} ${eq ? eq.service : ''}`.toLowerCase().includes(f);
    });
    if (!items.length) continue;
    rows += `<tr class="sect"><td colspan="4"><span class="dot" style="background:${layer.color}"></span> ${esc(layer.label)}</td></tr>`;
    for (const n of items) {
      const eq = equivalentFor(n, other);
      const hit = eq && cz && cz.cloud === other ? nodesForConcept(cz, n.concept)[0] : null;
      rows += `<tr><td><b>${esc(n.label)}</b></td><td>${eq ? esc(eq.service) : '<span style="color:var(--muted)">No direct equivalent</span>'}</td><td>${hit ? `<a href="board.html?zone=${esc(cz.id)}&amp;sel=${esc(hit.id)}">${esc(hit.label)}</a>` : '<span style="color:var(--muted)">-</span>'}</td><td style="color:var(--muted)">${eq ? esc(eq.note) : ''}</td></tr>`;
    }
  }
  $('#table').innerHTML = `<table class="t"><thead><tr><th scope="col">${cloudName(zone.cloud)} component</th><th scope="col">${cloudName(other)} equivalent</th><th scope="col">In ${esc(cz ? cz.name : 'counterpart')}</th><th scope="col">Notes</th></tr></thead><tbody>${rows || '<tr><td colspan="4">No matches.</td></tr>'}</tbody></table>`;
  const ce = Object.values(EQUIVALENTS).filter((e) => !f || `${e.label} ${e.azure} ${e.aws}`.toLowerCase().includes(f));
  $('#concepts').innerHTML = `<table class="t"><thead><tr><th scope="col">Concept</th><th scope="col">Azure</th><th scope="col">AWS</th><th scope="col">Notes</th></tr></thead><tbody>${ce.map((e) => `<tr><td><b>${esc(e.label)}</b></td><td>${esc(e.azure)}</td><td>${esc(e.aws)}</td><td style="color:var(--muted)">${esc(e.note)}</td></tr>`).join('')}</tbody></table>`;
}
$('#zone-sel').addEventListener('change', (e) => { zone = getZone(e.target.value); history.replaceState(null, '', '?zone=' + encodeURIComponent(zone.id)); render(); });
$('#filter').addEventListener('input', (e) => { filter = e.target.value; render(); });
render();

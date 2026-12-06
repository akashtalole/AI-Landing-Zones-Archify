import { ZONES, zonesFor, flatten } from './engine.js';
import { CLOUDS, LAYERS } from './data/common.js';
import { buildScene, esc, KIND } from './render.js';
import { $, $$, mountChrome, cloudName } from './ui.js';

mountChrome('index.html');

const SCENARIOS = [
  { t: 'Private RAG chat', d: 'Grounded Q&A over enterprise documents with private endpoints and content safety.', az: 'ai-lz-standalone', aws: 'aws-genai-workload' },
  { t: 'Enterprise platform with a hub', d: 'AI workloads as spokes of a governed platform with shared firewall, DNS and policy.', az: 'ai-lz-hub', aws: 'aws-control-tower-lz' },
  { t: 'Autonomous agents with tools', d: 'Managed agent runtime, tool and MCP gateway, agent identity and memory.', az: 'agent-lz', aws: 'aws-agentic-lz' },
  { t: 'Central AI gateway', d: 'Token quotas, chargeback, failover and semantic caching in front of many models.', az: 'ai-gateway-lz', aws: 'aws-ai-gateway' },
  { t: 'Document generation and content processing', d: 'Extract, classify and draft from documents using Document Intelligence or Textract.', az: 'ai-lz-standalone', aws: 'aws-genai-workload' },
  { t: 'Copilot inside a business app', d: 'Embed an assistant with conversation memory and governed access to internal APIs.', az: 'agent-lz', aws: 'aws-agentic-lz' },
];

const thumb = (zone) => {
  const { lay } = buildScene(zone, []);
  const g = Object.values(lay.groups).map((x) => `<rect x="${x.x}" y="${x.y}" width="${x.w}" height="${x.h}" rx="16" style="fill:${(KIND[x.kind] || KIND.group).color};fill-opacity:.08;stroke:${(KIND[x.kind] || KIND.group).color};stroke-width:5"/>`).join('');
  const flat = flatten(zone);
  const n = Object.entries(lay.nodes).map(([id, r]) => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="10" style="fill:${LAYERS[flat.nodes.get(id).layer].color};fill-opacity:.75"/>`).join('');
  return `<svg viewBox="0 0 ${lay.width} ${lay.height}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Preview of ${esc(zone.name)}">${g}${n}</svg>`;
};

const nodeTotal = ZONES.reduce((a, z) => a + flatten(z).nodes.size, 0);
$('#facts').innerHTML = [
  [ZONES.length, 'architectures'],
  [2, 'clouds'],
  [nodeTotal, 'components with rationale'],
  [ZONES.reduce((a, z) => a + z.steps.length, 0), 'numbered flow steps'],
].map(([n, l]) => `<div class="fact"><b>${n}</b>${esc(l)}</div>`).join('');

let cloud = new URLSearchParams(location.search).get('cloud') === 'aws' ? 'aws' : 'azure';
function render() {
  $('#cloud-tabs').innerHTML = Object.keys(CLOUDS).map((c) => `<button role="tab" data-c="${c}" aria-selected="${c === cloud}">${esc(CLOUDS[c].label)}</button>`).join('');
  $('#zone-cards').innerHTML = zonesFor(cloud).map((z) => `<a class="card" href="board.html?zone=${esc(z.id)}"><span class="thumb">${thumb(z)}</span><span class="body"><h3>${esc(z.name)}</h3><p>${esc(z.tagline)}</p><span class="meta"><span class="chip">${flatten(z).nodes.size} components</span><span class="chip">${z.steps.length} steps</span></span></span></a>`).join('');
}
$('#cloud-tabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-c]');
  if (b) { cloud = b.dataset.c; render(); }
});
$('#scenarios').innerHTML = SCENARIOS.map((s) => `<div class="card"><div class="body"><h3>${esc(s.t)}</h3><p>${esc(s.d)}</p><div class="links"><a class="btn sm" href="board.html?zone=${esc(s.az)}">${esc(cloudName('azure'))}</a><a class="btn sm" href="board.html?zone=${esc(s.aws)}">${esc(cloudName('aws'))}</a></div></div></div>`).join('');
render();

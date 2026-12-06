import { esc } from './render.js';
import { mountChrome } from './ui.js';
import { REFERENCE, referenceKind } from './data/reference.js';

mountChrome('reference.html');

const NAMES = { azure: 'Azure (from archify-azure)', aws: 'AWS (from archify-aws)' };

function card(cloud, e) {
  const base = `reference/${cloud}/${e.file}`;
  return `<article class="card ref-card">
    <a class="ref-thumb" href="${base}.html" target="_blank" rel="noopener" aria-label="Open ${esc(e.title)} full screen in a new tab"><img src="${base}.svg" alt="" loading="lazy"></a>
    <div class="card-body"><span class="chip">${esc(referenceKind(e.file))}</span><h3>${esc(e.title)}</h3>
    <p><a class="btn primary sm" href="${base}.html" target="_blank" rel="noopener">Open full screen in new tab</a>
    <a class="btn sm" href="${base}.svg" target="_blank" rel="noopener">SVG</a></p></div></article>`;
}

const root = document.getElementById('ref-root');
if (root) {
  root.innerHTML = Object.keys(REFERENCE)
    .map((c) => `<section id="${c}"><h2>${esc(NAMES[c])}</h2><div class="cards">${REFERENCE[c].map((e) => card(c, e)).join('')}</div></section>`)
    .join('');
}

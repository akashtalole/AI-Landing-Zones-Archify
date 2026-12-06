// Shared page chrome: header, footer, theme.
import { DISCLAIMER } from './data/common.js';
import { esc } from './render.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const KEY = 'ailz-theme';
export function storedTheme() {
  try {
    const t = localStorage.getItem(KEY);
    if (t === 'dark' || t === 'light') return t;
  } catch (e) {
    /* storage unavailable */
  }
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
export function applyTheme(t, persist = true) {
  document.documentElement.dataset.theme = t;
  if (persist) {
    try {
      localStorage.setItem(KEY, t);
    } catch (e) {
      /* ignore */
    }
  }
  const b = $('#theme-btn');
  if (b) {
    b.setAttribute('aria-pressed', String(t === 'dark'));
    b.textContent = t === 'dark' ? 'Light mode' : 'Dark mode';
  }
}

const NAV = [
  ['index.html', 'Home'],
  ['board.html', 'Board'],
  ['checklist.html', 'Checklist'],
  ['compare.html', 'Azure vs AWS'],
  ['reference.html', 'Reference'],
  ['about.html', 'About'],
];

export function mountChrome(active, { onTheme } = {}) {
  const logo = `<svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f7fd8"/><stop offset="1" stop-color="#8a5cd6"/></linearGradient></defs><rect width="32" height="32" rx="8" fill="url(#lg)"/><rect x="6" y="7" width="20" height="18" rx="3" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="3 2"/><rect x="10" y="11" width="5" height="4" rx="1" fill="#fff"/><rect x="17" y="17" width="5" height="4" rx="1" fill="#fff"/><path d="M15 13h3v4" fill="none" stroke="#fff" stroke-width="1.4"/></svg>`;
  const h = $('#app-header');
  if (h)
    h.innerHTML =
      `<a class="skip" href="#main">Skip to content</a><header class="topbar"><a class="brand" href="index.html">${logo}<span>AI Landing Zones Explorer</span></a>` +
      `<nav class="nav" aria-label="Primary">${NAV.map(([href, label]) => `<a href="${href}"${href === active ? ' aria-current="page"' : ''}>${esc(label)}</a>`).join('')}</nav><span class="spacer"></span>` +
      `<button class="btn sm" id="theme-btn" aria-pressed="false"></button></header>`;
  const f = $('#app-footer');
  if (f)
    f.innerHTML = `<footer class="footer"><p><a href="about.html">About and references</a></p><p>${esc(DISCLAIMER)}</p><p>No vendor icon packs are bundled. All icons are drawn by this app. Based on public guidance from the <a href="https://azure.github.io/AI-Landing-Zones/">Azure AI Landing Zones</a> project and <a href="https://docs.aws.amazon.com/prescriptive-guidance/latest/strategy-migration/aws-landing-zone.html">AWS Prescriptive Guidance</a>.</p></footer>`;
  const t = $('#theme-btn');
  applyTheme(document.documentElement.dataset.theme || storedTheme(), false);
  if (t)
    t.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      if (onTheme) onTheme(next);
    });
}

export function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2200);
}

export const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
export const cloudName = (c) => (c === 'aws' ? 'AWS' : 'Azure');

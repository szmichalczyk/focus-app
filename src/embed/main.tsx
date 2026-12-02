import './clock'; // first: every later module must see the demo clock and the in-memory storage
import { createRoot } from 'react-dom/client';
import 'reshaped/themes/slate/theme.css';
import 'reshaped/bundle.css';
import '@fontsource-variable/newsreader/opsz.css';
import '@/renderer/styles/index.css';
import './embed.css';
import App, { type InitialView } from '@/renderer/App';
import { api } from '@/renderer/lib/api';
import icons from './icons.json';
import lights from './traffic-lights.png';

/**
 * One screen of the demo app, the whole window, for the landing page. scripts/render-landing.mjs films it into the
 * videos on focusformac.app; it also runs in an iframe or on its own. The data waits,
 * hidden, until the page says the window has scrolled into view ('focus:play'), then comes in piece by piece.
 */

const q = new URLSearchParams(location.search);
const initial: InitialView = { section: (q.get('screen') as InitialView['section']) ?? 'calendar', projectId: q.get('project') ?? undefined };

// Real app icons instead of letter badges (64px PNGs taken from the apps).
const ICONS = icons as Record<string, string>;
api.apps.icons = async (names: string[]) => Object.fromEntries(names.map((n) => [n, ICONS[n] ?? null]));

createRoot(document.getElementById('root')!).render(<App initial={initial} />);
document.body.insertAdjacentHTML('beforeend', `<img class="embed-lights" src="${lights}" alt="" />`);

let started = false;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function until<T>(get: () => T | null | undefined, ms = 4000): Promise<T | null> {
  for (let t = 0; t < ms; t += 50) {
    const v = get();
    if (v) return v;
    await wait(50);
  }
  return null;
}

/** Delays for the reveal, by where each piece sits: left to right, top to bottom. */
function stagger() {
  const set = (el: Element, ms: number) => (el as HTMLElement).style.setProperty('--rd', `${Math.round(ms)}ms`);
  const each = (sel: string, f: (el: HTMLElement, i: number, all: HTMLElement[]) => number) => {
    const all = [...document.querySelectorAll<HTMLElement>(sel)];
    all.forEach((el, i) => set(el, f(el, i, all)));
  };
  const dayOf = (el: HTMLElement) => {
    const day = el.closest('.fo-day');
    return day ? [...day.parentElement!.children].indexOf(day) : 0;
  };
  // Height in the day, counted from the earliest piece on screen, so the first one starts at once.
  const tops = [...document.querySelectorAll<HTMLElement>('.fo-entry, .fo-sess')].map((el) => el.offsetTop);
  const top0 = tops.length ? Math.min(...tops) : 0;
  const yOf = (el: HTMLElement) => (el.offsetTop - top0) / 1500;
  const indexIn = (el: Element) => [...el.parentElement!.children].indexOf(el);

  // Calendar: day by day, each day from the morning down.
  each('.fo-entry', (el) => 30 + dayOf(el) * 100 + yOf(el) * 340);
  each('.fo-sess', (el) => dayOf(el) * 100 + yOf(el) * 340);
  // Activity: the heatmap fills hour by hour, the day bars rise, the lists come in row by row.
  each('.fo-heat-row', (el) => 20 + indexIn(el) * 60);
  each('.fo-bars-bar', (_el, i, all) => 60 + (i / Math.max(all.length - 1, 1)) * 600);
  each('.fo-share', (el) => 100 + indexIn(el) * 50);
  each('.fo-share-list', () => 0);
  each('.lo-stat', (_el, i) => i * 80);
  each('.fo-card', (_el, i) => i * 80);
  each('.fo-tree-list > li', (_el, i) => 300 + Math.min(i, 10) * 45);
}

async function play() {
  if (started) return;
  started = true;
  await isReady;
  stagger();
  document.documentElement.dataset.play = '';
}

async function ready() {
  // Reports and project pages open on the last full month while this one is still young (as in the screenshots).
  if ((initial.section === 'reports' || initial.section === 'project') && new Date().getDate() < 15) {
    const prev = await until(() => document.querySelector<HTMLButtonElement>('.fo-period-arrow'));
    prev?.click();
  }
  await until(() => document.querySelector('.fo-entry, .fo-sess, .fo-heat-cell, .fo-bars-bar'));
  await wait(80);
  document.documentElement.dataset.ready = '';
  if (window.parent !== window) window.parent.postMessage({ focus: 'ready', id: q.get('id') }, '*');
}

const isReady = ready();
window.addEventListener('message', (e) => {
  if (e.data === 'focus:play') void play();
});
// Opened on its own: just play. The render script (?render) starts the reveal itself, frame by frame.
if (window.parent === window && !q.has('render')) void play();

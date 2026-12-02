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

/**
 * One screen of the demo app for the landing page (docs/index.html), drawn over a screenshot of the same window:
 * the screenshot gives the wallpaper and the translucent sidebar, this page the content card. The content waits,
 * hidden, until the page says the window has scrolled into view ('focus:play'), then comes in piece by piece.
 */

const q = new URLSearchParams(location.search);
const initial: InitialView = { section: (q.get('screen') as InitialView['section']) ?? 'calendar', projectId: q.get('project') ?? undefined };

// Real app icons instead of letter badges (64px PNGs taken from the apps).
const ICONS = icons as Record<string, string>;
api.apps.icons = async (names: string[]) => Object.fromEntries(names.map((n) => [n, ICONS[n] ?? null]));

createRoot(document.getElementById('root')!).render(<App initial={initial} />);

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
  const yOf = (el: HTMLElement) => el.offsetTop / 1500;
  const indexIn = (el: Element) => [...el.parentElement!.children].indexOf(el);

  // Calendar: day by day, each day from the morning down.
  each('.fo-entry', (el) => 150 + dayOf(el) * 110 + yOf(el) * 380);
  each('.fo-sess', (el) => 100 + dayOf(el) * 110 + yOf(el) * 380);
  // Activity: the heatmap fills hour by hour, the day bars rise, the lists come in row by row.
  each('.fo-heat-cell', (el) => 120 + indexIn(el) * 16 + indexIn(el.parentElement!) * 45);
  each('.fo-bars-bar', (_el, i, all) => 200 + (i / Math.max(all.length - 1, 1)) * 650);
  each('.fo-share', (el) => 250 + indexIn(el) * 55);
  each('.fo-share-list', () => 0);
  each('.lo-stat', (_el, i) => 60 + i * 90);
  each('.fo-card', (_el, i) => 80 + i * 90);
  each('.fo-tree-list > li', (_el, i) => 500 + Math.min(i, 10) * 50);
}

let started = false;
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
  await wait(250);
  document.documentElement.dataset.ready = '';
  if (window.parent !== window) window.parent.postMessage({ focus: 'ready', id: q.get('id') }, '*');
}

const isReady = ready();
window.addEventListener('message', (e) => {
  if (e.data === 'focus:play') void play();
});
if (window.parent === window) void play(); // opened on its own: just play

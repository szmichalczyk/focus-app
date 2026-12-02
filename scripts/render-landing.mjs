#!/usr/bin/env node
/**
 * Films the five app windows on focusformac.app (docs/index.html): `npm run render:landing`.
 *
 * Opens the demo build (out/embed, from `npm run build:embed`) in headless Chrome at the window's real size (1440×1100,
 * retina), starts each screen's reveal and steps its CSS animations 1/60 s at a time, one screenshot per frame. The
 * frames become one MP4 (H.264, 1.5×, level 5.1: plays in every browser); the page leaves it on its last frame.
 * Needs Google Chrome and ffmpeg. `npm run render:landing -- calendar` renders one.
 */
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const BUILD = path.join(ROOT, 'out/embed');
const OUT = path.join(ROOT, 'docs/screenshots/live');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FPS = 60;
const W = 1440;
const H = 1100;

const SCREENS = {
  calendar: 'screen=calendar&mode=mix',
  'activity-calendar': 'screen=calendar&mode=activity',
  activity: 'screen=activity',
  reports: 'screen=reports',
  project: 'screen=project&project=p1',
};
const only = process.argv.slice(2);

if (!existsSync(path.join(BUILD, 'embed.html'))) throw new Error('No out/embed build. Run `npm run build:embed` first.');
mkdirSync(OUT, { recursive: true });

// ── A static server for the build ──────────────────────────────────────────────────────────────────────────────────
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const file = path.join(BUILD, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(BUILD) || !existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

// ── Headless Chrome over the DevTools protocol ─────────────────────────────────────────────────────────────────────
const profile = mkdtempSync(path.join(tmpdir(), 'focus-render-'));
const chrome = spawn(CHROME, ['--headless=new', '--hide-scrollbars', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], {
  stdio: 'ignore',
});
const portFile = path.join(profile, 'DevToolsActivePort');
for (let i = 0; i < 100 && !existsSync(portFile); i++) await sleep(100);
const port = readFileSync(portFile, 'utf8').split('\n')[0];
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let seq = 0;
const waiting = new Map();
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && waiting.has(m.id)) {
    const { resolve, reject } = waiting.get(m.id);
    waiting.delete(m.id);
    m.error ? reject(new Error(m.error.message)) : resolve(m.result);
  }
});
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++seq;
    waiting.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
};
const shot = async (file) => {
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(file, Buffer.from(data, 'base64'));
};
const frames2 = 'new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))';

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: false });
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });

try {
  for (const [name, query] of Object.entries(SCREENS)) {
    if (only.length && !only.includes(name)) continue;
    const dir = mkdtempSync(path.join(tmpdir(), `focus-${name}-`));
    await send('Page.navigate', { url: `${base}/embed.html?${query}&frozen&render` });
    // Ready: data drawn, data hidden, nothing playing yet.
    await evaluate(`new Promise((r) => { const t = setInterval(() => { if (document.documentElement.dataset.ready !== undefined) { clearInterval(t); r(); } }, 50); })`);
    await evaluate(`document.fonts.ready.then(() => ${frames2})`);
    // Start the reveal, hold every animation, and find when the last one ends.
    const end = await evaluate(`(async () => {
      postMessage('focus:play', '*');
      await new Promise((r) => { const t = setInterval(() => { if (document.documentElement.dataset.play !== undefined) { clearInterval(t); r(); } }, 10); });
      const anims = document.getAnimations();
      anims.forEach((a) => { a.pause(); a.currentTime = 0; });
      await ${frames2};
      return Math.max(0, ...anims.map((a) => a.effect.getComputedTiming().endTime));
    })()`);
    const count = Math.ceil((end / 1000) * FPS) + 1;
    process.stdout.write(`${name}: ${count} frames (${Math.round(end)} ms) `);
    for (let i = 0; i < count; i++) {
      const t = Math.min((i * 1000) / FPS, end);
      await evaluate(`(async () => { document.getAnimations().forEach((a) => { a.currentTime = ${t}; }); await ${frames2}; })()`);
      await shot(path.join(dir, `f${String(i).padStart(4, '0')}.png`));
      if (i % 20 === 0) process.stdout.write('.');
    }
    console.log();

    const ff = (...args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
    const input = ['-framerate', String(FPS), '-i', path.join(dir, 'f%04d.png'), '-vf', 'scale=2160:1650:flags=lanczos'];
    ff(...input, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-preset', 'slow', '-profile:v', 'high', '-level', '5.1', '-movflags', '+faststart', '-an', path.join(OUT, `${name}.mp4`));
    rmSync(dir, { recursive: true, force: true });
  }
} finally {
  ws.close();
  const exited = new Promise((r) => chrome.once('exit', r));
  chrome.kill();
  await exited;
  server.close();
  rmSync(profile, { recursive: true, force: true });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

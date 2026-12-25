/**
 * Full-page screenshots (a judging aid) and a layout check: sideways overflow, visible text
 * under 14 px and tap targets under 44 px are listed per page and width.
 *
 *   node tools/shoot.mjs [baseUrl] [page.html ...] [--vp=review|WxH,WxH] [--out=dir] [--query=?review=1] [--check]
 *
 * --check skips the pictures. Tall pages are cut into parts, so every picture stays readable.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { APP_PAGES, PAGES, VIEWPORTS_REVIEW, evaluate, launchChrome, navigate, parseArgs, parseViewports, setMedia, setViewport, sleep, stayOn, waitReadyExpr } from './lib/cdp.mjs';

const READY_TIMEOUT_MS = 8000;
const PART_SCREENS = 3;
const PHONE_MAX_W = 820;

const cli = parseArgs();
const opts = {
  base: cli.base,
  pages: cli.pages.length ? cli.pages : [...PAGES, ...APP_PAGES, '404.html'],
  viewports: parseViewports(cli.value('vp', 'review'), { review: VIEWPORTS_REVIEW }),
  out: resolve(String(cli.value('out', 'tools/.cache/shots'))),
  query: String(cli.value('query', '')),
  check: cli.has('check'),
};

/** Scroll through once, so every fade-up has run and every lazy image has loaded; then measure. */
const SETTLE = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.6) { scrollTo(0, y); await sleep(90); }
  await Promise.all([...document.images].filter((i) => !i.complete && i.getClientRects().length).map((i) => new Promise((r) => { i.onload = i.onerror = r; })));
  await sleep(800);
  scrollTo(0, 0);
  await sleep(200);
  const seen = (el) => el.checkVisibility({ visibilityProperty: true }) && !el.closest('.visually-hidden, .skip-link, [aria-hidden="true"]');
  const name = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\\s+/).join('.') : '');
  const vw = document.documentElement.clientWidth;
  const all = [...document.body.querySelectorAll('*')].filter(seen);
  const scrolls = (el) => { for (let p = el.parentElement; p; p = p.parentElement) if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(p).overflowX)) return true; return false; };
  const wide = all.filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.right > vw + 1 && !scrolls(el); });
  const small = all.filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(el).fontSize) < 13.99);
  const taps = all.filter((el) => el.matches('a, button, summary, select, input:not([type=checkbox]):not([type=radio]):not([type=hidden])'))
    .filter((el) => { const r = el.getBoundingClientRect(); return r.height < 43.5 && getComputedStyle(el).display !== 'inline'; });
  const list = (els) => [...new Set(els.map(name))].slice(0, 12);
  return { height: document.documentElement.scrollHeight, scrollWidth: document.documentElement.scrollWidth, vw, wide: list(wide), small: list(small), taps: list(taps) };
})()`;

async function shootPage(api, page, [w, h]) {
  const { send } = api;
  await setViewport(send, w, h, { touch: w <= PHONE_MAX_W });
  await setMedia(send, { touch: w <= PHONE_MAX_W });
  await navigate(api, `${opts.base}${page}${opts.query}`);
  if (page !== '404.html') await evaluate(send, waitReadyExpr(READY_TIMEOUT_MS));
  const m = await evaluate(send, SETTLE);
  const bad = m.scrollWidth > m.vw || m.wide.length || m.small.length || m.taps.length;
  process.stdout.write(`${bad ? 'CHECK' : 'ok   '} ${page} ${w}: ${m.height} px tall${m.scrollWidth > m.vw ? `, scrolls sideways to ${m.scrollWidth}` : ''}${m.wide.length ? `, past the edge: ${m.wide.join(' ')}` : ''}${m.small.length ? `, under 14 px: ${m.small.join(' ')}` : ''}${m.taps.length ? `, under 44 px: ${m.taps.join(' ')}` : ''}\n`);
  if (opts.check) return;
  const part = h * PART_SCREENS;
  for (let y = 0, n = 1; y < m.height; y += part, n += 1) {
    const clip = { x: 0, y, width: w, height: Math.min(part, m.height - y), scale: 1 };
    const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip });
    writeFileSync(join(opts.out, `${page.replace('.html', '')}-${w}-${n}.png`), Buffer.from(data, 'base64'));
    await sleep(50);
  }
}

async function main() {
  if (!opts.check) mkdirSync(opts.out, { recursive: true });
  const { api, close } = await launchChrome({ prefix: 'shoot-' });
  try {
    await stayOn(api, new URL(opts.base).origin);
    for (const page of opts.pages) for (const vp of opts.viewports) await shootPage(api, page, vp);
  } finally {
    await close();
  }
}

main().catch((e) => { process.stderr.write(`${e.stack || e}\n`); process.exitCode = 1; });

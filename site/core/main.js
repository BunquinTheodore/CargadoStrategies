/**
 * Page bootstrap for the public pages. Each page's module does:
 *
 *   import { boot, mountSections } from '../core/main.js';
 *   const ctx = boot({ page: 'home' });      // → { chrome, sheet, goTo }
 *   mountSections([ServiceRegister], ctx);
 *
 * boot() fills the header, menu and footer, wires the WhatsApp sheet (its code
 * loads when the browser is idle or on the first tap), the deep links and the
 * one scroll reveal. The pages are ordinary scrolling documents: without this
 * script everything is still readable and every link still works.
 */
import { initChrome } from './chrome/chrome.js';
import { goTo, initDeepLinks } from './lib/deep-links.js';
import { initRise } from './lib/rise.js';
import { buildIntro, waLink } from './chrome/whatsapp.js';

export { mountSections } from './Section.js';

const SHEET_TRIGGER = '[data-wa-sheet], a[href^="#wa-sheet"]';
const SHEET_STEP = /^#wa-sheet\?(\w+)/;
const IDLE_TIMEOUT_MS = 2500;

const onIdle = (run) => ('requestIdleCallback' in window
  ? window.requestIdleCallback(run, { timeout: IDLE_TIMEOUT_MS })
  : window.setTimeout(run, IDLE_TIMEOUT_MS));
const isPlainClick = (e) => !e.defaultPrevented && e.button === 0 && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);

/** Stands in when the sheet's script cannot load: the same message, straight to WhatsApp. */
const DIRECT = Object.freeze({
  open: ({ need, city, context } = {}) => { window.location.href = waLink(buildIntro({ need, city, context })); },
});

/** Opens the page's #wa-sheet from any trigger. Returns a promise of the sheet's API. */
function sheetHub() {
  let sheet = null;
  let resolveSheet;
  const ready = new Promise((resolve) => { resolveSheet = resolve; });
  const load = () => {
    if (!sheet) {
      sheet = import('./chrome/wa-sheet.js').then(({ initWaSheet }) => initWaSheet()).catch((error) => {
        console.error('main: the WhatsApp sheet failed to start', error);
        return DIRECT;
      });
      sheet.then(resolveSheet);
    }
    return sheet;
  };

  document.addEventListener('click', (event) => {
    if (!isPlainClick(event)) return;
    const trigger = event.target.closest?.(SHEET_TRIGGER);
    if (!trigger) return;
    event.preventDefault();
    const href = trigger.getAttribute('href') || '';
    const step = trigger.dataset.waSheet || href.match(SHEET_STEP)?.[1] || undefined;
    const { need, city, context } = trigger.dataset;
    load().then((api) => api.open({ need, city, context, step, trigger }));
  });
  if (document.getElementById('wa-sheet')) onIdle(load);
  return ready;
}

export function boot({ page = document.body.dataset.page || 'home' } = {}) {
  const chrome = initChrome({ page });
  const sheet = sheetHub();
  initRise();
  initDeepLinks();
  document.documentElement.classList.add('is-ready');
  return { chrome, sheet, goTo };
}

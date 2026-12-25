/**
 * Site chrome: header, phone menu, footer, proof slots and review mode.
 *
 *   const chrome = initChrome({ page });   // → { header, closeMenu }
 *
 * - The header is in every page's HTML, so it paints with the page; this module
 *   wires it, and draws it only when a page has none.
 * - Menu (below 1024 px): a native <dialog>, so focus stays inside and Escape closes it.
 * - Footer: fills every [data-footer] with the contact list, the links, the tagline and ©.
 * - [data-when="KEY"] shows only when config[KEY] is set, or in review mode
 *   (?review=1, which also sets html.ph-loud so every [bracket] stands out).
 *
 * Every heading, title, button label and nav item it writes is Title Case.
 */
import * as CONFIG from '../../assets/js/config.js';
import { FACEBOOK_URL, PHONE, TAGLINE, SITE_NAME, CONTACT_EMAIL, CONTACT_EMAIL_LABEL, FACEBOOK_PAGE_NAME, ADDRESS_LINE } from '../../assets/js/config.js';
import { pageLink, waLink } from './whatsapp.js';
import { titleCase } from '../lib/text-case.js';
import { initAccountButton } from './account-button.js';

const NEW_TAB = 'target="_blank" rel="noopener"';
const NEW_TAB_NOTE = '<span class="visually-hidden"> (opens in a new tab)</span>';
const DESKTOP_NAV = '(min-width: 1024px)';
const REVIEW_PARAM = 'review';

export const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

/** The owner's logo mark. */
const MARK_SRC = 'assets/img/brand/logo-mark';
export const BRAND_MARK = `<img class="brand__mark" src="${MARK_SRC}@2x.png" srcset="${MARK_SRC}@2x.png 2x, ${MARK_SRC}@3x.png 3x" alt="" width="41" height="40">`;
const ACCOUNT_LINK = '<a class="site-header__account" href="account.html" hidden data-account>Log In</a>';

const ARROW = '<span class="btn__arrow" aria-hidden="true">→</span>';

/** Header links after Home (v2: Contact joins the nav). */
export const HEADER_NAV = Object.freeze([
  { key: 'services', label: 'Services', href: 'services.html' },
  { key: 'story', label: 'Story', href: 'story.html' },
  { key: 'partners', label: 'Application', href: 'partners.html' },
  { key: 'contact', label: 'Contact', href: 'contact.html' },
]);
/** Menu and footer pages. */
export const MENU_PAGES = Object.freeze([
  { key: 'home', label: 'Home', href: 'index.html' },
  ...HEADER_NAV,
  { key: 'legal', label: 'Legal', href: 'legal.html' },
]);
const FOOTER_LINKS = Object.freeze([
  ...HEADER_NAV,
  { key: 'legal', label: 'Legal', href: 'legal.html' },
  { key: 'privacy', label: 'Privacy', href: 'legal.html#privacy' },
]);

const current = (key, page) => (key === page ? ' aria-current="page"' : '');
const sheetAttrs = (page) => `data-wa-sheet data-context="${escapeHtml(page)}"`;

/* ---------- header ---------- */

/** The header's inner HTML (also written into each page's HTML, so it paints with the page). */
export function headerHTML(page = 'home') {
  const links = [{ key: 'home', label: 'Home', href: 'index.html' }, ...HEADER_NAV].map(({ key, label, href }) =>
    `<li><a class="site-nav__link" href="${href}"${current(key, page)}>${titleCase(label)}</a></li>`).join('');
  return `
  <a class="brand" href="index.html" aria-label="${SITE_NAME}, home">${BRAND_MARK}<span class="brand__word">${SITE_NAME}</span></a>
  <nav class="site-nav" aria-label="Main"><ul class="site-nav__list">${links}</ul></nav>
  <div class="site-header__end">
    ${ACCOUNT_LINK}
    <button class="nav-toggle" type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="menu">Menu</button>
  </div>`;
}

/* ---------- contact items ---------- */

function contactItems(page) {
  const email = CONTACT_EMAIL
    ? `<a href="mailto:${escapeHtml(CONTACT_EMAIL)}"><span class="visually-hidden">Email: </span>${escapeHtml(CONTACT_EMAIL)}</a>`
    : `<span><span class="visually-hidden">Email: </span><span class="ph">${escapeHtml(CONTACT_EMAIL_LABEL)}</span></span>`;
  const maps = `https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(ADDRESS_LINE)}`;
  return [
    `<a href="${pageLink(page)}" ${NEW_TAB} ${sheetAttrs(page)}>WhatsApp <span class="num">&nbsp;${PHONE.display}</span>${NEW_TAB_NOTE}</a>`,
    email,
    `<a href="${FACEBOOK_URL}" ${NEW_TAB}><span class="visually-hidden">Facebook: </span>${escapeHtml(FACEBOOK_PAGE_NAME)}${NEW_TAB_NOTE}</a>`,
    `<a href="${maps}" ${NEW_TAB}>${escapeHtml(ADDRESS_LINE)}${NEW_TAB_NOTE}</a>`,
  ].map((item) => `<li>${item}</li>`).join('');
}

/* ---------- menu ---------- */

function menuHTML(page) {
  const rows = MENU_PAGES.map(({ key, label, href }, i) =>
    `<li style="--i:${i}"><a class="menu__link" href="${href}"${current(key, page)}>${titleCase(label)}</a></li>`).join('');
  return `
  <div class="menu__bar">
    <a class="brand" href="index.html" aria-label="${SITE_NAME}, home">${BRAND_MARK}<span class="brand__word">${SITE_NAME}</span></a>
    <button class="nav-toggle" type="button" data-menu-close>Close</button>
  </div>
  <div class="menu__body">
    <nav aria-label="Pages"><ul class="menu__rows">${rows}</ul></nav>
    <ul class="reach-list" aria-label="Contact">${contactItems(page)}</ul>
  </div>`;
}

function createMenu(header, page) {
  const toggle = header.querySelector('.nav-toggle');
  if (!toggle) return { close() {} };
  const menu = document.createElement('dialog');
  menu.className = 'menu';
  menu.id = 'menu';
  menu.dataset.field = 'ink';
  menu.setAttribute('aria-label', 'Menu');
  menu.innerHTML = menuHTML(page);
  document.body.appendChild(menu);
  let restoreFocus = true;

  const set = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
  };
  function open() {
    if (menu.open) return;
    restoreFocus = true;
    menu.showModal();
    set(true);
  }
  function close({ focus = true } = {}) {
    if (!menu.open) return;
    restoreFocus = focus;
    menu.close();
  }
  menu.addEventListener('close', () => {
    set(false);
    if (restoreFocus) toggle.focus({ preventScroll: true });
  });
  toggle.addEventListener('click', open);
  menu.addEventListener('click', (e) => {
    if (e.target === menu || e.target.closest('[data-menu-close]')) close();
    else if (e.target.closest('a')) close({ focus: false });   // a page link or the sheet trigger
  });
  window.matchMedia(DESKTOP_NAV).addEventListener('change', (e) => { if (e.matches) close({ focus: false }); });
  return { close: () => close({ focus: false }) };
}

/* ---------- footer ---------- */

/** The footer's inner HTML (fills <footer class="site-foot" data-footer>). */
export function footer({ page = document.body.dataset.page || 'home' } = {}) {
  const links = FOOTER_LINKS.map(({ key, label, href }) => `<li><a href="${href}"${current(key, page)}>${titleCase(label)}</a></li>`).join('');
  return `
  <div class="wrap site-footer">
    <div class="site-footer__lead">
      <img class="site-footer__mark" src="${MARK_SRC}@3x.png" alt="" width="123" height="120" loading="lazy" decoding="async">
      <p class="site-footer__tagline">${TAGLINE.split('. ').map((part, i, all) => `<span>${part}${i < all.length - 1 ? '.' : ''}</span>`).join(' ')}</p>
    </div>
    <div class="site-footer__cols">
      <nav aria-label="Contact"><h2 class="site-footer__title">Contact</h2><ul class="reach-list">${contactItems(page)}</ul></nav>
      <nav aria-label="Footer"><h2 class="site-footer__title">Pages</h2><ul class="site-footer__links">${links}</ul></nav>
    </div>
    <p class="site-footer__end"><span>© ${new Date().getFullYear()} ${SITE_NAME}</span></p>
  </div>`;
}

/* ---------- placeholder card ---------- */

const CARD_LEVEL = { min: 2, max: 6, fallback: 3 };
function cardLevel(level) {
  const n = Number.parseInt(level, 10);
  return Number.isFinite(n) ? Math.min(CARD_LEVEL.max, Math.max(CARD_LEVEL.min, n)) : CARD_LEVEL.fallback;
}

/** "Partner Spot Available" card (CR16, FR31). Never shows invented details. */
export function placeholderCard({ category = '', level = CARD_LEVEL.fallback } = {}) {
  const meta = category ? `${escapeHtml(category)} · no partner listed here yet` : 'No partner listed here yet';
  const h = `h${cardLevel(level)}`;
  return `
  <article class="partner-card partner-card--placeholder">
    <div class="partner-card__avatar" aria-hidden="true"></div>
    <div class="partner-card__body">
      <${h} class="partner-card__title">Partner Spot Available</${h}>
      <p class="partner-card__meta">${meta}</p>
      <a class="link" href="partners.html">Join Us ${ARROW}</a>
    </div>
  </article>`;
}

/* ---------- slots ---------- */

const reviewMode = () => new URLSearchParams(location.search).get(REVIEW_PARAM) === '1';
const hasValue = (v) => (Array.isArray(v) ? v.length > 0 : v && typeof v === 'object' ? Object.keys(v).length > 0 : !!v);

/** [data-when="KEY"]: shown only when config[KEY] is set, or in review mode. */
export function renderWhen(scope = document, review = reviewMode()) {
  scope.querySelectorAll('[data-when]').forEach((el) => {
    const keys = el.dataset.when.split(/\s+/).filter(Boolean);
    const on = review || keys.every((key) => hasValue(CONFIG[key]));
    el.toggleAttribute('data-when-on', on);
  });
}

function fillSlots(page) {
  document.querySelectorAll('[data-footer]').forEach((el) => { el.innerHTML = footer({ page }); });
  document.querySelectorAll('[data-placeholder-card]').forEach((el) => {
    el.innerHTML = placeholderCard({ category: el.dataset.category || '', level: el.dataset.level });
  });
  document.querySelectorAll('a[data-wa]').forEach((a) => {
    a.href = a.dataset.wa ? waLink(a.dataset.wa) : pageLink(page);
    a.target = '_blank';
    a.rel = 'noopener';
  });
  renderWhen(document);
}

/* ---------- entry ---------- */

function ensureHeader(page) {
  let header = document.querySelector('header.site-header');
  if (!header) {
    header = document.createElement('header');
    header.className = 'site-header';
    header.innerHTML = headerHTML(page);
    document.body.prepend(header);
  }
  return header;
}

/** Wire the chrome. `page` defaults to <body data-page>. */
export function initChrome({ page = document.body.dataset.page || 'home' } = {}) {
  if (reviewMode()) document.documentElement.classList.add('ph-loud');
  const header = ensureHeader(page);
  const menu = createMenu(header, page);
  fillSlots(page);
  initAccountButton({ root: header });
  return { header, closeMenu: menu.close };
}

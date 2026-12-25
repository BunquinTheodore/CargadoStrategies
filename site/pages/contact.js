/**
 * Contact (contact.html): the free consultation form and the four other ways
 * in, from config (no Call item). `?service=<slug>` preselects the service in
 * the form ("Book a Free Consultation" on Services).
 */
import { boot, mountSections } from '../core/main.js';
import { fillCopy } from '../core/lib/page-copy.js';
import {
  ADDRESS_LINE, CONTACT_EMAIL, CONTACT_EMAIL_LABEL, FACEBOOK_PAGE_NAME, FACEBOOK_URL, PHONE,
} from '../assets/js/config.js';
import { escapeHtml } from '../core/chrome/chrome.js';
import { pageLink } from '../core/chrome/whatsapp.js';
import { Book } from '../sections/contact/book/Book.js';

const PAGE = 'contact';
const SERVICE_PARAM = 'service';
const NEW_TAB = 'target="_blank" rel="noopener"';
const NEW_TAB_NOTE = '<span class="visually-hidden"> (opens in a new tab)</span>';

const row = ({ href, attrs = '', title, meta, note = '' }) =>
  `<li><a class="row reach__row" href="${href}" ${attrs}><span class="row__title">${title}</span>`
  + `<span class="row__meta">${meta}</span><span class="row__arrow" aria-hidden="true">→</span>${note}</a></li>`;

/** #reach: the same four ways in as the footer, as rows. */
function fillReach() {
  const email = CONTACT_EMAIL
    ? row({ href: `mailto:${escapeHtml(CONTACT_EMAIL)}`, title: 'Email', meta: escapeHtml(CONTACT_EMAIL) })
    : `<li><p class="row reach__row"><span class="row__title">Email</span><span class="row__meta ph">${escapeHtml(CONTACT_EMAIL_LABEL)}</span></p></li>`;
  const maps = `https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(ADDRESS_LINE)}`;
  const rows = [
    row({ href: pageLink(PAGE), attrs: `${NEW_TAB} data-wa-sheet data-context="${PAGE}"`, title: 'WhatsApp', meta: `<span class="num">${PHONE.display}</span>`, note: NEW_TAB_NOTE }),
    email,
    row({ href: FACEBOOK_URL, attrs: NEW_TAB, title: 'Facebook', meta: escapeHtml(FACEBOOK_PAGE_NAME), note: NEW_TAB_NOTE }),
    row({ href: maps, attrs: NEW_TAB, title: 'Address', meta: escapeHtml(ADDRESS_LINE), note: NEW_TAB_NOTE }),
  ];
  document.querySelector('[data-reach-list]').innerHTML = rows.join('');
}

const requestedService = () => new URLSearchParams(location.search).get(SERVICE_PARAM) || '';

fillReach();
fillCopy(PAGE);
const booted = boot({ page: PAGE });
mountSections([Book], { ...booted, service: requestedService() });

/**
 * Copy that depends on assets/js/config.js, filled into the page once before boot():
 *
 *   [data-founder-full]            "Lee Holgado" (the build bakes it too)
 *   [data-cta-label]               "Message Lee"
 *   [data-founder-photo="cream"]   one of FOUNDER_PHOTOS, never a stand-in face
 *   [data-founder-signature]       her signature, once the owner supplies one
 *   [data-category-desc="slug"]    a service's description
 *   a[data-wa-sheet]               the wa.me link behind every sheet trigger
 */
import {
  FOUNDER_LAST_NAME, FOUNDER_NAME, FOUNDER_PHOTO, FOUNDER_PHOTOS, FOUNDER_SIGNATURE, SITE_NAME, categoryBySlug,
} from '../../assets/js/config.js';
import { buildIntro, waLink } from '../chrome/whatsapp.js';

/** The founder photos' own sizes (tools/gen-images.mjs), so a slot never shifts as it loads. */
const PHOTO_WIDTH = 480;
const PHOTO_HEIGHTS = Object.freeze({ navy: 687, cream: 665, poster: 720 });
const isBracket = (text) => /^\[.*\]$/.test(text.trim());
const all = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export const founderFullName = () => [FOUNDER_NAME, FOUNDER_LAST_NAME].filter(Boolean).join(' ');
export const founderAlt = () => (founderFullName() ? `${founderFullName()}, founder of ${SITE_NAME}` : `The founder of ${SITE_NAME}`);

function setText(el, text) {
  el.textContent = text;
  el.classList.remove('ph');
}

/** The intrinsic size reserves the space; [data-eager] marks a photo on the first screen. */
function fillPhoto(slot) {
  const name = slot.dataset.founderPhoto;
  const src = FOUNDER_PHOTOS[name] || FOUNDER_PHOTO;
  if (!src) return;
  const img = new Image(PHOTO_WIDTH, PHOTO_HEIGHTS[name] || PHOTO_HEIGHTS.navy);
  if (!slot.hasAttribute('data-eager')) img.loading = 'lazy';
  img.decoding = 'async';
  img.alt = founderAlt();
  img.src = src;
  slot.replaceChildren(img);
}

function fillSignature(slot) {
  const img = new Image();
  img.src = FOUNDER_SIGNATURE;
  img.alt = `${founderFullName()}'s signature`;
  slot.replaceChildren(img);
}

/** The wa.me links behind the sheet triggers: the message the sheet would write. */
export function fillWhatsAppLinks(page, scope = document) {
  all('a[data-wa-sheet][href^="https://wa.me/"]', scope).forEach((a) => {
    const { need = '', context = page } = a.dataset;
    a.href = waLink(buildIntro({ need, context }));
  });
}

export function fillCopy(page) {
  if (founderFullName()) all('[data-founder-full]').forEach((el) => setText(el, founderFullName()));
  if (FOUNDER_NAME) all('[data-cta-label]').forEach((el) => setText(el, `Message ${FOUNDER_NAME}`));
  all('[data-founder-photo]').forEach(fillPhoto);
  if (FOUNDER_SIGNATURE) all('[data-founder-signature]').forEach(fillSignature);
  all('[data-category-desc]').forEach((el) => {
    const text = categoryBySlug(el.dataset.categoryDesc)?.description || '';
    if (text && !isBracket(text)) el.textContent = text;
  });
  fillWhatsAppLinks(page);
}

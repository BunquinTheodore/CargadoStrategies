/**
 * Focus helper: move focus to an element and scroll only when it is not
 * comfortably on screen (under the sticky header or below the fold).
 *
 *   focusInView(el, { afterLayout })
 *
 * `afterLayout` waits one frame so freshly shown content has a box.
 */
const TOP_ROOM_PX = 24;

const nextFrame = () => new Promise((resolve) => { requestAnimationFrame(() => resolve()); });

function isComfortable(el) {
  const { top, bottom } = el.getBoundingClientRect();
  const header = document.querySelector('.site-header')?.getBoundingClientRect().bottom || 0;
  return top >= header + TOP_ROOM_PX && bottom <= window.innerHeight * 0.85;
}

export async function focusInView(el, { afterLayout = false } = {}) {
  if (typeof el?.focus !== 'function') return;
  if (afterLayout) await nextFrame();
  if (!el.isConnected) return;
  el.focus({ preventScroll: true });
  if (!isComfortable(el)) el.scrollIntoView({ block: 'start' });
}

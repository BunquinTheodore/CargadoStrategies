/**
 * The one scroll reveal: a [data-rise] block below the first screen rises 14 px
 * as it arrives, once. Blocks already in view, reduced motion and browsers
 * without IntersectionObserver are left as they are (base.css §10).
 */
const WAIT = 'wait';
const MARGIN = '0px 0px -8% 0px';

export function initRise(root = document) {
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const waiting = Array.from(root.querySelectorAll('[data-rise]'))
    .filter((el) => el.getBoundingClientRect().top > window.innerHeight);
  if (!waiting.length) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ isIntersecting, boundingClientRect, target }) => {
      if (!isIntersecting && boundingClientRect.top > 0) return; // still below; one jumped past shows when scrolled back to
      target.dataset.rise = '';
      observer.unobserve(target);
    });
  }, { rootMargin: MARGIN });
  waiting.forEach((el) => {
    el.dataset.rise = WAIT;
    observer.observe(el);
  });
}

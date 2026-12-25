/**
 * The service register ([data-register], Home and Services): eleven services as
 * one large list. The circle previews a service, the name opens it.
 *
 * Wide screens: pointing at a row, or focusing or pressing its circle, shows its
 * photo and its line on the stage. Phones: a tap on the circle opens the line and
 * the photo under the row, a second tap closes them.
 * Markup: sections/<home|services>/orbit/orbit.html.
 */
const SHOWN = 'is-shown';
const WIDE = '(min-width: 900px)';
const CALM = '(prefers-reduced-motion: reduce)';
/** The partner network has no photo: the map of Canada stands on the stage. */
const FALLBACK = 'assets/img/canada-poster.svg';
const REVEAL = Object.freeze({ duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' });

/** The stage: the next photo is uncovered over the last one; only the latest request lands. */
function createStage(frame) {
  let wanted = frame.querySelector('img').getAttribute('src');
  return function show(photo) {
    const src = photo || FALLBACK;
    if (src === wanted) return;
    wanted = src;
    const next = new Image();
    next.alt = '';
    next.src = src;
    next.classList.toggle('is-map', !photo);
    const place = () => {
      if (src !== wanted) return;
      const last = Array.from(frame.children);
      frame.append(next);
      const clear = () => last.forEach((img) => img.remove());
      if (window.matchMedia(CALM).matches) clear();
      else next.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0)' }], REVEAL).finished.then(clear, clear);
    };
    next.decode().then(place, place);
  };
}

export function initRegister(root) {
  if (!root) return;
  const rows = Array.from(root.querySelectorAll('.reg__row'));
  const caption = root.querySelector('[data-register-caption]');
  const showPhoto = createStage(root.querySelector('[data-register-frame]'));
  const wide = window.matchMedia(WIDE);

  const show = (row) => {
    rows.forEach((r) => {
      r.classList.toggle(SHOWN, r === row);
      r.querySelector('.reg__dot').setAttribute('aria-expanded', String(r === row));
    });
    if (!row || !wide.matches) return;
    caption.textContent = row.querySelector('.reg__line').textContent;
    showPhoto(row.querySelector('.reg__more img')?.getAttribute('src'));
  };
  const rowOf = (event) => event.target.closest?.('.reg__row');

  root.addEventListener('pointerover', (event) => {
    const row = rowOf(event);
    if (row && event.pointerType === 'mouse' && wide.matches && !row.classList.contains(SHOWN)) show(row);
  });
  root.addEventListener('focusin', (event) => {
    if (wide.matches && event.target.matches('.reg__dot, .reg__name') && event.target.matches(':focus-visible')) show(rowOf(event));
  });
  root.addEventListener('click', (event) => {
    if (!event.target.closest('.reg__dot')) return;
    const row = rowOf(event);
    show(!wide.matches && row.classList.contains(SHOWN) ? null : row);
  });
  const start = () => show(wide.matches ? rows[0] : null);
  wide.addEventListener('change', start);
  start();
}

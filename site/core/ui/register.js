/**
 * The service register ([data-register], Home and Services): eleven services as
 * a ruled list. The numbered circle previews a service, the name opens it.
 *
 * Wide screens: pointing at, focusing or pressing a circle shows its photo on
 * the stage. Phones: a tap opens the line and the photo under the row, a second
 * tap closes them. Markup: sections/<home|services>/orbit/orbit.html.
 */
const SHOWN = 'is-shown';
const WIDE = '(min-width: 900px)';
/** The partner network has no photo: the map of Canada stands on the stage. */
const FALLBACK = 'assets/img/canada-poster.svg';

export function initRegister(root) {
  if (!root) return;
  const rows = Array.from(root.querySelectorAll('.reg__row'));
  const stage = root.querySelector('[data-register-stage]');
  const wide = window.matchMedia(WIDE);

  const show = (row) => {
    rows.forEach((r) => {
      r.classList.toggle(SHOWN, r === row);
      r.querySelector('.reg__dot').setAttribute('aria-expanded', String(r === row));
    });
    if (!row || !wide.matches) return;
    const photo = row.querySelector('.reg__more img')?.getAttribute('src');
    stage.src = photo || FALLBACK;
    stage.classList.toggle('is-map', !photo);
  };
  const rowOf = (event) => event.target.closest?.('.reg__row');

  root.addEventListener('pointerover', (event) => {
    const row = rowOf(event);
    if (row && event.pointerType === 'mouse' && wide.matches && !row.classList.contains(SHOWN)) show(row);
  });
  root.addEventListener('focusin', (event) => {
    if (wide.matches && event.target.matches('.reg__dot')) show(rowOf(event));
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

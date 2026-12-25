/**
 * Paged lists (the partner cards and the finder's results).
 *
 *   createPager(list, { mode, maxPerPage, render, noun, status, focusOnTurn, onRender, bar, live })
 *     → { setItems(items, { silent }), goTo(page, { animate, announce }), refresh(), page, pages, destroy() }
 *
 * Markup: nav.pager[data-pager-bar] with two .pager__btn (data-dir="-1" / "1"),
 * .pager__status with [data-pager-current] and [data-pager-total], and a
 * [data-pager-live] span outside the bar.
 *
 * Button labels never change; Previous/Next use aria-disabled (never disabled)
 * so focus never drops; the live region speaks only on a user's turn.
 */

const TOL = 1;
const TURN_IN_S = 0.42;
const TURN_X = 24;
const FOCUSABLE = 'h2[tabindex], h3[tabindex], h4[tabindex], [tabindex="-1"], a[href], button:not([disabled]), input, select, textarea';

const motionOn = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clampPage = (p, pages) => Math.max(0, Math.min(pages - 1, p));

/** The bar, live region and buttons around a pager. */
function partsOf(scope, { bar, live } = {}) {
  const barEl = bar || scope.querySelector('[data-pager-bar]');
  return {
    bar: barEl,
    live: live || scope.querySelector('[data-pager-live]'),
    prev: barEl?.querySelector('[data-dir="-1"]'),
    next: barEl?.querySelector('[data-dir="1"]'),
    current: barEl?.querySelector('[data-pager-current]'),
    total: barEl?.querySelector('[data-pager-total]'),
    status: barEl?.querySelector('.pager__status'),
  };
}

function writeStatus(parts, current, total) {
  if (parts.current && parts.total) {
    parts.current.textContent = current;
    parts.total.textContent = total;
  } else if (parts.status) parts.status.textContent = `${current} of ${total}`;
}

function setEnds(parts, page, pages) {
  parts.prev?.setAttribute('aria-disabled', String(page <= 0));
  parts.next?.setAttribute('aria-disabled', String(page >= pages - 1));
}

const isDisabled = (btn) => btn?.getAttribute('aria-disabled') === 'true';

/** A short opacity and translate turn. */
function playTurn(el, dir) {
  if (!motionOn() || !el.animate) return;
  el.animate([{ opacity: 0, transform: `translateX(${TURN_X * dir}px)` }, { opacity: 1, transform: 'none' }],
    { duration: TURN_IN_S * 1000, easing: 'cubic-bezier(.16,1,.3,1)' });
}

export function createPager(list, {
  mode = 'static',
  maxPerPage = () => Infinity,
  render,
  noun = 'items',
  status = 'range',
  focusOnTurn = 'item',
  onRender,
  bar,
  live,
} = {}) {
  const scope = list.closest('[data-pager-root]') || list.parentElement;
  const parts = partsOf(scope, { bar, live });
  const st = { items: mode === 'static' ? Array.from(list.children) : [], starts: [0], page: 0 };

  const perPage = () => Math.max(1, Number(maxPerPage()) || Infinity);
  const pages = () => st.starts.length;
  const rangeOf = (p) => [st.starts[p], p + 1 < st.starts.length ? st.starts[p + 1] : st.items.length];
  const overflowing = () => list.scrollHeight > list.clientHeight + TOL;

  function showStatic(p) {
    const [a, b] = rangeOf(p);
    st.items.forEach((el, i) => { el.hidden = i < a || i >= b; });
  }

  /** Fit mode: the largest page from `start` that fits, up to perPage(). */
  function fitFrom(start) {
    let count = Math.min(perPage(), st.items.length - start);
    render(st.items.slice(start, start + count));
    while (count > 1 && overflowing()) {
      count -= 1;
      render(st.items.slice(start, start + count));
    }
    return Math.max(1, count);
  }

  function paginate() {
    if (!st.items.length) { st.starts = [0]; return; }
    if (mode === 'static') {
      const n = perPage();
      st.starts = [];
      for (let i = 0; i < st.items.length; i += Number.isFinite(n) ? n : st.items.length) st.starts.push(i);
      return;
    }
    st.starts = [];
    let start = 0;
    while (start < st.items.length) {
      st.starts.push(start);
      start += fitFrom(start);
    }
  }

  function show(p, { announce = false, animate = false, dir = 1 } = {}) {
    st.page = clampPage(p, pages());
    const [a, b] = rangeOf(st.page);
    if (mode === 'static') showStatic(st.page);
    else render(st.items.slice(a, b));
    const n = pages();
    if (parts.bar) parts.bar.hidden = n <= 1;
    setEnds(parts, st.page, n);
    const shown = st.items.length ? `${a + 1}–${b}` : '0';
    if (status === 'page') writeStatus(parts, st.page + 1, n);
    else writeStatus(parts, shown, st.items.length);
    if (announce && parts.live) {
      parts.live.textContent = status === 'page' ? `Page ${st.page + 1} of ${n}`
        : `Showing ${noun} ${a + 1} to ${b} of ${st.items.length}`;
    }
    if (animate) playTurn(list, dir);
    onRender?.({ page: st.page, pages: n });
  }

  function firstNewItem() {
    const visible = mode === 'static' ? st.items.filter((el) => !el.hidden) : Array.from(list.children);
    const item = visible[0];
    if (!item) return null;
    return item.matches(FOCUSABLE) ? item : item.querySelector(FOCUSABLE);
  }

  function turn(dir, cause) {
    const to = st.page + dir;
    if (to < 0 || to >= pages()) return;
    show(to, { announce: true, animate: true, dir });
    if (focusOnTurn === 'item' && cause !== 'key-arrow') firstNewItem()?.focus({ preventScroll: true });
  }

  const onBar = (event) => {
    const btn = event.target.closest('.pager__btn');
    if (!btn || isDisabled(btn)) return;
    turn(Number(btn.dataset.dir) || 1, 'button');
  };
  const onKey = (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (event.target.matches('input, textarea, select, [contenteditable]')) return;
    event.preventDefault();
    turn(event.key === 'ArrowLeft' ? -1 : 1, 'key-arrow');
  };
  parts.bar?.addEventListener('click', onBar);
  scope.addEventListener('keydown', onKey);

  const api = {
    setItems(items, { silent = true } = {}) {
      st.items = mode === 'static' ? Array.from(items || list.children) : Array.from(items || []);
      paginate();
      show(0, { announce: !silent });
    },
    goTo(page, { animate = false, announce = false } = {}) {
      const dir = page >= st.page ? 1 : -1;
      show(page, { animate, announce, dir });
    },
    refresh() {
      const first = rangeOf(st.page)[0];
      paginate();
      const p = st.starts.findIndex((s, i) => s <= first && (i + 1 >= st.starts.length || st.starts[i + 1] > first));
      show(Math.max(0, p));
    },
    get page() { return st.page; },
    get pages() { return pages(); },
    destroy() {
      parts.bar?.removeEventListener('click', onBar);
      scope.removeEventListener('keydown', onKey);
    },
  };
  if (mode === 'static' || st.items.length) { paginate(); show(0); }
  return api;
}

/**
 * Responsive tabs: tabs on the screens that need them, plain content on the rest.
 *
 *   createTabs(root, { activeWhen | modes, label, initial, panelStop, onChange, onModeChange })
 *   → { select(keyOrIndex, { cause }), current, tabbed, mode, destroy() }
 *
 * - Tabs mode (APG tabs, automatic activation) while `activeWhen` matches, or
 *   while the first matching `modes[i].when` does (its `tabs` list names the
 *   panels in play; the others lose their tab and show as plain content).
 * - Static mode: every panel shows, the tab list is not rendered (CSS shows it
 *   only under .is-tabbed), roles and tab stops are removed.
 * - Key = the panel id (aria-controls). root.dataset.tab holds it in tabs mode.
 * - onModeChange fires synchronously at init too.
 */

const ROLE_SAVE = 'csRole';
const STATIC = 'static';

let uid = 0;
const ensureId = (el, prefix) => {
  if (!el.id) { uid += 1; el.id = `${prefix}-${uid}`; }
  return el.id;
};

function swapRole(el, role) {
  if (!el) return;
  if (!(ROLE_SAVE in el.dataset)) el.dataset[ROLE_SAVE] = el.getAttribute('role') || '';
  el.setAttribute('role', role);
}
function restoreRole(el) {
  if (!el || !(ROLE_SAVE in el.dataset)) return;
  const saved = el.dataset[ROLE_SAVE];
  if (saved) el.setAttribute('role', saved); else el.removeAttribute('role');
  delete el.dataset[ROLE_SAVE];
}

/** The index an arrow, Home or End key moves to inside `order`, or null. */
function keyTarget(order, at, key) {
  if (key === 'ArrowLeft') return order[(at - 1 + order.length) % order.length];
  if (key === 'ArrowRight') return order[(at + 1) % order.length];
  if (key === 'Home') return order[0];
  if (key === 'End') return order[order.length - 1];
  return null;
}

export function createTabs(root, {
  activeWhen, modes, label, initial = 0, panelStop = true, onChange, onModeChange,
} = {}) {
  const list = root.querySelector('.tabs__list');
  const tabs = Array.from(list?.querySelectorAll('.tabs__tab') || []);
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
  const panelsParent = panels[0]?.parentElement;
  const keys = panels.map((p, i) => p?.id || ensureId(tabs[i], 'tab'));
  const queries = (modes?.length ? modes : activeWhen ? [{ when: activeWhen }] : [])
    .map((m) => ({ ...m, mql: window.matchMedia(m.when) }));
  const state = { mode: '', inSet: [], current: null };

  const indexOf = (keyOrIndex) => (typeof keyOrIndex === 'number' ? keyOrIndex : keys.indexOf(String(keyOrIndex).replace(/^#/, '')));

  function resolveMode() {
    const match = queries.find((q) => q.mql.matches);
    if (!match) return { mode: STATIC, set: [] };
    const all = keys.map((_, i) => i);
    return { mode: match.when, set: match.tabs ? all.filter((i) => match.tabs.includes(keys[i])) : all };
  }

  function clearAll() {
    root.classList.remove('is-tabbed');
    delete root.dataset.tab;
    restoreRole(list);
    list?.removeAttribute('aria-label');
    restoreRole(panelsParent);
    tabs.forEach((tab) => {
      tab.hidden = false;
      ['role', 'aria-selected', 'tabindex'].forEach((a) => tab.removeAttribute(a));
    });
    panels.filter(Boolean).forEach((panel) => {
      panel.hidden = false;
      panel.classList.remove('is-current');
      ['aria-labelledby', 'tabindex'].forEach((a) => panel.removeAttribute(a));
      restoreRole(panel);
    });
  }

  function renderTabs(set) {
    root.classList.add('is-tabbed');
    swapRole(list, 'tablist');
    if (label) list?.setAttribute('aria-label', label);
    if (panelsParent?.getAttribute('role') === 'list') swapRole(panelsParent, 'none');
    tabs.forEach((tab, i) => {
      tab.hidden = !set.includes(i);
      if (tab.hidden) return;
      tab.setAttribute('role', 'tab');
      ensureId(tab, 'tab');
      if (!panels[i]) return;
      swapRole(panels[i], 'tabpanel');
      panels[i].setAttribute('aria-labelledby', tab.id);
    });
  }

  function applyMode() {
    const { mode, set } = resolveMode();
    if (mode === state.mode && set.join() === state.inSet.join()) return false;
    const keep = keys.indexOf(state.current);
    clearAll();
    Object.assign(state, { mode, inSet: set });
    if (!set.length) { state.current = null; return true; }
    renderTabs(set);
    select(set.includes(keep) ? keep : set[Math.min(initial, set.length - 1)], { cause: 'mode' });
    return true;
  }

  function select(keyOrIndex, { cause = 'auto', focus = false } = {}) {
    const index = indexOf(keyOrIndex);
    if (!state.inSet.includes(index)) return;
    state.inSet.forEach((i) => {
      const on = i === index;
      tabs[i].setAttribute('aria-selected', String(on));
      tabs[i].setAttribute('tabindex', on ? '0' : '-1');
      const panel = panels[i];
      if (!panel) return;
      panel.classList.toggle('is-current', on);
      panel.hidden = !on;
      if (on && panelStop) panel.setAttribute('tabindex', '0'); else panel.removeAttribute('tabindex');
    });
    state.current = keys[index];
    root.dataset.tab = state.current;
    if (focus) tabs[index].focus({ preventScroll: true });
    onChange?.({ index, key: state.current, cause });
  }

  function onClick(event) {
    const index = tabs.indexOf(event.target.closest('.tabs__tab'));
    if (index >= 0) select(index, { cause: event.detail === 0 ? 'key' : 'pointer' });
  }

  function onKeydown(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const at = state.inSet.indexOf(tabs.indexOf(event.target.closest('.tabs__tab')));
    const to = at < 0 ? null : keyTarget(state.inSet, at, event.key);
    if (to === null) return;
    event.preventDefault();
    select(to, { cause: 'arrow', focus: true });
  }

  const announceMode = () => onModeChange?.({ tabbed: state.inSet.length > 0, mode: state.mode });
  const onMedia = () => { if (applyMode()) announceMode(); };

  list?.addEventListener('click', onClick);
  list?.addEventListener('keydown', onKeydown);
  queries.forEach((q) => q.mql.addEventListener('change', onMedia));
  applyMode();
  announceMode();

  return {
    select: (keyOrIndex, { cause = 'auto' } = {}) => select(keyOrIndex, { cause }),
    get current() { return state.current; },
    get tabbed() { return state.inSet.length > 0; },
    get mode() { return state.mode; },
    destroy() {
      queries.forEach((q) => q.mql.removeEventListener('change', onMedia));
      list?.removeEventListener('click', onClick);
      list?.removeEventListener('keydown', onKeydown);
      clearAll();
    },
  };
}

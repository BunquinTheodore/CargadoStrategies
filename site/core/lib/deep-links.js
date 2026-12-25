/**
 * Deep links. A section answers to its id and to every name in its data-alias
 * (services.html#mortgage lands on #finder), so links shared from the earlier
 * site keep working.
 *
 * - data-open="dialog-id:*" on a section opens that dialog for the alias that
 *   was asked for (event `cs:open` on the dialog, detail { key }).
 * - A link to a question (<details id>) opens it.
 */
const ALIAS_LINK = 'a[href^="#"]';

const slugOf = (hash) => {
  try {
    return decodeURIComponent(hash.replace(/^#/, ''));
  } catch {
    return ''; // a malformed escape names nothing
  }
};
const byAlias = (slug) => document.querySelector(`[data-alias~="${CSS.escape(slug)}"]`);

/** Scroll to an element and move the reading position there. */
function land(el) {
  el.scrollIntoView({ block: 'start' });
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}

function openFor(el, slug) {
  const [dialogId] = (el.dataset.open || '').split(':');
  if (!dialogId) return;
  document.getElementById(dialogId)?.dispatchEvent(new CustomEvent('cs:open', { cancelable: true, detail: { key: slug } }));
}

/** Go to a section by id or alias. Returns false when the page has neither. */
export function goTo(slug) {
  if (!slug) return false;
  const byId = document.getElementById(slug);
  const el = byId || byAlias(slug);
  if (!el) return false;
  if (el instanceof HTMLDetailsElement) el.open = true;
  land(el);
  if (!byId) openFor(el, slug);
  return true;
}

/** What the browser cannot do itself: aliases, and questions that must open first. */
function needsHelp(slug) {
  const el = slug && document.getElementById(slug);
  return el ? el instanceof HTMLDetailsElement : !!(slug && byAlias(slug));
}

export function initDeepLinks() {
  const follow = () => {
    const slug = slugOf(location.hash);
    if (needsHelp(slug)) goTo(slug);
  };
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const link = event.target.closest?.(ALIAS_LINK);
    const slug = link && slugOf(link.hash);
    if (!link || !needsHelp(slug)) return;
    event.preventDefault();
    if (link.hash !== location.hash) history.pushState(null, '', link.hash);
    goTo(slug);
  });
  window.addEventListener('hashchange', follow);
  window.addEventListener('popstate', follow);
  setTimeout(follow, 0); // after the page has mounted its sections in the same tick
}

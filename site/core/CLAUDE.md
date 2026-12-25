# site/core: shared by every page

A change here touches every page: check them all.

- `main.js` `boot({ page })` starts the header and footer (`initChrome`), the WhatsApp sheet hub, the fade-ups (`initRise`) and the deep links, then adds `html.is-ready`. Returns `{ chrome, sheet, goTo }`, which pages pass on as `ctx`. Fill config copy before calling it.
- `Section.js` base class (`this.el`, `this.ctx`, `mount()`) and `mountSections([...], ctx)`. A class whose section is not on the page is skipped.
- `chrome/` `chrome.js` (header state, menu dialog, footer, `[data-when]` slots, `escapeHtml`), `whatsapp.js` (every message the site writes), `wa-sheet.js` (loaded on first use), `account-button.js`.
- `ui/` `ui-dialog`, `ui-stepper` (forms in steps: page mode from 760 px, one part at a time on phones), `ui-pager`, `ui-tabs`, `ui-focus`, `register.js` (the list of services: point at a row, or focus or tap its circle, to preview its photo on the stage; on phones it opens under the row).
- `lib/` `deep-links.js` (`#id`, `data-alias`, `data-open` and closed `<details>`; `goTo()`), `rise.js`, `page-copy.js` (founder name, photo and signature slots, category descriptions, no-JS WhatsApp hrefs), `slots.js` (booking times), `text-case.js`.
- `design/` `base.css`, `chrome.css`, `ui.css` for the public pages; `app.css` and `dash.css` on top of base and chrome for the app pages. `url()` paths resolve from this folder.
- `account/` Firebase for the app pages only.

Markup that never changes without its script: `[data-wa-sheet]` (`data-need`, `data-context`, `data-city`), `#wa-sheet`, `[data-when]`, `[data-founder-*]`, `[data-category-desc]`, `[data-register]`, `.stepper*` hooks and every form id and field name (the API contracts).

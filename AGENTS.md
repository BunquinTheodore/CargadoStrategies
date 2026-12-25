# Cargado Strategies site: agent guide

Read this first on every task. Deeper contracts: `site/core/CLAUDE.md` (shared code and design) and `site/sections/<page>/CLAUDE.md` (each page's sections).

## What this is

- **Business.** Cargado Strategies, a Canadian business run by the founder, Lee Holgado (Winnipeg, MB). Her own services (insurance, business strategy, consultation, web, graphics, virtual assistant, software, contractor work, health care, export and import), and free introductions to partner professionals anywhere in Canada.
- **Audience.** Canadians aged 30-45, mostly on mid-range phones. Mobile performance and readability come first.
- **Site.** Ordinary scrolling editorial pages (the 2026-12 redesign; it replaced the "scroll film", where one scroll cut to the next full-screen scene). Plain HTML, CSS and ES modules in `site/`. `npm run build` (esbuild) bundles it into `dist/`, which is what gets uploaded. No framework and no runtime libraries (the only server code is the Vercel functions in `api/`).
- **Pages.** `index.html` (Home), `services.html`, `story.html`, `partners.html` (For Professionals), `contact.html` (booking), `legal.html`, `404.html`, and the **app pages** (`account.html`, `dashboard.html`, `partner-dashboard.html`, `admin.html`): Firebase accounts and dashboards, the only pages that load Firebase.

## Fixed rules (never break)

- **Colour: black and gold, plus a deep navy used only in backgrounds** (`--navy-deep`, the `--ink-wash`). Fields are `ink`, `bone` and `gold`, with gold at most once per page (none on Story and Legal). Tokens live at the top of `site/core/design/base.css`.
- **Type:** display is the Times New Roman stack (Tinos fallback), written in **Title Case in the markup** (never `text-transform`). Body is Manrope and UI labels are Poppins. **14 px floor** for any visible text (`--fs-label`).
- **Plain editorial UI.** No pills, chips, badges or status dots, no icon or emoji decorations, no accent bars or short rules, no grids of boxed cards, no dashes before labels, no em dashes in UI copy. Lists are ruled rows or plain columns; a status is a word. Corners are 2 px (`--radius`).
- **Compliance copy survives word for word**: the notices, hints, fine print, FAQ answers and `[bracket]` placeholders recorded in `plan/round5/compliance-baseline.json`. `tools/compliance-diff.mjs` must report **0 missing / 0 altered**.
- **Owner decisions, do not re-add:** no footer fine print and no "We only message from" line; no "Independent partners" notice on Story and no "Commission terms" notice on Partners; no Sound or Motion switches; footer contact shows WhatsApp, the email, the Facebook page name and the address, with no Call item; the nav is centred and includes Home and Contact, with the account (Log In) entry beside it. New or changed legal sentences carry an invisible `data-draft="pending-lawyer-review"` marker, listed in `site/sections/legal/CLAUDE.md`.
- **Calm motion** (client request, 2026-11-07): the page opening rises once (`.opens`), a few lists fade up once on scroll (`data-rise`), and nothing loops. Honour `prefers-reduced-motion`. Animate only `transform` and `opacity`.
- **Owner content lives in `site/assets/js/config.js`**: founder Lee Holgado, phone **+1 (204) 869 2508 (the only number)**, the email, the Winnipeg address, the Facebook page, categories, partners and the proof slots. Do not hardcode these elsewhere; read them from config.
- **Never invent** partners, people, photos, stats, ratings, testimonials, quotes or licence numbers. Unconfirmed facts stay as `<span class="ph">[bracket]</span>`. Proof slots stay hidden through `[data-when="KEY"]` until config fills them (`?review=1` shows them all).
- **The repo is public.** `Cargado-Strategies-Proposal-SRS*.pdf` and `Cargado-Wireframes.html` stay gitignored and are never committed or quoted wholesale.
- Tap targets are at least 44 px. Everything works from 360 px wide. No `console.log`. Use small functions and named constants, plain ES modules and no new dependencies.

## Folder map

```
site/
  index.html services.html story.html partners.html contact.html legal.html
      thin shells: <head>, header, one marker per section (<!-- @section <page>/<name> -->), the footer
      element that chrome.js fills, the page's dialogs and the WhatsApp sheet
  account.html dashboard.html partner-dashboard.html admin.html    app pages (sections/app)
  404.html              standalone, copied as it is
  core/                 shared by every page (see core/CLAUDE.md)
    main.js  Section.js  chrome/  ui/  lib/  design/  account/
  sections/<page>/<name>/<name>.html   one <section> (or <dialog>)
  sections/<page>/<name>/<name>.css    rules only that section uses
  sections/<page>/<name>/<Name>.js     class extends Section, only if the section has behaviour
  sections/shared/wa-sheet/            the WhatsApp sheet on every page
  pages/<page>.js|css   page entry, and an @import list of its section CSS, top to bottom
  assets/js/config.js   OWNER CONTENT (the only thing the founder edits)
  assets/data/  assets/img/
build.mjs               site/ to dist/ (assembles, bundles, hashes, fonts, sitemap, _headers)
serve.mjs               static server with Brotli/gzip. Serving site/, it assembles .html on the fly
tools/                  checks (below). tools/lib/assemble.mjs expands the section markers
plan/ docs/             history and specs. The film rules, scenes and engine in them no longer apply
```

## How a section works

1. **Markup.** The marker `<!-- @section home/hero -->` is replaced by the exact bytes of `site/sections/home/hero/hero.html` (no trailing newline). **Never open a site/*.html file directly in a browser and never serve site/ with python**: you would get the bare markers.
2. **Attributes** on `<section class="sec">`: `id` (the deep link), `data-field` (ink|bone|gold), optional `data-alias` (older deep links that land here), `data-open` (`dialog-id:*`: an alias opens that dialog), `data-flush` (no top padding: it carries on from the section above in the same field).
3. **Layout.** `.wrap` sets the page width; `--edge` is the same edge as padding on a full-width part, for photos and maps that run off one side. `.aside` keeps a heading beside a list or form (`.split` does this on Legal only). Large titles size in `cqi` so they reach the page edges: check 360 px after changing their words. Sections carry no eyebrow above the title; "Ours · …" closes a service section. Rows and tables are in `core/design/ui.css`.
4. **Behaviour.** `class X extends Section { static id = '<section id>'; mount() {} }`, listed in `mountSections([...], ctx)` in `pages/<page>.js`. Sections never import another section's folder; cross-section needs go through `ctx`.

**Add a page:** copy an existing shell's `<head>` exactly (build.mjs recognises those tags), add `pages/<page>.js|css`, and add the page to `PAGES` in `build.mjs` and in `tools/lib/cdp.mjs`.

## Commands

The project root is `C:\Cargado Strategies`. Node 24 (the tools need 22+).

| Command | What it does |
|---|---|
| `npm run dev` | `node serve.mjs site 8000`: the **owner's** dev server. **Agents: do not run it, do not use port 8000, and never stop it.** |
| `node serve.mjs site <port>` / `node serve.mjs dist <port>` | your own server on your own port (for example 86xx). Stop it when done |
| `npm run build` | runs check-config, then bundles `dist/`. `SITE_URL=…` sets the canonical domain |
| `node --test "tests/*.test.mjs"` | unit, API and markup tests |
| `node tools/check-config.mjs [--fixture=partners-max]` | validates config.js |
| `node tools/compliance-diff.mjs --dist` (or `<url>`) | every baseline sentence and `[bracket]` is still on its page |
| `node tools/console-check.mjs <url> [page.html]` | 0 errors, warnings and failed requests: scrolls every section, opens dialogs, runs the form steps, on desktop, touch and reduced motion, with and without ?review=1 |
| `node tools/shoot.mjs <url> [page.html] [--vp=WxH,…] [--out=dir] [--check]` | full-page screenshots, and a list of anything past the edge, under 14 px or under 44 px (`--check` skips the pictures) |

**Always pass an explicit base URL on your own port.** The browser tools default to `http://localhost:8000/`, which is the owner's server.

## Gates before calling work done

1. `npm run build` exits 0 with no warnings, and the tests pass.
2. `node tools/compliance-diff.mjs --dist` gives 0 missing / 0 altered.
3. `node tools/console-check.mjs http://127.0.0.1:<port>/ <pages touched>` is clean.
4. `node tools/shoot.mjs` at 390, 820 and 1440 for the pages touched: look at the pictures, and fix every `CHECK` line. Also run `--check --vp=360x740`.
5. Stop every server you started, and make sure no headless Chrome of yours is left running.

## Windows notes and memory rule

- The shell is Windows. Git Bash and PowerShell are both available. Use absolute paths, since cwd resets between calls. The path contains a space, so quote it.
- **Memory is limited: run at most ONE headless-browser tool at a time.** Close every Chrome you start, never the user's browser.
- Never grep `Cargado-Wireframes.html`, `*.pdf`, `plan/round5/shots*`, or `dist/` or `node_modules/` recursively.
- Never run git unless the user asks. Never stop servers or processes you did not start.

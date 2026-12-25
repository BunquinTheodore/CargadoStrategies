# Cargado Strategies website

A static website: plain HTML, CSS and JavaScript modules. The only server code is the Vercel functions in `../api/` (email, booking, accounts); see the root `README.md` for those, the environment variables and the setup guides in `../docs/` ([Google Calendar](../docs/setup-google-calendar.md), [Firebase](../docs/setup-firebase.md)).

- `site/` is the readable source. It runs unbundled through `serve.mjs` (which assembles each page from its sections), with the fonts from Google Fonts and no libraries.
- `dist/` is the production copy made by `npm run build`: the same site bundled, minified and self-hosted for speed. **Upload `dist/`, not `site/`.**

Fonts: Manrope 400/500/600 (body) and Poppins 500/600 (labels and buttons), with Tinos 400 and italic downloaded only where the system Times New Roman (display type) is missing.

Colour palette: black and gold (ink `#0B0B0C`, gold `#C9A24A` / `#D4AF37`, ivory `#F5F0E6`, dark gold `#7A5C12` for gold text on light backgrounds), plus a deep navy (`--navy-deep` `#0E172C`, the `--ink-wash`) used only in the background of the ink field and the app pages, never on text, buttons, links, icons or borders. All tokens live at the top of `core/design/base.css` (see *Design system* below).

---

## Run it locally

The pages use JavaScript modules, and each page file is a thin shell whose sections are pulled in from `sections/` (see *Pages*). Open them through the project's own server, not by double-clicking the file and not with `python -m http.server`: those would show the bare `<!-- @section … -->` markers instead of the sections.

Source, as written (Node.js 18 or newer, no install needed). In `C:\Cargado Strategies`:

```bash
npm run dev          # node serve.mjs site 8000
```

Then open <http://localhost:8000/>. Stop the server with `Ctrl+C`.

---

## Build, serve and deploy

You need [Node.js](https://nodejs.org/) 18 or newer. In `C:\Cargado Strategies` (the folder above `site/`):

```bash
npm install          # once: esbuild and the font files
npm run build        # site/ → dist/
npm run serve        # dist/ at http://127.0.0.1:8231/ (Brotli/gzip, like a real host)
npm run serve:src    # site/ at http://127.0.0.1:8230/ with the same server
```

The canonical links, Open Graph tags, `sitemap.xml` and `robots.txt` use the live domain `https://www.cargadostrategies.com` by default. To build for a different domain, set it first:

```bash
SITE_URL=https://the-real-domain.ca npm run build          # macOS / Linux / Git Bash
$env:SITE_URL="https://the-real-domain.ca"; npm run build  # Windows PowerShell
```

What the build does (`build.mjs`). It empties `dist/` and fills it again; the folder itself is kept, so a local server or terminal that is open inside `dist/` does not stop the build on Windows.

- **JavaScript**: one minified entry per page; code shared by the pages sits in cached chunks, and the finder, the WhatsApp sheet and the map load only when needed. Every file name carries a content hash.
- **CSS**: one minified file per page (`base.css` + `chrome.css` + `ui.css` + the font faces + the page's own styles).
- **Fonts**: self-hosted `woff2` files (Latin and Latin Extended subsets, `font-display: swap`), with the main body face preloaded. The metric-matched fallbacks in `base.css` keep the swap free of layout shift.
- **HTML**: CDN and Google Fonts tags replaced by the built files, `modulepreload` hints, canonical link, Open Graph and Twitter tags, `theme-color`, minified inline script and style, comments removed.
- **Extras**: `robots.txt`, `sitemap.xml`, `favicon.svg` and `_headers` (caching rules for Netlify and Cloudflare Pages).

Adding a page: copy the `<head>` of an existing page exactly (the build recognises those tags and replaces them), add `pages/<page>.js` and `pages/<page>.css`, then add the page to `PAGES` at the top of `build.mjs`. The build stops with a clear message if a page still references a CDN or an unbuilt asset.

### Deploy

Upload the **contents** of `dist/` to any static host (Netlify, Cloudflare Pages, GitHub Pages, an ordinary web host). The host must:

1. **Compress** text files with Brotli or gzip (`.html`, `.js`, `.css`, `.svg`, `.xml`, `.txt`). Netlify, Cloudflare Pages and GitHub Pages do this by themselves.
2. **Cache** `assets/` for a year: `Cache-Control: public, max-age=31536000, immutable`. File names change whenever their content does, so this is safe. Fonts keep their names; if you ever replace a font file, give it a new name.
3. **Revalidate** the pages: `Cache-Control: no-cache` for `*.html` and `/`, so visitors always get the newest HTML (which points to the newest assets).

Netlify and Cloudflare Pages read these rules from `dist/_headers`. On Apache, put the same in an `.htaccess` (`mod_expires` / `mod_headers` + `mod_deflate` or `mod_brotli`); on nginx, use `expires`/`add_header` and `gzip_static`/`brotli`.

Do not upload `site/`: its page files are shells that only `serve.mjs` and the build assemble, so an ordinary host would serve them without their sections.

### Checks

`node tools/compliance-diff.mjs --dist` (the notices and legal text are word for word), `node tools/console-check.mjs <url>` (no errors on any page) and `node tools/shoot.mjs <url>` (screenshots and a layout check). To measure speed: `npm run serve`, then run Lighthouse or PageSpeed Insights on each page.

---

## Pages

| File | Page | What is on it |
|---|---|---|
| `index.html` | Home | The headline and map, every service as a numbered register, how one message works, situations, the founder's three offers, find a partner, questions, close |
| `services.html` | Services | The register, one section per service Cargado Strategies provides itself, the partner finder, the inquiry form, close. Categories, packages and partner profiles open as dialogs |
| `story.html` | Our story | The founder's statement with her portrait, where it began, the logo (W for Wealth, C for Cargado, Mark 11:24), values, close |
| `partners.html` | For professionals | Offer, how it works, tiers (Community / Growth / Premier), founding-partner offer, application form, questions, close |
| `contact.html` | Contact | Book a free 10-minute consultation (day, Central Time slot, details), then WhatsApp, email, Facebook page and address |
| `legal.html` | Legal | Contents, professional disclosure, privacy policy, terms of use, partner code of conduct, questions, close (clauses marked `data-draft="pending-lawyer-review"`, invisible) |
| `account.html` | Log in (app page) | Log in, sign up (optional referral code), password reset, Google sign-in |
| `dashboard.html` | Client dashboard (app page) | Points balance and history, bookings, referral links, profile |
| `partner-dashboard.html` | Partner dashboard (app page) | Profile, referrals |
| `admin.html` | Admin (app page) | Applications, bookings and their status, clients and points, referrals |

Each page's section list is in `sections/<page>/CLAUDE.md`.

Useful deep links: `services.html#finder`, `services.html#<category-slug>` (for example `services.html#legal`, `services.html#web-design`), `contact.html?service=<slug>#book`, `legal.html#disclosure`, `#privacy`, `#terms`, `#conduct`, `#faq`.

How a page is put together: each `*.html` file above holds the `<head>`, the header and one marker per section, such as `<!-- @section home/hero -->`. The marker is replaced by the exact contents of `sections/home/hero/hero.html`. `serve.mjs` does this when it serves `site/`, and `npm run build` does it for `dist/` (both use `tools/lib/assemble.mjs`). **To change a section's text, edit its file in `sections/<page>/<name>/<name>.html`**, not the page file.

Other files:
- `core/`: the shared code. `core/ui/` (dialogs, steppers, pagers, tabs, the service register), `core/chrome/` (header, menu, footer, WhatsApp messages and sheet), `core/lib/` (deep links, fade-up, founder copy, booking slots), `core/design/` (the shared stylesheets), `core/main.js` (start-up) and `core/Section.js`.
- `sections/<page>/<name>/`: each section's markup (`<name>.html`), styles (`<name>.css`) and behaviour (`<Name>.js`, when it has any).
- `pages/<page>.js` and `pages/<page>.css`: each page's entry. The CSS file is a list of the section stylesheets in cascade order.
- `assets/js/config.js`: everything the founder edits. `assets/data/`: the map of Canada and the city list for the finder.
- `../CLAUDE.md` and `core/CLAUDE.md` are the developer and agent guides.

---

## Design system

Editorial pages in black, bone and one gold section. `core/design/base.css` holds the tokens, the three fields, type, the page grid, buttons and forms; `chrome.css` the header, menu and footer; `ui.css` rows, the service register, questions, form steps, dialogs and the WhatsApp sheet. The app pages load `base.css`, `chrome.css`, `app.css` and `dash.css`.

- **Fields.** A section's `data-field` is `ink`, `bone` or `gold` (at most once per page). Each sets every colour role (`--bg`, `--fg`, `--fg-muted`, `--accent`, `--line`, buttons, inputs, focus).
- **Type.** `.t-mega`, `.t-statement`, `.t-d1`, `.t-quote` (Times), `.t-lead` and body (Manrope), `.eyebrow` and every control label (Poppins). Nothing visible is smaller than 14 px.
- **Grid.** `.wrap` is the page width; `.split` puts the section's label in one shared narrow column and the content in the wide one.
- **Motion.** The page opening rises once and a few lists fade up once; both are off under the system's reduce-motion setting.

---

## What the founder must supply

Nothing on the site invents people, partners, reviews, numbers or licence numbers. Every fact that still needs confirming is shown on the page as a `[bracket]` with a dotted underline. Add `?review=1` to any page address to see them all as tinted boxes, together with the hidden proof slots (numbers, rating, quotes, founding count, founder photo, video), which otherwise stay hidden until their setting in `config.js` is filled in. Search the section files (`sections/**/*.html`) and the page files for `class="ph"` to find each one, replace the bracket with the real text, and remove the `<span class="ph">…</span>` wrapper.

### 1. Settings in `assets/js/config.js`

| Setting | Now | What to do |
|---|---|---|
| `FACEBOOK_URL` | `https://www.facebook.com/` (placeholder) | Put the Cargado Strategies Facebook page address here, then set `FACEBOOK_IS_PLACEHOLDER = false`. |
| `VIDEO.url` | empty, so the home page shows "Founder video coming soon" | Put the video file address (MP4) here. Also set `VIDEO.captions` (a `.vtt` captions file, needed for accessibility), `VIDEO.poster` (a still image) and `VIDEO.source` (`'founder'` or `'stock'`). The video never plays with sound by itself. |
| `CONTACT_EMAIL` | `info@cargadostrategies.com` | The forms offer email too. The Privacy Policy writes the same address into `sections/legal/privacy/privacy.html`; change both together. |
| `BOOKING` | 10-minute slots, 3:30 pm to 8:50 pm Winnipeg, 2 h lead, 60 days | The Contact page and `api/` both read it. |
| `INSURANCE_INQUIRY_URL` | `https://policyreview.leeholgado.com/` | Insurance CTAs open it in a new tab. Empty = the WhatsApp sheet. |
| `FIREBASE` | the project's web config (public by design) | Empty = every app page shows "Accounts are coming soon". Never add `measurementId` (no Analytics). |
| `FOUNDER_PHOTOS` | navy, cream and poster photos (`assets/img/founder/`) | Regenerate the sizes with `tools/gen-images.mjs`. |
| `PHONE` | +1 (204) 869 2508 | Change only if the business number changes. Every WhatsApp link uses it. |
| `PARTNERS` | empty, so every category shows "Partner spot available" | Add approved partners (see below). |

### 2. Licence and company details

- **Insurance** (founder's business): `[insurance company]`, `[company name]`, `[licence #]`, `[regulator]` on the home and services pages, and in the legal disclosure.
- **Business strategy** and **outsourcing**: `[company name]`, offer prices `[$x]` / `[$y]`, the guarantee wording, `[Role 1–4]` and `[what this role takes off your plate]`.
- **Legal page**: `[date]` (updated), `[privacy officer name and email]`, `[Retention period.]`, `[province]` (governing law), cookie and analytics tools, entity names and licence numbers. The whole legal page must be reviewed by a lawyer in Canada before launch; the "Draft" banner (`<aside class="legal-draft">` near the top of `legal.html`) and the draft fine print in `sections/legal/contents/contents.html` stay until then.

### 3. Numbers and promises

- Home proof strip: `[n] introductions made`, `[n] approved partners`, `[n] cities`, `[rating]` on Facebook. Use real figures only, or remove the strip.
- Timing promises: `[24 hours]` / `[24h]` to introduce, day `[3]` follow-up, `[48h]` when no partner is listed.
- Partner page: tier fees `[$ per month]`, `[the agreed commission]`, founding-partner terms, `[n] of [2]` founding spots, `[live count]`, response times `[1 business day]` / `[5 business days]`, how licences are checked.

### 4. Story and founder content

- `[Founder name]`, `[Founder photo]`, `[Signature]`, the founder's own words about her background and about how the logo came about, the optional sentence on faith, and confirmation of the whole draft story.
- Home founder section: two real client quotes (`[Real client quote …]`) with `[name]`, `[service]`, `[city]`, `[month]`. Use real, permitted quotes only, or remove them.

---

## How to add a partner

Only add partners the Cargado team has approved. Open `assets/js/config.js` and add an entry to `PARTNERS`:

```js
export const PARTNERS = Object.freeze([
  {
    id: 'smith-family-law',            // unique, lowercase, no spaces
    business: 'Smith Family Law',      // registered business name
    name: 'Jane Smith',                // contact person
    category: 'legal',                 // a category slug (see the list below)
    types: ['family', 'wills-and-estates'], // type slugs from that category (or [])
    city: 'Winnipeg',
    province: 'MB',
    lat: 49.8951, lon: -97.1384,       // coordinates of the office; they drive the distance sorting
    serviceArea: 'Winnipeg and area',
    credential: 'Licence number',      // required where the service is licensed
    issuingBody: 'Law Society of Manitoba',
    description: 'One or two plain sentences about the practice.',
    languages: ['en', 'fr'],
  },
]);
```

The partner then appears in the finder (sorted by distance, with the distance shown), on the map, and in that category on the Services page. Each category list always shows at least two entries, so "Partner spot available" cards fill the empty slots until two real partners are listed. Coordinates can be looked up on any map site (right-click the office location).

Category slugs: `insurance`, `business-strategy`, `outsourcing`, `web-design`, `graphics`, `virtual-assistant`, `software-development`, `export-import`, `contractor`, `manufacturing`, `legal`, `mortgage`, `real-estate`, `accounting-and-tax`, `financial-planning`.

Never add a "verified" badge, a ranking or a recommendation. The finder sorts by distance only.

## How to add a category

Add an entry to `CATEGORIES` in `assets/js/config.js`:

```js
{
  slug: 'immigration-consulting',      // lowercase, hyphens; becomes services.html#immigration-consulting
  name: 'Immigration consulting',
  description: 'One plain sentence about what these partners do.',
  ownership: 'partner',                // 'partner', 'founder' (founder's own business) or 'both'
  types: [type('study-permits', 'Study permits'), type('work-permits', 'Work permits')], // or []
},
```

The new category shows up by itself in the finder's "What do you need?" list, the Services category rail, the inquiry form and the partner application form. The Home service list is written in `sections/home/orbit/orbit.html`, so add a line there too (its descriptions come from config). The deep link `services.html#<slug>` works straight away. Do not use a slug that is already a scene id on the Services page (`orbit`, `finder`, `categories`, `inquiry`, `close`, `ours-insurance`, `ours-strategy`, `ours-includes`, `ours-consultation`, `ours-outsourcing`, `ours-web`, `ours-creative`, `ours-software`, `ours-contractor`, `ours-trade`).

For a category with `ownership: 'founder'` or `'both'`, also add its offer and credential line to `FOUNDER_OFFERS` in `sections/services/services-data.js` and `FOUNDER_LINES` in `sections/services/categories-dialog/services-categories.js` (with `[bracket]` placeholders until the details are confirmed).

---

## Before launch

- Replace every `[bracket]` (search for `class="ph"`).
- Set `FACEBOOK_URL`, `VIDEO`, `CONTACT_EMAIL`.
- Have the legal page and every commission notice reviewed by a lawyer in Canada, then remove the Draft banner.
- Check each page on a phone and a desktop, with motion on and with reduced motion emulated.
- Set `SITE_URL` to the real domain, run `npm run build`, and upload `dist/` (see *Build, serve and deploy*). After any edit in `site/`, build again before uploading.

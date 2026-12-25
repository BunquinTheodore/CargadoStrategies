# Services (`services.html`)

Entry `pages/services.js`, styles `pages/services.css`. Gold once (`ours-outsourcing`).

| id (aliases) | Field | What it is |
|---|---|---|
| `orbit` | ink | The page title and the service register (`ORBIT_GROUPS`, `ORBIT_LEGEND`) |
| `ours-insurance` | bone | The founder's navy portrait; "Ask About Insurance" opens `INSURANCE_INQUIRY_URL` (empty: the WhatsApp sheet) |
| `ours-strategy` (business-strategy, strategy), `ours-includes` | ink | The 30-Day Cash-Flow Clean-Up and what it includes |
| `ours-consultation`, `ours-web`, `ours-creative`, `ours-software`, `ours-trade`, `ours-contractor`, `ours-health` | alternate | Same parts, five compositions in `_own.css` (`own--bleed` with `own--right`, `own--cover`, `own--under`, `own--type`, `own--index`), so neighbours never look alike: photo, name, `[data-category-desc]`, config items, "Book a Free Consultation" (`contact.html?service=<slug>#book`), See Packages, WhatsApp |
| `ours-outsourcing` (virtual-assistant, outsourcing) | gold | Your Back-Office Team: four columns |
| `finder` (every partner category slug) | ink | The concierge while `PARTNERS.length < FINDER_MIN_PARTNERS`, otherwise the finder (`widget/`: search, map, results by distance). An alias opens the categories dialog |
| `inquiry` | bone | The inquiry form in steps (`services-inquiry.js`) |
| `close` | ink | |

Dialogs: `categories-dialog`, `packages-dialog` (config `PACKAGES`), `profile-dialog` (no trigger while `PARTNERS` is empty). `services-data.js` is shared by the sections. `ctx` extras from `pages/services.js`: `leaveDialogsFor(id)`, `inquireAbout(slug)`, `prefillInquiry(values)`.

- A category slug must never equal a section id here (README "How to add a category"). A founder-owned category also needs entries in `FOUNDER_OFFERS` (services-data.js) and `FOUNDER_LINES` (services-categories.js).
- Service photos and their credits: `assets/img/services/CREDITS.md`.

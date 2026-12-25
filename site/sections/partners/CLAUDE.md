# For Professionals (`partners.html`)

Entry `pages/partners.js`, styles `pages/partners.css`. Gold once (`founding`). Order: `hero` ink, `how` bone (alias arrangement), `tiers` ink (`Tiers.js`), `founding` gold (`FOUNDING_LIVE` slot), `apply` bone (alias ask; `Apply.js`, `partners-form.js`, posts to `/api/inquiry`), `close` ink (alias questions; four questions as `<details>`).

- Choosing a tier (the radios, an "Apply for …" link or `?tier=growth`) fills the form's Tier field through `ctx.selectTier`.
- The tier lines, the membership note, the founding terms, the form hints and the answers are compliance copy. Tier prices are written in `tiers/tiers.html`.

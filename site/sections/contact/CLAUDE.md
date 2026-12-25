# Contact (`contact.html`)

Entry `pages/contact.js`, styles `pages/contact.css`. No gold. `book` ink: the consultation form (`Book.js`, `book-form.js`, `book-calendar.js`, `booking-ui.js`) beside the founder's poster (`FOUNDER_PHOTOS.poster`, shown whole, at most 480 px wide; under the form below 1100 px). `reach` bone: WhatsApp, email, Facebook page and address as rows, filled from config.

The form is a 3-step `ui-stepper`: 1 Day, 2 Time (a native select of the open slots, labelled Central Time), 3 Your Details (consent links `legal.html#privacy`, honeypot `website`). From 760 px step 3 is one page; phones split it in two.

## The calendar (step 1)

`book-calendar.js` renders an ARIA grid: the month and "Central Time" between the month arrows (`data-days-prev` / `data-days-next`), then the 4 to 6 week rows the month needs. Closed days are `aria-disabled`, today (Winnipeg) has `aria-current="date"`, the chosen day is `aria-selected`. One roving tab stop: arrows, Home/End, PageUp/PageDown. Cells are at least 44 px from a 360 px phone up. Pure date maths live in `booking-ui.js`.

## Booking behaviour

- Dates and times are always Winnipeg (`BOOKING.timeZone`) and labelled "Central Time", whatever the visitor's zone. Calendar days come from `bookableDays()`; a day with no open slot left (late today) is disabled. The first open day is chosen at load.
- Slots are computed locally with `openSlots()` (same rules as `api/`: 2 h lead, 60-day horizon). On reaching the time step, `GET /api/slots?date=` replaces them with the owner's live free/busy (once per day; a failure keeps the local list silently).
- `POST /api/book` answers become messages through `resultMessage()` (`booking-ui.js`): confirmed (time + "Open Google Meet"), pending ("will confirm … by email"), `slot_taken` (back to the time step, slots reloaded), `already_booked`, `invalid` (fields marked), `rate_limited` and network or server failure (message + WhatsApp sheet link).
- **Local static previews have no `api/`.** On `127.0.0.1` and `localhost` (`serve.mjs`) the page never calls `/api/*` (a 404 would fail console-check); it keeps the local slots and a submit shows the WhatsApp fallback. Add `?api=1` to call the API locally (for example under `vercel dev`).
- `?service=<slug>` preselects the service (the "Book a Free Consultation" CTAs link to `contact.html?service=<slug>#book`). The payload sends the category name.
- `idToken` is not sent yet: when accounts land (Task 12), pass the signed-in user's ID token into `buildBookingPayload` (it is included only when given).

## Config and core used

- Config: `BOOKING`, `CATEGORIES` (`categoryBySlug`), `FOUNDER_PHOTOS.poster`, `FOUNDER_NAME`, `FOUNDER_LAST_NAME`, `PHONE`, `CONTACT_EMAIL` (`CONTACT_EMAIL_LABEL`), `FACEBOOK_URL`, `FACEBOOK_PAGE_NAME`, `ADDRESS_LINE`, `SITE_NAME`.
- Core: `Section`, `ui-stepper` (`form.csStepper`), `core/lib/slots.js`, `chrome.js` (`escapeHtml`), `whatsapp.js` (`pageLink`, `buildIntro`, `waLink`). Mount order: `Book`.
- Tests: `tests/booking-ui.test.mjs` (labels, the date boundary near midnight UTC, the month grid across DST, month and year boundaries, the Winnipeg opening month, validation, payload, every API answer).

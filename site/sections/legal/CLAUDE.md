# Legal (`legal.html`)

Entry `pages/legal.js`, styles `pages/legal.css` (`_documents.css` is the one reading style). Every word here is compliance copy, and a lawyer in Canada must review it before launch. No gold, and no scripts of its own.

Order: `contents` ink, then `disclosure`, `privacy`, `terms`, `conduct` (each an `<ol class="clauses">`; `data-n` is the printed number, `data-cont` carries on from the clause above), `faq` (alias qa; `<details id="qa-…">`, opened by a link to its id), `close` ink.

The privacy contact (Lee Holgado, the email) is written into `privacy/privacy.html`; update it there if it changes.

## Drafts pending lawyer review (v2, 2026-10-25)

The owner approved the third-person rewrite and asked the builder to draft the clauses that match what the site now does (spec §6.8). Each new or changed sentence's element carries `data-draft="pending-lawyer-review"` and is preceded by `<!-- draft: pending lawyer review -->`; neither is visible. A Canadian lawyer reviews every one before launch. Once a clause is approved, remove its attribute and comment, then regenerate the baseline (`node tools/compliance-diff.mjs --dist --regenerate`, then the plain diff). Find them all with `grep -rn 'data-draft' site`.

| Where | Clause | What changed |
|---|---|---|
| `contents/` | fine print | Third person ("how it handles your information and what its partners agree to"); updated date 2026-10-25, row counts 6 / 9 / 8 |
| `disclosure/` | 03 | The services Cargado Strategies provides directly (all ten "Ours" services incl. the four contractor items), replacing "offered by the founder through her own businesses". Two list items: the services sentence, then an unnumbered `data-cont` item with the rest; both carry the marker |
| `disclosure/` | 04 | Third person ("You never pay Cargado Strategies", "it discloses") |
| `disclosure/` | 06 (new) | Insurance inquiries continue on a separate policy review website under its own terms |
| `privacy/` | 01-09 (all) | Third person throughout; 01 adds booking, account, points, referral and partner-application data; 02 adds booking, accounts and points, applications; 04 names Google Firebase, Google Calendar and Meet, Resend, and storage that may be outside Canada; 05 adds "while your account stays open"; 06 adds closing the account; 07 adds booking and account emails; 08 drops the stale "sound and motion choices" sentence and adds the Firebase sign-in state on the device; 09 (new) accounts and Google sign-in, passwords handled by Firebase |
| `terms/` | 04 | Third person ("Cargado Strategies may change …") |
| `terms/` | 05 (new) | Consultations: free, 10 minutes, Google Meet, Central Time, no professional relationship, prices quoted only after it, may be confirmed, moved or cancelled by email |
| `terms/` | 06 (new) | Accounts and points: 5 per qualifying event (completed booked consultation, service acquired, referred friend's first consultation), once per event, no cash value, cannot yet be spent, corrections, misuse |
| `faq/` | Why free (both answers), My information (first answer), Advice (second answer) | Third person; the advice answer lists the services Cargado Strategies provides directly |
| `faq/` | Become a partner (third answer, new) | The approval process: an invitation to sign up with the application's email address opens the partner dashboard |
| `contact/book/book.html` | consent line | The booking consent (links to the Privacy Policy) |
| `app/account/account.html` | consent line | The sign-up and sign-in consent (links to the Terms and the Privacy Policy) |

Unchanged (no marker): disclosure 01, 02, 05; terms 01-03, Limit of Liability, Governing Law; the whole code of conduct; the other FAQ answers.

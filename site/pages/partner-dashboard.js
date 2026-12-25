/**
 * partner-dashboard.html: an app page: its own header and entry, no boot().
 * The page logic is in sections/app/partner/partner-page.js; Firebase loads only when needed.
 */
import { initPartner } from '../sections/app/partner/partner-page.js';
import { showFailure } from '../sections/app/_shared.js';

Promise.resolve().then(initPartner).catch(showFailure);

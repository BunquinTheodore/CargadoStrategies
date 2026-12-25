/**
 * For Professionals (partners.html): the WhatsApp question link, the tier
 * choice (sections/partners/tiers) and the application form (apply). Choosing
 * a tier fills the form's Tier field.
 */
import { boot, mountSections } from '../core/main.js';
import { partnerQuestionMessage, waLink } from '../core/chrome/whatsapp.js';
import { renderCategoryOptions, selectTier } from '../sections/partners/apply/partners-form.js';
import { Tiers } from '../sections/partners/tiers/Tiers.js';
import { Apply } from '../sections/partners/apply/Apply.js';

const PAGE = 'partners';

function wirePartnerLinks() {
  const href = waLink(partnerQuestionMessage());
  document.querySelectorAll('a[data-wa-partner]').forEach((a) => { a.href = href; });
}

const applyForm = document.getElementById('apply-form');
renderCategoryOptions(applyForm.elements.category);
wirePartnerLinks();
const booted = boot({ page: PAGE });
mountSections([Tiers, Apply], { ...booted, selectTier: (tier) => selectTier(applyForm, tier) });

/**
 * Services (services.html): the register, one section for each service Cargado
 * Strategies provides itself, the concierge (or the partner finder once enough
 * partners exist) and the inquiry form. Config copy first, then the shared
 * chrome, then the sections with behaviour. A category slug in the address
 * lands on #finder and opens the categories dialog there (data-open).
 */
import { boot, mountSections } from '../core/main.js';
import { fillCopy, fillWhatsAppLinks } from '../core/lib/page-copy.js';
import { closeDialog } from '../core/ui/ui-dialog.js';
import { initRegister } from '../core/ui/register.js';
import { PAGE, insuranceLink } from '../sections/services/services-data.js';
import { Inquiry } from '../sections/services/inquiry/Inquiry.js';
import { CategoriesDialog } from '../sections/services/categories-dialog/CategoriesDialog.js';
import { ProfileDialog } from '../sections/services/profile-dialog/ProfileDialog.js';
import { PackagesDialog } from '../sections/services/packages-dialog/PackagesDialog.js';
import { Finder } from '../sections/services/finder/Finder.js';

const $$ = (sel) => Array.from(document.querySelectorAll(sel));

/**
 * "Ask About Insurance" opens the policy review site in a new tab. With no URL
 * in config the button keeps the WhatsApp sheet.
 */
function wireInsurance() {
  const link = insuranceLink();
  if (!link) return;
  $$('a[data-insurance-cta]').forEach((a) => {
    a.removeAttribute('data-wa-sheet');
    a.href = link.href;
  });
}

wireInsurance();
fillCopy(PAGE);
Finder.choose();
const booted = boot({ page: PAGE });
initRegister(document.querySelector('[data-register]'));

/** From a dialog to a section: close every open dialog, then go there. */
function leaveDialogsFor(id) {
  $$('dialog[open]').forEach((d) => closeDialog(d, { returnFocus: false }));
  booted.goTo(id);
}

/** "Send an Inquiry" on a partner's profile: the category goes to the form and the finder. */
function inquireAbout(slug) {
  inquiry.setCategory(slug);
  finder.setCategory(slug);
  leaveDialogsFor('inquiry');
  inquiry.focusTitle();
}

const { sections: [inquiry, finder] } = mountSections([Inquiry, Finder, CategoriesDialog, ProfileDialog, PackagesDialog], {
  ...booted,
  fillWhatsAppLinks: (scope) => fillWhatsAppLinks(PAGE, scope),
  leaveDialogsFor,
  inquireAbout,
  prefillInquiry: (values) => inquiry.prefill(values),
});

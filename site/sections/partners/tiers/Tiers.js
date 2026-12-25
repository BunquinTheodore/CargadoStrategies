/**
 * #tiers (partners.html): choosing a tier here fills it in the application form.
 * The page hands over ctx.selectTier(tier), so this section never reaches into
 * Apply. A link from elsewhere (partners.html?tier=growth#apply) arrives with
 * its tier chosen.
 */
import { Section } from '../../../core/Section.js';

const PICK = 'input[name="tier-pick"]';

export class Tiers extends Section {
  static id = 'tiers';

  mount() {
    this.el.addEventListener('change', (event) => {
      if (event.target.matches(PICK)) this.ctx.selectTier(event.target.value);
    });
    this.el.addEventListener('click', (event) => {
      const link = event.target.closest('a[data-tier]');
      if (link) this.pick(link.dataset.tier);
    });
    const asked = new URLSearchParams(window.location.search).get('tier');
    if (asked) this.pick(asked);
  }

  /** An unknown tier leaves the choice as it is. */
  pick(tier) {
    const input = Array.from(this.el.querySelectorAll(PICK)).find((el) => el.value === tier);
    if (!input) return;
    input.checked = true;
    this.ctx.selectTier(tier);
  }
}

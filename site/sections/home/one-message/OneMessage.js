/**
 * #one-message: the sentence "I need help with [service] near [city]." Sending
 * it opens the WhatsApp sheet with both blanks filled: on the finished message
 * when both are given, else on the first one missing. Without this script the
 * form goes to the partner section of Services.
 */
import { Section } from '../../../core/Section.js';
import { CATEGORIES } from '../../../assets/js/config.js';
import { titleCase } from '../../../core/lib/text-case.js';

const CONTEXT = 'home';

const firstMissing = (need, city) => (!need && 'need') || (!city && 'city') || 'send';

export class OneMessage extends Section {
  static id = 'one-message';

  mount() {
    const form = this.el.querySelector('#compose');
    const { need, city } = form.elements;
    CATEGORIES.forEach(({ slug, name }) => need.add(new Option(titleCase(name), slug)));
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const values = { need: need.value, city: city.value.trim() };
      const sheet = await this.ctx.sheet;
      sheet.open({ ...values, context: CONTEXT, step: firstMissing(values.need, values.city), trigger: event.submitter || form });
    });
  }
}

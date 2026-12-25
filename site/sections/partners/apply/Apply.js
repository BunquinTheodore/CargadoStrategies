/** #apply (partners.html): the application form in steps (partners-form.js). */
import { Section } from '../../../core/Section.js';
import { initPartnerForm } from './partners-form.js';

export class Apply extends Section {
  static id = 'apply';

  mount() {
    initPartnerForm({
      form: this.el.querySelector('#apply-form'),
      success: this.el.querySelector('#apply-success'),
    });
  }
}

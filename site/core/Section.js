/**
 * One class per <section> or <dialog> that has behaviour
 * (sections/<page>/<name>/<Name>.js):
 *
 *   export class Tiers extends Section {
 *     static id = 'tiers';        // the element it drives
 *     mount() { … wire the DOM once … }
 *   }
 *   mountSections([Tiers, Apply], ctx);
 *
 * `ctx` is what boot() returned plus whatever the page adds. Sections never
 * import another section's folder; what they share goes through ctx.
 */
export class Section {
  static id = '';

  constructor(el, ctx = {}) {
    this.el = el;
    this.ctx = ctx;
  }

  mount() {}
}

/** Mount each class on its element, in order; one that fails is reported and never stops the others. */
export function mountSections(classes, ctx = {}) {
  const sections = classes.map((SectionClass) => {
    const el = document.getElementById(SectionClass.id);
    if (!el) {
      console.error(`Section: #${SectionClass.id} is not on this page`);
      return null;
    }
    const section = new SectionClass(el, ctx);
    try {
      section.mount();
    } catch (error) {
      console.error(`Section: #${SectionClass.id} failed to mount`, error);
    }
    return section;
  });
  return { sections };
}

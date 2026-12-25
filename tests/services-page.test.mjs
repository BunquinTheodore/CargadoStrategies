import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CATEGORIES, FOUNDER_PHOTOS, INSURANCE_INQUIRY_URL, ORBIT_GROUPS, ORBIT_LEGEND, categoryBySlug } from '../site/assets/js/config.js';
import { readAssembled } from '../tools/lib/assemble.mjs';
import {
  BOOK_CTA, FOUNDER_OFFERS, INSURANCE_HINT, bookingHref, insuranceLink, isOurs,
} from '../site/sections/services/services-data.js';
import { FOUNDER_LINES } from '../site/sections/services/categories-dialog/services-categories.js';
import { insuranceRedirect } from '../site/sections/services/inquiry/services-inquiry.js';

const SITE = fileURLToPath(new URL('../site/', import.meta.url));
const read = (path) => readFileSync(SITE + path, 'utf8');

/** The founder's own services that book a consultation, one section each (owner, 2026-11-01). */
const OWN_SECTIONS = [
  { id: 'ours-consultation', aliases: ['business-consultation'], field: 'bone' },
  { id: 'ours-web', aliases: ['web-design'], field: 'ink' },
  { id: 'ours-creative', aliases: ['graphics'], field: 'bone' },
  { id: 'ours-software', aliases: ['software-development'], field: 'ink' },
  { id: 'ours-trade', aliases: ['export-import'], field: 'bone' },
  { id: 'ours-contractor', aliases: ['contractor'], field: 'ink' },
  { id: 'ours-health', aliases: ['health-care'], field: 'bone' },
];
const NEW_SLUGS = OWN_SECTIONS.flatMap((s) => s.aliases);

const partial = (name) => read(`sections/services/${name}/${name}.html`);
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
const openTag = (html) => html.match(/^<section [^>]*>/)?.[0];
const markers = () => [...read('services.html').matchAll(/<!-- @section (services\/[\w-]+) -->/g)].map((m) => m[1]);
const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

/** Every section of the assembled page, in order: { id, aliases, field }. */
function sections() {
  const html = readAssembled(`${SITE}services.html`);
  return [...html.matchAll(/<section class="sec[ "][^>]*>/g)].map(([tag]) => ({
    id: attr(tag, 'id'),
    aliases: (attr(tag, 'data-alias') || '').split(/\s+/).filter(Boolean),
    field: attr(tag, 'data-field'),
  }));
}

test('the register opens the page, then the own services in order, then the finder', () => {
  assert.deepEqual(markers().slice(0, 13), ['orbit', 'ours-insurance', 'ours-strategy', 'ours-includes', 'ours-consultation', 'ours-web',
    'ours-creative', 'ours-outsourcing', 'ours-software', 'ours-trade', 'ours-contractor', 'ours-health', 'finder'].map((id) => `services/${id}`));
});

test('each own service partial is one section with its id, field and aliases, no trailing newline', () => {
  for (const want of [{ id: 'orbit', aliases: [], field: 'ink' }, ...OWN_SECTIONS]) {
    const html = partial(want.id);
    const open = openTag(html);
    assert.ok(open, `${want.id} starts with <section>`);
    assert.equal(attr(open, 'id'), want.id);
    assert.equal(attr(open, 'data-field'), want.field, want.id);
    assert.deepEqual((attr(open, 'data-alias') || '').split(/\s+/).filter(Boolean), want.aliases, want.id);
    assert.ok(html.endsWith('</section>'), `${want.id}: no trailing newline`);
  }
});

test('no section id equals a category slug, and every new slug resolves to a section alias', () => {
  const list = sections();
  const ids = new Set(list.map((s) => s.id));
  CATEGORIES.forEach((c) => assert.ok(!ids.has(c.slug), `section id ${c.slug}`));
  const aliases = new Set(list.flatMap((s) => s.aliases));
  NEW_SLUGS.forEach((slug) => assert.ok(aliases.has(slug), `alias ${slug}`));
});

test('every orbit group link lands on a services section (id or alias)', () => {
  const targets = new Set(sections().flatMap((s) => [s.id, ...s.aliases]));
  ORBIT_GROUPS.forEach(({ href }) => {
    const [page, hash] = href.split('#');
    assert.equal(page, 'services.html');
    assert.ok(targets.has(hash), href);
  });
});

test('the page rhythm: gold once, and light sections never touch', () => {
  const list = sections();
  assert.equal(list.filter((s) => s.field === 'gold').length, 1);
  list.forEach((s, i) => { if (i && s.field === 'bone') assert.notEqual(list[i - 1].field, 'bone', `#${list[i - 1].id} / #${s.id}`); });
});

test('the services register: one row per group in order, its links on this page, the owner legend', () => {
  const html = partial('orbit');
  const rows = [...html.matchAll(/<li class="reg__row" data-slug="([^"]+)">[\s\S]*?<a class="reg__name" href="([^"]+)">([^<]+)<\/a>/g)];
  assert.deepEqual(rows.map(([, slug, , name]) => ({ slug, name })), ORBIT_GROUPS.map(({ slug, name }) => ({ slug, name })));
  const targets = new Set(sections().flatMap((s) => [s.id, ...s.aliases]));
  rows.forEach(([, , href]) => assert.ok(href.startsWith('#') && targets.has(href.slice(1)), href));
  const legend = html.match(/<p class="[^"]*services__legend[^"]*"[^>]*>([\s\S]*?)<\/p>/)?.[1];
  assert.equal(plain(legend || ''), ORBIT_LEGEND);
});

test('every stylesheet the public pages import exists', () => {
  ['home', 'services', 'story', 'partners', 'legal', 'contact'].forEach((page) => {
    const imports = [...read(`pages/${page}.css`).matchAll(/@import "([^"]+)";/g)].map((m) => m[1]);
    assert.ok(imports.length, page);
    imports.forEach((p) => assert.ok(existsSync(`${SITE}pages/${p}`), p));
  });
});

test('every founder-owned category has an offer and a credential line; new ones book a consultation', () => {
  const ours = CATEGORIES.filter((c) => c.ownership === 'founder' || c.ownership === 'both');
  assert.ok(ours.every(isOurs));
  const ids = new Set(sections().map((s) => s.id));
  ours.forEach(({ slug }) => {
    const offer = FOUNDER_OFFERS[slug];
    assert.ok(offer, `FOUNDER_OFFERS.${slug}`);
    assert.ok(ids.has(offer.scene), `${slug} → #${offer.scene}`);
    assert.ok(FOUNDER_LINES[slug], `FOUNDER_LINES.${slug}`);
  });
  NEW_SLUGS.forEach((slug) => {
    assert.equal(FOUNDER_OFFERS[slug].cta, BOOK_CTA);
    assert.equal(FOUNDER_OFFERS[slug].href, bookingHref(slug));
  });
  assert.equal(BOOK_CTA, 'Book a Free Consultation');
  assert.equal(bookingHref('web-design'), 'contact.html?service=web-design#book');
});

test('the own services book a consultation: the CTA links to Contact, the description comes from config', () => {
  OWN_SECTIONS.forEach(({ id, aliases }) => {
    const html = partial(id);
    const ctas = [...html.matchAll(/<a class="btn btn--primary" href="([^"]+)"[^>]*>([^<]+)</g)];
    assert.equal(ctas.length, 1, `${id}: one primary CTA`);
    assert.equal(ctas[0][2].trim(), BOOK_CTA, id);
    assert.ok(ctas[0][1].startsWith('contact.html') && ctas[0][1].endsWith('#book'), id);
    if (aliases.length === 1) assert.equal(ctas[0][1], bookingHref(aliases[0]), id);
    aliases.forEach((slug) => {
      const desc = html.match(new RegExp(`data-category-desc="${slug}"[^>]*>([\\s\\S]*?)</p>`))?.[1];
      assert.equal(plain(desc || ''), categoryBySlug(slug).description, `${id}: ${slug} description`);
    });
    assert.ok(!/wa\.me\/\d/.test(html), `${id}: no hardcoded phone`);
  });
});

test('the contractor section lists its ten items from config', () => {
  const html = partial('ours-contractor');
  const items = [...html.matchAll(/<span class="[^"]*own__item[^"]*">([^<]+)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(items, [...categoryBySlug('contractor').items]);
});

test('insurance: the policy review link with its hint, and the old behaviour when the URL is empty', () => {
  assert.equal(INSURANCE_HINT, 'Opens the policy review site');
  assert.deepEqual(insuranceLink(INSURANCE_INQUIRY_URL), { href: INSURANCE_INQUIRY_URL, hint: INSURANCE_HINT });
  assert.equal(insuranceLink(''), null);
  const html = partial('ours-insurance');
  assert.match(html, /data-insurance-cta[^>]*>Ask About Insurance/);
  assert.doesNotMatch(html, /data-insurance-hint/);   // owner, 2026-10-25: no hint under it on this section
  assert.match(html, /href="contact\.html\?service=insurance#book">Book a Free Consultation</);
  assert.match(html, /data-founder-photo="navy"/);
  assert.ok(FOUNDER_PHOTOS.navy);
});

test('the inquiry form offers the policy review site only when insurance is chosen', () => {
  assert.equal(insuranceRedirect('insurance', INSURANCE_INQUIRY_URL)?.href, INSURANCE_INQUIRY_URL);
  assert.match(insuranceRedirect('insurance', INSURANCE_INQUIRY_URL).text, /^Continue on the policy review site/);
  assert.equal(insuranceRedirect('legal', INSURANCE_INQUIRY_URL), null);
  assert.equal(insuranceRedirect('insurance', ''), null);
});

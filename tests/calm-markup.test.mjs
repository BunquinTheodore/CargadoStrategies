import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readAssembled } from '../tools/lib/assemble.mjs';

/* Calm motion (client 2026-11-07): the markup carries no per-section transition, entrance or
   magnetic pull, and none of the retired scroll film's hooks. */

const SITE = fileURLToPath(new URL('../site/', import.meta.url));
const SECTIONS = join(SITE, 'sections');
const PUBLIC_PAGES = ['index', 'services', 'story', 'partners', 'legal', 'contact'];
const BANNED = /data-transition=|data-entrance=|data-magnetic|data-archetype=|data-group=|data-iris|class="scene/;

const partials = () => readdirSync(SECTIONS, { recursive: true })
  .filter((f) => f.endsWith('.html'))
  .map((f) => join(SECTIONS, f));

test('no partial or shell carries a transition, an entrance or a magnetic pull', () => {
  const files = [...partials(), ...PUBLIC_PAGES.map((page) => join(SITE, `${page}.html`))];
  assert.ok(files.length > PUBLIC_PAGES.length);
  files.forEach((file) => assert.doesNotMatch(readFileSync(file, 'utf8'), BANNED, file));
});

test('every section marker of a shell has its partial, each one <section> with a known field', () => {
  PUBLIC_PAGES.forEach((page) => {
    const shell = readFileSync(join(SITE, `${page}.html`), 'utf8');
    const main = shell.slice(shell.indexOf('<main'), shell.indexOf('</main>'));
    const names = [...main.matchAll(/<!-- @section ([\w-]+\/[\w-]+) -->/g)].map((m) => m[1]);
    assert.ok(names.length, `${page}: no section markers`);
    names.forEach((name) => {
      const file = join(SECTIONS, name, `${name.split('/')[1]}.html`);
      assert.ok(existsSync(file), file);
      const html = readFileSync(file, 'utf8');
      assert.match(html, /^<section class="sec[ "][^>]*data-field="(ink|bone|gold)"/, name);
      assert.ok(html.endsWith('</section>'), `${name}: no trailing newline`);
    });
  });
});

test('gold is used at most once per page, and never on Story or Legal', () => {
  PUBLIC_PAGES.forEach((page) => {
    const gold = (readAssembled(join(SITE, `${page}.html`)).match(/<section [^>]*data-field="gold"/g) || []).length;
    assert.ok(gold <= (/story|legal/.test(page) ? 0 : 1), `${page}: ${gold} gold sections`);
  });
});

test('every link inside the site lands on an id or an alias that exists', () => {
  const pages = Object.fromEntries(PUBLIC_PAGES.map((page) => [`${page}.html`, readAssembled(join(SITE, `${page}.html`))]));
  const targets = Object.fromEntries(Object.entries(pages).map(([name, html]) => [name, new Set([
    ...[...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]),
    ...[...html.matchAll(/data-alias="([^"]+)"/g)].flatMap((m) => m[1].split(/\s+/)),
  ])]));
  Object.entries(pages).forEach(([name, html]) => {
    [...html.matchAll(/href="([\w-]+\.html)?(?:\?[^"#]*)?#([^"]+)"/g)].forEach(([href, page = name, hash]) => {
      if (targets[page]) assert.ok(targets[page].has(hash), `${name}: ${href}`);
    });
  });
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FOUNDER_PHOTOS, ORBIT_GROUPS } from '../site/assets/js/config.js';

const SITE = fileURLToPath(new URL('../site/', import.meta.url));
const read = (path) => readFileSync(SITE + path, 'utf8');

const orbitHtml = () => read('sections/home/orbit/orbit.html');

test('the Home register lists one row per ORBIT_GROUPS entry, in order, with its link and its line', () => {
  const html = orbitHtml();
  assert.match(html, /^<section class="sec[^"]*" id="orbit" /);
  const rows = [...html.matchAll(/<li class="reg__row" data-slug="([^"]+)">[\s\S]*?<a class="reg__name" href="([^"]+)">([^<]+)<\/a>/g)];
  assert.deepEqual(
    rows.map(([, slug, href, name]) => ({ href, slug, name })),
    ORBIT_GROUPS.map(({ href, slug, name }) => ({ href, slug, name })),
  );
  assert.equal((html.match(/class="reg__line"/g) || []).length, ORBIT_GROUPS.length);
});

test('every preview circle is a named button that controls its own row', () => {
  const html = orbitHtml();
  const buttons = [...html.matchAll(/<button class="reg__dot" type="button" aria-expanded="false" aria-controls="([^"]+)"><span class="visually-hidden">Preview ([^<]+)<\/span>/g)];
  assert.deepEqual(buttons.map(([, , name]) => name), ORBIT_GROUPS.map(({ name }) => name));
  buttons.forEach(([, id]) => assert.ok(html.includes(`id="${id}"`), id));
});

test('the Home shell puts the orbit right after the hero', () => {
  const markers = [...read('index.html').matchAll(/<!-- @section (home\/[\w-]+) -->/g)].map((m) => m[1]);
  assert.equal(markers[markers.indexOf('home/hero') + 1], 'home/orbit');
});

test('every founder photo slot names a photo that exists (cream on the Story portrait only)', () => {
  // Owner, 2026-10-25: no founder photo in the Home hero lead or the Home founder scene.
  for (const path of ['sections/home/hero/hero.html', 'sections/home/founder/founder.html', 'sections/story/close/close.html']) {
    assert.doesNotMatch(read(path), /data-founder-photo/, path);
  }
  const slots = {
    'sections/story/top/top.html': 'cream',
  };
  for (const [path, want] of Object.entries(slots)) {
    const named = [...read(path).matchAll(/data-founder-photo(?:="([^"]*)")?/g)].map((m) => m[1]);
    assert.ok(named.length > 0, `${path} has a slot`);
    named.forEach((name) => assert.equal(name, want, path));
    assert.ok(FOUNDER_PHOTOS[want], `FOUNDER_PHOTOS.${want} is set`);
  }
});

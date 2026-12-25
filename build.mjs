/**
 * Production build: site/ (readable source) → dist/ (what you upload).
 *
 *   npm run build                         # SITE_URL defaults to the live domain below
 *   SITE_URL=https://example.com npm run build
 *
 * What it does
 * - Checks first: tools/check-config.mjs (PARTNERS caps, required keys) stops the
 *   build on any error.
 * - JS: one minified ESM entry per page, with the shared code split into chunks
 *   that stay cached across pages. Any external dynamic import fails the build.
 * - CSS: one file per page (SHARED_CSS + self-hosted @font-face + the page's own
 *   stylesheet), so first paint waits on a single stylesheet request.
 * - Fonts: Manrope 400/500/600, Poppins 500/600, Tinos 400 and 400 italic (only
 *   where Times New Roman is missing); woff2, latin + latin-ext by unicode-range,
 *   font-display: swap; the critical face is preloaded.
 * - HTML: the source tags replaced with the built files, canonical / Open Graph /
 *   Twitter meta, inline script and style minified, comments stripped. Plus
 *   robots.txt, sitemap.xml, favicon and _headers.
 * - App pages (PAGES kind 'app': account and dashboards): base.css, chrome.css and
 *   their own CSS, <meta name="robots" content="noindex">, and left out of the
 *   sitemap. The Firebase SDK stays an external gstatic import.
 * - Report: sizes.
 */
import { build, transform } from 'esbuild';
import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checkConfig } from './tools/check-config.mjs';
import { readAssembled } from './tools/lib/assemble.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const SRC = join(ROOT, 'site');
const OUT = join(ROOT, 'dist');
const ASSETS = 'assets';
const NODE_MODULES = join(ROOT, 'node_modules');

/** TODO founder: the live domain. [Placeholder until the domain is confirmed.] */
const DEFAULT_SITE_URL = 'https://www.cargadostrategies.com';
const SITE_URL = (process.env.SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');
const SITE_NAME = 'Cargado Strategies';
const LOCALE = 'en_CA';
const TARGET = ['es2022', 'chrome90', 'firefox90', 'safari15']; // page modules use top-level await

/** Page file → entry module and page stylesheet (paths in site/). */
const PAGES = [
  { html: 'index.html', js: 'pages/home.js', css: 'pages/home.css', priority: '1.0' },
  { html: 'services.html', js: 'pages/services.js', css: 'pages/services.css', priority: '0.9' },
  { html: 'partners.html', js: 'pages/partners.js', css: 'pages/partners.css', priority: '0.8' },
  { html: 'contact.html', js: 'pages/contact.js', css: 'pages/contact.css', priority: '0.8' },
  { html: 'story.html', js: 'pages/story.js', css: 'pages/story.css', priority: '0.7' },
  { html: 'legal.html', js: 'pages/legal.js', css: 'pages/legal.css', priority: '0.4' },
  /* App pages: noindex, and not in the sitemap. */
  { html: 'account.html', js: 'pages/account.js', css: 'pages/account.css', kind: 'app' },
  { html: 'dashboard.html', js: 'pages/dashboard.js', css: 'pages/dashboard.css', kind: 'app' },
  { html: 'partner-dashboard.html', js: 'pages/partner-dashboard.js', css: 'pages/partner-dashboard.css', kind: 'app' },
  { html: 'admin.html', js: 'pages/admin.js', css: 'pages/admin.css', kind: 'app' },
];
const isApp = (page) => page.kind === 'app';
const PUBLIC_PAGES = PAGES.filter((p) => !isApp(p));
/** Shared stylesheets (paths in site/), before the page's own. */
const SHARED_CSS = ['core/design/base.css', 'core/design/chrome.css', 'core/design/ui.css'];
/** App pages share the tokens, type, buttons, forms and header (their page CSS imports core/design/app.css). */
const APP_SHARED_CSS = ['core/design/base.css', 'core/design/chrome.css'];
/** The Firebase SDK (core/account/firebase.js) stays an external import from Google's CDN. */
const EXTERNAL_JS = ['https://www.gstatic.com/firebasejs/*'];
const NOINDEX = '<meta name="robots" content="noindex">';
/** Source folders (in site/) whose modules the build reads; every page's modules live under one of them. */
const JS_DIRS = ['core', 'assets/js', 'pages', 'sections'];
/** Images referenced from CSS are hashed into assets/img/. */
const IMAGE_LOADERS = { '.png': 'file', '.svg': 'file', '.webp': 'file', '.avif': 'file', '.jpg': 'file' };
/** Self-hosted fonts. `preload` marks the face the first screen needs. */
const FONTS = [
  { family: 'Manrope', pkg: 'manrope', weights: [400, 500, 600], styles: ['normal'], preload: [400] },
  { family: 'Poppins', pkg: 'poppins', weights: [500, 600], styles: ['normal'], preload: [] },
  { family: 'Tinos', pkg: 'tinos', weights: [400], styles: ['normal', 'italic'], preload: [] }, // only where Times New Roman is missing
];
const FONT_SUBSETS = {
  latin: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
  'latin-ext': 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF',
};

/** Tags in the source <head> that the build replaces. */
const STRIP_HEAD = [
  /\s*<link rel="preconnect" href="https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net)"[^>]*>/g,
  /\s*<link rel="preload" as="style" href="https:\/\/fonts\.googleapis\.com[^>]*>/g,
  /\s*<noscript><link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*><\/noscript>/g,
  /\s*<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/g,
  /\s*<link rel="stylesheet" href="(?:assets\/css|core|pages|sections)\/[^"]+\.css">/g,
  /\s*<script defer src="https:\/\/cdn\.jsdelivr\.net[^>]*><\/script>/g,
  /\s*<link rel="modulepreload" href="(?:assets\/js|core|pages|sections)\/[^"]+">/g,
  /\s*<script type="module" src="(?:assets\/js|core|pages|sections)\/[^"]+"><\/script>/g,
];
/** Source references that must not survive into dist/ (all replaced by STRIP_HEAD). */
const SOURCE_REFS = /https:\/\/(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)|assets\/(css|js)\/|(?:href|src)="(?:core|pages|sections)\//g;

/* ---------- JavaScript ---------- */

const pageEntryName = (page) => basename(page.js, '.js');

/** Any module under JS_DIRS (site/core, site/assets/js, …). */
const SOURCE_MODULE = new RegExp(`site[\\\\/](?:${JS_DIRS.map((d) => d.replace('/', '[\\\\/]')).join('|')})[\\\\/].+\\.js$`);
/**
 * Build-only rewrite: `import(CONST)`, where CONST is a relative path string,
 * becomes a literal import, so esbuild bundles and splits it (finder map geometry).
 */
const sitePlugin = {
  name: 'cargado-site',
  setup(b) {
    b.onLoad({ filter: SOURCE_MODULE }, async (args) => (
      { contents: rewriteDynamicImports(await readFile(args.path, 'utf8'), args.path), loader: 'js' }
    ));
  },
};

function rewriteDynamicImports(source, path) {
  return source.replace(/import\(\s*([A-Z_][A-Z0-9_]*)\s*\)/g, (match, ident) => {
    const decl = source.match(new RegExp(`const ${ident}\\s*=\\s*'([^']+)'`));
    if (!decl) throw new Error(`${relative(ROOT, path)}: cannot resolve ${match}`);
    const target = decl[1];
    if (target.startsWith('.')) return `import(${JSON.stringify(target)})`;
    throw new Error(`${relative(ROOT, path)}: external dynamic import ${target}`);
  });
}

async function buildJs() {
  const result = await build({
    entryPoints: Object.fromEntries(PAGES.map((p) => [pageEntryName(p), join(SRC, p.js)])),
    outdir: join(OUT, ASSETS),
    bundle: true,
    splitting: true,
    format: 'esm',
    minify: true,
    target: TARGET,
    legalComments: 'none',
    entryNames: '[name]-[hash]',
    chunkNames: 'chunks/[name]-[hash]',
    metafile: true,
    external: EXTERNAL_JS,
    plugins: [sitePlugin],
    logLevel: 'warning',
  });
  return result.metafile;
}

/** Entry file plus every chunk it imports statically (transitively): the modulepreload list. */
function staticGraph(metafile, outPath) {
  const seen = new Set();
  const visit = (path) => {
    if (seen.has(path)) return;
    seen.add(path);
    (metafile.outputs[path]?.imports || []).filter((i) => i.kind === 'import-statement').forEach((i) => visit(i.path));
  };
  visit(outPath);
  return [...seen];
}

/** Per page: the entry and the chunks it needs up front (modulepreload), as URLs in dist/. */
function pageFiles(metafile) {
  const outputs = Object.entries(metafile.outputs);
  return Object.fromEntries(PAGES.map((page) => {
    const [path] = outputs.find(([, o]) => o.entryPoint?.replace(/\\/g, '/').endsWith(`site/${page.js}`));
    const [entry, ...preload] = staticGraph(metafile, path).map(toUrl);
    return [page.html, { entry, preload }];
  }));
}

const toUrl = (outPath) => relative(OUT, resolve(ROOT, outPath)).replace(/\\/g, '/');

/* ---------- CSS ---------- */

/** Every face the build ships: { family, pkg, style, w, range, file }. */
const fontFiles = () => FONTS.flatMap(({ family, pkg, weights, styles }) => weights.flatMap((w) => styles.flatMap((style) => (
  Object.entries(FONT_SUBSETS).map(([subset, range]) => ({ family, pkg, style, w, range, file: `${pkg}-${subset}-${w}-${style}.woff2` }))
))));

function fontFaces() {
  return fontFiles().map(({ family, style, w, range, file }) => `@font-face{font-family:'${family}';font-style:${style};font-weight:${w};font-display:swap;src:url(fonts/${file}) format('woff2');unicode-range:${range}}`).join('\n');
}

async function copyFonts() {
  const dir = join(OUT, ASSETS, 'fonts');
  await mkdir(dir, { recursive: true });
  await Promise.all(fontFiles().map(({ pkg, file }) => cp(join(NODE_MODULES, '@fontsource', pkg, 'files', file), join(dir, file))));
}

const preloadFonts = () => FONTS.flatMap(({ pkg, preload }) => preload.map((w) => `${ASSETS}/fonts/${pkg}-latin-${w}-normal.woff2`));

/** An `@import "x";` line: pages/<page>.css lists its section stylesheets this way. */
const CSS_IMPORT = /^@import\s+(?:url\()?["']([^"']+)["']\)?\s*;[^\n]*\n?/gm;

/** The file with every @import replaced by the imported file (resolved from the importing file, recursively). */
async function inlineCss(file) {
  const src = await readFile(file, 'utf8');
  const subs = await Promise.all([...src.matchAll(CSS_IMPORT)].map((m) => inlineCss(join(dirname(file), m[1]))));
  let i = 0;
  return src.replace(CSS_IMPORT, () => subs[i++]);
}

async function cssBundle(name, files, prefix = '') {
  /* One stdin with one resolveDir (site/core/design): url() paths in every file must
     resolve from there too (core/design/*.css use ../../assets/img/; section CSS has none). @import lists are inlined first: after the shared CSS in
     the joined stdin, an @import would be invalid and left unbundled. */
  const parts = await Promise.all(files.map((f) => inlineCss(join(SRC, f))));
  const result = await build({
    stdin: { contents: `${prefix}\n${parts.join('\n')}`, loader: 'css', resolveDir: join(SRC, 'core', 'design') },
    outdir: join(OUT, ASSETS),
    entryNames: `${name}-[hash]`,
    bundle: true,
    minify: true,
    target: TARGET,
    external: ['fonts/*'],
    loader: IMAGE_LOADERS,
    assetNames: 'img/[name]-[hash]',
    metafile: true,
    write: true,
    logLevel: 'warning',
  });
  return toUrl(Object.keys(result.metafile.outputs).find((p) => p.endsWith('.css')));
}

/**
 * One render-blocking stylesheet per page (shared + page): a second stylesheet
 * round trip cost ~330 ms of mobile LCP. Built in sequence, since every bundle
 * writes the same hashed images into assets/img/.
 */
async function buildCss() {
  const faces = fontFaces();
  const pages = {};
  for (const p of PAGES) pages[p.html] = await cssBundle(basename(p.css, '.css'), [...(isApp(p) ? APP_SHARED_CSS : SHARED_CSS), p.css], faces);
  return { pages };
}

/* ---------- HTML ---------- */

const pageUrl = (html) => (html === 'index.html' ? `${SITE_URL}/` : `${SITE_URL}/${html}`);
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

function seoTags(html, page) {
  const title = decode(html.match(/<title>([^<]*)<\/title>/)?.[1] || SITE_NAME);
  const description = decode(html.match(/<meta name="description" content="([^"]*)"/)?.[1] || '');
  if (!description) throw new Error(`${page.html}: missing meta description`);
  const url = pageUrl(page.html);
  return [
    `<link rel="canonical" href="${attr(url)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${SITE_NAME}">`,
    `<meta property="og:locale" content="${LOCALE}">`,
    `<meta property="og:title" content="${attr(title)}">`,
    `<meta property="og:description" content="${attr(description)}">`,
    `<meta property="og:url" content="${attr(url)}">`,
    `<meta name="twitter:card" content="summary">`,
    `<meta name="twitter:title" content="${attr(title)}">`,
    `<meta name="twitter:description" content="${attr(description)}">`,
  ];
}

/** Module scripts are deferred, so nothing here holds back the first paint except the stylesheet. */
function assetTags(js, css) {
  return [
    ...preloadFonts().map((href) => `<link rel="preload" as="font" type="font/woff2" href="${href}" crossorigin>`),
    `<link rel="stylesheet" href="${css}">`,
    ...js.preload.map((href) => `<link rel="modulepreload" href="${href}">`),
    `<script type="module" src="${js.entry}"></script>`,
  ];
}

function transformHtml(source, page, js, css) {
  let html = STRIP_HEAD.reduce((acc, re) => acc.replace(re, ''), source);
  const leftovers = html.match(SOURCE_REFS);
  if (leftovers) throw new Error(`${page.html}: unreplaced source references: ${[...new Set(leftovers)].join(', ')}`);
  html = html.replace(/<!--(?!\[if)[\s\S]*?-->/g, '').replace(/\n\s*\n+/g, '\n');
  if (!/name="theme-color"/.test(html)) html = html.replace('</title>', '</title>\n  <meta name="theme-color" content="#0B0B0C">');
  const indent = (tags) => tags.map((t) => `  ${t}`).join('\n');
  /* SEO tags after the icon; assets last. */
  return html
    .replace(/(<link rel="icon"[^>]*>)/, `$1\n${indent(seoTags(html, page))}`)
    .replace('</head>', `${indent(assetTags(js, css))}\n</head>`);
}

const INLINE_BLOCK = /<(script|style)((?:\s+[a-z-]+(?:="[^"]*")?)*)>([\s\S]*?)<\/\1>/g;

/** Minify inline classic <script> and <style> blocks (drops their comments too). */
async function minifyInline(html) {
  const blocks = [...html.matchAll(INLINE_BLOCK)]
    .filter(([, tag, attrs, body]) => body.trim() && !(tag === 'script' && /\b(src|type)=/.test(attrs)));
  const minified = await Promise.all(blocks.map(([, tag, , body]) => transform(body, { loader: tag === 'style' ? 'css' : 'js', minify: true, target: TARGET })));
  return blocks.reduce((acc, [whole, tag, attrs], i) => acc.replace(whole, () => `<${tag}${attrs}>${minified[i].code.trim()}</${tag}>`), html);
}

const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/**
 * Bake config FOUNDER_NAME / FOUNDER_LAST_NAME into the founder placeholders, so the
 * pages' runtime swap changes no painted text after first paint. Source keeps its [First name] placeholders.
 */
async function founderBaker() {
  const { FOUNDER_NAME = '', FOUNDER_LAST_NAME = '' } = await import(pathToFileURL(join(SRC, ASSETS, 'js', 'config.js')).href);
  if (!FOUNDER_NAME) return (html) => html;
  const first = escapeHtml(FOUNDER_NAME);
  const full = escapeHtml([FOUNDER_NAME, FOUNDER_LAST_NAME].filter(Boolean).join(' '));
  return (html) => html
    .replace(/<span class="ph" data-founder-name>\[First [Nn]ame\]<\/span>/g, `<span data-founder-name>${first}</span>`)
    .replace(/<span class="ph" data-founder-full>\[First [Nn]ame\] \[Last [Nn]ame\]<\/span>/g, `<span data-founder-full>${full}</span>`)
    .replace(/<span data-sheet-founder><span class="ph">\[First [Nn]ame\]<\/span><\/span>/g, `<span data-sheet-founder>${first}</span>`);
}

async function buildHtml(jsMap, css) {
  const bakeFounder = await founderBaker();
  await Promise.all(PAGES.map(async (page) => {
    const source = bakeFounder(await minifyInline(readAssembled(join(SRC, page.html))));
    const built = transformHtml(source, page, jsMap[page.html], css.pages[page.html]);
    if (isApp(page)) {
      await writeFile(join(OUT, page.html), built.includes(NOINDEX) ? built : built.replace('</title>', `</title>\n  ${NOINDEX}`));
      return;
    }
    await writeFile(join(OUT, page.html), built);
  }));
}

/* ---------- static extras ---------- */

async function writeExtras() {
  const today = new Date().toISOString().slice(0, 10);
  const urls = PUBLIC_PAGES.map((p) => `  <url><loc>${pageUrl(p.html)}</loc><lastmod>${today}</lastmod><priority>${p.priority}</priority></url>`);
  await writeFile(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
  await writeFile(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
  await cp(join(SRC, 'favicon.svg'), join(OUT, 'favicon.svg'));
  await cp(join(SRC, '404.html'), join(OUT, '404.html')); // standalone, served by the host for unknown URLs
  await writeFile(join(OUT, '_headers'), HOST_HEADERS);
  const imgDir = join(SRC, ASSETS, 'img');
  // HTML and JS references (posters, logo mark, photos); *-source.png originals stay out of dist/
  if (existsSync(imgDir)) await cp(imgDir, join(OUT, ASSETS, 'img'), { recursive: true, filter: (src) => !src.endsWith('-source.png') });
}

/** Netlify / Cloudflare Pages header rules (Vercel reads vercel.json instead; other hosts: see README). */
const HOST_HEADERS = `/assets/*
  Cache-Control: public, max-age=31536000, immutable
/*.html
  Cache-Control: no-cache
/
  Cache-Control: no-cache
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
`;

/* ---------- report ---------- */

async function sizeReport() {
  const { brotliCompressSync } = await import('node:zlib');
  const walk = async (dir) => (await readdir(dir, { withFileTypes: true })).flatMap((d) => (d.isDirectory() ? [] : [join(dir, d.name)]));
  const files = [...await walk(OUT), ...await walk(join(OUT, ASSETS)), ...await walk(join(OUT, ASSETS, 'chunks'))];
  const rows = await Promise.all(files.filter((f) => /\.(html|js|css)$/.test(f)).map(async (f) => {
    const buf = await readFile(f);
    return `${relative(OUT, f).padEnd(48)} ${(buf.length / 1024).toFixed(1).padStart(7)} kB  br ${(brotliCompressSync(buf).length / 1024).toFixed(1).padStart(6)} kB`;
  }));
  process.stdout.write(`${rows.sort().join('\n')}\n`);
}

/**
 * Empty dist/ but keep the folder itself: on Windows a shell or local server
 * whose working directory is dist/ locks the folder (EBUSY on rmdir), while
 * its contents can still be replaced.
 */
async function cleanOut() {
  await mkdir(OUT, { recursive: true });
  const entries = await readdir(OUT);
  await Promise.all(entries.map((name) => rm(join(OUT, name), { recursive: true, force: true })));
}

async function main() {
  const config = await checkConfig();
  if (config.errors.length) throw new Error(`check-config failed:\n${config.errors.map((e) => `  - ${e}`).join('\n')}`);
  await cleanOut();
  await mkdir(join(OUT, ASSETS), { recursive: true });
  const [metafile, css] = await Promise.all([buildJs(), buildCss(), copyFonts()]);
  await buildHtml(pageFiles(metafile), css);
  await writeExtras();
  await sizeReport();
  process.stdout.write(`Built ${PAGES.length} pages into ${relative(ROOT, OUT)}/\n`);
}

main().catch((error) => {
  process.stderr.write(`${error.stack || error}\n`);
  process.exitCode = 1;
});

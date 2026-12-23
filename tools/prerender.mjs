/**
 * Prerender step, runs after `vite build` and `vite build --ssr`.
 * Writes one static index.html per route (real server-rendered markup, unique
 * title/description/canonical/OG tags), plus sitemap.xml. The client still
 * mounts over the markup at runtime, so localStorage state (progress, theme) keeps
 * working exactly as before.
 *
 * Every page exists twice: the Arabic one at /course/ and the English one at /en/course/.
 * Each carries hreflang links to the other, so a search engine indexes both and serves
 * the right one to the right searcher. The English page is rendered with English
 * markup and English links, not with a script that swaps the language after load.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORIGIN = 'https://masar.masarlearn.workers.dev';

const ssr = await import(pathToFileURL(path.join(root, 'dist-ssr', 'entry-server.js')).href);
const { render, ROUTES, canonicalPath, jsonLdFor } = ssr;
if (typeof ssr.preload === 'function') await ssr.preload();
if (typeof render !== 'function' || !Array.isArray(ROUTES)) {
  throw new Error('SSR bundle is missing render() or ROUTES');
}

const template = await readFile(path.join(root, 'dist', 'index.html'), 'utf8');

const esc = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const replaceContent = (html, pattern, value) => {
  if (!pattern.test(html)) throw new Error(`template is missing ${pattern}`);
  return html.replace(pattern, `$1${esc(value)}$2`);
};

/**
 * Put every internal link in the page's own language. Files (fonts, brand marks, the lesson
 * film, the practice data, hashed assets) are shared by both languages and are left alone.
 */
const localizeLinks = (html) =>
  html.replace(/<a\b[^>]*>/g, (tag) => {
    // The language switch points at the Arabic twin on purpose: leave it alone.
    if (/\shreflang=/i.test(tag)) return tag;
    return tag.replace(/href="\/([^"]*)"/, (whole, target) => {
      if (target.startsWith('/')) return whole; // protocol-relative, not ours
      if (/^(?:en|assets|brand|fonts|media|data)(?:[/?#]|$)/.test(target)) return whole;
      // A file rather than a page (the data, a poster, the film): shared by both languages.
      const last = (target.split(/[?#]/)[0] ?? '').split('/').pop() ?? '';
      if (last.includes('.')) return whole;
      return `href="/en/${target}"`;
    });
  });

const canonical = (pathname) => ORIGIN + canonicalPath(pathname);

function pageFor(meta) {
  const L = meta.lang === 'en' ? 'en' : 'ar';
  const url = canonical(meta.path);
  const altUrl = canonical(meta.alt);
  let html = template;

  html = html.replace(/<html lang="[^"]*" dir="[^"]*">/, `<html lang="${L}" dir="${L === 'ar' ? 'rtl' : 'ltr'}">`);
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(meta.title[L])}</title>`);
  html = replaceContent(html, /(<meta name="description" content=")[^"]*(")/, meta.desc[L]);
  html = replaceContent(html, /(<link rel="canonical" href=")[^"]*(")/, url);
  html = replaceContent(html, /(<meta property="og:title" content=")[^"]*(")/, meta.title[L]);
  html = replaceContent(html, /(<meta property="og:description" content=")[^"]*(")/, meta.desc[L]);
  html = replaceContent(html, /(<meta property="og:url" content=")[^"]*(")/, url);
  html = replaceContent(html, /(<meta name="twitter:title" content=")[^"]*(")/, meta.title[L]);
  html = replaceContent(html, /(<meta name="twitter:description" content=")[^"]*(")/, meta.desc[L]);
  html = html.replace(/<meta property="og:locale" content="[^"]*" \/>/, `<meta property="og:locale" content="${L === 'ar' ? 'ar_EG' : 'en_US'}" />`);
  html = html.replace(
    /<meta property="og:site_name" content="[^"]*" \/>/,
    `<meta property="og:site_name" content="${L === 'ar' ? 'مسار' : 'Masar'}" />`,
  );
  html = html.replace(
    '</head>',
    `    <link rel="alternate" hreflang="ar" href="${esc(canonical(meta.lang === 'en' ? meta.alt : meta.path))}" />\n` +
      `    <link rel="alternate" hreflang="en" href="${esc(canonical(meta.lang === 'en' ? meta.path : meta.alt))}" />\n` +
      `    <link rel="alternate" hreflang="x-default" href="${esc(canonical(meta.lang === 'en' ? meta.alt : meta.path))}" />\n  </head>`,
  );
  const ld = jsonLdFor(meta, ORIGIN);
  if (ld) {
    // The JSON is escaped so a value can never close the script tag early.
    const json = JSON.stringify(ld).replace(/</g, '\\u003c');
    html = html.replace('</head>', `    <script type="application/ld+json">${json}</script>\n  </head>`);
  }
  if (!meta.index) {
    html = html.replace('</head>', '    <meta name="robots" content="noindex" />\n  </head>');
  }
  let body = render(meta.path);
  if (!html.includes('<div id="root"></div>')) throw new Error('template is missing #root');
  html = html.replace('<div id="root"></div>', `<div id="root">${body}</div>`);
  if (meta.lang === 'en') html = localizeLinks(html);
  return html;
}

for (const meta of ROUTES) {
  const html = pageFor(meta);
  const rel = meta.path === '/' || meta.path === '/en/' ? (meta.path === '/' ? 'index.html' : path.join('en', 'index.html')) : path.join(meta.path.slice(1), 'index.html');
  const file = path.join(root, 'dist', rel);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, html);
  console.log('prerendered', meta.path, '(' + meta.lang + ')');
}

// 404 page: Cloudflare serves dist/404.html for any path the site does not have
// (not_found_handling = "404-page" in wrangler.toml). It stays Arabic, with the
// language link in the header for an English reader.
{
  let html = template;
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc('الصفحة مش موجودة | مسار')}</title>`);
  html = replaceContent(html, /(<meta name="description" content=")[^"]*(")/, 'الصفحة اللي بتدوّر عليها مش موجودة في مسار. اتفرج على الدروس المتاحة وابدأ من الدرس الأول.');
  html = html.replace('</head>', '    <meta name="robots" content="noindex" />\n  </head>');
  const body = render('/404/');
  if (!html.includes('<div id="root"></div>')) throw new Error('template is missing #root');
  await writeFile(path.join(root, 'dist', '404.html'), html.replace('<div id="root"></div>', `<div id="root">${body}</div>`));
  console.log('prerendered 404.html');
}

// Both languages in one sitemap, each URL naming its counterpart, so Google treats the two
// as translations of one page rather than as duplicates.
const indexed = ROUTES.filter((meta) => meta.index);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${indexed
  .map((meta) => {
    const ar = canonical(meta.lang === 'en' ? meta.alt : meta.path);
    const en = canonical(meta.lang === 'en' ? meta.path : meta.alt);
    return (
      `  <url><loc>${canonical(meta.path)}</loc>` +
      `<xhtml:link rel="alternate" hreflang="ar" href="${ar}" />` +
      `<xhtml:link rel="alternate" hreflang="en" href="${en}" />` +
      `<xhtml:link rel="alternate" hreflang="x-default" href="${ar}" /></url>`
    );
  })
  .join('\n')}
</urlset>
`;
await writeFile(path.join(root, 'dist', 'sitemap.xml'), sitemap);
console.log('sitemap.xml written with', indexed.length, 'urls');

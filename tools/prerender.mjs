/**
 * Prerender step, runs after `vite build` and `vite build --ssr`.
 * Writes one static index.html per route (real server-rendered markup, unique
 * title/description/canonical/OG tags), plus sitemap.xml. The client still
 * mounts over the markup at runtime, so localStorage state (progress, lang,
 * theme) keeps working exactly as before.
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

function pageFor(meta) {
  const url = ORIGIN + canonicalPath(meta.path);
  let html = template;
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(meta.title.ar)}</title>`);
  html = replaceContent(html, /(<meta name="description" content=")[^"]*(")/, meta.desc.ar);
  html = replaceContent(html, /(<link rel="canonical" href=")[^"]*(")/, url);
  html = replaceContent(html, /(<meta property="og:title" content=")[^"]*(")/, meta.title.ar);
  html = replaceContent(html, /(<meta property="og:description" content=")[^"]*(")/, meta.desc.ar);
  html = replaceContent(html, /(<meta property="og:url" content=")[^"]*(")/, url);
  html = replaceContent(html, /(<meta name="twitter:title" content=")[^"]*(")/, meta.title.ar);
  html = replaceContent(html, /(<meta name="twitter:description" content=")[^"]*(")/, meta.desc.ar);
  const ld = jsonLdFor(meta, ORIGIN);
  if (ld) {
    // The JSON is escaped so a value can never close the script tag early.
    const json = JSON.stringify(ld).replace(/</g, '\\u003c');
    html = html.replace('</head>', `    <script type="application/ld+json">${json}</script>\n  </head>`);
  }
  if (!meta.index) {
    html = html.replace('</head>', '    <meta name="robots" content="noindex" />\n  </head>');
  }
  const body = render(meta.path);
  if (!html.includes('<div id="root"></div>')) throw new Error('template is missing #root');
  return html.replace('<div id="root"></div>', `<div id="root">${body}</div>`);
}

for (const meta of ROUTES) {
  const html = pageFor(meta);
  const rel = meta.path === '/' ? 'index.html' : path.join(meta.path.slice(1), 'index.html');
  const file = path.join(root, 'dist', rel);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, html);
  console.log('prerendered', meta.path);
}

// 404 page: Cloudflare serves dist/404.html for any path the site does not have
// (not_found_handling = "404-page" in wrangler.toml).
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

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${ROUTES.filter((meta) => meta.index)
  .map((meta) => `  <url><loc>${ORIGIN}${canonicalPath(meta.path)}</loc></url>`)
  .join('\n')}
</urlset>
`;
await writeFile(path.join(root, 'dist', 'sitemap.xml'), sitemap);
console.log('sitemap.xml written with', ROUTES.filter((meta) => meta.index).length, 'urls');

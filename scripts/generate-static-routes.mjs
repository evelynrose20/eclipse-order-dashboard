import { readFile, writeFile, mkdir } from 'node:fs/promises';

// The public pages receive route-specific metadata at build time. The member
// portal and 404 fallback must never inherit the public landing page's indexing.
const dist = new URL('../dist/', import.meta.url);
const source = await readFile(new URL('index.html', dist), 'utf8');
if (!/<script[^>]+src="\/assets\//.test(source)) {
  throw new Error('Expected root-relative bundled assets for GitHub Pages nested routes');
}

const origin = 'https://rosefires.com';
const basePath = '/eclipse-order-dashboard';
const pages = [
  {
    route: '/',
    title: 'Hydra | FFXIV Vampire Family Roleplay',
    description: 'Discover Hydra, a Final Fantasy XIV vampire family and roleplay community hidden in the mountains of Doma. Explore our lore, recruitment, and events.',
  },
];

function escapeHtml(value) {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}
function replaceTag(html, matcher, tag) {
  return matcher.test(html) ? html.replace(matcher, tag) : html.replace('</head>', `  ${tag}\n  </head>`);
}
function render({ title, description, canonical, indexable }) {
  let html = source;
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`);
  html = replaceTag(html, /<meta name="description"[^>]*>/, `<meta name="description" content="${escapeHtml(description)}" />`);
  html = replaceTag(html, /<meta name="robots"[^>]*>/, `<meta name="robots" content="${indexable ? 'index, follow' : 'noindex, nofollow'}" />`);
  html = replaceTag(html, /<link rel="canonical"[^>]*>/, canonical ? `<link rel="canonical" href="${escapeHtml(canonical)}" />` : '');
  html = replaceTag(html, /<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${escapeHtml(title)}" />`);
  html = replaceTag(html, /<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${escapeHtml(description)}" />`);
  html = replaceTag(html, /<meta property="og:url"[^>]*>/, canonical ? `<meta property="og:url" content="${escapeHtml(canonical)}" />` : '');
  html = replaceTag(html, /<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${escapeHtml(title)}" />`);
  html = replaceTag(html, /<meta name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${escapeHtml(description)}" />`);
  if (!indexable) html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '');
  return html;
}

for (const page of pages) {
  const canonical = `${origin}${basePath}${page.route === '/' ? '/' : page.route + '/'}`;
  const path = page.route === '/' ? 'index.html' : `${page.route.slice(1)}/index.html`;
  await mkdir(new URL(page.route === '/' ? './' : `${page.route.slice(1)}/`, dist), { recursive: true });
  await writeFile(new URL(path, dist), render({ ...page, canonical, indexable: true }));
}

const privateHtml = render({
  title: 'Hydra Member Portal',
  description: 'Private member access for Hydra.',
  canonical: '',
  indexable: false,
});
for (const route of ['portal', 'app']) {
  await mkdir(new URL(`${route}/`, dist), { recursive: true });
  await writeFile(new URL(`${route}/index.html`, dist), privateHtml);
}
await writeFile(new URL('404.html', dist), render({
  title: 'Page Not Found | Hydra',
  description: 'The requested Hydra page could not be found.',
  canonical: '',
  indexable: false,
}));

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(page => `  <url><loc>${origin}${basePath}${page.route === '/' ? '/' : page.route + '/'}</loc></url>`).join('\n')}\n</urlset>\n`;
await writeFile(new URL('sitemap.xml', dist), sitemap);

// GitHub Pages with a custom domain serves this repository at the domain root.
// Some upstream routing also exposes it at /eclipse-order-dashboard/. Publish
// a matching entry point and sitemap in both locations so the submitted sitemap
// URL does not 404 regardless of which public entry point is used.
const nested = new URL('eclipse-order-dashboard/', dist);
await mkdir(nested, { recursive: true });
await writeFile(new URL('index.html', nested), render({
  ...pages[0],
  canonical: origin + basePath + '/',
  indexable: true,
}));
await writeFile(new URL('sitemap.xml', nested), sitemap);

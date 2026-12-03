import { readFileSync, writeFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const root = new URL('../', import.meta.url);
const context = createContext({ window: {} });
for (const fixture of ['site-config', 'products', 'regions', 'artisans', 'journal']) {
  const url = new URL(`assets/js/data/${fixture}.js`, root);
  runInContext(readFileSync(url, 'utf8'), context, { filename: fixture });
}

const { config, products, regions, artisans, journal } = context.window.RG_DATA;
const origin = new URL(`https://${config.domain}`);
const routes = [
  '', 'about.html', 'artisans.html', 'authenticity.html', 'collections.html', 'contact.html',
  'custom-orders.html', 'faq.html', 'gift-sets.html', 'journal.html', 'our-story.html',
  'privacy.html', 'returns-exchange.html', 'shipping-policy.html', 'shop.html',
  'size-guide.html', 'terms.html'
];

const detailRoute = (page, key, value) => `${page}.html?${new URLSearchParams({ [key]: value })}`;
const categories = [...new Set(products.flatMap((product) => product.categories))].sort();
routes.push(
  ...products.map((product) => detailRoute('product', 'id', product.id)),
  ...categories.map((category) => detailRoute('category', 'cat', category)),
  ...[...regions.map((region) => region.id), 'mixed'].map((region) => detailRoute('region', 'region', region)),
  ...artisans.map((artisan) => detailRoute('artisan', 'id', artisan.id)),
  ...journal.map((post) => detailRoute('journal-post', 'id', post.id))
);

const entries = routes.map((route) => {
  const loc = new URL(route, origin).href.replace(/&/g, '&amp;');
  return `  <url><loc>${loc}</loc></url>`;
});
writeFileSync(new URL('sitemap.xml', root), [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...entries,
  '</urlset>',
  ''
].join('\n'));
writeFileSync(new URL('robots.txt', root), `User-agent: *\nSitemap: ${new URL('sitemap.xml', origin).href}\n`);

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const catalogPath = path.join(root, 'assets/js/data/products.js');
const source = fs.readFileSync(catalogPath, 'utf8');
const context = { window: {} };
vm.runInNewContext(source, context);
const products = context.window.RG_DATA.products;
const jobs = JSON.parse(fs.readFileSync(path.join(root, 'output/product-photo-sets-21-40/asset-index.json'), 'utf8'));
const reference = JSON.parse(fs.readFileSync(path.join(root, 'output/product-photo-sets-21-40/catalog-reference.json'), 'utf8'));
const labels = { front: 'Full front view', side: 'Side three-quarter view', detail: 'Material and craftsmanship detail', lifestyle: 'Worn or in natural use' };
const normalize = value => String(value || '').trim().toLowerCase();
const availableOnly = process.argv.includes('--available-photos');

for (const original of reference) {
  const product = products.find(item => item.id === original.id);
  assert.equal(product.slug, original.slug);
  const photos = ['front', 'side', 'detail', 'lifestyle'].map(shot => {
    const job = jobs.find(item => item.id === product.id && item.shot === shot);
    if (availableOnly && !job?.src) return null;
    assert.ok(job?.src && job?.card_src, `Missing ${shot} for ${product.name}`);
    assert.ok(fs.existsSync(path.join(root, job.src)), `Missing file: ${job.src}`);
    assert.ok(fs.existsSync(path.join(root, job.card_src)), `Missing card: ${job.card_src}`);
    return {
      src: job.src,
      card_src: job.card_src,
      image_width: job.width,
      image_height: job.height,
      alt: `${product.name} — ${labels[shot]} (${original.image.colour})`,
      caption: 'AI-generated product photograph',
      generated: true,
      colour: original.image.colour,
      role: shot
    };
  }).filter(Boolean);
  assert.ok(photos.some(photo => photo.role === 'front') && photos.some(photo => photo.role === 'lifestyle'));
  // Keep existing alternative-colour views accessible through the colour selector.
  const alternatives = product.images.filter(image => normalize(image.colour) !== normalize(original.image.colour));
  product.images = [...photos, ...alternatives];
}

const start = source.indexOf('window.RG_DATA.products = ');
assert.ok(start >= 0);
fs.writeFileSync(catalogPath, source.slice(0, start) + 'window.RG_DATA.products = ' + JSON.stringify(products, null, 1) + ';\n');
console.log(`Integrated ${availableOnly ? 'available' : '4'} generated photos for each of ${reference.length} products; preserved alternative colours.`);

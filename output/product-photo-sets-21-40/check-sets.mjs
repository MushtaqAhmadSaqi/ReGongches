import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const document = { addEventListener() {} };
const window = {
  addEventListener() {},
  localStorage: { getItem() { return null; } },
  RG: { data: { formatPKR: value => `PKR ${value}` } }
};
const context = vm.createContext({ window, document });
for (const filename of ['assets/js/data/products.js', 'assets/js/ui.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, filename), 'utf8'), context);
}
const products = window.RG_DATA.products;
const photos = products.slice(20, 40).flatMap(product => {
  const set = product.images.slice(0, 4);
  assert.equal(set.map(image => image.role).join(','), 'front,side,detail,lifestyle', product.name);
  assert.equal(new Set(set.map(image => image.colour)).size, 1, `${product.name}: same colour throughout`);
  for (const image of set) {
    assert.ok(fs.statSync(path.join(root, image.src)).size > 5000);
    assert.ok(fs.statSync(path.join(root, image.card_src)).size > 1000);
    assert.ok(image.image_width >= 1000);
  }
  const primary = set[0];
  const lifestyle = window.RG.ui.getCardLifestyleImage(product, primary);
  assert.equal(lifestyle.src, set[3].src, `${product.name}: correctly paired hover`);
  assert.equal(window.RG.ui.getCardLifestyleImage(product, { colour: 'unphotographed-colour' }), null);
  const markup = window.RG.ui.renderProductCard(product);
  assert.ok(markup.indexOf(primary.card_src) < markup.indexOf(lifestyle.card_src));
  assert.ok(markup.includes('class="rg-product-card__img-secondary"'));
  return set;
});
assert.equal(new Set(photos.map(image => image.src)).size, 80, '80 distinct photos');
const oldContext = { window: {} };
oldContext.window.RG_DATA = { products: JSON.parse(fs.readFileSync(path.join(root, 'output/product-photo-sets-21-40/catalog-before.json'), 'utf8')) };
assert.equal(JSON.stringify(products.filter((p, i) => i < 20 || i >= 40)), JSON.stringify(oldContext.window.RG_DATA.products.filter((p, i) => i < 20 || i >= 40)), 'Previously completed products and products after 40 remain unchanged');
const cleanOnly = { ...products[0], images: [products[0].images[0]] };
assert.ok(!window.RG.ui.renderProductCard(cleanOnly).includes('img-secondary'), 'No hover overlay without a lifestyle image');
console.log('PASS: 80 distinct files, same-colour photo sets, correct hover pairing, clean-only fallback, and remaining catalog unchanged.');

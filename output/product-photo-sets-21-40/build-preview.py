"""Build a local visual index of the delivered photo sets."""
import html
import json
from pathlib import Path

HERE = Path(__file__).parent
jobs = json.loads((HERE / 'asset-index.json').read_text(encoding='utf-8'))
escape = html.escape
labels = {'front': 'Front / full view', 'side': 'Side angle', 'detail': 'Craft detail', 'lifestyle': 'Worn / in use'}
sections = []
for product_id in range(21, 41):
    photos = [job for job in jobs if job['id'] == product_id and job.get('src')]
    figures = []
    for photo in photos:
        src = '../../' + photo['src']
        card = '../../' + photo['card_src']
        figures.append(f'<figure><a href="{escape(src)}"><img src="{escape(card)}" srcset="{escape(card)} 384w, {escape(src)} {photo["width"]}w" sizes="(max-width:600px) 45vw, 24vw" loading="lazy" width="{photo["width"]}" height="{photo["height"]}" alt="{escape(photo["name"])} — {labels[photo["shot"]]}"></a><figcaption>{labels[photo["shot"]]}</figcaption></figure>')
    sections.append(f'<section><h2><a href="../../product.html?id={product_id}">{product_id}. {escape(photos[0]["name"])}</a></h2><div class="photos">{"".join(figures)}</div></section>')
page = '''<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Products 21–40 photo sets</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#faf9f7;color:#182b31;font:16px/1.5 system-ui,sans-serif}main{max-width:1500px;margin:auto;padding:32px 24px}h1{font-size:clamp(28px,4vw,44px);margin:8px 0}header{padding-bottom:28px;border-bottom:1px solid #d9d9d5}h2{font-size:22px;font-weight:550;margin:0 0 18px}a{color:inherit;text-underline-offset:5px}section{padding:30px 0;border-bottom:1px solid #d9d9d5}.photos{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}figure{margin:0}img{display:block;width:100%;height:auto;aspect-ratio:4/5;object-fit:cover;background:#e7e4e0;border-radius:3px}figcaption{padding-top:10px}p{margin:8px 0;color:#4c5b5f}a:focus-visible{outline:3px solid #834417;outline-offset:4px}@media(max-width:600px){main{padding:24px 16px}.photos{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 12px}h2{font-size:20px}}
</style>
<main><header><a href="../../shop.html">Open storefront</a><h1>Products 21–40 photo sets</h1><p>Four matching views per item. Select a photo to open the full image, or a product name to open its gallery.</p><p>Generated with the built-in image tool. Photography references and exact prompts are saved in generation-manifest.json.</p></header>'''
(HERE / 'preview.html').write_text(page + ''.join(sections) + '</main></html>\n', encoding='utf-8')
print('Saved output/product-photo-sets-21-40/preview.html')

import json
from pathlib import Path
from PIL import Image, ImageOps, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
products = json.loads((Path(__file__).parent / 'catalog-reference.json').read_text(encoding='utf-8'))
sheet = Image.new('RGB', (1500, 1800), 'white')
draw = ImageDraw.Draw(sheet)
for index, product in enumerate(products):
    thumb = ImageOps.contain(Image.open(ROOT / product['image']['src']).convert('RGB'), (280, 390))
    x, y = (index % 5) * 300, (index // 5) * 450
    sheet.paste(thumb, (x + (300-thumb.width)//2, y))
    draw.text((x+8, y+396), f"{product['id']}. {product['name'][:34]}", fill='black')
    draw.text((x+8, y+416), product['image'].get('colour', ''), fill='black')
sheet.save(Path(__file__).parent / 'reference-contact-sheet.jpg')

"""Create review contact sheets without changing any generated photo."""
import json
from pathlib import Path
from PIL import Image, ImageOps, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).parent
jobs = json.loads((HERE / 'generation-manifest.json').read_text(encoding='utf-8'))
for start in range(21, 41, 5):
    sheet = Image.new('RGB', (1200, 2100), 'white')
    draw = ImageDraw.Draw(sheet)
    for row, product_id in enumerate(range(start, start + 5)):
        for column, shot in enumerate(('front', 'side', 'detail', 'lifestyle')):
            job = next(j for j in jobs if j['id'] == product_id and j['shot'] == shot)
            x, y = column * 300, row * 420
            if job.get('source'):
                photo = ImageOps.contain(Image.open(job['source']).convert('RGB'), (292, 380))
                sheet.paste(photo, (x+(300-photo.width)//2, y))
            draw.text((x+5, y+384), f"{product_id}. {job['name'][:28]}", fill='black')
            draw.text((x+5, y+401), shot if job.get('source') else f'{shot}: pending', fill='black')
    sheet.save(HERE / f'review-{start:02d}-{start+4:02d}.jpg', quality=92)

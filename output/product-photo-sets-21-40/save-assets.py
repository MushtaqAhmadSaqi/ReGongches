"""Copy generated photos into the storefront; make responsive WebP derivatives."""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
manifest_path = Path(__file__).parent / 'generation-manifest.json'
manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
for job in manifest:
    if not job.get('source'):
        continue
    directory = ROOT / 'assets' / 'img' / 'products' / job['slug']
    directory.mkdir(parents=True, exist_ok=True)
    destination = directory / f"{job['slug']}-photo-{job['shot']}-v{job.get('revision', 1)}.webp"
    if not destination.exists():
        with Image.open(job['source']) as original:
            photo = original.convert('RGB')
            photo.thumbnail((1280, 1600), Image.Resampling.LANCZOS)
            photo.save(destination, 'WEBP', quality=90, method=6)
    with Image.open(destination) as photo:
        job['width'], job['height'] = photo.size
        card = photo.copy()
        card.thumbnail((384, 480), Image.Resampling.LANCZOS)
        card_path = destination.with_name(destination.stem + '-card.webp')
        if not card_path.exists():
            card.save(card_path, 'WEBP', quality=85, method=6)
    job['src'] = destination.relative_to(ROOT).as_posix()
    job['card_src'] = card_path.relative_to(ROOT).as_posix()
manifest_path.with_name('asset-index.json').write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
print(f"Saved {sum(bool(job.get('src')) for job in manifest)} photos")

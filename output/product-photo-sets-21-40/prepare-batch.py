import json
from pathlib import Path

HERE = Path(__file__).parent
manifest_path = HERE / 'generation-manifest.json'
jobs = json.loads(manifest_path.read_text(encoding='utf-8'))
references = json.loads((HERE / 'catalog-reference.json').read_text(encoding='utf-8'))
receipts = HERE / 'receipts'
receipts.mkdir(exist_ok=True)
for receipt in receipts.glob('*.json'):
    completed = json.loads(receipt.read_text(encoding='utf-8'))
    next(j for j in jobs if j['id'] == completed['id'] and j['shot'] == completed['shot']).update(completed)
base = 'ONE standalone premium ecommerce commercial photograph, portrait 4:5. Exact same item as the reference; preserve silhouette, colors, embroidery layout, weave, hardware, dimensions and piece count. Light warm-gray studio backdrop, large soft daylight key upper left, neutral white balance, realistic shadows and sharp tactile texture. Natural colors and anatomy. No distortion, collage, borders, watermarks, text, letters, labels, branding or logos.'
uses = [
 'Adult Pakistani woman wearing the small red/gold fabric necklace on a plain ivory blouse, relaxed waist-up portrait, medallion clearly visible at realistic 5.5cm scale.',
 'Adult person comfortably seated on a simple warm-gray sofa with BOTH matching embroidered cushions, cushions prominent and whole, sparse neutral room.',
 'Adult person naturally placing a plain cup on a light wood table laid with the SAME runner; full pattern and fringe clearly visible, quiet neutral dining room.',
 'Adult person receiving the SAME open green gift box, exact cream cap, folded ivory stole, ivory pouch and carved brown box visible; unbranded packaging, natural hands, quiet neutral room.',
 'Adult person opening the SAME kraft box at a plain table, exact red/gold purse and necklace plus blank ivory card visible at realistic small 16cm scale, natural hands.',
 'Adult person seated in a quiet warm-gray room beside the SAME tapestry hung at 60x90cm scale, whole patterned tapestry, hanging rod and tassels clearly visible.',
 'Adult person wearing BOTH charcoal mittens with a plain ivory sweater, hands naturally together at waist, thumbs and ribbed cuffs visible, relaxed waist-up portrait.',
 'Adult Pakistani man in plain ivory kurta wearing same charcoal pakol comfortably fitted, relaxed chest-up portrait.',
 'Adult Pakistani man in plain charcoal kurta wearing same ivory quilted cap comfortably fitted, relaxed chest-up portrait.',
 'Adult Pakistani woman wearing same rust patterned ear-warmer over both ears, twist at front, plain ivory sweater, relaxed chest-up portrait.',
 'Adult Pakistani woman in plain ivory clothing wearing same indigo checked shawl loosely around shoulders, checks and fringe visible, relaxed knee-up view.',
 'Adult Pakistani man in plain charcoal sweater wearing same oatmeal herringbone scarf loosely around neck, both fringed ends visible, relaxed waist-up view.',
 'Adult Pakistani woman in plain charcoal clothes wearing same cream/rust striped stole loosely around shoulders, stripes and fringe visible, relaxed knee-up view.',
 'Adult Pakistani woman wearing same slate cape over plain ivory clothes, naturally walking, full-length view showing flowing sides and cream piping.',
 'Adult Pakistani man wearing same olive quilted jacket over plain ivory shirt and dark trousers, relaxed knee-up view showing buttons and both pockets.',
 'Adult Pakistani man wearing same walnut double-breasted waistcoat over ivory kurta, relaxed knee-up view showing both button columns and lower pockets.',
 'Adult Pakistani man wearing same indigo embroidered kurta over ivory trousers, relaxed full-length portrait, same neckline and cuffs visible.',
 'Adult Pakistani woman wearing same brick-red embroidered kameez over cream trousers, relaxed full-length portrait showing same neckline, cuffs and hem.',
 'Adult Pakistani woman wearing same plum embroidered tunic over neutral trousers, relaxed full-length portrait showing neckline, cuffs and hem.',
 'Adult Pakistani woman wearing same charcoal/cream bag crossbody over plain ivory clothes, strap naturally across torso and bag at hip, relaxed knee-up view with full bag visible.'
]
details = ['red/gold embroidered pendant and adjacent beads','geometric cushion embroidery and edge seam','woven diamond border and fringe attachment','ivory textile border, cap wool and box craftsmanship with exact contents','red/gold purse embroidery, zipper and nearby necklace','central geometric needlework and tassel attachment','stockinette stitches, thumb seam and ribbed cuff','rolled brim and gathered wool crown','diagonal cotton quilting and cap band seam','twisted center and cream geometric knit stitches','indigo windowpane weave and fringe','oatmeal herringbone weave and fringe','rust striped cotton weave and knotted fringe','slate wool edge and narrow cream piping','olive quilting, brown button and pocket seam','walnut wool, double-breasted button and pocket seam','ivory embroidered neckline on indigo cotton','gold embroidered neckline on brick-red cotton','gold floral embroidery on plum cotton','cream diamond woven flap, charcoal wool and strap join']
for job in jobs:
    p = next(p for p in references if p['id'] == job['id'])
    if not job.get('prompt'):
        if job['shot'] == 'front':
            shot = 'Clean full front view of whole item centered with comfortable margins. Garments on invisible ghost form, textiles on invisible support, accessories on matching plain surface. No person, visible mannequin, hanger, furniture or props.'
        elif job['shot'] == 'side':
            shot = 'Full side three-quarter view from about 45 degrees, visibly different angle showing depth, edge construction and drape. Entire product visible. Preserve front pattern and closures, do not invent unseen decoration. Textiles may be loosely folded to show thickness. Sets keep every reference piece. No person, visible mannequin, hanger or props.'
        elif job['shot'] == 'detail':
            shot = 'Premium macro close-up of the '+details[job['id']-21]+'. Preserve exact reference pattern and material; show sharp real fibers, stitches and hardware with gentle depth falloff. No hands, tools or props.'
        else:
            shot = 'Aspirational but believable lifestyle photo. '+uses[job['id']-21]+' Natural expression, comfortable fit, realistic anatomy and scale, no stiff pose or heavy retouching. Same soft daylight and warm-gray palette as clean shot.'
        gift = ' Gift contents must match exactly. Product 24 includes a cream rolled-brim wool cap, folded ivory stole, ivory pouch and carved brown box; NO mittens or gloves. Remove all branding from gift boxes and leave cards blank.' if job['id'] in (24,25) else ''
        job['prompt'] = base+' Subject: '+p['name']+' in '+p['image']['colour']+'. '+shot+gift
manifest_path.write_text(json.dumps(jobs, indent=2, ensure_ascii=False)+'\n', encoding='utf-8')
pending = [j for j in jobs if not j.get('source')]
pending.sort(key=lambda j: (['front','lifestyle','side','detail'].index(j['shot']), j['id']))
batch = []
for j in pending[:4]:
    p = next(p for p in references if p['id'] == j['id'])
    front = next(x for x in jobs if x['id'] == j['id'] and x['shot'] == 'front')
    reference = str(HERE.parents[1] / p['image']['src']) if j['shot']=='front' else front.get('source')
    if reference:
        batch.append(dict(j, reference=reference))
(HERE / 'batch-tasks.json').write_text(json.dumps(batch, ensure_ascii=False), encoding='utf-8')
print(f"Complete: {sum(bool(j.get('source')) for j in jobs)}/80; next batch: {[(j['id'],j['shot']) for j in batch]}")

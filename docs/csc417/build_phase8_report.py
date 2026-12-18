from pathlib import Path
from docx import Document
from docx.shared import Inches, Pt
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn

ROOT = Path(__file__).parent
E = ROOT / 'evidence/2026-12-17/report'
OUT = ROOT / 'CSC417-Phase-8-Final-Verification-2026-12-17.docx'
d = Document()
s = d.sections[0]
s.top_margin = s.bottom_margin = s.left_margin = s.right_margin = Inches(0.85)
for name in ['Normal','Title','Heading 1','Heading 2']:
    st=d.styles[name]; st.font.name='Times New Roman'; st.font.color.rgb=None
d.styles['Normal'].font.size=Pt(10.5)
d.styles['Normal'].paragraph_format.space_after=Pt(5)
d.styles['Title'].font.size=Pt(18)
d.styles['Heading 1'].font.size=Pt(14)
d.styles['Heading 2'].font.size=Pt(11)
for border in d.styles['Title'].element.xpath('./w:pPr/w:pBdr/w:bottom'):
    border.set(qn('w:val'),'nil')

def p(t=''): d.add_paragraph(t)
def h(t): d.add_heading(t,level=1)
def shot(name,caption,width=6.7):
    f=E/name
    if not f.exists(): return
    x=d.add_paragraph(); x.alignment=WD_ALIGN_PARAGRAPH.CENTER
    x.add_run().add_picture(str(f),width=Inches(width))
    c=d.add_paragraph(caption); c.style='Caption'
def item(t): d.add_paragraph(t,style='List Bullet')

d.add_heading('CSC417 E-Commerce & Digital Marketing',0)
p('Phase 8 final verification and screenshot handoff')
p('ReGongches | 17 December 2026, Pakistan Standard Time')
p('This report records live screens captured during the verification pass. It distinguishes observed results from drafts and unavailable proof. No paid campaign was launched and no spending was incurred. Browser captures show page content; for grading that requires the address bar and system clock in one frame, save a full-window screenshot of each listed screen.')

h('Phase checklist')
t=d.add_table(rows=1,cols=3); t.alignment=WD_TABLE_ALIGNMENT.CENTER; t.style='Table Grid'
for c,v in zip(t.rows[0].cells,['Phase','Status','Evidence or remaining gap']): c.text=v
rows=[
('1–4','Owner reported complete; partly reverified','50 published products, 20 active plugins, home/shop/product and comparison screens. Checkout Thank You and fifth product image were not verified.'),
('5','Partly verified','Product Yoast SEO and readability Good; sitemap Success (80 discovered pages); Site Kit lab speed. Homepage Yoast analysis still has theme-content limitations; separate PageSpeed URL returned an error.'),
('6','Drafts and connection verified','Site Kit Analytics connected and gathering data. Three MailPoet content drafts remain unsent during subscription review.'),
('7','Draft work verified','Unpaid Google Ads draft and seven-day social calendar prepared. No social accounts or queued posts verified.'),
('8','Evidence compiled','This report contains dated screenshots and a precise follow-up list.')]
for row in rows:
    for c,v in zip(t.add_row().cells,row): c.text=v

h('1. Home page: desktop and mobile')
p('Desktop and 390 × 844 mobile views were captured at https://regongches.store/.')
shot('home-desktop.jpg','Figure 1. Desktop home page, 17 December 2026.')
shot('home-mobile.jpg','Figure 2. Mobile home page, 17 December 2026.',2.9)

h('2. Shop, filters, and search')
p('The shop screen shows the product-filter sidebar and header search. A completed WOOF filter interaction and FiboSearch suggestion result were not captured; save those separate interaction screenshots if required by the rubric.')
shot('shop.jpg','Figure 3. Shop page with filters and search, https://regongches.store/shop/.')

h('3. Single product')
p('The flagship Undyed Hand-Woven Sheep Wool Shawl was verified at PKR 4,200 with SKU RG-SHL-007. The storefront has Origin & Provenance and a WhatsApp button. The screen below shows the gallery, but only four accurate theme illustrations were verified. A fifth packaging view, and one frame showing all requested detail sections together, remain outstanding.')
shot('product.jpg','Figure 4. Flagship product storefront and gallery, 17 December 2026.')

h('4. Cart and test checkout')
p('No current cart or Thank You screenshot was captured in this pass. The owner reported phases 1–4 complete, but this report cannot certify a test order. Save dated full-window captures of the cart and a genuine test checkout Thank You page when available. Do not submit a paid order for this demo.')

h('5. Product and plugin counts')
p('WordPress admin showed 50 published products and 20 active plugins on 17 December 2026.')
shot('products-admin.jpg','Figure 5. WooCommerce product list and published count.')
shot('plugins-admin.jpg','Figure 6. WordPress installed plugins and active count.')

h('6. Competitor comparison')
p('A public competitor comparison page was present.')
shot('competitor.jpg','Figure 7. ReGongches competitor comparison page.')

h('7. Yoast, sitemap, and speed')
p('The homepage metadata was saved, but theme-rendered content leaves Yoast content-analysis warnings. The flagship product editor reported SEO Good and Readability Good. Earlier “before” screens were viewed during work but were not saved into this evidence folder; do not treat the current screens as before states.')
shot('yoast-home-after.jpg','Figure 8. Homepage Yoast after metadata changes.')
shot('yoast-product-after.jpg','Figure 9. Flagship editor after SEO changes.')
p('Search Console reported sitemap_index.xml Success with 80 discovered pages. Site Kit speed lab showed mobile LCP 2.6 s, CLS 0.034, TBT 40 ms; desktop LCP 0.5 s, CLS 0.004, TBT 20 ms. These are lab snapshots, not field Core Web Vitals or overall PageSpeed scores. A separate PageSpeed Insights URL test returned an unable-to-resolve error.')
shot('search-console.jpg','Figure 10. Search Console submitted sitemap status.')
shot('speed-mobile-lab.jpg','Figure 11. Site Kit mobile lab metrics.')
shot('speed-desktop-lab.jpg','Figure 12. Site Kit desktop lab metrics.')

h('8. Google Ads preview')
p('Search ad creative is saved as an unpaid draft. The preview inherits a wrong account phone asset; correct it before any future publication. The PKR 1,000 daily budget was a mock draft setting only. No billing details or spending were used.')
shot('google-ads-draft-preview.jpg','Figure 13. Google Ads draft preview; not a live campaign.')

h('9. MailPoet campaign')
p('Three newsletter content drafts were saved. MailPoet says the subscription is under review, so contact-list sending is paused. No sent email, delivery, open, or click statistics exist for this work. The draft footer still asks for a genuine postal address, which must be supplied before sending.')
shot('mailpoet-draft.jpg','Figure 14. MailPoet wool-care draft in editor; unsent.')

h('10. Linked social accounts and seven-day calendar')
p('The seven-day content calendar is prepared in SOCIAL-CALENDAR-DRAFT.md. Buffer login and linked Instagram/Facebook/TikTok accounts were not verified, and no queue or scheduled-post screenshots are available. The calendar is a draft; any boost is excluded by the zero-spend instruction.')

h('11. GA4 and Site Kit dashboard')
p('Site Kit reports Analytics connected and gathering data. Users, traffic acquisition, top pages/products, and page_view/view_item receipts were not populated or independently verified during this pass.')
shot('sitekit.jpg','Figure 15. Site Kit dashboard while Analytics gathers data.')

h('Dated screenshot handoff checklist')
for x in [
'☑ Home desktop and mobile: Figures 1–2.',
'◩ Shop filters and search: Figure 3; capture an applied WOOF filter and FiboSearch suggestions.',
'◩ Single product: Figure 4; capture price, SKU, Origin Card, Size Chart, WhatsApp, and a genuine fifth image when available.',
'☐ Cart and genuine test checkout Thank You page.',
'☑ Admin 50 published products and 20 active plugins: Figures 5–6.',
'☑ Competitor comparison page: Figure 7.',
'◩ Yoast after, Search Console, speed lab: Figures 8–12; preserve earlier before captures and obtain a direct PageSpeed result if service resolves.',
'☑ Google Ads unpaid draft preview: Figure 13.',
'◩ MailPoet draft: Figure 14; sent campaign and stats unavailable.',
'◩ Seven-day social calendar prepared; linked-account and scheduled queue captures unavailable.',
'◩ Site Kit gathering-data screen: Figure 15; populated GA4 reports unavailable.'
]: item(x)

d.save(OUT)
print(OUT)

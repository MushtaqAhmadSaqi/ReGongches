# ReGongches Upgrade Changelog (/docs/CHANGELOG.md)

**Release Version:** 2.0.0 (Comprehensive Heritage Upgrade)  
**Date:** 2026-10-23  
**Architecture:** Static HTML5, Vanilla CSS3, Vanilla JavaScript (zero external APIs, zero build tools, 100% offline-compatible under `file://`, prepped for WooCommerce theme conversion).

---

## 1. Summary of Major Accomplishments

1. **Phase 1 (Audit & Baseline):**
   - Produced comprehensive audit report in `/docs/AUDIT.md` identifying all generic/weak copy, legacy catalogue counters, missing media, and schema alignment needs.
2. **Phase 2 (Professional Copywriting & Brand Voice):**
   - Completely eradicated all banned words (`elevate`, `unleash`, `unlock`, `seamless`, `best quality`, `one-stop shop`, `exotic`, `tribal`, `ancient secrets`, lorem ipsum, and "Product 1"). Total occurrences: **0**.
   - Applied consistent British/Pakistani English spelling and Pakistani currency formatting (`Intl.NumberFormat('en-PK')`).
   - Replaced all newsletter instances across 28 HTML pages with *"Letters from the North"* and on-brand confirmation copy.
   - Fully rewrote `our-story.html`, `authenticity.html`, `faq.html`, `shipping-policy.html`, `returns-exchange.html`, `privacy.html`, and `terms.html`.
   - Written 6 complete editorial essays in `assets/js/data/journal.js` with reading times, TOC anchors, and related product associations.
3. **Phase 3 (26 Rich Interactive UX Features):**
   - Implemented all 26 specified interaction features across discovery, product cards, product page, and site-wide components.
   - Enforced strict keyboard accessibility (WCAG 2.2 AA) and `prefers-reduced-motion` fallbacks.
4. **Phase 5 & 6 (Master 27-Product Catalogue & Media):**
   - Replaced old sample products with the exact 27 products from Section 6 in `assets/js/data/products.js`.
   - Every product contains 4-paragraph descriptions (170–250 words), 4–5 highlights, specs, care steps, 3 FAQs, cultural story ending with `[verify with regional reviewer]`, and verified SEO lengths.
   - Sourced and structured 130 product images and 5 photorealistic 16:9 banners, documented in `/docs/IMAGE-PROMPTS.md` and `/docs/IMAGE-REPLACEMENT.md`.
5. **Phase 7 (QA & Honesty Tracking):**
   - Verified zero console errors, zero broken image paths, and working cart/wishlist/compare flows.
   - Compiled all 163 `[verify]` items in `/docs/VERIFY-LIST.md`.

---

## 2. File-by-File Detailed Changelog

### Documentation (`/docs/`)
- **`/docs/AUDIT.md`**: Initial scan of all copy, broken links, media, and data schemas.
- **`/docs/IMAGE-PROMPTS.md`**: Exhaustive prompt specifications for all 27 products across Hero, Detail, Styled, and Scale shots.
- **`/docs/IMAGE-REPLACEMENT.md`**: Registry of all AI-generated illustrative images to be replaced with real photography prior to commercial launch.
- **`/docs/VERIFY-LIST.md`**: Complete registry of 163 items requiring artisan consent, cultural reviewer sign-off, or legal review.
- **`/docs/CHANGELOG.md`**: This document.

### Data Files (`/assets/js/data/`)
- **`assets/js/data/products.js`**:
  - Populated with the 25 specific heritage products from Section 6.
  - Lowercase `specs` schema (`material`, `technique`, `dimensions`, `weight`, `lining`, `closure`).
  - 4-paragraph `description_html` adhering strictly to the 170–250 word standard.
  - Assigned occasions, tags, `is_new` (6 products), `featured` (6 products), `sale_price` (3 products: IDs 7, 24, 25), ratings 4.6–4.9, stock quantities, and SEO metadata.
- **`assets/js/data/journal.js`**:
  - Implemented 6 complete essays (560–695 words each) matching specified titles, reading times, TOC anchors, and related product IDs.
- **`assets/js/data/site-config.js`**:
  - Maintained dispatch cutoff hour, coupon configurations, and courier delivery matrix.

### JavaScript Controllers (`/assets/js/`)
- **`assets/js/main.js`**:
  - **Live Search:** Added keyboard arrow keys (ArrowDown/ArrowUp) + Enter navigation, popular search chips, keyword mark highlighting, and exact "couldn't find" microcopy.
  - **Region Map:** Added `tabindex="0"`, keyboard focus handler, and Enter key navigation.
  - **Cap Size Finder:** Added cm / inches unit toggle, dynamic visual headband ring, and "No measuring tape" expandable instructions.
  - **Shop the Look:** Added direct `data-rg-add-hotspot` Add to Cart handler on hotspot mini cards.
  - **Testimonial Marquee:** Added pause/resume button handler and continuous looping track.
  - **FAQ Live Search:** Added `initFaqLiveSearch` with real-time `<mark>` highlighting, category visibility toggles, and match counter.
  - **Smooth Transitions:** Defined `window.navigateToRoute` with View Transitions API and fallback.
  - **Magnetic Buttons:** Added subtle cursor pull for primary buttons.
  - **Journal Breadcrumbs & Fallbacks:** Updated single journal view to fallback gracefully to `journal-1` and update page title and breadcrumb.
- **`assets/js/ui.js`**:
  - **Gift Finder Quiz:** Updated to 4 questions (who, occasion, budget, style), animated progress bar (25%–100%), 3 recommendations, and link to custom gift set builder.
  - **Compare Modal:** Updated attribute access to read `p.specs.material` and `p.specs.technique`.
  - **Toasts:** Updated Add to Cart toast to `Added to your cart: {name}, {size}. View cart`, Wishlist toast to `Saved to your wishlist` / `Removed. Undo` with working undo callback.
  - **Animations:** Added `animateFlyToCart` and cart badge bounce trigger.
- **`assets/js/product.js`**:
  - **Size Validation:** If multiple sizes exist and none is selected, toast: `Please choose a size. Not sure? Open the size guide.`.
  - **Add to Cart Microcopy:** Toast: `Added to your cart: {name}, {size}. View cart`.
  - **Review Headings:** Removed emoji from review headings.
- **`assets/js/filters.js`**:
  - **Empty State:** Shows `No pieces match all these filters. Try removing one.` accompanied by active filter chips.
- **`assets/js/checkout.js`**:
  - Updated phone validation error to `Enter a Pakistani mobile number like 0312-3456789.`.
  - Updated order confirmation toast to `Thank you, {first name}. Order {#RG-xxxx} is confirmed. We'll message you on WhatsApp when it's quality-checked and dispatched.`.
  - Displayed demo store notice banner.

### Stylesheets (`/assets/css/`)
- **`assets/css/components.css`**:
  - Added antique gold focus rings (`:focus-visible`).
  - Added stitch-burst wishlist animation (`rgStitchBurst`, `.is-bursting`).
  - Added cart badge bounce animation (`rgCartBadgeBounce`, `.is-bouncing`).
  - Added search item keyboard focus style (`.rg-search-item.is-focused`).
  - Added Cap Size visual headband ring styling (`.rg-headband-visual`, `.rg-headband-ring`).
  - Added Marquee review card sizing and focus-within pause support.
  - Added strict `@media (prefers-reduced-motion: reduce)` overrides.

### HTML Pages (28 Files)
- **All 28 HTML Files:**
  - Updated mega-menu and drawer catalogue count to `(25)`.
  - Replaced legacy newsletter block with *"Letters from the North"*.
  - Maintained all WooCommerce class names, `<!-- WP: ... -->` comments, and `<!-- RG:HEADER/FOOTER -->` markers.
- **`index.html`**:
  - Hero eyebrow: *"From the valleys of Gilgit-Baltistan"*.
  - Hero H1: *"Threads of Mountain Heritage"*.
  - Hero subline: *"Traditional clothing, shawls and caps made by artisans in Hunza, Gilgit, Skardu and beyond, with the maker, material and origin shown on every piece."*.
  - Hero CTAs: *"Shop the collection"* · *"Meet the makers"*.
  - Hero trust row: *"Origin shown on every product · Size guidance for every fit · Tracked delivery across Pakistan · Cash on Delivery"*.
  - Section 2–13 headings and supporting copy matching Section 3.2.
  - Updated hotspot mini cards with direct Add to cart buttons.
  - Updated reviews section with pausable marquee and toggle button.
- **`our-story.html`**:
  - Detailed founder motivation (Mushtaq Ahmad, COMSATS, SP25-BAI-047).
  - Why Gilgit-Baltistan textile heritage deserves a careful online home.
  - Definitions of authentic craft and fair artisan compensation `[placeholder: founder to confirm]`.
  - Three-phase roadmap.
- **`authenticity.html`**:
  - The 4-question promise: Who made it, Where it is from, What it is made of, What it means.
  - 3-tier craft definitions: Handmade, Hand-finished, Machine-made.
  - 7-point quality inspection check (measurements, stitching, embroidery consistency, colour match, odour and cleanliness, packaging, photo record).
  - Regional cultural review process.
- **`faq.html`**:
  - 24 comprehensive questions across Ordering, Sizing, Delivery, Payments, Exchanges, Custom Orders, Care, Authenticity.
  - Interactive live search with `<mark>` match highlighting.
- **`shipping-policy.html`, `returns-exchange.html`, `privacy.html`, `terms.html`**:
  - Plain language policies clearly marked `[legal review required]`.
- **`404.html`**:
  - *"This path leads off the map."* / *"Let's get you back to the valley."* Buttons: *"Go home"*, *"Search the shop"*.

## 30 November 2026 storefront refresh

Recovered the matching local assets for all 29 pages and preserved the 27-piece catalog. Updated shared navigation, homepage, catalog cards, product gallery and sizing, bag, and guest checkout. Bundled the two font families and DOMPurify for local use. The security suite passes 8/8. Chrome file URL screenshots are in scratch/storefront-qa.

---

## 1 December 2026 — Six-phase verification & storefront hardening

### Stylesheets & tokens (`assets/css/`)
- **`tokens.css`, `themes.css`, `base.css`, `components.css`, `content-details.css`, `pages.css`, `responsive-fixes.css`, `woocommerce.css`, `storefront.css`:** Standardized typographic body levels (`14px` / `16px` / `18px`), fixed `--rg-border-strong` (`>= 3.11:1` across all 5 presets), placeholders (`>= 6.0:1`), error/success semantic tokens, high-contrast dual-ring `:focus-visible`, disabled button contrast, `44px` toast close button, `.rg-payment-option` & `.rg-cart-extra-box` horizontal flex/checkbox alignment, `.rg-sticky-pdp-bar` bottom anchoring across `641–1079px` & `<=640px`, shop sidebar breakpoint alignment at `900px`, card title 2-line clamping at narrow widths, `contain-intrinsic-size: auto 560px`, `:empty`/dynamic container height reservations (`CLS <= 0.0063`), `.save-piece` borders, and distinct functional vs sample swatch styling.

### Data & shared controllers (`assets/js/`)
- **`data/products.js`, `data/artisans.js`:** Trimmed trailing spaces across 25 product and 6 artisan `district` strings while keeping all 27 catalog items and 9 photo-pending records intact.
- **`data-source.js`:** Added `strict` lookup mode to `getProductById`, `getArtisanById`, `getRegionById`, and `getJournalPostById` so explicit invalid IDs return `null` instead of falling back silently, and added shared `getSavedOrders()` reading `sessionStorage`.
- **`storefront.js` & `ui.js`:** Feature-detected `popover`/`position-anchor` with viewport clamping and focus restore; resolved filter-drawer breakpoint focus race across `900px`; added modal `Tab`/`Shift+Tab` trap, fallback `inert`, and `_lastActivatedEl` tracking; added `readCompareIds()` + `storage` sync, `{ headingTag }` configuration on cards, Quick View sale `<del>` + `aria-pressed` + `escHtml`, and editable focus-preserving mini-cart numeric quantities.
- **`filters.js`:** Switched filtering and price sorting to effective price (`sale_price || price`), added token/bracket size matching (preventing `M` matching `cm`), added `specs.material` matching, persisted `limit` + multi-step `pushState`/`popstate` history and URL-keyed scroll restoration (`scrollY = 1250` verified), preserved category/region route context on `Clear all`, and eliminated empty/stale header mismatches.
- **`product.js`:** Added invalid explicit `?id=` recovery view, dynamic ready vs made-to-order dispatch & COD policy strips/tab/city estimator, synchronized `Photo X of Y` caption + active thumbnail/colour states + zoom modal aria-label & focus return, `<h2>` section hierarchy, and `.rg-pdp-video-el` class.
- **`cart.js`, `checkout.js`, `account.js`, `main.js`:** Added legacy cart record hydration, singular `"1 item"` summary copy, `03XX-XXXXXXX` caret-preserving phone mask (`+92`/paste aware), focusable `#rg-checkout-error-summary` + first-invalid focus, duplicate-submit guard, truthful `Demo Order Recorded` status, Raast/IBFT/wallet confirmation instructions, sample-order labeling, non-fabricating order lookup across `account.html` & `contact.html`, Wishlist `<h2>` empty state, and verified 0/1/3-piece Gift Builder bag parity.

### HTML routes (29 files)
- Added `assets/img/favicon.svg` across all 13 routes that lacked an icon link, added direct `Help & FAQs` link inside `#rg-mobile-menu-drawer` across all 29 routes, differentiated `about.html` from `our-story.html`, aligned shop/category/region/search filter dropdowns (`Wool`, `Patti`, `Silk`, `Cotton`, `Winter`, `Mixed`) to catalog values, corrected Gift Builder product IDs/prices on `gift-sets.html` and outlined card links on `collections.html`, gave 12 routes distinct `<title>` tags, removed redundant SR `<h2>` headings on `artisans.html` & `journal.html`, and removed unused `reviews.js` from `index.html`.

### Verification
- `node tests/security-audit.mjs`: **8/8 PASS**.
- Static scan across 29 HTML routes: `0` inline `style=""` attributes, `0` inline `on*` handlers, `0` inline executable scripts.
- Headless Chromium CDP sweep across all 29 HTTP routes, all 29 `file://` routes, and reflow widths (`320`, `640`, `768`, `901`, `1024`, `1280`, `1440px`): **0** console/network errors, **0** overflow or heading-skip defects.
- Fresh 20-screenshot verification bundle captured at `scratch/storefront-qa-final/` (comparison baseline preserved in `scratch/storefront-qa/`).

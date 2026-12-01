# ReGongches storefront upgrade handoff for Gemini

30 November 2026 · Workspace: `D:\Ecom\regongches-rebuilt`

Paste this document into Gemini Hydrogen with the storefront folder open. Implement the six phases below. Work through them in order, edit the project directly, and verify each phase before reporting completion. Keep the static storefront and its current data model. Use local browser checks and the bundled security suite throughout.

## Current state and scope

Use the selected workspace above. The neighboring `D:\E-comerence` is a different checkout. Revision `05b7c7f` in that checkout supplied the matching assets for the selected folder. Older audit and changelog entries describe a prior revision and give inconsistent totals. This workspace has **29 root HTML routes**, including `404.html`, and **27 catalog records** in `assets/js/data/products.js`. Preserve them all. Nine records were recovered without product photos. Keep truthful placeholders until matching approved photographs are supplied.

The previous pass introduced a shared header, visible focus styles, native dialogs and a mobile filter sheet, a photo-led homepage, styled catalog cards, inline checkout errors, and local fonts. It removed the six hidden homepage sections and inline route styles. It added an offline DOMPurify-backed renderer. A fresh run of `node tests/security-audit.mjs` passed **8/8** while preparing this handoff. Twenty prior screenshots exist in `scratch/storefront-qa`, covering opening and scrolled views for five routes at 1440 × 900 and 390 × 844. They are comparison evidence. Capture a fresh set after implementation. Full WCAG AA conformance and production Core Web Vitals remain unverified.

### Contracts for every phase

- Keep `window.RG_DATA`, local assets, script order, and direct `file://` operation. Serve and test the same files over HTTP. Keep stylesheet, script, and font paths local. Keep `script-src 'self'`, aligned meta and hosting CSP, and the shared sanitizing renderer in `assets/js/data-source.js`. Use text nodes for plain data and sanitized fragments for intentional markup.
- Preserve `ul.products > li.product`, `.woocommerce-product-gallery`, `.site-header`, `.site-footer`, WordPress integration comments, query parameters, and durable cart and wishlist data. Keep changes compatible with older stored records. Do not reset anyone’s bag or silently substitute a different product.
- Keep Pakistani delivery and payment options from current configured policy, including Leopards Courier, TCS Express, Pakistan Post, COD eligibility, and Raast or bank transfer. Treat checkout, newsletter, tracking, and account as local prototype flows unless actual backend integration is present. Use truthful success and error copy. Preserve existing privacy safeguards and sample data labeling.
- Use real, supplied photographs and verified product facts. Preserve any illustrative-photo disclosure or provenance verification notes. Make no new stock, delivery, cultural, or review claims without data. Keep scratch files and crash logs outside production deployment artifacts.

## Phase 1 — Verify the baseline and prioritize fixes

**Status:** Historical baseline and initial browser pass exist. A fresh interactive and accessibility baseline is still needed.

1. Read `docs/AUDIT.md`, `docs/CHANGELOG.md`, `docs/VERIFY-LIST.md`, `_headers`, `.htaccess`, and `tests/security-audit.mjs`. Inspect every route and the code for its normal entry points. Count scripts, headings, broken local references, missing product photographs, duplicate IDs, and unlabelled controls. Record exact file and line for each verified defect. Separate source findings from browser observations.
2. Capture the five flagship routes at both target sizes with both empty and populated transaction states where relevant. Add 320px and 768px for reflow and breakpoint checks. Use a fresh browser context for empty-state tests and seed populated state through the storefront UI. Record page errors, failed local resources, overflow and keyboard failures. Review representative editorial, policy, account and error pages as well.
3. Score visual hierarchy, navigation, typography, contrast, discovery, product detail, cart and checkout, and performance and accessibility out of 10. Provide a sentence of evidence and a priority for each category. Mark blockers first, then conversion friction, then visual polish. Compare with the supplied screenshots.

**Exit criteria:** A route-by-route inventory and prioritized defect list, with each item labeled verified, needs reproduction, or requires supplied content. The security suite remains green.

## Phase 2 — Consolidate design system and shared shell

**Status:** The shared shell and local typefaces exist. Verify inherited overrides and alternate themes before redesigning.

- Start in `assets/css/tokens.css`, `themes.css`, `base.css`, `layout.css`, `components.css`, `content-details.css`, and `storefront.css`. Trace the cascade before adding rules. Consolidate duplicate or obsolete declarations when their callers are understood. Keep press, selected, hover, disabled, focus, and error states distinguishable and retain the responsive and print layouts.
- Use Cormorant Garamond for display and Plus Jakarta Sans for body and controls. Use 14px metadata, 16px body and 18px lead as the three default body levels. Keep dense copy at up to 65 characters per line. Use tabular numerals for PKR and align right-side totals. Favor limestone surfaces, slate ink, limited ochre, hairlines, and whitespace. Measure normal text at 4.5:1, large text and essential interactive boundaries at 3:1. Test all exposed themes, including selected buttons, placeholders, errors and links. Fix measured failures at the token or component level.
- Keep the desktop header on one line with a strong wordmark, clear Shop scope, and reachable Search, Account and Bag. Test at 901, 1024, 1280 and 1440px before changing the breakpoint. On mobile, provide Shop and View all paths in the navigation drawer. Preserve direct routes to favorites, account and help. Verify skip link, first heading in main, current-page marking, accessible names, and 44px hit areas for key actions.
- In `assets/js/storefront.js` and `ui.js`, preserve modal focus, background inertness, Escape, outside dismissal, and focus return. Check filter reparenting across the breakpoint while open. Feature-detect native popovers and anchor positioning and test the existing positioned fallback. If dismissal or focus behavior fails, fix the shared controller once. Honor reduced motion and keep content available without animation.
- Use the existing Persuade, Operate and Read surfaces to set the visual pacing. Persuade uses images and deliberate editorial breaks. Operate keeps filter, variant, price and payment controls close by. Read uses readable measure, a clear outline, and restrained navigation.

**Exit criteria:** Header and dialogs work with Tab, Shift+Tab, Escape and touch. Shared colors and interactive states have documented contrast measurements. No clipped shell UI at narrow or intermediate widths.

## Phase 3 — Improve discovery and merchandising

**Status:** The homepage, catalogue card and filter redesign shipped once. Confirm price sorting, scroll restoration and responsive alignment with realistic states.

- `index.html`: Keep the photograph full-bleed from the top behind the header, then switch the header to an opaque surface on scroll. Retain one primary CTA, “Shop the collection,” and keep supporting copy under 25 words. Let the craft tiles, featured products, maker story and journal provide distinct next steps. Review mobile crop and contrast over the brightest frame. Preserve image dimensions and prioritize the opening poster only.
- `shop.html`, `category.html`, `region.html`, `search.html`, `assets/js/filters.js`, `search.js`, `ui.js`: Place applied filters above results and give each chip an accessible removal label. Use one Clear all action. Keep route-specific category or region context understandable when clearing filters. Use effective price consistently when filtering and sorting. Check the filter values against actual product attributes. Test empty results and the result announcement, then validate Back and Forward after selecting multiple filters, loading more, and opening a product. Preserve scroll position and the loaded portion of the grid.
- Keep product cards photo-led and preserve the WooCommerce structure. Show name, origin and real price. Distinguish functional image swatches from informational colors. Test quick view, Compare and Save with keyboard and touch. Only offer quick add where it cannot silently select an unexpected variant. Verify visible borders and focus rings against the product photo. Reserve a 4:5 media box, maintain a readable price line, and keep each card’s details within its own row. A prior subgrid attempt overlapped content. Reintroduce subgrid only with a proven geometry fix and a responsive fallback.
- `collections.html` and `gift-sets.html`: Make collection links and gift-builder actions visually distinct. Exercise the gift-builder and Compare before changing their shared markup. Test zero, one and multiple selections and ensure totals match the bag.

**Exit criteria:** Standard shop, category, search and region discovery journeys pass. Cards fit without collisions at 320, 390, 768 and 1440px. Verify chip removal, sorting, focus after rerender, saved items, quick view and navigation restoration.

## Phase 4 — Strengthen product detail and editorial routes

**Status:** Gallery, size selections, stacked details and a sticky bag bar exist. Verify synchronized state and invalid route handling. At `assets/js/data-source.js:105`, an unknown product ID falls back to the first product. The artisan, region, and journal lookups have similar fallback branches around lines 117, 129 and 160. Separate the intentional default entry from an invalid explicit route parameter.

- `product.html` and `product.js`: Use the product name as the primary heading. Keep price, dispatch and size choices easy to scan. Test one-photo, multiple-photo, video, no-photo, regular-price, sale, ready and made-to-order cases. Keep current thumbnail, counter, displayed media, image alt and zoom source consistent. Make zoom a reachable action with a named dialog and focus restoration. Preserve the visible photo position and cue for horizontally scrollable thumbnails.
- Make size and colour controls convey their selected and unavailable states to keyboard and screen-reader users. Use supplied per-variant fields where present. Update SKU, price, stock and image consistently only when supported by the catalog. Keep product-level values where data is product-level. Verify sticky Add to bag uses exactly the active variant, custom note and quantity. Test at 320px where the sticky bar may obscure controls or wrap.
- `our-story.html`, `about.html`, `authenticity.html`, `artisans.html`, `artisan.html`, `journal.html`, `journal-post.html`, `faq.html` and policy routes: Lead with a useful title, use sensible heading levels and visual hierarchy, and remove generic labels that repeat the heading. Preserve approved cultural copy and original sources. Ensure article and maker links work. Test FAQ search, empty states, selected article and maker, invalid parameters, and breadcrumb accuracy. Use sentence case for labels and complete headings without forced breaks.

**Exit criteria:** At least one case from each product state passes from product detail through the bag. Invalid explicit IDs show a truthful recovery state. All editorial templates expose one meaningful primary heading and readable content.

## Phase 5 — Polish cart, checkout and utility workflows

**Status:** Empty checkout, phone masking, and TCS radio updates were verified. End-to-end checkout, cross-tab storage, and several error cases remain to be retested. `assets/js/checkout.js:418` records a local order with the status “Confirmed.” Match user-facing wording to what the local flow actually does.

- `cart.html`, `cart.js`, `checkout.js`: Test direct numeric quantity editing and plus/minus at minimum and maximum, with focus retained after rerender. Show effective price, variant, coupon, packaging and delivery as distinct rows. Ensure removing, undoing and applying promotions stays consistent from mini-cart through the full bag. Prevent duplicate submissions and preserve older stored carts. Check tab synchronization, expired or malformed storage, and a reload.
- `checkout.html` and `checkout.js`: Keep guest checkout obvious. Mark optional and required fields, use native autocomplete, and associate phone help and errors with the field. In Chrome, verify that typing, backspace, paste and autofill handle both 03XX forms and a +92 prefix. Ensure custom validity clears when the field is corrected. Use field-level errors with a focusable summary or first-invalid focus. Confirm city and courier changes update the estimate shown in checkout and the saved receipt. Check COD eligibility for a ready item, a made-to-order item, and a mixed bag. An empty bag must stay empty with an obvious recovery link. Keep payment directions accurate to the supplied prototype and omit raw phone, email and full address from browser order storage.
- `order-confirmation.html`, `account.html`, `wishlist.html`, `contact.html` and `404.html`: Check empty, missing and normal states, receipt printing, tracking and accessible feedback. Keep saved items and account actions easy to find. Display locally recorded receipts accurately and never invent a shipment for an unknown order.

**Exit criteria:** Complete and document ready-item COD, bank-transfer made-to-order, empty bag, invalid input, promo and order-receipt paths. Confirm that the success state represents a local prototype order and that sensitive contact fields are absent from stored receipts.

## Phase 6 — Performance, accessibility and release evidence

**Status:** Initial local route sweep and security test passed. Final runtime, assistive technology and production measurements are independent checks.

1. Review JS dependencies per route. Keep shared search, cart and wishlist functioning while excluding controllers with no caller. Reuse the existing Map indexes and versioned storage. Check cached collections after storage events and use fragments, class toggles and passive scroll listeners where appropriate. Prioritize opening media, reserve dimensions, and lazy-load below-fold images. Use reduced-motion guards and restrict decorative animation to opacity and transforms. Keep critical text and filters visible when optional enhancements are unavailable.
2. Run the bundled security suite after code changes and spot-check all root route source files for inline styles, handlers, executable inline scripts, and broken local asset references. Exercise trusted local data through its normal rendered flows. Keep the hosting rules and script order intact.
3. Test all 29 routes by HTTP and `file://`. Use the five flagship routes for opening and scrolled captures at 1440 × 900 and 390 × 844. Inspect the actual screenshots. Test a populated cart and checkout, the scrolled masthead, image loading, reduced motion and 200% zoom. Capture keyboard sequences for the bag, search, filters, menu, gallery zoom and size guide. Run automated accessibility checks and manually inspect focus order and contrast. Record the browser, theme, viewport, outcome and reproduction details for any failure.
4. Record local performance results for homepage and catalogue. Compare before and after under the same throttling and hardware. Field targets for a deployed store are LCP ≤ 2.5 s, CLS ≤ 0.1, and INP ≤ 200 ms at the 75th percentile. Label Lighthouse or scripted measurements as lab evidence. Production field metrics require a deployed URL and sufficient traffic.
5. Update the audit and changelog with changed files grouped by work area, the eight-category before/after scorecard, check results, screenshot paths and any unresolved work. Provide a compact completion table for phases 1–6. Link exact source locations for remaining defects. Report only checks that actually ran.

### Design and implementation references

Follow the local web-design guidance already reflected in this handoff. For new native primitives, check Modern Web Guidance for `dialog`, `light-dismiss-a-dialog`, `viewport-aware-dropdowns`, `css-layout`, `forms` and `optimize-image-priority`. Use platform fallbacks where a capability may be unavailable. [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance)

Use Vercel for interaction checks and Baymard for product discovery, PDP and checkout criteria. [Vercel Web Interface Guidelines](https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md) · [Baymard product lists](https://baymard.com/research-articles/current-state-product-list-and-filtering) · [Baymard product pages](https://baymard.com/research-articles/current-state-ecommerce-product-page-ux) · [Baymard checkout](https://baymard.com/research-articles/current-state-of-checkout-ux)


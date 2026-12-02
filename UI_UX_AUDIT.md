# ReGongches UI/UX audit

Audit date: 2 December 2026. Scope: existing static HTML, CSS and vanilla JavaScript store. Direction: retain the heritage wordmark, warm paper surfaces, deep mountain green actions, editorial serif headings and existing photography. No new dependencies.

## Evidence and limits

Reviewed homepage, shared navigation, catalogue/category/region/search templates, product renderer, cart/checkout controller, account controller, confirmation and shared empty/loading states. The working tree was clean before this work. This repository describes itself as a prototype: orders are saved locally, payment is not processed, and account identity is a session demo. This is a material difference from the brief's description of a live store.

Local HTTP preview was started. Both browser and Windows preview tools failed with an unavailable native pipe. Consequently this is a source-based audit, not a completed visual or keyboard audit. Mobile (375px), tablet (768px), desktop (1440px), 200% zoom, screen-reader announcements, and the full browser purchase journey remain required release checks. Do not interpret the responsive CSS review as proof of WCAG conformance.

## Findings ranked by purchase impact

| Priority / flow | What works | Friction / risk | Action |
| --- | --- | --- | --- |
| P0: checkout / account trust | Guest checkout, optional email, explicit totals and field validation already exist. | Local demo orders and session identity can be mistaken for real transactions. | Show honest prototype notices before entry/submission; preserve all payment and order logic. Production backend integration needs owner confirmation and separate scope. |
| P1: shared navigation / search | Category menu, search dialog, mobile drawer, bag count and focus restoration exist. | Search discovery depends on recognizing a small icon and opening a dialog. | Add a labelled, always-visible native search form using the existing search URL and q parameter. Preserve instant-search dialog. |
| P1: cart / checkout / confirmation | Cart quantity controls, coupons, shipping estimates and confirmation recovery are implemented. | Purchase stages lack a consistent visual orientation; summary and delivery fields compete for attention. | Add a noninteractive stage indicator, a return-to-bag link at checkout, clearer summary surfaces and selected payment/courier styling. No new checkout steps. |
| P1: product | Sized gallery, swipe, accessible variant buttons, size guide, sticky action and add feedback exist. | Dense details obscure hierarchy; custom tailoring field has only a placeholder; policy claims are harder to verify near purchase. | Strengthen title/price/variant hierarchy, label tailoring input, add real shipping/exchange policy links adjacent to the main action. Preserve stock, prices, selections and cart events. |
| P1: mobile / accessibility | Shared focus rules, semantic dialogs, reduced motion and 44px buttons are already present. | Some helper text drops below 14px; input font size can trigger mobile zoom; sticky content can obscure focused fields. | Shared control tokens, 16px entry fields, 14px help text, high-contrast focus treatment, scroll offsets, wrapping and safe-area spacing. Browser validation pending. |
| P2: homepage | Clear category photography, collection cards and maker story; video pause control exists. | Large hero delays product discovery on short screens; background video competes with reading. | Shorter fluid hero with a stronger text scrim and responsive heading scale; keep current media and content. |
| P2: listing / category / region / search | URL-synced filters, sorting, clear/reset, loading and empty results already exist. | Toolbar/filter grouping and selected controls need clearer boundaries; results changes are not consistently announced. | Refine panel/toolbar rhythm, keep card names fully visible, announce existing result count without moving focus. |
| P2: empty / loading / errors | Cart and wishlist recovery links, missing-product fallback, checkout errors and catalogue placeholders exist. | Empty surfaces and error styling vary; important errors may be obscured when scrolled into view. | Normalize empty-state spacing, readable error surfaces and focus offsets. Preserve existing recovery actions and loading timing. |
| P2: account / wishlist | Account tab keyboard controls, saved items and receipts exist. | Demo account copy implies real authentication. | Explicit session-demo copy; consistent navigation/selected tab treatment. No authentication changes. |
| P3: editorial / policies | Shared typography, breadcrumbs and readable prose measures exist. | Large headings and shared controls need the same responsive treatment. | Apply shared tokens and focus styles; keep article and policy content intact. |

## Deliberately deferred

- Real checkout, authentication, stock validation and delivery guarantees: require production services; no API, data model, price, analytics or SEO changes authorized by this visual pass.
- Review authenticity, artisan verification, product photography and policy guarantees: existing source contains prototype/verification content. TODO(owner): verify all customer-facing claims and obtain authentic reviews/photos before launch. No new testimonials, discounts or badges added.
- Full stylesheet consolidation: the site has a large accumulated cascade. Use the established final storefront layer for bounded refinements; removing legacy selectors without browser coverage is unsafe.
- Additional animation, image replacement, new UI framework: unnecessary for the identified friction.

## Verification record

Completed: existing `node tests/security-audit.mjs` passes all 8 groups, including syntax checks for every application JS file. All 29 HTML pages return HTTP 200 locally, contain exactly one native search form, have unique IDs and valid local script/stylesheet paths. All three purchase pages have one current-stage marker. This static site has no package manifest, build pipeline or configured linter. Run the existing Node security/regression suite, JavaScript syntax checks, and local asset/HTML checks. Record failures honestly. Manual visual, keyboard, assistive technology and purchase-flow acceptance remain outstanding until browser access is restored.

## Additional confirmed defect fixed

P1 catalogue: active filter chip templates contained `< button` and spaced `data - rg - remove - filter` attributes. These were not real buttons and could not bind remove/reset listeners. Corrected only the generated markup and announced result counts; filter state, matching, sorting, URL synchronization and focus restoration are unchanged.

## Changes delivered

Shared control tokens and responsive storefront refinements; native search on all 29 pages; shorter homepage hero; clearer product typography, labelled optional tailoring and policy links; cart/checkout/confirmation stage indicators; checkout return link, demo disclosure and selected-option/error styling; account demo disclosure; normalized empty surfaces and readable helper text. No dependencies, imagery, pricing, API, analytics, payment flow or SEO metadata were changed. Search uses the existing URL contract.

# ReGongches UI/UX audit

Audit date: 2 December 2026. Scope: existing static HTML, CSS and vanilla JavaScript store. Direction: retain the heritage wordmark, warm paper surfaces, deep mountain green actions, editorial serif headings and existing photography. No new dependencies.

## Evidence and limits

Reviewed all 29 HTML routes, shared navigation and styles, catalogue/search/filter templates, product renderer, cart/checkout controller, account, confirmation, and empty/loading/error states. The repository is a static prototype: orders are recorded only in browser storage, payment is not processed, and account identity is a session demo. This materially differs from the brief's description of a live store.

The local `file://` preview was exercised in the integrated browser. All 29 routes were checked at 360px, 768px and 1440px CSS widths for a page title, one main H1, and horizontal overflow; none failed. The shopper path from homepage through product, bag, checkout and confirmation completed at 360px and 1440px, including required-field validation. The checkout confirmation explicitly stated that no real order or charge was made. These checks do not certify WCAG conformance: screen-reader announcements, real-device keyboard behavior, 200% zoom, contrast across every theme, external hosting, and production Core Web Vitals remain unverified.

## Findings ranked by purchase impact

| Priority / flow | What works | Friction / risk | Action |
| --- | --- | --- | --- |
| P0: checkout / account trust | Guest checkout, optional email, explicit totals and field validation already exist. | Local demo orders and session identity can be mistaken for real transactions. | Show honest prototype notices before entry/submission; preserve all payment and order logic. Production backend integration needs owner confirmation and separate scope. |
| P0: checkout / account trust | Guest checkout, optional email, explicit totals, field validation and prototype disclosures are present. | This is not a live payment or order system; account identity is a browser-session demo. | Clearly disclose prototype behavior before checkout and confirmation. Production backend, authentication and payment integration require owner confirmation and separate scope. |
| P1: review trust | Product imagery, variants, SKU and buying guidance support product choice. | Source review cards were explicitly marked sample placeholders, with fabricated ratings, purchase-verification claims and a fit consensus presented as customer evidence. | Removed placeholder reviews and the associated product-page rating display; removed “Best Rated” sorting and the unused review fixture. `reviews.js` now contains an owner TODO and no review records. |
| P1: product | Sized gallery, swipe, accessible variant buttons, size guide, sticky action, add feedback and nearby delivery/exchange links exist. | Gallery-first mobile layout means title and purchase controls are below the first screen. The purchase note was verbose, and preselected ensemble extras made the total unclear. Policy and dispatch claims still require owner verification. | Keep sticky add-to-bag behavior and product data. Condense the purchase note; make extras opt-in and initialize the ensemble total from the selected items. Verify all shipping, exchange, maker and material claims before launch. |
| P1: cart / checkout / confirmation | Quantity controls, coupon entry, delivery estimates, guest checkout, clear totals and receipt recovery are implemented. | The prototype cannot verify stock, dispatch, payment or courier availability. | Keep the current one-page flow; continue disclosing that no live transaction occurs. Do not alter pricing, checkout logic or payment behavior in a visual pass. |
| P1: shared navigation / search | Category menu, mobile drawer, quick-search dialog, bag count and focus restoration exist. | The search dialog's long, category-specific placeholder was difficult to scan and less usable on small screens. | Use a concise placeholder and accessible name across page templates; keep the dialog responsive, keyboard-accessible and connected to the existing search flow. |
| P1: mobile / accessibility | Responsive controls, semantic dialogs, reduced-motion handling, visible focus rules and 44px targets are present. | Automated width checks do not prove keyboard, contrast or screen-reader conformance; some legacy styles overlap. | Continue manual accessibility review and validate each theme and overlay on real devices. Avoid broad cascade cleanup without visual regression coverage. |
| P2: listing / category / region / search | URL-synced filters, sorting, clear/reset, loading and empty results exist. | Filter/toolbars and result cards still rely on a large layered stylesheet; user testing has not confirmed filter discoverability. | Keep filter state and URLs intact. Revisit toolbar refinement after qualitative shopper testing. Rating-based sorting is no longer offered while ratings are unverified. |
| P2: homepage | Category photography, collection cards, maker story, shopping links and a controllable hero video help discovery. | The large hero occupies much of a short mobile screen; video requests may be canceled when navigating away. | Existing fluid hero and text contrast are retained. Measure product discovery and media performance on production devices before further reducing the hero. |
| P2: empty / loading / errors | Cart and wishlist recovery links, missing-product fallback, checkout errors and catalogue placeholders exist. | Dynamic loading and error recovery have not been validated with assistive technology or slow-network throttling. | Preserve existing recovery actions; test loading/error announcements and layout stability before launch. |
| P2: account / wishlist | Account tabs, saved items and receipts exist. | Login and order history are local demo behavior, not secure accounts or live tracking. | Preserve explicit session-demo copy and avoid describing these tools as production authentication or tracking. |
| P3: editorial / policies | Shared typography, breadcrumbs and readable prose measures exist. | Large headings and shared controls need the same responsive treatment. | Apply shared tokens and focus styles; keep article and policy content intact. |

## Deliberately deferred

- Real checkout, authentication, stock validation and delivery guarantees: require production services; no API, data model, price, analytics or SEO changes authorized by this visual pass.
- Verified customer reviews: sample review records and ratings were removed from the product experience. TODO(owner): add only consented, genuine reviews after purchase verification.
- The legacy product catalog still contains numeric rating metadata, but the storefront no longer displays or sorts by it. TODO(owner): replace it with verified aggregates or remove it before any future rating feature.
- Existing coupon values, artisan verification, product photography, shipping and exchange claims were not altered because the brief prohibits changing pricing or checkout behavior. TODO(owner): confirm each promotion and customer-facing guarantee before production. No testimonials, discounts or trust badges were invented.
- Full stylesheet consolidation: the site has a large accumulated cascade. Use the established final storefront layer for bounded refinements; removing legacy selectors without browser coverage is unsafe.
- Additional animation, image replacement, new UI framework: unnecessary for the identified friction.

## Verification record

Completed: `node tests/security-audit.mjs` passes all 8 groups, including JavaScript syntax checks. Browser review checked all 29 routes at 360/768/1440px with zero horizontal overflow, missing titles/H1s, or persistent application errors. A demo shopper flow completed from landing page to confirmation at 360px and 1440px; required-field errors appeared before a successful demo receipt. Browser test storage was restored afterward. No package manifest, build pipeline or configured linter is present. No production payment or order was made. Manual screen-reader, 200% zoom, real-device, per-theme contrast and production performance checks remain outstanding.

## Additional confirmed defect fixed

P1 catalogue: active filter chip templates contained `< button` and spaced `data - rg - remove - filter` attributes. These were not real buttons and could not bind remove/reset listeners. Corrected only the generated markup and announced result counts; filter state, matching, sorting, URL synchronization and focus restoration are unchanged.

## Changes delivered

### Product-page simplification

Reviewed Traditional Gilgiti Cap (product 1) against its renderer. Moved repeated highlights and SKU into materials/care details. Replaced the large buying-area reassurance strip with concise dispatch timing and payment eligibility, keeping policy links visible. Materials/care, delivery/exchanges, maker/heritage and provenance now use native keyboard-accessible disclosures. Existing variant, quantity, gift-wrap, wishlist and add-to-bag hooks are retained. All eight existing regression groups pass. Browser inspection was attempted but the native pipe remains unavailable; rendered layout and full interaction verification are pending.

### Screenshot-driven follow-up

Removed sticky positioning from the global header. Wide screens now place a compact search field alongside navigation in one row; narrower screens retain the existing search dialog button without a second search row. Updated scroll offsets to match the non-sticky header. Fixed the missing `.rg-journal-grid` layout: three columns on desktop, two on tablet, and compact image/text cards on the mobile homepage. Images now remain inside their card bounds. Existing eight regression groups and whitespace checks pass. Browser preview remains unavailable (native pipe error), so rendered verification is still pending.

### Search control correction

The compact inline search field still rendered awkwardly in the header. Removed the duplicate field from all pages and restored the existing 44px search icon button at every viewport width. It opens the established search dialog. Journal and navigation refinements remain in place. The existing eight regression groups pass; visual browser verification remains pending.

Existing shared design tokens and responsive refinements, native search, product hierarchy and policy links, purchase-stage indicators, checkout disclosures, and account-demo messaging were retained. This pass removed sample review records, customer-facing rating claims and “Best Rated” controls, and left a clearly marked TODO for verified reviews. No dependencies, imagery, pricing, API, analytics or payment logic changed. Product review/rating claims were removed from the customer-facing page because the review source was explicitly marked as sample content.

### Product and search interaction refinement

For the inspected Groom's Gilgiti Cap with Plume, shortened the dispatch/payment note and clarified that ensemble extras are optional. Extras now start unchecked, and the displayed ensemble total starts at the base product price and updates when an extra is selected. Tightened the shared search dialog layout, improved its small-screen input and close-button sizing, and replaced the long placeholder/accessibility label across all HTML page templates. The search query and existing result flow are unchanged.

Verified in-browser at desktop and 390px mobile widths: no dialog horizontal overflow, a 44px close target, unchecked extras with the correct initial total, and the selected-extra total updating correctly. Submitting a query by keyboard still reaches the matching `search.html?q=...` results. `node tests/security-audit.mjs` passes all 8 groups, and `git diff --check` passes. A production payment/order flow, real-device assistive-technology behavior and full WCAG certification remain outside this focused refinement.

### Incremental rough-edge audit & polish (3 December 2026)

Audited all 29 HTML templates, CSS stylesheets, and interactive JS modules against the existing baseline (kept intact):

- **P1 — Unstyled components & layout gaps:** Found `rg-*` classes present in HTML/JS with no CSS rules after prior consolidation — notably the newsletter form (`.rg-newsletter-form`), cart extras and coupon feedback (`.rg-cart-extras`, `.rg-coupon-feedback`), archive pagination footer (`.rg-archive-bottom`), modal header/tabs/footer and cap-size finder (`.rg-modal__*`, `.rg-cap-finder-*`), account loyalty stats and 5-step tracking timeline (`.rg-account-welcome__stats`, `.rg-track-steps`, `.rg-track-step--*`), collections cards, gift-set builder summary, custom-order form grids, FAQ search/categories, authenticity standards grid, policy prose blocks, and 404 layout.
- **P1 — Footer & card heading scale overflow:** Global `h2` rules in `storefront.css` inflated `.site-footer__col h2` (4 footer columns across all 29 pages) and `h2` headings inside cards, modals, and checkout/empty panels because `layout.css` only scoped `.site-footer__col h3`.
- **P1 — Fixed bottom bar & floating action offsets:** `responsive-fixes.css` still reserved `--bottom-bar-height` (`58px`) on `< 1080px` viewports for a removed `.rg-mobile-bottom-bar`, causing `.rg-sticky-pdp-bar`, `.rg-compare-bar`, `.rg-toast-stack`, and floating buttons to hover above empty space.
- **P1 — Bag terminology & checkout empty-bag friction:** Quick View, mini-cart, and add-to-bag toasts mixed "cart" and "bag" (including a duplicate `"View cart"` string beside the toast `"View cart"` button). Visiting `checkout.html` with an empty bag rendered the full billing form above the fold while hiding the empty notice below in the order summary column.
- **P2 — PDP & heading semantics:** Related/featured product cards used `<h2>` inside `<h2>` sections instead of `<h3>`; PDP hover magnifier fired on touch devices without `(hover: hover) and (pointer: fine)`; and PDP sticky bar / spec table interpolated a few unescaped fields.
- **Live browser note:** Chrome DevTools remote debugging (`DevToolsActivePort`) was unavailable in this session, so this pass is verified through static HTML/CSS/JS inspection, DOM/selector checks, and `node tests/security-audit.mjs`; live rendered screenshots remain pending.

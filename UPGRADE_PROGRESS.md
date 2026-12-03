# Storefront upgrade progress

Updated 3 December 2026 · Baseline `2b3cb3a` · Implementation approved 3 December 2026

| Phase | Status | Work and evidence |
| --- | --- | --- |
| 1 · Understand the site | Complete | Mapped the static stack, catalog and editorial data, shared templates, browser state, hosting and service boundaries. Walked the local prototype at 390, 768 and 1440 pixels. |
| 2 · Audit and plan | Approved | [AUDIT.md](AUDIT.md) preserves the ranked baseline, feature matrix and implementation plan. |
| 3 · Design system | Complete | Shared compact targets, control states, focus and panel tokens. Kept the heritage wordmark, fonts, five themes and the existing CSS layers. |
| 4 · Pages and flows | Complete | Tightened the phone homepage and surfaced product name and price before the gallery. Added a mobile checkout total, an explicit demo submit button and one receipt stepper. Enquiries prepare WhatsApp drafts. Removed the unconnected newsletter form, unverified workshop badges and payment instructions from the demo receipt. Account labels identify session and sample data. |
| 5 · Feature gaps | Complete for the static storefront | Shared local search with multiple-word and alternate-spelling matching, keyboard focus in suggestions, separate loading and asset-failure recovery, relevant related pieces and genuine local recently viewed items. Protected the bag when receipt storage fails and tested retry. |
| 6 · Motion | Complete | Poster-first homepage with explicit video play and pause. Shorter press and count feedback, reduced-motion support and removal of the page-level transition that generated browser warnings. |
| 7 · Performance, SEO and cleanup | Complete for the static storefront | Added 18 smaller product card images and three homepage derivatives. Deferred editorial search fixtures where page content does not depend on them. Added social metadata, canonicals, product and breadcrumb structured data, noindex on utility routes and a 75-URL sitemap. |

## Verification

- **Regression suite.** All 8 groups pass, including JavaScript syntax, search matching and checkout storage retry. `git diff --check` passes. This buildless repository has no configured linter, type checker or build job.
- **Routes and assets.** Scanned all 29 routes at 390, 768 and 1440 pixels. One tablet artisan image request reported a transient browser resource error and loaded on the isolated recheck. The main shopping routes also reflowed at 320px, with a fully visible 48px bag control and a named item count. All literal route and asset references, 75 unique sitemap URLs and catalog image paths passed validation.
- **Shopper and keyboard flows.** At 390 and 1440 pixels, navigated from home to shop, chose a product size, opened and reviewed the bag, passed checkout validation, and reached a demo receipt using the keyboard. Search arrows moved focus to suggestions and Escape restored focus to the trigger. Checked true empty states, missing catalog data, search with alternate spelling and contact draft generation without opening WhatsApp.
- **Motion and local use.** Checked reduced motion at 390px and video play/pause at 1440px. Home, shop, PDP, search, bag and checkout rendered on direct `file://` entry. Validated the JS-rendered canonical and Product and BreadcrumbList schema on the sample PDP.
- **Verification limits.** Browser coverage is local Chromium. Screen-reader behavior, systematic contrast checks across every theme, production hosting and payments, and field Core Web Vitals remain unverified.

## Local performance comparison

Median of three cache-disabled Chromium loads per route and viewport, emulated 45 ms latency, 8 Mbps download and 2× CPU throttling. Values are before → after. Transfer includes resources recorded at the sampling point. Checkout was measured with an empty bag. The largest final median CLS in this sample was 0.0024. These measurements describe the local preview, including no fetch for the optional hero video until requested.

| Viewport | Page | Median LCP | Transfer |
| --- | --- | --- | --- |
| 390px | Home | 1.63 → 1.02 s | 1.83 → 1.52 MB |
| 390px | Shop | 2.01 → 1.47 s | 2.10 → 1.35 MB |
| 390px | Product | 1.99 → 1.77 s | 1.89 → 1.88 MB |
| 390px | Checkout | 0.80 → 0.62 s | 1.22 → 1.18 MB |
| 1440px | Home | 1.14 → 0.98 s | 2.06 → 1.56 MB |
| 1440px | Shop | 3.14 → 1.53 s | 2.25 → 1.37 MB |
| 1440px | Product | 2.03 → 1.86 s | 2.13 → 1.96 MB |
| 1440px | Checkout | 1.29 → 0.62 s | 1.22 → 1.18 MB |

## Decisions and launch dependencies

- **Production hosting.** Used `regongches.store` from the existing config for canonical and sitemap URLs. Confirm the origin and verify live redirects, 404 status, response headers and crawl behavior. Detail-specific metadata depends on JavaScript. Social crawlers that read only the initial HTML receive a generic fallback. Live merchant data is needed before adding Offer schema.
- **Live commerce.** Production orders, authoritative pricing and stock, coupon validation and payments need an order backend and approved providers. Accounts, saved addresses and cross-device wishlists need authentication and protected storage. Live tracking and ETAs require order and courier data. Address autocomplete needs a suitable address provider.
- **Support and marketing.** Newsletter and website-native enquiry delivery need a service with consent, validation and error handling. WhatsApp drafts are shopper-controlled. Reviews require genuine customer submissions and moderation. Announcements and promotions need confirmed operating details.
- **Content.** Nine items still need product photography. Confirm provenance and material claims, maker permissions, fair-wage claims, promotions, contact channels and policies before launch. The prototype retains the supplied heritage identity.

## Resume point

The approved local storefront work is complete. A live launch begins with owner confirmation of the production host, verified content and transaction services.

## Catalog expansion

The catalog now has 50 listings across eight categories. It includes 23 new design concepts and new illustrations for the nine listings previously missing images. Each new illustration has a full product-page WebP and a responsive card size. Concept listings display a disclosure for demo pricing and omit physical stock, maker and dispatch claims. The sitemap now includes 98 URLs. [Catalog illustration prompts](docs/CATALOG-IMAGE-PROMPTS.md)

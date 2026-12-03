# Storefront upgrade progress

Updated 3 December 2026 · Baseline `2b3cb3a`

| Phase | Status | Work and evidence |
| --- | --- | --- |
| 1 · Understand the site | Complete for the audit scope | Read the storefront structure, route templates, JS controller/data boundaries, CSS/media architecture, hosting rules and prior audit notes. Ran the static site over local HTTP and checked 29 routes at 390, 768 and 1440 pixels. Completed demo checkout and same-session account receipt verification at each width. Checked search/filter recovery, throttled loading, missing catalog assets and the reduced-motion hero. Captured a first-pass lab baseline. |
| 2 · Audit and plan | Ready for approval | See [AUDIT.md](AUDIT.md) for ranked findings, every route and component family, the feature gap matrix, verification limits and the phase plan. Security regression suite passed 8/8, including JS syntax checking. No configured build, linter or type checker. |
| 3 · Design system | Awaiting approval | Start with shared tokens, accessible component states and high-impact shell controls. |
| 4–7 · Redesign, features, motion, technical | Awaiting approval | Apply approved scope in the sequence in the audit. Verify each phase and record results here. |

## Verification still due in the implementation phases

Full keyboard-only purchase navigation, manual screen-reader verification, repeatable throttled performance comparisons and production hosting/integrations. The current baseline uses a local static server.

## Open decisions

- Target audience and device mix, visual references, and locked brand assets.
- Prototype versus live launch, production origin/host, provider decisions, and whether to approve the receipt-save failure guard.
- Product photos, provenance and maker permissions, customer-facing policies, promotions and supported contact channels.

## Resume point

Wait for approval of the audit and plan. Then rerun the lab baseline under fixed throttling before the first implementation change and start Phase 3. Preserve existing URL contracts, integration hooks and pricing rules.

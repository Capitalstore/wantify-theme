# Wantify 3.0 verification

The product page was rendered in Chromium with the theme's actual Liquid sections, CSS, JavaScript and fonts. An offline catalogue supplied the product, prices, policy URLs and enabled payment methods. The browser purchase tests intercepted Shopify requests with deterministic responses. Hosted Shopify rendering and a completed payment are pending.

## Visual review

| Viewport | First product screen | Full product page | Purchase hero | Full homepage | After scrolling |
| --- | --- | --- | --- | --- | --- |
| 375 × 812 | [First screen](previews/v3/viewport-375.jpg) | [Product](previews/v3/product-375.jpg) | [Hero](previews/v3/hero-375.jpg) | [Home](previews/v3/home-375.jpg) | [Sticky bar](previews/v3/sticky-375.jpg) |
| 390 × 844 | [First screen](previews/v3/viewport-390.jpg) | [Product](previews/v3/product-390.jpg) | [Hero](previews/v3/hero-390.jpg) | [Home](previews/v3/home-390.jpg) | [Sticky bar](previews/v3/sticky-390.jpg) |
| 430 × 932 | [First screen](previews/v3/viewport-430.jpg) | [Product](previews/v3/product-430.jpg) | [Hero](previews/v3/hero-430.jpg) | [Home](previews/v3/home-430.jpg) | [Sticky bar](previews/v3/sticky-430.jpg) |
| 768 × 1024 | [First screen](previews/v3/viewport-768.jpg) | [Product](previews/v3/product-768.jpg) | [Hero](previews/v3/hero-768.jpg) | [Home](previews/v3/home-768.jpg) | — |
| 1440 × 1000 | [First screen](previews/v3/viewport-1440.jpg) | [Product](previews/v3/product-1440.jpg) | [Hero](previews/v3/hero-1440.jpg) | [Home](previews/v3/home-1440.jpg) | — |
| 1920 × 1080 | [First screen](previews/v3/viewport-1920.jpg) | [Product](previews/v3/product-1920.jpg) | [Hero](previews/v3/hero-1920.jpg) | [Home](previews/v3/home-1920.jpg) | — |

[Download all screenshots](../dist/wantify-3.0.0-previews.zip) · [Dawn and Wantify at 390 px](previews/v3/comparison-390.jpg) · [Dawn and Wantify at 1440 px](previews/v3/comparison-1440.jpg)

The supplied mobile reference puts a landscape photograph directly under a compact centred header, followed by the price, three icon benefits, swatches, stacked offers and a dark pill-shaped button. During visual review, the gallery crop was reframed around the lamp, the phone spacing was tightened, and the 768 px view was changed to a side-by-side composition. The full purchase button fits on the first screen at all three phone sizes. Its top edge is 688 px at 375, 694 px at 390 and 709 px at 430. The sticky bar appears after the main button scrolls past. Separate scrolled captures show its actual position. Full-page and hero-only captures suppress the fixed bar to keep stitched content readable.

At 390 px, the product title starts at 271 px in Wantify and 380 px in the Dawn reference. Wantify exposes the three bundle choices, unit prices, savings, purchase button and payment icons in the first 844 px. On desktop the gallery and thumbnail strip sit beside the purchase panel. Both comparison captures use the same test catalogue and photography. The Dawn reference uses its original Liquid and assets, with hosted widgets omitted by the local renderer. The mobile design reference was compared visually.

The sample product, prices and AI-generated lamp photographs are test fixtures. The visual setup selects the two-unit offer to show its active state. A fresh installation selects the first offer. The sample catalogue has no customer ratings. Its four sample payment marks use preview-only artwork. The installed theme uses the store's enabled payment types and Shopify's SVG output. The three starter offers, badges, reviews and payment methods acquire their real contents from merchant settings and Shopify data.

## Technical results

| Check | Result |
| --- | --- |
| Shopify Theme Check | 0 errors. All nine warnings match the original baseline by file, rule, severity and message. |
| Pricing and purchase tests | 31 Node tests passed across the new and classic purchase implementations. These cover quantities, per-SKU tiers, mixed variants, accessories, inventory, currency, selected lines, discount rejection and incorrect allocations with an unchanged subtotal. Market fixtures include GBP, USD and EUR. |
| New product flow in Chromium | Swiping/navigation, video shortcut, empty-rating omission, configured payment marks, actual selection quantity, manual quantity, visible sticky price, accessory selection/removal, optional offer image and amount savings. Requests for the mixed coded pair contained the two distinct variant IDs. |
| Large variant catalogue | A 501-combination product used a separate colour and size selector per bundle item. Tested changing one item independently, failed resolution, retry and resetting all items after changing the primary variant. |
| Checkout and cart safeguards | Confirmed duplicate-click protection, blocked an inapplicable code and a changed price, preserved an existing cart code, checked newly added items and prevented repeated adding after a partial or uncertain result. These assertions used simulated API responses. |
| Theme editor behaviour | Checked responsive block visibility and reordered the hero in a separate template. Native comparison filtering and UGC navigation worked. The classic regression suite also exercised section replacement, scoped CSS, custom Liquid/HTML actions, size guides, 2× zoom, playback and swipe. |
| Header and homepage | Four header presets passed checks at 320, 390, 430, 768, 850, 1440 and 1920 px, including geometric centring, hit boxes, image sizes, keyboard menu navigation, sticky and transparent behaviour, optional actions and hidden headers. All six full-page home screenshots matched the approved 2.1 rendering pixel for pixel. |
| Rendered layouts | At six preview sizes, the runner asserted no horizontal overflow or broken images on home and product, checked fonts and reported no JavaScript page errors. The classic regression suite also passed 14 viewport/page checks. |
| Archive | Shopify CLI packaged the theme. The validator checked ZIP CRCs, seven root theme directories, release notes, all 18 JSON templates/groups, 17 Wantify section schemas and 442 source-matched files. |

The installable ZIP has SHA-256 `549da29942aa46615573f78736269204ca87cfa72200739248be4b3b202f0fd3`.

GitHub Actions runs the purchase tests, validates the installation ZIP and runs Shopify CLI 5.1.0 Theme Check. The previous annotated-check action lacked permission to write its results, so the theme CI now runs the same CLI command used locally. A separate inherited Shopify contributor-agreement workflow reported a missing repository secret, `CLA_TOKEN`. That administrative check is pending. [Pull request and checks](https://github.com/Capitalstore/wantify-theme/pull/3)

## Development-store checks and limits

- Upload to an unpublished Shopify theme and save, reopen and reorder the product blocks and independent header settings in the real theme editor. Check dynamic sources, app rendering and the desired translations on actual products.
- Configure the intended product-level discount or eligible catalogue price breaks. Exercise real UK/GBP, US/USD and EU/EUR contexts, ordinary carts with other items and codes, automatic discount interactions, shipping, tax and final payment. A quoted subtotal contains merchandise. Shipping, duties and buyer-specific taxes depend on Shopify.
- Complete a Shopify test order and confirm line quantities, monetary allocations, inventory and fulfilment. Test accelerated payment availability on supported hardware. The test suite made no charge.
- The landing hero supports one-time purchases. Subscription-only products, personalised line properties, gift-card recipient details and buyer-specific B2B checkout identity may require an app-aware product template. The optional accessory selector supports catalogue products with up to 250 variants. The primary product and its mixed-unit selectors use section-based option resolution for large catalogues.
- Purchase interactions require modern JavaScript. Verify real iOS Safari, Android, assistive technology and merchant media. Run Lighthouse and assess Core Web Vitals with the store's final apps, consent settings and photographs. No production performance or conversion figure was measured.
- On the actual store, verify product structured data, canonical market URLs, app-provided schema, Customer Events and the store's consent behaviour.

## Reproduce

Use Node 24+, Python with Playwright, Chromium and Shopify CLI. Run these commands from the theme root. The optional Dawn checkout is needed for the two comparison images.

```sh
npm ci --prefix tests
shopify theme check --path .
node --test tests/order.test.mjs tests/bundle.test.mjs
mkdir -p /tmp/wantify-original-dawn
git archive 779b2830977d6c9ebc817422e09de21885c33217 | tar -x -C /tmp/wantify-original-dawn
node tests/render-fixtures.mjs /tmp/wantify-fixtures /tmp/wantify-original-dawn --landing
python tests/browser.py /tmp/wantify-fixtures
python tests/header.py /tmp/wantify-fixtures
python tests/landing.py /tmp/wantify-fixtures
python tests/visual.py /tmp/wantify-fixtures /tmp/wantify-previews --landing
python tests/validate.py dist/wantify-theme-3.0.0.zip
```

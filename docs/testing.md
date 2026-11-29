# Wantify 1.0.0 testing report

Tested on 29 November 2026 against the release archive on the development branch. The starting checkout was Shopify Dawn 16.2.0, commit `779b2830977d6c9ebc817422e09de21885c33217`. The available environment contained Shopify CLI 5.1.0, Node 24.22.3 and Chromium 156. Shopify store credentials were unnecessary for these checks.

## Executed checks

| Check | Result |
| --- | --- |
| Shopify Theme Check on Dawn and on Wantify | **0 errors, 9 warnings** on each. All nine warning messages and file paths matched the baseline. |
| Purchase logic and mocked Storefront API requests | **16 passing Node tests** covering stock, quantities, tier prices, duplicate merchandise, exact lines, market input, mismatched currency, secure checkout URLs, API errors and changed totals. |
| Browser purchase journey | Passed with actual storefront JavaScript and rendered section markup. Exercised option chips and dropdowns, quantity changes, pack variants, single-unit reset, upsell opt-in/removal, stock rejection, failed option reload and retry, price confirmation, cancellation of an old quote and repeat-click suppression. |
| Direct checkout | Intercepted the actual HTTP request from the browser. Verified buyer country, language, selected pack variant, extra variant and quantities. Checked navigation to the returned fixture URL. Confirming a revised quote used the existing checkout. |
| Responsive layouts | Homepage and product tested at **320, 390, 768, 1,024 and 1,440 px**. All ten page/viewport combinations fit the viewport horizontally. Mobile gallery navigation, scroll updates and sticky subtotal passed. |
| Keyboard and page structure | Zoom dialog opened and closed with Escape. The secondary CTA focused the choices. The product had one primary heading, one product JSON-LD payload and the expected support links. |
| Independent configuration | Two product fixtures with separate template arrangements rendered their own titles, colours, offer visibility and extras. Replacing a product section in the DOM reinitialised controls and respected settings for disabled quantity, bundles and extras. |
| Pasted content | Liquid produced the fixture product title. HTML produced the supplied fragment. Scoped CSS applied in Chromium. Both “choose” and “buy” actions reached the native hero. |
| JSON and schemas | Parsed settings, locale files, section schemas and **15 JSON templates/section groups**. Checked Wantify setting types and references, block order, section order, layouts and all **14 Wantify section schemas**. |
| Install ZIP | Shopify CLI packaged the theme. CRC validation passed and all **422 files** matched their source bytes. The seven theme directories and Shopify release notes are at archive root. The packaged Dawn licence matched the original. |

The inherited warnings concern Dawn's orphaned quick-order snippet, two variable names, two unused assignments, one complex filter snippet, one reference to `continue` and two references to `scheme_classes`. The existing Dawn Theme Check configuration was used for both runs.

**Archive SHA-256**
`35318e48f3e28412ab017d188dca3dd929ec59dd7d38193759f554529bdc6db6`

## Reproduce locally

From the repository root, use Shopify CLI, Node 24+, Python 3 and Python Playwright with a compatible Chromium installation. Browser fixtures and development dependencies stay outside the packaged theme.

```sh
shopify theme check --path .
node --test tests/order.test.mjs
npm ci --prefix tests
node tests/render-fixtures.mjs /tmp/wantify-fixtures
python tests/browser.py /tmp/wantify-fixtures --chromium /usr/bin/chromium
python tests/validate.py dist/Wantify-Theme-1.0.0.zip
```

The browser runner can write fresh screenshots with `--screens docs/previews`. It uses LiquidJS with adapters for Shopify objects, media and theme settings. It intercepts checkout traffic and loads local theme assets. This exercises theme interactions offline. Shopify controls the production Liquid runtime, saved template settings, inventory and final checkout.

## Acceptance checks requiring a Shopify development store

1. Upload the ZIP to an unpublished theme. Preview the homepage, two independent products and the standard Dawn templates. Save, duplicate, reorder and hide sections in the actual editor. Check app blocks, dynamic sources, localisation forms and a pasted Liquid block after save and reload.
2. Test the standalone preview in UK/GBP and US/USD markets. Compare catalogue, hero and checkout prices, discounts and quantity rules. Check spelling, market domains or prefixes, language selection, rounding, shipping charges and taxes.
3. Put an unrelated item in the ordinary store cart. Open a funnel, select a changed variant, pack and extra, then continue. Verify the exact checkout lines and compare the ordinary cart before and afterwards. Repeat with no extra, limited stock, an out-of-stock variant and two browser tabs.
4. Place a test-mode order using Shopify's test payment mechanism. Confirm that the expected SKU quantities decrement, the discount is recorded and fulfilment receives the correct pack SKU. Exercise any component inventory app or checkout extension used by the store.
5. Use payment-enabled devices to verify supported wallets. Check real email, tracking, policy and contact destinations. Test the merchant's claims, media, translation and published catalogue.
6. Test real iOS Safari and Android Chrome with touch, zoom, software keyboard, safe areas and screen readers. The offline viewport suite did not use physical devices.
7. Inspect real product JSON-LD and Open Graph output, canonical market URLs and the rendered heading tree. Use Shopify's Customer Events tester to check product views and checkout events once, under each applicable consent state. Review any app that injects schema or analytics.
8. Measure Lighthouse mobile and Core Web Vitals on representative product pages after actual media, apps and consent settings are installed. **A mobile score above 90 is a target. A production performance score is pending.** The inherited store-based Lighthouse workflow now runs only by explicit manual selection.

## Known boundaries

Checkout supports guest retail, one-time merchandise through the tokenless Storefront Cart API. Its inventory and pricing behaviour on a real store remains a release acceptance item. Required selling plans, company-location pricing, personalised properties, recipient gift cards and combined listings need additional purchase inputs. Related pack and accessory products may have up to 250 variants. Cart transformations that replace requested merchandise require verification.

Offer prices come from Shopify catalogue variants and available quantity breaks. Address-dependent promotions and the buyer's final tax and shipping belong to checkout. The original Online Store cart, including its discount codes and notes, stays separate. [Bundle guide](bundles-and-checkout.md)

Template layout and static settings are shared by products assigned to that template. Separate templates and product metafields supply independence. Pasted content remains editable by block, with Shopify's field and template size limits. [Landing-page guide](landing-pages.md) · [Custom integration guide](custom-landing.md)

## Offline previews

[Homepage, desktop](previews/home-1440.jpg) · [Homepage, mobile](previews/home-390.jpg) · [Product, desktop](previews/product-1440.jpg) · [Product, mobile](previews/product-390.jpg)

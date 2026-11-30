# Wantify 2.1.0 test results

The current release has its own [3.0 verification report](qa-3.md).

The 2.1 release was packaged with Shopify CLI. Chromium rendered the theme’s Liquid sections, CSS, JavaScript and fonts locally with a sample catalogue. Shopify inventory, remote checkout responses and section-rendering requests were represented by fixtures.

| Check | Observed result |
| --- | --- |
| Shopify Theme Check | 0 errors. The nine warnings match the original Dawn baseline by file, rule, severity and message. |
| Purchase calculations and Storefront API | 16 Node tests passed, including quantity rules, stock, tier pricing, duplicate lines, GBP, USD, response currency and repricing. |
| Direct checkout | Checked the outgoing request for the selected pack SKU, optional accessory, quantities, language and buyer country. Duplicate clicks caused one request. A changed subtotal required confirmation. Rejected or incomplete responses stayed on the product page. |
| Add to cart | Both the separate and primary cart actions used the locale-aware Ajax endpoint. A failed multi-line add showed the error and cart link. A subsequent successful request opened the fixture shopping cart. |
| Header | Tested all four presets at 320, 390, 430, 768, 850, 1440 and 1920 px. Centred logos stayed within 1 px of the viewport midpoint with asymmetric controls. Verified logo and action hit boxes, independent positions and image sizes, keyboard navigation through nested links, store-account visibility, sticky and transparent modes, hidden state and per-page settings. |
| Product media and information | Verified touch-input swiping, active frame updates, variant image changes, video playback and pause on slide change, lightbox opening, 2× zoom, Escape dismissal, size option and guide. |
| Editor behaviour | Replacing a section reinitialised the controls. Two product fixtures rendered different arrangements, colours and options. Tested a product-specific benefit metafield, two static benefits, absent ratings, option chips and dropdowns. |
| Custom landing blocks | Rendered product-context Liquid, supplied HTML and scoped CSS. Secondary choose and buy controls reached the native purchase panel. |
| Layout checks | The homepage and product fit horizontally at 320, 390, 430, 768, 1024, 1440 and 1920 px. At the five requested preview sizes, the visual runner also checked image loading, font availability and browser errors. |
| Installation ZIP | CRC validation passed. All 432 entries matched the source bytes. Validated all 17 JSON templates and section groups, 14 Wantify section schemas, locale files and theme settings. |

The nine inherited warnings cover an orphaned quick-order snippet, two variable names, two unused assignments, one complex snippet, a reference to `continue` and two references to `scheme_classes`.

**Installation ZIP SHA-256**
`786c691e978452ecaa88f2bb089594a7403f746c9a65fec1f847e9f35764fb82`

## Reproduce locally

Use Node 24+, Python 3 with Playwright, Chromium and Shopify CLI. The final commands extract the original Dawn commit, render it beside the Wantify fixtures, and capture the review sizes.

```sh
shopify theme check --path .
node --test tests/order.test.mjs
python tests/validate.py dist/Wantify-Theme-2.1.0.zip
npm ci --prefix tests
node tests/render-fixtures.mjs /tmp/wantify-fixtures
python tests/browser.py /tmp/wantify-fixtures --chromium /usr/bin/chromium
python tests/header.py /tmp/wantify-fixtures --chromium /usr/bin/chromium
mkdir -p /tmp/wantify-original-dawn
git archive 779b2830977d6c9ebc817422e09de21885c33217 | tar -x -C /tmp/wantify-original-dawn
node tests/render-fixtures.mjs /tmp/wantify-fixtures /tmp/wantify-original-dawn
python tests/visual.py /tmp/wantify-fixtures /tmp/wantify-previews --chromium /usr/bin/chromium
```

## Acceptance checks requiring a Shopify development store

1. Upload the ZIP to an unpublished theme. Preview the homepage, two independent products and the standard Dawn templates. Save different header settings on the homepage and a product, reopen each editor and confirm persistence. Save, duplicate, reorder and hide sections in the actual editor. Check app blocks, dynamic sources, localisation forms and a pasted Liquid block after save and reload.
2. Test the standalone preview in UK/GBP and US/USD markets. Compare catalogue, hero and checkout prices, discounts and quantity rules. Check spelling, market domains or prefixes, language selection, rounding, shipping charges and taxes.
3. Put an unrelated item in the ordinary store cart. Test Add to cart alone and alongside direct checkout. Check the cart after a rejected multi-line add. Open a funnel, select a changed variant, pack and extra, then continue. Verify the exact checkout lines and compare the ordinary cart before and afterwards. Repeat with no extra, limited stock, an out-of-stock variant and two browser tabs.
4. Place a test-mode order using Shopify's test payment mechanism. Confirm that the expected SKU quantities decrement, the discount is recorded and fulfilment receives the correct pack SKU. Exercise any component inventory app or checkout extension used by the store.
5. Use payment-enabled devices to verify supported wallets. Check real email, tracking, policy and contact destinations. Test the merchant's claims, media, translation and published catalogue.
6. Test real iOS Safari and Android Chrome with touch, zoom, software keyboard, safe areas and screen readers. The offline viewport suite did not use physical devices.
7. Inspect real product JSON-LD and Open Graph output, canonical market URLs and the rendered heading tree. Use Shopify's Customer Events tester to check product views and checkout events once, under each applicable consent state. Review any app that injects schema or analytics.
8. Measure Lighthouse mobile and Core Web Vitals on representative product pages after actual media, apps and consent settings are installed. **A mobile score above 90 is a target. A production performance score is pending.** The inherited store-based Lighthouse workflow now runs only by explicit manual selection.

## Known boundaries

Checkout supports guest retail, one-time merchandise through the tokenless Storefront Cart API. Its inventory and pricing behaviour on a real store remains a release acceptance item. Required selling plans, company-location pricing, personalised properties, recipient gift cards and combined listings need additional purchase inputs. Related pack and accessory products may have up to 250 variants. Cart transformations that replace requested merchandise require verification.

Offer prices come from Shopify catalogue variants and available quantity breaks. Address-dependent promotions and the buyer's final tax and shipping belong to checkout. Direct checkout creates a separate cart. The optional Add to cart action adds the selected merchandise to the ordinary Online Store cart. [Bundle guide](bundles-and-checkout.md)

Template layout and static settings are shared by products assigned to that template. Separate templates and product metafields supply independence. Pasted content remains editable by block, with Shopify's field and template size limits. [Landing-page guide](landing-pages.md) · [Custom integration guide](custom-landing.md)

[Visual review and all screenshots](visual-review.md)

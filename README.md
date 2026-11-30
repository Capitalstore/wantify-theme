# Wantify Theme 3.0

A Shopify Online Store 2.0 theme built on Dawn 16.2.0. On phones the product gallery leads into the title, price, editable benefits, options, quantity offers and purchase button. Tablet and desktop layouts place the gallery beside the purchase panel. The homepage retains the approved 2.1 editorial design.

**[Download the Shopify installation ZIP](dist/wantify-theme-3.0.0.zip)** · [Download the screenshots](dist/wantify-3.0.0-previews.zip) · [Theme settings and bundle setup](docs/wantify-3.md) · [Tests and visual review](docs/qa-3.md)

## Install in an unpublished theme

1. Download the file above. In Shopify admin, open **Online Store → Themes → Theme library → Import theme → Upload ZIP**. Depending on admin version, the action may appear under **Add theme**.
2. Open the uploaded theme in the editor. Choose a logo or wordmark, review your colour schemes, and configure your customer support page under **Theme settings → Wantify storefront**.
3. Add products, prices, media and stock in Shopify. Configure store policies, payments, markets and shipping. The homepage can use the published catalogue immediately.
4. In the template selector, open **Products → Default product** or **Products → wantify** and preview a product. Create a separate template for each independent campaign. Follow the assignment and draft-preview instructions in the landing-page guide.
5. Complete the development-store checkout and accessibility checks before publishing. Theme upload, preview and publication are separate Shopify actions.

## Merchant documentation

| Task | Guide |
| --- | --- |
| Configure the 3.0 product page, real discounts and sticky bar | [Wantify 3.0 settings](docs/wantify-3.md) |
| Set up home, support, tracking, markets, media and branding | [Merchant guide](docs/merchant-guide.md) |
| Build two product pages that can change independently | [Landing-page creation](docs/landing-pages.md) |
| Paste generated Liquid or HTML and reuse the native purchase controls | [Custom landing integration](docs/custom-landing.md) |
| Generate copy and code for another product | [Reusable ChatGPT prompt](docs/landing-page-prompt.md) |
| Use separately priced pack SKUs with the classic template | [Bundle and discount configuration](docs/bundles-and-checkout.md) |
| Inspect measured results and remaining store checks | [3.0 verification and limitations](docs/qa-3.md) |

## Preview

The screenshots use the shipped Liquid, CSS and JavaScript with a local sample catalogue. Open the visual review for the mobile, tablet, desktop and Dawn comparisons. [3.0 screenshots and measurements](docs/qa-3.md)

## Source and verification

The repository is the theme root. The default and `wantify` product templates use the new landing hero. Select `classic` for the preceding Wantify purchase layout or `dawn` for the original Dawn product layout. The homepage and landing header have independent settings.

```sh
shopify theme check --path .
node --test tests/order.test.mjs tests/bundle.test.mjs
python tests/validate.py dist/wantify-theme-3.0.0.zip
```

Package with `shopify theme package --path .` and copy the reported file to `dist/wantify-theme-3.0.0.zip`. Run the archive validator after packaging. [Browser test and screenshot commands](docs/qa-3.md#reproduce)

## Licence and artwork

Shopify's original Dawn licence governs its source. The ZIP includes a copy under `assets/wantify-dawn-license.txt`. The included campaign imagery is AI-generated. Use the image pickers to supply your own photography. The homepage uses Instrument Serif. The product hero defaults to Inter. Its SIL Open Font License ships in `assets/wantify-editorial-license.txt`. The preview catalogue lives under `tests/media`. The [2.1 release](https://github.com/Capitalstore/wantify-theme/tree/69a91e8d4c4a97232a8ec654d9ae278bd5532f7a) preserves the approved homepage and previous purchase implementation. The [1.0 tag](https://github.com/Capitalstore/wantify-theme/tree/wantify-v1.0.0) preserves the previous release. [Original licence](LICENSE.md)

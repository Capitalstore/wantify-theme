# Wantify Theme 2.1

An Online Store 2.0 theme for a multi-product shop. The default product page pairs a photographic gallery with a configurable purchase panel. On phones the shopper sees the title and price first, can swipe or enlarge the image, and can buy the current selection from the sticky bar. The homepage uses a full-width campaign photograph and an editorial collection grid. Collection, search, cart, blog, contact and password templates come from Dawn 16.2.0.

**[Download the installable theme ZIP](dist/Wantify-Theme-2.1.0.zip)** · [Merchant guide](docs/merchant-guide.md) · [Testing and release status](docs/testing.md)

The homepage and product landing pages have separate header settings. Product pages default to a centred logo with a customer care link. [Header configuration and presets](docs/merchant-guide.md#configure-the-header)

## Install in an unpublished theme

1. Download the file above. In Shopify admin, open **Online Store → Themes → Theme library → Import theme → Upload ZIP**. Depending on admin version, the action may appear under **Add theme**.
2. Open the uploaded theme in the editor. Choose a logo or wordmark, review your colour schemes, and configure your customer support page under **Theme settings → Wantify storefront**.
3. Add products, prices, media and stock in Shopify. Configure store policies, payments, markets and shipping. The homepage can use the published catalogue immediately.
4. In the template selector, open **Products → Default product** or **Products → wantify** and preview a product. Create a separate template for each independent campaign. Follow the assignment and draft-preview instructions in the landing-page guide.
5. Complete the development-store checkout and accessibility checks before publishing. Theme upload, preview and publication are separate Shopify actions.

## Merchant documentation

| Task | Guide |
| --- | --- |
| Set up home, support, tracking, markets, media and branding | [Merchant guide](docs/merchant-guide.md) |
| Build two product pages that can change independently | [Landing-page creation](docs/landing-pages.md) |
| Paste generated Liquid or HTML and reuse the native purchase controls | [Custom landing integration](docs/custom-landing.md) |
| Generate copy and code for another product | [Reusable ChatGPT prompt](docs/landing-page-prompt.md) |
| Configure genuine pack prices, savings and extras | [Bundle and discount configuration](docs/bundles-and-checkout.md) |
| Inspect measured results and remaining store checks | [Testing report and limitations](docs/testing.md) |

## Preview

These are Chromium captures of theme sections rendered with an offline catalogue fixture. Product names, variants and prices in the previews are sample data. The installable template reads the merchant's catalogue.

[Compare the 2.1 headers](docs/previews/headers-2.1.jpg) · [View the 2.0 design review and Dawn comparisons](docs/visual-review.md) · [Download all screenshots](dist/Wantify-2.0-visual-previews.zip)

## Source and verification

The repository is the theme root. The alternate layout is `layout/wantify.liquid`. The homepage, default product and `product.wantify` templates select it explicitly. Choose **Products → dawn** to use the preserved Dawn product layout. The product section and its snippets produce the gallery, option controls and offer data. Two browser modules resolve selected variants, update displayed totals and open an isolated Shopify checkout or the ordinary cart according to the merchant’s settings. The renderer and test dependencies live under `tests/`.

Run these checks from the repository root using Node 24+, Python 3 and Shopify CLI.

```sh
shopify theme check --path .
node --test tests/order.test.mjs
python tests/validate.py dist/Wantify-Theme-2.1.0.zip
```

To rebuild, run `shopify theme package --path .`, copy its reported ZIP to `dist/Wantify-Theme-2.1.0.zip`, then run the archive validator. The source repository contains guides, fixtures and tests. The install ZIP contains the Shopify theme directories and release notes at its root.

## Licence and artwork

Shopify's original Dawn licence governs its source. The ZIP includes a copy under `assets/wantify-dawn-license.txt`. The included campaign imagery is AI-generated. Use the image pickers to supply your own photography. The default display face is Instrument Serif. Its SIL Open Font License ships in `assets/wantify-editorial-license.txt`. The preview catalogue lives under `tests/media`. The [1.0 tag](https://github.com/Capitalstore/wantify-theme/tree/wantify-v1.0.0) preserves the previous release. [Original licence](LICENSE.md)

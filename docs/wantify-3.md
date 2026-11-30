# Configure a Wantify 3.0 product page

## Install and preview

1. Download **wantify-theme-3.0.0.zip** and keep it compressed. In Shopify admin open **Online Store → Themes → Theme library → Import theme → Upload ZIP**. Some admin versions use **Add theme**.
2. Open **Edit theme** on the new library entry. Choose **Products → Default product** and select a real preview product. Add product images, prices and stock in the catalogue. The installation ZIP is linked from the [release README](../README.md).
3. For an independent campaign choose **Create template**, base it on **wantify**, and give it a unique name. In the unpublished theme editor, preview the product against that template. Shopify's product-admin template picker uses the published theme. Assign the template on the product record when it becomes available there. [Template assignment guide](landing-pages.md)
4. For checkout tests, open the standalone preview of the unpublished theme. The purchase action inside the visual editor displays an editor notice.

## Editor settings

| In the editor | What the merchant can change |
| --- | --- |
| Home page → Wantify header / Product landing header → Wantify header | Independent logo image or wordmark, four presets, logo position and width per device, height, spacing, solid or transparent background, sticky behaviour, border, announcement, menus, hamburger, search, cart, account and support actions, icon appearance and header visibility. The landing defaults include a centred logo and policy links where available. [Header guide](merchant-guide.md#configure-the-header) |
| Wantify landing hero | Page width, phone inset, section padding, gaps, information alignment, background colour or gradient, text and accent colours, font family, desktop and mobile title size, weight, body size and motion. |
| Gallery | Frame ratio on desktop and phone, crop or fit, radius, image zoom, optional badge and a shortcut to a product video. The catalogue supplies media, alt text and variant-image associations. |
| Title, subtitle, rating and price blocks | Use the product title or a campaign override. Supply a short subtitle directly or in the multi-line text metafield `wantify.summary`. Toggle compare-at price and percentage badge. A review summary requires both the genuine standard rating and a positive count. |
| Benefit blocks | Up to five. Edit each text, icon or uploaded icon image independently. For shared templates, use single-line product metafields `wantify.benefit_1` through `wantify.benefit_5`. Empty benefits stay hidden. |
| Variant options | Choose swatch buttons or dropdowns. Colour or image swatches use Shopify option-value swatch data. Size and other product options appear from the catalogue. Supply a size-guide page or the rich-text product metafield `wantify.size_guide`. |
| Bundle selector and offer blocks | Enable offers, set their heading, reorder them and choose the initial offer position. Each offer has a title, number of units, discount percentage and matching code, optional badge and image, per-unit variant choice and colours. Choose money, percentage or both for the savings label. The hero controls card radius, selected background and selected outline. |
| Manual quantity and accessory | Enable the manual quantity setting and its block when bundles are off. While bundle selection is active it supplies the quantity. An optional accessory block shows its catalogue picture, name, live price, compare-at price and a short editable benefit. The customer can select or remove it before buying. |
| Purchase, trust and service blocks | Primary action, optional secondary cart button, label, arrow, height, radius and colours. Keep or remove Secure Checkout and enabled payment methods. Enter actual delivery and returns terms. |
| Sticky purchase bar | Disabled, outside the main button's viewport, or only after scrolling beyond it. Set label, thumbnail visibility, background, text colour and radius. Thumbnail follows the main variant and amount follows the complete selection. |
| Blocks and app integrations | Drag, remove, duplicate or hide supported blocks. Use block visibility for device-specific content and adjust margins where provided. The gallery and purchase panel sit side by side on larger displays. Compatible review and other apps may supply a native app block. |

## Configure offers

Start with the three supplied offers. The first is selected in a fresh installation. Edit individual offers or add up to eight, with one to ten units each. Offer order determines the default position. Use a neutral badge unless the store can substantiate a popularity or value claim.

- **Full catalogue price.** Leave percentage at zero and code empty. The cart receives the chosen quantity of the selected variant, or the exact per-item selections for a mixed offer.
- **Catalogue quantity tier.** Configure an eligible quantity price break in Shopify for the variant and buyer context. The card calculates the tier by SKU. Enter a percentage only if that tier actually delivers it. For example, two units priced at £23.96 each total £47.92. A mixed pair can qualify differently when the two units have different SKUs.
- **Shopify product discount code.** Create the product-level percentage code in Shopify with the intended products, markets, minimum quantity and combination rules. Enter that code and its percentage on the offer. The theme asks Shopify for a market-specific cart quote. A card shows the promotional price only after Shopify confirms the code, merchandise, quantities, currency and discounted total. Use the original published code and check each eligible market. Editing a theme setting cannot create a discount in Shopify.
- **Mixed bundles.** Enable **Choose a variant per item**. Within the selected card, choose a finish, size or other combination for each item. Matching SKUs aggregate into one line. With differently priced units the card labels its per-item figure as an average. On large catalogues Shopify's section renderer resolves each item's option choices.
- **Separate fixed-price pack SKU.** For a separately stocked pack with its own price, use the preserved classic template and its catalogue-pack option. [Classic pack setup](bundles-and-checkout.md)

Buy now opens a separate native checkout for the selection. Add to cart adds to the ordinary cart, retains its existing codes when submitting the offer code, and verifies the new lines. A price or inventory change stops direct checkout. If a cart add may already have succeeded, the buyer gets a cart-review link and repeat adding is disabled. Delivery, duties and taxes depend on Shopify's checkout and the buyer's details.

## Build the rest of the page

Choose **Add section** to add cinematic image or video, a lifestyle banner, icon benefits, feature cards, a bento grid, image with text, problem and solution, before and after, how it works, a comparison table with a differences filter, UGC videos, testimonials, customer photo reviews, specifications, FAQ, delivery and returns, guarantee, trust information or a final purchase CTA. The imagery, headings, tiles, quotes, video, layout and spacing belong to the template or a connected dynamic source. Supply authentic reviews and licensed customer media. The default product template contains a hero, product-media banner, product details and closing action.

Use the global merchant guide for policies, support, tracking, languages and markets. The custom landing section also accepts editable HTML or Liquid and scoped CSS. [Merchant guide](merchant-guide.md) · [Custom landing integration](custom-landing.md) · [Testing and limitations](qa-3.md)

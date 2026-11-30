# Classic template offers, pricing and checkout

This guide describes **Products → classic**, the preserved 2.1 implementation. For Buy 1/2/3 using the 3.0 hero, per-item variants and Shopify-confirmed pricing, use the [3.0 merchant guide](wantify-3.md#configure-offers).

## Choose how Shopify will charge

| Model | Merchant setup | Checkout contents |
| --- | --- | --- |
| Single or custom quantity | Set a price, stock policy and optional compare-at price on the main variant. Enable **Allow custom quantity** if appropriate. | The chosen variant and requested quantity |
| Quantity offer | Add a **Bundle offer** block, choose **Quantity of primary variant** and enter the unit count. | That many units of the shopper's selected primary variant |
| Fixed-price pack | Create a fulfilable pack product with its own catalogue variant, stock and price. In a bundle block select **Separately priced catalogue pack**, then choose that product. | One unit of the selected pack SKU |
| Optional extra | Enable **Optional extra**, select a product and supply its benefit. Set its price and any genuine compare-at discount in Shopify. | One unit of the chosen extra variant, only after the shopper opts in |

A quantity card alone grants no discount. Set a real catalogue pack price for a predictable fixed total. For example, if a pair should have a special price, create a two-unit pack in Shopify and set that price on the pack variant. Use a truthful catalogue compare-at price to display savings. Use separate pack variants for finishes or sizes and show those choices explicitly. A fixed pack ships as its own SKU. Maintain its stock separately or use compatible inventory synchronisation. Component-level pack stock is a fulfilment concern.

The card can also use a Shopify quantity price break where Liquid supplies one for the current variant and buyer context. The storefront checks quantity rules and tracked inventory. Comparing the catalogue reference price with the applicable line price supplies the amount and percentage shown. An ordinary quantity offer without an applicable markdown displays its actual total. Use neutral offer titles such as “Set of two”. The editor lets a merchant enter a label or badge, so review any savings words in that copy against the actual checkout.

For Shopify automatic discounts, configure the rule under **Discounts**, including eligible items, quantities, markets and combinations. The theme displays a specific conditional discount only when Shopify returns an actual changed subtotal, or when the relevant price break already exists in Liquid. An updated subtotal requires a second click. Rules dependent on address, buyer identity or checkout entry are ultimately calculated by Shopify. Advanced promotions can use a compatible Shopify Function or discount app. Core quantity offers and catalogue packs use Shopify's own prices and require no paid app. [Shopify discounts](https://help.shopify.com/en/manual/discounts)

## Configure cards and extras

1. Select the correct product template. Enable **Offer cards**, retain the standard single option and add one block per extra offer.
2. Set each card title, pricing source, quantity or pack product. Optionally add a catalogue image, badge, background and border. Choose **Savings on offer cards** to show the amount, percentage or both. Price fields are edited in the Shopify catalogue.
3. For a pack with several variants, the buyer first selects the pack card, then chooses the pack variant. Primary-product colour controls are hidden while the pack is selected.
4. Enable and select the extra on the hero. It starts unchecked. The shopper can choose an accessory variant and add or remove it before checkout.
5. Change between single, pack and quantity cards. The single card resets the primary quantity to its minimum. The main price covers the offer. The subtotal and sticky button reflect the entire selection including the extra. Unavailable variants and invalid quantities prevent purchase.
6. Disable offers or the extra on one independent template to remove their controls from that campaign.

## Existing carts and price changes

**Buy now starts a separate Shopify Storefront API cart for the current selection.** The theme passes only selected variant IDs, quantities and the active market country to the tokenless `cartCreate` mutation. It leaves the Online Store Ajax cart intact. A shopper returning to the ordinary storefront can continue using their previous cart. Abandoned attempts may leave unused Shopify carts and cannot place an order.

The theme disables repeat submission while the request is running. Missing or extra lines, changed quantities, stock warnings, GraphQL errors or a currency mismatch stop the redirect and show a message. If only the subtotal changes, the theme presents the new amount for confirmation. Changing a selection discards that quote. A successful response navigates to Shopify's returned HTTPS checkout URL. Buyer addresses, payment details, shipping, tax and final authorisation belong to Shopify. Browser storage contains no checkout credentials.

**Add to cart** sends the selected pack or units plus any opted-in accessory to the localised Shopify Ajax Cart API. It opens the existing cart after Shopify accepts the request. A rejected or interrupted request shows an error and a cart link so the buyer can inspect what Shopify recorded before trying again. The **Buy now and Add to cart** setting displays both actions.

The standard Dawn cart, drawer and accelerated buttons remain available in the ordinary store templates. The dedicated landing layout has one purchase system. The visual editor suppresses checkout navigation so editing can continue. [Shopify Storefront API authentication](https://shopify.dev/docs/api/storefront) · [cartCreate](https://shopify.dev/docs/api/storefront/2026-10/mutations/cartCreate)

## Scope to verify for a catalogue

The purchase path handles retail one-time merchandise. Use the ordinary Dawn selling experience or extend the checkout input for required selling plans, B2B company-location identity, personalised line-item properties, gift-card recipients and combined listings that switch product URLs. The main option selector asks Shopify to resolve option-value combinations through Section Rendering. Pack and extra pickers use the related product's Liquid variant list, limited to 250 variants. A larger related product is omitted. Shopify Bundles or other cart transformations that expand or substitute parent lines require a store test because the theme verifies the exact requested merchandise.

A new guest checkout does not import discount codes, gift cards, cart notes or app attributes from a pre-existing cart. Configure discounts that should apply to this funnel in Shopify, and test real checkout attribution and customer login behaviour for the chosen market. The storefront API version is pinned in `assets/wantify-order.js`. Review it against Shopify's API support window during theme maintenance. [API versioning](https://shopify.dev/docs/api/usage/versioning)

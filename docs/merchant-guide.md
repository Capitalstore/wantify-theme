# Merchant guide

## Set up your brand

Open the Wantify theme in **Online Store → Themes → Edit theme**. Upload a logo under **Theme settings → Logo** or enter your wordmark under **Wantify storefront**. The landing header displays it without a link. The homepage defaults to catalogue and customer care links. Select a navigation menu in the brand header to display up to five of your own links.

Choose the included Instrument Serif or your theme heading face under **Wantify storefront**. Use **Typography** for theme heading and body fonts and scales, **Layout** for page width, **Buttons** for radius and border, and **Product cards** for the frame radius used by Wantify images and offers. **Wantify storefront → Mobile side spacing** sets the page gutter. Set a light background, readable text and a solid primary button in **Colours**. Heading, body and button colours come from the selected colour scheme. A change to a shared scheme affects every section using it.

## Build the homepage

| Section | What to edit |
| --- | --- |
| Wantify brand header | Optional announcement. Use a shipping claim only if it matches your configured shipping rates. |
| Wantify home hero | Headline, italic second line, introduction, button, contrast and separate desktop and phone campaign photos. The default button opens the catalogue. |
| Wantify service strip | Customer care and checkout information. Links to shipping and returns appear when the corresponding Shopify policies have content. |
| Wantify product edit | Pick a collection, heading and number of products. Leaving the collection empty uses all published products. Each card opens that product's assigned template. |
| Wantify editorial story | Brand introduction and image position. The included morning photograph can be replaced or switched off. |
| Wantify collections | Select the collections to feature. |
| Wantify customer care | Short footer statement, policy links and market/language selectors when multiple choices are available. |

Use the eye icon to hide a section, drag it to change its position, or use **Add section** to extend the page. Storefront sections in the Wantify category are designed for the Wantify layout. A store with an empty catalogue shows its editorial content until products are published.

## Configure customer care

1. Add contact, shipping, returns and privacy information in Shopify. Complete applicable policies under **Settings → Policies**.
2. Create a support page. The supplied standard `contact` page template includes Dawn's contact form. Select this page in **Wantify storefront → Customer support page**. The footer uses the store email address when the page setting is empty.
3. Enter your order-status portal or tracking-page URL under **Order tracking link**. A customer's order-specific status link is also available from Shopify's own order confirmation.
4. Add delivery, returns and guarantee text to each product's hero or detail sections. The theme leaves these claims empty until you supply them.

## Products, photography and reviews

Use **Products** in Shopify admin for variant names, option values, pricing, compare-at prices, inventory and media. Add descriptive alt text. The first product image receives loading priority. Remaining images load on demand. Uploaded product videos use native controls. Supply captions and a transcript for demos with meaningful audio.

Use Shopify category swatches for colour options. The product hero can use buttons with or without swatches, or dropdowns. A title override and short description are available for each campaign. Benefit blocks can use Dawn icons or uploaded artwork. Each block has its own text, icon, position and visibility. The three starter blocks can read single-line text product metafields named `wantify.benefit_1`, `wantify.benefit_2` and `wantify.benefit_3`. Add a fourth or fifth block and choose the corresponding metafield if needed. A text override takes precedence. Empty benefits disappear.

Choose the desktop and mobile gallery ratios separately. **Show whole image** preserves the entire frame. The image viewer supports 2× magnification and panning. Associate variant images in the Shopify catalogue. Define an option named Size on sized products and the regular option picker displays it. Supply a page under **Size guide page**, or fill the product’s rich-text metafield `wantify.size_guide` for a product-specific guide.

In the product hero, set **Purchase buttons** to Buy now, Add to cart, or both. The direct action is the default. Select the mobile bar behaviour and colours separately. Add delivery and returns copy that matches the policies for the applicable market.

Genuine rating summaries read the standard product metafields `reviews.rating` and `reviews.rating_count`. Both a rating and a positive count are required. Customer stories use quotations you supply. The feature grid and product hero accept app blocks when an installed app provides one. Place a reviews widget once and check whether it emits its own product structured data.

## UK and US markets

Configure market countries, domains/language folders and pricing in **Settings → Markets**. Enable the intended GBP and USD payment and settlement arrangements in Shopify. Publish the storefront languages you use. Theme locale files include British-English default copy and US English. Merchant-written headings and rich text can be translated with Shopify's translation tools where the setting type supports them.

The initial price comes from Liquid in the current market. Selections use that same currency, and the checkout request includes the active country. Enabled payment icons come from Shopify. Individual payment methods can also depend on buyer, market and device at checkout.

## Daily edits

Choose the correct product template and preview product before editing. Use the mobile preview to check the selected offer, error messages and sticky purchase bar. The purchase button in the visual editor stays inside the editor. Use the standalone storefront preview to exercise checkout. [Landing-page guide](landing-pages.md) · [Checkout guide](bundles-and-checkout.md)

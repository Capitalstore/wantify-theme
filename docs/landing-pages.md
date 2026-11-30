# Create an independent product landing page

## Create and assign the template

The default product template already uses the 3.0 landing hero. The `wantify` template provides a starting point for independent campaigns. The `dawn` template retains the original product layout.

1. Open the Wantify theme editor. Select **Products → wantify** and choose a real preview product in the editor.
2. Select **Create template**. Enter a distinct name such as `reading-lamp`. In **Based on**, choose `wantify`. The source template carries the dedicated layout with it.
3. Save the template. In **Products**, open the intended product and choose the new **Theme template**. Save the product.
4. Repeat for the next product. For example, base `stoneware-mug` on `wantify`, choose that second product as the editor preview context and assign its own template.
5. Change an offer or section order on the lamp template, then preview the mug. The mug should retain its own arrangement.

Shopify's product-admin template picker uses the published theme's templates. While working exclusively on an unpublished theme, preview the template and selected product in the theme editor. For QA, use the theme's preview link and select the alternate view using `view=reading-lamp` on the product URL, preserving its existing preview parameters. Finish the product-admin assignment when that template is available in the published theme. [Shopify template management](https://help.shopify.com/en/manual/online-store/themes/theme-structure/templates)

For source-controlled changes, copy `templates/product.wantify.json` to `templates/product.reading-lamp.json`. Keep `"layout": "wantify"` and one `wantify-landing` section. Choose each product's template on the product record. Any filename suffix works. The explicit layout controls funnel isolation.

## Decide what belongs to a product

| Scope | Examples | Where to change it |
| --- | --- | --- |
| Store-wide | Logo, support destination, shipping policies, available markets, definition of a colour scheme | Global theme settings or Shopify admin |
| Products sharing one template | Section order, enabled sections, offer blocks, selected accessory, static pasted code | Theme editor, with that template selected |
| One product | Title, media, description, variant prices, stock, metafield values | Product record |
| One independent campaign | Palette selection, headlines, benefit icons, FAQ, guarantees, videos, custom code and unique pack mapping | A dedicated alternate product template, with optional product metafields |

A template edit reaches all products assigned to it. Creating separate templates gives each campaign its own settings and order. For a distinct palette, create a separate scheme and select it in that campaign's sections. Wantify product landing pages share their landing header. The homepage has separate header settings. The footer and global typography are shared. Each landing hero has its own typography controls.

For a repeatable summary, create a product metafield under **Settings → Custom data → Products** with namespace and key `wantify.summary` and type **Multi-line text**. Enter a value on each product. The hero reads the summary after any explicit section override. Suitable image, product-reference and text metafields can also be connected using the dynamic-source icon beside compatible editor settings. Metafields store content. The JSON template determines section ordering.

## Compose the page

Keep one **Wantify landing hero**. Set gallery framing, zoom, variant control, quantity, offer cards, optional extra, payment icons, delivery copy and mobile bar. Add or remove individual benefit blocks and select their visibility and icons. The catalogue supplies price and availability.

Use **Add section** to choose any of the following presets.

- Editorial stories for image with text, problem and solution, guarantees and a secondary purchase CTA.
- Feature grids for benefits, steps, features, genuine quotations and customer reviews. A review app can supply an app block.
- Films for a single demonstration or a gallery of customer-supplied videos and transcripts.
- Cinematic banners, bento layouts, customer photo reviews and icon strips.
- Paired before-and-after photography and comparison tables with named columns.
- Expandable rows for specifications, FAQ, delivery and returns, or trust details.
- A service strip with policy links and an optional row of genuine payment method icons.
- Custom landing sections with multiple HTML or Liquid blocks and per-block CSS.

The eye icon hides an optional section. Use **Duplicate** to reuse a story or group of details. For a secondary CTA, set the button label on the story. Product-page story CTAs bring the buyer back to their current purchase options. Custom code can also invoke Buy now directly. [Custom landing guide](custom-landing.md)

## Inspect the shopper journey

Open each product's own URL in the intended market. Check the visible brand mark, customer support and legal destinations. Review product descriptions, app content and pasted HTML for outgoing links. Merchant-provided content can introduce navigation. Select a different variant, try a bundle, cancel it, toggle the extra and scroll past the main button on mobile. Confirm the subtotal before opening checkout. [Store acceptance checklist](qa-3.md)

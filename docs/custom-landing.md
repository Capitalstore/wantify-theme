# Paste a landing page and keep the native checkout

Keep one **Wantify landing hero** on the product's own template. The hero owns variant selection, quantity, offers, upsells and checkout. Add **Wantify custom landing**, set its width, colour scheme and vertical spacing, then add a **Custom Liquid** or **Custom HTML** block. Duplicate the block to split a longer page. Each block has a separate **Scoped CSS rules** field.

## A first Liquid block

Paste this into **HTML and Shopify Liquid**. On a product template Shopify resolves the current product. The link returns visitors to their existing offer selection.

```liquid
<section class="product-story">
  <h2>A closer look at {{ product.title | escape }}</h2>
  {% if product.metafields.wantify.summary.value != blank %}
    <p>{{ product.metafields.wantify.summary.value | escape | newline_to_br }}</p>
  {% endif %}
  <a class="wf-btn" href="#wantify-choices" data-wantify-action="choose">
    Choose your offer
  </a>
</section>
```

Paste the rules below into the **same block's CSS field**. The theme wraps rules in a browser-native `@scope` targeted to that block instance. Each duplicate gets a unique scope. For older browsers without CSS scope support, the unstyled semantic content and theme component classes remain usable.

```css
.product-story { max-width: 46rem; margin-inline: auto; }
.product-story p { margin-block: 1rem 1.5rem; }
@media (max-width: 600px) {
  .product-story .wf-btn { width: 100%; }
}
```

For plain HTML, add a **Custom HTML** block and paste markup with ordinary text, images or headings. To buy the current selection, use a button. This invokes the same validation, loading state and Shopify cart request as the native CTA.

```html
<button type="button" class="wf-btn" data-wantify-action="buy">
  Buy my selection
</button>
```

## Reusable presentation

| Class | Use |
| --- | --- |
| `wf-btn` | Primary action using the current colour scheme, radius and border |
| `wf-kicker` | Short editorial label |
| `wf-lead` | Introductory paragraph |
| `wf-prose` | Rich text, paragraphs and readable line length |
| `wf-feature-grid`, `wf-feature` | Responsive feature grid and individual cards |
| `wf-pair` | Side-by-side photographs |
| `wf-wrap` | Site-width container. Use it inside a full-width section that needs a contained row. |

Use an `h2` within a story. The product hero supplies the page's `h1`. Fill image dimensions, use responsive images, and defer below-the-fold media. Keep identifiers unique when duplicating blocks.

## JavaScript integration for theme developers

Most generated pages need only the two action attributes above. For a richer interface, use a theme asset that runs after the product component is registered. The public surface is one `wf-landing` element per 3.0 funnel. The classic template uses `wantify-purchase`.

```js
const purchase = document.querySelector('wf-landing, wantify-purchase');
if (purchase) await customElements.whenDefined(purchase.localName);
if (purchase) {
  const state = purchase.state;
  // state contains offer, variantId, quantity, upsell, valid, subtotal and lines.
  document.addEventListener('wantify:change', event => {
    const { subtotal, currency, valid } = event.detail;
    // Render an optional local summary using these values.
  });
}
```

| Call | Behaviour |
| --- | --- |
| `await purchase.setVariant(id)` | Resolves a main-product variant through the current Shopify section. Accepts a catalogue variant ID and returns success or failure. |
| `purchase.selectOffer(id)` | Selects an available offer. Pass the current template's offer radio value, or the ID of the one-unit offer to return to a single item. |
| `purchase.setQuantity(n)` | Sets a whole-number quantity when the manual quantity input is available. Read `state.valid` for stock and quantity-rule validity. |
| `purchase.setUpsell(true / false)` | Explicitly adds or removes the configured extra. Use this only in response to an informed shopper choice. |
| `purchase.buy()` | Validates the selection and performs the template’s configured primary purchase action. |
| `wantify:change` | Bubbling DOM event after state updates. Carries the selected lines, validity, currency and current displayed subtotal. |

Liquid price units use hundredths of a major currency unit in the supplied interface. For example, `2995` in GBP represents £29.95. The `state` getter describes the catalogue selection. For a verified 3.0 offer, `subtotal` contains the confirmed merchandise amount. If a fresh checkout quote changes, the hero stops the purchase and reports it. The classic template handles a changed subtotal with explicit shopper confirmation and has a variant dropdown for catalogue packs. Resolve current offer IDs from the DOM of the assigned template. Pasting merchant or sample IDs into reusable code would tie it to one campaign.

## Shopify editor limits

- **Custom Liquid** accepts HTML plus supported Liquid. Each setting has a **50 KB** limit. Shopify validates syntax on save. Product templates expose `product` and global storefront objects. The setting cannot use `layout`, `content_for_header`, `content_for_layout`, `content_for_index`, `section`, `javascript`, `stylesheet`, `schema` or `settings`. Move theme-file logic to source-controlled sections and snippets. [Shopify input settings](https://shopify.dev/docs/storefronts/themes/architecture/settings/input-settings#liquid)
- **HTML** accepts a fragment. Shopify removes document wrappers and closes unclosed tags. Use the Liquid block for dynamic product expressions. Shopify documents the 50 KB field limit specifically for Liquid. The HTML setting documentation gives no separate per-field byte figure. The enclosing JSON template has a **512 KB** limit, with up to **25 sections** and **50 blocks per section**. Split long content by story and keep large media in Shopify Files. [HTML settings](https://shopify.dev/docs/storefronts/themes/architecture/settings/input-settings#html) · [Theme limits](https://shopify.dev/docs/storefronts/themes/architecture/limits)
- **Scoped CSS rules** accepts CSS rules local to the Wantify block. Embedded style tags, external style sheets and executable scripts in pasted markup can affect the entire document. Use the separate CSS field for scoped rules and keep executable integrations in reviewed theme assets. Shopify's built-in Custom CSS boxes have their own limits of 500 characters per section and 1,500 across the theme. [Shopify Custom CSS](https://help.shopify.com/en/manual/online-store/themes/customizing-themes/edit-code/add-css)
- The merchant can visually edit an entire paste block, reorder it, change its spacing and choose its scheme. For separately editable headlines, images, benefits and purchase choices, add native Wantify sections or implement a section schema in the theme source. Liquid setting contents also have translation and dynamic-source limits. Verify each language or provide equivalent content using supported product metafields. [Shopify input settings](https://shopify.dev/docs/storefronts/themes/architecture/settings/input-settings)

Use the prompt template for repeatable product-specific drafts. [Reusable generation prompt](landing-page-prompt.md)

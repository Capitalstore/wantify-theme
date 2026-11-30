# Wantify 2.0 visual review

At 390 px the product title starts 86 px below the top of the screen. With the same lamp in Dawn it starts at 663 px. Wantify shows the positioning statement and current price before the first photograph. The mobile purchase bar carries the selected total and action while the main button is outside the viewport.

[Compare the first mobile screen](previews/v2/comparison-390.jpg) · [Compare the first desktop screen](previews/v2/comparison-1440.jpg)

## Screenshots

Each row opens the full-resolution JPEG for that viewport. The hero files isolate the gallery and purchase panel. The first-screen captures preserve the sticky bar. Full-page and hero captures hide the fixed bar during the screenshot so it does not cover the underlying content.

| Viewport | Full homepage | Full product | Product hero | First product screen |
| --- | --- | --- | --- | --- |
| 390 × 844 | [Home](previews/v2/home-390.jpg) | [Product](previews/v2/product-390.jpg) | [Hero](previews/v2/hero-390.jpg) | [First screen](previews/v2/viewport-390.jpg) |
| 430 × 932 | [Home](previews/v2/home-430.jpg) | [Product](previews/v2/product-430.jpg) | [Hero](previews/v2/hero-430.jpg) | [First screen](previews/v2/viewport-430.jpg) |
| 768 × 1024 | [Home](previews/v2/home-768.jpg) | [Product](previews/v2/product-768.jpg) | [Hero](previews/v2/hero-768.jpg) | [First screen](previews/v2/viewport-768.jpg) |
| 1440 × 1000 | [Home](previews/v2/home-1440.jpg) | [Product](previews/v2/product-1440.jpg) | [Hero](previews/v2/hero-1440.jpg) | [First screen](previews/v2/viewport-1440.jpg) |
| 1920 × 1080 | [Home](previews/v2/home-1920.jpg) | [Product](previews/v2/product-1920.jpg) | [Hero](previews/v2/hero-1920.jpg) | [First screen](previews/v2/viewport-1920.jpg) |

[Download the 24-image archive](../dist/Wantify-2.0-visual-previews.zip)

## Review notes

| View | What changed after inspection |
| --- | --- |
| Phone | The first iteration dropped the sticky button when the form entered view. It now follows the main button itself. At both 390 and 430 px the first screen shows a purchase action. The gallery stays full width. The last card in an odd-sized homepage collection spans both columns. |
| Tablet | Tightened the campaign headline and widened its text column. At 768 px it clears the lamp and sits on the lighter portion of the photograph. Both gallery and purchase panel fit side by side, with the main button starting at 612 px. |
| Desktop | Kept the title, swatches, set prices, stepper and purchase action together beside one large image. The main button starts at 670 px at 1440 and 692 px at 1920. Thumbnail navigation exposes alternate views without stacking the entire gallery above the story. |

The homepage uses an editable two-line serif headline, a separate phone image slot, a product edit, large editorial imagery and a compact customer-care footer. The product uses catalogue-backed names, offers and prices. The screenshots use a fictional lamp catalogue and AI-generated artwork. Reviews, popularity badges and payment logos were omitted from this fixture.

## Dawn reference

The comparison uses the original repository commit `779b2830977d6c9ebc817422e09de21885c33217`. The renderer loads its actual main-product, thumbnail, pricing and header sections, original preset, CSS and Assistant typeface. Both themes use the same images, product, currency and browser viewport. The reference captures include the header and product section. Platform-rendered accelerated payment widgets and Shopify app injections require a store. These images support a visual comparison of layout and purchase hierarchy. Conversion performance requires shopper data.

[Original Dawn at 390 px](previews/v2/dawn-390.jpg) · [Original Dawn at 1440 px](previews/v2/dawn-1440.jpg) · [Technical report and pending live-store checks](testing.md)

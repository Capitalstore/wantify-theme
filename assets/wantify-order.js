// Shopify Liquid outputs money in hundredths, including zero-decimal currencies.
export function unitPrice(variant, quantity) {
  return variant.breaks.reduce((price, tier) => quantity >= tier.min ? Math.min(price, tier.price) : price, variant.price);
}

export function validQuantity(variant, quantity) {
  return Boolean(variant.id && variant.available && Number.isSafeInteger(quantity) &&
    quantity >= variant.min && (quantity - variant.min) % variant.step === 0 &&
    (variant.max == null || quantity <= variant.max) && (variant.stock == null || quantity <= variant.stock));
}

export function buildOrder(main, quantity, extra) {
  const lines = [{ variant: main, quantity }];
  if (extra) {
    if (extra.id === main.id) lines[0].quantity++;
    else lines.push({ variant: extra, quantity: 1 });
  }
  const valid = lines.every(line => validQuantity(line.variant, line.quantity));
  const subtotal = lines.reduce((sum, line) => sum + unitPrice(line.variant, line.quantity) * line.quantity, 0);
  return {
    valid, subtotal,
    lines: lines.map(line => ({ merchandiseId: 'gid://shopify/ProductVariant/' + line.variant.id, quantity: line.quantity }))
  };
}

const mutation = `mutation WantifyOrder($input: CartInput!, $language: LanguageCode!) @inContext(language: $language) {
  cartCreate(input: $input) {
    userErrors { message }
    warnings { message }
    cart {
      checkoutUrl
      cost { subtotalAmount { amount currencyCode } }
      lines(first: 10) { pageInfo { hasNextPage } nodes { quantity merchandise { ... on ProductVariant { id } } } }
    }
  }
}`;

export async function createCheckout(order, country, locale, currency, signal) {
  const response = await fetch('/api/2026-10/graphql.json', {
    method: 'POST', credentials: 'same-origin', signal,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query: mutation, variables: {
      input: { lines: order.lines, buyerIdentity: { countryCode: country } },
      language: graphLanguage(locale)
    } })
  });
  if (!response.ok) throw new Error('Shopify could not open checkout. Please try again.');
  const result = await response.json();
  const payload = result.data?.cartCreate;
  const issue = payload?.userErrors?.[0] || payload?.warnings?.[0];
  if (issue) throw new Error(issue.message);
  if (result.errors?.length || !payload?.cart) throw new Error('Checkout is unavailable. Please try again.');
  const cart = payload.cart;
  const received = cart.lines.nodes;
  const exact = !cart.lines.pageInfo.hasNextPage && received.length === order.lines.length &&
    order.lines.every(line => received.some(node => node.merchandise.id === line.merchandiseId && node.quantity === line.quantity));
  if (!exact) throw new Error('Stock has changed. Choose another quantity or offer.');
  const quoted = cart.cost.subtotalAmount;
  const subtotal = Math.round(Number(quoted.amount) * 100);
  if (quoted.currencyCode !== currency || !Number.isSafeInteger(subtotal) || subtotal < 0) {
    throw new Error('Market pricing has changed. Refresh this page before continuing.');
  }
  const url = new URL(cart.checkoutUrl);
  if (url.protocol !== 'https:') throw new Error('Shopify could not provide a secure checkout link.');
  return { url: url.href, subtotal };
}

function graphLanguage(locale) {
  const regional = locale.toUpperCase().replaceAll('-', '_');
  if (['PT_BR', 'PT_PT', 'ZH_CN', 'ZH_TW'].includes(regional)) return regional;
  if (regional.startsWith('ZH_HANT')) return 'ZH_TW';
  if (regional.startsWith('ZH')) return 'ZH_CN';
  return regional.split('_')[0];
}

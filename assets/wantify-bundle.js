import { unitPrice, validQuantity } from './wantify-order.js';

export function priceBundle(variants, accessory, percent = 0, code = '', copies = 1) {
  if (!Number.isSafeInteger(copies) || copies < 1) return { valid: false };
  const groups = new Map();
  for (const item of variants) {
    if (!item?.id) return { valid: false };
    const line = groups.get(item.id) || { item, count: 0 };
    line.count += copies;
    groups.set(item.id, line);
  }
  const units = variants.length * copies;
  const retail = variants.reduce((sum, v) => sum + v.price * copies, 0);
  const reference = variants.reduce((sum, v) => sum + Math.max(v.price, v.compare) * copies, 0);
  if (accessory) {
    const group = groups.get(accessory.id) || { item: accessory, count: 0 };
    group.count++;
    groups.set(accessory.id, group);
  }
  let catalogue = 0;
  let accessoryAmount = 0;
  const unitPrices = new Set();
  const lineAmounts = {};
  for (const { item, count } of groups.values()) {
    const hasExtra = accessory?.id === item.id;
    const productCount = count - Number(hasExtra);
    const unit = unitPrice(item, count);
    catalogue += unit * productCount;
    if (hasExtra) accessoryAmount = unit;
    if (productCount) unitPrices.add(percent && code ? item.price : unit);
    const productAmount =
      percent && code ? Math.round((item.price * productCount * (100 - percent)) / 100) : unit * productCount;
    lineAmounts[item.id] = productAmount + (hasExtra ? unit : 0);
  }
  const target = Math.round((retail * (100 - percent)) / 100);
  const priced = percent && code ? target : catalogue;
  const valid =
    Number.isSafeInteger(priced + accessoryAmount) &&
    Number.isSafeInteger(retail) &&
    units > 0 &&
    [...groups.values()].every((g) => validQuantity(g.item, g.count)) &&
    (!percent || code || Math.abs(catalogue - target) <= 1);
  const lines = [...groups.values()].map((g) => ({
    merchandiseId: 'gid://shopify/ProductVariant/' + g.item.id,
    quantity: g.count,
  }));
  return {
    valid: Boolean(valid),
    units,
    retail,
    reference,
    mixedPrices: unitPrices.size > 1,
    lineAmounts,
    amount: priced,
    accessoryAmount,
    subtotal: priced + accessoryAmount,
    lines,
    percent,
    code,
  };
}

const query = `mutation ConfirmOffer($input: CartInput!, $country: CountryCode!, $language: LanguageCode!) @inContext(country:$country,language:$language) {
  cartCreate(input:$input) {
    userErrors {message} warnings {message}
    cart { checkoutUrl discountCodes {code applicable}
      lines(first:25) { pageInfo {hasNextPage} nodes {quantity merchandise {... on ProductVariant {id}} cost {totalAmount {amount currencyCode}}} }
      cost {subtotalAmount {amount currencyCode}}
    }
  }
}`;

export async function quoteOffer(order, market, signal, messages) {
  const lang = new Intl.Locale(market.language);
  const regional = market.language.replaceAll('-', '_').toUpperCase();
  const language = ['PT_BR', 'PT_PT', 'ZH_TW', 'ZH_CN'].includes(regional)
    ? regional
    : lang.language === 'zh'
      ? lang.script === 'Hant'
        ? 'ZH_TW'
        : 'ZH_CN'
      : lang.language.toUpperCase();
  const input = { lines: order.lines, buyerIdentity: { countryCode: market.country } };
  if (order.code) input.discountCodes = [order.code];
  const res = await fetch('/api/2026-10/graphql.json', {
    method: 'POST',
    signal,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables: { input, country: market.country, language } }),
  });
  if (!res.ok) throw Error(messages.network);
  const result = await res.json();
  const payload = result.data?.cartCreate;
  const cart = payload?.cart;
  if (!cart || result.errors?.length || payload.userErrors?.length || payload.warnings?.length)
    throw Error(messages.stock);
  const received = cart.lines.nodes;
  if (
    cart.lines.pageInfo.hasNextPage ||
    received.length !== order.lines.length ||
    !order.lines.every((l) =>
      received.some((n) => n.merchandise.id === l.merchandiseId && n.quantity === l.quantity),
    )
  )
    throw Error(messages.stock);
  if (
    order.code &&
    !cart.discountCodes.some((c) => c.applicable && c.code.toLowerCase() === order.code.toLowerCase())
  )
    throw Error(messages.discount);
  const amounts = received.map((n) => n.cost.totalAmount);
  const subtotal = cart.cost.subtotalAmount;
  if (
    [subtotal, ...amounts].some(
      (m) => m.currencyCode !== market.currency || !Number.isFinite(Number(m.amount)),
    )
  )
    throw Error(messages.changed);
  const confirmed = {};
  for (const node of received) {
    const id = node.merchandise.id.split('/').pop();
    const cents = Math.round(Number(node.cost.totalAmount.amount) * 100);
    if (Math.abs(cents - order.lineAmounts[id]) > (order.percent ? 1 : 0)) throw Error(messages.changed);
    confirmed[id] = cents;
  }
  const sum = amounts.reduce((s, m) => s + Math.round(Number(m.amount) * 100), 0);
  const quoted = Math.round(Number(subtotal.amount) * 100);
  if (Math.abs(sum - order.subtotal) > 1 || quoted !== sum || (!order.percent && sum !== order.subtotal))
    throw Error(messages.changed);
  const url = new URL(cart.checkoutUrl);
  if (url.protocol !== 'https:') throw Error(messages.network);
  return { url: url.href, total: sum, lineAmounts: confirmed };
}

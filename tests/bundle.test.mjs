import test from 'node:test';
import assert from 'node:assert/strict';
import { priceBundle, quoteOffer } from '../assets/wantify-bundle.js';

const sand = {
  id: '801',
  price: 2995,
  compare: 4995,
  min: 1,
  max: null,
  step: 1,
  stock: 5,
  available: true,
  breaks: [
    { min: 2, price: 2396 },
    { min: 3, price: 2097 },
  ],
};
const grey = { ...sand, id: '802', price: 3495, compare: 3995, breaks: [] };
const copy = { discount: 'discount', stock: 'stock', changed: 'changed', network: 'network' };
test('Buy 1, 2 and 3 use catalogue quantity breaks and aggregate exact merchandise', () => {
  for (const [n, total] of [
    [1, 2995],
    [2, 4792],
    [3, 6291],
  ]) {
    const o = priceBundle(Array(n).fill(sand));
    assert.equal(o.subtotal, total);
    assert.equal(o.valid, true);
    assert.equal(o.lines[0].quantity, n);
  }
});
test('mixed finishes, accessory and reference totals retain their actual IDs', () => {
  const o = priceBundle([sand, grey], { ...grey, id: '901', price: 395 }, 20, 'PAIR');
  assert.equal(o.amount, 5192);
  assert.equal(o.subtotal, 5587);
  assert.equal(o.reference, 8990);
  assert.deepEqual(
    o.lines.map((l) => l.merchandiseId.split('/').pop()),
    ['801', '802', '901'],
  );
});
test('stock caps, minimums, increments and missing variants govern availability', () => {
  assert.equal(priceBundle(Array(6).fill(sand)).valid, false);
  assert.equal(priceBundle([{ ...sand, min: 2, step: 2 }]).valid, false);
  assert.equal(priceBundle([{ ...sand, available: false }]).valid, false);
  assert.equal(priceBundle([undefined]).valid, false);
});
test('a configured percentage requires a matching catalogue tier or a Shopify code', () => {
  assert.equal(priceBundle([sand, sand], null, 20).valid, true);
  assert.equal(priceBundle([sand, grey], null, 20).valid, false);
});
function mockQuote(t, order, currency, adjust = () => {}) {
  const amounts = order.lines.map((line) => order.lineAmounts[line.merchandiseId.split('/').pop()]);
  const money = (n) => ({ amount: (n / 100).toFixed(2), currencyCode: currency });
  const cart = {
    checkoutUrl: 'https://checkout.fixture.test/c',
    discountCodes: [{ code: order.code, applicable: true }],
    lines: {
      pageInfo: { hasNextPage: false },
      nodes: order.lines.map((l, i) => ({
        merchandise: { id: l.merchandiseId },
        quantity: l.quantity,
        cost: { totalAmount: money(amounts[i]) },
      })),
    },
    cost: { subtotalAmount: money(order.subtotal) },
  };
  adjust(cart);
  return t.mock.method(globalThis, 'fetch', async (_url, init) => {
    const vars = JSON.parse(init.body).variables;
    assert.deepEqual(vars.input.lines, order.lines);
    assert.deepEqual(vars.input.discountCodes, [order.code]);
    return Response.json({ data: { cartCreate: { cart, userErrors: [], warnings: [] } } });
  });
}
for (const [country, currency, language] of [
  ['GB', 'GBP', 'en-GB'],
  ['US', 'USD', 'en-US'],
  ['DE', 'EUR', 'de-DE'],
]) {
  test('verifies net line amounts and market context for ' + currency, async (t) => {
    const o = priceBundle([sand, grey], null, 20, 'PAIR');
    const req = mockQuote(t, o, currency);
    const result = await quoteOffer(o, { country, currency, language }, undefined, copy);
    assert.equal(result.total, 5192);
    const vars = JSON.parse(req.mock.calls[0].arguments[1].body).variables;
    assert.equal(vars.country, country);
    assert.equal(vars.input.buyerIdentity.countryCode, country);
    assert.equal(vars.language, language.split('-')[0].toUpperCase());
  });
}
for (const [name, adjust, message] of [
  ['inapplicable code', (c) => (c.discountCodes[0].applicable = false), 'discount'],
  ['different line quantity', (c) => c.lines.nodes[0].quantity++, 'stock'],
  ['incorrect currency', (c) => (c.cost.subtotalAmount.currencyCode = 'USD'), 'changed'],
  ['higher price', (c) => (c.lines.nodes[0].cost.totalAmount.amount = '64.90'), 'changed'],
  ['inconsistent checkout subtotal', (c) => (c.cost.subtotalAmount.amount = '64.90'), 'changed'],
  [
    'incorrect allocation with an unchanged total',
    (c) => {
      c.lines.nodes[0].cost.totalAmount.amount = '24.96';
      c.lines.nodes[1].cost.totalAmount.amount = '26.96';
    },
    'changed',
  ],
  ['insecure redirect', (c) => (c.checkoutUrl = 'http://invalid.test'), 'network'],
]) {
  test('rejects ' + name, async (t) => {
    const o = priceBundle([sand, grey], null, 20, 'PAIR');
    mockQuote(t, o, 'GBP', adjust);
    await assert.rejects(
      () => quoteOffer(o, { country: 'GB', currency: 'GBP', language: 'en-GB' }, undefined, copy),
      new RegExp(message),
    );
  });
}
test('a manual count and an accessory of the same variant share the aggregate tier and inventory', () => {
  const order = priceBundle([sand], sand, 0, '', 2);
  assert.equal(order.valid, true);
  assert.equal(order.lines[0].quantity, 3);
  assert.equal(order.subtotal, 6291);
  assert.equal(order.accessoryAmount, 2097);
  assert.equal(priceBundle([sand], sand, 0, '', 5).valid, false);
});

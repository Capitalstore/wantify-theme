import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildOrder, createCheckout, unitPrice, validQuantity } from '../assets/wantify-order.js';

const copy = JSON.parse(fs.readFileSync(new URL('../locales/en.default.json',import.meta.url))).wantify.purchase;
const item = { id:'91',available:true,price:1200,compare:1800,min:1,step:1,max:null,stock:8,breaks:[] };
const extras = { ...item,id:'92',price:350 };
const order = buildOrder(item,2,extras);
const response = () => ({ data:{ cartCreate:{ userErrors:[],warnings:[],cart:{
  checkoutUrl:'https://checkout.example.invalid/fixture',cost:{subtotalAmount:{currencyCode:'GBP',amount:'27.50'}},
  lines:{pageInfo:{hasNextPage:false},nodes:order.lines.map(line => ({merchandise:{id:line.merchandiseId},quantity:line.quantity}))}
} } } });
test('rejects missing, unavailable, fractional, unsafe and out-of-stock selections', () => {
  for (const q of ['',0,-1,1.1,NaN,Infinity,9,2**54]) assert.equal(validQuantity(item,q),false);
  assert.equal(validQuantity({...item,id:''},1),false);
  assert.equal(validQuantity({...item,available:false},1),false);
  assert.equal(validQuantity({...item,stock:null},999),true);
});
test('applies catalogue minimum, maximum and increment', () => {
  const v = {...item,min:2,step:2,max:6};
  for (const q of [2,4,6]) assert.equal(validQuantity(v,q),true);
  for (const q of [1,3,7,8]) assert.equal(validQuantity(v,q),false);
});
test('uses eligible catalogue quantity prices including a free price', () => {
  const v = {...item,breaks:[{min:6,price:0},{min:3,price:1050}]};
  assert.equal(unitPrice(v,2),1200);assert.equal(unitPrice(v,3),1050);assert.equal(unitPrice(v,6),0);
});
test('adds only the selected lines and calculates their subtotal', () => {
  assert.deepEqual(order,{valid:true,subtotal:2750,lines:[
    {merchandiseId:'gid://shopify/ProductVariant/91',quantity:2},
    {merchandiseId:'gid://shopify/ProductVariant/92',quantity:1}
  ]});
  assert.equal(buildOrder(item,1,null).subtotal,1200);
});
test('combines overlapping merchandise before validating aggregate inventory', () => {
  assert.equal(buildOrder(item,0,item).valid,false);
  assert.equal(buildOrder(item,7,item).lines.length,1);
  assert.equal(buildOrder(item,7,item).lines[0].quantity,8);
  assert.equal(buildOrder(item,8,item).valid,false);
});
test('sends contextual buyer country, language and explicit line items',async t => {
  const result=response();
  const mock=t.mock.method(globalThis,'fetch',async () => Response.json(result));
  assert.deepEqual(await createCheckout(order,'GB','en-GB','GBP',undefined,copy),{url:'https://checkout.example.invalid/fixture',subtotal:2750});
  const [url,options]=mock.mock.calls[0].arguments;
  assert.equal(url,'/api/2026-10/graphql.json');
  assert.deepEqual(JSON.parse(options.body).variables,{input:{lines:order.lines,buyerIdentity:{countryCode:'GB'}},language:'EN'});
});
const cases=[
  ['stock warning',p=>p.warnings.push({message:'Stock changed'}),/Stock changed/],
  ['user error',p=>p.userErrors.push({message:'Unavailable'}),/Unavailable/],
  ['missing line',p=>p.cart.lines.nodes.pop(),/Stock/],
  ['unexpected line',p=>p.cart.lines.nodes.push({quantity:1,merchandise:{id:'unknown'}}),/Stock/],
  ['adjusted quantity',p=>p.cart.lines.nodes[0].quantity=1,/Stock/],
  ['extra page',p=>p.cart.lines.pageInfo.hasNextPage=true,/Stock/],
  ['different currency',p=>p.cart.cost.subtotalAmount.currencyCode='USD',/Market/],
  ['insecure checkout URL',p=>p.cart.checkoutUrl='http://checkout.example.invalid',/secure/]
];
for (const [name,modify,pattern] of cases) test('rejects '+name,async t=>{
  const result=response();modify(result.data.cartCreate);
  t.mock.method(globalThis,'fetch',async()=>Response.json(result));
  await assert.rejects(createCheckout(order,'GB','en','GBP',undefined,copy),pattern);
});
test('returns the authoritative changed subtotal for explicit acceptance',async t=>{
  const result=response();result.data.cartCreate.cart.cost.subtotalAmount.amount='25.00';
  t.mock.method(globalThis,'fetch',async()=>Response.json(result));
  assert.equal((await createCheckout(order,'GB','en','GBP',undefined,copy)).subtotal,2500);
});
test('preserves the US market, USD and locale for a US shop session',async t=>{
  const result=response();
  result.data.cartCreate.cart.cost.subtotalAmount.currencyCode='USD';
  const mock=t.mock.method(globalThis,'fetch',async()=>Response.json(result));
  const checked=await createCheckout(order,'US','en-US','USD',undefined,copy);
  assert.equal(checked.subtotal,2750);
  assert.equal(JSON.parse(mock.mock.calls[0].arguments[1].body).variables.input.buyerIdentity.countryCode,'US');
});

// Render actual theme sections with a small, offline substitute for Shopify objects and filters.
// Generated pages are fixtures for assertions and screenshots. Never include them in the theme ZIP.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Liquid } from 'liquidjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(process.argv[2] || 'tests/fixtures-build');
fs.mkdirSync(out, { recursive: true });
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const json = file => JSON.parse(read(file));
const snippets = path.join(out, 'snippets');
fs.mkdirSync(snippets, { recursive: true });
const stripDoc = source => source.replace(/{%-?\s*doc\s*-?%}[\s\S]*?{%-?\s*enddoc\s*-?%}/g, '');
for (const file of fs.readdirSync(path.join(root, 'snippets'))) {
  fs.writeFileSync(path.join(snippets, file), stripDoc(read('snippets/' + file)));
}
const engine = new Liquid({ root: snippets, extname: '.liquid', lenientIf: true, globals: {} });
const escape = data => String(data ?? '').replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const money = n => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n / 100);
const source = img => img?.src || img?.preview_image?.src || img;
const translations = json('locales/en.default.json');
const filters = {
  asset_url: name => '/assets/' + name,
  image_url: source,
  image_tag: (src, ...args) => {
    const attrs = Object.fromEntries(args.filter(Array.isArray));
    return '<img src="' + escape(src) + '" width="' + (attrs.width || 1280) + '" height="' + (attrs.height || 853) +
      '" alt="' + escape(attrs.alt) + '" loading="' + (attrs.loading || 'lazy') + '">';
  },
  inline_asset_content: name => read('assets/' + name),
  money, money_with_currency: n => money(n) + ' GBP', money_without_currency: n => (n / 100).toFixed(2),
  standard_event_data: () => '{}', structured_data: item => JSON.stringify({ '@type': 'Product', name: item.title }),
  stylesheet_tag: src => '<link rel="stylesheet" href="' + src + '">',
  font_face: () => '', json: value => JSON.stringify(value ?? null),
  t: key => key.split('.').reduce((object, part) => object?.[part], translations) || key,
  payment_type_svg_tag: name => '<span>' + escape(name) + '</span>',
  placeholder_svg_tag: () => '', video_tag: () => '<video controls></video>'
};
for (const [key, value] of Object.entries(filters)) engine.registerFilter(key, value);
const render = (markup, ctx) => { engine.options.globals = ctx; return engine.parseAndRenderSync(markup, ctx); };
const photo = { src: '/assets/wantify-still-life.webp', alt: 'The Everyday Lamp on a travertine sideboard' };
const mugPhoto = { src: '/assets/wantify-morning.webp', alt: 'Green stoneware mug' };
const media = (id, image) => ({ ...image, id, media_type: 'image', preview_image: image });
const variant = (id, title, price, stock, compare = 0) => ({
  id, title, price, available: stock > 0, compare_at_price: compare, inventory_management: 'shopify',
  inventory_policy: 'deny', inventory_quantity: stock, quantity_rule: { min: 1, increment: 1, max: null }, quantity_price_breaks: []
});
const one = variant(101,'Ivory',2995,12,3995);
const two = variant(102,'Sand',3495,2);
const sold = variant(103,'Slate',3495,0);
const packVariants = [variant(201,'Ivory pair',4995,2,5990),variant(202,'Sand pair',5995,1)];
const mug = variant(301,'Default Title',1295,8);
const catalogue = (title, variants, image) => ({
  title, url: '/products/' + title.toLowerCase().replaceAll(' ','-'), variants, variants_count: variants.length,
  price: variants[0].price, price_min: variants[0].price, selected_or_first_available_variant: variants[0],
  has_only_default_variant: variants.length === 1, requires_selling_plan: false, featured_image: image
});
const pack = catalogue('Lamp pair',packVariants,photo);
const extra = catalogue('Morning mug',[mug],mugPhoto);
const base = catalogue('The Everyday Lamp',[one,two,sold],photo);
base.description = 'A sculptural table lamp with a soft glow and an ivory finish.';
base.media = [media(11,photo),media(12,{...photo,src:'/assets/wantify-still-life-small.webp',alt:'The lamp in its room setting'})];
base.metafields = { wantify: { summary: { value:'Soft light, wherever you need it.' } } };
function productAt(current) {
  const values = base.variants.map((v,i) => ({
    id: String(i+1), selected: current.id === v.id, swatch: { color: { rgb: ['235,222,193','179,146,107','103,110,110'][i] } },
    toString() { return v.title; }
  }));
  return { ...base, selected_or_first_available_variant: current, options_with_values: [{ position:1,name:'Finish',values }] };
}
const colourSettings = json('config/settings_data.json').presets.Wantify;
const colourList = Object.entries(colourSettings.color_schemes).map(([id,value]) => ({ id, ...value }));
const policy = (title,url) => ({title,url,body:'Fixture policy.'});
const shipping = policy('Shipping policy','/policies/shipping-policy');
const refund = policy('Refund policy','/policies/refund-policy');
const font = { family:'Arial',fallback_families:'sans-serif',weight:600 };
const ctx = {
  request:{page_type:'product',locale:{iso_code:'en-GB'}},template:{name:'product'},
  settings:{...colourSettings,wf_wordmark:'Wantify',wf_gutter:20,type_header_font:font,type_body_font:font,color_schemes:colourList},
  shop:{name:'Wantify',email:'care@example.invalid',policies:[shipping,refund],shipping_policy:shipping,refund_policy:refund,enabled_payment_types:[]},
  localization:{country:{iso_code:'GB',currency:{iso_code:'GBP'}},available_countries:[],available_languages:[]},
  cart:{currency:{iso_code:'GBP'}},routes:{root_url:'/',all_products_collection_url:'/collections/all'},
  collections:{all:{products:[base,extra],products_count:2,url:'/collections/all'}},
  canonical_url:'https://example.invalid/products/lamp',product:productAt(one)
};
function section(type, config = {}, context = ctx, id = type) {
  const file = read('sections/' + type + '.liquid');
  const markup = file.split('{% schema %}')[0];
  const schema = JSON.parse(file.split('{% schema %}')[1].split('{% endschema %}')[0]);
  const settings = (defs, overrides) => ({
    ...Object.fromEntries(defs.filter(x => x.id && x.default !== undefined).map(x => [x.id,x.default])), ...overrides
  });
  const blocks = (config.block_order || []).map(id => {
    const block = config.blocks[id];
    return { type:block.type,id,settings:settings(schema.blocks.find(x => x.type === block.type).settings,block.settings) };
  });
  const data = { ...context,section:{ id,settings:settings(schema.settings,config.settings),blocks } };
  for (const [key,val] of Object.entries(data.section.settings)) {
    if (typeof val === 'string' && val.includes('{{')) data.section.settings[key] = render(val,data);
  }
  // Shopify evaluates Liquid settings when read. Evaluate these fixture values in product context.
  for (const block of blocks) {
    if (block.type === 'liquid') block.settings.code = render(block.settings.code,context);
  }
  return render(markup.replace(/{% form 'localization',[^%]+%}/g,'<form>').replaceAll('{% endform %}','</form>'),data);
}
const heroConfig = {
  settings:{upsell:true,extra,extra_text:'Pair it with your morning ritual.',single_title:'One lamp'},
  blocks:{pair:{type:'offer',settings:{title:'Lamp pair',mode:'pack',pack}},trio:{type:'offer',settings:{title:'Three lamps',quantity:3}}},
  block_order:['pair','trio']
};
function page(name, context, template, changes={}) {
  const content = template.order.filter(id => !template.sections[id].disabled).map(id => {
    const cfg = changes[id] || template.sections[id];
    return section(cfg.type || template.sections[id].type,cfg,context,id);
  }).join('\n');
  const shell = read('layout/wantify.liquid').replace(/{% section '([^']+)' %}/g,(_,type) => section(type,{},context))
    .replaceAll('{% style %}','<style>').replaceAll('{% endstyle %}','</style>')
    .replace("{% render 'wantify-standard-events' %}",'');
  fs.writeFileSync(path.join(out,name+'.html'),render(shell,{...context,page_title:context.product?.title||'Wantify',content_for_layout:content}));
}
const productTemplate = json('templates/product.wantify.json');
page('preview-product',ctx,productTemplate,{hero:heroConfig});
const custom = {type:'wantify-custom',blocks:{paste:{type:'liquid',settings:{code:'<p class="fixture-copy">{{ product.title | escape }}</p><button class="wf-btn" data-wantify-action="choose">Choose your offer</button>',css:'.fixture-copy { color: rgb(45, 69, 52); }'}}},block_order:['paste']};
custom.blocks.static = {type:'html',settings:{html:'<p class="fixture-html">A static editorial fragment.</p>',css:'.fixture-html { font-weight: 700; }'}};
custom.block_order.push('static');
custom.blocks.static.settings.html += '<button type="button" data-wantify-action="buy">Buy this selection</button>';
productTemplate.sections.custom=custom;productTemplate.order.splice(-1, 0, 'custom');
page('product',ctx,productTemplate,{hero:heroConfig});
page('home',{...ctx,request:{...ctx.request,page_type:'index'},template:{name:'index'}},json('templates/index.json'));
for (const v of [one,two,sold]) fs.writeFileSync(path.join(out,'variant-'+v.id+'.html'),section('wantify-purchase',heroConfig,{...ctx,product:productAt(v)},'hero'));
fs.writeFileSync(path.join(out,'no-options.html'),section('wantify-purchase',{...heroConfig,settings:{...heroConfig.settings,upsell:false,bundles:false,quantity:false}},ctx,'hero'));

const independent = json('templates/product.wantify.json');
independent.order = ['story','hero'];
page('second-product',{...ctx,product:{...extra,description:'Glazed stoneware.',media:[media(21,mugPhoto)]}},independent,{hero:{settings:{bundles:false,upsell:false,kicker:'Studio pottery',color_scheme:'scheme-2',picker:'select'}}});
fs.writeFileSync(path.join(out,'dropdown.html'),section('wantify-purchase',{...heroConfig, settings:{...heroConfig.settings,picker:'select'}},ctx,'hero'));

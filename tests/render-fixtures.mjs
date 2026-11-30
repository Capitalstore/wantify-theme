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
      '" class="' + escape(attrs.class) + '" alt="' + escape(attrs.alt) + '" loading="' + (attrs.loading || 'lazy') + '">';
  },
  inline_asset_content: name => read('assets/' + name),
  money, money_with_currency: n => money(n) + ' GBP', money_without_currency: n => (n / 100).toFixed(2),
  standard_event_data: () => '{}', structured_data: item => JSON.stringify({ '@type': 'Product', name: item.title }),
  stylesheet_tag: src => '<link rel="stylesheet" href="' + src + '">',
  font_face: font => font?.family === 'Inter' ? '@font-face{font-family:Inter;src:url(/fixture/inter-latin.woff2) format("woff2");font-weight:100 900;font-display:swap}' : '' , json: value => JSON.stringify(value ?? null),
  t: key => key.split('.').reduce((object, part) => object?.[part], translations) || key,
  payment_type_svg_tag: name => read('tests/media/payment/'+name+'.svg'),
  placeholder_svg_tag: () => '', video_tag: media => '<video controls playsinline preload="none" src="' + escape(media.sources[0].url) + '"></video>'
};
for (const [key, value] of Object.entries(filters)) engine.registerFilter(key, value);
const render = (markup, ctx) => { engine.options.globals = ctx; return engine.parseAndRenderSync(markup, ctx); };
const photo = { src: '/fixture/dome.webp', alt: 'Oxblood dome lamp on travertine', width:1122,height:1402,aspect_ratio:1122/1402 };
const room = {src:'/assets/wantify-atelier.webp',alt:'The lamp on a walnut console',width:1536,height:1024,aspect_ratio:1.5};
const detail = {...photo,src:'/fixture/dome-detail.webp',alt:'Detail of the brass-toned underside and lacquer finish',aspect_ratio:1.2};
const ivory = {...photo,src:'/fixture/ivory.webp',alt:'The dome lamp in ivory',aspect_ratio:.75};
const mugPhoto = { src: '/assets/wantify-morning.webp', alt: 'Green stoneware mug',aspect_ratio:1.5,width:1280,height:853 };
const media = (id, image) => ({ ...image, id, media_type: 'image', preview_image: image });
const variant = (id, title, price, stock, compare = 0) => ({
  id, title, price, available: stock > 0, compare_at_price: compare, inventory_management: 'shopify',
  inventory_policy: 'deny', inventory_quantity: stock, quantity_rule: { min: 1, increment: 1, max: null }, quantity_price_breaks: []
});
const one = variant(101,'Oxblood',2995,12,3995);
const two = variant(102,'Ivory',3495,2);
const sold = variant(103,'Slate',3495,0);
const packVariants = [variant(201,'Oxblood pair',4995,2,5990),variant(202,'Ivory pair',5995,1)];
const mug = variant(301,'Default Title',1295,8);
const catalogue = (title, variants, image) => ({
  title, url: '/products/' + title.toLowerCase().replaceAll(' ','-'), variants, variants_count: variants.length,
  price: variants[0].price, price_min: variants[0].price, selected_or_first_available_variant: variants[0],
  has_only_default_variant: variants.length === 1, requires_selling_plan: false, featured_image: image
});
const pack = catalogue('Lamp pair',packVariants,photo);
const extra = catalogue('Morning mug',[mug],mugPhoto);
const base = catalogue('The Dome Lamp',[one,two,sold],photo);
base.type = 'Table lighting';
base.vendor = 'Wantify';
base.id = 9001;
extra.type = 'Stoneware';
const vessel = catalogue('The Fold Vessel',[variant(401,'Chalk',3295,3)],{src:'/fixture/vessel.webp',alt:'Folded stoneware vessel in chalk'});
vessel.type = 'Ceramics';
base.description = 'A broad lacquered dome balances on a slender stem. The warm metal underside catches the light, while the low circular base keeps the silhouette simple.';
base.media = [media(11,photo),media(12,room),media(13,detail),media(14,ivory)];
base.featured_media = base.media[0];
base.images = base.media.map(m => m.preview_image);
one.featured_media = base.media[0]; two.featured_media = base.media[3];
base.metafields = { wantify: { benefit_1:{value:'Lacquered metal finish'}, summary: { value:'A sculptural table light in lacquer and warm metal.' } } };
function productAt(current) {
  const values = base.variants.map((v,i) => ({
    id: String(i+1), selected: current.id === v.id, swatch: { color: { rgb: ['101,27,36','228,215,186','103,110,110'][i] } },
    toString() { return v.title; }
  }));
  return { ...base, selected_or_first_available_variant: current, options_with_values: [{ position:1,name:'Finish',selected_value:current.title,values }] };
}
const colourSettings = json('config/settings_data.json').presets.Wantify;
const colourList = Object.entries(colourSettings.color_schemes).map(([id,value]) => ({ id, ...value }));
const policy = (title,url) => ({title,url,body:'Fixture policy.'});
const shipping = policy('Shipping policy','/policies/shipping-policy');
const refund = policy('Refund policy','/policies/refund-policy');
const font = { family:'Inter',fallback_families:'sans-serif',weight:600 };
const ctx = {
  request:{page_type:'product',locale:{iso_code:'en-GB'}},template:{name:'product'},
  settings:{...colourSettings,wf_wordmark:'Wantify',wf_gutter:20,type_header_font:font,type_body_font:font,color_schemes:colourList},
  shop:{name:'Wantify',email:'care@example.invalid',policies:[shipping,refund],shipping_policy:shipping,refund_policy:refund,enabled_payment_types:[]},
  localization:{country:{iso_code:'GB',currency:{iso_code:'GBP'}},available_countries:[],available_languages:[]},
  cart:{currency:{iso_code:'GBP'}},routes:{cart_add_url:'/en-gb/cart/add',cart_url:'/en-gb/cart',root_url:'/',all_products_collection_url:'/collections/all'},
  collections:{all:{products:[base,vessel,extra],products_count:3,url:'/collections/all'}},
  canonical_url:'https://example.invalid/products/lamp',product:productAt(one)
};
function section(type, config = {}, context = ctx, id = type) {
  const file = read('sections/' + type + '.liquid');
  const markup = file.split('{% schema %}')[0].replaceAll('{% style %}','<style>').replaceAll('{% endstyle %}','</style>');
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
  settings:{upsell:true,extra,extra_text:'Green glazed stoneware.',single_title:'One lamp',offer_heading:'Choose a set',sticky_mode:'outside',actions:'both',
    size_page:{content:'<p>Choose the finish and set that suits your space.</p>'}},
  blocks:{
    finish:{type:'benefit',settings:{metafield:'benefit_1',icon:'check-mark'}},
    shade:{type:'benefit',settings:{text:'Warm brass-toned shade interior',icon:'check-mark'}},
    base:{type:'benefit',settings:{text:'Low-profile circular base',icon:'check-mark'}},
    pair:{type:'offer',settings:{title:'Pair of lamps',mode:'pack',pack}},
    trio:{type:'offer',settings:{title:'Set of three',quantity:3}}
  },
  block_order:['finish','shade','base','pair','trio']
};
function page(name, context, template, changes={}, headerSettings={}) {
  const content = template.order.filter(id => !template.sections[id].disabled).map(id => {
    const cfg = changes[id] || template.sections[id];
    return section(cfg.type || template.sections[id].type,cfg,context,id);
  }).join('\n');
  const wrapHeader = markup => '<div class="shopify-section wf-header-section">'+markup+'</div>';
  const shell = read('layout/wantify.liquid')
    .replace(/{% sections '([^']+)' %}/g,(_,file) => {
      const group = json('sections/'+file+'.json');
      return group.order.map(id => {
        const cfg = group.sections[id];
        return wrapHeader(section(cfg.type,{...cfg,settings:{...cfg.settings,...headerSettings.landing}},context,id));
      }).join('');
    })
    .replace(/{% section '([^']+)' %}/g,(_,type) => type === 'wantify-brand'
      ? wrapHeader(section(type,{settings:headerSettings.home},context))
      : section(type,{},context))
    .replaceAll('{% style %}','<style>').replaceAll('{% endstyle %}','</style>')
    .replace("{% render 'wantify-standard-events' %}",'');
  fs.writeFileSync(path.join(out,name+'.html'),render(shell,{...context,page_title:context.product?.title||'Wantify',content_for_layout:content}));
}
const productTemplate = json('templates/product.classic.json');
const showcase = structuredClone(productTemplate);
showcase.sections.faq.disabled = false;
showcase.sections.faq.settings = {heading:'The finer details'};
showcase.sections.faq.blocks = {
  finish:{type:'row',settings:{title:'Materials and finish',body:'<p>A lacquered dome over a brass-toned inner shade.</p>'}},
  sets:{type:'row',settings:{title:'Choosing a set',body:'<p>Select one lamp, a catalogue pair, or a set of three in the purchase panel.</p>'}}
};
showcase.sections.faq.block_order=['finish','sets'];
showcase.sections.story.settings = {label:'Form & finish',heading:'Light, in balance.',body:'<p>'+base.description+'</p>',image:room,space:56};
showcase.sections.cta.settings = {heading:'Choose your finish.',cta:'View options',color_scheme:'scheme-2',space:42};
const visualHero = {...heroConfig,settings:{...heroConfig.settings,size_page:null,upsell:false,actions:'checkout'}};
page('preview-product',ctx,showcase,{hero:visualHero});
const custom = {type:'wantify-custom',blocks:{paste:{type:'liquid',settings:{code:'<p class="fixture-copy">{{ product.title | escape }}</p><button class="wf-btn" data-wantify-action="choose">Choose your offer</button>',css:'.fixture-copy { color: rgb(45, 69, 52); }'}}},block_order:['paste']};
custom.blocks.static = {type:'html',settings:{html:'<p class="fixture-html">A static editorial fragment.</p>',css:'.fixture-html { font-weight: 700; }'}};
custom.block_order.push('static');
custom.blocks.static.settings.html += '<button type="button" data-wantify-action="buy">Buy this selection</button>';
productTemplate.sections.custom=custom;productTemplate.order.splice(-1, 0, 'custom');
page('product',ctx,productTemplate,{hero:heroConfig});
page('home',{...ctx,request:{...ctx.request,page_type:'index'},template:{name:'index'}},json('templates/index.json'));
for (const v of [one,two,sold]) fs.writeFileSync(path.join(out,'variant-'+v.id+'.html'),section('wantify-purchase',heroConfig,{...ctx,product:productAt(v)},'hero'));
fs.writeFileSync(path.join(out,'no-options.html'),section('wantify-purchase',{...heroConfig,settings:{...heroConfig.settings,upsell:false,bundles:false,quantity:false}},ctx,'hero'));

const independent = json('templates/product.classic.json');
independent.order = ['story','hero'];
page('second-product',{...ctx,product:{...extra,description:'Glazed stoneware.',media:[media(21,mugPhoto)]}},independent,{hero:{settings:{bundles:false,upsell:false,kicker:'Studio pottery',color_scheme:'scheme-2',picker:'select'}}});
fs.writeFileSync(path.join(out,'dropdown.html'),section('wantify-purchase',{...heroConfig, settings:{...heroConfig.settings,picker:'select'}},ctx,'hero'));
const sized = productAt(one);
sized.options_with_values = [...sized.options_with_values, {position:2,name:'Size',selected_value:'Regular',values:[{id:'4',selected:true,toString(){return 'Regular';}}]}];
fs.writeFileSync(path.join(out,'cart-size.html'),section('wantify-purchase',{...heroConfig,settings:{...heroConfig.settings,actions:'cart',offer_savings:'both'}},{...ctx,product:sized},'hero'));
const filmed = productAt(one);
filmed.media = [...base.media,{id:15,media_type:'video',preview_image:photo,sources:[{url:'/fixture/demo.webm'}]}];
fs.writeFileSync(path.join(out,'with-video.html'),section('wantify-purchase',heroConfig,{...ctx,product:filmed},'hero'));
// Both static-home and product-group headers render from the same section source.
const menu = {links:[
  {title:'Living',url:'/collections/living',links:[{title:'Lighting',url:'/collections/lighting',links:[{title:'Table lamps',url:'/collections/table-lamps'}]}]},
  {title:'New arrivals',url:'/collections/new'}, {title:'Our journal',url:'/blogs/journal'}
]};
const headerContext = {...ctx,shop:{...ctx.shop,customer_accounts_enabled:true},
  routes:{...ctx.routes,search_url:'/en-gb/search',account_url:'/en-gb/account'}};
const homeContext = {...headerContext,request:{...ctx.request,page_type:'index'},template:{name:'index'}};
const homeTemplate = json('templates/index.json');
const fullHeader = {header_preset:'premium',menu,search:true,cart:true,account:true,support_style:'icon',sticky:true,border:true,
  notice:'Studio collection',notice_link:'/collections/new',icon_size:24,icon_color:'#733641'};
for (const [name,options] of Object.entries({
  premium:fullHeader, mixed:{...fullHeader,align_desktop:'right',align_mobile:'left',header_logo:{src:'/assets/icon-search.svg'},logo_desktop:148,logo_mobile:80,spacing:18},
  reversed:{...fullHeader,align_desktop:'left',align_mobile:'right'},
  logo:{...fullHeader,header_preset:'logo'}, hidden:{...fullHeader,show_header:false}, overlay:{header_preset:'premium',menu,background:'transparent',sticky:true},
  custom:{menu,support_style:'text',support_label:'Studio support',support_url:'/pages/support',show_notice:false,notice:'Hidden',height_desktop:98,height_mobile:72,inset:24,padding_vertical:8}
})) page('header-'+name,homeContext,homeTemplate,{}, {home:options});
page('header-independent',headerContext,showcase,{hero:visualHero},{home:fullHeader,landing:{wordmark:'Studio',support_label:'Care',support_style:'text',hamburger:'off',cart:false,search:false,show_notice:false}});
page('header-anonymous',{...homeContext,shop:{...homeContext.shop,name:'Atelier',customer_accounts_enabled:false},settings:{...ctx.settings,wf_wordmark:''}},homeTemplate,{}, {home:{account:true}});

// The visual catalogue is illustrative. All storefront information comes through Shopify-shaped data.
const studioPhoto={src:'/fixture/studio-lamp.webp',width:1700,height:774,aspect_ratio:2.196,alt:'Ivory dome lamp glowing on a walnut table'};
const studioDetail={...studioPhoto,src:'/fixture/studio-detail.webp',alt:'Close view of the dome shade'};
const finishes=['Sand','Graphite','Chalk'];
const studioVariants=finishes.map((name,i)=>({
  ...variant(801+i,name,i===1?3495:2995,i===2?0:18,i===1?4495:4995),
  quantity_price_breaks:i===0?[{minimum_quantity:2,price:2396},{minimum_quantity:3,price:2097}]:[],
  featured_media:media(i===1?12:11,i===1?studioDetail:studioPhoto)
}));
const movie={id:15,media_type:'video',preview_image:studioPhoto,sources:[{url:'/fixture/studio-demo.webm'}]};
function studioProduct(index=0) {
  const v=studioVariants[index];
  return {...catalogue('The Studio Lamp',studioVariants,studioPhoto),id:4000,type:'Lighting',vendor:'Wantify',
    description:'A shallow dome on a slender stem, finished with a circular base.',
    selected_or_first_available_variant:v,media:[media(11,studioPhoto),media(12,studioDetail),movie],
    metafields:{wantify:{summary:{value:'A sculptural table light with a soft glow and a warm brushed-metal stem.'},
      benefit_1:{value:'Domed shade'},benefit_2:{value:'Warm finish'},benefit_3:{value:'Compact base'}}},
    options_with_values:[{name:'Colour',position:1,selected_value:v.title,values:studioVariants.map((o,i)=>({
      id:String(901+i),selected:i===index,swatch:{color:{rgb:['225,196,151','54,53,51','224,222,217'][i]}},toString(){return o.title;}
    }))}]};
}
const design=json('templates/product.json');
const hero=design.sections.hero;hero.settings={default_offer:2,sticky:'after'};
hero.blocks.media.settings.badge='Studio collection';
hero.blocks.offer2.settings.badge='Pair';
hero.blocks.b1.settings.icon='box';hero.blocks.b2.settings.icon='lightning-bolt';hero.blocks.b3.settings.icon='leaf';
design.sections.campaign.settings={image:{...studioPhoto,src:'/fixture/studio-detail.webp'},heading:'Light, in balance.',body:'<p>A closer look at the curved shade and brushed-metal finish.</p>',shade:45,height:260};
design.sections.tiles={type:'wantify-mosaic',settings:{layout:'icons'},blocks:{a:{type:'tile',settings:{title:'Domed shade',icon:'box'}},b:{type:'tile',settings:{title:'Metal finish',icon:'lightning-bolt'}},c:{type:'tile',settings:{title:'Circular base',icon:'ruler'}}},block_order:['a','b','c']};
design.sections.details.settings.heading='The finer details';
design.sections.details.blocks={a:{type:'row',settings:{title:'Materials and finish',body:'<p>Warm metal with a smooth dome shade.</p>'}},b:{type:'row',settings:{title:'Choosing a set',body:'<p>Choose the quantity in the purchase panel.</p>'}}};design.sections.details.block_order=['a','b'];
design.order.splice(2,0,'tiles');
const studio={...headerContext,product:studioProduct(),shop:{...ctx.shop,enabled_payment_types:['visa','mastercard','paypal','amex']}};
page('landing',studio,design);
const functional=structuredClone(design);
functional.sections.hero.blocks.offer2.settings={title:'Buy 2',units:2,mixed:true,percent:20,code:'STUDIO20',badge:'Pair'};
functional.sections.hero.settings={default_offer:2,second_cart:true,sticky:'outside'};
for (let i=0;i<3;i++) {
  const context={...studio,product:studioProduct(i)};
  fs.writeFileSync(path.join(out,'studio-variant-'+(901+i)+'.html'),section('wantify-landing',functional.sections.hero,context,'hero'));
}
page('bundle-test',studio,functional);
const accessorised=structuredClone(design);
accessorised.sections.hero.blocks.extra={type:'extra',settings:{
  item:{...extra,variants:[{...mug,compare_at_price:1595}],selected_or_first_available_variant:{...mug,compare_at_price:1595}},
  benefit:'Glazed stoneware.'}};
accessorised.sections.hero.blocks.offer2.settings.savings='both';
accessorised.sections.hero.blocks.offer2.settings.image=studioPhoto;
accessorised.sections.hero.block_order.splice(accessorised.sections.hero.block_order.indexOf('buy'),0,'extra');
page('accessory',studio,accessorised);
// 501 real combinations in the fixture exercise section-based per-unit selectors.
function largeProduct(index=0, size=0) {
  const product=studioProduct(index);
  product.variants=Array.from({length:167},(_,s)=>studioVariants.map((v,i)=>({
    ...v,id:s ? 10000+s*3+i : v.id,title:finishes[i]+' / '+(s+1)
  }))).flat();
  product.variants_count=product.variants.length;
  product.selected_or_first_available_variant=product.variants[size*3+index];
  product.options_with_values.push({name:'Size',position:2,selected_value:String(size+1),
    values:Array.from({length:167},(_,s)=>({id:String(4000+s),selected:s===size,toString(){return String(s+1);}}))});
  return product;
}
page('large-mixed',{...studio,product:largeProduct()},functional);
for (const [index,size] of [[0,0],[1,0],[1,1],[2,0]]) {
  const context={...studio,product:largeProduct(index,size)};
  fs.writeFileSync(path.join(out,'studio-variant-'+[901+index,4000+size].join(',')+'.html'),section('wantify-landing',functional.sections.hero,context,'hero'));
}
const manual=structuredClone(design);
manual.sections.hero.settings={bundles:false,quantity:true,action:'cart',sticky:'off'};
page('manual',studio,manual);
const editorial=structuredClone(design);
editorial.sections.hero.block_order=editorial.sections.hero.block_order.filter(id=>id!=='title');
editorial.sections.hero.block_order.unshift('title');
editorial.sections.hero.blocks.bundles.settings.visibility='desktop';
editorial.sections.hero.settings.default_offer=3;
editorial.sections.table={type:'wantify-compare',settings:{heading:'Compare finishes'},blocks:{
  same:{type:'row',settings:{name:'Shape',first:'Dome',second:'Dome'}},
  diff:{type:'row',settings:{name:'Finish',first:'Sand',second:'Graphite'}}},block_order:['same','diff']};
editorial.sections.films={type:'wantify-films',settings:{heading:'In use',carousel:true},blocks:{
  one:{type:'film',settings:{clip:movie,caption:'Front view'}},two:{type:'film',settings:{clip:movie,caption:'Close view'}}},block_order:['one','two']};
editorial.order.splice(2,0,'table','films');
page('editorial',studio,editorial);

if (process.argv[3]) {
  const {renderDawn} = await import('./render-dawn.mjs');
  if (process.argv.includes('--landing')) {
    studio.product.featured_media=studio.product.media[0];
    studio.product.images=studio.product.media.filter(m=>m.media_type==='image').map(m=>m.preview_image);
  }
  renderDawn(path.resolve(process.argv[3]), out, process.argv.includes('--landing') ? studio : ctx, filters);
}

// Render the unchanged Dawn reference sections against the same catalogue as Wantify.
// Replace platform-only tags with offline equivalents and omit platform payment widgets.
import fs from 'node:fs';
import path from 'node:path';
import {Liquid} from 'liquidjs';

export function renderDawn(source, out, context, sharedFilters) {
  const read = file => fs.readFileSync(path.join(source,file),'utf8');
  const json = file => JSON.parse(read(file));
  const prepare = markup => markup
    .replace(/{%-?\s*(doc|schema|javascript)\s*-?%}[\s\S]*?{%-?\s*end\1\s*-?%}/g,'')
    .replace(/{%-?\s*(end)?style\s*-?%}/g,(_,ending) => ending ? '</style>' : '<style>')
    .replace(/{%-?\s*form\s+[\s\S]*?-?%}/g,'<form>').replace(/{%-?\s*endform\s*-?%}/g,'</form>')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
  const snips = path.join(out,'dawn-snippets');
  fs.mkdirSync(snips,{recursive:true});
  for (const file of fs.readdirSync(path.join(source,'snippets'))) {
    fs.writeFileSync(path.join(snips,file),prepare(read('snippets/'+file)));
  }
  const engine = new Liquid({root:snips,extname:'.liquid',lenientIf:true});
  const color = hex => {
    const [red,green,blue] = hex.slice(1).match(/../g).map(n => parseInt(n,16));
    return {red,green,blue,rgb:[red,green,blue].join(','),toString(){return hex;}};
  };
  const adjust = (c,amt) => {
    const channels = [c.red,c.green,c.blue].map(n => Math.min(255,Math.max(0,Math.round(n+amt*2.55))));
    return color('#'+channels.map(n => n.toString(16).padStart(2,'0')).join(''));
  };
  const tr = json('locales/en.default.json');
  for (const [k,v] of Object.entries({...sharedFilters,
    asset_url: name => '/dawn-assets/'+name,
    inline_asset_content: name => read('assets/'+name),
    color_brightness: c => (299*c.red+587*c.green+114*c.blue)/1000,
    color_lighten: adjust, color_darken:(c,n)=>adjust(c,-n),
    item_count_for_variant:()=>0, payment_button:()=>'',payment_terms:()=>'', font_modify:font=>font,
    font_face:()=> '@font-face{font-family:Assistant;src:url(/fixture/assistant-latin.woff2) format("woff2");font-weight:200 800;font-display:swap}',
    t:(key,...pairs) => {
      const args=Object.fromEntries(pairs.filter(Array.isArray));
      let str=key.split('.').reduce((obj,k)=>obj?.[k],tr);
      if(typeof str==='object') str=str[args.count===1?'one':'other'];
      return (str||key).replace(/{{\s*(\w+)\s*}}/g,(_,k)=>args[k]??'');
    }
  })) engine.registerFilter(k,v);
  const preset=json('config/settings_data.json').presets.Dawn;
  const font={family:'Assistant',fallback_families:'sans-serif',weight:400,style:'normal','system?':true};
  const schemes=Object.entries(preset.color_schemes).map(([id,obj])=>({id,settings:Object.fromEntries(Object.entries(obj.settings).map(([k,v])=>[k,/^#[a-f0-9]{6}$/i.test(v)?color(v):v]))}));
  const product={...context.product,available:true,compare_at_price:context.product.variants[0].compare_at_price};
  product.options_with_values=product.options_with_values.map(option=>({...option, values:option.values.map((v,i)=>({...v,available:product.variants[i].available,swatch:{color:{rgb:v.swatch.color.rgb}}}))}));
  const ctx={...context,settings:{...preset,color_schemes:schemes,type_header_font:font,type_body_font:font},product,cart:{...context.cart,item_count:0},request:{...context.request,origin:'http://wantify.test'}};
  function render(template,data){engine.options.globals=data;return engine.parseAndRenderSync(template,data);}
  const defaults = defs => Object.fromEntries((defs||[]).filter(x=>x.id && x.default!==undefined).map(x=>[x.id,x.default]));
  function section(id,cfg) {
    const raw=read('sections/'+cfg.type+'.liquid');
    const schema=JSON.parse(raw.split('{% schema %}')[1].split('{% endschema %}')[0]);
    const blocks=(cfg.block_order||[]).map(id=> {
      const b=cfg.blocks[id], settings={...defaults(schema.blocks.find(t=>t.type===b.type)?.settings),...b.settings};
      if(settings.text?.includes('{{')) settings.text=render(settings.text,ctx);
      return {id,type:b.type,settings};
    });
    const settings={...defaults(schema.settings),...cfg.settings};
    if(settings.menu==='main-menu') settings.menu={links:[{title:'Home',url:'/'},{title:'Catalog',url:'/collections/all'},{title:'Contact',url:'/pages/contact'}]};
    return '<div class="shopify-section '+(schema.class||'')+'" id="shopify-section-'+id+'">'+render(prepare(raw),{...ctx,section:{id,settings,blocks}})+'</div>';
  }
  const group=json('sections/header-group.json');
  const mast=group.order.map(id=>section(id,group.sections[id])).join('');
  const content=section('main',json('templates/product.json').sections.main);
  const layout=read('layout/theme.liquid');
  const head=prepare(layout.slice(layout.indexOf('{%- liquid'),layout.indexOf("{%- unless settings.type_body_font.system?",layout.indexOf("'base.css'"))));
  const html='<!doctype html><html class="js" lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+render(head,ctx)+'</head><body class="gradient">'+mast+'<main id="MainContent">'+content+'</main></body></html>';
  fs.writeFileSync(path.join(out,'dawn.html'),html);
  fs.cpSync(path.join(source,'assets'),path.join(out,'dawn-assets'),{recursive:true});
}

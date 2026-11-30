"""Run the actual 3.0 component against deterministic Shopify API responses."""
import argparse
import asyncio
from pathlib import Path
from urllib.parse import parse_qs,urlsplit
from playwright.async_api import async_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('fixtures',type=Path)
parser.add_argument('--chromium',default='/usr/bin/chromium')
args=parser.parse_args()

async def run():
    async with async_playwright() as api:
        browser=await api.chromium.launch(executable_path=args.chromium,args=['--no-sandbox'])
        page=await browser.new_page(viewport={'width':390,'height':844},reduced_motion='reduce')
        errors=[];requests=[];adds=[]; codes=['OTHER']; cart=[]; mode='ok'
        page.on('pageerror',lambda e:errors.append(str(e)))
        async def route(r):
            nonlocal cart,codes
            url=urlsplit(r.request.url);p=url.path;q=parse_qs(url.query)
            if url.hostname=='checkout.fixture.test':return await r.fulfill(body='checkout',content_type='text/html')
            if p.startswith('/assets/'):return await r.fulfill(path=ROOT/p[1:])
            if p.startswith('/fixture/'):return await r.fulfill(path=ROOT/'tests/media'/Path(p).name)
            if 'section_id' in q:
                if mode=='lookup':return await r.fulfill(status=503)
                variant=q.get('option_values',[None])[0] or str(int(q['variant'][0])+100)
                return await r.fulfill(path=args.fixtures/f'studio-variant-{variant}.html')
            if p.startswith('/api/'):
                body=r.request.post_data_json['variables'];requests.append(body)
                await asyncio.sleep(.09)
                lines=body['input']['lines'];code=bool(body['input'].get('discountCodes'));total=0;nodes=[]
                for l in lines:
                    id=l['merchandiseId'].split('/')[-1];qty=l['quantity'];unit=3495 if id in ('802','10004') else 2995
                    amount=round(unit*qty*.8) if code else (2097 if id=='801' and qty>=3 else 2396 if id=='801' and qty>=2 else unit)*qty
                    if mode=='changed':amount+=200
                    total+=amount;nodes.append({'merchandise':{'id':l['merchandiseId']},'quantity':qty,'cost':{'totalAmount':{'amount':f'{amount/100:.2f}','currencyCode':'GBP'}}})
                payload={'checkoutUrl':'https://checkout.fixture.test/order','discountCodes':[{'code':'STUDIO20','applicable':mode!='rejected'}],
                         'lines':{'nodes':nodes,'pageInfo':{'hasNextPage':False}},'cost':{'subtotalAmount':{'amount':f'{total/100:.2f}','currencyCode':'GBP'}}}
                return await r.fulfill(json={'data':{'cartCreate':{'cart':payload,'userErrors':[],'warnings':[]}}})
            if p.endswith('/add.js'):
                items=r.request.post_data_json['items'];adds.append(items)
                if mode=='add-error':return await r.fulfill(status=422,json={'status':422})
                cart.extend(dict(variant_id=i['id'],quantity=i['quantity'],properties=i['properties'],final_line_price=(3495 if i['id']=='802' else 2995)*i['quantity']) for i in items)
                return await r.fulfill(json={'items':items})
            if p.endswith('/update.js'):
                codes=r.request.post_data_json['discount'].split(',')
                for i in cart:
                    if mode!='cart-changed' and i.get('properties',{}).get('_wantify_set'):i['final_line_price']=round(i['final_line_price']*.8)
                return await r.fulfill(json={'currency':'GBP','items':cart,'discount_codes':[{'code':c} for c in codes]})
            if p.endswith('/cart.js'):return await r.fulfill(json={'currency':'GBP','items':cart,'discount_codes':[{'code':c} for c in codes]})
            if p.endswith('/cart'):return await r.fulfill(body='shopping cart',content_type='text/html')
            return await r.fulfill(path=args.fixtures/((p.strip('/') or 'landing')+'.html'))
        await page.route('**/*',route)
        async def visit(name):await page.goto('https://wantify.test/'+name)
        buy=page.locator('[data-buy]');total=page.locator('[data-total]');status=page.locator('[data-status]')
        await visit('landing')
        await expect(total).to_have_text('£47.92')
        await expect(page.locator('[data-units]')).to_have_count(0)
        await expect(page.locator('.w3-rating')).to_have_count(0)
        await expect(page.locator('.wf-payments li')).to_have_count(4)
        assert (await page.locator('.w3-stage').bounding_box())['y'] < (await page.locator('h1').bounding_box())['y']
        await page.locator('[data-demo]').click()
        await expect(page.locator('[data-thumb="15"]').first).to_have_attribute('aria-current','true')
        await page.locator('[data-offer][value=offer3]').check();await expect(total).to_have_text('£62.91')
        await page.evaluate('scrollTo(0,document.body.scrollHeight)')
        await expect(page.locator('[data-sticky]')).to_be_visible();await expect(page.locator('[data-sticky-price]')).to_have_text('£62.91')
        await visit('bundle-test')
        await expect(buy).to_be_enabled()
        await page.locator('[data-item]').nth(1).select_option('802')
        await expect(total).to_have_text('£51.92')
        old=len(requests)
        await page.evaluate("Promise.all([document.querySelector('wf-landing').buy(),document.querySelector('wf-landing').buy()])")
        await page.wait_for_url('https://checkout.fixture.test/order')
        assert len(requests)==old+1
        assert [(l['merchandiseId'].split('/')[-1],l['quantity']) for l in requests[-1]['input']['lines']]==[('801',1),('802',1)]
        mode='rejected';await visit('bundle-test')
        await expect(status).to_contain_text('discount');await expect(buy).to_be_disabled()
        await expect(page.locator('[data-id="offer2"] [data-card-price]')).to_have_text('—')
        mode='ok';await page.locator('[data-retry]').click();await expect(total).to_have_text('£47.92')
        mode='changed';await buy.click();await expect(status).to_contain_text('different price')
        assert page.url.startswith('https://wantify.test/')
        mode='ok';await page.locator('[data-item]').nth(1).select_option('802');await expect(total).to_have_text('£51.92')
        mode='add-error';await page.locator('[data-add-cart]').click();await expect(status).to_contain_text('Shopify')
        mode='ok';await page.locator('[data-add-cart]').click();await page.wait_for_url('https://wantify.test/en-gb/cart')
        assert codes==['OTHER','STUDIO20'] and len(cart)==2
        cart=[];mode='cart-changed';await visit('bundle-test');await expect(buy).to_be_enabled()
        await page.locator('[data-add-cart]').click();await expect(status).to_contain_text('Review the items')
        await expect(page.locator('[data-add-cart]')).to_be_disabled()
        assert len(cart)==1 and cart[0]['quantity']==2
        mode='ok';await visit('manual');await expect(page.locator('.w3-offers')).to_have_count(0)
        await page.locator('[data-units]').fill('3');await expect(total).to_have_text('£62.91')
        await page.locator('[data-units]').fill('30');await expect(buy).to_be_disabled()
        mode='lookup';await page.locator('[data-option][value="902"]').check()
        await expect(status).to_contain_text('Please try again');await expect(buy).to_be_disabled()
        mode='ok';await page.locator('[data-retry]').click();await expect(total).to_have_text('£34.95')
        await expect(page.locator('[data-thumb="12"]').first).to_have_attribute('aria-current','true')
        await page.locator('[data-option][value="903"]').check();await expect(buy).to_be_disabled()
        await visit('accessory')
        await expect(page.locator('[data-extra]')).not_to_be_checked()
        await expect(page.locator('.w3-extra img')).to_have_count(1)
        await expect(page.locator('[data-extra-compare]')).to_have_text('£15.95')
        await expect(page.locator('[data-id=offer2] [data-discount]')).to_contain_text('£11.98 / 20%')
        await expect(page.locator('[data-id=offer2] label img')).to_have_count(1)
        await page.locator('[data-extra]').check();await expect(total).to_have_text('£60.87')
        await page.locator('[data-extra]').uncheck();await expect(total).to_have_text('£47.92')
        await visit('large-mixed')
        await expect(page.locator('[data-catalogue]')).to_have_count(0)
        slots=page.locator('[data-slot]');pick=slots.nth(1).locator('select')
        await expect(slots).to_have_count(2)
        await expect(pick.nth(1).locator('option')).to_have_count(167)
        mode='lookup';await pick.first.select_option('902')
        await expect(status).to_contain_text('Please try again');await expect(buy).to_be_disabled()
        mode='ok';await page.locator('[data-retry]').click();await expect(total).to_have_text('£51.92')
        await expect(page.locator('[data-id=offer2] [data-unit]')).to_contain_text('on average')
        await expect(slots.first.locator('select').first).to_have_value('901')
        await pick.nth(1).select_option('4001')
        await expect(buy).to_be_enabled()
        assert [l['merchandiseId'].split('/')[-1] for l in requests[-1]['input']['lines']]==['801','10004']
        await page.locator('[data-option][value="902"]').check()
        await expect(total).to_have_text('£55.92')
        await expect(slots.first.locator('select').first).to_have_value('902')
        await expect(pick.nth(1)).to_have_value('4000')
        await expect(page.locator('[data-sticky] img')).to_have_attribute('src','/fixture/studio-detail.webp')
        await visit('editorial')
        await expect(total).to_have_text('£29.95')
        assert (await page.locator('h1').bounding_box())['y'] < (await page.locator('.w3-stage').bounding_box())['y']
        await page.locator('.w3-filter input').check()
        await expect(page.locator('tr[data-match]')).to_be_hidden()
        await expect(page.get_by_role('rowheader',name='Finish',exact=True)).to_be_visible()
        await page.locator('[data-film-step="1"]').click()
        assert await page.locator('.w3-film-track').evaluate('el=>el.scrollLeft>0')
        await page.set_viewport_size({'width':1440,'height':900})
        await expect(total).to_have_text('£62.91')
        assert not errors,errors
        print('PASS: mobile hero order, real gallery video, genuine-rating omission, enabled payment methods, Buy 1/2/3, sticky total, mixed SKUs, code rejection/retry, price mismatch, cart preservation and partial-add protection, sold-out variants, manual quantities, 501-variant mixed sets, block order and visibility, comparison filter and UGC navigation.')
        await browser.close()
asyncio.run(run())

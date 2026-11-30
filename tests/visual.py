"""Capture the real theme's Liquid fixture output in Chromium at the review sizes."""
import argparse
import asyncio
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]
VIEWPORTS = {390:844,430:932,768:1024,1440:1000,1920:1080}
parser = argparse.ArgumentParser()
parser.add_argument('fixtures', type=Path)
parser.add_argument('output',type=Path)
parser.add_argument('--landing',action='store_true')
parser.add_argument('--chromium', default='/usr/bin/chromium')
args = parser.parse_args()

async def main():
    args.output.mkdir(exist_ok=True,parents=True)
    record = []
    async with async_playwright() as api:
        browser = await api.chromium.launch(executable_path=args.chromium,args=['--no-sandbox'])
        for width, height in ({375:812,390:844,430:932,768:1024,1440:1000,1920:1080} if args.landing else VIEWPORTS).items():
            context = await browser.new_context(viewport={'width':width,'height':height},device_scale_factor=1,is_mobile=width<650,has_touch=width<850,reduced_motion='reduce')
            page = await context.new_page()
            errors = []
            page.on('pageerror',lambda e: errors.append(str(e)))
            async def route_resource(route):
                url = urlsplit(route.request.url)
                if url.hostname != 'wantify.test':
                    return await route.abort()
                if url.path.startswith('/fixture/'):
                    source = ROOT/'tests/media'/url.path.split('/')[-1]
                elif url.path.startswith('/dawn-assets/'):
                    source = args.fixtures/'dawn-assets'/url.path.split('/')[-1]
                elif url.path.startswith('/assets/'):
                    source = ROOT/'assets'/url.path.split('/')[-1]
                else:
                    name = {'/':'home','/dawn':'dawn'}.get(url.path,'landing' if args.landing else 'preview-product')
                    source = args.fixtures/(name+'.html')
                if not source.is_file():
                    errors.append('Missing '+str(source))
                    return await route.abort()
                await route.fulfill(path=source)
            await page.route('**/*',route_resource)
            pages=[('home','/'),('product','/products/lamp')]
            if (args.fixtures/'dawn.html').exists() and width in (390,1440):
                pages.append(('dawn','/dawn'))
            for name, url in pages:
                await page.goto('http://wantify.test'+url)
                await page.evaluate("Promise.all([...document.images].map(i => {i.loading='eager'; return i.decode().catch(()=>{});}))")
                await page.evaluate('document.fonts.ready')
                if name == 'product':
                    await page.wait_for_selector('[data-buy]:enabled')
                await page.evaluate('window.scrollTo(0,0)')
                assert await page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (name,width)
                assert not await page.evaluate('Array.from(document.images).some(i => !i.naturalWidth)'), (name,width,'broken image')
                if args.landing and name == 'product':
                    assert await page.evaluate("document.fonts.check('16px Inter')")
                elif name != 'dawn':
                    assert await page.evaluate('document.fonts.check(\'18px "Wantify Editorial"\')')
                options=dict(type='jpeg',quality=91,animations='disabled')
                await page.screenshot(path=args.output/f'{name}-{width}.jpg',full_page=True,style='[data-sticky]{visibility:hidden!important}',**options)
                item={'page':name,'width':width,'height':height,'document_height':await page.locator('body').evaluate('e=>e.scrollHeight')}
                if name == 'product':
                    hero=page.locator('.w3-layout' if args.landing else '.wf-hero')
                    await hero.screenshot(path=args.output/f'hero-{width}.jpg',style='[data-sticky]{visibility:hidden!important}',**options)
                    await page.evaluate('window.scrollTo(0,0)')
                    await page.screenshot(path=args.output/f'viewport-{width}.jpg',**options)
                    item['title_top']=round((await page.locator('h1').bounding_box())['y'])
                    item['cta_top']=round((await page.locator('[data-buy]').bounding_box())['y'])
                if name == 'product':
                    item['sticky_visible'] = await page.locator('[data-sticky]').is_visible()
                if name == 'dawn':
                    item['title_top']=round((await page.locator('h1').bounding_box())['y'])
                if args.landing and name=='product' and width<740:
                    await page.locator('[data-buy]').evaluate("el=>window.scrollBy(0,el.getBoundingClientRect().bottom+30)")
                    await page.wait_for_selector('[data-sticky]:visible')
                    await page.screenshot(path=args.output/f'sticky-{width}.jpg',**options)
                record.append(item)
            assert not errors,errors
            await context.close()
        await browser.close()
    print(json.dumps(record,indent=2))
asyncio.run(main())

"""Exercise the storefront header variants rendered by render-fixtures.mjs."""
import argparse
import asyncio
from pathlib import Path
from urllib.parse import urlsplit

from playwright.async_api import async_playwright, expect

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('fixtures', type=Path)
parser.add_argument('--screens', type=Path)
parser.add_argument('--chromium', default='/usr/bin/chromium')
args = parser.parse_args()


async def check():
    async with async_playwright() as api:
        browser = await api.chromium.launch(executable_path=args.chromium, args=['--no-sandbox'])
        page = await browser.new_page(viewport={'width':1440,'height':900})
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))

        async def route_resource(route):
            path = urlsplit(route.request.url).path
            if path.startswith('/assets/'):
                file = root/path.lstrip('/')
            elif path.startswith('/fixture/'):
                file = root/'tests/media'/Path(path).name
            else:
                file = args.fixtures/(path.lstrip('/')+'.html')
            await route.fulfill(path=file)
        await page.route('http://wantify.test/**', route_resource)

        async def visit(name):
            await page.goto('http://wantify.test/'+name)
            await page.evaluate('document.fonts.ready')
        head = page.locator('.wf-head')
        brand = head.locator('.wf-head__brand')

        async def positions(width, expected):
            await page.set_viewport_size({'width':width,'height':900})
            box = await brand.bounding_box()
            assert box is not None
            midpoint = box['x'] + box['width']/2
            if expected == 'center':
                assert abs(midpoint-width/2) < 1, (width, midpoint)
            elif expected == 'left':
                assert midpoint < width*.35, (width, midpoint)
            else:
                assert midpoint > width*.65, (width, midpoint)
            assert await page.evaluate('document.documentElement.scrollWidth <= innerWidth'), width
            assert await head.evaluate('''el => {
              const b=el.querySelector('.wf-head__brand').getBoundingClientRect();
              return [...el.querySelectorAll('.wf-head__tools a,.wf-head__leading a,.wf-head__leading summary')]
                .filter(n=>n.checkVisibility()).every(n=>{
                  const q=n.getBoundingClientRect();
                  return q.right<=b.left+.5 || q.left>=b.right-.5 || q.bottom<=b.top+.5 || q.top>=b.bottom-.5;
                });
            }'''), (expected,width,'logo overlap')

        async def capture(name):
            if args.screens:
                args.screens.mkdir(parents=True,exist_ok=True)
                await page.screenshot(path=args.screens/(name+'.jpg'),type='jpeg',quality=90)

        widths = [320,390,430,768,850,1440,1920]
        for name,align in [('home','left'),('preview-product','center'),('header-premium','center'),('header-logo','center')]:
            await visit(name)
            for w in widths:
                await positions(w,align)
                if w in (390,1440):
                    await capture(name+'-'+str(w))
        await expect(head.locator('a,summary')).to_have_count(1)
        await expect(head.locator('.wf-head__notice')).to_have_count(0)
        await visit('home')
        await expect(head.locator('a')).to_have_text(['Wantify','Shop all','Customer care'])
        await visit('header-independent')
        await expect(brand).to_have_text('Studio')
        await expect(head.locator('a')).to_have_count(1)
        await expect(head.locator('a')).to_have_text('Care')
        await visit('header-premium')
        await positions(390,'center')
        drawer = head.locator('.wf-head__drawer')
        await drawer.locator(':scope > summary').focus()
        await page.keyboard.press('Enter')
        await expect(drawer.locator('nav')).to_be_visible()
        branch = drawer.locator('.wf-head__branch')
        await branch.locator('summary').click()
        await expect(branch.get_by_role('link',name='Table lamps')).to_have_attribute('href','/collections/table-lamps')
        await page.keyboard.press('Escape')
        await expect(branch.locator('summary')).to_be_focused()
        await page.keyboard.press('Escape')
        await expect(drawer.locator(':scope > summary')).to_be_focused()
        await expect(drawer.locator('nav')).to_be_hidden()
        await positions(1440,'center')
        await expect(drawer).to_be_hidden()
        for url in ['/en-gb/cart','/en-gb/search','/en-gb/account','#wantify-service']:
            await expect(head.locator(f'.wf-head__icon[href="{url}"]')).to_be_visible()
        icon = head.locator('.wf-head__icon[href="/en-gb/search"] svg')
        await expect(icon).to_have_css('color','rgb(115, 54, 65)')
        await expect(icon).to_have_css('width','24px')
        await expect(head).to_have_css('border-bottom-width','1px')
        await expect(head.locator('.wf-head__notice a')).to_have_attribute('href','/collections/new')
        await page.evaluate('scrollTo(0,450)')
        assert abs((await head.bounding_box())['y']) < 1
        await visit('header-mixed')
        for w in widths:
            await positions(w, 'left' if w < 850 else 'right')
            assert abs((await brand.locator('img').bounding_box())['width']-(80 if w<850 else 148))<1
        await visit('header-reversed')
        for w in widths:
            await positions(w,'right' if w<850 else 'left')
        await visit('header-overlay')
        await positions(1440,'center')
        await expect(head).to_have_css('background-color','rgba(0, 0, 0, 0)')
        assert abs((await page.locator('.wf-home').bounding_box())['y']) < 1
        await visit('header-custom')
        await expect(head.locator('.wf-head__notice')).to_have_count(0)
        await expect(head.get_by_role('link',name='Studio support')).to_have_attribute('href','/pages/support')
        for w,h in [(1440,98),(390,72)]:
            await positions(w,'left')
            assert (await head.bounding_box())['height'] >= h
            assert abs((await brand.bounding_box())['x']-24) < 1
        await visit('header-anonymous')
        await expect(brand).to_have_text('Atelier')
        await expect(head.locator('[href="/en-gb/account"]')).to_have_count(0)
        await visit('header-hidden')
        await expect(head).to_have_count(0)
        assert abs((await page.locator('main').bounding_box())['y']) < 1
        assert not errors,errors
        print('PASS: four header presets, seven widths, alignment and hit-box separation, independent instances, responsive image sizing, menu keyboard flow, optional actions, sticky/overlay and hidden headers')
        await browser.close()

asyncio.run(check())

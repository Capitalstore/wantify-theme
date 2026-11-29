"""Run after render-fixtures.mjs. Requires Python Playwright and Chromium."""
import argparse
import asyncio
import re
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from playwright.async_api import async_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'http://wantify.test'
parser = argparse.ArgumentParser()
parser.add_argument('fixtures', type=Path)
parser.add_argument('--screens', type=Path)
parser.add_argument('--chromium', default='/usr/bin/chromium')
args = parser.parse_args()


async def run():
    async with async_playwright() as driver:
        browser = await driver.chromium.launch(executable_path=args.chromium, args=['--no-sandbox'])
        page = await browser.new_page(viewport={'width': 1366, 'height': 920}, reduced_motion='reduce')
        errors, requests = [], []
        page.on('pageerror', lambda error: errors.append(str(error)))
        mode = 'ok'
        resolving_fails = False

        async def route_request(route):
            url = urlsplit(route.request.url)
            query = parse_qs(url.query)
            if url.hostname == 'checkout.example.invalid':
                return await route.fulfill(body='<h1>Fixture destination</h1>', content_type='text/html')
            assert url.hostname == 'wantify.test', url.hostname
            if url.path.startswith('/assets/'):
                return await route.fulfill(path=ROOT / url.path.lstrip('/'))
            if url.path == '/api/2026-10/graphql.json':
                data = route.request.post_data_json['variables']
                requests.append(data)
                await asyncio.sleep(.08)
                lines = data['input']['lines']
                nodes = [{'merchandise': {'id': line['merchandiseId']}, 'quantity': line['quantity']} for line in lines]
                if mode == 'partial':
                    nodes[0]['quantity'] -= 1
                amount = sum({'101': 2995, '102': 3495, '201': 4995, '202': 5995, '301': 1295}[item['merchandiseId'].split('/')[-1]] * item['quantity'] for item in lines)
                if mode == 'reprice':
                    amount -= 300
                payload = {'cart': {'checkoutUrl': 'https://checkout.example.invalid/checkout',
                                    'lines': {'nodes': nodes, 'pageInfo': {'hasNextPage': False}},
                                    'cost': {'subtotalAmount': {'amount': str(amount / 100), 'currencyCode': 'GBP'}}},
                           'warnings': [], 'userErrors': []}
                if mode == 'stock':
                    payload['userErrors'] = [{'message': 'Available stock has changed.'}]
                if mode == 'down':
                    return await route.fulfill(status=503, body='')
                return await route.fulfill(json={'data': {'cartCreate': payload}})
            if 'section_id' in query:
                if resolving_fails:
                    return await route.fulfill(status=503, body='')
                v = query.get('variant', [None])[0] or {'1': 101, '2': 102, '3': 103}[query['option_values'][0]]
                return await route.fulfill(path=args.fixtures / f'variant-{v}.html')
            file = {'/':'home', '/preview/lamp':'preview-product', '/products/mug':'second-product'}.get(url.path, 'product')
            return await route.fulfill(path=args.fixtures / f'{file}.html')

        await page.route('**/*', route_request)
        await page.goto(ORIGIN + '/products/lamp')
        buy = page.locator('[data-buy]')
        total = page.locator('[data-total]')
        await expect(buy).to_be_enabled()
        await expect(total).to_have_text('£29.95 GBP')
        await expect(page.locator('.wf-mast a, [href="/"], [href*="/cart"], [href*="/collections"]')).to_have_count(0)
        await expect(page.locator('h1')).to_have_count(1)
        await expect(page.locator('script[type="application/ld+json"]')).to_have_count(1)
        await expect(page.locator('[data-upsell]')).not_to_be_checked()
        await expect(page.locator('.fixture-copy')).to_have_text('The Everyday Lamp')
        await expect(page.locator('.fixture-html')).to_have_text('A static editorial fragment.')
        await expect(page.locator('.fixture-copy')).to_have_css('color', 'rgb(45, 69, 52)')
        await page.locator('.wf-custom [data-wantify-action="choose"]').click()
        await expect(page.locator('#wantify-choices')).to_be_focused()
        await page.locator('[data-zoom]').first.click()
        await expect(page.locator('dialog')).to_be_visible()
        await page.keyboard.press('Escape')
        await expect(page.locator('dialog')).not_to_be_visible()
        await page.locator('input[type=number]').fill('2')
        await expect(total).to_have_text('£59.90 GBP')
        await page.locator('[data-offer][value=trio]').check()
        await expect(total).to_have_text('£89.85 GBP')
        await page.locator('[data-offer][value=pair]').check()
        await expect(total).to_have_text('£49.95 GBP')
        await expect(page.locator('[data-options]')).to_be_hidden()
        await page.locator('.wf-offer select').select_option('202')
        await expect(total).to_have_text('£59.95 GBP')
        await page.locator('[data-upsell]').check()
        await expect(total).to_have_text('£72.90 GBP')
        await page.locator('[data-upsell]').uncheck()
        await expect(total).to_have_text('£59.95 GBP')
        await page.locator('[data-offer][value=single]').check()
        await expect(total).to_have_text('£29.95 GBP')
        await page.locator('[data-option][value="2"]').check()
        await expect(total).to_have_text('£34.95 GBP')
        await expect(page.locator('[data-offer][value=trio]')).to_be_disabled()
        await page.locator('input[type=number]').fill('3')
        await expect(buy).to_be_disabled()
        await page.locator('[data-option][value="3"]').check()
        await expect(buy).to_have_text('Selection unavailable→')
        await expect(buy).to_be_disabled()
        resolving_fails = True
        await page.locator('[data-option][value="1"]').check()
        await expect(page.locator('[data-variant-retry]')).to_be_visible()
        await expect(buy).to_be_disabled()
        resolving_fails = False
        await page.locator('[data-variant-retry]').click()
        await expect(total).to_have_text('£29.95 GBP')
        for mode, message in [('stock', 'Available stock'), ('partial', 'Stock has changed'), ('down', 'Please try again')]:
            await buy.click()
            await expect(page.locator('[data-status]')).to_contain_text(message)
            await expect(buy).to_be_enabled()
        mode = 'reprice'
        await page.evaluate("Promise.all([document.querySelector('wantify-purchase').buy(), document.querySelector('wantify-purchase').buy()])")
        await expect(buy).to_contain_text('Continue at £26.95')
        assert len(requests) == 4
        await page.locator('[data-upsell]').check()
        await expect(total).to_have_text('£42.90 GBP')
        await expect(buy).to_contain_text('Buy now')
        mode = 'ok'
        await page.locator('[data-offer][value=pair]').check()
        await buy.click()
        await page.wait_for_url('https://checkout.example.invalid/checkout')
        assert requests[-1]['input'] == {'buyerIdentity': {'countryCode': 'GB'}, 'lines': [
            {'merchandiseId': 'gid://shopify/ProductVariant/202', 'quantity': 1},
            {'merchandiseId': 'gid://shopify/ProductVariant/301', 'quantity': 1}
        ]}
        assert requests[-1]['language'] == 'EN'
        await page.goto(ORIGIN + '/products/lamp')
        mode = 'reprice'
        await page.locator('.wf-custom [data-wantify-action="buy"]').click()
        await expect(buy).to_contain_text('Continue at')
        before = len(requests)
        await buy.click()
        await page.wait_for_url('https://checkout.example.invalid/checkout')
        assert len(requests) == before
        await page.goto(ORIGIN + '/products/lamp')
        await page.locator('wantify-purchase').evaluate("(el, html) => { el.outerHTML=html }", (args.fixtures / 'no-options.html').read_text())
        await expect(buy).to_be_enabled()
        await expect(page.locator('[data-upsell], [data-offer]')).to_have_count(0)
        await expect(page.locator('.wf-quantity')).to_be_hidden()
        assert await page.locator('wantify-purchase').evaluate('el => el.setQuantity(5)') is False
        await page.goto(ORIGIN + '/products/mug')
        await expect(page.locator('h1')).to_have_text('Morning mug')
        await expect(page.locator('.wf-details .wf-kicker')).to_have_text('Studio pottery')
        await expect(page.locator('wantify-purchase')).to_have_class(re.compile('wf-colour-scheme-2'))
        await expect(page.locator('[data-upsell], [data-offer]')).to_have_count(0)
        await page.goto(ORIGIN + '/products/lamp')
        await page.locator('wantify-purchase').evaluate("(el, html) => { el.outerHTML=html }", (args.fixtures / 'dropdown.html').read_text())
        await page.locator('select[data-option]').select_option('2')
        await expect(total).to_have_text('£34.95 GBP')
        for width in [320, 390, 768, 1024, 1440]:
            await page.set_viewport_size({'width': width, 'height': 860})
            for name, address in [('home', '/'), ('product', '/preview/lamp')]:
                await page.goto(ORIGIN + address)
                await page.evaluate('window.scrollTo(0,0)')
                if name == 'product':
                    await expect(buy).to_be_enabled()
                assert await page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (name, width)
                if width in [390, 1440] and args.screens:
                    args.screens.mkdir(exist_ok=True, parents=True)
                    await page.screenshot(path=args.screens / f'{name}-{width}.jpg', type='jpeg', quality=84, full_page=True)
            if width == 390:
                await page.locator('[data-thumb="12"]').click()
                await expect(page.locator('[data-thumb="12"]')).to_have_attribute('aria-current','true')
                await page.locator('.wf-track').evaluate('track => track.scrollTo(0, 0)')
                await expect(page.locator('[data-thumb="11"]')).to_have_attribute('aria-current','true')
                await page.locator('[data-offer][value=trio]').check()
                await page.evaluate('window.scrollTo(0, document.body.scrollHeight)')
                await expect(page.locator('[data-sticky]')).to_be_visible()
                await expect(page.locator('[data-sticky-total]')).to_have_text('£89.85 GBP')
        assert not errors, errors
        print('PASS: purchase controls, exact checkout lines, failures, confirmation, editor replacement, scoped custom content, gallery and 10 viewport/page checks')
        await browser.close()


asyncio.run(run())

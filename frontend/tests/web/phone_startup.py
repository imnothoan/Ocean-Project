"""Exercise first paint, font failure and delayed session restoration on the phone entry point."""
import argparse
import asyncio
import os
import secrets
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from playwright.async_api import async_playwright, expect
from fixtures import call, login


async def check(args):
    # A direct link to an editor without a chosen report intentionally shows an empty state.
    title = "Shoreline check " + secrets.token_hex(5)
    call("POST", "/api/reports", login()["access_token"], {
        "category": "pollution", "title": title, "location": "Sơn Trà",
    })
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(executable_path=args.chromium,args=['--disable-dev-shm-usage'])
        for fail_body_font in (False, True):
            context = await browser.new_context(viewport={'width':414,'height':896})
            page = await context.new_page()
            requested = set()

            async def font(route):
                url = urlsplit(route.request.url)
                # Metro sends the asset path in the query. An Expo export serves it directly.
                asset_path = parse_qs(url.query).get('unstable_path', [url.path])[0]
                name = Path(asset_path).name.split('.')[0]
                requested.add(name)
                if fail_body_font and name == 'AfacadFlux_400Regular':
                    await route.abort('failed')
                else:
                    await route.continue_()

            await page.route('**/*.ttf*', font)
            await page.goto(args.url,wait_until='domcontentloaded')
            await expect(page.get_by_test_id('frame-403:2759')).to_be_visible(timeout=10000)
            await page.get_by_role('button',name='Filter',exact=True).click()
            await expect(page.get_by_text('Map filters',exact=True)).to_be_visible()
            assert requested and all(name.startswith('AfacadFlux_') for name in requested), requested
            if fail_body_font:
                assert 'AfacadFlux_400Regular' in requested, requested
                await context.close()
                continue

            await page.goto(args.url+'/?frame=1249-216',wait_until='domcontentloaded')
            await page.get_by_test_id('auth-email').fill(os.environ['QA_EMAIL'])
            await page.get_by_test_id('auth-password').fill(os.environ['QA_PASSWORD'])
            await page.get_by_test_id('auth-submit').click()
            await expect(page.get_by_test_id('frame-1249:216')).to_be_visible(timeout=15000)
            # Tracking and editing both use the shared body face. Avoid extra font downloads.
            assert not any(name.startswith('Inter_') for name in requested)
            await page.goto(args.url+'/?frame=230-1379',wait_until='domcontentloaded')
            await page.get_by_text(title, exact=True).click()
            await page.get_by_role('button', name='Edit report', exact=True).click()
            await expect(page.get_by_test_id('1253:373')).to_have_value(title)
            await expect(page.get_by_test_id('frame-1253:343')).to_be_visible(timeout=15000)
            await page.wait_for_function('["AfacadFlux_700Bold", "AfacadFlux_400Regular"].every(name => [...document.fonts].some(face => face.family.includes(name) && face.status === "loaded"))')
            assert {'AfacadFlux_400Regular', 'AfacadFlux_700Bold'}.issubset(requested), requested
            assert not any(name.startswith('Inter_') for name in requested), requested
            # Use the real saved refresh token. Expire only the locally cached expiry time.
            await page.evaluate('''key => {
              const session = JSON.parse(localStorage.getItem(key));
              if (!session.refresh_token) throw Error('Missing authenticated test session');
              session.expires_at = Math.floor(Date.now()/1000) - 60;
              localStorage.setItem(key, JSON.stringify(session));
            }''', os.environ.get('EXPO_PUBLIC_AUTH_SCOPE', 'sb-eennwumflulpfhcfzupe-auth-token'))
            refreshing, release = asyncio.Event(), asyncio.Event()

            async def hold_refresh(route):
                refreshing.set()
                await release.wait()
                await route.continue_()

            await page.route('**/api/auth/refresh', hold_refresh)
            try:
                await page.goto(args.url+'/?frame=666-4366',wait_until='domcontentloaded')
                await asyncio.wait_for(refreshing.wait(), timeout=12)
                await expect(page.get_by_test_id('frame-403:2759')).to_be_visible(timeout=8000)
                await expect(page.get_by_test_id('auth-email')).to_have_count(0)
            finally:
                release.set()
            await expect(page.get_by_test_id('frame-666:4366')).to_be_visible(timeout=18000)
            await context.close()
        await browser.close()
        print('The map opened with a failed typeface and during a held session refresh. The same launch then opened the requested member profile. Report tracking and editing reused the startup fonts.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url',type=lambda value:value.rstrip('/'))
    parser.add_argument('--chromium')
    args = parser.parse_args()
    if urlsplit(args.url).hostname not in ('localhost','127.0.0.1','::1'):
        parser.error('Use the isolated local app and its test account.')
    asyncio.run(check(args))

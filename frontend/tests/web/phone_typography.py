"""Measure visible, rendered text inside each directly navigable phone frame."""
import argparse
import asyncio
import os
import sys
from pathlib import Path
from urllib.parse import urlsplit

from playwright.async_api import async_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'ios'))
from sweep import routes


MEASURE = """frame => {
  const issues = [];
  const seen = new Set();
  for (const el of frame.querySelectorAll('div[dir], span[dir]')) {
    const text = el.textContent.trim();
    if (!text || el.children.length) continue;
    const bounds = el.getBoundingClientRect();
    if (!bounds.width || !bounds.height) continue;
    const style = getComputedStyle(el);
    if (parseFloat(style.fontSize) < 12 && /[a-z]{2}/i.test(text))
      issues.push(['small', text]);
    if (style.overflow === 'hidden' && text.length > 2 &&
        (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2))
      issues.push(['clipped', text]);
    if (bounds.left >= -1 && bounds.right <= innerWidth + 1) continue;
    let rail = el.parentElement;
    while (rail && rail !== frame &&
           !(rail.scrollWidth > rail.clientWidth && /auto|scroll/.test(getComputedStyle(rail).overflowX)))
      rail = rail.parentElement;
    if (!rail || rail === frame) {
      issues.push(['outside', text]);
      continue;
    }
    const before = rail.scrollLeft;
    rail.scrollLeft += bounds.left - rail.getBoundingClientRect().left;
    const after = el.getBoundingClientRect();
    rail.scrollLeft = before;
    if (after.left < -1 || after.right > innerWidth + 1) issues.push(['unreachable', text]);
    else seen.add(text);
  }
  return { issues, reachableByScroll: seen.size };
}"""


async def main(args):
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=args.chromium, args=['--disable-dev-shm-usage'])
        context = await browser.new_context(locale=args.locale, reduced_motion='reduce', viewport={'width': 414, 'height': 896})
        login = await context.new_page()
        await login.goto(args.url + '/?frame=666-4366', wait_until='domcontentloaded')
        await login.get_by_test_id('auth-email').fill(os.environ['QA_EMAIL'])
        await login.get_by_test_id('auth-password').fill(os.environ['QA_PASSWORD'])
        await login.get_by_test_id('auth-submit').click()
        await login.get_by_test_id('frame-666:4366').wait_for(timeout=30000)
        pending = asyncio.Queue()
        for width, height in ((320, 690), (414, 896)):
            for frame in routes:
                pending.put_nowait((width, height, frame))
        failures = []
        reachable = 0

        async def worker():
            nonlocal reachable
            page = await context.new_page()
            while not pending.empty():
                width, height, frame = pending.get_nowait()
                await page.set_viewport_size({'width': width, 'height': height})
                await page.goto(args.url + '/?frame=' + frame.replace(':', '-'), wait_until='domcontentloaded')
                content = page.get_by_test_id('frame-' + frame)
                await content.wait_for(timeout=20000)
                await page.evaluate('document.fonts.ready')
                await page.evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
                measured = await content.evaluate(MEASURE)
                if measured['issues']:
                    failures.append((width, frame, measured['issues']))
                reachable += measured['reachableByScroll']
            await page.close()

        await asyncio.gather(*(worker() for _ in range(3)))
        await browser.close()
        if failures:
            raise AssertionError(failures)
        print(f'{args.locale}: {len(routes)} frames × 2 sizes passed. {reachable} off-screen labels were reached by horizontal scrolling.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url', type=lambda url: url.rstrip('/'))
    parser.add_argument('--chromium')
    parser.add_argument('--locale', choices=['en-US', 'vi-VN'], default='en-US')
    args = parser.parse_args()
    if urlsplit(args.url).hostname not in ('localhost', '127.0.0.1', '::1'):
        parser.error('Use the isolated test app and its QA member session.')
    asyncio.run(main(args))

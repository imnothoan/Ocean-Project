"""Exercise a photo report and an approved event against the isolated phone services."""
import argparse
import os
from pathlib import Path
import re
import secrets
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]


def fieldwork(browser, url, width, capture=None):
    ctx = browser.new_context(viewport={'width': width, 'height': 896 if width == 414 else 690}, has_touch=True)
    page = ctx.new_page()
    page.set_default_timeout(18000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    screen = lambda frame: expect(page.get_by_test_id('frame-' + frame)).to_be_visible()
    tap = lambda node: page.get_by_test_id(node).click()
    button = lambda name: page.get_by_role('button', name=name, exact=True)
    def goto(frame):
        page.goto(url + '/?frame=' + frame.replace(':', '-'), wait_until='domcontentloaded')

    def snap(name):
        if capture:
            page.screenshot(path=capture / f'{width}-{name}.png')

    def attach(control, file):
        with page.expect_file_chooser() as prompt:
            control.click()
        prompt.value.set_files(ROOT / 'assets' / 'community' / file)

    try:
        goto('666:4366')
        page.get_by_test_id('auth-email').fill(os.environ['QA_EMAIL'])
        page.get_by_test_id('auth-email').press('Enter')
        expect(page.get_by_test_id('auth-password')).to_be_focused()
        page.get_by_test_id('auth-password').fill(os.environ['QA_PASSWORD'])
        page.get_by_test_id('auth-password').press('Enter')
        screen('666:4366')

        goto('230:1093')
        tap('230:2160')
        button('Photo privacy').click()
        expect(page.get_by_text('Your original photos', exact=False)).to_be_visible()
        button('Photo privacy').click()
        snap('camera-empty')
        attach(button('Choose first photo'), 'marine-debris.jpg')
        attach(button('Gallery'), 'cleanup-beach.png')
        expect(page.get_by_text('PHOTOS ATTACHED (2)')).to_be_visible()
        button('Preview photo 1').click()
        button('Remove selected photo').click()
        expect(page.get_by_text('PHOTOS ATTACHED (1)')).to_be_visible()
        snap('camera-selected')
        tap('242:4668')
        page.get_by_label('Address or coordinates').fill('16.0600, 108.2400')
        button('Confirm location').click()
        tap('242:4827')
        tap('242:4855')
        tap('242:4882')
        tap('242:4927')
        title = 'Shoreline observation ' + secrets.token_hex(4)
        page.get_by_test_id('242:4968').fill(title)
        tap('242:4988')
        expect(page.get_by_text('1 photo attached', exact=True)).to_be_visible()
        snap('report-review')
        tap('1253:3038')
        screen('230:1402')
        tap('250:437')
        screen('1249:216')
        expect(button('Edit report')).to_be_visible()
        goto('230:1379')
        page.get_by_role('button', name=re.compile(re.escape(title))).click()
        screen('1249:216')
        evidence = page.get_by_role('img', name='Report evidence', exact=True)
        expect(evidence).to_be_visible()
        assert evidence.evaluate('async img => { await img.decode(); return img.naturalWidth > 0; }')
        snap('saved-report')

        goto('230:1379')
        page.get_by_role('button', name=re.compile('Reviewed shoreline observation')).click()
        button('View impact').click()
        screen('1253:517')
        snap('reviewed-impact')

        goto('258:906')
        expect(page.get_by_text('Coast survey practice', exact=True)).to_be_visible()
        check_in = button('Check-in')
        existing = button('Certificate')
        if existing.count():
            existing.click()
        else:
            check_in.click()
            page.get_by_test_id('258:1146').fill(os.environ['QA_EVENT_CODE'])
            tap('258:1139')
            screen('258:1177')
            snap('checked-in')
            tap('258:1193')
        screen('258:1450')
        snap('certificate')
        assert not errors, errors
        print(f'{width}pt · photo selection/removal, private upload, saved report, impact and attendance certificate passed.', flush=True)
    except Exception:
        if capture:
            snap('fieldwork-failure')
        raise
    finally:
        ctx.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url')
    parser.add_argument('--chromium')
    parser.add_argument('--capture', type=Path)
    args = parser.parse_args()
    if urlsplit(args.url).hostname not in ('localhost','127.0.0.1','::1'):
        parser.error('Run this check against the disposable local services.')
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=args.chromium, args=['--disable-dev-shm-usage'])
        for width in (414, 320):
            fieldwork(browser, args.url.rstrip('/'), width, args.capture)
        browser.close()

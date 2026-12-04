"""Check the volunteer form's date selection, reading layout and keyboard navigation."""
import argparse
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect


def check(browser, url, width, capture):
    page = browser.new_page(viewport={'width': width, 'height': 896 if width == 414 else 690}, has_touch=True)
    button = lambda name: page.get_by_role('button', name=name, exact=True)
    field = lambda name: page.get_by_role('textbox', name=name, exact=True)
    try:
        page.goto(url + '/?frame=1335-4347', wait_until='domcontentloaded')
        page.get_by_test_id('auth-email').fill(os.environ['QA_EMAIL'])
        page.get_by_test_id('auth-password').fill(os.environ['QA_PASSWORD'])
        page.get_by_test_id('auth-submit').click()
        expect(field('Full name')).to_be_visible()
        field('Full name').press('Enter')
        expect(field('Date of birth')).to_be_focused()
        button('Choose date of birth').click()
        picker = page.locator('input[type=date]')
        picker.fill('2000-02-29')
        button('Cancel').click()
        expect(field('Date of birth')).to_have_value('')
        button('Choose date of birth').click()
        picker.fill('2000-02-29')
        button('Use date').click()
        expect(field('Date of birth')).to_have_value('2000-02-29')
        field('Date of birth').press('Enter')
        expect(field('Email')).to_be_focused()
        field('Email').press('Enter')
        expect(field('Phone number')).to_be_focused()
        button('Next field').click()
        expect(field('Preferred location')).to_be_focused()
        field('Preferred location').press('Enter')
        reason = field('Why do you want to volunteer?')
        expect(reason).to_be_focused()
        reason.fill('Help record coastal observations during cleanup days.')
        button('Finish motivation').click()
        expect(reason).not_to_be_focused()
        radio = page.get_by_role('radio', name='4-8 hours', exact=True)
        radio.click()
        expect(radio).to_be_checked()
        consent = page.get_by_role('checkbox')
        consent.click()
        expect(consent).to_be_checked()
        if capture:
            page.screenshot(path=capture / f'{width}-volunteer-draft.png')
        consent.click()
        expect(consent).not_to_be_checked()
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    finally:
        page.close()
    print(f'{width}pt · leap-day picker commit/cancel, keyboard next/done, commitment, consent and bounds passed.', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url')
    parser.add_argument('--chromium')
    parser.add_argument('--capture', type=Path)
    args = parser.parse_args()
    if urlsplit(args.url).hostname not in ('localhost', '127.0.0.1', '::1'):
        parser.error('Run the volunteer member check against the isolated test project.')
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium, args=['--disable-dev-shm-usage'])
        for width in (414, 320):
            check(browser, args.url.rstrip('/'), width, args.capture)
        browser.close()

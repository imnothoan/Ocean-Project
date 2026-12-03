"""Verify the phone's language setting with a real account and the isolated Supabase guide catalog."""
import argparse
import secrets
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


def check(browser, base, width):
    context = browser.new_context(locale='en-US', reduced_motion='reduce', viewport={'width': width, 'height': 896})
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_default_timeout(20000)
    def profile():
        page.goto(base + '/?frame=666-3592', wait_until='domcontentloaded')
        return page.get_by_test_id('language-settings')
    def select(language, close):
        page.get_by_test_id('language-settings').click()
        radio = page.get_by_test_id('language-' + language)
        radio.click()
        expect(radio).to_be_checked()
        page.get_by_role('button', name=close, exact=True).click()
    def button(text):
        return page.get_by_role('button', name=text, exact=True)
    profile().wait_for()
    select('vi', 'Đóng')
    expect(button('Sửa hồ sơ')).to_be_visible()
    page.get_by_role('tab', name='Sự kiện').click()
    page.get_by_test_id('258:484').click()
    expect(page.get_by_role('heading', name='Bộ lọc sự kiện')).to_be_visible()
    button('Trung bình').click()
    page.get_by_role('button', name='Áp dụng').click()
    page.get_by_test_id('258:484').click()
    expect(button('Trung bình')).to_have_attribute('aria-selected', 'true')
    button('Hủy').click()
    page.goto(base + '/?frame=666-4366', wait_until='domcontentloaded')
    expect(page.get_by_text('Chào mừng trở lại', exact=True)).to_be_visible()
    email_input = page.get_by_test_id('auth-email')
    email = 'language-' + secrets.token_hex(7) + '@example.com'
    email_input.fill(email)
    select('en', 'Close')
    expect(email_input).to_have_value(email)
    expect(page.get_by_text('Welcome back', exact=True)).to_be_visible()
    button('New here? Sign up').click()
    page.get_by_test_id('auth-password').fill(secrets.token_urlsafe(20))
    page.get_by_test_id('auth-submit').click()
    page.get_by_test_id('frame-666:4366').wait_for()
    profile().wait_for()
    select('vi', 'Đóng')
    page.goto(base + '/?frame=292-3681', wait_until='domcontentloaded')
    search = page.get_by_test_id('292:3688')
    search.fill('Map')
    search.press('Enter')
    page.get_by_test_id('frame-403:2866').wait_for()
    page.goto(base + '/?frame=230-2029', wait_until='domcontentloaded')
    lookup = page.get_by_test_id('255:718')
    lookup.fill('ca voi xanh')
    whale = page.get_by_role('radio', name='Cá voi xanh', exact=True)
    whale.click()
    expect(whale).to_be_checked()
    lookup.fill('Balaenoptera musculus')
    expect(whale).to_be_visible()
    page.goto(base + '/?frame=666-4366', wait_until='domcontentloaded')
    name = page.get_by_test_id('666:4384')
    name.fill('Map')
    page.get_by_test_id('666:4411').click()
    expect(page.get_by_role('heading', name='Map', exact=True)).to_be_visible()
    page.reload(wait_until='domcontentloaded')
    profile().wait_for()
    expect(page.get_by_role('heading', name='Map', exact=True)).to_be_visible()
    select('device', 'Close')
    expect(button('Edit profile')).to_be_visible()
    expect(page.get_by_role('heading', name='Map', exact=True)).to_be_visible()
    assert not errors, errors
    context.close()
    print(f'{width}pt · language switching, original input, persisted preference, editable profile, event filtering and bilingual species lookup passed.', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url')
    parser.add_argument('--chromium')
    args = parser.parse_args()
    if urlsplit(args.url).hostname not in ('localhost', '127.0.0.1', '::1'):
        parser.error('Use the isolated QA app and account.')
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=args.chromium)
        for width in (320, 414):
            check(browser, args.url.rstrip('/'), width)
        browser.close()

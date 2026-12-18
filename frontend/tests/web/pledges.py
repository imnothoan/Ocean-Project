"""Exercise a password account and a pledge through the Expo UI on a disposable phone project.

Events no longer link to the old pledge campaigns, so the check opens the campaign list directly."""
import argparse
import re
import secrets
from datetime import date

from playwright.sync_api import expect, sync_playwright


def check(browser, url, width):
    page = browser.new_page(viewport={'width': width, 'height': 896})
    page.set_default_timeout(20000)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    email = 'pledge-' + secrets.token_hex(7) + '@example.com'
    password = secrets.token_urlsafe(18)
    campaign = 'Coastal cleanup pledge board'
    button = lambda name: page.get_by_role('button', name=name, exact=True)
    def login():
        page.get_by_test_id('auth-email').fill(email)
        page.get_by_test_id('auth-password').fill(password)
        page.get_by_test_id('auth-submit').click()
    page.goto(url + '/?frame=1581-1359', wait_until='domcontentloaded')
    page.get_by_text(campaign, exact=True).first.click()
    button('Make a pledge').click()
    page.get_by_test_id('pledge-amount').fill('2.50')
    button('Continue').click()
    page.get_by_label('Supporter name').fill('Coast reader')
    page.get_by_label('Personal note').fill('A private shoreline pledge')
    button('Review pledge').click()
    expect(page.get_by_text('Coast reader', exact=True)).to_be_visible()
    button('Save pledge').click()
    page.get_by_test_id('auth-to-signup').click()
    login()
    expect(page.get_by_test_id('frame-1581:1711')).to_be_visible()
    button('Save pledge').click()
    expect(page.get_by_text('Thank you for your pledge', exact=True)).to_be_visible()
    button('View acknowledgment').click()
    expect(page.get_by_text('$2.50', exact=True)).to_be_visible()
    reference = page.get_by_text(re.compile(r'^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$', re.I))
    expect(reference).to_be_visible()
    saved_id = reference.inner_text()
    button('My pledge history').click()
    expect(page.get_by_text('1 pledge', exact=True)).to_be_visible()
    button('Select date').click()
    page.get_by_label('Pledge date').fill(date.today().isoformat())
    button('View acknowledgment').click()
    expect(page.get_by_text(saved_id, exact=True)).to_be_visible()

    page.goto(url + '/?frame=666-3592', wait_until='domcontentloaded')
    page.get_by_test_id('759:518').click()
    page.get_by_test_id('profile-sign-out').click()
    page.get_by_test_id('confirm-sign-out').click()
    expect(page.get_by_test_id('frame-403:2759')).to_be_visible()
    page.goto(url + '/?frame=1581-1920', wait_until='domcontentloaded')
    login()
    expect(page.get_by_text('1 pledge', exact=True)).to_be_visible()
    button('View acknowledgment').click()
    expect(page.get_by_text(saved_id, exact=True)).to_be_visible()
    assert not errors, errors
    page.close()
    print(f'{width}pt · signup, named pledge, history/date filter, sign-out, password sign-in and saved reference passed.', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url', help='Expo UI connected to a disposable phone API')
    parser.add_argument('--chromium')
    args = parser.parse_args()
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=args.chromium, args=['--disable-dev-shm-usage'])
        for width in (414, 320):
            check(browser, args.url.rstrip('/'), width)
        browser.close()

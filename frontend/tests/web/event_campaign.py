"""Publish an event linked to a real pledge campaign, then remove the optional link."""
import argparse
import re
from datetime import date, timedelta
import os
import secrets
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


def check(browser, url, width):
    page = browser.new_page(viewport={'width':width, 'height':896 if width == 414 else 690}, has_touch=True)
    page.set_default_timeout(15000)
    screen = lambda frame: expect(page.get_by_test_id('frame-' + frame)).to_be_visible()
    button = lambda label: page.get_by_role('button', name=label, exact=True)
    campaign = 'Coastal cleanup pledge board'
    title = 'Volunteer shoreline survey and restored dune measurements ' + secrets.token_hex(4)
    def open_event():
        page.goto(url + '/?frame=258-426', wait_until='domcontentloaded')
        page.get_by_role('textbox', name='Search events', exact=True).fill(title)
        page.get_by_text(title, exact=True).click()
        screen('258:735')
    try:
        page.goto(url + '/?frame=258-1226', wait_until='domcontentloaded')
        page.get_by_test_id('auth-email').fill(os.environ['QA_EMAIL'])
        page.get_by_test_id('auth-password').fill(os.environ['QA_PASSWORD'])
        page.get_by_test_id('auth-submit').click()
        screen('258:1226')
        page.get_by_test_id('258:1235').fill(title)
        page.get_by_test_id('258:1245').click()
        page.get_by_label('Location', exact=True).fill('16.06, 108.24')
        day = (date.today() + timedelta(days=7)).isoformat()
        button('Choose event date').click()
        page.locator('input[type=date]').fill(day)
        button('Cancel').click()
        expect(page.get_by_role('textbox', name='Event date')).to_have_value('')
        button('Choose event date').click()
        page.locator('input[type=date]').fill(day)
        button('Use date').click()
        expect(page.get_by_role('textbox', name='Event date')).to_have_value(day)
        button('Choose start time').click()
        page.locator('input[type=time]').fill('09:00')
        button('Use time').click()
        expect(page.get_by_role('textbox', name='Start time')).to_have_value('09:00')
        button('Continue').click()
        screen('708:684')
        radio = page.get_by_role('radio', name=campaign)
        radio.click()
        expect(radio).to_be_checked()
        button('Continue').click()
        screen('700:264')
        page.get_by_test_id('700:284').click()
        screen('258:1389')
        open_event()
        expect(page.get_by_role('img', name='Coastal event illustration')).to_be_visible()
        button('View pledge campaign ' + campaign).click()
        screen('1581:1458')
        expect(button('Make a pledge')).to_be_visible()
        open_event()
        button('Manage event').click()
        page.get_by_test_id('1356:2950').click()
        screen('564:441')
        expect(radio).to_be_checked()
        page.get_by_role('radio', name='No campaign').click()
        button('Save changes').click()
        screen('258:1389')
        open_event()
        expect(button('Manage event')).to_be_visible()
        expect(button('View pledge campaign ' + campaign)).to_have_count(0)
        button('Manage event').click()
        screen('258:1389')
        page.get_by_test_id('258:1418').click()
        page.get_by_test_id('258:1418').click()
        screen('564:290')
        page.get_by_text(title, exact=True).locator('..').get_by_role('button', name='Post recap').click()
        screen('1356:310')
        page.get_by_test_id('1356:3014').fill('We surveyed the restored dunes without a scale.')
        page.get_by_test_id('recap-participants').fill('0')
        page.get_by_test_id('recap-area').fill('12,5')
        page.get_by_test_id('1356:344').click()
        screen('1356:3049')
        expect(page.get_by_text('Area restored · 12.5 m²', exact=True)).to_be_visible()
        expect(page.get_by_text('0', exact=True)).to_be_visible()
        expect(page.get_by_text('—', exact=True).first).to_be_visible()
        guest = browser.new_page(viewport={'width': width, 'height': 896 if width == 414 else 690})
        try:
            guest.goto(url + '/?frame=311-488', wait_until='domcontentloaded')
            card = guest.get_by_role('button', name='Open recap for ' + title)
            expect(card).to_be_visible()
            heading = card.get_by_text(title, exact=True).bounding_box()
            date_box = card.get_by_text(re.compile(r'\d{1,2}/\d{1,2}/\d{4}')).bounding_box()
            assert heading['y'] + heading['height'] <= date_box['y'] + 1 or heading['x'] + heading['width'] <= date_box['x'] + 1
            card.click()
            expect(guest.get_by_test_id('frame-311:1159')).to_be_visible()
            expect(guest.get_by_text('We surveyed the restored dunes without a scale.', exact=True)).to_be_visible()
            expect(guest.get_by_text('12.5 m²', exact=True)).to_be_visible()
            expect(guest.get_by_text('0', exact=True)).to_be_visible()
        finally:
            guest.close()
        print(f'{width}pt · published event, opened its campaign, removed its link and verified an unweighed field recap as a guest.', flush=True)
    finally:
        page.close()


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url')
    parser.add_argument('--chromium')
    args=parser.parse_args()
    if urlsplit(args.url).hostname not in ('localhost','127.0.0.1','::1'):
        parser.error('Use the disposable local backend for this check.')
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=args.chromium,args=['--disable-dev-shm-usage'])
        for width in (414,320):
            check(browser,args.url.rstrip('/'),width)
        browser.close()

"""Go from Profile to a real volunteer application, review and training on the isolated phone services."""

import argparse
import json
import os
import re
import secrets
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from playwright.sync_api import expect, sync_playwright


def eligible_applicant():
    api = os.environ['EXPO_PUBLIC_SUPABASE_URL'].rstrip('/')
    if urlsplit(api).hostname != '127.0.0.1':
        raise ValueError('Use the disposable Supabase phone services.')
    key = os.environ['EXPO_PUBLIC_SUPABASE_ANON_KEY']

    def post(path, credentials, body):
        request = Request(
            api + path,
            data=json.dumps(body).encode(),
            headers={
                'apikey': key,
                'Authorization': 'Bearer ' + credentials,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation',
            },
        )
        with urlopen(request, timeout=20) as response:
            raw = response.read()
            return json.loads(raw) if raw else None

    email = 'volunteer-' + secrets.token_hex(6) + '@example.com'
    password = secrets.token_urlsafe(22)
    member = post('/auth/v1/signup', key, {'email': email, 'password': password})
    reviewer = post(
        '/auth/v1/token?grant_type=password',
        key,
        {'email': os.environ['QA_EMAIL'], 'password': os.environ['QA_PASSWORD']},
    )
    for index in range(3):
        (report,) = post(
            '/rest/v1/reports',
            member['access_token'],
            {
                'owner_id': member['user']['id'],
                'category': 'pollution',
                'title': f'Volunteer practice observation {index + 1}',
                'location': '16.06, 108.24',
            },
        )
        post(
            '/rest/v1/rpc/moderate_report',
            reviewer['access_token'],
            {'target': report['id'], 'next_status': 'resolved'},
        )
    return email, password


def check(browser, url, width):
    email, password = eligible_applicant()
    name = 'Coastal observer ' + secrets.token_hex(3)
    applicant = browser.new_page(
        viewport={'width': width, 'height': 896 if width == 414 else 690}
    )
    reviewer = browser.new_page(
        viewport={'width': width, 'height': 896 if width == 414 else 690}
    )

    def button(page, name):
        return page.get_by_role('button', name=name, exact=isinstance(name, str))

    def screen(page, node):
        expect(page.get_by_test_id('frame-' + node)).to_be_visible(timeout=16000)

    def enter(page, email, password):
        page.goto(url, wait_until='domcontentloaded')
        page.get_by_role('tab', name='Profile').click()
        button(page, 'Sign in or create an account').first.click()
        page.get_by_test_id('auth-email').fill(email)
        page.get_by_test_id('auth-password').fill(password)
        page.get_by_test_id('auth-submit').click()
        screen(page, '666:3592')
        expect(button(page, 'Sign out').first).to_be_visible()

    try:
        enter(applicant, email, password)
        button(applicant, re.compile('^Volunteering')).click()
        button(applicant, re.compile('^Become a volunteer')).click()
        button(applicant, 'Apply to volunteer').click()
        screen(applicant, '1335:4347')
        applicant.get_by_role('textbox', name='Full name').fill(name)
        applicant.get_by_role('textbox', name='Date of birth').fill('2000-02-29')
        applicant.get_by_role('textbox', name='Preferred location').fill('Đà Nẵng')
        applicant.get_by_role('textbox', name='Why do you want to volunteer?').fill(
            'Help record shoreline observations.'
        )
        applicant.get_by_role('radio', name='4-8 hours', exact=True).click()
        applicant.get_by_role('checkbox').click()
        button(applicant, 'Submit Application').click()
        screen(applicant, '1335:4104')
        expect(button(applicant, 'View updates')).to_be_visible()

        enter(reviewer, os.environ['QA_EMAIL'], os.environ['QA_PASSWORD'])
        reviewer.get_by_test_id('737:908').last.click()
        screen(reviewer, '722:6967')
        for opening, dest, back in [
            ('727:416', '692:477', '737:1129'),
            ('727:420', '292:4198', '292:4202'),
            ('727:425', '292:4283', '292:4287'),
        ]:
            reviewer.get_by_test_id(opening).last.click()
            screen(reviewer, dest)
            if dest == '292:4198':
                button(reviewer, 'All time').click()
                button(reviewer, 'Last year').click()
                expect(reviewer.get_by_text('No weights recorded for this selection.')).to_be_visible()
                button(reviewer, 'All locations').click()
                button(reviewer, 'Close').click()
            reviewer.get_by_test_id(back).last.click()
        button(reviewer, 'Application history').click()
        screen(reviewer, '605:523')
        expect(reviewer.get_by_text('Application history', exact=True)).to_be_visible()
        expect(button(reviewer, re.compile('^' + re.escape(name)))).to_be_visible()
        reviewer.get_by_test_id('605:599').last.click()
        screen(reviewer, '722:6967')
        reviewer.get_by_test_id('727:455').last.click()
        screen(reviewer, '605:523')
        button(reviewer, re.compile('^' + re.escape(name))).click()
        screen(reviewer, '614:766')
        button(reviewer, 'Approve application').click()
        screen(reviewer, '605:523')

        button(applicant, 'View updates').click()
        screen(applicant, '1358:343')
        button(applicant, re.compile('^Volunteer training')).click()
        screen(applicant, '1335:4216')
        button(applicant, 'Continue training').click()
        for lesson in ['1335:4425', '1335:4572']:
            screen(applicant, lesson)
            button(applicant, 'Continue lesson').click()
        screen(applicant, '1335:4756')
        checklist = applicant.get_by_role('checkbox')
        expect(checklist).to_have_count(6)
        for item in checklist.all():
            item.click()
        button(applicant, 'Complete training').click()
        screen(applicant, '1335:4216')
        button(applicant, 'Start quiz').click()
        for answer in [
            'A clear photo with nearby landmarks',
            'Compare the coordinates and landmarks',
            'Area affected and hazardous material',
            'Tides, weather and access',
            'Check in and brief participants',
            'Attendance, recovered waste and observations',
            'A qualified rescue team',
            'Keep people away and alert the lead',
            'Stop and follow the safety plan',
            'The designated assembly point',
        ]:
            button(applicant, answer).click()
        button(applicant, 'Check answers').click()
        expect(applicant.get_by_text('10/10', exact=True)).to_be_visible()
        button(applicant, 'Explore events').click()
        screen(applicant, '258:426')
        print(
            f'{width}pt · application, separate reviewer, three lessons, checklist and saved 10/10 test result passed.',
            flush=True,
        )
    finally:
        applicant.close()
        reviewer.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url')
    parser.add_argument('--chromium')
    args = parser.parse_args()
    if urlsplit(args.url).hostname not in ('127.0.0.1', 'localhost', '::1'):
        parser.error('Use the disposable local application.')
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        for width in (414, 320):
            check(browser, args.url.rstrip('/'), width)
        browser.close()

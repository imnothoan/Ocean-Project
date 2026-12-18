"""Go from Profile to a real volunteer application, review and training on the isolated phone services."""

import argparse
import os
import re
import secrets
from urllib.parse import urlsplit
from fixtures import login, signup, resolved_report

from playwright.sync_api import expect, sync_playwright


def eligible_applicant():
    email = 'volunteer-' + secrets.token_hex(6) + '@example.invalid'
    password = secrets.token_urlsafe(22)
    member = signup({'email': email, 'password': password})
    reviewer = login()
    for index in range(3):
        resolved_report(member['access_token'], reviewer['access_token'],
                        f'Volunteer practice observation {index + 1}', '16.06, 108.24')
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
        expect(page.get_by_test_id('666:3961')).to_have_count(0)
        expect(page.get_by_test_id('759:518')).to_be_visible()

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
        expect(button(applicant, 'Back to inbox')).to_be_visible()
        expect(applicant.get_by_text('Your application is in progress', exact=True)).to_be_visible()
        # A bookmarked lesson must not bypass the application review.
        applicant.goto(url + '/?frame=1335-4425', wait_until='domcontentloaded')
        screen(applicant, '1335:4425')
        expect(button(applicant, 'View application')).to_be_visible()
        expect(button(applicant, 'Continue Lesson')).to_have_count(0)
        button(applicant, 'View application').click()
        screen(applicant, '1335:4104')
        expect(button(applicant, 'Back to inbox')).to_be_visible()

        enter(reviewer, os.environ['QA_EMAIL'], os.environ['QA_PASSWORD'])
        reviewer.get_by_test_id('737:908').last.click()
        screen(reviewer, '722:6967')
        expect(reviewer.get_by_text('Administrator', exact=True)).to_be_visible()
        for opening, dest, back in [
            ('727:416', '692:477', '737:1129'),
            ('727:425', '292:4283', '292:4287'),
        ]:
            reviewer.get_by_test_id(opening).last.click()
            screen(reviewer, dest)
            if dest == '692:477':
                # Q-36's Waste Processed card (737:970) opens Analytics & Reports.
                reviewer.get_by_test_id('737:970').last.click()
                screen(reviewer, '292:4198')
                button(reviewer, 'All time').click()
                button(reviewer, 'Last year').click()
                expect(reviewer.get_by_text('No weights recorded for this selection.')).to_be_visible()
                button(reviewer, 'All locations').click()
                button(reviewer, 'Close').click()
                reviewer.get_by_test_id('292:4202').last.click()
                screen(reviewer, '692:477')
            reviewer.get_by_test_id(back).last.click()
        # Q-37 opens the live queue. History now lives in Q-34's status tabs.
        reviewer.get_by_test_id('727:455').last.click()
        screen(reviewer, '605:523')
        row = button(reviewer, re.compile('^' + re.escape(name)))
        expect(row).to_be_visible()
        for key in ('606:638', '606:636'):
            reviewer.get_by_test_id(key).click()
            expect(row).to_have_count(0)
        reviewer.get_by_test_id('606:626').click()
        row.click()
        screen(reviewer, '614:766')
        expect(reviewer.get_by_text('Report requirement met (3+)', exact=True)).to_be_visible()
        expect(reviewer.get_by_text('3 resolved reports', exact=True)).to_be_visible()
        button(reviewer, 'Approve application').click()
        screen(reviewer, '605:523')
        expect(row).to_have_count(0)
        reviewer.get_by_test_id('606:638').click()
        row.click()
        screen(reviewer, '614:766')
        expect(button(reviewer, 'Approve application')).to_have_count(0)

        button(applicant, 'Back to inbox').click()
        screen(applicant, '230:2075')
        writes = []
        applicant.on('request', lambda r: writes.append(urlsplit(r.url).path)
                     if r.method == 'POST' and '/api/notifications' in r.url else None)
        mark = button(applicant, 'Mark all as read')
        expect(mark).to_be_enabled()
        mark.click()
        expect(mark).to_be_disabled(timeout=12000)
        expect(applicant.get_by_text('Unread', exact=True)).to_have_count(1)
        assert writes == ['/api/notifications/read-all'], writes
        button(applicant, 'Important').click()
        button(applicant, re.compile('^Volunteer application, Application approved')).click()
        screen(applicant, '1335:4216')
        expect(button(applicant, 'Start quiz')).to_have_count(0)
        button(applicant, 'Continue training').click()
        for lesson in ['1335:4425', '1335:4572']:
            screen(applicant, lesson)
            button(applicant, 'Continue Lesson').click()
        screen(applicant, '1335:4756')
        checklist = applicant.get_by_role('checkbox')
        expect(checklist).to_have_count(6)
        for item in checklist.all():
            item.click()
        button(applicant, 'Complete Training').click()
        screen(applicant, '1335:4216')
        button(applicant, 'Start quiz').click()
        expect(button(applicant, 'Next')).to_be_disabled()
        # A background data refresh can also have a progressbar outside the quiz.
        progress = applicant.get_by_test_id('frame-1335:4216').get_by_role('progressbar')
        expect(progress).to_contain_text('0/10')
        for number, answer in enumerate([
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
        ]):
            expect(applicant.get_by_text(f'Question {number + 1}/10', exact=True)).to_be_visible()
            applicant.get_by_role('radio', name=answer, exact=True).click()
            expect(progress).to_contain_text(f'{number + 1}/10')
            button(applicant, 'Submit' if number == 9 else 'Next').click()
        expect(applicant.get_by_text('10/10', exact=True)).to_be_visible()
        expect(applicant.get_by_text('Passed', exact=True)).to_be_visible()
        button(applicant, 'Back to journey').click()
        screen(applicant, '1335:4216')
        applicant.goto(url + '/?frame=1335-4216', wait_until='domcontentloaded')
        expect(applicant.get_by_text('Your score: 10/10', exact=True)).to_be_visible(timeout=12000)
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

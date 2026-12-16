"""Exercise a real team directory, conversation, and message history with two isolated accounts."""
import argparse
import os
from datetime import datetime, timedelta, timezone
import secrets
from urllib.parse import urlsplit
from fixtures import call, login as login_account, signup

from playwright.sync_api import expect, sync_playwright


def check(browser, url, width):
    tag = secrets.token_hex(4)
    host_credentials = {'email': os.environ['QA_ORGANIZER_EMAIL'], 'password': os.environ['QA_PASSWORD']}
    member_credentials = {'email':'observer-' + tag + '@example.com','password':secrets.token_urlsafe(24)}
    host = login_account(host_credentials['email'])
    member = signup(member_credentials)
    host_token, member_token = host['access_token'], member['access_token']
    original = call('GET', '/api/profiles/me', host_token)['display_name']
    host_name, member_name = 'Nhóm bảo tồn biển miền Trung', 'Coastal observer'
    for account, name in [(host, host_name), (member, member_name)]:
        call('PUT', '/api/profiles/me', account['access_token'], {'display_name': name})
    title = 'Shoreline observation and coastal cleanup team – ' + tag
    now = datetime.now(timezone.utc)
    event = call('POST', '/api/events', host_token, {
        'title': title, 'location': 'Mỹ Khê', 'event_date': (now + timedelta(days=2)).isoformat(), 'capacity': 7})
    path = '/api/events/' + event['id']
    registration = call('POST', path + '/registrations', member_token, {
        'participant_name': 'Private registration name', 'participant_email': member_credentials['email']})
    call('PATCH', '/api/events/registrations/' + registration['id'], host_token, {'status': 'approved'})
    messages = ['Earlier shore access briefing'] + ['Sampling record ' + str(i) for i in range(40)] + ['Latest safety briefing']
    for message in messages:
        call('POST', path + '/messages', host_token, {'body': message})
    height = 896 if width == 414 else 690
    reader = browser.new_page(viewport={'width':width,'height':height},has_touch=True)
    writer = browser.new_page(viewport={'width':width,'height':height},has_touch=True)
    def button(page, label): return page.get_by_role('button',name=label,exact=True)
    def screen(page, frame): expect(page.get_by_test_id('frame-'+frame)).to_be_visible(timeout=18000)
    def login(page, route, credentials):
        page.goto(url+'/?frame='+route.replace(':','-'),wait_until='domcontentloaded')
        page.get_by_test_id('auth-email').fill(credentials['email'])
        page.get_by_test_id('auth-password').fill(credentials['password'])
        page.get_by_test_id('auth-submit').click()
        screen(page, route)
    try:
        login(reader, '258:906', member_credentials)
        # Keep animation clocks running. Only the calendar date changes when testing the day separator.
        reader.evaluate("offset => { const NativeDate = Date; window.Date = class extends NativeDate { constructor(...args) { if (args.length) super(...args); else super(NativeDate.now() + offset); } }; }", 86400000)
        reader.get_by_text(title, exact=True).first.click()
        button(reader, 'Save and return').click()
        button(reader, 'View participants').click()
        button(reader, 'Open group chat').click()
        screen(reader,'258:1078')
        expect(reader.get_by_text('Latest safety briefing',exact=True)).to_be_in_viewport()
        recipient = reader.get_by_label('Message',exact=True)
        expect(recipient).to_be_in_viewport()
        before = recipient.bounding_box()['y']
        timeline = reader.get_by_test_id('event-chat-timeline')
        timeline.evaluate('el => el.scrollTop = el.scrollHeight')
        # Wait for the new batch before scrolling the inverted, virtualized list.
        with reader.expect_response(lambda res: '/messages?direction=earlier' in res.url) as earlier:
            button(reader,'Earlier messages').click()
        assert earlier.value.ok and any(row['body'] == messages[0] for row in earlier.value.json())
        expect(button(reader, 'Earlier messages')).to_have_count(0)
        timeline.evaluate('el => el.scrollTop = el.scrollHeight')
        expect(reader.get_by_text('Earlier shore access briefing',exact=True)).to_be_visible()
        expect(reader.get_by_text('Yesterday',exact=True)).to_be_visible()
        assert abs(before - recipient.bounding_box()['y']) < 2
        expect(recipient).to_be_in_viewport()
        recipient.press_sequentially('bring gloves', delay=18)
        button(reader,'Conversation options').click()
        button(reader,'Participants').click()
        screen(reader,'258:978')
        expect(reader.get_by_text('1 approved · 6 spots available',exact=True)).to_be_visible()
        reader.get_by_label('Search participants').fill('bao ton')
        expect(reader.get_by_text(host_name, exact=True)).to_be_visible()
        expect(reader.get_by_text(member_name,exact=True)).to_have_count(0)
        expect(reader.get_by_text('Private registration name',exact=True)).to_have_count(0)
        button(reader,'Mention '+host_name+' in group chat').click()
        screen(reader,'258:1078')
        draft = '@' + host_name + ' bring gloves'
        expect(recipient).to_have_value(draft)
        login(writer, '258:1226', host_credentials)
        writer.goto(url + '/?frame=258-426', wait_until='domcontentloaded')
        writer.get_by_role('textbox', name='Search events', exact=True).fill(title)
        writer.get_by_text(title, exact=True).last.click()
        button(writer, 'Manage event').click()
        writer.get_by_test_id('258:1424').click()
        screen(writer,'258:1078')
        # An acknowledged send must be visible before the next poll can finish.
        pending = []
        polling = '**' + path + '/messages?*'
        reader.route(polling, lambda route: pending.append(route))
        button(reader,'Send').click()
        expect(recipient).to_have_value('')
        expect(reader.get_by_text(draft, exact=True)).to_have_count(1)
        for route in pending:
            route.continue_()
        reader.unroute(polling)
        expect(writer.get_by_text(draft,exact=True)).to_be_visible(timeout=14000)
        response = 'Meet at the east access path '+tag
        writer.get_by_label('Message',exact=True).fill(response)
        button(writer,'Send').click()
        expect(reader.get_by_text(response,exact=True)).to_be_visible(timeout=14000)
        expect(reader.get_by_text(draft, exact=True)).to_have_count(1)
        button(reader,'Conversation options').click()
        button(reader,'Event details').click()
        screen(reader,'258:735')
        expect(reader.get_by_text(title,exact=True)).to_be_visible()
        print(f'{width}pt · two members exchanged messages, browsed older days, searched the team and mentioned its organizer.',flush=True)
    finally:
        reader.close()
        writer.close()
        call('PUT', '/api/profiles/me', host_token, {'display_name': original})


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url',type=lambda value:value.rstrip('/'))
    parser.add_argument('--chromium')
    args = parser.parse_args()
    if urlsplit(args.url).hostname not in ('localhost','127.0.0.1','::1'):
        parser.error('Use the isolated app and its local test database.')
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium,args=['--disable-dev-shm-usage'])
        for width in (414,320):
            check(browser,args.url,width)
        browser.close()

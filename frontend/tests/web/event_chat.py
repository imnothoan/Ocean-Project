"""Exercise a real team directory, conversation, and message history with two isolated accounts."""
import argparse
from datetime import datetime, timedelta, timezone
import json
import os
import secrets
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from playwright.sync_api import expect, sync_playwright


def check(browser, url, width):
    gateway = 'http://127.0.0.1:55321'
    key = os.environ['EXPO_PUBLIC_SUPABASE_ANON_KEY']
    def api(path, token, data, method='POST'):
        request = Request(gateway + path, method=method, data=json.dumps(data).encode(), headers={
            'apikey':key, 'Authorization':'Bearer ' + token, 'Content-Type':'application/json',
            'Prefer':'return=representation,resolution=merge-duplicates' if path.endswith('ocean_profiles') else 'return=representation'})
        with urlopen(request, timeout=15) as reply:
            return json.load(reply)

    tag = secrets.token_hex(4)
    host_credentials = {'email':'host-' + tag + '@example.com','password':secrets.token_urlsafe(24)}
    member_credentials = {'email':'observer-' + tag + '@example.com','password':secrets.token_urlsafe(24)}
    host = api('/auth/v1/signup', key, host_credentials)
    member = api('/auth/v1/signup', key, member_credentials)
    host_token, member_token = host['access_token'], member['access_token']
    host_name, member_name = 'Nhóm bảo tồn biển miền Trung', 'Coastal observer'
    for account, name in [(host, host_name), (member, member_name)]:
        api('/rest/v1/ocean_profiles', account['access_token'], {'id':account['user']['id'], 'display_name':name})
    title = 'Shoreline observation and coastal cleanup team – ' + tag
    now = datetime.now(timezone.utc)
    event, = api('/rest/v1/events', host_token, dict(owner_id=host['user']['id'], title=title,
        location='Mỹ Khê', event_date=(now+timedelta(days=1)).isoformat(), capacity=7))
    registration, = api('/rest/v1/event_registrations', member_token, dict(owner_id=member['user']['id'],
        event_id=event['id'], participant_name='Private registration name', participant_email=member_credentials['email']))
    api('/rest/v1/event_registrations?id=eq.'+registration['id'], host_token, {'status':'approved'}, 'PATCH')
    def history(body, days):
        return dict(event_id=event['id'], user_id=host['user']['id'], body=body, created_at=(now-timedelta(days=days)).isoformat())
    api('/rest/v1/event_messages', host_token, [history('Earlier shore access briefing', 2)] +
        [history('Sampling record '+str(i), 1) for i in range(40)] + [history('Latest safety briefing', 0)])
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
        reader.get_by_text(title,exact=True).locator('..').get_by_role('button',name='Group chat',exact=True).click()
        screen(reader,'258:1078')
        expect(reader.get_by_text('Latest safety briefing',exact=True)).to_be_in_viewport()
        recipient = reader.get_by_label('Message',exact=True)
        expect(recipient).to_be_in_viewport()
        before = recipient.bounding_box()['y']
        timeline = reader.get_by_test_id('event-chat-timeline')
        timeline.evaluate('el => el.scrollTop = el.scrollHeight')
        button(reader,'Earlier messages').click()
        timeline.evaluate('el => el.scrollTop = el.scrollHeight')
        expect(reader.get_by_text('Earlier shore access briefing',exact=True)).to_be_visible()
        expect(reader.get_by_text('Yesterday',exact=True)).to_be_visible()
        assert abs(before - recipient.bounding_box()['y']) < 2
        expect(recipient).to_be_in_viewport()
        recipient.fill('bring gloves')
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
        login(writer,'564:290',host_credentials)
        writer.get_by_text(title,exact=True).locator('..').get_by_role('button',name='Manage event').click()
        writer.get_by_test_id('258:1424').click()
        screen(writer,'258:1078')
        button(reader,'Send').click()
        expect(recipient).to_have_value('')
        expect(writer.get_by_text(draft,exact=True)).to_be_visible(timeout=14000)
        response = 'Meet at the east access path '+tag
        writer.get_by_label('Message',exact=True).fill(response)
        button(writer,'Send').click()
        expect(reader.get_by_text(response,exact=True)).to_be_visible(timeout=14000)
        button(reader,'Conversation options').click()
        button(reader,'Event details').click()
        screen(reader,'258:735')
        expect(reader.get_by_text(title,exact=True)).to_be_visible()
        print(f'{width}pt · two members exchanged messages, browsed older days, searched the team and mentioned its organizer.',flush=True)
    finally:
        reader.close()
        writer.close()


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

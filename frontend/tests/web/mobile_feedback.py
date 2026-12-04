"""Exercise the phone feedback against the disposable PostgREST and Auth services."""
import argparse
import os
import re
import secrets
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


def verify(browser, url, capture):
    ctx = browser.new_context(viewport={'width': 414, 'height': 896}, has_touch=True, reduced_motion='reduce')
    page = ctx.new_page()
    page.set_default_timeout(20000)
    api = os.environ['EXPO_PUBLIC_SUPABASE_URL']
    assert urlsplit(api).hostname in ('127.0.0.1', 'localhost')
    key = os.environ['EXPO_PUBLIC_SUPABASE_ANON_KEY']

    def call(method, path, token=key, body=None):
        response = ctx.request.fetch(api + path, method=method, data=body, headers={
            'apikey': key, 'Authorization': 'Bearer ' + token, 'Prefer': 'return=representation',
        })
        assert response.ok, (path.split('?')[0], response.status)
        return response.json() if response.body() else None

    def goto(frame):
        page.goto(url + '/?frame=' + frame.replace(':', '-'), wait_until='domcontentloaded')
        expect(page.get_by_test_id('frame-' + frame)).to_be_visible()

    def snap(name):
        if capture:
            page.screenshot(path=capture / (name + '.png'))

    email = 'mobile-' + secrets.token_hex(6) + '@example.com'
    password = secrets.token_urlsafe(20)
    member = call('POST', '/auth/v1/signup', body={'email': email, 'password': password})
    token = member['access_token']
    reviewer = call('POST', '/auth/v1/token?grant_type=password', body={
        'email': os.environ['QA_EMAIL'], 'password': os.environ['QA_PASSWORD'],
    })['access_token']
    # Prepare the 90-XP boundary with three real reviewed reports in this test database.
    for i in range(3):
        row, = call('POST', '/rest/v1/reports', token, {
            'owner_id': member['user']['id'], 'category': 'pollution', 'status': 'submitted',
            'title': 'Phone review ' + str(i + 1), 'location': 'Class field station',
        })
        call('POST', '/rest/v1/rpc/moderate_report', reviewer, {'target': row['id'], 'next_status': 'resolved'})

    page.goto(url + '/?frame=666-4366', wait_until='domcontentloaded')
    page.get_by_test_id('auth-email').fill(email)
    page.get_by_test_id('auth-password').fill(password)
    page.get_by_test_id('auth-submit').click()
    expect(page.get_by_test_id('frame-666:4366')).to_be_visible()
    goto('670:5000')
    expect(page.get_by_test_id('mission-level')).to_contain_text('90 XP')
    page.get_by_test_id('670:5058').click()
    page.get_by_text('Recycling bin', exact=True).click()
    page.get_by_text('Finish quiz', exact=True).click()
    expect(page.get_by_test_id('mission-level')).to_contain_text('Level 2 unlocked · 100 XP')
    page.get_by_test_id('mission-level').click()
    expect(page.get_by_test_id('current-level')).to_have_text('Level 2')
    expect(page.get_by_text('100 XP earned')).to_be_visible()
    snap('level-100')
    goto('670:5000')
    page.get_by_test_id('670:5058').click()
    page.get_by_text('Recycling bin', exact=True).click()
    page.get_by_text('Finish quiz', exact=True).click()
    expect(page.get_by_test_id('mission-level')).to_contain_text('100 XP')
    goto('240:442')
    expect(page.get_by_text('0 / 400 XP this level', exact=True)).to_be_visible()
    expect(page.get_by_role('progressbar').first).to_have_attribute('aria-valuenow', '0')
    page.get_by_test_id('levels-ranking-link').click()
    expect(page.get_by_test_id('frame-238:299')).to_be_visible()
    page.get_by_label('Public display name').fill('Coast observer')
    btn = lambda name: page.get_by_role('button', name=name, exact=True)
    btn('Join public rankings').click()
    expect(btn('Leave public rankings')).to_be_visible()
    expect(page.get_by_test_id('personal-standing')).to_contain_text('100 XP')
    for name in ['This month', 'All time', 'This week']:
        radio = page.get_by_role('radio', name=name, exact=True)
        radio.click()
        expect(radio).to_be_checked()
        expect(page.get_by_test_id('personal-standing')).to_contain_text(re.compile(r'Rank \d+ · 100 XP'))
    snap('ranking')
    btn('Leave public rankings').click()
    expect(btn('Join public rankings')).to_be_visible()

    notes = call('GET', '/rest/v1/community_field_notes?select=id,title&order=id&limit=3')
    assert len(notes) == 3
    for i, note in enumerate(notes):
        goto('101:2769')
        page.get_by_text(note['title'], exact=True).first.click()
        like = page.get_by_test_id('like-post')
        expect(like).to_be_visible()
        if i == 0:
            # Acknowledged writes must update the heart before the feed's next GET finishes.
            count = int(like.inner_text().split()[0])
            held = []
            reads = '**/rest/v1/community_field_notes?*'
            def hold_read(route):
                held.append(route)
            page.route(reads, hold_read)
            try:
                with page.expect_response(lambda r: '/rest/v1/field_note_likes' in r.url and r.request.method == 'POST') as added:
                    like.click()
                assert added.value.ok and added.value.request.post_data_json == {'post_id': note['id']}
                undo = page.get_by_test_id('unlike-post')
                expect(undo).to_have_text('1 like' if count == 0 else f'{count + 1} likes')
                with page.expect_response(lambda r: '/rest/v1/field_note_likes' in r.url and r.request.method == 'DELETE') as removed:
                    undo.click()
                assert removed.value.ok
                expect(like).to_have_text('1 like' if count == 1 else f'{count} likes')
                assert held
            finally:
                for request in held:
                    request.continue_()
                page.unroute(reads, hold_read)
        like.click()
        expect(page.get_by_test_id('unlike-post')).to_be_visible()
        if i == 0:
            goto('101:2769')
            page.get_by_text(note['title'], exact=True).first.click()
            expect(page.get_by_test_id('unlike-post')).to_be_visible()
            page.get_by_test_id('unlike-post').click()
            expect(page.get_by_test_id('like-post')).to_be_visible()
            page.get_by_test_id('like-post').click()
            expect(page.get_by_test_id('unlike-post')).to_be_visible()
            snap('field-note-liked')
        assert call('GET', '/rest/v1/field_note_likes?select=post_id&post_id=eq.' + note['id'] +
                    '&user_id=eq.' + member['user']['id'], reviewer) == [{'post_id': note['id']}]
    goto('670:5000')
    expect(page.get_by_test_id('mission-level')).to_contain_text('110 XP')
    expect(page.get_by_test_id('670:5072')).to_contain_text('Earned · 10 XP')
    goto('240:442')
    expect(page.get_by_text('10 / 400 XP this level', exact=True)).to_be_visible()
    expect(page.get_by_text('390 XP to Green Friend', exact=True)).to_be_visible()

    for width in [320, 375, 414]:
        page.set_viewport_size({'width': width, 'height': 896 if width == 414 else 690})
        goto('258:426')
        for route in ['258:614', '258:906', '564:290']:
            shortcut = page.get_by_test_id('event-shortcut-' + route)
            expect(shortcut).to_be_visible()
            box = shortcut.bounding_box()
            assert box['height'] >= 44 and box['x'] >= 0 and box['x'] + box['width'] <= width
            assert shortcut.evaluate("el => parseFloat(getComputedStyle(el).borderRadius) >= 12")
            shortcut.click()
            expect(page.get_by_test_id('frame-' + route)).to_be_visible()
            goto('258:426')
        expect(page.get_by_text('Loading events…', exact=True)).to_have_count(0)
        expect(page.get_by_text('Loading campaigns…', exact=True)).to_have_count(0)
        snap('events-' + str(width))
        goto('666:3592')
        metric = page.get_by_test_id('impact-Wildlife reports')
        expect(metric).to_be_visible()
        assert metric.evaluate("el => getComputedStyle(el).backgroundColor !== getComputedStyle(el.parentElement).backgroundColor")
        snap('profile-' + str(width))
        under = page.get_by_test_id('721:342').evaluate("""target => {
          const dock = document.querySelector('[data-testid="ocean-tab-bar"]').getBoundingClientRect();
          let scroll = target.parentElement;
          while (scroll && !['scroll','auto'].includes(getComputedStyle(scroll).overflowY)) scroll = scroll.parentElement;
          if (!scroll || scroll.getBoundingClientRect().bottom < innerHeight - 2) return false;
          const y = dock.top + 5;
          scroll.scrollTop += target.getBoundingClientRect().y + target.offsetHeight / 2 - y;
          return target.contains(document.elementFromPoint(innerWidth * 0.28, y));
        }""")
        assert under, 'The full-width navigation shelf still intercepts scrolling content'
        snap('floating-' + str(width))
        page.get_by_test_id('profile-volunteer').evaluate("""target => {
          let el=target.parentElement; while(!['auto','scroll'].includes(getComputedStyle(el).overflowY)) el=el.parentElement;
          el.scrollTop = el.scrollHeight;
        }""")
        last = page.get_by_test_id('profile-volunteer').bounding_box()
        bar = page.get_by_test_id('ocean-tab-bar').bounding_box()
        assert last['y'] + last['height'] <= bar['y'] + 1, (width, last, bar)
        page.get_by_test_id('profile-volunteer').click()
        expect(page.get_by_test_id('frame-1358:343')).to_be_visible()
    ctx.close()
    print('90 → 100 → 110 XP, ranking filters, opt-in/out, persistent reactions, three event routes and floating navigation at 320/375/414 pt passed.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url')
    parser.add_argument('--chromium')
    parser.add_argument('--capture', type=Path)
    args = parser.parse_args()
    if urlsplit(args.url).hostname not in ('127.0.0.1', 'localhost'):
        parser.error('Use the app connected to the disposable local database.')
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium, args=['--disable-dev-shm-usage'])
        verify(browser, args.url.rstrip('/'), args.capture)
        browser.close()

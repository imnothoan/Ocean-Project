"""Exercise the phone feedback against the disposable Express and PostgreSQL services."""
import argparse
import os
from contextlib import ExitStack
from datetime import datetime, timedelta, timezone
import re
import secrets
from pathlib import Path
from urllib.parse import urlsplit

from fixtures import call, login, resolved_report, signup
from playwright.sync_api import expect, sync_playwright


def verify(browser, url, capture, cleanup):
    ctx = browser.new_context(viewport={'width': 414, 'height': 896}, has_touch=True, reduced_motion='reduce')
    page = ctx.new_page()
    page.set_default_timeout(20000)
    badge_responses = []
    page.on('response', lambda response: badge_responses.append(response.status)
            if '/api/gamification/badges?' in response.url else None)
    expect.set_options(timeout=20000)
    def goto(frame):
        page.goto(url + '/?frame=' + frame.replace(':', '-'), wait_until='domcontentloaded')
        expect(page.get_by_test_id('frame-' + frame)).to_be_visible()

    def snap(name):
        if capture:
            page.screenshot(path=capture / (name + '.png'))

    email = 'mobile-' + secrets.token_hex(6) + '@example.com'
    password = secrets.token_urlsafe(20)
    member = signup({'email': email, 'password': password})
    token = member['access_token']
    cleanup.callback(call, 'PUT', '/api/profiles/me/ranking', token, {'public_ranking': False})
    reviewer = login()['access_token']
    for i in range(3):
        resolved_report(token, reviewer, 'Phone review ' + str(i + 1), 'Class field station')

    # The podium must accommodate three actual contributors, tied scores and a long display name.
    peers = []
    member_name = 'Nhóm bảo tồn biển miền Trung ' + secrets.token_hex(2)
    for display in (member_name, 'Beach volunteers'):
        peer = signup({'email': 'rank-' + secrets.token_hex(8) + '@example.invalid', 'password': password})['access_token']
        resolved_report(peer, reviewer, 'Verified peer observation', 'Class field station')
        call('PUT', '/api/profiles/me/ranking', peer, {'display_name': display, 'public_ranking': True})
        cleanup.callback(call, 'PUT', '/api/profiles/me/ranking', peer, {'public_ranking': False})
        peers.append(peer)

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
    for width in (320, 375, 414):
        page.set_viewport_size({'width': width, 'height': 896 if width == 414 else 690})
        podium = page.get_by_test_id('rank-podium')
        cards = podium.get_by_role('button')
        expect(cards).to_have_count(3)
        # Capture the three rectangles in the same rendered frame. Reading
        # each separately could compare a 414pt card with a 320pt neighbour.
        page.evaluate('new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))')
        boxes = cards.evaluate_all('nodes => nodes.map(node => node.getBoundingClientRect().toJSON())')
        assert len(boxes) == 3
        assert all(box and box['width'] >= 44 and box['y'] >= 0 for box in boxes)
        assert boxes[0]['x'] + boxes[0]['width'] <= boxes[1]['x'] + 1
        assert boxes[1]['x'] + boxes[1]['width'] <= boxes[2]['x'] + 1
        # Both 30 XP members share second place even when only one name wraps.
        left, winner, right = boxes
        assert winner['y'] + 12 <= min(left['y'], right['y']), boxes
        assert abs(left['y'] - right['y']) <= 1, boxes
        bases = [b['y'] + b['height'] for b in boxes]
        assert max(bases) - min(bases) <= 1, boxes
        long_name = podium.get_by_text(member_name, exact=True)
        expect(long_name).to_be_visible()
        assert long_name.evaluate('el => el.scrollHeight <= el.clientHeight + 1')
        snap('ranking-' + str(width))
    snap('ranking')
    note = 'The survey team recorded living coral along the coast.'
    call('PUT', '/api/profiles/me', peers[0], {'display_name': member_name, 'interests': ['Zero waste']})
    call('PUT', '/api/community/groups/ocean-guardians/membership', peers[0])
    earlier = 'Seagrass survey from the first visit'
    call('POST', '/api/community/posts', peers[0], {'body': earlier})
    for day in range(12):
        call('POST', '/api/community/posts', peers[0], {'body': f'Shoreline survey visit {day + 2}'})
    call('POST', '/api/community/posts', peers[0], {'body': note})
    page.get_by_test_id('rank-podium').get_by_role('button', name=re.compile(member_name)).click()
    expect(page.get_by_test_id('public-member-name')).to_have_text(member_name)
    expect(page.get_by_test_id('public-interests')).to_contain_text('Zero waste')
    highlights = page.get_by_test_id('public-badges')
    for title in ('First Voice', 'Community Builder', 'Community Reporter', 'First Step'):
        expect(highlights).to_contain_text(title)
    expect(highlights).not_to_contain_text('Report Guardian')
    snap('public-badges')
    expect(page.get_by_label('Eco points, 30', exact=True)).to_be_visible()
    expect(page.get_by_label('Posts, 14', exact=True)).to_be_visible()
    expect(page.get_by_text(earlier, exact=True)).to_have_count(0)
    btn('Show earlier posts').click()
    older_row = page.get_by_text(earlier, exact=True)
    older_row.scroll_into_view_if_needed()
    expect(page.get_by_test_id('666:4128')).to_be_in_viewport()
    older_row.click()
    expect(page.get_by_test_id('frame-105:2895')).to_be_visible()
    page.get_by_test_id('105:2898').click()
    expect(older_row).to_be_in_viewport()
    expect(page.get_by_test_id('666:4128')).to_be_in_viewport()
    page.get_by_role('button', name=re.compile('Ocean Guardians')).click()
    expect(page.get_by_test_id('frame-119:3037')).to_be_visible()
    page.get_by_test_id('119:3040').click()
    expect(page.get_by_test_id('public-member-name')).to_have_text(member_name)
    btn('Follow').click()
    expect(btn('Unfollow')).to_be_visible()
    btn('Unfollow').click()
    expect(btn('Follow')).to_be_visible()
    page.get_by_text(note, exact=True).click()
    expect(page.get_by_test_id('frame-105:2895')).to_be_visible()
    expect(page.get_by_test_id('post-detail-body')).to_have_text(note)
    page.get_by_test_id('105:2898').click()
    expect(page.get_by_test_id('public-member-name')).to_have_text(member_name)
    expect(page.get_by_text(note, exact=True)).to_be_visible()
    page.get_by_test_id('public-member-name').scroll_into_view_if_needed()
    snap('public-member')
    page.get_by_test_id('public-member-ranking').click()
    expect(page.get_by_role('radio', name='All time', exact=True)).to_be_checked()
    expect(page.get_by_test_id('rank-podium')).to_be_visible()
    for peer in peers:
        call('PUT', '/api/profiles/me/ranking', peer, {'public_ranking': False})
    btn('Leave public rankings').click()
    expect(btn('Join public rankings')).to_be_visible()

    notes = [item for item in call('GET', '/api/community/feed') if item.get('article')][:3]
    assert len(notes) == 3
    def open_note(post):
        # Older notes are mounted only once the list scrolls near them.
        stream = page.get_by_test_id('community-stream')
        expect(page.locator('[data-testid^="post-"]').first).to_be_visible()
        entry = page.get_by_test_id('open-post-' + post['id'])
        for _ in range(55):
            # Off-screen cells can unmount while a driver tries to click them.
            ready = stream.evaluate("""(view, id) => {
                const cell = view.querySelector('[data-testid="open-post-' + id + '"]');
                const top = view.getBoundingClientRect().top;
                const h = view.clientHeight;
                const y = cell ? cell.getBoundingClientRect().top - top : null;
                const dock = document.querySelector('[data-testid="ocean-tab-bar"]');
                const bottom = dock ? dock.getBoundingClientRect().top - top : h;
                if (cell && y >= 0 && y + cell.clientHeight / 2 < bottom) return true;
                view.scrollBy(0, y === null ? h * .55 : y - h * .25);
                return false;
            }""", post['id'])
            if ready:
                entry.first.click()
                return
            page.wait_for_timeout(180)
        raise AssertionError('Missing field note ' + post['id'])

    for i, note in enumerate(notes):
        post = note['post']
        like_path = '/api/community/notes/' + post['id'] + '/like'
        goto('101:2769')
        open_note(post)
        like = page.get_by_test_id('like-post')
        expect(like).to_be_visible()
        if i == 0:
            # The heart updates before the write resolves and rolls back on failure.
            # Acknowledging either operation must not fetch the whole project.
            count = int(like.inner_text().split()[0])
            held = []
            def hold_write(route):
                held.append(route)
            page.route('**' + like_path, hold_write)
            like.click()
            undo = page.get_by_test_id('unlike-post')
            expect(undo).to_be_disabled()
            expect(undo).to_have_text('1 like' if count == 0 else f'{count + 1} likes')
            assert held
            held[0].abort()
            page.unroute('**' + like_path, hold_write)
            expect(like).to_be_enabled()
            expect(page.get_by_text('Could not update your like. Tap the heart to retry.')).to_be_visible()
            reads = []
            def record_read(request):
                if request.method == 'GET' and '/api/' in request.url:
                    reads.append(urlsplit(request.url).path)
            page.on('request', record_read)
            try:
                with page.expect_response(lambda r: urlsplit(r.url).path == like_path and r.request.method == 'PUT') as added:
                    like.click()
                assert added.value.ok
                undo = page.get_by_test_id('unlike-post')
                expect(undo).to_have_text('1 like' if count == 0 else f'{count + 1} likes')
                with page.expect_response(lambda r: urlsplit(r.url).path == like_path and r.request.method == 'DELETE') as removed:
                    undo.click()
                assert removed.value.ok
                expect(like).to_have_text('1 like' if count == 1 else f'{count} likes')
                expect(like).to_be_enabled()
                assert not reads, reads
            finally:
                page.remove_listener('request', record_read)
        like.click()
        expect(page.get_by_test_id('unlike-post')).to_be_enabled()
        if i == 0:
            goto('101:2769')
            open_note(post)
            expect(page.get_by_test_id('unlike-post')).to_be_visible()
            page.get_by_test_id('unlike-post').click()
            expect(page.get_by_test_id('like-post')).to_be_visible()
            page.get_by_test_id('like-post').click()
            expect(page.get_by_test_id('unlike-post')).to_be_enabled()
            snap('field-note-liked')
        saved = next(item for item in call('GET', '/api/community/feed', token) if item['post']['id'] == post['id'])
        public = next(item for item in call('GET', '/api/community/feed', reviewer) if item['post']['id'] == post['id'])
        assert saved['liked'] and public['likes'] == note['likes'] + 1
    goto('670:5000')
    expect(page.get_by_test_id('mission-level')).to_contain_text('110 XP')
    expect(page.get_by_test_id('670:5072')).to_contain_text('Earned · 10 XP')
    goto('240:442')
    expect(page.get_by_text('10 / 400 XP this level', exact=True)).to_be_visible()
    expect(page.get_by_text('390 XP to Green Friend', exact=True)).to_have_count(0)
    expect(page.get_by_role('progressbar').first).to_have_attribute('aria-valuenow', '3')

    for width in [320, 375, 414]:
        page.set_viewport_size({'width': width, 'height': 896 if width == 414 else 690})
        goto('258:426')
        expect(page.get_by_test_id('event-shortcut-564:290')).to_have_count(0)
        for route in ['258:614', '258:906']:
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
        expect(page.get_by_role('button', name='View levels and rewards')).to_contain_text('10 / 400 XP this level')
        assert metric.evaluate("el => getComputedStyle(el).backgroundColor !== getComputedStyle(el.parentElement).backgroundColor")
        snap('profile-' + str(width))
        # The first shortcut is already above the floating bar on tall phones.
        # Scroll a lower row up into the transparent part of the bar instead.
        under = page.get_by_test_id('721:360').evaluate("""target => {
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
    # Check the chart against actual attendance and the organizer's latest measured recap.
    now = datetime.now(timezone.utc)
    event = call('POST', '/api/events', reviewer, {
        'title': 'Weigh-in at the field station', 'location': 'Class field station',
        # Attendance for the impact chart must be within the one-hour check-in window.
        'event_date': (now + timedelta(minutes=30)).isoformat(), 'capacity': 5})
    path = '/api/events/' + event['id']
    reg = call('POST', path + '/registrations', token, {'participant_name': 'Field observer', 'participant_email': email})
    call('PATCH', '/api/events/registrations/' + reg['id'], reviewer, {'status': 'approved'})
    code = call('GET', path + '/checkin-code', reviewer)['code']
    call('POST', path + '/checkin', token, {'code': code})
    call('PATCH', path, reviewer, {'event_date': now.isoformat(), 'ended_at': now.isoformat()})
    call('POST', path + '/recaps', reviewer, {'body': 'Initial scale reading', 'total_kg': 0})
    goto('666:3592')
    chart = page.get_by_test_id('profile-monthly-impact')
    expect(chart.get_by_text('0 kg', exact=True)).to_be_visible()
    call('POST', path + '/recaps', reviewer, {'body': 'Organizer corrected the weight', 'total_kg': 12.5})
    goto('666:3592')
    for width in (320, 375, 414):
        page.set_viewport_size({'width': width, 'height': 896 if width == 414 else 690})
        expect(chart.get_by_text('12.5 kg', exact=True)).to_be_visible()
        chart.get_by_role('button', name='View values by period').click()
        expect(chart.get_by_text('12.5 kg', exact=True)).to_have_count(2)
        chart.scroll_into_view_if_needed()
        snap('cleanup-chart-' + str(width))
        chart.get_by_role('button', name='Hide values').click()
    chart.get_by_role('radio', name='XP', exact=True).click()
    expect(chart.get_by_text('160 XP', exact=True)).to_be_visible()
    chart.get_by_test_id('721:275').click()
    expect(page.get_by_test_id('frame-263:2756')).to_be_visible()
    # A fresh profile link opens the people directory when a member hasn't been selected.
    goto('666:4125')
    btn('Find people').click()
    directory = page.get_by_test_id('frame-666:2965')
    expect(directory).to_be_visible()
    query = directory.get_by_test_id('666:2990')
    directory.get_by_role('button', name='All', exact=True).click()
    query.fill('Shoreline survey visit')
    surveys = directory.get_by_text(re.compile(r'^Shoreline survey visit'))
    expect(surveys).to_have_count(3)
    directory.get_by_test_id('all-results-Posts').click()
    expect(surveys.nth(4)).to_be_visible()
    expect(query).to_have_value('Shoreline survey visit')
    directory.get_by_role('button', name='Clear search', exact=True).click()
    expect(query).to_have_value('')
    directory.get_by_role('button', name='People', exact=True).click()
    query.fill(member_name)
    page.get_by_role('button', name=re.compile(member_name)).click()
    expect(page.get_by_test_id('public-member-name')).to_have_text(member_name)
    expect(page.get_by_test_id('public-stat-posts')).to_have_accessible_name('Posts, 14')
    expect(page.get_by_test_id('public-stat-eco-points')).to_have_count(0)
    expect(page.get_by_test_id('public-member-ranking')).to_have_count(0)
    expect(page.get_by_test_id('public-badges')).to_contain_text('First Voice')
    expect(page.get_by_test_id('public-badges')).not_to_contain_text('First Step')
    goto('101:2769')
    snap('community-feed')
    page.get_by_test_id('101:2785').click()
    with page.expect_file_chooser() as picker:
        btn('Add photos').click()
    picker.value.set_files(Path(__file__).resolve().parents[2] / 'assets/community/marine-debris.jpg')
    expect(page.get_by_test_id('frame-115:422')).to_be_visible()
    expect(btn('Remove selected photo')).to_be_visible()
    body = 'Photo from the shoreline walk'
    page.get_by_test_id('115:451').fill(body)
    page.get_by_test_id('post-finish-writing').click()
    held_feed = []
    def hold_published_feed(route):
        held_feed.append(route)
    page.route('**/api/community/feed', hold_published_feed)
    page.get_by_test_id('115:502').click()
    expect(page.get_by_test_id('frame-101:2769')).to_be_visible()
    expect(page.get_by_test_id('101:2783')).to_have_attribute('aria-pressed', 'true')
    saved = next(item['post'] for item in call('GET', '/api/community/feed?author=' + member['user']['id'], token)
                 if item['post']['body'] == body)
    new_card = page.get_by_test_id('open-post-' + saved['id'])
    expect(new_card).to_be_in_viewport()
    expect(new_card).to_contain_text(body)
    assert held_feed, 'The general feed refresh must be pending while the published card is visible'
    for request in held_feed:
        request.continue_()
    page.unroute('**/api/community/feed', hold_published_feed)
    photo, = saved['photo_paths']
    response = page.request.get(os.environ['EXPO_PUBLIC_API_URL'] + '/files/community-photos/' + photo)
    assert response.ok and response.headers['content-type'].startswith('image/') and len(response.body()) > 256
    assert badge_responses and all(status == 200 for status in badge_responses), badge_responses
    ctx.close()
    print('Public profiles showed 14 posts across two pages, restored the earlier post on back, and hid XP after opt-out.')
    print('90 → 100 → 110 XP, ranking filters, opt-in/out, persistent reactions, member event routes and floating navigation plus measured cleanup charts at 320/375/414 pt passed.')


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
        with ExitStack() as cleanup:
            verify(browser, args.url.rstrip('/'), args.capture, cleanup)
        browser.close()

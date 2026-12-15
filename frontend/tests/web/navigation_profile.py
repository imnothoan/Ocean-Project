"""Verify pinned phone controls and a new member's saved profile on an isolated API."""
import argparse
from datetime import datetime, timedelta, timezone
from pathlib import Path
import secrets
from urllib.parse import urlsplit

from fixtures import call, signup, login
from playwright.sync_api import expect, sync_playwright

PHOTO = Path(__file__).resolve().parents[2] / 'assets/community/blue-whale.jpg'


def verify(browser, base, width, capture, safe_area=False):
    credentials = {'email': 'profile-' + secrets.token_hex(8) + '@example.invalid',
                   'password': secrets.token_urlsafe(20)}
    token = signup(credentials)['access_token']
    # The events page may fit on a tall phone with only the single calendar fixture.
    # Provide enough real rows in this disposable project to verify scrolling independently.
    facilitator = login()['access_token']
    for index in range(3):
        call('POST', '/api/events', facilitator, {
            'title': f'Shoreline walk {width} · {index + 1}', 'location': 'Sơn Trà',
            'event_date': (datetime.now(timezone.utc) + timedelta(days=4 + index)).isoformat(),
            'capacity': 12, 'category': 'Cleanup', 'difficulty': 'Easy',
        })
    ctx = browser.new_context(viewport={'width': width, 'height': 690 if width == 320 else 896},
                              has_touch=True, locale='vi-VN', reduced_motion='reduce')
    page = ctx.new_page()
    if safe_area:
        # CSS environment insets allow a layout regression check without pretending to run iOS.
        ctx.new_cdp_session(page).send('Emulation.setSafeAreaInsetsOverride', {
            'insets': {'top': 44, 'bottom': 34, 'left': 0, 'right': 0},
        })
    page.set_default_timeout(16000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    target = page.get_by_test_id
    tab = lambda name: page.get_by_role('tab', name=name, exact=True)

    def frame(key):
        expect(target('frame-' + key)).to_be_visible()

    def wordmark(key):
        logo = target('brand-' + key).get_by_role('heading')
        expect(logo).to_have_text('BlueCitizen')
        expect(logo).to_be_in_viewport(ratio=1)
        page.evaluate('document.fonts.ready')
        return logo.bounding_box()

    def snap(name):
        if capture:
            page.screenshot(path=capture / f'{width}-{name}.png')

    def scroll_to_end(key):
        target('frame-' + key).evaluate("""el => {
          const scroll = [...el.querySelectorAll('*')].find(x =>
            ['auto','scroll'].includes(getComputedStyle(x).overflowY) && x.scrollHeight > x.clientHeight);
          if (!scroll) throw Error('No content to scroll');
          const end = scroll.scrollHeight - scroll.clientHeight;
          scroll.scrollTop = end;
          if (scroll.scrollTop <= 0 || Math.abs(scroll.scrollTop - end) > 1)
            throw Error('Could not reach the end of the content');
        }""")

    try:
        page.goto(base + '/?frame=666-4366', wait_until='domcontentloaded')
        target('auth-email').fill(credentials['email'])
        target('auth-password').fill(credentials['password'])
        target('auth-submit').click()
        frame('666:4366')
        expect(target('ocean-tab-bar')).to_have_count(0)
        target('666:4384').fill('Hải An')
        target('666:4387').fill('an_' + secrets.token_hex(4))
        target('666:4392').fill('Đà Nẵng')
        target('666:4395').fill('Mình thích ghi lại các loài chim ven biển.')
        with page.expect_file_chooser() as upload:
            target('666:4381').click()
        upload.value.set_files(PHOTO)
        expect(target('profile-photo-preview')).to_be_visible()
        first = target('toolbar-666:4366').bounding_box()
        scroll_to_end('666:4366')
        assert first == target('toolbar-666:4366').bounding_box()
        target('666:4402').click()
        target('666:4404').click()
        if safe_area:
            assert first['y'] >= 44
            save = target('666:4411').bounding_box()
            leave = target('profile-sign-out').bounding_box()
            assert save['y'] + save['height'] < leave['y']
            assert leave['y'] + leave['height'] <= 896 - 34
            for node in ['666:4411', 'profile-sign-out']:
                assert target(node).evaluate('''el => {
                    const b = el.getBoundingClientRect();
                    return el.contains(document.elementFromPoint(b.x + b.width/2, b.y + b.height/2));
                }''')
        snap('editor')
        target('666:4411').click()
        frame('666:3592')
        page.goto(base + '/?frame=666-3592', wait_until='domcontentloaded')
        frame('666:3592')
        expect(target('profile-bio')).to_have_text('Mình thích ghi lại các loài chim ven biển.')
        expect(target('profile-interests')).to_have_count(0)
        expect(target('profile-sign-out')).to_have_count(0)
        expect(target('profile-card').get_by_test_id('profile-level')).to_be_visible()
        expect(target('profile-card').get_by_test_id('profile-stats')).to_be_visible()
        expect(target('brand-666:3592').get_by_test_id('721:900')).to_be_visible()
        profile_logo = wordmark('666:3592')
        expect(page.get_by_role('progressbar')).to_have_count(1)
        level = target('profile-level').bounding_box()
        title = target('profile-level').get_by_text('Mầm non', exact=True).bounding_box()
        expect(target('profile-level')).to_contain_text('Cấp 1')
        progress = page.get_by_role('progressbar').bounding_box()
        assert title['y'] >= level['y'] + 8
        assert progress['y'] + progress['height'] <= level['y'] + level['height'] - 8
        expect(target('profile-name')).to_have_text('Hải An')
        expect(target('public-badges')).to_have_count(0)
        # Profile text and activity stay in the same card, in reading order.
        sky = target('profile-level-sky').bounding_box()
        bio = target('profile-bio').bounding_box()
        stats = target('profile-stats').bounding_box()
        assert bio['y'] + bio['height'] <= level['y']
        assert level['y'] + level['height'] <= stats['y'] + 1
        assert stats['y'] + stats['height'] < sky['y'] + sky['height']
        # Keep the original translucent rings on the profile, without the yellow center.
        for asset in ('profile-level-sky', 'profile-level-rings'):
            assert target(asset).locator('img').evaluate('async el => { await el.decode(); return el.naturalWidth > 0; }')
        expect(target('profile-level-sun')).to_have_count(0)
        rings = target('profile-level-rings').bounding_box()
        gear = target('759:518').bounding_box()
        # The translucent halo is behind the white edit button.
        assert rings['x'] + rings['width'] > gear['x'] and rings['y'] < gear['y']
        assert target('759:518').evaluate("e => getComputedStyle(e).backgroundColor === 'rgb(255, 255, 255)'")
        for node in ['759:518', '759:521', '721:900']:
            hit = target(node).bounding_box()
            assert min(hit['width'], hit['height']) >= 44
            if node == '759:518':
                expect(target(node).locator('svg path')).to_have_count(1)
                expect(target(node)).to_have_accessible_name('Sửa hồ sơ')
                name = target('profile-name').bounding_box()
                assert name['x'] + name['width'] <= hit['x']
                continue
            count = target(node).locator('img')
            assert count.evaluate_all('async nodes => nodes.length > 0 && (await Promise.all(nodes.map(async el => {await el.decode(); return el.naturalWidth > 0}))).every(Boolean)')
        expect(target('profile-avatar')).to_be_visible()
        image = target('profile-avatar').locator('img')
        expect(image).to_have_count(1)
        assert image.evaluate('async img => { await img.decode(); return img.naturalWidth > 0; }')
        saved = call('GET', '/api/profiles/me', token)
        assert saved['display_name'] == 'Hải An' and saved['location'] == 'Đà Nẵng'
        assert set(saved['interests']) == {'Wildlife','Zero waste'}
        if safe_area:
            dock = target('ocean-tab-bar').bounding_box()
            assert dock['y'] + dock['height'] <= 896 - 34
            assert target('721:900').bounding_box()['y'] >= 44
        snap('profile')
        target('759:518').click()
        frame('666:4366')
        target('666:4384').fill('Bản nháp')
        target('removeAvatar').click()
        target('profile-sign-out').click()
        expect(target('confirm-sign-out')).to_be_visible()
        snap('confirm')
        target('cancel-sign-out').click()
        expect(target('666:4384')).to_have_value('Bản nháp')
        target('666:4369').click()
        frame('666:3592')
        expect(target('profile-avatar')).to_be_visible()
        target('759:518').click()
        expect(target('666:4384')).to_have_value('Hải An')
        target('removeAvatar').click()
        target('666:4402').click()
        target('666:4411').click()
        frame('666:3592')
        expect(target('profile-avatar')).to_have_count(0)
        assert call('GET', '/api/profiles/me', token)['interests'] == ['Zero waste']
        top = target('brand-666:3592').bounding_box()
        scroll_to_end('666:3592')
        assert target('brand-666:3592').bounding_box() == top
        snap('journey')
        tab('Hồ sơ').click()
        expect(target('759:518')).to_be_in_viewport()
        tab('Sự kiện').click()
        frame('258:426')
        event_logo = wordmark('258:426')
        assert profile_logo == event_logo
        expect(page.get_by_text('Khám phá sự kiện', exact=True)).to_be_visible()
        expect(page.get_by_text('Xem tất cả',exact=True).first).to_be_visible()
        before = target('event-search').bounding_box()
        scroll_to_end('258:426')
        assert before == target('event-search').bounding_box()
        tab('Sự kiện').click()
        expect(target('event-shortcut-258:614')).to_be_in_viewport()
        target('event-shortcut-258:614').click()
        frame('258:614')
        tab('Sự kiện').click()
        frame('258:426')
        expect(target('frame-258:614')).to_have_count(0)
        tab('Cộng đồng').click()
        frame('101:2769')
        assert wordmark('101:2769') == event_logo
        search = target('701:495').bounding_box()
        target('community-stream').evaluate('feed => feed.scrollBy(0, 300)')
        assert target('701:495').bounding_box() == search
        tab('Cộng đồng').click()
        target('755:459').click()
        frame('115:2686')
        assert wordmark('115:2686') == event_logo
        target('115:2689').click()
        frame('101:2769')
        target('701:495').click()
        frame('666:2965')
        tab('Cộng đồng').click()
        frame('101:2769')
        target('inbox-101:2769').click()
        frame('230:2075')
        tab('Cộng đồng').click()
        frame('101:2769')
        tab('Hồ sơ').click()
        target('profile-level').click()
        frame('240:442')
        if safe_area:
            level_frame = target('frame-240:442').bounding_box()
            assert level_frame['y'] + level_frame['height'] < target('ocean-tab-bar').bounding_box()['y']
        snap('levels')
        target('240:445').click()
        target('759:518').click()
        # Exercise the allowed limits with an unbroken username, then narrow the phone.
        long_name = 'Nguyễn Thị Hoàng Anh Thư của nhóm tình nguyện viên bờ biển miền Trung'
        handle = 'bien_' + secrets.token_hex(13)[:25]
        long_bio = ('Mình thích ghi lại các loài chim ven biển. ' * 4)[:150].strip()
        target('666:4384').fill(long_name)
        target('666:4387').fill(handle)
        target('666:4392').fill('Phường Ngũ Hành Sơn, thành phố Đà Nẵng')
        target('666:4395').fill(long_bio)
        target('666:4411').click()
        expect(target('profile-name')).to_have_text(long_name)
        expect(target('profile-bio')).to_have_text(long_bio)
        expect(page.get_by_text('@' + handle, exact=True)).to_be_visible()
        for size in (320, 375, 414):
            page.set_viewport_size({'width': size, 'height': 896 if size == 414 else 690})
            # Let React Native Web commit useWindowDimensions before checking overflow.
            page.evaluate('new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))')
            assert target('profile-card').evaluate('''card =>
                [...card.querySelectorAll("div[dir],span[dir]")].every(el => {
                    const box = el.getBoundingClientRect();
                    return !el.textContent.trim() || el.children.length ||
                        (box.left >= 0 && box.right <= innerWidth && el.scrollWidth <= el.clientWidth + 3);
                })''')
            snap('long-' + str(size))
        target('759:518').click()
        target('profile-sign-out').click()
        target('confirm-sign-out').click()
        frame('403:2759')
        page.goto(base + '/?frame=666-4366', wait_until='domcontentloaded')
        expect(target('auth-email')).to_be_visible()
        assert not errors, errors
        print(f'{width}pt · saved and decoded avatar, reloaded profile, discarded draft, removed avatar, pinned headers, long names and tab reset passed.', flush=True)
    finally:
        ctx.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url')
    parser.add_argument('--chromium')
    parser.add_argument('--capture', type=Path)
    parser.add_argument('--safe-area', action='store_true',
                        help='Exercise 414 × 896 with 44 and 34 pt top and bottom insets in Chromium.')
    args = parser.parse_args()
    if urlsplit(args.url).hostname not in ('localhost', '127.0.0.1', '::1'):
        parser.error('Use the isolated QA app.')
    if args.capture:
        args.capture.mkdir(exist_ok=True, parents=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=args.chromium)
        for width in ((414,) if args.safe_area else (320, 414)):
            verify(browser, args.url.rstrip('/'), width, args.capture, args.safe_area)
        browser.close()

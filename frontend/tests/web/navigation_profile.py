"""Verify pinned phone controls and a new member's saved profile on an isolated API."""
import argparse
from datetime import datetime, timedelta, timezone
from pathlib import Path
import secrets
from urllib.parse import urlsplit

from fixtures import call, signup
from playwright.sync_api import expect, sync_playwright

PHOTO = Path(__file__).resolve().parents[2] / 'assets/community/marine-debris.jpg'


def verify(browser, base, width, capture):
    credentials = {'email': 'profile-' + secrets.token_hex(8) + '@example.invalid',
                   'password': secrets.token_urlsafe(20)}
    token = signup(credentials)['access_token']
    # The events page may fit on a tall phone with only the single calendar fixture.
    # Provide enough real rows in this disposable project to verify scrolling independently.
    for index in range(3):
        call('POST', '/api/events', token, {
            'title': f'Shoreline walk {width} · {index + 1}', 'location': 'Sơn Trà',
            'event_date': (datetime.now(timezone.utc) + timedelta(days=4 + index)).isoformat(),
            'capacity': 12, 'category': 'Cleanup', 'difficulty': 'Easy',
        })
    ctx = browser.new_context(viewport={'width': width, 'height': 690 if width == 320 else 896},
                              has_touch=True, locale='vi-VN', reduced_motion='reduce')
    page = ctx.new_page()
    page.set_default_timeout(16000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    target = page.get_by_test_id
    tab = lambda name: page.get_by_role('tab', name=name, exact=True)

    def frame(key):
        expect(target('frame-' + key)).to_be_visible()

    def snap(name):
        if capture:
            page.screenshot(path=capture / f'{width}-{name}.png')

    def scroll_to_end(key):
        target('frame-' + key).evaluate("""el => {
          const scroll = [...el.querySelectorAll('*')].find(x =>
            ['auto','scroll'].includes(getComputedStyle(x).overflowY) && x.scrollHeight > x.clientHeight);
          if (!scroll) throw Error('No content to scroll');
          scroll.scrollTop = scroll.scrollHeight;
          if (scroll.scrollTop < 10) throw Error('Could not scroll');
        }""")

    try:
        page.goto(base + '/?frame=666-4366', wait_until='domcontentloaded')
        target('auth-email').fill(credentials['email'])
        target('auth-password').fill(credentials['password'])
        target('auth-submit').click()
        frame('666:4366')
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
        snap('editor')
        target('666:4411').click()
        frame('666:3592')
        page.goto(base + '/?frame=666-3592', wait_until='domcontentloaded')
        frame('666:3592')
        expect(target('profile-bio')).to_have_text('Mình thích ghi lại các loài chim ven biển.')
        expect(target('profile-interests')).to_contain_text('Sinh vật biển')
        expect(target('profile-avatar')).to_be_visible()
        image = target('profile-avatar').locator('img')
        expect(image).to_have_count(1)
        assert image.evaluate('async img => { await img.decode(); return img.naturalWidth > 0; }')
        saved = call('GET', '/api/profiles/me', token)
        assert saved['display_name'] == 'Hải An' and saved['location'] == 'Đà Nẵng'
        assert set(saved['interests']) == {'Wildlife','Zero waste'}
        snap('profile')
        target('759:518').click()
        frame('666:4366')
        target('666:4384').fill('Bản nháp')
        target('removeAvatar').click()
        tab('Hồ sơ').click()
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
        tab('Hồ sơ').click()
        expect(target('759:518')).to_be_in_viewport()
        tab('Sự kiện').click()
        frame('258:426')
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
        target('701:495').click()
        frame('666:2965')
        tab('Cộng đồng').click()
        frame('101:2769')
        target('inbox-101:2769').click()
        frame('230:2075')
        tab('Cộng đồng').click()
        frame('101:2769')
        assert not errors, errors
        print(f'{width}pt · saved and decoded avatar, reloaded profile, discarded draft, removed avatar, pinned headers and tab reset passed.', flush=True)
    finally:
        ctx.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url')
    parser.add_argument('--chromium')
    parser.add_argument('--capture', type=Path)
    args = parser.parse_args()
    if urlsplit(args.url).hostname not in ('localhost', '127.0.0.1', '::1'):
        parser.error('Use the isolated QA app.')
    if args.capture:
        args.capture.mkdir(exist_ok=True, parents=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=args.chromium)
        for width in (320, 414):
            verify(browser, args.url.rstrip('/'), width, args.capture)
        browser.close()

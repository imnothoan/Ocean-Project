"""Verify that secondary requests never block profile and private images on a cold load."""
import argparse
import os
from pathlib import Path
import secrets
from time import monotonic
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from fixtures import call, login, signup
from playwright.sync_api import expect, sync_playwright

PHOTO = (Path(__file__).resolve().parents[2] / 'assets/community/green-turtle.jpg').read_bytes()


def check(browser, url, api):
    credentials = {'email': 'latency-' + secrets.token_hex(8) + '@example.invalid',
                   'password': secrets.token_urlsafe(22)}
    account = signup(credentials)
    token, owner = account['access_token'], account['user']['id']
    name = 'Tide recorder'
    call('PUT', '/api/profiles/me', token, {'display_name': name})

    def upload(bucket, path):
        req = Request(api + '/api/storage/' + bucket + '/object?path=' + path, data=PHOTO,
                      headers={'Authorization': 'Bearer ' + token, 'Content-Type': 'image/jpeg'})
        with urlopen(req, timeout=20) as response:
            assert response.status == 201

    upload('profile-photos', owner + '/avatar')
    report = call('POST', '/api/reports', token, {
        'category': 'pollution', 'title': 'Coast monitoring', 'location': '16.0600, 108.2400',
    })
    evidence = owner + '/' + report['id'] + '/sample.jpg'
    upload('report-evidence', evidence)
    call('POST', '/api/reports/' + report['id'] + '/evidence', token,
         {'storage_path': evidence, 'content_type': 'image/jpeg', 'byte_size': len(PHOTO)})

    context = browser.new_context(viewport={'width': 414, 'height': 896}, has_touch=True, locale='en-US')
    page = context.new_page()
    page.set_default_timeout(15000)
    target = page.get_by_test_id
    page.goto(url + '/?frame=666-4366', wait_until='domcontentloaded')
    target('auth-email').fill(credentials['email'])
    target('auth-password').fill(credentials['password'])
    target('auth-submit').click()
    target('removeAvatar').wait_for()

    paths, held, errors = [], [], []
    page.on('request', lambda request: paths.append(urlsplit(request.url).path)
            if request.url.startswith(api + '/') else None)
    page.on('pageerror', lambda error: errors.append(str(error)))
    # Hold actual, unrelated requests. No response contents or timings are fabricated.
    page.route(api + '/api/gamification/badges*', lambda route: held.append(route))
    page.route(api + '/api/notifications*', lambda route: held.append(route))
    started = monotonic()
    page.goto(url + '/?frame=666-3592', wait_until='domcontentloaded')
    expect(target('profile-name')).to_contain_text(name, timeout=12000)
    avatar = target('profile-avatar').locator('img')
    expect(avatar).to_have_count(1)
    assert avatar.evaluate("""async el => {
        await el.decode(); return el.naturalWidth === 256 && el.naturalHeight === 256;
    }""")
    elapsed = round(1000 * (monotonic() - started))
    assert len(held) == 2, paths
    for route in held:
        route.continue_()
    page.unroute_all()
    for tab in ('Community', 'Profile'):
        page.get_by_role('tab', name=tab, exact=True).click()
        target('frame-' + ('101:2769' if tab == 'Community' else '666:3592')).wait_for()
    expect(avatar).to_be_visible()
    assert paths.count('/api/profiles/' + owner + '/avatar') == 1, paths
    assert paths.count('/api/events/my-impact') == 1, paths
    assert not set(paths).intersection(('/api/events/recaps', '/api/events/checkins', '/api/learning/saved')), paths
    assert not any('/profile-photos/' in path for path in paths)
    page.goto(url + '/?frame=230-1379', wait_until='domcontentloaded')
    photo = target('frame-230:1379').locator('img[src^="data:image/webp"]')
    expect(photo).to_have_count(1, timeout=12000)
    assert photo.evaluate("""async el => {
        await el.decode(); return el.naturalWidth === 360 && el.naturalHeight === 240;
    }""")
    assert paths.count('/api/storage/report-evidence/preview') == 1
    assert not any('/report-evidence/sign' in path or path.startswith('/files/report-evidence/') for path in paths)
    link = call('POST', '/api/storage/report-evidence/sign', token, {'path': evidence, 'expiresIn': 60})
    assert link['signedUrl'].startswith('/files/')
    with urlopen(api + link['signedUrl'], timeout=20) as original:
        assert original.read() == PHOTO
    reviewer = login()['access_token']
    for before, after in [('submitted', 'reviewing'), ('reviewing', 'resolved')]:
        call('POST', '/api/reports/' + report['id'] + '/review', reviewer,
             {'expected_status': before, 'next_status': after})
    paths.clear()
    page.goto(url + '/?frame=230-2075', wait_until='domcontentloaded')
    photos = target('frame-230:2075').locator('img[src^="data:image/webp"]')
    expect(photos).to_have_count(2, timeout=12000)
    assert paths.count('/api/storage/report-evidence/preview') == 1, paths
    assert not errors, errors
    context.close()
    print(f'Profile name and 256px avatar decoded in {elapsed} ms while badges and notifications were held. '
          'One avatar read across both tabs. Two notices shared one preview. Original verified byte for byte.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url')
    parser.add_argument('--chromium')
    args = parser.parse_args()
    api = os.environ['EXPO_PUBLIC_API_URL'].rstrip('/')
    if any(urlsplit(link).hostname not in ('127.0.0.1', 'localhost') for link in (api, args.url)):
        parser.error('Use a disposable loopback API and a local Expo export.')
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium)
        check(browser, args.url.rstrip('/'), api)
        browser.close()

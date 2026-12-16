"""Count phone API requests on a disposable server, including an actual four-photo post.

Use the same loopback Express API as the phone suite and a local Expo web export.
Durations are diagnostics. Only correctness and network request counts are asserted.
"""
import argparse
import os
from pathlib import Path
import secrets
from time import monotonic
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright
from fixtures import call, signup

PHOTOS = Path(__file__).resolve().parents[2] / 'assets' / 'community'
TABS = [
    ('Map', '403:2759'), ('Events', '258:426'), ('Report', '230:1093'),
    ('Community', '101:2769'), ('Profile', '666:3592'), ('Events', '258:426'),
    ('Community', '101:2769'), ('Map', '403:2759'), ('Community', '101:2769'),
]


def check(browser, url, api):
    creds = {'email': 'performance-' + secrets.token_hex(8) + '@example.invalid',
             'password': secrets.token_urlsafe(21)}
    token = signup(creds)['access_token']
    call('PUT', '/api/profiles/me', token, {'display_name': 'Phone performance check'})
    context = browser.new_context(viewport={'width': 414, 'height': 896}, has_touch=True, locale='en-US')
    page = context.new_page()
    page.set_default_timeout(15000)
    target = page.get_by_test_id
    errors, requests, finished = [], [], []

    def observe(log, request):
        if request.url.startswith(api + '/api/'):
            log.append((urlsplit(request.url).path, monotonic()))

    page.on('request', lambda request: observe(requests, request))
    page.on('requestfinished', lambda request: observe(finished, request))
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url + '/?frame=666-4366', wait_until='domcontentloaded')
    target('auth-email').fill(creds['email'])
    target('auth-password').fill(creds['password'])
    target('auth-submit').click()
    target('frame-666:4366').wait_for()
    page.goto(url + '/?frame=101-2769', wait_until='domcontentloaded')
    target('frame-101:2769').wait_for()
    page.wait_for_load_state('networkidle')

    network = context.new_cdp_session(page)
    network.send('Network.enable')
    network.send('Network.emulateNetworkConditions', {
        'offline': False, 'latency': 125, 'downloadThroughput': 5000000, 'uploadThroughput': 2000000,
    })
    reads = 0
    for tab, frame in TABS:
        requests.clear()
        finished.clear()
        start = monotonic()
        page.get_by_role('tab', name=tab, exact=True).click()
        target('frame-' + frame).wait_for()
        page.wait_for_timeout(1350)
        reads += len(requests)
        elapsed = round(1000 * (finished[-1][1] - start)) if finished else 0
        print(f'{tab}: {len(requests)} requests, last API response {elapsed} ms')
        if tab == 'Events':
            assert len(requests) <= 4, requests
            assert all('/community/' not in path and '/gamification/' not in path for path, _ in requests)
    assert reads < 35, reads

    target('101:2793').last.click()
    body = 'Photo check ' + secrets.token_hex(5)
    target('115:451').fill(body)
    target('post-finish-writing').click()
    images = [PHOTOS / file for file in ('marine-debris.jpg', 'green-turtle.jpg', 'blue-whale.jpg', 'jellyfish.jpg')]
    with page.expect_file_chooser() as picker:
        target('115:460').click()
    picker.value.set_files(images)
    expect(target('post-album').last).to_contain_text('1 / 4')
    # Editing text should preserve all four selections and use the latest
    # local draft even when the global navigation state hasn't changed.
    body += ' at low tide'
    target('115:451').fill(body)
    target('post-finish-writing').click()
    target('115:486').fill('East beach')
    target('115:494').fill('Cleanup team')
    expect(target('post-album').last).to_contain_text('1 / 4')
    page.wait_for_timeout(400)
    requests.clear()
    finished.clear()
    target('115:502').click()
    expect(target('frame-101:2769')).to_be_visible()
    post = next(row['post'] for row in call('GET', '/api/community/feed', token) if row['post']['body'] == body)
    assert post['location'] == 'East beach' and post['mention'] == 'Cleanup team'
    expect(target('open-post-' + post['id'])).to_contain_text(body)
    page.wait_for_timeout(1350)
    uploads = [t for path, t in requests if path == '/api/storage/community-photos/object']
    end = next(t for path, t in finished if path == '/api/community/posts')
    assert len(uploads) == len(post['photo_paths']) == 4
    publish_requests = len(requests)
    assert publish_requests <= 10, requests
    for original, path in zip(images, post['photo_paths']):
        response = page.request.get(api + '/files/community-photos/' + path)
        assert response.ok and response.body() == original.read_bytes()
    # Reusing a tab must keep the latest acknowledged post, including after
    # the other root has consumed a different set of resources.
    page.get_by_role('tab', name='Profile', exact=True).click()
    expect(target('profile-name')).to_have_text('Phone performance check')
    page.get_by_role('tab', name='Community', exact=True).click()
    expect(target('open-post-' + post['id'])).to_contain_text(body)
    target('101:2793').last.click()
    for field in ('115:451', '115:486', '115:494'):
        expect(target(field)).to_have_value('')
    expect(target('115:502')).to_be_disabled()
    assert not errors, errors
    print(f'{reads} tab requests, {publish_requests} publish requests, first upload to post saved '
          f'{round(1000 * (end - uploads[0]))} ms. All four photos verified in order.')
    context.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url')
    parser.add_argument('--chromium')
    args = parser.parse_args()
    api = os.environ['EXPO_PUBLIC_API_URL'].rstrip('/')
    if any(urlsplit(url).hostname not in ('localhost', '127.0.0.1') for url in (api, args.url)):
        parser.error('Only run against an isolated local service.')
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=args.chromium)
        check(browser, args.url.rstrip('/'), api)
        browser.close()

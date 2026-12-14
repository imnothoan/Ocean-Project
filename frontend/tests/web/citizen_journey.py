"""Follow one new member from a beach guide to a recorded quiz, group and reward."""
import argparse
from pathlib import Path
import re
import secrets
from urllib.parse import urlsplit

from fixtures import call, login, resolved_report, signup
from playwright.sync_api import expect, sync_playwright


def check(browser, url, capture):
    password = secrets.token_urlsafe(20)
    email = 'guide-' + secrets.token_hex(7) + '@example.invalid'
    token = signup({'email': email, 'password': password})['access_token']
    ctx = browser.new_context(viewport={'width': 414, 'height': 896}, has_touch=True,
                              locale='en-US', reduced_motion='reduce')
    page = ctx.new_page()
    ctx.new_cdp_session(page).send('Emulation.setSafeAreaInsetsOverride', {
        'insets': {'top': 44, 'bottom': 34, 'left': 0, 'right': 0},
    })
    page.set_default_timeout(15000)
    expect.set_options(timeout=12000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    target = page.get_by_test_id

    def snap(name):
        if capture:
            page.screenshot(path=capture / (name + '.png'))

    def visit(frame):
        page.goto(url + '/?frame=' + frame.replace(':', '-'), wait_until='domcontentloaded')
        expect(target('frame-' + frame)).to_be_visible()

    def points():
        return call('GET', '/api/gamification/points', token)['points']

    page.goto(url + '/?frame=666-4366', wait_until='domcontentloaded')
    target('auth-email').fill(email)
    target('auth-password').fill(password)
    target('auth-submit').click()
    expect(target('frame-666:4366')).to_be_visible()
    visit('666:3592')
    target('721:360').click()
    expect(target('frame-244:550')).to_be_visible()
    for slug in ('green-turtle', 'water-bottle'):
        img = target('knowledge-' + slug).locator('img').first
        assert img.evaluate('async el => {await el.decode(); return el.naturalWidth > 0}')
    target('knowledge-water-bottle').click()
    expect(target('frame-682:5569')).to_be_visible()
    target('guideSave').click()
    expect(target('guideSave')).to_contain_text('Saved')
    assert '682:5569' in call('GET', '/api/learning/saved', token)
    page.get_by_role('button', name='Back', exact=True).click()
    target('saved-guides').click()
    expect(target('knowledge-green-turtle')).to_have_count(0)
    target('knowledge-water-bottle').click()
    target('682:5623').click()
    expect(target('frame-682:5379')).to_be_visible()
    assert points() == 10
    target('cleanup-community').click()
    expect(target('frame-119:3037')).to_contain_text('Da Nang Green Crew')
    page.get_by_role('button', name='Join group', exact=True).click()
    expect(target('101:2793').last).to_be_visible()
    target('119:3040').click()
    target('tips-to-pet').click()
    target('recycling-step-1').click()
    target('try-sorting').click()
    target('682:5750').click()
    expect(target('682:5750')).to_be_checked()
    expect(target('682:5759')).to_have_count(0)
    expect(page.get_by_text('Try again', exact=True)).to_be_visible()
    assert points() == 10
    target('682:5739').click()
    expect(target('682:5759')).to_be_in_viewport()
    snap('quiz')
    target('682:5759').click()
    expect(target('recycling-step-1')).to_be_checked()
    assert points() == 20
    print('Saved guide, cleanup group, incorrect answer, quiz credit and checklist return passed.', flush=True)

    # Use verified reports instead of editing balances or bypassing reward rules.
    reviewer = login()['access_token']
    for i in range(10):
        resolved_report(token, reviewer, 'Class shoreline survey ' + str(i + 1), 'Field station')
    assert points() == 320
    visit('240:442')
    target('240:501').click()
    target('670:4737').click()
    page.get_by_role('button', name='Cancel', exact=True).click()
    assert points() == 320
    target('670:4737').click()
    target('redeem-confirm').click()
    expect(target('reward-code')).to_be_visible()
    claims = call('GET', '/api/gamification/claims', token)
    assert len(claims) == 1 and claims[0]['id'] == target('reward-code').inner_text()
    assert points() == 20
    snap('reward')
    visit('263:2756')
    expect(target('lifetime-xp')).to_have_text('320 XP')
    expect(target('redeemable-points')).to_contain_text('20 points available')
    button = lambda name: page.get_by_role('button', name=name, exact=True)
    button('Show claim code').click()
    expect(target('reward-code')).to_have_text(claims[0]['id'])
    ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
    button('Copy code').click()
    expect(button('Code copied')).to_be_visible()
    assert page.evaluate('navigator.clipboard.readText()') == claims[0]['id']
    visit('670:4692')
    expect(target('670:4737')).to_have_count(0)
    button('Show claim code').click()
    expect(target('reward-code')).to_have_text(claims[0]['id'])
    print('Cancel, claim, private code recovery, 320 XP and 20 remaining points passed.', flush=True)

    visit('101:2769')
    # Find a field note even when many group posts precede it on the feed.
    target('701:495').click()
    target('666:2990').fill('What counts as marine debris')
    directory = target('frame-666:2965')
    # The same note may already be suggested. An immediate tap must retain the query.
    directory.get_by_role('button', name=re.compile('^What counts as marine debris')).first.click()
    original = target('post-detail-body').inner_text()
    pid = next(r['post']['id'] for r in call('GET', '/api/community/feed', token)
               if r['post']['topic'].startswith('What counts as marine debris'))
    button('Share post').click()
    expect(target('frame-105:2895')).to_be_attached()
    expect(target('frame-115:422')).to_have_count(0)
    caption = 'For our next beach walk ' + secrets.token_hex(5)
    target('repost-da-nang-green-crew').click()
    expect(target('publish-repost')).to_be_disabled()
    target('repost-note').fill(caption)
    target('frame-666:3173').get_by_role('button', name='Back', exact=True).click()
    expect(target('repost-shoreline-notebook')).to_have_count(0)
    target('repost-community').click()
    expect(target('repost-note')).to_have_value(caption)
    target('frame-666:3173').get_by_role('button', name='Back', exact=True).click()
    target('repost-da-nang-green-crew').click()
    expect(target('repost-note')).to_have_value(caption)
    expect(target('frame-666:3173')).to_contain_text('Da Nang Green Crew')
    snap('share-to-group')
    assert not any(caption in r['post']['body'] for r in call('GET', '/api/community/feed', token))
    target('publish-repost').click()
    expect(target('frame-666:3173')).to_contain_text('Post published')
    button('Done').click()
    expect(target('frame-666:3173')).to_have_count(0)
    expect(target('post-detail-body')).to_have_text(original)
    rows = call('GET', '/api/community/feed?group=da-nang-green-crew', token)
    posts = [r['post'] for r in rows if caption in r['post']['body']]
    assert len(posts) == 1 and posts[0]['group_id'] == 'da-nang-green-crew'
    assert posts[0]['body'] == caption + '\n\noceanproject://post/' + pid
    target('105:2898').click()
    expect(target('666:2990')).to_have_value('What counts as marine debris')
    target('666:2968').click()
    new_id = posts[0]['id']
    expect(target('post-' + new_id)).to_contain_text(caption)
    target('open-post-' + new_id).click()
    target('frame-105:2895').get_by_test_id('original-' + new_id).click()
    expect(target('post-detail-body')).to_have_text(original)
    target('105:2898').click()
    expect(target('post-detail-body')).to_have_text(caption)
    assert not errors, errors
    print('In-place sharing, destination change, once-only posting, original link and back passed.', flush=True)
    ctx.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url')
    parser.add_argument('--chromium')
    parser.add_argument('--capture', type=Path)
    args = parser.parse_args()
    if urlsplit(args.url).hostname not in ('localhost', '127.0.0.1', '::1'):
        parser.error('Use only the isolated phone suite.')
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as driver:
        browser = driver.chromium.launch(executable_path=args.chromium)
        check(browser, args.url.rstrip('/'), args.capture)
        browser.close()

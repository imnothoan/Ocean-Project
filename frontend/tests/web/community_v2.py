"""Exercise community discussions and moderator review on the disposable phone API."""
import argparse
import os
import secrets
from pathlib import Path
from urllib.parse import urlsplit

from fixtures import call, signup
from playwright.sync_api import expect, sync_playwright


def verify(browser, url, capture):
    assets = Path(__file__).resolve().parents[2] / 'assets/community'
    errors = []

    def account(width=414, admin=False):
        ctx = browser.new_context(viewport={'width': width, 'height': 896 if width == 414 else 690},
                                  locale='en-US', has_touch=True, reduced_motion='reduce')
        page = ctx.new_page()
        page.set_default_timeout(13000)
        page.on('pageerror', lambda exc: errors.append(str(exc)))
        if not admin:
            email = 'blue-' + secrets.token_hex(6) + '@example.invalid'
            password = secrets.token_urlsafe(18)
            token = signup({'email': email, 'password': password})['access_token']
        else:
            email, password = os.environ['QA_EMAIL'], os.environ['QA_PASSWORD']
            token = None
        page.goto(url + '/?frame=666-3592', wait_until='domcontentloaded')
        page.get_by_test_id('666:3961').click()
        page.get_by_test_id('auth-email').fill(email)
        page.get_by_test_id('auth-password').fill(password)
        page.get_by_test_id('auth-submit').click()
        expect(page.get_by_test_id('auth-submit')).to_have_count(0)
        if admin:
            expect(page.get_by_test_id('frame-666:3592')).to_be_visible()
            page.get_by_test_id('737:908').last.click()
            expect(page.get_by_test_id('frame-722:6967')).to_be_visible()
            expect(page.get_by_test_id('727:434')).to_be_visible()
            snap(page, 'dashboard')
        page.get_by_role('tab', name='Community').click()
        expect(page.get_by_test_id('frame-101:2769')).to_be_visible()
        if not admin:
            expect(page.get_by_test_id('review-community')).to_have_count(0)
        return page, token

    def snap(page, name):
        if capture:
            page.wait_for_timeout(300)
            page.screenshot(path=capture / (name + '.png'))

    def button(page, text):
        return page.get_by_role('button', name=text, exact=True)

    member, token = account()
    target = member.get_by_test_id
    button(member, 'Browse groups').click()
    target('115:2700').fill('Shoreline')
    target('frame-115:2686').get_by_text('Shoreline Notebook', exact=True).first.click()
    expect(target('frame-119:3037')).to_be_visible()
    button(member, 'Join group').click()
    expect(button(member, 'Leave group')).to_be_visible()
    snap(member, 'group')
    member.context.grant_permissions(['clipboard-read', 'clipboard-write'])
    button(target('frame-119:3037'), 'Invite friends').click()
    expect(button(member, 'Invitation copied')).to_be_visible()
    invitation = member.evaluate('navigator.clipboard.readText()')
    assert invitation.splitlines() == ['Join Shoreline Notebook on BlueCitizen', url + '/?group=shoreline-notebook']
    guest = browser.new_page(viewport={'width': 375, 'height': 812}, locale='en-US')
    guest.goto(invitation.splitlines()[-1], wait_until='domcontentloaded')
    group = guest.get_by_test_id('frame-119:3037')
    expect(group).to_contain_text('Shoreline Notebook', timeout=13000)
    expect(button(group, 'Join group')).to_be_enabled()
    snap(guest, 'invited-group')
    guest.close()
    member.bring_to_front()
    target('101:2793').last.click()
    expect(target('post-destination')).to_contain_text('Shoreline Notebook')
    body = 'Fishing line near the boardwalk ' + secrets.token_hex(3)
    target('115:451').fill(body)
    target('post-finish-writing').click()
    with member.expect_file_chooser() as picker:
        target('115:460').click()
    assert picker.value.is_multiple()
    picker.value.set_files([assets / 'marine-debris.jpg', assets / 'green-turtle.jpg'])
    expect(target('post-album').last).to_contain_text('1 / 2')
    album = target('post-album').last
    expect(album.get_by_role('img',name='Post photo').first).to_be_in_viewport()
    album.get_by_role('button', name='View photo 2').click()
    expect(target('photo-viewer')).to_contain_text('2 / 2')
    target('close-viewer').click()
    expect(target('photo-viewer')).to_have_count(0)
    snap(member, 'composer')
    target('115:502').click()
    expect(target('frame-119:3037')).to_be_visible()
    expect(member.get_by_text(body, exact=True).last).to_be_visible()
    records = call('GET', '/api/community/feed?group=shoreline-notebook', token)
    post = next(r['post'] for r in records if r['post']['body'] == body)
    assert len(post['photo_paths']) == 2
    pid = post['id']
    target('119:3040').click()
    target('101:2785').last.click()
    expect(target('community-stream').get_by_test_id('101:2793')).to_be_visible()
    card = target('post-' + pid).last
    expect(card).to_contain_text(body)
    summary = card.get_by_test_id('open-post-' + pid).bounding_box()
    photos = card.get_by_test_id('post-album').bounding_box()
    comment = card.get_by_test_id('discussion-' + pid).bounding_box()
    assert summary['y'] + summary['height'] <= photos['y']
    assert photos['y'] + photos['height'] <= comment['y'] + 1
    snap(member, 'following')
    target('post-menu-' + pid).last.click()
    button(member, 'Edit post').click()
    target('edit-post-body').fill(body + ' updated')
    target('save-post').click()
    expect(card).to_contain_text(body + ' updated')
    # The same feed card stays mounted while copying a link or cancelling a public repost.
    share = target('frame-666:3173')
    scroll = target('community-stream')
    pos = scroll.evaluate('el => el.scrollTop')
    button(card, 'Share post').click()
    expect(share).to_be_visible()
    expect(target('frame-101:2769')).to_be_attached()
    expect(target('frame-115:422')).to_have_count(0)
    snap(member, 'send')
    target('copy-post-link').click()
    expect(share.get_by_text('Link copied')).to_be_visible()
    link = member.evaluate('navigator.clipboard.readText()')
    assert link == url + '/?post=' + pid
    target('repost-shoreline-notebook').click()
    target('repost-note').fill('Draft not for publication')
    button(share, 'Close').click()
    expect(share).to_have_count(0)
    assert abs(pos - scroll.evaluate('el => el.scrollTop')) < 2
    assert not any('Draft not for publication' in r['post']['body']
                   for r in call('GET', '/api/community/feed', token))
    target('discussion-' + pid).last.click()
    thread = target('frame-comment-thread')
    editor = target('comment-input')
    expect(editor).to_be_focused()
    editor.fill('  ')
    expect(target('comment-submit')).to_be_disabled()
    editor.fill('Where should we meet?')
    # A network interruption should not eat the draft or duplicate the retry.
    member.route('**/api/community/posts/' + pid + '/comments', lambda route: route.abort(), times=1)
    target('comment-submit').click()
    expect(thread.get_by_role('alert')).to_be_visible()
    expect(editor).to_have_value('Where should we meet?')
    target('comment-submit').click()
    expect(editor).to_have_value('')
    expect(thread.get_by_role('alert')).to_have_count(0)
    expect(thread).to_contain_text('Where should we meet?')
    button(thread, 'Reply').first.click()
    expect(editor).to_be_focused()
    target('comment-input').fill('At the pier')
    target('comment-submit').click()
    expect(thread.get_by_text('2 comments', exact=True)).to_be_visible()
    expect(thread.get_by_text('At the pier', exact=True)).to_be_visible()
    snap(member, 'thread')
    thread.get_by_text('At the pier', exact=True).click(delay=700)
    button(thread, 'Edit comment').click()
    target('comment-input').fill('At the pier at six')
    target('comment-submit').click()
    # The text area already contains the new text while the PATCH is in flight.
    # Wait for the saved row and the editor's return to write mode before Reply.
    expect(editor).to_have_value('')
    expect(thread.get_by_text('At the pier at six', exact=True)).to_be_visible()
    button(thread, 'Reply').last.click()
    target('comment-input').fill('I will bring gloves')
    target('comment-submit').click()
    expect(thread.get_by_text('3 comments', exact=True)).to_be_visible()
    saved = call('GET', '/api/community/feed?post=' + pid, token)[0]['comments']
    parent = next(r for r in saved if r['body'] == 'At the pier at six')
    child = next(r for r in saved if r['body'] == 'I will bring gloves')
    assert child['parent_id'] == parent['id']
    button(thread, 'Comment options').first.click()
    button(thread, 'Delete comment').click()
    target('confirm-comment-delete').click()
    expect(thread.get_by_text('Where should we meet?')).to_have_count(0)
    expect(thread).to_contain_text('At the pier at six')
    expect(thread).to_contain_text('I will bring gloves')
    button(thread, 'Close').click()
    other, _ = account(320)
    other.get_by_test_id('post-menu-' + pid).last.click()
    expect(button(other, 'Edit post')).to_have_count(0)
    button(other, 'Report post').click()
    snap(other, 'reasons')
    send = other.get_by_test_id('send-post-report')
    expect(send).to_be_disabled()
    other.get_by_test_id('flag-spam').click()
    expect(send).to_be_enabled()
    expect(other.get_by_test_id('flag-spam')).to_be_checked()
    send.click()
    expect(other.get_by_text('Report sent', exact=True)).to_be_visible()
    reviewer, _ = account(375, True)
    reviewer.get_by_test_id('review-community').click()
    entry = reviewer.get_by_test_id('flagged-post-' + pid)
    expect(entry).to_contain_text(body + ' updated')
    snap(reviewer, 'queue')
    button(entry, 'Delete post').click()
    reviewer.get_by_test_id('admin-confirm-delete').click()
    expect(reviewer.get_by_text('Post removed.', exact=True)).to_be_visible()
    assert not call('GET', '/api/community/feed?post=' + pid, token)
    member.goto(link, wait_until='domcontentloaded')
    expect(member.get_by_text('This post is unavailable.', exact=True)).to_be_visible()
    assert not errors, errors
    print('Group, two photos, following, edits, long press, reply, removal, flags and moderator login passed.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url')
    parser.add_argument('--chromium')
    parser.add_argument('--capture', type=Path)
    args = parser.parse_args()
    if urlsplit(args.url).hostname not in ('127.0.0.1', 'localhost'):
        parser.error('Requires the disposable local frontend and API.')
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    expect.set_options(timeout=13000)
    with sync_playwright() as playwright:
        instance = playwright.chromium.launch(executable_path=args.chromium)
        verify(instance, args.url.rstrip('/'), args.capture)
        instance.close()

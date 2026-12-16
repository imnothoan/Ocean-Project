"""Check community entries, profile awards and impact dashboards by entering from the tab bar."""

import argparse
import re

from playwright.sync_api import expect, sync_playwright


def check(browser, url, width):
    ctx = browser.new_context(
        viewport={'width': width, 'height': 896 if width == 414 else 690},
        has_touch=True,
    )
    page = ctx.new_page()
    page.set_default_timeout(10000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))

    def btn(name):
        return page.get_by_role('button', name=name, exact=isinstance(name, str))

    def screen(frame):
        expect(page.get_by_test_id('frame-' + frame)).to_be_visible()

    def tap(node, frame):
        page.get_by_test_id(node).last.click()
        screen(frame)

    def tab(name, frame):
        page.get_by_role('tab', name=name, exact=True).click()
        screen(frame)

    try:
        page.goto(url, wait_until='domcontentloaded')
        screen('403:2759')
        tab('Community', '101:2769')
        expect(btn('Browse groups')).to_have_count(1)
        expect(btn('Search community')).to_have_count(1)
        btn('Browse groups').click(position={'x': 3, 'y': 8})
        screen('115:2686')
        tap('115:2689', '101:2769')
        post = btn(re.compile('^What counts as marine debris'))
        # New posts can move this article outside the FlatList render window.
        feed = page.get_by_test_id('community-stream')
        expect(feed.get_by_test_id(re.compile('^open-post-')).first).to_be_visible()
        for _ in range(55):
            if post.is_visible():
                break
            feed.evaluate('el => el.scrollBy(0, el.clientHeight * 0.65)')
            page.wait_for_timeout(150)
        expect(post.get_by_text('Read full post ›')).to_be_visible()
        # An offscreen row in FlatList's pre-render window can be recycled
        # between measurements. Bring the target into the visible range.
        post.scroll_into_view_if_needed()
        expect(post).to_be_in_viewport()
        # Read the text, view the photo, then react. A reordering must not hide the actions.
        card = post.locator('..')
        photo = card.get_by_test_id('post-album')
        expect(photo).to_be_visible()
        summary, album, share_button = (node.bounding_box() for node in
            (post, photo, card.get_by_role('button', name='Share post')))
        assert summary['y'] + summary['height'] <= album['y']
        assert album['y'] + album['height'] <= share_button['y'] + 1
        assert abs(album['x'] - summary['x']) <= 1
        post.click()
        screen('105:2895')
        expect(page.get_by_role('link', name=re.compile('NOAA'))).to_be_visible()
        expect(page.get_by_test_id('write-comment')).to_be_in_viewport()
        expect(page.get_by_test_id('ocean-tab-bar')).to_have_count(0)
        btn('Share post').click()
        screen('666:3173')
        expect(page.get_by_test_id('share-post-photo')).to_be_visible()
        share = page.get_by_test_id('frame-666:3173')
        expect(page.get_by_test_id('frame-105:2895')).to_be_attached()
        ctx.grant_permissions(['clipboard-read','clipboard-write'])
        share.get_by_test_id('copy-post-link').click()
        expect(share.get_by_text('Link copied')).to_be_visible()
        link = page.evaluate('navigator.clipboard.readText()')
        assert link.startswith(url + '/?post='), link
        receiver = ctx.new_page()
        receiver.goto(link, wait_until='domcontentloaded')
        expect(receiver.get_by_test_id('post-detail-body')).to_have_text(
            page.get_by_test_id('post-detail-body').inner_text())
        receiver.close()
        share.get_by_test_id('copy-post-options').click()
        author = share.get_by_role('switch', name='Include author')
        expect(author).to_be_checked()
        author.click()
        expect(author).not_to_be_checked()
        share.get_by_label('Add a caption').fill('Field note for the group')
        share.get_by_test_id('copy-post-text').click()
        expect(share.get_by_text('Post text copied')).to_be_visible()
        copied = page.evaluate('navigator.clipboard.readText()')
        assert 'Field note for the group' in copied and 'https://' in copied and 'Shoreline Notebook' not in copied, copied
        share.get_by_role('button', name='Close', exact=True).click()
        expect(share).to_have_count(0)
        screen('105:2895')
        tap('105:2898', '101:2769')
        tap('755:459', '115:2686')
        expect(page.get_by_role('radio', name='Wildlife')).to_have_count(0)
        page.get_by_test_id('115:2700').fill('Shoreline')
        btn(re.compile('^Shoreline Notebook')).first.click()
        screen('119:3037')
        btn(re.compile(r'\d+ members? · Public group')).click()
        screen('666:3366')
        tap('666:3369', '119:3037')
        tap('119:3040', '115:2686')
        tap('115:2689', '101:2769')
        tap('701:495', '666:2965')
        search = page.get_by_test_id('666:2990')
        expect(search).to_be_focused()
        search.fill('Shoreline\u00a0Notebook')
        btn(re.compile('^Shoreline Notebook')).first.click()
        screen('119:3037')
        tap('119:3040', '666:2965')
        expect(search).to_have_value('Shoreline\u00a0Notebook')
        tap('666:2968', '101:2769')
        tap('101:2793', '115:422')
        tap('115:425', '101:2769')
        requests = []
        page.on('request', lambda req: requests.append(req.url))
        tab('Profile', '666:3592')
        expect(page.get_by_test_id('profile-level')).to_be_visible()
        assert not any(path in req for req in requests for path in
                       ('/api/map/', '/api/donations/', '/api/community/feed',
                        '/api/events/participant-counts', '/api/volunteers/')), requests
        btn(re.compile(r'^Volunteering')).click()
        screen('1358:343')
        btn(re.compile(r'^Become a volunteer')).click()
        screen('1335:4001')
        expect(btn('3 more reports to unlock')).to_be_enabled()
        tap('1335:4003', '1358:343')
        tap('1358:345', '666:3592')
        expect(page.get_by_test_id('profile-level')).to_contain_text('0 / 100 XP this level')
        tap('721:342', '218:2549')
        badges = page.get_by_test_id(re.compile('^badge-\\d+$'))
        expect(badges).to_have_count(24)
        summary = page.get_by_text('0 of 24 badges', exact=True)
        expect(summary).to_be_visible()
        art = badges.evaluate_all("""async tiles => Promise.all(tiles.map(async tile => {
            const img = tile.querySelector('img');
            if (!img) throw new Error("Missing badge photo");
            // Expo defers offscreen photos on web. Request each one for this check.
            img.loading = 'eager';
            await Promise.race([
                img.decode(),
                new Promise((_, reject) => setTimeout(() => reject(Error(img.src)), 8000)),
            ]);
            return img.naturalWidth > 0 && img.src;
        }))""")
        assert all(art) and len(set(art)) == 24
        assert sum('.png' in source for source in art) == 4
        tap('next-achievement', '670:4529')
        expect(page.get_by_text('First Step', exact=True)).to_be_visible()
        btn('Daily missions').click()
        screen('670:5000')
        tap('670:5003', '670:4529')
        tap('670:4532', '218:2549')
        for category, count in [('Cleanup', 9), ('Knowledge', 5), ('Community', 10), ('All', 24)]:
            chip = page.get_by_role('radio', name=category, exact=True)
            expect(chip).to_be_in_viewport()
            assert chip.bounding_box()['height'] >= 44
            chip.click()
            expect(chip).to_be_checked()
            expect(badges).to_have_count(count)
            expect(summary).to_be_visible()
        badge = page.get_by_test_id('badge-23')
        name = badge.get_attribute('aria-label')
        badge.click()
        screen('670:4529')
        expect(page.get_by_text(name, exact=True)).to_be_visible()
        tap('670:4532', '218:2549')
        tap('218:2552', '666:3592')
        tap('721:354', '240:442')
        progress = page.get_by_role('progressbar').first
        expect(progress).to_have_attribute('aria-valuenow', '0')
        expect(progress.locator(':scope > *')).to_have_count(0)
        expect(page.get_by_text('0 / 100 XP this level', exact=True).last).to_be_visible()
        expect(page.get_by_text('100 XP to Sprout', exact=True)).to_have_count(0)
        tap('levelProgressLink', '670:5193')
        tap('670:5248', '240:442')
        tap('759:542', '670:4692')
        tap('670:4695', '240:442')
        tap('240:445', '666:3592')
        for opening, dest, closing in [
            ('759:521', '238:299', '238:302'),
            ('721:348', '263:2756', '263:2759'),
            ('759:548', '670:5000', '670:5003'),
            ('721:275', '311:1412', '311:1482'),
            ('721:239', '311:1280', '311:1388'),
            ('721:900', '311:1506', '311:1574'),
        ]:
            tap(opening, dest)
            tap(closing, '666:3592')
        expect(page.get_by_text('No cleanup weights recorded for you this year.')).to_be_visible()
        page.get_by_role('radio', name='XP', exact=True).click()
        expect(page.get_by_text('No XP earned this year.')).to_be_visible()
        tap('721:275', '263:2756')
        tap('263:2759', '666:3592')
        tap('721:348', '263:2756')
        btn(re.compile('^All activities')).click()
        btn('Rewards').click()
        expect(page.get_by_text('No activity matches these filters.')).to_be_visible()
        tap('263:2759', '666:3592')
        tap('profile-cleanups', '311:1412')
        btn(re.compile('^Event check-ins')).click()
        btn('Learning').click()
        btn(re.compile('^All time')).click()
        btn('Last year').click()
        expect(page.get_by_text('No activity matches these filters.')).to_be_visible()
        tap('311:1482', '666:3592')
        tap('721:240', '311:488')
        for node in ('networkMapLink', 'networkTrends', '311:556'):
            assert page.get_by_test_id(node).bounding_box()['height'] >= 44
        tap('networkTrends', '311:716')
        expect(page.get_by_text('Published pollution reports', exact=True)).to_be_visible()
        tap('311:747', '311:488')
        tap('networkMapLink', '311:1093')
        btn('All time').click()
        btn('Urgent').click()
        btn('Back').click()
        screen('311:488')
        tap('311:556', '311:579')
        btn('Filter coastlines').click()
        btn('Research sites').click()
        expect(page.get_by_text('Research site',exact=False).first).to_be_visible()
        btn(re.compile('visible reports')).first.click()
        screen('311:942')
        for label, dest, closing in [
            ('Compare', '311:869', '311:918'),
            ('Waste composition', '311:771', '311:845'),
            ('Network trends', '311:716', '311:747'),
        ]:
            btn(label).click()
            screen(dest)
            tap(closing, '311:942')
        tap('311:1069', '311:579')
        tap('311:692', '311:488')
        tap('1593:2084', '666:3592')
        assert not errors, errors
        print(
            f'{width}pt · field note, groups, 24 badges, zero XP, levels and measured impact screens passed.',
            flush=True,
        )
    finally:
        ctx.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url')
    parser.add_argument('--chromium')
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        for width in (414, 320):
            check(browser, args.url.rstrip('/'), width)
        browser.close()

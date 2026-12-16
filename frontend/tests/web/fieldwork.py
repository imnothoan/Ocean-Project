"""Exercise a photo report and an approved event against the isolated phone services."""
import argparse
import os
from pathlib import Path
import re
import secrets
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright
from map_events import swipe_grip

ROOT = Path(__file__).resolve().parents[2]


def submit_above_tabs(page, action):
    expect(action).to_be_in_viewport(ratio=1)
    box = action.bounding_box()
    # The check-in detail hides the tab bar. Sighting review retains it.
    tabs = page.get_by_test_id('ocean-tab-bar')
    bottom = tabs.bounding_box()['y'] if tabs.is_visible() else page.viewport_size['height']
    assert box['height'] >= 44 and box['y'] + box['height'] <= bottom, (box, bottom)
    action.click()


def submit_private_sighting(page, snap):
    page.get_by_test_id('230:2205').click()
    expect(page.get_by_test_id('frame-230:1356')).to_be_visible()
    expect(page.get_by_text('PHOTOS ATTACHED (1)', exact=True)).to_have_count(0)
    page.get_by_test_id('255:686').click()
    search = page.get_by_role('textbox', name='Search species')
    search.fill('Eretmochelys')
    page.get_by_role('radio', name='Hawksbill sea turtle').click()
    expect(page.get_by_role('radio', name='Hawksbill sea turtle')).to_be_checked()
    search.fill('no such species')
    expect(page.get_by_text('No species match this search.', exact=True)).to_be_visible()
    expect(page.get_by_test_id('255:799')).to_be_disabled()
    expect(page.get_by_role('radio', name='Not sure')).to_be_visible()
    page.get_by_role('button', name='Clear search').click()
    page.get_by_role('button', name='Browse all species').click()
    expect(page.get_by_role('radio', name='Blue whale')).to_be_visible()
    search.fill('Balaenoptera musculus')
    page.get_by_role('radio', name='Blue whale').click()
    page.get_by_test_id('255:799').click()
    location = page.get_by_label('Address or coordinates')
    expect(location).to_have_value('')
    coordinates = '16.05714, 108.24554'
    location.fill(coordinates)
    note = 'Observed from the shoreline ' + secrets.token_hex(4)
    page.get_by_label('Behavior and notes').fill(note)
    private_pin = page.get_by_label('Share an approximate pin after review')
    expect(private_pin).not_to_be_checked()
    snap('sighting-location')
    submit_above_tabs(page, page.get_by_role('button', name='Review sighting', exact=True))
    review = page.get_by_test_id('frame-230:2098')
    expect(review.get_by_text('Blue whale', exact=True)).to_be_visible()
    expect(review.get_by_role('button', name='Edit Species, Blue whale', exact=True)).to_be_visible()
    expect(review.get_by_text(note, exact=True)).to_be_visible()
    snap('sighting-review')
    with page.expect_response(lambda response: urlsplit(response.url).path == '/api/reports'
                              and response.request.method == 'POST') as inserted:
        page.get_by_test_id('255:944').click()
    expect(page.get_by_test_id('frame-230:1402')).to_be_visible()
    response = inserted.value
    assert response.ok
    report_id = response.json()['id']
    root = urlsplit(response.url)
    assert root.hostname in ('localhost', '127.0.0.1', '::1')
    api = root._replace(path='/api/', query='', fragment='').geturl()
    headers = response.request.all_headers()
    rows = page.request.get(api + 'reports', headers={'authorization': headers['authorization']})
    assert rows.ok
    saved, = [row for row in rows.json() if row['id'] == report_id]
    assert saved['category'] == 'animal' and saved['title'] == saved['details']['species'] == 'Blue whale'
    assert saved['location'] == coordinates and saved['share_map_pin'] is False
    assert saved['details']['observation'] == note and saved['details']['observedAt']
    public = page.request.get(api + 'map/pins')
    assert public.ok and all(row['id'] != report_id for row in public.json())


def fieldwork(browser, url, width, capture=None):
    ctx = browser.new_context(viewport={'width': width, 'height': 896 if width == 414 else 690}, has_touch=True)
    page = ctx.new_page()
    page.set_default_timeout(18000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    screen = lambda frame: expect(page.get_by_test_id('frame-' + frame)).to_be_visible()
    tap = lambda node: page.get_by_test_id(node).click()
    button = lambda name: page.get_by_role('button', name=name, exact=True)
    def goto(frame):
        page.goto(url + '/?frame=' + frame.replace(':', '-'), wait_until='domcontentloaded')

    def snap(name):
        if capture:
            page.screenshot(path=capture / f'{width}-{name}.png')

    def attach(control, file):
        with page.expect_file_chooser() as prompt:
            control.click()
        prompt.value.set_files(ROOT / 'assets' / 'community' / file)

    try:
        goto('666:4366')
        page.get_by_test_id('auth-email').fill(os.environ['QA_EMAIL'])
        page.get_by_test_id('auth-email').press('Enter')
        expect(page.get_by_test_id('auth-password')).to_be_focused()
        page.get_by_test_id('auth-password').fill(os.environ['QA_PASSWORD'])
        page.get_by_test_id('auth-password').press('Enter')
        screen('666:4366')

        goto('230:1093')
        tap('230:2160')
        button('Photo privacy').click()
        expect(page.get_by_text('Your original photos', exact=False)).to_be_visible()
        button('Photo privacy').click()
        snap('camera-empty')
        attach(button('Choose first photo'), 'marine-debris.jpg')
        attach(button('Gallery'), 'cleanup-beach.png')
        expect(page.get_by_text('PHOTOS ATTACHED (2)')).to_be_visible()
        button('Preview photo 1').click()
        button('Remove selected photo').click()
        expect(page.get_by_text('PHOTOS ATTACHED (1)')).to_be_visible()
        snap('camera-selected')
        tap('242:4668')
        page.get_by_label('Address or coordinates').fill('16.0600, 108.2400')
        snap('report-location')
        submit_above_tabs(page, button('Confirm location'))
        tap('242:4827')
        tap('242:4855')
        tap('242:4882')
        tap('242:4927')
        title = 'Shoreline observation ' + secrets.token_hex(4)
        page.get_by_test_id('242:4968').fill(title)
        button('Done editing observation').click()
        expect(page.get_by_test_id('242:4968')).not_to_be_focused()
        button('Choose observation date').click()
        page.locator('input[type=date]').fill('2024-09-21')
        button('Use date').click()
        button('Choose observation time').click()
        page.locator('input[type=time]').fill('08:45')
        button('Use time').click()
        tap('242:4988')
        expect(page.get_by_text('2024-09-21 · 08:45',exact=True)).to_be_visible()
        expect(page.get_by_text('1 photo attached', exact=True)).to_be_visible()
        snap('report-review')
        # Hold the background list read. The receipt must already have the server's
        # short ID and photo, and the tracking control must stay under the user's finger.
        list_reads = []
        def hold_refresh(route):
            if route.request.method == 'GET':
                list_reads.append(route)
            else:
                route.continue_()
        page.route('**/api/reports', hold_refresh)
        with page.expect_response(lambda response: urlsplit(response.url).path == '/api/reports'
                                  and response.request.method == 'POST') as inserted:
            tap('1253:3038')
        screen('230:1402')
        assert inserted.value.ok
        receipt_id = inserted.value.json()['id'][:8].upper()
        expect(page.get_by_text('REPORT ID · ' + receipt_id, exact=True)).to_be_visible()
        receipt_photo = page.get_by_role('img', name='Report evidence', exact=True)
        expect(receipt_photo).to_be_visible()
        track = page.get_by_test_id('250:437')
        initial_y = track.bounding_box()['y']
        assert list_reads, 'The receipt was not checked during a pending refresh'
        with page.expect_response(lambda response: urlsplit(response.url).path == '/api/reports'
                                  and response.request.method == 'GET'):
            for pending in list_reads:
                pending.continue_()
            page.unroute('**/api/reports', hold_refresh)
        page.evaluate('new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))')
        assert abs(track.bounding_box()['y'] - initial_y) <= 1
        tap('250:437')
        screen('1249:216')
        expect(page.get_by_test_id('1249:233')).to_contain_text(receipt_id)
        expect(button('Edit report')).to_be_visible()
        goto('230:1379')
        page.get_by_role('button', name=re.compile(re.escape(title))).click()
        screen('1249:216')
        evidence = page.get_by_role('img', name='Report evidence', exact=True)
        expect(evidence).to_be_visible()
        assert evidence.evaluate('async img => { await img.decode(); return img.naturalWidth > 0; }')
        snap('saved-report')

        button('Edit report').click()
        screen('1253:343')
        expect(page.get_by_test_id('1253:373')).to_have_value(title)
        title = title + ' · East shore'
        page.get_by_test_id('1253:373').fill(title)
        tap('1253:363')
        expect(page.get_by_test_id('1253:383')).to_have_count(0)
        snap('edit-report')
        # Reopen immediately while the list GET is still waiting. Only the
        # response to the successful PATCH can supply the new notes so far.
        list_reads.clear()
        page.route('**/api/reports', hold_refresh)
        tap('1253:384')
        screen('1249:216')
        expect(page.get_by_test_id('1249:233')).to_contain_text(receipt_id)
        button('Edit report').click()
        expect(page.get_by_test_id('1253:373')).to_have_value(title)
        assert list_reads
        for pending in list_reads:
            pending.continue_()
        page.unroute('**/api/reports', hold_refresh)
        screen('1253:343')
        expect(page.get_by_test_id('1253:363')).to_have_attribute('aria-checked', 'true')
        page.get_by_test_id('1253:373').fill('Not saved')
        button('Back').click()
        screen('1249:216')
        expect(page.get_by_test_id('1249:233')).to_contain_text(receipt_id)
        expect(button('Add follow-up evidence')).to_have_count(0)
        goto('292:4022')
        report_row = page.get_by_role('button', name=re.compile(re.escape(title)))
        report_row.click()
        screen('692:816')
        decision = page.get_by_test_id('692:915')
        footer_y = decision.bounding_box()['y']
        coordinates = page.get_by_text('16.06000, 108.24000', exact=True).first
        coordinates.scroll_into_view_if_needed()
        assert abs(decision.bounding_box()['y'] - footer_y) < 2
        gps = coordinates.bounding_box()
        assert gps['y'] + gps['height'] <= footer_y
        page.context.grant_permissions(['clipboard-read', 'clipboard-write'])
        button('Copy').click()
        expect(button('Copied')).to_be_visible()
        assert page.evaluate('navigator.clipboard.readText()') == '16.06000, 108.24000'
        tap('692:915')
        screen('689:426')
        page.get_by_role('radio', name='Unclear photo').click()
        snap('decision-reject')
        swipe_grip(page, 'down')
        expect(page.get_by_test_id('frame-689:426')).to_have_count(0)
        screen('692:816')
        tap('692:915')
        expect(page.get_by_role('radio', name='Unclear photo')).not_to_be_checked()
        button('Cancel').click()
        tap('692:912')
        screen('689:327')
        tap('689:379')
        screen('292:4022')
        # Follow-up evidence becomes available once review starts. Each
        # successful upload clears the draft and keeps the editor open.
        goto('230:1379')
        page.get_by_role('button', name=re.compile(re.escape(title))).click()
        screen('1249:216')
        button('Add follow-up evidence').click()
        screen('1253:427')
        expect(page.get_by_test_id('1253:460')).to_be_disabled()
        attach(page.get_by_test_id('1253:456'), 'marine-debris.jpg')
        expect(page.get_by_test_id('update-preview')).to_be_visible()
        button('Remove selected photo').click()
        expect(page.get_by_test_id('1253:460')).to_be_disabled()
        attach(page.get_by_test_id('1253:456'), 'marine-debris.jpg')
        snap('update-photo')
        tap('1253:460')
        expect(page.get_by_test_id('update-preview')).to_have_count(0)
        expect(page.get_by_text('Photo update', exact=True)).to_be_visible()
        screen('1253:427')
        attach(page.get_by_test_id('1253:456'), 'marine-debris.jpg')
        page.get_by_test_id('1253:459').fill('Second shoreline photograph')
        tap('1253:460')
        expect(page.get_by_test_id('update-preview')).to_have_count(0)
        expect(page.get_by_test_id('1253:459')).to_have_value('')
        goto('292:4022')
        report_row.click()
        expect(page.get_by_text('Second shoreline photograph', exact=True)).to_be_visible()
        expect(page.get_by_role('img', name='Report evidence')).to_have_count(3)

        tap('692:912')
        tap('689:379')
        screen('292:4022')
        goto('230:2075')
        message = page.get_by_role('button', name=re.compile(r'Status: resolved', re.I))
        message.first.click()
        screen('230:2052')
        expect(page.get_by_text(title, exact=True)).to_be_visible()
        snap('report-alert')
        button('Track this report').click()
        screen('1249:216')
        button('View impact').click()
        screen('1253:517')
        expect(page.get_by_text('Before', exact=True)).to_be_visible()
        expect(page.get_by_text('After / update', exact=True)).to_be_visible()
        photos = page.get_by_role('img', name='Report evidence')
        expect(photos).to_have_count(2)
        for photo in photos.all():
            assert photo.evaluate('async img => { await img.decode(); return img.naturalWidth > 0; }')
        urls = [urlsplit(photo.get_attribute('src')).path for photo in photos.all()]
        assert len(set(urls)) == 2
        snap('reviewed-impact')
        button('Report another issue').click()
        screen('230:1093')
        tap('230:2160')
        expect(button('Choose first photo')).to_be_visible()
        button('Back').click()
        screen('230:1093')
        submit_private_sighting(page, snap)

        goto('258:906')
        page.get_by_text('Coast survey practice', exact=True).first.click()
        button('Save and return').click()
        button('View participants').click()
        check_in = button('Check-in')
        existing = button('View certificate')
        certificate = page.get_by_test_id('frame-258:1450')
        expect(certificate.or_(existing).or_(check_in).first).to_be_visible()
        if existing.is_visible():
            existing.click()
        elif check_in.is_visible():
            check_in.click()
            page.get_by_test_id('258:1146').fill(os.environ['QA_EVENT_CODE'])
            submit_above_tabs(page, page.get_by_test_id('258:1139'))
            screen('258:1177')
            snap('checked-in')
            button('View certificate').click()
        screen('258:1450')
        snap('certificate')
        assert not errors, errors
        print(f'{width}pt · report photos, moderation, alerts, private species sighting, member readback and attendance certificate passed.', flush=True)
    except Exception:
        if capture:
            snap('fieldwork-failure')
        raise
    finally:
        ctx.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url')
    parser.add_argument('--chromium')
    parser.add_argument('--capture', type=Path)
    args = parser.parse_args()
    if urlsplit(args.url).hostname not in ('localhost','127.0.0.1','::1'):
        parser.error('Run this check against the disposable local services.')
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=args.chromium, args=['--disable-dev-shm-usage'])
        for width in (414, 320):
            fieldwork(browser, args.url.rstrip('/'), width, args.capture)
        browser.close()

"""Exercise touch sheets, map search and GPS against the real local Expo entry point."""
import argparse
import re
import time

from playwright.sync_api import expect, sync_playwright


def swipe_grip(page, direction, grip_id='sheet-grip'):
    grip = page.get_by_test_id(grip_id)
    # CDP uses screen coordinates. Wait for the sheet's opening animation to settle.
    grip.scroll_into_view_if_needed()
    box = grip.bounding_box()
    x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
    target = max(2, y - 155) if direction == 'up' else min(page.viewport_size['height'] - 2, y + 155)
    client = page.context.new_cdp_session(page)
    try:
        client.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
        for i in range(1, 9):
            client.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x':x,'y':y+(target-y)*i/8}]})
            time.sleep(.012)
        client.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    finally:
        client.detach()


def route_actions(page, language='en'):
    labels = ('Start navigation', 'Share route') if language == 'en' else ('Bắt đầu chỉ đường', 'Chia sẻ lộ trình')
    bounds = []
    dock = page.get_by_test_id('ocean-tab-bar').bounding_box()
    for name in labels:
        button = page.get_by_role('button', name=name, exact=True)
        expect(button).to_be_in_viewport(ratio=1)
        box = button.bounding_box()
        assert box['y'] + box['height'] <= dock['y'], (name, box, dock)
        assert box['height'] >= 44
        bounds.append(box)
    return bounds


def check(browser, url, width):
    ctx=browser.new_context(viewport={'width':width,'height':896 if width==414 else 690},
        has_touch=True, permissions=['geolocation'], geolocation={'latitude':16.06,'longitude':108.24})
    page=ctx.new_page()
    page.set_default_timeout(16000)
    button=lambda label: page.get_by_role('button',name=label,exact=True)
    page.goto(url,wait_until='domcontentloaded')
    page.get_by_test_id('403:2798').click()
    page.get_by_role('radio',name='Published observations').click()
    expect(page.get_by_text('13 mapped locations',exact=True)).to_be_visible()
    page.get_by_test_id('403:2819').click()
    last_month = page.get_by_role('radio', name='Last 30 days', exact=True)
    all_dates = page.get_by_role('radio', name='All dates', exact=True)
    last_month.click()
    expect(last_month).to_be_checked()
    all_dates.click()
    expect(all_dates).to_be_checked()
    expect(last_month).not_to_be_checked()
    cleaned = page.get_by_role('checkbox', name='Cleaned up', exact=True)
    reviewing = page.get_by_role('checkbox', name='In review', exact=True)
    cleaned.click()
    reviewing.click()
    expect(cleaned).to_be_checked()
    expect(reviewing).to_be_checked()
    swipe_grip(page,'down')
    expect(page.get_by_test_id('frame-292:3312')).to_have_count(0)
    page.get_by_test_id('403:2819').click()
    expect(cleaned).not_to_be_checked()
    expect(reviewing).not_to_be_checked()
    button('Close').click()
    button('List view').click()
    # Sorting lives in a dropdown menu; each result card shows its distance and a RESEARCH badge.
    button('Sort results').click()
    page.get_by_role('menuitem',name='Nearest to you',exact=True).click()
    expect(page.get_by_role('menu')).to_have_count(0)
    expect(page.get_by_text('RESEARCH',exact=True)).to_have_count(13)
    nearby=page.get_by_text(re.compile(r'km away$'))
    expect(nearby).to_have_count(13)
    distances=nearby.all_text_contents()
    values=[float(re.search(r'([\d.]+) km',s)[1]) for s in distances]
    assert len(values)==13 and values==sorted(values), values
    page.get_by_role('button',name='Get directions').first.click()
    initial = route_actions(page)
    button('Cycling').click()
    expect(button('Cycling')).to_have_attribute('aria-selected','true')
    button('Swap origin and destination').click()
    expect(page.get_by_role('heading',name='Route to your location')).to_be_visible()
    swipe_grip(page,'down','route-sheet-grip')
    expect(button('Expand route details')).to_be_visible()
    assert route_actions(page) == initial
    button('Expand route details').click()
    expect(button('Collapse route details')).to_be_visible()
    assert route_actions(page) == initial
    page.goto(url+'/?frame=258-426',wait_until='domcontentloaded')
    page.get_by_test_id('258:484').click()
    button('Moderate').click()
    swipe_grip(page,'up')
    expect(page.get_by_test_id('frame-258:516')).to_have_count(0)
    page.get_by_test_id('258:484').click()
    assert button('Moderate').get_attribute('aria-selected')!='true'
    button('Moderate').click()
    page.get_by_role('button',name=re.compile('^Apply')).click()
    expect(page.get_by_test_id('frame-258:516')).to_have_count(0)
    # "Clear filters" only appears when no event matches, which depends on the live data.
    if button('Clear filters').count():
        button('Clear filters').click()
    else:
        page.get_by_test_id('258:484').click()
        button('Reset').click()
        page.get_by_role('button',name=re.compile('^Apply')).click()
        expect(page.get_by_test_id('frame-258:516')).to_have_count(0)
    page.get_by_test_id('258:484').click()
    assert button('Moderate').get_attribute('aria-selected')!='true'
    button('Cancel').click()
    ctx.close()
    print(f'{width}pt · two touch dismissals, draft/cancel/apply/reset, 13 real map locations ordered by distance and directions passed.',flush=True)


def check_vietnamese_route(browser, url):
    page = browser.new_page(locale='vi-VN', viewport={'width': 320, 'height': 690}, has_touch=True)
    try:
        page.goto(url + '/?frame=403-2759', wait_until='domcontentloaded')
        page.get_by_test_id('403:2798').click()
        page.get_by_role('radio', name='Ghi nhận đã công bố').click()
        page.get_by_test_id('403:2792').click()
        page.get_by_role('button', name='Chỉ đường', exact=True).first.click()
        for label in ['Đi bộ', 'Xe máy', 'Ô tô', 'Xe đạp']:
            mode = page.get_by_role('button', name=label, exact=True)
            mode.click()
            expect(mode).to_have_attribute('aria-selected', 'true')
        route_actions(page, 'vi')
        print('Four Vietnamese travel modes open and remain selectable at 320pt.', flush=True)
    finally:
        page.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url')
    parser.add_argument('--chromium')
    args=parser.parse_args()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=args.chromium,args=['--disable-dev-shm-usage'])
        for width in [414,320]:check(browser,args.url.rstrip('/'),width)
        check_vietnamese_route(browser, args.url.rstrip('/'))
        browser.close()

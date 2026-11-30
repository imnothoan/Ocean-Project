"""Read, filter and follow the sourced guides through the mobile application's UI."""
import argparse
from pathlib import Path
import re
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]


def check(browser, url, width, capture):
    context = browser.new_context(viewport={'width': width, 'height': 896 if width == 414 else 690}, has_touch=True)
    page = context.new_page()
    page.set_default_timeout(15000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    button = lambda name: page.get_by_role('button', name=name, exact=True)
    screen = lambda frame: expect(page.get_by_test_id('frame-' + frame)).to_be_visible()

    def topic(name):
        page.get_by_role('button', name=re.compile('^' + name)).click()

    def snap(name):
        if capture:
            page.screenshot(path=capture / f'{width}-{name}.png')

    def follow(control):
        with context.expect_event('request', predicate=lambda r: r.is_navigation_request() and r.url.startswith('https://')) as request:
            control.click()
        target = urlsplit(request.value.url)
        for tab in context.pages:
            if tab != page:
                tab.close()
        return target

    def photo(slug):
        element = page.get_by_test_id('guide-' + slug).locator('img').first
        expect(element).to_be_visible()
        return element.evaluate('async img => { await img.decode(); return img.naturalWidth > 0 && img.currentSrc }')

    try:
        page.goto(url, wait_until='domcontentloaded')
        page.get_by_role('tab', name='Report').click()
        page.get_by_test_id('230:2160').click()
        with page.expect_file_chooser() as selected:
            button('Choose first photo').click()
        selected.value.set_files(ROOT / 'assets/community/marine-debris.jpg')
        expect(page.get_by_text('PHOTOS ATTACHED (1)', exact=True)).to_be_visible()
        button('Back').click()
        page.get_by_role('tab', name='Profile').click()
        page.get_by_test_id('721:360').click()
        screen('244:550')

        search = page.get_by_role('textbox', name='Search topics and guides')
        search.fill('Thalasseus')
        page.get_by_test_id('knowledge-crested-tern').click()
        expect(page.get_by_test_id('details-crested-tern')).to_contain_text('GBIF')
        button('Back').click()
        button('Clear search').click()
        button('See all').click()
        expect(page.get_by_test_id(re.compile('^knowledge-'))).to_have_count(16)
        button('Show featured').click()
        topic('Waste sorting')
        screen('263:2582')
        expect(page.get_by_test_id(re.compile('^guide-'))).to_have_count(6)
        first = page.get_by_test_id('guide-paper').bounding_box()
        second = page.get_by_test_id('guide-pet').bounding_box()
        assert abs(first['y'] - second['y']) < 2 and first['x'] + first['width'] <= second['x']
        snap('waste-grid')
        page.get_by_test_id('guide-paper').click()
        expect(page.get_by_test_id('details-paper')).to_contain_text('Flatten boxes')
        source = follow(button('Source · US EPA'))
        assert source.netloc == 'www.epa.gov' and '/recycle/' in source.path
        page.get_by_role('textbox', name='Search an item').fill('batteries')
        expect(page.get_by_test_id(re.compile('^guide-'))).to_have_count(1)
        button('Clear search').click()
        page.get_by_test_id('guide-pet').click()
        screen('269:124')
        item = page.get_by_role('checkbox', name='Empty the bottle')
        item.click()
        expect(item).to_be_checked()
        recycle = follow(button('Find a recycling point'))
        assert recycle.netloc == 'www.google.com' and 'recycling' in recycle.query
        button('Back').click()
        button('Back').click()

        topic('Species library')
        screen('272:204')
        shots = [photo(slug) for slug in ('green-turtle', 'jellyfish', 'blue-whale', 'crested-tern', 'douc')]
        assert len(set(shots)) == 5 and all(shots)
        snap('wildlife')
        button('Birds').click()
        expect(page.get_by_test_id(re.compile('^guide-'))).to_have_count(1)
        expect(button('Birds')).to_have_attribute('aria-selected', 'true')
        expect(button('Featured · Green sea turtle')).to_have_count(0)
        button('Forest').click()
        page.get_by_test_id('guide-douc').click()
        citation = follow(button('Photo · Charles J. Sharp · CC BY-SA 4.0'))
        assert citation.netloc == 'commons.wikimedia.org' and 'Son_Tra' in citation.path
        button('All').click()
        page.get_by_role('textbox', name='Search species or habitat').fill('turtle')
        page.get_by_test_id('guide-green-turtle').click()
        screen('274:297')
        button('Report a wildlife sighting').click()
        screen('230:1356')
        expect(button('Choose first photo')).to_be_visible()
        expect(page.get_by_text('PHOTOS ATTACHED (1)', exact=True)).to_have_count(0)
        page.get_by_test_id('255:686').click()
        screen('230:2029')
        expect(page.get_by_test_id('255:720')).to_be_visible()
        page.goto(url + '/?frame=244-550', wait_until='domcontentloaded')

        topic('Green living tips')
        button('Travel').click()
        expect(page.get_by_test_id(re.compile('^guide-'))).to_have_count(1)
        page.get_by_test_id('guide-travel').click()
        expect(page.get_by_test_id('details-travel')).to_contain_text('refill')
        button('All').click()
        button('Featured · Carry a reusable bottle').click()
        screen('682:5569')
        expect(page.get_by_text('Bring your own utensils', exact=True)).to_be_visible()
        snap('green-guide')
        assert not errors, errors
    finally:
        context.close()
    print(f'{width}pt · six sorting tiles, five distinct decoded species images, filters, sources, checklist, recycling map and fresh sighting passed.', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url')
    parser.add_argument('--chromium')
    parser.add_argument('--capture', type=Path)
    args = parser.parse_args()
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as driver:
        browser = driver.chromium.launch(executable_path=args.chromium, args=['--disable-dev-shm-usage'])
        for width in (414, 320):
            check(browser, args.url.rstrip('/'), width, args.capture)
        browser.close()

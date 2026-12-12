"""Check account entry, recovery and optional public name on a disposable phone API."""
import argparse
import secrets
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


def check(browser, base, width, locale, capture):
    height = 690 if width == 320 else 896
    ctx = browser.new_context(viewport={'width': width, 'height': height}, locale=locale,
                              has_touch=True, reduced_motion='reduce')
    page = ctx.new_page()
    page.set_default_timeout(15000)
    top, bottom = (44, 34) if width == 414 else (20, 0)
    ctx.new_cdp_session(page).send('Emulation.setSafeAreaInsetsOverride', {
        'insets': {'top': top, 'bottom': bottom, 'left': 0, 'right': 0}})
    target = page.get_by_test_id

    def snap(name):
        if capture:
            page.evaluate('document.fonts.ready')
            page.screenshot(path=capture / f'{locale}-{width}-{name}.png')

    def branding():
        name = target('auth-wordmark')
        expect(name).to_have_text('BlueCitizen')
        page.evaluate('document.fonts.ready')
        box = name.bounding_box()
        back = target('auth-back').bounding_box()
        assert abs(box['x'] + box['width'] / 2 - width / 2) < 1, box
        assert back['y'] + back['height'] < box['y'], (back, box)
        expect(name).to_be_in_viewport(ratio=1)
        if width == 414:
            # The wordmark replaces the old greeting at this height on iPhone 11.
            assert abs(box['y'] + box['height'] / 2 - 197) < 5, box
        assert name.evaluate('el => el.scrollWidth <= el.clientWidth')
        expect(target('auth-submit')).to_have_css('background-color', 'rgb(67, 196, 214)')
        heading = page.get_by_role('heading').first
        expect(heading).to_have_css('color', primary)
        expect(heading).to_be_in_viewport(ratio=1)
        title = heading.bounding_box()
        assert box['y'] + box['height'] < title['y']
        font_size = 'el => parseFloat(getComputedStyle(el).fontSize)'
        assert name.evaluate(font_size) > heading.evaluate(font_size)

    def fields():
        branding()
        expect(target('language-settings')).to_have_count(0)
        expect(target('auth-submit')).to_be_in_viewport(ratio=1)
        switch = target('auth-to-signup').or_(target('auth-to-signin'))
        expect(switch).to_be_in_viewport(ratio=1)
        bounds = switch.bounding_box()
        assert bounds['height'] >= 44 and bounds['y'] + bounds['height'] <= page.viewport_size['height'] - bottom
        for field in ('auth-email', 'auth-password', 'auth-submit'):
            box = target(field).bounding_box()
            assert box['x'] >= 0 and box['width'] + box['x'] <= width and box['height'] >= 44
        face = page.get_by_role('heading').first.evaluate('el => getComputedStyle(el).fontFamily')
        assert 'AfacadFlux' in face, face

    try:
        page.goto(base + '/?frame=666-3592', wait_until='domcontentloaded')
        guest_action = target('666:3961')
        primary = guest_action.evaluate('el => getComputedStyle(el).backgroundColor')
        guest_action.click()
        branding()
        target('auth-back').click()
        expect(guest_action).to_be_visible()
        page.goto(base + '/?frame=666-4366', wait_until='domcontentloaded')
        expect(target('auth-to-signup')).to_be_visible()
        fields()
        snap('signin')
        # Material Page, Primary Buttons. Release outside the button to cancel the press.
        submit = target('auth-submit')
        submit.hover()
        page.mouse.down()
        try:
            expect(submit).to_have_css('background-color', 'rgb(1, 134, 168)')
        finally:
            page.mouse.move(1, 1)
            page.mouse.up()
        expect(submit).to_have_css('background-color', 'rgb(67, 196, 214)')
        if width == 320:
            # Returning from the bottom of a long form must not scroll the next title under the header.
            page.set_viewport_size({'width': width, 'height': 568})
            for switch in ('auth-to-signup', 'auth-to-signin'):
                target(switch).evaluate('el => el.scrollIntoView({block: "end"})')
                target(switch).click()
                fields()
            page.set_viewport_size({'width': width, 'height': height})
        target('auth-email').fill('invalid')
        target('auth-forgot').click()
        branding()
        expect(target('auth-email')).to_have_value('invalid')
        target('auth-submit').click()
        expect(page.get_by_role('alert')).to_be_visible()
        target('auth-email').fill('')
        snap('forgot')
        target('auth-back').click()
        target('auth-to-signup').click()
        fields()
        target('auth-name').fill('Hải An')
        target('auth-name').press('Enter')
        expect(target('auth-email')).to_be_focused()
        target('auth-email').blur()
        snap('signup')
        target('auth-email').fill('invalid')
        target('auth-submit').click()
        expect(page.get_by_role('alert')).to_be_visible()
        snap('error')
        target('auth-email').fill('account-' + secrets.token_hex(6) + '@example.invalid')
        target('auth-email').press('Enter')
        expect(target('auth-password')).to_be_focused()
        password = secrets.token_urlsafe(20)
        target('auth-password').fill(password)
        for kind in ('text', 'password'):
            target('auth-password-toggle').click()
            expect(target('auth-password')).to_have_js_property('type', kind)
            expect(target('auth-password')).to_have_value(password)
        fail_name = width == 320 and locale == 'en-US'
        if fail_name:
            page.route('**/api/profiles/me', lambda r: r.abort() if r.request.method == 'PUT' else r.continue_())
        # Hold the real signup request long enough to inspect the pending state.
        pending = []
        page.route('**/api/auth/signup', lambda route: pending.append(route), times=1)
        submit.click()
        expect(submit).to_be_disabled()
        expect(submit).to_have_css('background-color', 'rgb(165, 224, 242)')
        assert len(pending) == 1
        pending[0].continue_()
        expect(target('frame-666:4366')).to_be_visible()
        if fail_name:
            expect(page.get_by_text('Account created. You can add your display name in Edit profile.')).to_be_visible()
        else:
            expect(target('666:4384')).to_have_value('Hải An')
            target('666:4369').click()
            target('918:536').click()
            guide = target('frame-map-guide')
            expect(guide).to_be_visible()
            snap('guide')
            target('map-guide-skip').click()
            expect(guide).to_have_count(0)
            target('403:2844').click()
            target('918:536').click()
            expect(guide).to_have_count(0)
            target('map-guide-open').click()
            target('map-guide-report').click()
            expect(target('frame-230:1093')).to_be_visible()
            snap('report-choice')
            target('230:4439').click()
            expect(guide).to_have_count(0)
            page.goto(base + '/?frame=666-4366', wait_until='domcontentloaded')
            expect(target('666:4384')).to_have_value('Hải An')
        print(f'{width}pt {locale} · field focus, recovery, visibility, account creation and ' +
              ('profile write failure' if fail_name else 'name readback') + ' passed.', flush=True)
    finally:
        ctx.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url')
    parser.add_argument('--chromium')
    parser.add_argument('--capture', type=Path)
    args = parser.parse_args()
    if urlsplit(args.url).hostname not in ('127.0.0.1', 'localhost'):
        parser.error('Use the isolated phone environment.')
    if args.capture:
        args.capture.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium)
        for locale in ('vi-VN', 'en-US'):
            for width in (414, 320):
                check(browser, args.url.rstrip('/'), width, locale, args.capture)
        browser.close()

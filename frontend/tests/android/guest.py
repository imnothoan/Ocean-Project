"""Check Android Expo Go with the public read-only map, event filter, and field guides."""
import argparse
import json
import os
from pathlib import Path
import re
import shlex
import subprocess
import time
from urllib.parse import urlsplit
import urllib.request
import xml.etree.ElementTree as ET

APP = 'host.exp.exponent'
BASE = 'http://127.0.0.1:8081'
EXPO = 'exp://127.0.0.1:8081'
START = '?__expo_disable_onboarding=1&__expo_disable_auto_launch=1&__expo_disable_fab=1'


def adb(*args, check=True):
    return subprocess.run(['adb', *args], capture_output=True, check=check, timeout=75).stdout


def open_project(path=''):
    adb('shell', 'am', 'start', '-W', '-a', 'android.intent.action.VIEW', '-d', shlex.quote(EXPO + '/' + path), APP)


def bounds(node):
    return tuple(map(int, re.findall(r'-?\d+', node.attrib['bounds'])))

def center(node):
    x1, y1, x2, y2 = bounds(node)
    return str((x1 + x2) // 2), str((y1 + y2) // 2)


def hierarchy():
    result = adb('exec-out', 'uiautomator', 'dump', '/dev/tty', check=False)
    start, end = result.find(b'<?xml'), result.rfind(b'</hierarchy>') + len(b'</hierarchy>')
    if start < 0 or end <= start:
        return None
    try:
        return ET.fromstring(result[start:end])
    except ET.ParseError:
        return None


def matches(node, value):
    return value in (node.get('text'), node.get('content-desc'),
                     node.get('resource-id', '').rsplit('/', 1)[-1])


def dismiss_expo_menu(tree):
    nodes = [n for n in tree.iter('node') if n.get('package') == APP]
    if not (any(n.get('text', '').startswith('SDK version:') for n in nodes)
            and any(matches(n, 'Open React Native dev menu') for n in nodes)):
        return False
    parents = {child: parent for parent in tree.iter() for child in parent}
    close = next((n for n in nodes if matches(n, 'Close')), None)
    while close is not None and close.get('clickable') != 'true':
        close = parents.get(close)
    if close is None:
        return False
    adb('shell', 'input', 'tap', *center(close))
    return True


def find(value, timeout=45, tap=False, startup=False, reveal=False):
    until = time.monotonic() + timeout
    scrolls = 0
    while time.monotonic() < until:
        tree = hierarchy()
        if tree is None:
            time.sleep(.5)
            continue
        nodes = list(tree.iter('node'))
        if startup and any(n.get('package') == 'android' and matches(n, "Pixel Launcher isn't responding") for n in nodes):
            close = next((n for n in nodes if n.get('package') == 'android' and matches(n, 'Close app')), None)
            if close is not None:
                adb('shell', 'input', 'tap', *center(close))
                open_project(START)
                continue
        if dismiss_expo_menu(tree):
            time.sleep(.5)
            continue
        area = next((n for n in nodes if n.get('scrollable') == 'true'
                     and 'Horizontal' not in n.get('class', '')), None)
        match = next((n for n in nodes if matches(n, value)), None)
        if reveal and match is not None and area is not None:
            # Android can expose the absolute bounds of an offscreen child over a fixed tab.
            _, top, _, bottom = bounds(area)
            dock = next((n for n in nodes if matches(n, 'ocean-tab-bar')), None)
            if dock is not None:
                bottom = min(bottom, bounds(dock)[1])
            left, y1, right, y2 = bounds(match)
            if right <= left or y2 <= y1 or not top + 8 < (y1 + y2) // 2 < bottom - 8:
                match = None
        if match is not None:
            if tap:
                adb('shell', 'input', 'tap', *center(match))
            return match
        if startup:
            prompt = next((n for n in nodes if n.get('clickable') == 'true' and
                          any(matches(n, label) for label in ('Got it', 'Got It', 'GOT IT', 'While using the app'))), None)
            if prompt is not None:
                adb('shell', 'input', 'tap', *center(prompt))
        elif reveal and scrolls < 7:
            if area is not None:
                x1, y1, x2, y2 = map(int, re.findall(r'\d+', area.get('bounds')))
                x = str((x1 + x2) // 2)
                adb('shell', 'input', 'swipe', x, str(y1 + (y2-y1)*3//4), x, str(y1 + (y2-y1)//3), '280')
                scrolls += 1
        time.sleep(.4)
    raise RuntimeError('Android did not expose ' + repr(value))


def swipe_filter_up():
    tree = hierarchy()
    grip = next((n for n in tree.iter('node') if matches(n, 'sheet-grip')), None) if tree is not None else None
    if grip is not None:
        x, y = map(int, center(grip))
    else:
        # The grab area is the last 42dp of the top sheet, immediately below its footer.
        cancel = find('Cancel')
        x1, y1, x2, y2 = map(int, re.findall(r'\d+', cancel.get('bounds')))
        display = adb('shell', 'wm', 'density').decode()
        density = int(re.findall(r'\d+', display)[-1]) / 160
        x, y = (x1+x2)//2, y2 + round(22*density)
    adb('shell', 'input', 'swipe', str(x), str(y), str(x), str(max(4, y//3)), '240')


def capture(directory, name):
    (directory / (name + '.png')).write_bytes(adb('exec-out', 'screencap', '-p'))
    tree = hierarchy()
    if tree is not None:
        ET.ElementTree(tree).write(directory / (name + '.xml'), encoding='utf-8')


def run(apk, directory):
    directory.mkdir(parents=True, exist_ok=True)
    env = {**os.environ, 'CI': '1', 'EXPO_NO_TELEMETRY': '1', 'EXPO_OFFLINE': '1', 'RAYON_NUM_THREADS': '2'}
    with (directory / 'metro.log').open('w') as log:
        metro = subprocess.Popen(['node_modules/.bin/expo', 'start', '--go', '--localhost', '--port', '8081',
                                  '--no-dev', '--minify', '--max-workers', '2'], stdout=log, stderr=log, env=env)
        try:
            adb('install', '-r', str(apk))
            adb('reverse', 'tcp:8081', 'tcp:8081')
            api_port = urlsplit(env['EXPO_PUBLIC_API_URL']).port
            adb('reverse', f'tcp:{api_port}', f'tcp:{api_port}')
            deadline = time.monotonic() + 120
            manifest = None
            while time.monotonic() < deadline and metro.poll() is None:
                try:
                    req = urllib.request.Request(BASE, headers={'accept': 'application/expo+json', 'Expo-Platform': 'android'})
                    with urllib.request.urlopen(req, timeout=4) as response:
                        manifest = json.load(response)
                    break
                except (OSError, ValueError):
                    time.sleep(1)
            if not manifest:
                raise RuntimeError('Metro did not serve the Android manifest')
            with urllib.request.urlopen(manifest['launchAsset']['url'], timeout=300) as response:
                while response.read(256 * 1024):
                    pass
            open_project(START)
            find('Filter', timeout=145, startup=True)
            # Map tiles and marker images load independently of the Filter button.
            deadline = time.monotonic() + 30
            while True:
                capture(directory, 'map')
                result = subprocess.run(
                    ['node', 'tests/mapPinCapture.cjs', str(directory / 'map.png'), '--require-basemap'],
                    capture_output=True,
                )
                if result.returncode == 0:
                    print(result.stdout.decode().strip(), flush=True)
                    break
                if time.monotonic() >= deadline:
                    raise RuntimeError(result.stderr.decode())
                time.sleep(1)
            find('Search map', tap=True)
            find('Search locations or activities', tap=True)
            # Beach names also match live events. Only research pins have a source.
            adb('shell', 'input', 'text', 'sediment%sstudy')
            adb('shell', 'input', 'keyevent', 'KEYCODE_ENTER')
            find('frame-403:2866')
            find('View details', tap=True, reveal=True)
            find('Open source', reveal=True)
            capture(directory, 'sampling-site')
            find('Directions', tap=True)
            # Navigation and sharing stay above the dock, outside the scrollable map details.
            start = find('Start navigation')
            share = find('Share route')
            dock_top = bounds(find('ocean-tab-bar'))[1]
            density = int(re.findall(r'\d+', adb('shell', 'wm', 'density').decode())[-1]) / 160
            for node in (start, share):
                left, top, right, bottom = bounds(node)
                assert bottom <= dock_top and min(right - left, bottom - top) >= 44 * density - 1, (
                    node.get('content-desc'), bounds(node), dock_top, density
                )
            capture(directory, 'directions')
            open_project('--/frame/403-2759')
            find('Events', tap=True)
            find('258:484', tap=True)
            find('Moderate', tap=True)
            capture(directory, 'event-filters')
            swipe_filter_up()
            find('258:484', tap=True)
            assert find('Moderate').get('selected') != 'true', 'Dismissed filter was retained'
            find('Cancel', tap=True)
            find('258:484')
            capture(directory, 'events')
            find('Profile', tap=True)
            find('frame-666:3592')
            find('language-settings', tap=True, reveal=True)
            find('language-vi', tap=True)
            find('Ngôn ngữ ứng dụng')
            capture(directory, 'language-settings-vi')
            find('Đóng', tap=True)
            find('Sửa hồ sơ')
            capture(directory, 'guest-profile-vi')
            find('Sửa hồ sơ', tap=True)
            find('auth-to-signup')
            capture(directory, 'sign-in-vi')
            find('auth-to-signup', tap=True)
            find('auth-name')
            capture(directory, 'sign-up-vi')
            find('auth-back', tap=True)
            find('auth-to-signup')
            find('auth-back', tap=True)
            find('frame-666:3592')
            find('Sự kiện', tap=True)
            find('258:484', tap=True)
            find('Trung bình', tap=True)
            find('Bộ lọc sự kiện')
            capture(directory, 'event-filters-vi')
            find('Hủy', tap=True)
            find('Hồ sơ', tap=True)
            find('language-settings', tap=True)
            find('language-en', tap=True)
            find('Close', tap=True)
            find('Browse guides', tap=True, reveal=True)
            find('frame-244:550')
            find('Species library', tap=True)
            find('Forest', tap=True)
            find('Red-shanked douc', tap=True)
            find('Source · GBIF', reveal=True)
            capture(directory, 'wildlife')
            adb('shell', 'input', 'keyevent', 'KEYCODE_BACK')
            find('Waste sorting', tap=True)
            find('Plastic bottle', tap=True)
            find('Before recycling', reveal=True)
            capture(directory, 'recycling')
            print('Android Expo Go opened a published map pin, its route, event filters and two sourced guides.', flush=True)
        except Exception:
            capture(directory, 'failure')
            raise
        finally:
            metro.terminate()
            try:
                metro.wait(timeout=8)
            except subprocess.TimeoutExpired:
                metro.kill()
                metro.wait()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk', type=Path)
    parser.add_argument('directory', type=Path)
    args = parser.parse_args()
    run(args.apk, args.directory)

"""Check Android Expo Go with the public read-only map, event filter, and field guides."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
import urllib.request
import xml.etree.ElementTree as ET

APP = 'host.exp.exponent'
BASE = 'http://127.0.0.1:8081'
EXPO = 'exp://127.0.0.1:8081'


def adb(*args, check=True):
    return subprocess.run(['adb', *args], capture_output=True, check=check, timeout=75).stdout


def open_project(path=''):
    adb('shell', 'am', 'start', '-W', '-a', 'android.intent.action.VIEW', '-d', EXPO + '/' + path, APP)


def center(node):
    x1, y1, x2, y2 = map(int, re.findall(r'\d+', node.attrib['bounds']))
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


def find(value, timeout=45, tap=False):
    until = time.monotonic() + timeout
    while time.monotonic() < until:
        tree = hierarchy()
        if tree is None:
            time.sleep(1)
            continue
        candidates = []
        for node in tree.iter('node'):
            attrs = node.attrib
            labels = [attrs.get('text', ''), attrs.get('content-desc', ''), attrs.get('resource-id', '').split('/').pop()]
            if value in labels:
                if tap:
                    adb('shell', 'input', 'tap', *center(node))
                return
            # Expo Go itself or Android can ask once when a new client opens a project.
            if any(label in ('Got it', 'Got It', 'GOT IT', 'Continue', 'Allow', 'While using the app') for label in labels):
                if attrs.get('clickable') == 'true':
                    candidates.append(node)
        if candidates:
            adb('shell', 'input', 'tap', *center(candidates[0]))
        time.sleep(.4)
    raise RuntimeError('Android did not expose ' + repr(value))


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
            open_project('?__expo_disable_onboarding=1')
            find('Filter', timeout=145)
            capture(directory, 'map')
            open_project('--/frame/258-426')
            find('Event filters', tap=True)
            find('Moderate', tap=True)
            find('Cancel', tap=True)
            find('Event filters')
            capture(directory, 'events')
            open_project('--/frame/272-204')
            find('Forest', tap=True)
            find('Red-shanked douc', tap=True)
            find('Source · GBIF')
            capture(directory, 'wildlife')
            open_project('--/frame/263-2582')
            find('Plastic bottle', tap=True)
            find('Plastic bottle')
            capture(directory, 'recycling')
            print('Android Expo Go opened the coastal map, cancelled the event filter and read two published guides.', flush=True)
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

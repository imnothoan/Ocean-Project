"""Measure the floating tab bar across a real Expo Go screen recording."""
import subprocess
import sys
from pathlib import Path

WIDTH, HEIGHT = 207, 448

def near(image, index, color, tolerance=22):
    return all(abs(image[index + k] - value) <= tolerance for k, value in enumerate(color))

def bar_bottom(image):
    last = None
    for y in range(370, HEIGHT):
        # The original Figma dark selection or light-blue pill occupies most of a horizontal strip.
        hits = sum(1 for x in range(18, WIDTH - 18, 2)
                   if any(near(image, (y * WIDTH + x) * 3, color)
                          for color in ((165, 224, 242), (1, 134, 168))))
        if hits >= 42:
            last = y
    return last

def measure(video):
    command = ['ffmpeg', '-loglevel', 'error', '-threads', '2', '-i', str(video),
               '-vf', f'fps=12,scale={WIDTH}:{HEIGHT}', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-']
    positions = []
    first = None
    blank = 0
    with subprocess.Popen(command, stdout=subprocess.PIPE) as process:
        for index in range(2400):
            pixels = process.stdout.read(WIDTH * HEIGHT * 3)
            if not pixels:
                break
            y = bar_bottom(pixels)
            if y is None and first is None:
                continue
            if first is None:
                first = index
            positions.append(y)
            # Text, map tiles and pictures all contain dark pixels. A blank page has none.
            ink = sum(1 for yy in range(29, 345, 3) for x in range(8, WIDTH-8, 3)
                      if max(pixels[(yy*WIDTH+x)*3:(yy*WIDTH+x)*3+3]) < 180)
            if ink < 10:
                blank += 1
    assert len(positions) >= 24, 'Insufficient tab-switch recording'
    assert None not in positions, 'The navigation pill disappeared during a tab switch'
    gaps = [(HEIGHT - y - 1) * 2 for y in positions]
    assert min(gaps) >= 32 and max(gaps) - min(gaps) <= 4, f'Bottom gap in points: {min(gaps)}–{max(gaps)}'
    assert not blank, f'{blank} video samples showed a blank content area'
    print(f'{len(gaps)} video samples at 12 fps: bottom gap {min(gaps)}–{max(gaps)} pt across five tabs, {blank} blank content samples.')

if __name__ == '__main__':
    measure(Path(sys.argv[1]))

"""Check that two reports at the same coordinates leave the map around the pin visible."""
import subprocess
import sys
from pathlib import Path

root = Path(sys.argv[1])
capture = next(root.rglob('311-1093.png'))
# The map viewport in the 414 x 896 pt iPhone capture is below the three filter rows.
pixels = subprocess.check_output([
    'ffmpeg', '-loglevel', 'error', '-threads', '1', '-i', str(capture),
    '-vf', 'scale=276:597,crop=220:160:27:150', '-frames:v', '1',
    '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-',
])
colors = zip(pixels[::3], pixels[1::3], pixels[2::3])
heat = sum(r > 130 and r > g + 45 and g > b + 8 for r, g, b in colors)
share = heat / (220 * 160)
assert len(pixels) == 220 * 160 * 3 and share < 0.65, f'Density colors cover {share:.1%} of the map'
print(f'Density colors cover {share:.1%} of the measured map area; streets around the coincident reports remain visible.')

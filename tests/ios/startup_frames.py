"""Extract the five Figma logo states from frames actually encoded by the iOS recorder."""
import statistics
import subprocess
import sys
from pathlib import Path

width, height = 104, 224
ids = ('949-246', '949-253', '949-260', '949-267', '949-276')
# Interior regions of the ellipse, raised logo, centered logo, left logo and wordmark.
regions = ((26, 121, 77, 129), (43, 69, 63, 88), (46, 107, 60, 118),
           (13, 107, 25, 118), (60, 107, 86, 117))


def state(frame):
    bg = frame[(32 * width + 5)*3:(32 * width + 5)*3 + 3]
    if any(abs(a-b)>19 for a,b in zip(bg, (165,224,242))):
        return None
    def coverage(box):
        x1,y1,x2,y2=box
        hit=0
        for y in range(y1,y2):
            for x in range(x1,x2):
                j=(y*width+x)*3
                if max(abs(frame[j+k]-bg[k]) for k in range(3))>27:
                    hit+=1
        return hit / ((x2-x1)*(y2-y1))
    ellipse, raised, center, left, word=map(coverage, regions)
    if ellipse>0.84: return 0
    if raised>0.56: return 1
    if left>0.48: return 4 if word>0.17 else 3
    if center>0.45: return 2
    return None


def capture(video, directory):
    directory.mkdir(parents=True, exist_ok=True)
    # simctl records variable frame intervals. Constant-fps resampling can drop an
    # entire pose, even though it is present in the source recording.
    timestamps = subprocess.check_output([
        'ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
        'frame=best_effort_timestamp_time', '-of', 'csv=p=0', str(video),
    ], text=True).splitlines()
    base = ['ffmpeg', '-loglevel', 'error', '-threads', '2', '-i', str(video)]
    candidates = [[] for _ in ids]
    last = -1
    command = base + ['-vf', f'scale={width}:{height}', '-fps_mode', 'passthrough',
                      '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
    with subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL) as process:
        for index, stamp in enumerate(timestamps):
            if float(stamp.split(',')[0]) > 180: break
            frame = process.stdout.read(width * height * 3)
            if len(frame) != width * height * 3: break
            kind = state(frame)
            if kind is not None and kind >= last:
                candidates[kind].append(index)
                last = kind
            if last == 4 and kind is None: break
        process.terminate()
    for name, indices in zip(ids, candidates):
        if not indices: continue
        chosen = statistics.median_low(indices)
        subprocess.run(base + ['-vf', f'select=eq(n\\,{chosen})', '-fps_mode', 'passthrough',
                               '-frames:v', '1', '-y', str(directory/(name+'.png'))], check=True)
        # simctl can write discontinuous timestamps. The decoded frame index also locates the exact PNG.
        print(f'{name} visible in decoded video frame {chosen}')
    missing = [name for name, indices in zip(ids, candidates) if not indices]
    if missing: raise SystemExit('Logo states without video evidence: ' + ', '.join(missing))


if __name__ == '__main__':
    capture(Path(sys.argv[1]), Path(sys.argv[2]))

"""Extract the five visible Figma logo states from the actual simulator recording."""
import statistics
import subprocess
import sys
from pathlib import Path

width, height, fps = 104, 224, 30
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


def capture(video,directory):
    directory.mkdir(parents=True,exist_ok=True)
    base=['ffmpeg','-loglevel','error','-threads','2','-i',str(video)]
    candidates=[[] for _ in ids]
    last=-1
    with subprocess.Popen(base+['-vf',f'fps={fps},scale={width}:{height}', '-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL) as process:
        for index in range(180*fps):
            frame=process.stdout.read(width*height*3)
            if len(frame)!=width*height*3: break
            kind=state(frame)
            if kind is not None and kind>=last:
                candidates[kind].append(index)
                last=kind
            if len(candidates[-1])>=7: break
        process.terminate()
    for name,frames in zip(ids,candidates):
        if not frames: continue
        chosen=int(statistics.median_low(frames))
        subprocess.run(base+['-vf',f"fps={fps},select=eq(n\\,{chosen})",'-frames:v','1','-y',str(directory/(name+'.png'))],check=True)
        print(f'{name} visible at {chosen/fps:.2f} seconds')
    missing=[name for name,frames in zip(ids,candidates) if not frames]
    if missing:raise SystemExit('Logo states without video evidence: '+', '.join(missing))


if __name__=='__main__':
    capture(Path(sys.argv[1]),Path(sys.argv[2]))

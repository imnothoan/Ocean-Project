"""Index screenshots from the observed simulator run, retaining how each frame was reached."""
import csv
import struct
import sys
from pathlib import Path
from xml.etree import ElementTree
from sweep import batches, frames, receipts

repo = Path(__file__).resolve().parents[2]
root = Path(sys.argv[1]).resolve()
captures = list(root.rglob('*.png'))
by_test = {case.get('name'):case.get('status') for case in ElementTree.parse(root/'screens.xml').iter('testcase')}
batch_for = {frame: group for group, members in batches.items() for frame in members}
missing = []
with (root/'coverage.csv').open('w', newline='') as output:
    writer = csv.writer(output)
    writer.writerow(('frame','component','capture','observed_via','screen_open_check'))
    for frame,component in frames:
        key=frame.replace(':','-')
        status=by_test.get(key, by_test.get(batch_for.get(frame), ''))
        flow=next((p for p in captures if p.stem=='flow-'+key),None)
        regular=next((p for p in captures if p.stem==key),None)
        path=flow or regular
        how='phone flow' if flow else 'startup video' if component.startswith('AnimatedLogo') else 'frame navigation'
        if path and path.parent.name == 'startup-replay-frames':
            how = 'opening replay video'
        valid=bool(path and path.read_bytes()[:8] == b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',path.read_bytes()[16:24])==(828,1792))
        if frame in receipts:
            valid=valid and bool(flow)
        elif not component.startswith('AnimatedLogo'):
            valid=valid and bool(regular) and status=='SUCCESS'
        if not valid:missing.append(frame)
        writer.writerow((frame,component,str(path.relative_to(root)) if path else '',how if path else '',status))
print(f'{len(frames)-len(missing)}/{len(frames)} frame captures match the iPhone 11 resolution and route checks.')
if missing:raise SystemExit('Missing or unsuccessful frame evidence: '+', '.join(missing))

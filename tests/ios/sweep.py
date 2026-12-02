"""Navigate each registered screen in Expo Go, sharing a Maestro session within each batch."""
import json
import re
import sys
from pathlib import Path

repo = Path(__file__).resolve().parents[2]
frames = re.findall(r'^\s*"(\d+:\d+)": (\w+),?$', (repo/'src/features/design/frames.ts').read_text(), re.M)
# These screens need the result of a successful action. Opening a URL cannot issue a receipt.
receipts = {'1581:1764','1581:1986','230:1402','258:1177','258:1450','1253:517','670:5193'}
routes = [frame for frame, component in frames if not component.startswith('AnimatedLogo') and frame not in receipts]
batches = {f'screens-{i//8+1:02}': routes[i:i+8] for i in range(0, len(routes), 8)}


def generate(destination):
    destination.mkdir(parents=True, exist_ok=True)
    for name, group in batches.items():
        commands = ['appId: host.exp.Exponent', '---']
        for frame in group:
            key = frame.replace(':','-')
            commands.extend([
                '- openLink: "exp://127.0.0.1:8081/--/frame/'+key+'"',
                '- extendedWaitUntil:', '    visible:', '      id: '+json.dumps('frame-'+frame),
                '    timeout: 18000', '- waitForAnimationToEnd', '- takeScreenshot: '+key])
        (destination/(name+'.yaml')).write_text('\n'.join(commands)+'\n')
    print(f'Scheduled native navigation and capture of {len(routes)} screens in {len(batches)} batches.')


if __name__ == '__main__':
    generate(Path(sys.argv[1]))

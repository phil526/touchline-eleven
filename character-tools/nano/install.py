"""Install project-local skills and check pinned sources, without running example scripts."""
import csv
from pathlib import Path
import shutil
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
vendor = root / 'vendor'
pins = {
    'NVlabs/nanolize': '1eabee609a29f047d9212e2050ff4a72708984c3',
    'nanolize/code2video-nano': '701287507fbae9b01802431abd4f904e9cea17bf',
}
if sys.argv[1:] not in (['install'], ['check']):
    sys.exit('Usage: python3 nano/install.py install|check')
install = sys.argv[1] == 'install'


def git(directory, *args):
    return subprocess.check_output(['git', '-C', directory, *args], text=True).strip()


def require(condition, message):
    if not condition:
        sys.exit(message)


for repo, rev in pins.items():
    url = f'https://github.com/{repo}.git'
    base = vendor / repo.split('/')[1]
    if install and not base.exists():
        base.mkdir(parents=True)
        git(base, 'init', '-q')
        git(base, 'remote', 'add', 'origin', url)
    require((base / '.git').is_dir() and git(base, 'remote', 'get-url', 'origin') == url,
            f'Missing or unexpected source at {base}. Check the checkout and run setup-nano.sh.')
    if install:
        if subprocess.run(['git', '-C', base, 'rev-parse', '--verify', '--quiet', 'HEAD'],
                          stdout=subprocess.DEVNULL).returncode:
            git(base, 'fetch', '--depth=1', 'origin', rev)
            git(base, 'checkout', '-q', '--detach', rev)
    require(git(base, 'rev-parse', 'HEAD') == rev and not git(base, 'diff', '--name-only', 'HEAD'),
            f'Unexpected version or edits in {base}. Preserve local work before reinstalling.')
    print(repo, rev[:12])

examples = vendor / 'code2video-nano'
with (examples / 'sources.csv').open(encoding='utf-8-sig', newline='') as file:
    rows = list(csv.reader(file))[1:]
require(len(rows) == 46 and len({r[1] for r in rows}) == 21, 'Unexpected reference library size')
require({(r[0], r[3]) for r in rows} == {(str(i), v) for i in range(1, 24)
        for v in ('no-skill', 'with-skill')}, 'Pair missing from reference library')
for row in rows:
    for filename in row[4:7]:
        require((examples / filename).is_file(), f'Missing example file {filename}')
print('Reference library OK: 21 projects, 23 pairs, 46 versions')

source = vendor / 'nanolize'
skills = {'nano-coding': 'nano-skill', 'nano-code2video': 'nano-code2video/skill'}
payload = {'game-visuals/SKILL.md': (root / 'nano/game-visuals/SKILL.md').read_bytes()}
for name, directory in skills.items():
    for path in git(source, 'ls-files', directory).splitlines():
        relative = Path(path).relative_to(directory)
        if name == 'nano-coding' and str(relative) != 'SKILL.md':
            continue
        data = (source / path).read_bytes()
        if str(relative) == 'SKILL.md':
            header, body = data.decode().split('\n---\n', 1)
            require(f'name: {name}\n' in header, 'Unexpected skill header')
            header = header.split('description:', 1)[0]
            description = ('Optional lean coding techniques for a bounded refactor.' if name == 'nano-coding'
                           else 'Plan and render a standalone procedural film or animation.')
            data = (header + 'description: ' + description +
                    '\ndisable-model-invocation: true\n---\n' + body).encode()
        payload[f'{name}/{relative}'] = data
    payload[f'{name}/agents/openai.yaml'] = b'policy:\n  allow_implicit_invocation: false\n'
    payload[f'{name}/LICENSE'] = (source / 'LICENSE').read_bytes()

for key in ['nano-coding/SKILL.md', 'nano-code2video/SKILL.md',
            'nano-code2video/references/threejs.md', 'nano-code2video/assets/capture.cjs']:
    require(key in payload, 'Missing source ' + key)

for client in ['.agents', '.claude']:
    folder = root / client / 'skills'
    for key, data in payload.items():
        target = folder / key
        require(target.resolve() == target, f'Unexpected link in {target}')
        if install and not target.exists():
            target.parent.mkdir(parents=True, exist_ok=True)
            with target.open('xb') as file:
                file.write(data)
        require(target.is_file() and target.read_bytes() == data,
                f'Missing or modified skill file {target}. No edits overwritten.')
    print(f'{client}/skills OK: nano-code2video, nano-coding, game-visuals')

for tool in ['node', 'npm', 'ffmpeg', 'ffprobe', 'blender', 'chromium']:
    print(tool, shutil.which(tool) or 'not on PATH')

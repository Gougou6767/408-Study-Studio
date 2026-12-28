"""Build the self-contained offline edition from the source used by Pages."""
from pathlib import Path
import argparse
import re
import zipfile

ROOT = Path(__file__).resolve().parents[1]
ZIP = ROOT / 'downloads' / '408-Study-Studio.zip'
HTML = '408-Study-Studio.html'
SKILL = ROOT / '.agents' / 'skills' / '408-study-builder'
SKILL_ZIP = ZIP.with_name(SKILL.name + '.zip')
SKILL_FILES = ('SKILL.md', 'scripts/build.py', 'examples/search.json')


LABS = {repo: f'labs/{repo.lower()}.html'
        for repo in ('Cache-Trace', 'Page-Frames', 'Subnet-Sketch')}


def read_source(name):
    return (ROOT / name).read_text(encoding='utf-8')


def inline(match, read):
    css, js = match.groups()
    tag = 'style' if css else 'script'
    text = read(css or js)
    if '</' + tag in text.lower():
        raise ValueError(f'Unescaped closing tag in {css or js}')
    return f'<{tag}>\n{text}</{tag}>'


def build(read=read_source):
    template = read('index.html')
    page = re.sub(r'<link rel="stylesheet" href="([^"]+)"\s*/?>|<script src="([^"]+)"></script>',
                  lambda match: inline(match, read), template)
    if '<script src=' in page or 'rel="stylesheet"' in page:
        raise ValueError('Missing local resource')
    return page


def verify_package(path, files):
    with zipfile.ZipFile(path) as archive:
        if archive.namelist() != list(files) or any(
                archive.read(name) != data.encode('utf-8') for name, data in files.items()):
            raise SystemExit(f'{path.name} is stale. Run python scripts/package.py')


def write_package(path, files):
    path.parent.mkdir(exist_ok=True)
    with zipfile.ZipFile(path, 'w') as archive:
        for name, payload in files.items():
            info = zipfile.ZipInfo(name)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, payload, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    print(path)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='check archives without modifying them')
    package = verify_package if parser.parse_args().check else write_package
    license_text = (ROOT / 'LICENSE').read_text(encoding='utf-8')
    labs = {name: read_source(name) for name in LABS.values()}
    package(ZIP, {HTML: build(), 'LICENSE': license_text, **labs})
    files = {name: (SKILL / name).read_text(encoding='utf-8') for name in SKILL_FILES}
    files['LICENSE'] = license_text
    package(SKILL_ZIP, {f'{SKILL.name}/{name}': data for name, data in files.items()})

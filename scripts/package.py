"""Build the self-contained offline edition from the source used by Pages."""
from pathlib import Path
import re
import zipfile

ROOT = Path(__file__).resolve().parents[1]
ZIP = ROOT / 'downloads' / '408-Study-Studio.zip'
HTML = '408-Study-Studio.html'


def inline(match):
    css, js = match.groups()
    tag = 'style' if css else 'script'
    text = (ROOT / (css or js)).read_text(encoding='utf-8')
    if '</' + tag in text.lower():
        raise ValueError(f'Unescaped closing tag in {css or js}')
    return f'<{tag}>\n{text}</{tag}>'


def build():
    template = (ROOT / 'index.html').read_text(encoding='utf-8')
    page = re.sub(r'<link rel="stylesheet" href="([^"]+)"\s*/?>|<script src="([^"]+)"></script>',
                  inline, template)
    if '<script src=' in page or 'rel="stylesheet"' in page:
        raise ValueError('Missing local resource')
    return page


if __name__ == '__main__':
    payload = build()
    ZIP.parent.mkdir(exist_ok=True)
    info = zipfile.ZipInfo(HTML)
    info.create_system = 3
    with zipfile.ZipFile(ZIP, 'w') as archive:
        archive.writestr(info, payload, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    print(ZIP)

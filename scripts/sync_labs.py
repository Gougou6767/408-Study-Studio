"""Bundle reviewed companion projects from adjacent Git checkouts for Pages."""
from pathlib import Path
import subprocess

from package import ROOT, LABS, build


def read_commit(repo, revision='HEAD'):
    def git(*args):
        return subprocess.check_output(['git', '-C', ROOT.parent / repo, *args]).decode('utf-8')

    sha = git('rev-parse', '--verify', revision + '^{commit}').strip()
    if git('show', sha + ':LICENSE').strip() != (ROOT / 'LICENSE').read_text(encoding='utf-8').strip():
        raise ValueError(f'Review the license in {repo} before distributing')
    page = build(lambda name: git('show', f'{sha}:{name}'))
    if '<script src' in page or '<link rel="stylesheet"' in page:
        raise ValueError(f'Check the dependencies of {repo}')
    source = f'https://github.com/Gougou6767/{repo}/tree/{sha}'
    return page.replace('<!doctype html>', f'<!doctype html>\n<!-- Built by scripts/sync_labs.py from {source} -->')


if __name__ == '__main__':
    (ROOT / 'labs').mkdir(exist_ok=True)
    for name, path in LABS.items():
        (ROOT / path).write_text(read_commit(name), encoding='utf-8')
        print(path)

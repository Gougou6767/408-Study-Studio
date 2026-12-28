"""Use the newest dated changelog entry, requiring a matching release tag."""
import os
import re
from package import ROOT

log = (ROOT / 'CHANGELOG.md').read_text(encoding='utf-8')
entries = re.split(r'^## (v\d+\.\d+\.\d+) · \d{4}-\d{2}-\d{2}\s*$', log, flags=re.M)
if len(entries) < 3:
    raise SystemExit('Add a dated release entry to CHANGELOG.md')
version, notes = entries[1:3]
if os.getenv('GITHUB_REF_TYPE') == 'tag' and os.environ['GITHUB_REF_NAME'] != version:
    raise SystemExit(f'Tag must match the newest changelog entry ({version})')
print('[在线体验](https://gougou6767.github.io/408-Study-Studio/) · '
      f'[安装说明](https://github.com/Gougou6767/408-Study-Studio/blob/{version}/README.md#skill-安装)\n')
print(notes.strip())
print('\n### 下载\n')
print('- `408-Study-Studio.zip` 包含主站与三个实验。完整解压后打开 `408-Study-Studio.html`。')
print('- `408-study-builder.zip` 是可选的 Agent Skill，包含生成脚本和示例数据。')
print('- `SHA256SUMS` 可用于校验两个 ZIP。切换版本前建议先导出进度。')

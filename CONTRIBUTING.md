# 参与 408 研习室

欢迎纠错、提出新题、改进推演过程或测试手机体验。参与讨论前请阅读[社区行为准则](CODE_OF_CONDUCT.md)。

## 先选一个入口

- [报告问题](https://github.com/Gougou6767/408-Study-Studio/issues/new?template=bug.yml) 时附上页面、版本、设备和最短复现步骤。涉及存档问题请用虚构数据，勿公开真实进度、姓名、学校或恢复码。
- [建议新题](https://github.com/Gougou6767/408-Study-Studio/issues/new?template=question.yml) 时写明条件、答案、推导和易错点。请提交原创或有权以 MIT 许可发布的内容，注明参考依据。自编练习请勿标为历年真题。
- 提交代码时从 `main` 新建分支。一个拉取请求尽量只解决一个问题，说明修改原因和验证结果。界面变化可附手机和桌面截图。

## 修改题库

数据结构题库在 [knowledge/data-structures.js](knowledge/data-structures.js)。沿用现有条目的字段，新增题使用未占用的永久 ID。旧 ID 关联学习进度，调整顺序或章节时保留 ID。写清下标起点、区间开闭、遍历次序和单位。单选题必须只有一个正确项。代码题说明边界与复杂度。

内容数量变化时同步更新 README 和 [scripts/check.py](scripts/check.py) 中的数量预期。新增变式需检查首次作答、重做以及错题入口。

## 本地验证

直接打开 `index.html` 即可预览。打包仅需 Python 3.9+ 标准库，浏览器回归建议用 Python 3.12 和独立虚拟环境。

```bash
python -m pip install -r scripts/requirements.txt
python -m playwright install --only-shell chromium
python scripts/package.py
python scripts/package.py --check
python scripts/check.py
```

Linux 若缺浏览器依赖，可用 `python -m playwright install --with-deps --only-shell chromium`。也可通过 `CHROME_BIN` 指定支持本地文件的 Chrome。请保留断网、窄屏、跨标签页、旧存档及导入撤销的覆盖。

主站、专题实验或 Skill 源文件变化后，一并提交 `downloads/` 中重建的 ZIP。`--check` 比对包内路径与实际内容，避免只更新源文件。Skill 示例位于 [.agents/skills/408-study-builder/examples/](.agents/skills/408-study-builder/examples/)。

## 同步三个实验

实验源码分别在 [Cache-Trace](https://github.com/Gougou6767/Cache-Trace)、[Page-Frames](https://github.com/Gougou6767/Page-Frames)、[Subnet-Sketch](https://github.com/Gougou6767/Subnet-Sketch)。只修改主站无需克隆它们。

1. 修改实验时，在相应项目用 Node.js 20+ 运行 `node --test model.test.cjs`，核对自测题参数与推演结果。
2. 更新主站演示时，将三个项目克隆到主仓库的同级目录，分别切到已核对的提交。在本仓库运行 `python scripts/sync_labs.py`。脚本读取各仓库的 `HEAD`，忽略未提交文件，生成的 HTML 首部注明来源提交。
3. 检查 `labs/` 差异，重新打包并回归。若调整了题序或答案，核对 `lab_checks` 的预期。提交生成页与 ZIP。不要直接修改生成页。

## 发布版本

推送到 `main` 和提交拉取请求会触发 [GitHub Actions](.github/workflows/ci.yml)。维护者发布新版本时，先在 CHANGELOG 顶部添加 `## v主.次.补丁 · YYYY-MM-DD`，同步 README 的最近更新。等目标提交的检查通过，再给同一提交打新标签并推送，例如下一版可用 `git tag -a v0.2.1 -m "408 研习室 v0.2.1" <已验证提交>` 和 `git push origin v0.2.1`。

标签必须与更新记录的最新版本一致。工作流会重新测试，从同一次运行取出两个安装包并验证校验和，再创建 Release。完成后检查 [最新发布页](https://github.com/Gougou6767/408-Study-Studio/releases/latest) 的附件和在线入口。已发布标签保持不变。下载附件后，在同一目录运行 `sha256sum -c SHA256SUMS`，macOS 可用 `shasum -a 256 -c SHA256SUMS`。

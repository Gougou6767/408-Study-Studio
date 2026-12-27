# 408 研习室 · 408 Study Studio

**[在线体验](https://gougou6767.github.io/408-Study-Studio/)　｜　[离线下载](https://raw.githubusercontent.com/Gougou6767/408-Study-Studio/refs/heads/main/downloads/408-Study-Studio.zip)　｜　[Skill 安装](#skill-安装)**

一组背三张，遮住答案默写，再按记忆情况安排下次复习。当前聚焦考研 408 **数据结构**，包含 7 章、129 张考点卡、45 道原创练习和 13 种算法演示。无需注册。

![研习室首页，左侧是章节进度，右侧可设定计划和打开算法演示](https://raw.githubusercontent.com/Gougou6767/408-Study-Studio/refs/tags/v0.1.0/downloads/overview.png)

## 试试失配回退

在「算法演示」选择「查找 → KMP 串匹配」。先看 next 数组怎样构造，再播放匹配过程。遇到失配，动画会停下来，请选出 j 的新位置。下方「KMP 专练」包含填数组、算回退位置和连续失配三题。部分题有换条件再练入口，重做不会改写首次作答统计。

## 试一组二叉树练习

1. 在「总览」点「树与二叉树」，读完三张卡后进入乱序默写。核对答案后选择「忘了」「模糊」「记得」或「秒答」。
2. 在「算法演示」切换先序、中序和后序，逐步观察同一棵树的输出顺序。
3. 回到「总览」，点该章右侧的「练习」。选择、计算和常用代码写法自动核对，其他填空可对照答案自评，算法设计题提供参考实现与复杂度分析，供自行评分。
4. 在「错题本」查看待订正项目。新卡目标可以按截止日期分配，到期复习另算。记忆曲线分别显示首次自评、到期复测和专项首次正确率。预测曲线为模型估计，不能预测考试成绩。

## 离线使用

[下载离线包](https://raw.githubusercontent.com/Gougou6767/408-Study-Studio/refs/heads/main/downloads/408-Study-Studio.zip)，解压后用浏览器打开 `408-Study-Studio.html`。整套练习只需要这一个文件。

学习进度保存在当前浏览器。在线版、离线文件和不同设备可能使用不同存储空间。切换前打开「进度与存档」，先导出 JSON，再到目标页面导入。兼容旧版 DS408 的 JSON 和 BM2 恢复码。导入会替换现有进度，可以在「进度与存档」恢复导入前的上一份记录。v2 存档保留旧编号，旧版本页面不能读取 v2 存档。旧存档没有记录的首次作答和到期复测不计入新指标。

同一来源的多个标签页共享学习记录。浏览器支持 IndexedDB 时，通过事务合并独立的修改，发生冲突时可导出本页记录再重新载入。禁用 IndexedDB 时会退回浏览器本地存储，建议只开一个页面。

## Skill 安装

**[下载 408 Study Builder](https://raw.githubusercontent.com/Gougou6767/408-Study-Studio/refs/tags/v0.1.0/downloads/408-study-builder.zip)** · [查看 Skill 源码](skills/408-study-builder/SKILL.md)

这是可选的 Codex 技能。它面向 408 四科，能将你的笔记或错题整理为独立的离线专题页。生成网页需要 Python 3.9 或以上版本，只用标准库。直接使用主站无需安装 Skill。

1. 解压安装包，把整个 `408-study-builder` 文件夹放到项目的 `.agents/skills/` 下。若希望在多个项目中使用，可放到个人目录 `~/.agents/skills/`。
2. 确认目录中有 `SKILL.md` 和 `scripts/build.py`，重新打开 Codex 会话。
3. 输入下面这段话试用。

```text
$408-study-builder 请给我做一组折半查找专题练习，包含 3 道边界判断、
2 道比较次数计算和 1 道错题变式。写清下标起点与区间约定，
生成可离线打开的 HTML，并给出每题的推演过程。
```

专题页单独保存练习记录，不会改动主站题库或存档。

## 项目结构

| 路径 | 内容 |
| --- | --- |
| [index.html](index.html) | 主页面，下载源码后可直接打开 |
| [knowledge/](knowledge/) | 数据结构卡片、速查表和专项题 |
| [src/](src/) | 复习调度、可视化、练习、存档与样式 |
| [skills/](skills/) | 408 专题生成器 |

浏览器端使用原生 HTML、CSS 和 JavaScript。复习流程设计参考 [Ran-owo 的 Exam Review Studio Builder](https://github.com/Ran-owo/exam-review-studio-builder)，本仓库的 408 专题 Skill 独立编写。

## 开发与检查

- 用 Python 3.9+ 运行 `python scripts/package.py`，生成 `downloads/408-Study-Studio.zip`。只用标准库，更新源码后请一并重建。
- 浏览器回归用例需要 Python Playwright 和 Chromium。运行 `python -m pip install playwright`、`python -m playwright install chromium` 后运行 `python scripts/check.py`。也可设置 `CHROME_BIN` 使用本机 Chrome。
- 卡片与题目 ID 永久保留，新增条目时分配新 ID，不要重新编号。专项的章节、题型显式记录，题目可跨章节调整顺序。

[查看发布版本](https://github.com/Gougou6767/408-Study-Studio/releases)

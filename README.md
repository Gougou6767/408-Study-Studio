# 408 研习室 · 408 Study Studio

考研 408 复习工具。用间隔复习记住数据结构考点，用交互实验验算计组、操作系统和计算机网络题。无需注册，支持离线使用。

[![回归测试](https://github.com/Gougou6767/408-Study-Studio/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Gougou6767/408-Study-Studio/actions/workflows/ci.yml)
[![最新版本](https://img.shields.io/github/v/release/Gougou6767/408-Study-Studio?label=Release&color=087763)](https://github.com/Gougou6767/408-Study-Studio/releases/latest)
[![MIT](https://img.shields.io/badge/License-MIT-46759e)](LICENSE)

[![点击进入 408 研习室，查看章节进度、今日计划、算法演示与三科专题](docs/overview.png)](https://gougou6767.github.io/408-Study-Studio/)

**[在线体验](https://gougou6767.github.io/408-Study-Studio/)　·　[离线下载](https://github.com/Gougou6767/408-Study-Studio/releases/latest/download/408-Study-Studio.zip)　·　[Skill 安装](#skill-安装)　·　[建议新题](https://github.com/Gougou6767/408-Study-Studio/issues/new?template=question.yml)**

## 按科目开始

数据结构主站已有 **7 章、129 张考点卡、45 道专项练习、13 种算法演示**。另外三科目前各有一个独立实验和 3 道原创单选题。先做题，再点「载入本题推演」，可以用同一组参数复核每一步。

| 科目 | 试一道题 | 推演与源码 |
| --- | --- | --- |
| 数据结构 | [KMP 失配后，为什么只移动 j？](https://gougou6767.github.io/408-Study-Studio/) | 总览 → 查找算法 → KMP 串匹配 · [题库](knowledge/data-structures.js) |
| 计算机组成原理 | [四路组相联，组号占几位？](https://gougou6767.github.io/408-Study-Studio/labs/cache-trace.html#quiz) | [Cache 映射](https://gougou6767.github.io/408-Study-Studio/labs/cache-trace.html) · [源码](https://github.com/Gougou6767/Cache-Trace) |
| 操作系统 | [一次命中会改变 FIFO 的淘汰顺序吗？](https://gougou6767.github.io/408-Study-Studio/labs/page-frames.html#quiz) | [页面置换](https://gougou6767.github.io/408-Study-Studio/labs/page-frames.html) · [源码](https://github.com/Gougou6767/Page-Frames) |
| 计算机网络 | [192.0.2.173/27 属于哪个子网？](https://gougou6767.github.io/408-Study-Studio/labs/subnet-sketch.html#quiz) | [IPv4 子网划分](https://gougou6767.github.io/408-Study-Studio/labs/subnet-sketch.html) · [源码](https://github.com/Gougou6767/Subnet-Sketch) |

## 数据结构怎么练

1. **学三张，遮住答案默写。** 在「总览」打开「树与二叉树」。对照答案选「忘了」「模糊」「记得」或「秒答」，系统据此安排下次复习。设置目标日期后，系统按剩余天数分配新卡，到期卡另算。
2. **在关键步骤暂停。** 在「算法演示」比较递归和显式栈中序遍历。换到 KMP，先构造 next 数组，再在失配处选出 j 的新位置。下方还有填数组、算回退位置、连续失配三道专练。
3. **换一个条件再做。** 选择、计算和部分代码写法可自动核对，其他填空与算法设计可参照解析自评。去「错题本」订正，重做不会改写首次作答统计。「记忆曲线」分别显示首次自评、到期复测和专项首次正确率，预测曲线仅为模型估计。

## 离线使用与存档

[下载最新离线包](https://github.com/Gougou6767/408-Study-Studio/releases/latest/download/408-Study-Studio.zip)，完整解压后打开 `408-Study-Studio.html`。数据结构主站可以单文件运行，使用其他三科实验时请保留同级 `labs/` 文件夹。实验自测只保存本轮作答，刷新后重置。

主站进度保存在当前浏览器。在线版、离线文件和不同设备可能使用不同的存储空间。切换前在「进度与存档」导出 JSON，到目标页面再导入。导入会替换当前进度，可恢复导入前的上一份记录。支持旧版 DS408 JSON 和 BM2 恢复码。旧页面无法读取 v2 存档，旧记录缺少的首次作答与到期复测不计入新指标。

同一来源的标签页共享进度。浏览器支持 IndexedDB 时可合并独立修改，遇到冲突可先导出本页记录再载入。禁用 IndexedDB 时会退回本地存储，建议只开一个页面。

## Skill 安装

[下载 408 Study Builder](https://github.com/Gougou6767/408-Study-Studio/releases/latest/download/408-study-builder.zip) · [查看 SKILL.md](.agents/skills/408-study-builder/SKILL.md) · [示例数据](.agents/skills/408-study-builder/examples/search.json)

想把自己的错题做成独立练习页时再安装。解压后将整个 `408-study-builder/` 复制到下表的项目目录，保留 `SKILL.md`、`scripts/` 和 `examples/`。渲染 HTML 需要 Python 3.9+，仅用标准库。主站和专题页各自保存进度。

| Agent | 项目内安装到 | 如何开始 |
| --- | --- | --- |
| [Antigravity](https://antigravity.google/docs/skills) | `.agents/skills/` | 重新打开工作区，描述要生成的 408 专题 |
| [Codex](https://developers.openai.com/codex/skills/) | `.agents/skills/` | 新会话输入 `$408-study-builder` 和需求 |
| [Claude Code](https://code.claude.com/docs/en/skills) | `.claude/skills/` | 输入 `/408-study-builder` 和需求 |
| [Gemini CLI](https://geminicli.com/docs/cli/skills/) | `.agents/skills/` 或 `.gemini/skills/`，任选一处 | 在受信任工作区用 `/skills list` 确认，再描述任务 |

不同版本的技能目录可能有差异，以上链接可查各工具的发现规则。仓库已在 `.agents/skills/` 中提供一份源码。不要把真实姓名、准考证号或完整学习存档发给 Agent。

### 常用指令速查

| 目的 | 发给 Agent 的指令 |
| --- | --- |
| 数据结构 | 用 408-study-builder 出 3 道闭区间折半查找题，标出每一步 low、mid、high。 |
| 计组 | 把这道 Cache 错题改成两路组相联，逐次列出组号、标记和命中状态。 |
| 操作系统 | 给同一串页号出 FIFO 和 LRU 对照题，区分缺页次数与置换次数。 |
| 计网 | 以 192.0.2.0/24 为例出两道按需划分题，解释主机位数的取舍。 |

**最小示例**　输入「用 408-study-builder 出一道 KMP 回退题，写清下标与 next 数组约定，生成带解析的离线 HTML」。也可以直接在仓库根目录运行以下命令，生成含两道折半查找题的 `practice.html`。

```bash
python3 .agents/skills/408-study-builder/scripts/build.py .agents/skills/408-study-builder/examples/search.json practice.html
```

渲染器拒绝覆盖已有文件。再次运行时请更换输出文件名。

## 最近更新

- **2026-12-28**　加入三科交互实验和 9 道原创自测，修复窄屏变式按钮溢出。离线包、Skill 和校验文件随版本发布。
- **2026-12-27**　[17b5a53](https://github.com/Gougou6767/408-Study-Studio/commit/17b5a53d062735ea9903650e317a75f66d815adc) 加入 KMP、非递归中序、七章变式题与多标签页存档保护。
- **2026-12-27**　首版开放数据结构七章复习、离线包和专题生成器。

[完整更新记录](CHANGELOG.md) · [全部版本](https://github.com/Gougou6767/408-Study-Studio/releases)

## 短期 Roadmap

- [ ] 计组补充直接映射与组相联的综合计算题，加入平均访存时间。
- [ ] 操作系统增加进程调度时间线，练习等待时间与周转时间。
- [ ] 计网增加变长子网划分与最长前缀匹配的逐步练习。
- [ ] 移动端优化长公式、代码阅读和软键盘弹出后的答题区，增加触屏回归用例。

## 参与开发

使用原生 HTML、CSS 和 JavaScript。下载源码后打开 [index.html](index.html) 即可。卡片与题目在 [knowledge/](knowledge/)，交互与存档逻辑在 [src/](src/)，打包和浏览器回归在 [scripts/](scripts/)。

[贡献指南](CONTRIBUTING.md) · [报告问题](https://github.com/Gougou6767/408-Study-Studio/issues/new?template=bug.yml) · [社区行为准则](CODE_OF_CONDUCT.md) · [MIT 许可](LICENSE)

复习流程设计参考 [Ran-owo 的 Exam Review Studio Builder](https://github.com/Ran-owo/exam-review-studio-builder)。本项目独立编写了面向考研 408 的专题生成器。

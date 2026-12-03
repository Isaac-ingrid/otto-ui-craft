---
name: otto-ui-craft
description: >-
  全链路 UI/UX 设计、老项目安全翻新与 Chrome DevTools MCP 实机验收：输出视觉方向、同屏对比页、DESIGN.md 与可运行界面。新建官网、工作台或组件，翻新存量界面、去 AI 塑料感或盲审体验时使用；不用于纯后端逻辑、代码质量审查（交给 otto-code-review）或纯文稿润色（交给 otto-humanize）。
license: MIT
compatibility: >-
  宿主中立（兼容任意支持 SKILL.md 的 Agent）；离线对比页脚本仅需 Python 3.10+ 标准库；实机渲染检测、样式反推与异常态模拟依赖 Chrome DevTools MCP（建议启用 --categoryNetworkMocks），缺少 MCP 时退回可用浏览器工具或如实标注未实机验证。已在 Windows（Python 3.14 / Node 24）完成脚本与单测验证，macOS 与 Linux 待实机验证。
metadata:
  version: "1.1.0"
---

# otto-ui-craft

`<SKILL_DIR>` 指当前 Skill 的绝对目录；`<python>` 指 Python 3.10+（macOS/Linux 通常为 `python3`，Windows 通常为 `py -3` 或 `python`）。

本 Skill 以「高张力设计北极星 + 真实主视觉与字体工艺 + Chrome DevTools MCP 实机闭环」推进界面设计与工程翻新。

**核心纪律**：
- **克制不等于素白平庸**：克制是把 90% 的视觉力量砸在 1–2 个极有气场的主视觉、排版反差与材质细节上，而不是把整页磨成干瘪白板。
- **按需加载与边界先行**：只读本次路由命中的专册；老项目先锁业务红线；未获直接授权时在方向确认点停下。
- **眼见为实与美学拔高**：探针清零只是 7 分底线，之后必须对着实机截图做美学拔高或独立盲审；无实机环境时严禁虚报通过。

---

## 一、任务路由（意图分流与按需参考）

### A. 新建界面、探索与专项工艺

| 任务场景 | 执行边界 | 按需加载参考 |
| --- | --- | --- |
| **点名小改动**（文案/数值/指定间距颜色） | 直接改；涉及样式仅复看相邻区，不定方向不盲审 | 无 |
| **新页面 / 艺术官网 / 多方向对比** | 五步主流程；主视觉严禁简笔画 SVG；对比做 3 套真差异方案 | [方向与艺术锚点](references/direction-and-art-anchors.md)、[视觉工艺与素材](references/visual-craft-and-media.md)、[DevTools 闭环](references/devtools-verification.md) |
| **后台 / 控制台 / 桌面工具工作台** | 禁用 4 张 KPI 假卡模板，按对象选 10 套骨架 | [后台与工作台](references/workspace-dashboards.md)、[DevTools 闭环](references/devtools-verification.md) |
| **表单、浮层弹窗、异常态与移动端** | 11 态状态机、焦点陷阱、安全区与 `mock_network` | [好用性表单与浮层](references/usability-forms-overlays.md) |
| **单组件打磨 / 卡片容器 / 氛围特效** | 聚焦唯一主角，19 套卡片容器与 6 类 GPU 特效 | [组件卡片与克制特效](references/component-cards-effects.md) |
| **动效编排 / 滚动叙事 / 互动小游戏** | 物理手感、滚动主角变化、小游戏状态机与 60fps | [动效与互动游玩](references/motion-and-interactive-play.md) |

### B. 存量改造、规范治理与盲审

| 任务场景 | 执行边界 | 按需加载参考 |
| --- | --- | --- |
| **老项目纯视觉翻新（Tier 1 / 2）** | 优化视觉层级与四态，**锁死接口、路由与流程** | [老项目视觉翻新](references/legacy-visual-renovation.md)、[DevTools 闭环](references/devtools-verification.md) |
| **改流程 / 加新功能 / 原型落工程** | 沿用项目既有视觉与组件库，**不搬运原型 CSS** | [流程新功能与原型落地](references/legacy-flow-and-feature.md)、[DevTools 闭环](references/devtools-verification.md) |
| **沉淀合并 `DESIGN.md` / 多页扩展** | DevTools 提取 Token 仲裁；锁共享壳再并行分工 | [设计规范与多页扩展](references/design-system-and-scaling.md) |
| **去 AI 塑料感与美学精修** | 12 条黑名单清扫、反干瘪白板病与光学细节 | [精修与去塑料感](references/polish-and-antislop.md)、[视觉工艺与素材](references/visual-craft-and-media.md) |
| **盲审派发 / 主观回改（如“不够高级”）** | 主 Agent 与隔离评审严格分卷，避免视角污染 | 主 Agent 读 [盲审派发与回改](references/review-handoff-and-revision.md)；评审读 [盲审手册](references/blind-reviewer-manual.md) |
| **只读 UI/UX 评审** | 仅采集证据并按严重度报告后**停止**，不改代码 | [盲审手册](references/blind-reviewer-manual.md)、[DevTools 闭环](references/devtools-verification.md) |

---

## 二、主流程（新建、改版与翻新通用五步）

### Step 1：定北极星与范围边界

1. 明确产品品类、核心操作对象与本次路由模式。

2. 用 4 项具体决定收束方向：一句话物理/场景北极星、骨架与首屏任务、字族/4 级字号与色彩来源、核心状态与动效。

3. **确认停止点**：未获直接执行授权且视觉方向未确认时，将上述决定压缩为 4–6 行（或对比页）发给用户并停下等待；全程只确认一次。

### Step 2：主视觉前置、实现与结构减法

1. **先备主视觉再排版**：严禁用粗糙手写多边形 SVG 冒充地图、器物或插画；有生图能力时优先按锚点定制无字主视觉并无缝融合背景，无生图能力时靠超大刊物排版与真实交互切片撑场（见 [视觉工艺与素材](references/visual-craft-and-media.md)）。

2. 先打通代表页与端到端主路径（含空、加载、报错、成功态），按高审美中西文字体配对拉开字号与字重反差，主动控制中文断行防孤字。

3. **空间优先于边框**：先用留白、对齐与字阶分组；框线只留给可点卡片、输入控件与浮层，严禁卡片套娃与编造虚假业务指标。

### Step 3：Chrome DevTools MCP 实机取证与探针

1. 攒完一批改动后，用 `resize_page` 检查 `1440×900` 与 `390×844`（单端任务只查目标端），执行 `take_screenshot` 并亲自看图。

2. 用 `evaluate_script` 运行 `<SKILL_DIR>/scripts/devtools-audit.js`（默认 `format: "function"`），并检查 `list_console_messages` 与 `list_network_requests`，清零全部 `blockers`。

3. 用 `take_snapshot` 与 `click` / `fill_form` / `press_key` 实测主路径和键盘焦点闭环；有网络依赖时用 `mock_network` 验收空态与 500 报错恢复，用 `emulate` 检查暗黑模式与减弱动效。

### Step 4：AI-Slop 精修、美学拔高与独立盲审

1. **探针清零只是 7 分底线**：对照 [精修与去塑料感](references/polish-and-antislop.md) 清除塑料感，并对照 [视觉工艺与素材](references/visual-craft-and-media.md) 的「美学拔高五问」对着实机截图拉升主视觉张力、材质纵深与三秒记忆点（警惕“干瘪白板病”）。

2. 新建页面、整体改版或标杆页，按 [盲审派发与回改](references/review-handoff-and-revision.md) 派发隔离评审者（标准 1 轮；深度冲 9 分模式最多 3 轮并同路径 UX 复核）。

3. 按严重度从高到低修复并复看受影响截图；出现审美漂移时保留最佳版本并说明取舍。

### Step 5：失败恢复、交付与下一步

- **失败与降级边界**：缺少 MCP、无法看图或无法启动本地服务时，保留已完成产物，明文说明停在哪一步、哪些项未实机验证及恢复方法，不虚报通过。

- **交付说明固定 5 项**：选定方向与取舍（老项目含业务红线）、改动清单与未完成项、DevTools 探针与盲审结果、证据路径、以及下方「接下来可以做」。

### 接下来可以做（阶段完成时按需附 1–3 条）

小改动、停在确认点、用户已指定下一步或无人值守时不列。每次最多列 3 条带编号选项（第一条标推荐），用用户听得懂的话写清收益与代价，末尾附「回复编号就行，也可以直接说想改哪里」：

| 刚完成的阶段 | 候选下一步 |
| --- | --- |
| 首屏方向或对比页 | 深化完整页面与全状态；换一套方向骨架对比；沉淀全站设计规范 |
| 单页或核心流程交付 | 沿用标杆页扩展其他页面；开启多轮冲 9 分深度盲审；补充动效与性能体检 |
| 只读评审报告 | 按最高优先级的 2–3 条问题实施修复；先输出改造前后对比方案 |

---

## 三、配套脚本速查

| 脚本 | 用途 | 调用方式 |
| --- | --- | --- |
| [scripts/devtools-audit.js](scripts/devtools-audit.js) | DOM/对比度/溢出/弹窗/无障碍/AI-Slop 综合探针 | 传给 Chrome DevTools `evaluate_script`（`sourcePath`，默认 `format: "function"`） |
| [scripts/extract-design-tokens.js](scripts/extract-design-tokens.js) | 提取实时页面 CSS 变量、色板、字阶、圆角阴影与组件库特征 | 传给 Chrome DevTools `evaluate_script`（`sourcePath`，默认 `format: "function"`） |
| [scripts/build_compare.py](scripts/build_compare.py) | 生成零依赖离线对比页（桌面/手机切换、眯眼块面查重、灯箱与一键复制选型） | `<python> "<SKILL_DIR>/scripts/build_compare.py" --title "对比" --out compare.html --item "方案A=a.html" --item "方案B=b.html"` |

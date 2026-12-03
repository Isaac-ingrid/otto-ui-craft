---
name: otto-ui-craft
description: >-
  针对可渲染 Web UI 的布局、任务流、交互、响应式与视觉验收：输出对比页、翻新界面、DESIGN.md 与审计报告。设计翻新官网、工作台、表单组件或排查键盘焦点与响应缺陷时使用；不用于非 UI 审查（otto-code-review）、纯文稿改写（otto-humanize）或明确的单行微调。
license: MIT
compatibility: >-
  宿主中立（兼容任意支持 SKILL.md 的 Agent）；离线对比页脚本仅需 Python 3.10+ 标准库；实机核验按 chrome-devtools-mcp 1.14.0 协议核对（网络模拟需 --categoryNetworkMocks），缺少 MCP 时退回可用浏览器工具或如实标注未实机验证。已在 Windows（Python 3.14 / Node 24 / 本地 Chrome）验证脚本与浏览器行为测试，macOS 与 Linux 待实机验证。
metadata:
  version: "1.2.0"
---

# otto-ui-craft

`<SKILL_DIR>` 指当前 Skill 目录；`<python>` 指 Python 3.10+（macOS/Linux 常用 `python3`，Windows 常用 `py -3` 或 `python`）。

---

## 一、权限闸（路由前必判，严禁越权）

1. **零写入只读**：用户要求“只看现有产物/不要落任何文件”时，不启动浏览器或本地服务，不写截图、报告或临时文件。
2. **不改源码但允许取证**：用户要求只读评审且允许实机取证时，先确认外部证据目录，严禁改动项目源码，仅做无副作用观察与只读探针。
3. **获授权测试环境可写**：修改 UI 源码、提交表单、触发重试、保存刷新读回与网络 mock **仅在获授权的本地或测试环境执行**，严禁对生产或真实交易入口做破坏性试探。

---

## 二、单主路由（权限闸 → 交付类型 → 1 个主场景 → 最多 1 个专项）

### A. 新建与体验设计

| 主场景 | 执行边界与必读 / 不跑 | 按需参考 |
| --- | --- | --- |
| **说服型官网 / 品牌发布 / 多方向对比** | 仅此路由默认启用画册视觉与素材工艺；对比做 3 套真差异方案 | [方向与艺术锚点](references/direction-and-art-anchors.md)、[视觉工艺与素材](references/visual-craft-and-media.md) |
| **后台 / 控制台 / 高密度工具** | 按 4 类决策维度选型，优先跨行比较与异常定位，不强加批量或画册风 | [后台与工作台](references/workspace-dashboards.md) |
| **消费 App / 移动效率工具 / 表单浮层** | 优先单手完成、短路径、键盘焦点闭环与异常恢复，允许高彩度与原创图形 | [好用性表单与浮层](references/usability-forms-overlays.md) |
| **单组件打磨 / 卡片容器 / 动效游玩** | 按 4 类组件契约实现；特效与动效默认关，仅对有明确用途者验证流畅度 | [组件卡片与克制特效](references/component-cards-effects.md) 或 [动效与互动游玩](references/motion-and-interactive-play.md) |

### B. 存量改造、规范与实机审计

| 主场景 | 执行边界与必读 / 不跑 | 按需参考 |
| --- | --- | --- |
| **老项目视觉与四态翻新（Tier 1 / 2）** | 先锁 API、校验、路由与任务结果；不改流程，新增关键点击须升级授权 | [老项目视觉翻新](references/legacy-visual-renovation.md) |
| **改流程 / 加新功能 / 原型落工程（Tier 3）** | 沿用仓库既有组件与主题配置；不另起视觉方向，不整段搬运原型 CSS | [流程新功能与原型落地](references/legacy-flow-and-feature.md) |
| **沉淀合并 `DESIGN.md` / 多页扩展** | 仓库配置与组件源码优先于运行态指纹；多页先锁共享壳再隔离目录分工 | [设计规范与多页扩展](references/design-system-and-scaling.md) |
| **精修、主观回改或实机评审** | 实机核验必读 DevTools 闭环；只读评审交付报告后**停止**，不改源码 | [精修与去塑料感](references/polish-and-antislop.md)、[回改与复核派发](references/review-handoff-and-revision.md)、[隔离复核手册](references/blind-reviewer-manual.md)、[DevTools 闭环](references/devtools-verification.md) |

---

## 三、通用五步执行流

### Step 1：确认边界与场景适配

1. 先落实权限档位与交付物类型（仅评审 / 对比方案 / 设计规范 / 可运行代码）。

2. 用 4 项具体决定定方向：品类与核心任务、骨架与首要动作、贴合该场景的字体/色彩与材质策略、必须覆盖的交互状态。

3. **确认停止点**：未获直接执行授权且核心方向未定，或老项目变更超出既定 Tier 时，发 4–6 行确认后停下；全程只确认一次。

### Step 2：实现主路径与质量底线

1. 先打通端到端主任务与异常恢复，保持真实业务数据，不编造虚假指标，不留未接逻辑的假按钮（原型未接动作须明文标出）。

2. 所有场景均须守住四条基础底线：文本清晰可读、键盘 `Tab`/`Escape` 焦点可达、目标视口无内容丢失、分组清晰不重复套框。

3. **现代原生优先与渐进增强**：优先使用 Baseline 广泛支持的原生 Web 能力（`<dialog>`、`:user-invalid`、`:focus-visible`、`@container`、`100dvh`、`color-scheme` 等），较新特性仅作轻量渐进增强或遵循项目既有浏览器支持声明；若宿主已安装 `modern-web-guidance`，涉及复杂平台 API 与降级写法时可按需查阅，未安装则直接遵循本 Skill 内置底线。

4. 视觉表达服从产品场景：说服页重主视觉与记忆点；密集后台重扫描比较；消费 App 与移动工具重个性与单手直达。

### Step 3：实机核验（按权限与 MCP 1.14.0 真实契约）

1. 具备实机取证权限时，按 [DevTools 闭环](references/devtools-verification.md) 用单次 `emulate` 设置视口与偏好并回读实际尺寸，截桌面 `1440×900` 与手机 `390×844` 并亲自看图。

2. 运行 `<SKILL_DIR>/scripts/devtools-audit.js` 后分别处理三类输出：`confirmed_blockers` 必须核实修复，`needs_review`（如图上文字、可滚弹窗、根容器裁切）由人工看图或交互验证，`coverage` 如实写入交付说明。

3. 在获授权测试环境中走完固定主任务与异常恢复；若启用了网络拦截，按精确 `route/resourceType` 清理并复查确认无残留。

### Step 4：收敛复核与停止条件

1. 需要独立把关时，公开质量底线，仅向隔离复核者隐藏作者辩解、版本身份与前轮结论（见 [回改与复核派发](references/review-handoff-and-revision.md)）。

2. 默认一轮：按固定主任务与整屏对照逐项关闭可复现缺陷；当无阻断缺陷且主路径无回归时立即停止，不追无校准小数分。

### Step 5：降级声明、交付 5 项与下一步

- **降级边界**：缺少 MCP、不可写测试数据或无看图环境时，保留已完成产物，明文写清停在哪一步、哪些项未验证与覆盖盲区，严禁虚报通过。

- **交付固定 5 项**：权限档位与场景取舍、变更与未完成边界、实机核验结果（含 `needs_review` 与 `coverage`）、证据路径、以及下方候选下一步。

| 刚完成的阶段 | 候选下一步（最多 3 条，小改动/确认点/无人值守时不列） |
| --- | --- |
| 首屏方向或对比页 | 深化选定方向为完整可运行页面；更换一套骨架对比；沉淀 `DESIGN.md` |
| 单页或核心流程交付 | 沿用标杆页扩展相邻路由；派隔离复核做端到端走查；补充浏览器行为测试 |
| 只读评审报告 | 按最高优先级的 2–3 条确认缺陷实施修复；输出改造前后对比方案 |

---

## 四、配套脚本速查

| 脚本 | 用途与安全默认 | 调用方式 |
| --- | --- | --- |
| [scripts/devtools-audit.js](scripts/devtools-audit.js) | 输出 `confirmed_blockers`、`needs_review` 与 `coverage` 的实机探针 | 传给 `evaluate_script`（共盘用 `sourcePath`，不共盘用内联 `function`） |
| [scripts/extract-design-tokens.js](scripts/extract-design-tokens.js) | 递归采集运行态变量与样式偏差指纹（附跳过样式表与采样覆盖） | 传给 `evaluate_script`，用于核对仓库配置与现网偏差 |
| [scripts/build_compare.py](scripts/build_compare.py) | 生成安全隔离的对比页（防脚本逃逸、iframe 沙箱、默认拒绝覆盖需 `--force`） | `<python> "<SKILL_DIR>/scripts/build_compare.py" --title "对比" --out compare.html --item "方案A=a.html"` |

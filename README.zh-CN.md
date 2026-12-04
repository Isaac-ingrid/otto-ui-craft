<p align="right">
  <a href="./README.md">English</a> | <strong>简体中文</strong> | <a href="./SKILL.md">SKILL.md</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/readme/zh-CN/hero-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./assets/readme/zh-CN/hero-light.svg">
    <img src="./assets/readme/zh-CN/hero-light.svg" width="100%" alt="otto-ui-craft 首屏总览：左侧展示三档权限闸、分场景 Web UI 设计与双视口实机验收，右侧探针报告卡片展示确认阻断、人工复核、覆盖率统计与沙箱隔离对比页边界">
  </picture>
</p>

**`otto-ui-craft` 是给 AI 编程 Agent 用的 Web UI 设计、老项目分级翻新与实机浏览器验收 Skill。** 动手前先锁三档权限闸（零写入只读、仅落盘取证、获授权测试环境可写），再按单主场景路由覆盖营销官网、高密度工作台、移动效率应用、老项目 Tier 1–3 改造与 `DESIGN.md` 整理。随库自带沙箱隔离的对比页脚本，以及按 `chrome-devtools-mcp 1.14.0` 核对的三分级实机探针。

<p align="center">
  <a href="#快速开始">快速开始</a> |
  <a href="#解决什么问题">解决什么问题</a> |
  <a href="#工作流程与权限闸">工作流程</a> |
  <a href="#可选配置接入-chrome-devtools-mcp">DevTools MCP</a> |
  <a href="#适用范围隐私与兼容性">边界与隐私</a> |
  <a href="#目录结构">目录结构</a>
</p>

## 快速开始

**前置条件**：Python 3.10+（仅用标准库）即可运行 `scripts/build_compare.py` 与本地回归测试；实机浏览器验收为可选项，按 `chrome-devtools-mcp@1.14.0` 协议核对。

### 1. 安装 Skill

**方式一：直接让 Agent 安装（推荐）**

```text
请帮我安装这个 Skill：https://github.com/Isaac-ingrid/otto-ui-craft
```

**方式二：命令行安装**

```bash
npx skills add Isaac-ingrid/otto-ui-craft
```

**方式三：手动克隆**到客户端的本地 skills 目录（或在宿主的 skills 配置文件里挂载其上级目录）：

```bash
git clone https://github.com/Isaac-ingrid/otto-ui-craft.git
```

### 2. 跑一遍本地回归测试

```bash
python -m unittest discover -s tests -v
```

*完成标志*：10 项测试全部输出 `ok`（本机装有 Chrome 时会自动加跑实机无头浏览器 CDP 探针用例，未装 Chrome 时浏览器用例自动跳过）。

### 3. 直接发任务给 Agent

```text
用 otto-ui-craft 给这款桌面声学硬件做 3 套风格拉开差距的官网首屏，生成沙箱隔离的对比页让我先选方向。
```

```text
用 otto-ui-craft 做一个 API 账单对账和异常重试工作台，按跨行比较与异常定位选布局，并在获授权的本地测试服上验一下断网和 500 恢复。
```

```text
用 otto-ui-craft 对现有订单页做 Tier 2 翻新：清理视觉噪音，补上空态、加载态、错误态和手机适配；/api/v2/orders 请求、校验规则和路由都不能改，也别给常用操作多加点击步骤。
```

```text
用 otto-ui-craft 只读评审当前本地结算流程，把截图和报告放进指定外部评审目录，不要改项目源码，也不要触发真实表单提交。
```

## 解决什么问题

直接让 AI “把页面做好看一点”或“审一下 UI”，最常踩三个坑：把画册官网风硬套进密集对账后台；号称“只读评审”却落了一地临时文件甚至提交真实表单；拿粗糙的 DOM 脚本宣称“零阻断通过”，却漏掉图上文字对比度或手机弹窗提交按钮被裁切。

<table width="100%">
  <tr>
    <td width="50%" valign="top">
      <strong>1. 三档权限闸，先定边界再动手</strong><br>
      明确区分<strong>零写入只读</strong>、<strong>不改源码仅外部目录取证</strong>与<strong>获授权测试环境可写</strong>，防止只读评审意外落盘或触发真实业务写入。
    </td>
    <td width="50%" valign="top">
      <strong>2. 按产品场景做设计 + 现代原生优先</strong><br>
      说服型官网按需启用视觉锚点与 3 套差异对比；高密度工作台保障跨行比较；移动工具优先单手顺手。默认采用 Baseline 广泛支持的原生 Web 能力（<code>&lt;dialog&gt;</code>、<code>:user-invalid</code>、<code>@container</code>、<code>100dvh</code>、<code>color-scheme</code> 与 IME 安全输入），较新特性走渐进增强；宿主已装 <code>modern-web-guidance</code> 时按需协同，未装完全独立可用。
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>3. 三分级实机探针 + 覆盖率统计</strong><br>
      <code>scripts/devtools-audit.js</code> 将高置信度客观阻断（溢出、破图、缺标签、<code>aria-hidden</code> 内可聚焦控件、硬裁切弹窗）归入 <code>confirmed_blockers</code>，把图上文字、可滚弹窗、键盘不可滚横向区与固定栏 <code>scroll-padding</code> 遮挡风险归入 <code>needs_review</code>，并正确识别原生 <code>:modal</code> 与 ARIA 弹窗上下文避免误报。
    </td>
    <td width="50%" valign="top">
      <strong>4. 带沙箱隔离的对比页脚本</strong><br>
      <code>scripts/build_compare.py</code> 对内联脚本数据做 HTML 上下文转义，默认给未知原型 iframe 加沙箱隔离，默认拒绝覆盖已有文件（需显式 <code>--force</code>）。
    </td>
  </tr>
</table>

### 实际交付前后对照

| 常见 AI UI 改动或评审 | 使用 `otto-ui-craft` 后 |
| --- | --- |
| 把 7 列财务对账表改成稀疏画册卡片，把用于横比的关键列藏进抽屉。 | 保留跨行对比视野，补齐空态/加载/错误态，并在获授权本地测试夹具上实测失败重试。 |
| 静默跳过图上文字、漏掉 `aria-hidden` 内可聚焦元素和固定栏遮挡焦点，直接宣称“WCAG AA 通过”。 | 明确拆分 `confirmed_blockers`（对比度 `< 3.0`、无标签输入、`ariaHiddenFocusable`、硬裁切弹窗）、`warnings`（`3.0–4.5` AA 不达标、`< 44x44px` 触控区、`unlabeledSvg`、`redundantDialogAria`）与 `needs_review`（图上文字、可滚弹窗、键盘横滚、固定栏 `scroll-padding`），并附 `coverage`。 |
| 往 `mock_network` 塞内联 JSON，或测完忘记清理导致后续页面被脏拦截污染。 | 遵循核对过的 `chrome-devtools-mcp 1.14.0` 契约（文件响应、单次 `emulate` 全量传参、测完显式 `remove_network_mock` 并复查清零）。 |

### 三分级探针输出示例（`scripts/devtools-audit.js`）

以下结构与 `tests/test_otto_ui_craft.py` 中的无头 Chrome CDP 回归测试一致：

```json
{
  "status": "HAS_CONFIRMED_BLOCKERS",
  "counts": { "confirmed_blockers": 3, "needs_review": 3, "warnings": 2 },
  "coverage": {
    "scannedElements": 42,
    "truncatedScan": false,
    "fontsReady": true,
    "contrastChecked": 12,
    "contrastNeedsReview": 4,
    "rootOverflowX": "hidden/visible"
  },
  "confirmed_blockers": [
    { "rule": "contrastBelowWCAGAA", "count": 1, "examples": ["p.muted（2.41:1 < 4.5:1）"] },
    { "rule": "ariaHiddenFocusable", "count": 1, "examples": ["button.close"] },
    { "rule": "unlabeledFormField", "count": 1, "examples": ["input#email"] }
  ],
  "needs_review": [
    { "rule": "contrastComplexBackground", "count": 1 },
    { "rule": "fixedBarMissingScrollPadding", "count": 1 },
    { "rule": "scrollableRegionNotKeyboardFocusable", "count": 1 }
  ],
  "warnings": [
    { "rule": "unlabeledSvg", "count": 1 },
    { "rule": "redundantDialogAria", "count": 1 }
  ]
}
```

## 工作流程与权限闸

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/readme/zh-CN/workflow-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./assets/readme/zh-CN/workflow-light.svg">
    <img src="./assets/readme/zh-CN/workflow-light.svg" width="100%" alt="otto-ui-craft 三阶段工作流：阶段一先判定三档权限闸并路由到单一主场景，阶段二分场景实现与生成沙箱对比页，阶段三执行双视口三分级实机探针并清理拦截">
  </picture>
</p>

### 三档权限闸（路由前必判）

| 档位 | 允许执行 | 明确停止边界 |
| --- | --- | --- |
| **1. 零写入只读** | 仅读取既有产物、源码或截图 | 不启动浏览器或本地服务，不写截图、报告或临时文件 |
| **2. 不改源码仅取证** | 运行只读探针，并将截图与报告写入指定外部目录 | 不改项目源码，不提交表单，不改动业务数据 |
| **3. 获授权测试环境** | 改 UI 源码、提交表单、验重试持久化与网络拦截 | 仅限获授权本地或测试环境；严禁试探生产或真实交易入口 |

### 单主路由（权限闸 → 交付类型 → 1 个主场景 → 最多 1 个专项）

- **说服型官网 / 品牌发布 / 多方向对比** — 启用视觉锚点、配图工艺与 3 套真差异方案对比页（`direction-and-art-anchors.md`、`visual-craft-and-media.md`）。
- **后台 / 控制台 / 高密度工作台** — 按 4 类决策维度选型，优先跨行比较与异常定位（`workspace-dashboards.md`）。
- **消费 App / 移动效率工具 / 表单浮层** — 优先单手直达、`Tab`/`Escape` 键盘焦点闭环与异常恢复（`usability-forms-overlays.md`）。
- **老项目分级改造与原型落工程（Tier 1 / 2 / 3）** — 先锁既有 API、校验、路由与任务结果，再动视觉或流程（`legacy-visual-renovation.md`、`legacy-flow-and-feature.md`）。
- **沉淀 `DESIGN.md`、多页扩展与隔离盲审** — 仓库组件与主题配置优先于运行态指纹；隔离复核者拿公开质量底线，不看作者辩解与版本身份（`design-system-and-scaling.md`、`blind-reviewer-manual.md`）。

## 可选配置：接入 Chrome DevTools MCP

设计规范与 `scripts/build_compare.py` 不依赖任何 MCP 服务。需要实机浏览器检查时，在 MCP 客户端配置中固定接入 **`chrome-devtools-mcp@1.14.0`**（不建议直接用 `@latest` 作为协议契约）：

```json
{
  "mcpServers": {
    "chrome-devtools": {
      "command": "npx",
      "args": [
        "-y",
        "chrome-devtools-mcp@1.14.0",
        "--categoryNetworkMocks"
      ]
    }
  }
}
```

若从本地 `chrome-devtools-mcp` 源码仓库构建运行（`npm run build`），把 `"command"` 改为 `"node"`，`"args"` 指向 `package.json` 声明的实际构建入口：

```json
["<chrome-devtools-mcp>/out/Default/gen/src/bin/chrome-devtools-mcp.js", "--categoryNetworkMocks"]
```

<details>
<summary><strong>配套脚本参数与接口说明（<code>build_compare.py</code>、<code>devtools-audit.js</code>、<code>extract-design-tokens.js</code>）</strong></summary>

### `scripts/build_compare.py`

```bash
python scripts/build_compare.py \
  --title "首屏方向对比" \
  --mode direction \
  --out compare.html \
  --item "方案 A|编辑风=a.html" \
  --item "方案 B|工程风=b.html"
```

| 参数 | 用途 |
| --- | --- |
| `--mode direction\|revision` | 多方向并排选择或修改前后对比模式 |
| `--out PATH` | 输出 HTML 路径（默认拒绝覆盖已有文件，需配合 `--force`） |
| `--force` | 显式允许覆盖已存在的 `--out` 文件 |
| `--allow-same-origin` | 仅在可信同源 HTTP 预览场景下手动放开 iframe `allow-same-origin` |
| `--item SPEC` | 可重复传入 `'标签=路径'`、`'标签|备注=路径'` 或双视口静图 `'标签=desktop.png|mobile.png'` |

### 浏览器探针脚本

- [`scripts/devtools-audit.js`](./scripts/devtools-audit.js) — 供 `evaluate_script` 调用的异步探针（与 MCP 共盘时用 `sourcePath`，不共盘时用内联 `function`），输出 `confirmed_blockers`、`needs_review`、`warnings` 与 `coverage`。
- [`scripts/extract-design-tokens.js`](./scripts/extract-design-tokens.js) — 递归遍历 `@layer`、`@media`、`@supports` 与 `@scope` 规则采集运行态样式指纹（`runtime-fingerprint-for-drift-check`），并报告跳过的跨域样式表数量。

</details>

## 适用范围、隐私与兼容性

- **适用**：可渲染 Web UI 的布局设计、多方向视觉对比、老项目 Tier 1–3 分级翻新、原型落工程、`DESIGN.md` 规范沉淀，以及真实浏览器里的对比度、键盘焦点、浮层与响应式检查。
- **不适用**：
  - 后端逻辑、API 或并发安全审查：请使用 [`otto-code-review`](https://github.com/Isaac-ingrid/otto-code-review)。
  - 纯正文润色与去 AI 味：请使用 [`otto-humanize`](https://github.com/Isaac-ingrid/otto-humanize)。
  - 改法已完全明确的单行微调（如固定文案替换或已知 Token 改动）。
- **网络拦截与数据安全**：`mock_network` 跨导航持续生效且**不会自动清理**；验证结束后必须按精确的 `route`/`resourceType` 显式调用 `remove_network_mock`，再调无参 `mock_network` 确认已清空。
- **本地与远程边界**：随库脚本均在本地运行、无遥测回传；但若向 `build_compare.py` 传入远程 URL 或含外部 CDN 依赖的原型，打开生成的 HTML 时浏览器仍会请求对应远端资源。
- **未验证边界**：缺少 MCP、没有本地浏览器或未获测试环境写权限时，会如实列出未验证项而非虚报通过；桌面 Chrome 移动仿真不能替代真机 iOS Safari 表现。

| 维度 | 支持与验证状态 |
| --- | --- |
| **Agent 宿主** | 宿主中立，兼容支持 `SKILL.md` 的客户端（Antigravity、Claude Code、Codex、Cursor）；隔离复核需宿主支持子 Agent |
| **运行依赖** | `build_compare.py` 仅依赖 Python 3.10+ 标准库；实机流程按 `chrome-devtools-mcp 1.14.0` 核对（可选） |
| **操作系统** | Windows 与 macOS（Python 3.14、Node 24、本地 Chrome）均已通过 10 项脚本与实机浏览器回归测试；Linux 待实机验证 |

## 目录结构

```text
otto-ui-craft/
├── SKILL.md
├── LICENSE
├── README.md
├── README.zh-CN.md
├── assets/readme/
│   ├── en/{hero,workflow}-{light,dark}.svg
│   └── zh-CN/{hero,workflow}-{light,dark}.svg
├── references/
│   ├── devtools-verification.md
│   ├── direction-and-art-anchors.md
│   ├── visual-craft-and-media.md
│   ├── workspace-dashboards.md
│   ├── usability-forms-overlays.md
│   ├── component-cards-effects.md
│   ├── motion-and-interactive-play.md
│   ├── legacy-visual-renovation.md
│   ├── legacy-flow-and-feature.md
│   ├── design-system-and-scaling.md
│   ├── polish-and-antislop.md
│   ├── review-handoff-and-revision.md
│   └── blind-reviewer-manual.md
├── scripts/
│   ├── build_compare.py
│   ├── devtools-audit.js
│   └── extract-design-tokens.js
├── tests/test_otto_ui_craft.py
└── evals/evals.json
```

## 许可

[MIT](./LICENSE)

# otto-ui-craft

一套用于 Web UI 界面设计、老项目翻新和 **Chrome DevTools MCP** 实机检查的 Agent Skill。

动手前先按「权限闸 → 交付类型 → 单主场景 → 最多 1 个专项」划清范围，覆盖营销官网、高密度工作台、消费与移动应用、老项目分级改造、`DESIGN.md` 规范整理和独立复核。随库自带按 `confirmed_blockers` / `needs_review` / `coverage` 三分级的实机探针，以及带沙箱隔离的对比页生成脚本。

---

## 快速开始

### 1. 安装

**让支持 Skill 的 Agent 安装：**

```text
请帮我安装这个 Skill：将仓库 otto-ui-craft 放到本地 Skills 挂载目录中。
```

**或用命令行 / 本地目录挂载：**

```bash
npx skills add Isaac-ingrid/otto-ui-craft
```

也可以直接把本目录克隆到本地 Skills 目录，或在宿主的 `skills.json` 里注册它的上级目录。

### 2. 直接发任务给 Agent

- **多方向官网对比**：「用 `otto-ui-craft` 给这款桌面声学硬件做 3 套风格拉开差距的官网首屏，生成对比页让我先选方向。」
- **高密度后台设计**：「用 `otto-ui-craft` 做一个 API 账单对账和异常重试工作台，按跨行比较与异常定位选布局，并在获授权的本地测试服上验一下断网和 500 恢复。」
- **老项目 Tier 2 翻新**：「用 `otto-ui-craft` 清理现有订单页的视觉噪音，补上空态、加载态和手机适配；`/api/v2/orders` 请求、校验规则和路由都不能改，也别给常用操作多加点击步骤。」
- **不改源码的实机评审**：「用 `otto-ui-craft` 只读评审当前本地测试页，截图和报告放进指定外部目录，不要改项目源码，也不要触发真实提交。」

---

## 可选配置：接入 Chrome DevTools MCP

本 Skill 的设计规范和 `build_compare.py` 只依赖 Python 3.10+ 标准库，装好就能用；需要实机浏览器检查时，在 MCP 客户端配置里接入 `chrome-devtools-mcp`（以下按 **1.14.0** 协议核对，建议固定版本号，不要直接用 `@latest`）：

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

如果是从本地 `chrome-devtools-mcp` 源码仓库自己构建运行（`npm run build`），把 `command` 改为 `"node"`，`args` 指向 `package.json` 里声明的真实入口：

```json
["<chrome-devtools-mcp>/out/Default/gen/src/bin/chrome-devtools-mcp.js", "--categoryNetworkMocks"]
```

---

## 核心能力

- **三档权限闸，先定边界再动手**：将操作分成「零写入只读」「不改源码仅落盘取证」「获授权测试环境可写与交互验证」三档，避免只读评审意外落盘或触发真实业务写入。
- **按场景做设计，不套单一风格**：说服型官网按需选用视觉锚点与配图融合；高密度后台按 4 类决策维度排布，优先照顾跨行比较和异常定位；消费 App 与移动工具优先保证单手顺手和短路径。
- **现代原生优先与渐进增强**：优先选用 Baseline 广泛支持的原生 Web 能力（`<dialog>`、`:user-invalid`、`@container`、`100dvh`、`color-scheme` 与 IME 安全输入等），较新特性仅作轻量渐进增强；若宿主已安装 `modern-web-guidance` 可按需协同查阅平台 API 与降级策略，未安装时完全独立可用。
- **按 `chrome-devtools-mcp 1.14.0` 核对的实机检查**：明确单次 `emulate` 全量传参、`mock_network` 文件响应与 `GET/HEAD` 限制、`get_css_styles` 分页与 `computedProperties` 用法，以及测完后显式清理并复查的步骤。
- **三分级探针与样式核对**：`devtools-audit.js` 只把高置信度客观阻断（溢出、破图、缺标签、`aria-hidden` 内可聚焦控件、硬裁切弹窗等）标为 `confirmed_blockers`，将图上文字对比度、可滚弹窗、根容器横溢裁切、iOS 缩放风险、键盘不可滚横向区域与固定栏遮挡风险归入 `needs_review`，并输出 `warnings` 与 `coverage`；`extract-design-tokens.js` 递归采集运行态样式，用于核对线上表现与仓库主题配置的偏差。
- **带隔离保护的对比页脚本**：`build_compare.py` 对内联脚本数据做 HTML 上下文安全编码，默认给未知原型 iframe 加沙箱隔离，默认拒绝覆盖已有文件（需显式传 `--force`），并区分纯静态截图对比和需要同源 HTTP 的交互预览。

---

## 适用范围与能力边界

- **适用**：可渲染 Web UI 的页面与组件设计、多方向视觉对比、老项目 UI/流程分级翻新、原型落工程、`DESIGN.md` 规范整理，以及真实浏览器里的可读性、焦点、响应式和状态检查。
- **不适用**：纯后端 API 或数据库建模、纯代码逻辑/并发安全审查（交给 `otto-code-review`）、纯文稿去 AI 味润色（交给 `otto-humanize`），以及改法已经完全明确的单行微调（比如改固定文案或替换已指定的 Token）。
- **未验证边界**：缺少 MCP、没有可用浏览器或未拿到测试环境写权限时，会如实标出哪些项未做实机检查或需要人工复核，不虚报通过；桌面 Chrome 的移动仿真不能等同于真机 iOS Safari 表现。

---

## 数据、权限与安全边界

- **三档权限闸**：零写入只读模式不落盘任何文件；取证只读模式只向指定外部目录输出截图与报告，不改源码；表单提交、重试与网络拦截只在获授权的本地或测试环境执行。
- **网络拦截必须手动清理**：`mock_network` 跨导航持续生效且**不会自动清理**，测完必须按精确的 `route`/`resourceType` 调用 `remove_network_mock`，再调一次无参 `mock_network` 确认已清空。
- **本地与远程边界**：自带脚本都在本地运行、不回传数据；但如果在 `build_compare.py` 里传入远程 URL 或带外部 CDN 依赖的原型，打开对比页时浏览器还是会请求对应的远端资源。

---

## 兼容性与本地测试

| 维度 | 支持与验证状态 |
| --- | --- |
| **Agent 宿主** | 宿主中立，兼容任意支持 `SKILL.md` 的 Agent；独立复核需要宿主支持隔离上下文的子 Agent |
| **运行依赖** | `build_compare.py` 仅需 Python 3.10+ 标准库；实机检查按 `chrome-devtools-mcp 1.14.0` 核对（可选，缺少时可降级） |
| **操作系统** | Windows 与 macOS（Python 3.14 / Node 24 / 本地 Chrome）均已通过脚本与真实浏览器行为测试；Linux 待实机验证 |

运行本地回归测试（含 `build_compare.py` 安全与边界用例，本机装有 Chrome 时会自动补跑实机探针行为测试）：

```bash
python -m unittest discover -s tests -v
```

## 许可

[MIT](LICENSE)

# otto-ui-craft

面向可渲染 Web UI 的全链路设计、老项目安全翻新与 **Chrome DevTools MCP** 实机验收 Skill。

它按「权限闸 → 交付类型 → 单主场景 → 最多 1 个专项」严格路由，覆盖说服型官网、高密度工作台、消费与移动应用、老项目分级改造、`DESIGN.md` 治理与隔离复核，并提供按 `confirmed_blockers` / `needs_review` / `coverage` 三分级的实机探针与安全隔离对比页生成器。

---

## 核心能力

- **三档权限闸与清晰边界**：严格区分「零写入只读」「不改源码仅落盘取证」「获授权测试环境可写与交互验证」，防止只读审计意外落盘或触发真实业务写入。
- **按场景适配而非单一画册风**：说服型官网按需启用视觉锚点与素材融合；高密度后台按 4 类决策维度优先跨行比较与异常定位；消费 App 与移动工具优先个性化表达与单手短路径。
- **对齐 `chrome-devtools-mcp 1.14.0` 的实机闭环**：明确单次 `emulate` 全量传参、`mock_network` 文件响应与 `GET/HEAD` 边界、`get_css_styles` 分页与 `computedProperties` 用法，以及清理后的显式复查流程。
- **三分级实机探针与偏差指纹**：`devtools-audit.js` 仅对高置信客观问题报确认阻断，将图上文字对比度、可滚弹窗、根容器横溢裁切与 iOS 缩放风险纳入 `needs_review` 并披露 `coverage`；`extract-design-tokens.js` 递归采样运行态用于核对仓库主题配置偏差。
- **安全离线对比页生成器**：`build_compare.py` 对内联脚本数据做 HTML 上下文安全编码、对未知原型 iframe 施加默认沙箱隔离、默认拒绝覆盖已有文件（需显式 `--force`），并区分纯静态截图对比与需同源 HTTP 的交互预览。

---

## 安装

### 方式一：让支持 Skill 的 Agent 安装

```text
请帮我安装这个 Skill：将仓库 otto-ui-craft 放到本地 Skills 挂载目录中。
```

### 方式二：命令行或本地目录挂载

```bash
npx skills add <owner>/otto-ui-craft
```

也可以将本目录克隆到本地 Skills 目录，或在宿主的 `skills.json` 中注册其上级目录。

---

## 可选前置配置：接入 Chrome DevTools MCP

本 Skill 的设计规范与 `build_compare.py` 仅需 Python 3.10+ 标准库即可使用；如需启用实机浏览器验证，请在你的 MCP 客户端配置中接入 `chrome-devtools-mcp`（以下按 **1.14.0** 协议核对，建议固定版本号而非盲信 `@latest`）：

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

若从本地 `chrome-devtools-mcp` 源码仓库构建运行（`npm run build`），请将 `command` 设为 `"node"`，`args` 指向其 `package.json` 声明的真实入口：

```json
["<chrome-devtools-mcp>/out/Default/gen/src/bin/chrome-devtools-mcp.js", "--categoryNetworkMocks"]
```

---

## 典型使用示例

- **多方向官网对比**：「用 `otto-ui-craft` 给这款桌面声学硬件做 3 套差异化官网首屏，生成离线对比页让我先选方向。」
- **高密度后台设计**：「用 `otto-ui-craft` 设计 API 账单对账与异常重试工作台，按跨行比较与异常定位选骨架，并在获授权本地测试服实测断网和 500 恢复。」
- **老项目 Tier 2 翻新**：「用 `otto-ui-craft` 翻新现有订单页的视觉噪音并补齐空态、加载态与手机适配，锁定 `/api/v2/orders` 请求、校验和路由，不新增多余点击步骤。」
- **不改源码的实机评审**：「用 `otto-ui-craft` 只读评审当前本地测试页，证据写到指定外部目录，不要改动项目源码，也不要触发真实提交。」

---

## 适用范围与能力边界

- **适用**：可渲染 Web UI 的页面与组件设计、多方向视觉对比、老项目 UI/流程分级翻新、原型落工程、`DESIGN.md` 规范治理，以及真实浏览器的可读性/焦点/响应式/状态核验。
- **不适用**：纯后端 API 或数据库建模、纯代码逻辑/并发安全审查（交给 `otto-code-review`）、纯文稿去 AI 味润色（交给 `otto-humanize`），以及改法已完全明确的单行微调（如改固定文案、替换已指定 Token）。
- **未验证边界**：无 MCP、无可用浏览器或未获测试环境写权限时，如实标注哪些项未实机验证或需人工复核，不虚报通过；Chrome 桌面移动仿真不等同于真机 iOS Safari 行为。

---

## 数据、权限与安全边界

- **三档权限闸**：零写入只读模式不落盘任何文件；取证只读模式只向指定外部目录输出截图与报告、严禁改动源码；表单提交、重试与网络拦截仅在获授权的本地/测试环境执行。
- **网络拦截需显式清理**：`mock_network` 跨导航持续生效且**不会自动清理**，测试结束必须按精确 `route`/`resourceType` 调用 `remove_network_mock` 并再次调用无参 `mock_network` 确认已清空。
- **本地与远程边界**：自带脚本均在本地运行、不回传数据；但若在 `build_compare.py` 中传入远程 URL 或含外部 CDN 依赖的原型，打开对比页时浏览器仍会请求对应远端资源。

---

## 兼容性与本地测试

| 维度 | 支持与验证状态 |
| --- | --- |
| **Agent 宿主** | 宿主中立，兼容任意支持 `SKILL.md` 的 Agent；独立复核需要支持隔离上下文的子 Agent |
| **运行依赖** | `build_compare.py` 仅需 Python 3.10+ 标准库；实机验证按 `chrome-devtools-mcp 1.14.0` 核对（可选，缺失时可降级） |
| **操作系统** | Windows（Python 3.14 / Node 24 / 本地 Chrome）已通过脚本与真实浏览器行为测试；macOS 与 Linux 待实机验证 |

运行本地回归测试（含 `build_compare.py` 安全/边界测试，本机装有 Chrome 时自动追加实机探针行为测试）：

```bash
python -m unittest discover -s tests -v
```

## 许可

[MIT](LICENSE)

# Chrome DevTools MCP 实机核验与降级手册（按 1.14.0 契约核对）

> [← 返回主流程 SKILL.md](../SKILL.md)

本手册规定如何在遵守**三档权限闸**的前提下，准确调用 `chrome-devtools-mcp`（已按本地 `1.14.0` 协议与源码核对），避免把“未生效的模拟”或“跳过的检查”误报成已通过。

---

## 一、执行前先过权限闸与能力探测

1. **权限确认**：
   - **零写入只读**：不启动浏览器/服务、不落盘任何截图或报告，直接退出本手册。
   - **不改源码但允许取证**：先约定外部证据目录，仅执行导航、截屏、`take_snapshot`、`get_css_styles` 与只读 `evaluate_script`，**不提交表单、不触发重试、不注入 mock**。
   - **获授权测试环境**：可执行完整交互走查、保存刷新读回与网络拦截。
2. **工具探测与降级**：先调用 `list_pages` 探测可用工具与类别（是否含 `mock_network`）；缺少 MCP 时退回本地 CLI 或无头浏览器；无浏览器时保留静态产物并明文写「未做实机验证」。

---

## 二、视口、偏好模拟与真实看图（`emulate` 正确用法）

`chrome-devtools-mcp 1.14.0` 中，**每次 `emulate` 都会全量替换此前模拟项（除 `extraHttpHeaders`）**，且 `resize_page` 受操作系统最小窗口宽度限制（Windows 可能夹死在 ~504px）。

1. **单次 `emulate` 传全所有所需条件**：
   - 桌面标准：`emulate(pageId, viewport: "1440x900x1")`
   - 手机标准：`emulate(pageId, viewport: "390x844x2,mobile,touch")`（若同时测深色或减弱动效，同一次传入 `colorScheme: "dark"`、`prefersReducedMotion: "reduce"`，不要分两次调用导致覆盖！）
   - 弱网/慢 CPU：同一次附带 `networkConditions: "Slow 3G"` 或 `cpuThrottlingRate: 4`。
2. **回读确认模拟确实生效**：每次切换后通过 `evaluate_script` 回读 `({ w: innerWidth, h: innerHeight, dark: matchMedia('(prefers-color-scheme: dark)').matches, rm: matchMedia('(prefers-reduced-motion: reduce)').matches })`；Chrome 桌面移动仿真仅代表 Chromium 渲染，**不能替代 iOS Safari 真机验证**。
3. **等待与看图**：`wait_for` 等待的是页面 DOM 文本（不等待字体加载）；字体就绪在探针脚本内等待。截图落盘后必须亲自用看图工具查看。

---

## 三、注入探针与样式核对（`evaluate_script` / `get_css_styles`）

1. **运行综合探针**：
   - Agent 与 MCP 主机共盘时传 `evaluate_script(pageId, sourcePath: "<SKILL_DIR>/scripts/devtools-audit.js")`（默认 `format: "function"`）；**不共盘或跨容器时改为读取文件内容后传内联 `function`**。
   - 返回结果位于文本响应的 JSON 代码块内，需显式解析；同步查看 `list_console_messages(pageId, types: ["error", "issue"], includePreservedMessages: true)` 与 `list_network_requests(pageId)`。
2. **按三类结果处置（不再机械清零未确认提示）**：
   - `confirmed_blockers`：高置信客观阻断（溢出、破损图、加载失败字体、无标签表单、`aria-hidden="true"` 内含可聚焦元素、硬裁切弹窗、纯色背景严重低对比度），逐条核实修复；
   - `needs_review`：图上文字对比度、组透明、可滚动弹窗、活动 ARIA 模态框背后的 `aria-hidden` 焦点陷阱、根容器 `overflow-x: hidden/clip`、窄屏 `<16px` 输入框 iOS 缩放风险、纯键盘不可滚的横向滚区、过高固定栏（>15% 视口）及缺 `scroll-padding` 的固定栏，必须结合截图/滚动/Tab 人工核实；
   - `warnings` & `coverage`：审视正数 `tabindex`、缺 `<html lang>`/`<title>`、未标语义 `<svg>`、`<summary>` 嵌标题、模态 `<dialog>` 冗余 ARIA 等提示，并将扫描节点数、已检对比度数、待人工复核数如实写入交付说明。
3. **样式层叠核对**：先 `take_snapshot(pageId)` 获取最新 `uid`，再调用 `get_css_styles(pageId, uid, computedProperties: ["font-size", "line-height", "padding-top", "background-color"])`；结果默认每页 10 条规则，追来源冲突时再翻 `pageIdx`。

---

## 四、异常态网络模拟（`mock_network` 真实边界）

仅在**获授权的本地或测试环境**且使用隔离页面执行（Service Worker 可能绕过拦截）：

| 目标状态 | `chrome-devtools-mcp 1.14.0` 正确做法 | 避坑说明 |
| --- | --- | --- |
| **空状态（Empty）** | `mock_network(pageId, route: "...", resourceType: "fetch", body: "<本地JSON文件路径>")` | `body` 必须是 MCP 主机上的**文件路径**，不是内联 JSON，且固定返回 HTTP **200** |
| **断网失败** | `mock_network(pageId, route: "...", abort: true)` | `abort` 模拟的是网络中断，**不是 HTTP 500** |
| **GET/HEAD 500** | `mock_network(pageId, route: "...", upstream: "<获授权返回500的本地测试接口>")` | `upstream` 仅支持服务端 `GET/HEAD` 转发 |
| **POST 500 / 延迟** | 使用获授权本地测试服自带的故障开关（如 `?simulate=500`）或 `emulate(networkConditions: "Slow 3G")` | `mock_network` 不支持直接传自定义状态码或毫秒延迟 |

- **强制显式清理（不会自动清理！）**：mock 跨导航持续保留并会禁用页面 HTTP 缓存。验完必须按**精确存储的 `route` 与 `resourceType`** 调用 `remove_network_mock`，随后调用无参 `mock_network(pageId)` 复查确认列表为空；无法确认已清理时如实写「未确认 mock 清理」。

---

## 五、按需性能与无障碍验收

- 仅当存在复杂动效、交互卡顿疑虑或对外关键页面时，按需执行 `performance_start_trace` / `performance_stop_trace` / `performance_analyze_insight` 或 `lighthouse_audit`（用短命令提取 `score < 1` 失败项，不全文读大 JSON）。
- 键盘无障碍走查必须用真实 `press_key("Tab")` / `Shift+Tab` / `Escape` 配合 `take_snapshot` 确认焦点顺序与浮层焦点闭环。

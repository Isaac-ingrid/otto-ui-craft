# Chrome DevTools MCP 实机检测、Mock 与样式反推手册

> [← 返回主流程 SKILL.md](../SKILL.md)

本手册规定如何把 `chrome-devtools-mcp` 从单纯的“截图工具”升级为完整的 **UI/UX 质量门禁、存量样式提取器、异常态模拟器与无障碍/性能体检引擎**。

---

## 一、工具链就绪检查与降级策略

开始实机验证前，按以下优先级选择工具：
1. **首选：`chrome-devtools` MCP 工具**（调用 `list_pages` 验证连通性；若页面尚未打开则调用 `new_page` 导航到目标 URL，如 `http://localhost:5173` 或本地静态服务）。
   - 若启动参数包含 `--categoryNetworkMocks`，则 `mock_network` / `remove_network_mock` 可用。
2. **次选：本机 `chrome-devtools` CLI**（通过终端执行 `chrome-devtools status` / `chrome-devtools start` / `chrome-devtools take_screenshot` 等同名命令）。
3. **兜底降级**：若均不可用，使用宿主内置浏览器能力或本地 Playwright/Puppeteer 脚本；若处于纯无浏览器环境，必须在交付报告醒目标注 **「未做实机视觉与交互验证」**，严禁给视觉打分或宣称交互已通过。

> **本地 HTML 原型注意**：直接打开 `file://` 可能受跨域/字体/ES Module 限制，建议先用一行本地静态服务器托管（如 `python -m http.server 4173 --directory <dir>`），再用 `new_page` 访问 `http://127.0.0.1:4173/`。

---

## 二、标准五段式实机验收流水线

每次完成一个关键页面或一批改动后，按顺序执行（不要每改一行 CSS 就重跑一遍）：

### 第 1 段：多视口渲染与真实看图
对跨端页面必须测试两套标准视口（单端任务只测目标端）：
1. **桌面端**：`resize_page(pageId, width: 1440, height: 900)` → `wait_for` 确保关键内容与字体加载完成 → `take_screenshot(pageId, filePath: "<artifacts>/desktop-hero.png")`；长页按需补一张 `fullPage: true`。
2. **移动端**：`resize_page(pageId, width: 390, height: 844)` + `emulate(pageId, hasTouch: true)` → `take_screenshot(pageId, filePath: "<artifacts>/mobile-hero.png")`。
3. **亲自读图验收**：调用 `看图工具` 打开刚保存的截图亲自查看（截图存盘 ≠ 验收完成），核对 3 秒主角识别、中英文换行孤字、视觉遮挡与留白呼吸感。

### 第 2 段：注入综合自动探针（`devtools-audit.js`）
在桌面与手机视口分别执行：
- 调用 `evaluate_script(pageId, sourcePath: "<SKILL_DIR>/scripts/devtools-audit.js")`（保持默认的 `format: "function"`，脚本以 `async () => { ... }` 导出，自动等待字体加载并返回 JSON），并同步调用 `list_console_messages(pageId, types: ["error", "issue"], includePreservedMessages: true)` 与 `list_network_requests(pageId)` 排查 4xx/5xx 资源。
- 探针会自动输出结构化 JSON：
  - `blockers`（必须清零）：横向溢出、破损图片、加载失败字体、首屏停在 `opacity: 0`、弹窗提交按钮被裁切、WCAG 严重对比度违规、移动端输入框 `< 16px` 触发 iOS 自动缩放。
  - `warnings`（逐项评估修复）：正文小于 `11px`、多行正文行高过紧（中文 `< 1.4` / 英文 `< 1.3`）、单行超宽（`> 85ch`）、触控靶标 `< 44×44px`、跳级标题（如 `h1` 直跳 `h3`）、缺失 `alt` 或空无障碍名按钮。
  - `slopSignals`（AI 塑料感自动化检测）：首屏堆框（≥4 个独立边框块）、套娃卡片（框内嵌套 ≥2 个带框子块）、疑似眉标胶囊（标题上方小圆角 pill）、疑似左侧 3–6px 彩色装饰竖条、数据表格缺失 `tabular-nums`。

### 第 3 段：A11y 树与端到端主路径 UX 走查
1. 调用 `take_snapshot(pageId)` 获取完整无障碍树及各元素 `uid`。
2. 核对语义地标（`main` / `nav` / `header` / `dialog`）、表单标签关联（无孤立输入框）、按钮可访问名称。
3. 使用真实交互工具走完一条端到端核心流程：
   - `click` / `fill` / `fill_form` / `hover` / `press_key`（重点测 `Tab` 顺序、`Shift+Tab`、`Enter` 提交、`Escape` 关闭浮层）。
   - 记录实际**点击步数**与是否出现卡住/走错/焦点丢失。
   - 若界面涉及持久化保存：执行 **填写 → 保存 → `navigate_page(type: "reload")` → 验证数据读回一致**。

### 第 4 段：异常态、主题与偏好模拟（Pro 级好用性核心）
不要只看“完美数据下的默认态”，用 DevTools 主动构造真实生产边缘态：
1. **用 `mock_network` 强制验收全状态**（验证完务必调用 `remove_network_mock` 清理）：
   - **空状态 (Empty)**：拦截列表 API 返回 `[]` 或 `{ items: [] }`，检查是否呈现清晰引导与创建入口，而非空白死屏。
   - **报错与恢复态 (Error & Recovery)**：拦截主接口返回 HTTP `500` 或断网，检查是否展示可读报错、保留用户已填表单、并提供一键重试。
   - **长文本/极值态**：通过 `evaluate_script` 或 Mock 注入超长用户名、百万级数字、0 条与 999+ 条角标，核对截断（`text-overflow: ellipsis` / `line-clamp`）与防撑破。
2. **用 `emulate` 覆盖系统环境**：
   - `colorScheme: "dark"` / `"light"`：检查深色模式下边框是否过亮、阴影是否变脏、文字对比度是否崩塌。
   - `reducedMotion: "reduce"`：检查是否关闭大幅位移动画且不阻塞核心业务逻辑完成。
   - 弱网/慢 CPU（`networkConditions` / `cpuThrottlingRate`）：观察骨架屏/加载态是否稳定不抖动。

### 第 5 段：按需性能与动效体检（非每轮必跑）
以下情况再跑，不浪费时间：
- **动效复杂或含流光/Canvas/滚动叙事**：用 `performance_start_trace` → 执行滚动或点击交互 → `performance_stop_trace` → `performance_analyze_insight`，重点检查主线程长任务（>50ms）、非合成属性重排（Layout Thrashing）与 CLS 布局偏移；需要肉眼复核真实帧率手感时用 `screencast_start` / `screencast_stop` 录屏。
- **对外官网/落地页/标杆页交付前**：跑一次 `lighthouse_audit(pageId, mode: "navigation")`，用一行 Node 命令提取 `score < 1` 的失败项（严禁直接全文读取巨大的 `report.json`）：
  ```bash
  node -e "const r=require('<report.json>'); Object.values(r.audits).filter(a=>a.score!==null&&a.score<1).forEach(a=>console.log(JSON.stringify({id:a.id,title:a.title,score:a.score,items:a.details?.items?.slice(0,3)})))"
  ```

---

## 三、老项目样式反推与双开并排核对

### 1. 老项目 Token & 样式盘点（改造前必做）
1. 在运行中的老项目页面调用 `evaluate_script(pageId, sourcePath: "<SKILL_DIR>/scripts/extract-design-tokens.js")`（默认 `format: "function"`），自动导出全页 CSS 变量、真实色板、字体阶梯、圆角阴影与检测到的组件库前缀（AntD / Element / MUI / Tailwind / shadcn）。
2. 对重点争议区域（如某按钮或表格密度），选中 `uid` 调用 `get_css_styles(pageId, uid)` 读取浏览器实际生效的层叠规则（权威事实来源，胜过过期文档）。

### 2. 原型 vs 工程双开核对（Prototype-to-Code 必做）
1. `new_page` 打开确认过的静态原型（记作 `pageA`）；再 `new_page` 打开工程开发页（记作 `pageB`）。
2. 对两个页面统一设置相同视口（`1440×900` 与 `390×844`），分别 `take_screenshot`。
3. 用 `scripts/build_compare.py` 生成并排对比图或直接比对两张截图，并对关键标题/按钮用 `get_css_styles` 核对字号、字重、间距与主色值偏差。

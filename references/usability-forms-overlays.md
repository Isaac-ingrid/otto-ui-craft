# 好用性：交互状态、表单校验、浮层焦点与移动端适配

> [← 返回主流程 SKILL.md](../SKILL.md)

本手册适用于表单、浮层弹窗、消费应用与移动端效率工具，聚焦“走得通、防错、可恢复、单手和键盘都顺手”。

---

## 一、核心交互状态核对

按模块真实业务需要覆盖以下状态（仅在获授权测试环境模拟故障与写入）：
- **默认 / 悬停 / 按压 / 禁用**：`@media (hover: hover)` 隔离悬停态，**仅悬停显现的卡片动作须同步响应 `:focus-within` 并在 `@media (hover: none)` 下默认可见**；禁用态需有原因提示；
- **键盘焦点（`:focus-visible`）**：严禁 `outline: none` 且无高对比替代；
- **加载态（Loading）**：等高骨架屏防布局跳动；**提交按钮不在填写期提前 `disabled` 阻断校验**，仅在提交触发后锁死防重复提交且宽度不抖动；
- **空状态（Empty）**：区分「首次无数据（引导创建）」与「筛选无结果（一键清空筛选）」；
- **报错与恢复（Error）**：写清原因与下一步，**保留用户已填表单不清空**，提供就地重试；
- **完成反馈（Success）**：贴近操作处就地确认，剪贴板/保存等异步动作**仅在 Promise 真正成功后提示成功**，失败给回退路径。

> 用 `chrome-devtools-mcp 1.14.0` 验收空态/断网/500 时，严格按 [DevTools 闭环](./devtools-verification.md) 第 4 节执行（空态用本地 JSON 文件 `body`，断网用 `abort: true`，POST 500 用获授权测试服故障开关，验完必须显式 `remove_network_mock` 并复查清空）。

---

## 二、表单与防错铁律

1. **可见标签不可省略**：每个输入控件必须有真实关联 `<label>`（或明确 `aria-label` / `aria-labelledby`），**绝不用 `placeholder` 替代标签**。
2. **校验时机与读屏同步（失焦报错、改对即消）**：优先用 `:user-invalid`（禁裸用 `:invalid` 提前爆红）；初始设 `aria-invalid="false"`，**仅在错误显示时**将错误文案 ID 动态挂入 `aria-describedby`（静态挂着隐藏错误节点也会被读屏提前念出）；提交多错时焦点移至首个错误字段。
3. **控件选型与输入防坑**：
   - 2–5 项单选优先 `<input type="radio">` 零点击扫读，6+ 项才用 `<select>`；
   - 验证码/纯数字邮编/卡号**禁用 `type="number"` 且不拆成多个独立框**，改用单框 `type="text"` 配合准确 `autocomplete`（短信验证码用 `inputmode="numeric" autocomplete="one-time-code"`，卡号用 `inputmode="numeric" autocomplete="cc-number"`，邮编用 `autocomplete="postal-code"` 且国际邮编保留字母输入）；**禁止拦截密码粘贴**；
   - **中文/日文 IME 防误提交**：聊天框、搜索框或行内重命名自定义 `Enter` 提交时，必检 `event.isComposing || event.keyCode === 229`（规避 Safari 组合确认回车乱序触发误发）。
4. **窄屏输入防放大**：窄屏（≤480px）输入控件字号建议 **≥16px**（如 `font-size: max(1rem, 1em)`）以规避 iOS Safari 自动放大（桌面 Chrome 移动仿真无法实证真机缩放，需真机或明文标注）。
5. **高风险确认**：删除/扣款等不可逆操作明确说明后果，不因追求少点击而删掉必要保护。

---

## 三、浮层（Modal / Drawer / Popover / Toast）与焦点闭环

- **原生载体选型**：轻量非阻塞通知用 Toast；锚定小菜单/提示用语义元素 + 原生 `[popover]`；非阻断浮层面板用 `<dialog popover>`；边看列表边操作用 Drawer（窄屏转底部 Sheet）；强阻断短决策用原生 `<dialog>` + `showModal()`，**严禁 Modal 套 Modal**。
- **操作可达性与滚动防穿透**：采用「固定头 + 独立滚动体 + 固定操作底栏」，保证提交按钮不被 `overflow: hidden` 裁死；底层防滚穿透优先用 `dialog:modal` 与 `dialog::backdrop { overflow: hidden; overscroll-behavior: contain }`（渐进增强；Safari 暂不支持时允许背板滚穿，仅在业务硬要求禁止背板滚动时再用 `html:has(dialog:modal) { overflow: hidden; scrollbar-gutter: stable }` 防滚动条跳动，避免裸写 `body { overflow: hidden }` 或 `position: fixed`）。若长弹窗需滚动，必须通过键盘 `Tab` 与滚动实测可达。
- **焦点闭环与关闭防坑**：原生模态 `<dialog>` 已自带顶层、背景 inert、`Escape` 与焦点归还，**禁止再叠写 `role="dialog"` / `aria-modal` 或手写焦点陷阱**；`close` 监听读取后重置 `dialog.returnValue = ''` 防脏值残留；脏表单拦截关闭弹提示时用 `visibility` 预留空间，避免把“放弃修改”按钮顶移到原指针落点下造成二次点击误删。

---

## 四、移动端单手与安全区底线

- **视口**：用单次 `emulate(pageId, viewport: "390x844x2,mobile,touch")` 核验并回读 `innerWidth === 390`，同时兼顾 `360px` 不横向溢出。
- **热区与手势**：窄屏所有非正文内联按钮/滑块/链接的真实可点热区 **≥ 44×44px**（滑块可保持细轨道视觉，通过内边距扩大实际拖动热区），相邻控件间距 ≥ 8px；自定义横向滑动手势限定 `touch-action: pan-y`（保留竖滚），非画布慎用 `touch-action: none`。
- **安全区、动态视口与焦点防遮挡**：优先 `100dvh` 替代 `100vh`，底部固定栏加 `padding-bottom: max(16px, env(safe-area-inset-bottom))`；有固定顶/底栏时在滚动容器同步设置 `scroll-padding-top` / `scroll-padding-bottom`（≥ 栏高 + 安全区），防止键盘 `Tab` 焦点落入固定栏后方（WCAG 2.4.11）。

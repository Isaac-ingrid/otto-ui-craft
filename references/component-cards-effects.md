# 单组件极致打磨、19 套卡片与折展容器原型及克制特效库

> [← 返回主流程 SKILL.md](../SKILL.md)

本手册涵盖三个高频加分场景：**单个核心组件打磨**、**告别模板感的 19 套卡片/空间折展容器结构**，以及**性能安全且克制的 6 类氛围特效配方**。

---

## 一、单组件极致打磨四步法

当任务聚焦于一个核心组件（如定价卡、搜索命令栏、音频播放器、实体卡展示、AI 对话框、开关拨片）时：
1. **确立唯一视觉主角**：组件里只允许 1 个元素抢眼（如主数字、核心材质面、实时波形或主动作按钮），其他元数据全部退后两阶。
2. **从主角派生色板**：边框、选中态底色、微阴影色相均从主角主色极低透明度派生（如 `color-mix(in oklch, var(--accent) 8%, transparent)`），绝不生硬拼色。
3. **精雕核心操作那一刻**：把力气全花在 Default → Hover → Active/Press → Focus → Loading → Done 的微物理反馈上（例如按下瞬间 `scale(0.985)`、数字平滑跳动、图标平滑形态切换）。
4. **DevTools 200% 像素级体检**：用 `take_screenshot(pageId, uid: "<componentUid>")` 单独截取该组件高清图，在 200% 尺度下核对圆角同心度、光学居中、1px 边框在浅/深双主题下的清晰度。

---

## 二、19 套高质感卡片与空间折展容器原型库

选型铁律：**先问内容到底需不需要卡片框**；需要时，按语义从下表挑最匹配结构，**严禁全部退化成“图标+标题+两行灰字”的均分白盒**。

### A. 数据与决策类（4 套）
1. **单指标主导卡（Hero Metric + Sparkline）**：特大等宽数字占主体（`tabular-nums`）+ 极细无坐标轴迷你趋势线 + 单行同比基线，无多余边框修饰。
2. **分段进度/配额条卡（Segmented Quota Bar）**：顶部“已用 / 上限”左-右对齐 + 中部 6–8px 圆角分段色彩堆叠条 + 底部紧凑水平图例（支持悬停高亮对应分段）。
3. **瀑布对比双态卡（Before / After Delta）**：左侧旧值淡化、中间极细箭头、右侧新值加粗配克制涨跌标签，适合性能/成本优化展示。
4. **告警事件证据卡（Incident Proof Card）**：取消粗左竖条，改为顶部 2px 极细状态顶线 + 紧凑时间戳/服务名元信息行 + 固定高度等宽代码日志切片 + 右下角直达排查按钮。

### B. 叙事与编辑画册类（4 套）
5. **画册压底标题卡（Editorial Bleed Card）**：全出血摄影/版画主图 + 底部单向柔和线性暗角遮罩（仅覆盖底部 35%，不脏化整图）+ 左下角衬线大标题与编目号。
6. **索引编号目录卡（Swiss Catalog Row Card）**：顶部 1px 细线无侧框；左上角等宽编号 `01`，中部非对称大标题，右侧简短说明与悬停滑入箭头。
7. **引语与实证人物卡（Testimonial Ledger）**：大号排版引号作为背景水印 + 真实具体证言（限 2–3 行）+ 底部真实头像、职位与可验证项目链接。
8. **规格清单卡（Technical Spec Sheet）**：工业铭牌感；等宽键名左对齐 + 实测参数右对齐，中间以极浅虚线或 1px 发丝行分隔，适合硬件/API 规格展示。

### C. 交互与微控件类（4 套）
9. **内联开关设定卡（Interactive Toggle Row）**：整卡可点或右侧大热区拨片，底部仅在开启时平滑折展出二级配置项（`grid-template-rows: 0fr -> 1fr`）。
10. **实时试算/滑块交互卡（Live Calculator Card）**：把原本死板的“功能介绍卡”换成用户可拖动的滑块或计费档位切换器，实时算出结果。
11. **可复制代码/命令卡（Command Pill Card）**：等宽命令主体 + 右侧一键复制按钮（点击后图标微动画变对勾并局部提示 `Copied`，绝不弹全屏大弹窗）。
12. **方案对比定价卡（Anchored Pricing Tier）**：最多 3 档；推荐档用**背景明暗阶差或极细主色外环**突出（不搞夸张放大变形），特性列以真实差异分节，底部主按钮全宽齐平。

### D. 媒体与真实产品切片类（3 套）
13. **产品实机窗口切片卡（UI Viewport Slice）**：只裁取真实软件界面的最核心局部（如真实搜索栏或真实审批行）斜切或居中嵌在柔和画布中，胜过 100 个抽象插画。
14. **前景溢出立体卡（Foreground Pop-out Card）**：底框保持严格网格边界，局部透明主物件（硬件/标本/徽章）边缘适度探出底框 12–20px，建立物理立体感。
15. **对比滑杆画廊卡（Before / After Split Media）**：支持拖拽与键盘左右键控制的分割线，直观呈现界面翻新、图像增强或滤镜前后差异。

### E. 空间折展容器类（4 套 —— 解决信息密度与流畅展开）
16. **共享元素卡片展开（Card-to-Sheet / Full View）**：列表卡片点击后平滑过渡展开为全屏详情或居中大浮层（优先利用 View Transitions API 或 FLIP `transform` 缩放，返回时原路收起）。
17. **Bento 非对称聚焦容器（Asymmetric Bento Focus）**：由 1 个 `2×2` 主核心块 + 若干 `1×1` / `2×1` 辅助块组成；悬停/点击任一块时可平滑高亮焦点并微压暗邻居。
18. **手风琴折展牌组（Smooth Accordion Deck）**：多张垂直/水平折叠卡，激活项通过 CSS `grid-template-rows` 或 `flex-grow` 丝滑展开露全貌，其余项缩为仅显编号与标题的窄条。
19. **叠卡扇形/队列容器（Stacked Fan / Deck Container）**：通知堆叠或作品集浏览；默认呈现前卡全貌 + 后 2 张微缩放偏移露边（`translateY` + `scale` + 渐淡），点击展开成完整队列或支持左右滑走切卡。

> **手风琴/折展通用零重排 CSS 骨架**：
> ```css
> .fold-body {
>   display: grid;
>   grid-template-rows: 0fr;
>   transition: grid-template-rows 280ms cubic-bezier(0.22, 1, 0.36, 1);
> }
> .fold-card[data-open="true"] .fold-body { grid-template-rows: 1fr; }
> .fold-inner { overflow: hidden; }
> ```

---

## 三、6 类克制氛围特效配方（GPU 合成 + 无障碍安全）

**特效四条红线**：
1. 全页氛围特效**最多 1–2 处**，只用于主视觉或唯一主卡片；
2. 绝不降低前景文字对比度；
3. 必须包在 `@media (prefers-reduced-motion: no-preference)` 内，减弱动效模式下定格为静态优雅态；
4. 只动画 `transform`、`opacity` 或注册 `@property` 的轻量渐变角，交付前用 Chrome DevTools `performance_start_trace` 确认无掉帧。

| 特效类型 | 适用场景 | 轻量纯 CSS 实现要点 |
| --- | --- | --- |
| **1. 边框流光 (Conic Border Beam)** | 核心 CTA 卡片、AI 运行中容器 | `@property --beam-angle` 配合 `conic-gradient` 作为伪元素背景，内层遮罩留 `1px` 细缝，旋转周期 `4–6s`，光段长度 ≤ 20% 保持克制 |
| **2. 掠光扫过 (Hover Micro Sheen)** | 实体卡、高级按钮、荣誉徽章 | 伪元素 `linear-gradient(110deg, transparent 35%, rgba(255,255,255,0.22) 50%, transparent 65%)` 仅在 Hover 时 `translateX(-120% -> 120%)` 掠过一次，不循环闪烁 |
| **3. 精密点阵与径向掩膜 (Dot Matrix + Radial Mask)** | 开发者工具背景、画布底纹 | `radial-gradient(circle, currentColor 1px, transparent 1px)` 配 `background-size: 20px 20px` + `mask-image: radial-gradient(ellipse at center, black 30%, transparent 75%)`，不透明度 ≤ 8% |
| **4. 低饱和有机流动渐变 (Subtle Mesh Aurora)** | 艺术官网背板、深色主视觉 | 2–3 个大模糊（`blur(80px)`）低不透明度（`0.12–0.22`）色斑做极缓慢 `transform` 漂移（`14–20s`），禁用高饱和电紫青霓虹 |
| **5. 胶片/棉纸微噪点 (Micro Film Grain)** | 纸本、版画、摄影风格画册页 | 内联轻量 SVG `<feTurbulence>` data-URI 叠加层，`opacity: 0.03–0.05` + `mix-blend-mode: overlay` + `pointer-events: none` |
| **6. 长虹玻璃折光带 (Fluted Glass Overlay)** | 现代艺术官网前景遮挡条、侧栏装饰 | `repeating-linear-gradient(90deg, rgba(255,255,255,0.14) 0px, rgba(255,255,255,0.02) 4px, rgba(0,0,0,0.06) 8px)` + `backdrop-filter: blur(10px)`，克制用于局部景深遮挡层 |

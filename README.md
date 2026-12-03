# otto-ui-craft

面向 AI 编程 Agent 的全链路 UI/UX 设计、老项目安全翻新与 **Chrome DevTools MCP** 实机验收 Skill。

它融合了“先定设计北极星 + 多方向差异对比 + 减法精修 + 隔离盲审”的设计工作流，并以 `chrome-devtools-mcp` 作为实时渲染巡检、存量样式反推、异常态网络 Mock、无障碍键盘走查与性能体检引擎，一站式补齐从个人原型到生产级官网、后台工作台和老项目改造的核心能力。

---

## 核心能力一览

- **艺术画册感官网与主视觉工艺**：内置 20 类物理/光学/版画/器物视觉锚点、生图四段式提示词与背景无缝融合规范（禁用粗糙多边形简笔画 SVG 冒充主视觉）、4 套高审美中西文字体配对与大尺度排版张力、以及离线同屏对比页（含桌面 `1440×900` / 手机 `390×844` 切换与眯眼遮字查重模式）。
- **Chrome DevTools MCP 实机闭环**：配套两段 `AsyncFunction` 探针脚本，一键检测对比度（支持 `oklch`/`color-mix`）、横向溢出、iOS 输入框 `<16px` 缩放隐患、弹窗按钮裁切、首屏底边标题腰斩、无障碍标签、触控靶标、AI 塑料感堆框/套娃卡片/眉标胶囊/左彩条/粗糙大号多边形 SVG/非等宽数字，并支持自动反推 `DESIGN.md` 与 `mock_network` 验收 Loading/Empty/500 恢复态。
- **生产级好用性与 10 套后台工作台骨架**：覆盖 11 态状态机、表单防错、浮层焦点陷阱、对象驱动的 10 套成熟 B 端工作区骨架（告别“顶栏 4 张假 KPI 卡”），以及高密度静谧排版规则。
- **老项目安全翻新与原型落工程**：将「纯视觉翻新（锁业务流）」与「改流程/加新功能/原型落工程（锁视觉体系）」解耦分流，先锁业务红线、留基线截图再动工。
- **美学拔高与冲 9 分深度盲审**：明确「探针清零只是 7 分底线」，内置反“干瘪白板病”校验与美学拔高五问、多规范冲突仲裁与多页扩展、19 套卡片与空间折展容器、6 类 GPU 安全克制特效、主观回改翻译字典，以及隔离视角的 3 镜 4 维 3 轮冲 9 分盲审协议。

---

## 安装

### 方式一：让支持 Skill 的 Agent 安装

直接把下面这句话发给你的 Agent：

```text
请帮我安装这个 Skill：将仓库 otto-ui-craft 放到本地 Skills 挂载目录中。
```

### 方式二：命令行或本地目录挂载

如果仓库已发布到 GitHub，可使用常见 Skill CLI 安装（将 `<owner>` 替换为你的用户名）：

```bash
npx skills add <owner>/otto-ui-craft
```

也可以将本目录直接克隆到本地 Skills 根目录，或在宿主的 `skills.json` 中注册包含 `otto-ui-craft` 的上级目录。

---

## 可选前置配置：接入 Chrome DevTools MCP

本 Skill 的设计方法与离线对比页工具开箱即用；若要发挥完整实机巡检、样式反推和网络异常态 Mock 能力，请在你的 MCP 客户端配置文件中加入 `chrome-devtools` 服务（建议启用 `--categoryNetworkMocks`）：

```json
{
  "mcpServers": {
    "chrome-devtools": {
      "command": "npx",
      "args": [
        "-y",
        "chrome-devtools-mcp@latest",
        "--categoryNetworkMocks"
      ]
    }
  }
}
```

若使用本地已构建的 `chrome-devtools-mcp` 仓库，可将 `command` 改为 `"node"`，`args` 指向构建产物 `<chrome-devtools-mcp>/build/src/index.js` 并保留 `--categoryNetworkMocks`。

---

## 典型使用示例

- **多方向艺术官网**：「用 `otto-ui-craft` 给这个 AI 音频工具做 3 套不同视觉锚点的官网首屏，生成同屏对比页让我选，并用 Chrome DevTools 检查桌面和手机视口。」
- **高密度后台工作台**：「用 `otto-ui-craft` 设计一个 API 计费与异常排查控制台，不要 4 张 KPI 卡片模板，采用列表 + 右侧事件抽屉骨架，并模拟空态和 500 重试态验收。」
- **老项目安全翻新**：「用 `otto-ui-craft` 对当前订单后台做 Tier 2 视觉与四态升级，严禁改动 API 字段、路由与表单校验逻辑，先用 DevTools 抓基线截图和现有 Token。」
- **去塑料感冲 9 分精修**：「用 `otto-ui-craft` 跑一遍 DevTools 探针和 AI-Slop 减法自查，然后派隔离盲审按 9 分标准打磨。」

---

## 目录结构

```text
otto-ui-craft/
├── SKILL.md                                # 主流程、意图路由与按需加载索引
├── README.md                               # 本说明文档
├── LICENSE                                 # MIT 许可
├── references/                             # 13 份按阶段与互斥场景解耦的实战手册
├── scripts/
│   ├── devtools-audit.js                   # Chrome DevTools 综合巡检与 AI-Slop 探针
│   ├── extract-design-tokens.js            # 实时页面设计 Token 与组件库提取器
│   └── build_compare.py                    # 零依赖离线 HTML 同屏对比页生成器
├── tests/
│   └── test_otto_ui_craft.py               # 脚本自动化回归测试
└── evals/
    └── evals.json                          # 触发边界与核心场景评估集
```

---

## 适用范围与能力边界

- **适用**：Web 官网、落地页、SaaS/后台工作台、移动 Web/响应式 App、核心交互组件、设计系统（`DESIGN.md`）治理、老项目 UI/流程改造与只读 UI/UX 审计。
- **不适用**：纯后端 API 或数据库建模、纯代码质量/并发安全审查（建议交给代码审查专项 Skill）、纯文字稿润色（建议交给写作润色专项 Skill）、以及改法已完全明确的单行微调。
- **未验证边界诚实声明**：若当前宿主无看图能力或无可用浏览器环境，本 Skill 只交付方案或代码并明确标注「未做实机视觉/交互验证」，不虚报视觉分数或交互通过。

---

## 数据、权限与安全边界

- **本地执行、不上传隐私**：自带脚本（`build_compare.py`、`devtools-audit.js`、`extract-design-tokens.js`）均完全在本地运行，不向任何外部服务器上传源码、截图或项目数据。
- **网络与浏览器边界**：Chrome DevTools MCP 仅操作你当前启动的本地开发服务器或明确授权访问的 URL；使用 `mock_network` 模拟异常态后会在验证结束时自动清理拦截规则。
- **文件写入边界**：只读评审模式严禁修改项目代码；多方向候选与对比页产物建议写入独立临时或工作目录，不污染正式生产目录，也不向 Skill 安装目录写入临时文件。

---

## 兼容性

| 维度 | 支持与验证状态 |
| --- | --- |
| **Agent 宿主** | 宿主中立，兼容任意支持 `SKILL.md` 的 Agent；独立盲审需要宿主支持隔离上下文的子 Agent |
| **运行依赖** | `build_compare.py` 仅需 Python 3.10+ 标准库；实时检测需 Chrome DevTools MCP（可选，缺失时可降级） |
| **操作系统** | Windows（Python 3.14 / Node 24）已通过脚本与单元测试验证；macOS 与 Linux 遵循跨平台标准库实现，待实机验证 |

---

## 本地测试

```bash
python -m unittest discover -s tests -v
```

## 许可

[MIT](LICENSE)

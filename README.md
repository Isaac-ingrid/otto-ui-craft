<p align="right">
  <strong>English</strong> | <a href="./README.zh-CN.md">简体中文</a> | <a href="./SKILL.md">SKILL.md</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/readme/en/hero-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./assets/readme/en/hero-light.svg">
    <img src="./assets/readme/en/hero-light.svg" width="100%" alt="otto-ui-craft hero showing three-tier permission gates, fit-to-scene Web UI design, and a real-browser DevTools inspection sheet separating confirmed blockers, manual review items, coverage counts, and sandboxed comparison output">
  </picture>
</p>

**`otto-ui-craft` is a Web UI design, legacy renovation, and real-browser verification skill for AI coding agents.** Before writing code or opening a browser, it locks a three-tier permission gate (`zero-write`, `evidence-only`, or `authorized test env`) and routes to one primary scene—marketing pages, high-density workspaces, mobile utilities, legacy Tier 1–3 renovations, or `DESIGN.md` consolidation. It ships a sandboxed comparison board generator and three-tier browser audit scripts verified against `chrome-devtools-mcp 1.14.0`.

<p align="center">
  <a href="#quick-start">Quick Start</a> |
  <a href="#why-it-exists">Why It Exists</a> |
  <a href="#workflow-and-permission-gates">Workflow</a> |
  <a href="#optional-chrome-devtools-mcp-setup">DevTools MCP</a> |
  <a href="#boundaries-privacy-and-compatibility">Boundaries &amp; Privacy</a> |
  <a href="#repository-layout">Layout</a>
</p>

## Quick Start

**Prerequisites:** Python 3.10+ (standard library only) for `scripts/build_compare.py` and the local regression suite. Real-browser verification is optional and verified against `chrome-devtools-mcp@1.14.0`.

### 1. Install the Skill

**Ask your coding agent (recommended):**

```text
Please install this skill: https://github.com/Isaac-ingrid/otto-ui-craft
```

**Or install via CLI:**

```bash
npx skills add Isaac-ingrid/otto-ui-craft
```

**Or clone manually** into your agent client's local skills directory (or register its parent folder in your host's skill configuration):

```bash
git clone https://github.com/Isaac-ingrid/otto-ui-craft.git
```

### 2. Verify Locally

```bash
python -m unittest discover -s tests -v
```

*Done when:* all 10 tests report `ok` (including live headless Chrome CDP probe checks when Chrome is installed locally; browser tests skip cleanly if Chrome is absent).

### 3. First Prompts to Try

```text
Use otto-ui-craft to build 3 visually distinct hero directions for this desktop acoustic hardware launch page and assemble a sandboxed comparison board so I can pick one first.
```

```text
Use otto-ui-craft to design an API billing reconciliation and failure-retry workspace optimized for cross-row comparison, then verify offline and 500 recovery against our authorized local test server.
```

```text
Use otto-ui-craft for a Tier 2 renovation on the existing orders page: reduce visual clutter and add empty, loading, error, and mobile states without changing /api/v2/orders requests, validation rules, routes, or extra clicks on core actions.
```

```text
Use otto-ui-craft to run a read-only browser audit on this local checkout flow, save screenshots and the report to an external review folder, and do not modify source code or trigger real form submissions.
```

## Why It Exists

Asking an AI agent to "make this page look nicer" or "audit the UI" usually fails in three concrete ways: it applies one editorial landing-page style to dense operational tables, mutates production endpoints or writes stray files during a "read-only" audit, or treats naive DOM heuristics as a clean WCAG pass while missing text over hero imagery or hard-clipped mobile CTAs.

<table width="100%">
  <tr>
    <td width="50%" valign="top">
      <strong>1. Three-Tier Permission Gate First</strong><br>
      Separates <strong>zero-write read-only</strong>, <strong>read-only code with external evidence</strong>, and <strong>authorized test-env writes</strong> so reviews never drop stray files or submit real business forms.
    </td>
    <td width="50%" valign="top">
      <strong>2. Scene-Fit Layout &amp; Baseline Native Web</strong><br>
      Landing pages get art anchors and 3-way direction boards; dense tables optimize cross-row scanning; mobile flows favor one-handed reach. Defaults to Baseline native Web APIs (<code>&lt;dialog&gt;</code>, <code>:user-invalid</code>, <code>@container</code>, <code>100dvh</code>, <code>color-scheme</code>, IME-safe input) with lightweight progressive enhancement; optionally consults <code>modern-web-guidance</code> if installed, and works standalone without it.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>3. Three-Tier Browser Probe + Coverage</strong><br>
      <code>scripts/devtools-audit.js</code> separates high-confidence <code>confirmed_blockers</code> (overflow, broken images, unlabeled inputs, focusable controls inside <code>aria-hidden</code>, hard-clipped dialogs) from <code>needs_review</code> (photo text, scrollable dialogs, keyboard-unfocusable horizontal regions, fixed-bar <code>scroll-padding</code> occlusion) while handling native <code>:modal</code> and ARIA modal contexts cleanly.
    </td>
    <td width="50%" valign="top">
      <strong>4. Sandboxed Comparison Board</strong><br>
      <code>scripts/build_compare.py</code> applies HTML script-context escaping, sandboxes prototype iframes by default, and refuses to overwrite existing files unless <code>--force</code> is passed.
    </td>
  </tr>
</table>

### Concrete Upgrade in Practice

| Typical AI UI Pass | With `otto-ui-craft` |
| --- | --- |
| Rewrites a 7-column reconciliation ledger into spacious editorial cards and hides comparison columns in a drawer. | Keeps cross-row comparison visible, adds explicit empty/loading/error states, and tests failure recovery on an authorized local fixture. |
| Claims "WCAG AA passed" while skipping hero text over photography, missing focusable elements inside `aria-hidden`, and ignoring fixed-bar focus occlusion. | Separates `confirmed_blockers` (contrast `< 3.0`, unlabeled fields, `ariaHiddenFocusable`, hard-clipped dialogs), `warnings` (`3.0–4.5` AA shortfalls, `< 44x44px` tap targets, `unlabeledSvg`, `redundantDialogAria`), and `needs_review` (photo text, scrollable dialogs, keyboard h-scroll, fixed-bar `scroll-padding`), plus `coverage`. |
| Runs `mock_network` with inline JSON or leaves network mocks dangling across navigations. | Follows verified `chrome-devtools-mcp 1.14.0` contracts (file-backed responses, single-call `emulate`, explicit `remove_network_mock` plus zero-mock confirmation). |

### Three-Tier Audit Shape (`scripts/devtools-audit.js`)

Output shape verified by the headless Chrome CDP tests in `tests/test_otto_ui_craft.py`:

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

## Workflow and Permission Gates

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/readme/en/workflow-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./assets/readme/en/workflow-light.svg">
    <img src="./assets/readme/en/workflow-light.svg" width="100%" alt="otto-ui-craft three-stage pipeline: Stage 1 permission gate and single primary scene route, Stage 2 scene-fit implementation and sandboxed comparison board, Stage 3 real-browser DevTools three-tier audit with coverage and mock cleanup">
  </picture>
</p>

### Permission Gates (Evaluated Before Routing)

| Tier | Allowed Actions | Explicit Stop Boundary |
| --- | --- | --- |
| **1. Zero-Write Read-Only** | Read existing artifacts, code, or screenshots only | Never starts browsers/servers or writes screenshots, reports, or temp files |
| **2. Read-Only Code + Evidence** | Run read-only browser probes and save screenshots/reports to an explicit external directory | Never edits project source code, submits forms, or mutates business state |
| **3. Authorized Test Environment** | Edit UI source, submit forms, test retries/persistence, and run `mock_network` | Authorized local or test environments only; never probes production or real payment flows |

### Single Primary Route (`Permission -> Deliverable -> 1 Scene -> <= 1 Specialist`)

- **Persuasive landing / launch / 3-way direction compare** — art anchors, visual craft, and sandboxed comparison boards (`direction-and-art-anchors.md`, `visual-craft-and-media.md`).
- **Admin / console / high-density workspace** — 4 decision axes favoring cross-row comparison and anomaly triage (`workspace-dashboards.md`).
- **Consumer app / mobile utility / forms & overlays** — one-handed ergonomics, `Tab`/`Escape` focus loops, and error recovery (`usability-forms-overlays.md`).
- **Legacy renovation & engineering handoff (Tier 1 / 2 / 3)** — locks existing APIs, validation, routes, and task outcomes before changing visuals or flows (`legacy-visual-renovation.md`, `legacy-flow-and-feature.md`).
- **Design tokens, multi-page scaling, & isolated blind review** — repo source tokens outrank runtime fingerprints; blind reviewers receive public quality floors without author rationalization (`design-system-and-scaling.md`, `blind-reviewer-manual.md`).

## Optional: Chrome DevTools MCP Setup

Design guidance and `scripts/build_compare.py` run with zero MCP dependencies. When you want live browser verification, configure `chrome-devtools-mcp` pinned to **`1.14.0`** (do not rely on `@latest` as a protocol contract):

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

If running from a local `chrome-devtools-mcp` checkout (`npm run build`), point `"command"` to `"node"` and `"args"` to the built binary declared in `package.json`:

```json
["<chrome-devtools-mcp>/out/Default/gen/src/bin/chrome-devtools-mcp.js", "--categoryNetworkMocks"]
```

<details>
<summary><strong>Companion Script Reference (<code>build_compare.py</code>, <code>devtools-audit.js</code>, <code>extract-design-tokens.js</code>)</strong></summary>

### `scripts/build_compare.py`

```bash
python scripts/build_compare.py \
  --title "Hero Direction Compare" \
  --mode direction \
  --out compare.html \
  --item "Direction A|Editorial=a.html" \
  --item "Direction B|Technical=b.html"
```

| Flag | Purpose |
| --- | --- |
| `--mode direction\|revision` | Side-by-side direction selector or before/after revision board |
| `--out PATH` | Target HTML output path (refuses overwrite unless `--force` is set) |
| `--force` | Explicitly allow overwriting an existing `--out` file |
| `--allow-same-origin` | Opt-in `allow-same-origin` iframe sandbox flag for trusted same-origin HTTP previews only |
| `--item SPEC` | Repeatable `'Label=path'`, `'Label|Note=path'`, or dual-viewport images `'Label=desktop.png|mobile.png'` |

### Browser Probe Scripts

- [`scripts/devtools-audit.js`](./scripts/devtools-audit.js) — Async function for `evaluate_script` (`sourcePath` when sharing disk with the MCP host, or inline `function` otherwise). Returns `confirmed_blockers`, `needs_review`, `warnings`, and `coverage`.
- [`scripts/extract-design-tokens.js`](./scripts/extract-design-tokens.js) — Walks `@layer`, `@media`, `@supports`, and `@scope` rules to capture a `runtime-fingerprint-for-drift-check` alongside skipped cross-origin stylesheet counts.

</details>

## Boundaries, Privacy, and Compatibility

- **In scope:** Renderable Web UI layout, visual direction comparison, legacy Tier 1–3 renovation, prototype-to-engineering integration, `DESIGN.md` consolidation, and live browser checks for contrast, keyboard focus, overlays, and responsive viewports.
- **Explicit non-goals:**
  - Backend logic, API design, or concurrency code review: use [`otto-code-review`](https://github.com/Isaac-ingrid/otto-code-review).
  - Pure prose line-editing or de-hype copywriting: use [`otto-humanize`](https://github.com/Isaac-ingrid/otto-humanize).
  - Already-specified one-line tweaks (fixed copy swaps or known token replacements).
- **Network mock & data safety:** `mock_network` persists across navigations and is **never auto-cleaned**; after verification, the skill explicitly calls `remove_network_mock` for each exact `route`/`resourceType` and re-checks with a no-arg `mock_network` call.
- **Execution locality:** All bundled scripts run locally with zero telemetry. However, if you pass remote URLs or prototypes loading external CDN assets into `build_compare.py`, opening the generated HTML in a browser will request those remote URLs.
- **Unverified boundaries:** Without MCP, a local browser, or test-environment write access, the skill reports unverified items plainly rather than claiming a pass. Desktop Chrome mobile emulation does not replace physical iOS Safari testing.

| Dimension | Support & Verification Status |
| --- | --- |
| **Agent Host** | Host-neutral `SKILL.md` standard (Antigravity, Claude Code, Codex, Cursor); isolated blind review requires subagent support |
| **Runtime** | `build_compare.py` uses Python 3.10+ stdlib only; browser workflow verified against `chrome-devtools-mcp 1.14.0` (optional) |
| **Operating System** | Verified on Windows and macOS (Python 3.14, Node 24, local Chrome) via 10 unit + live browser tests; Linux pending real-machine verification |

## Repository Layout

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

## License

[MIT](./LICENSE)

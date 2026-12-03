from __future__ import annotations

import functools
import http.server
import json
import os
import re
import shutil
import socketserver
import subprocess
import sys
import tempfile
import threading
import unittest
from pathlib import Path
from typing import Any

SKILL_DIR = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = SKILL_DIR / "scripts"
BUILD_COMPARE = SCRIPTS_DIR / "build_compare.py"
AUDIT_JS = SCRIPTS_DIR / "devtools-audit.js"
TOKENS_JS = SCRIPTS_DIR / "extract-design-tokens.js"

CHROME_PATHS = [
    Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe"),
    Path(r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"),
    Path(r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"),
    Path("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"),
    Path("/usr/bin/google-chrome"),
    Path("/usr/bin/chromium"),
]


def find_browser() -> Path | None:
    for p in CHROME_PATHS:
        if p.is_file():
            return p
    for name in ("google-chrome", "chromium", "chrome", "msedge"):
        found = shutil.which(name)
        if found:
            return Path(found)
    return None


class TestBuildCompareSecurityAndBehavior(unittest.TestCase):
    def test_direction_mode_escaping_sandbox_and_path_encoding(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            proto = tmp_path / "dir #1" / "index v2.html"
            proto.parent.mkdir(parents=True, exist_ok=True)
            proto.write_text("<h1>A</h1>", encoding="utf-8")

            desk = tmp_path / "shot #desk.png"
            mob = tmp_path / "shot mob.png"
            desk.write_bytes(b"\x89PNG\r\n\x1a\n")
            mob.write_bytes(b"\x89PNG\r\n\x1a\n")

            out_html = tmp_path / "out" / "compare.html"
            proc = subprocess.run(
                [
                    sys.executable,
                    str(BUILD_COMPARE),
                    "--title",
                    "测试 <对比>",
                    "--mode",
                    "direction",
                    "--out",
                    str(out_html),
                    "--item",
                    f"方案</script><b>XSS</b>|备注&测试={proto}",
                    "--item",
                    f"双视口静态图={desk}|{mob}",
                ],
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(proc.returncode, 0, msg=proc.stderr)
            content = out_html.read_text(encoding="utf-8")

            # HTML title escaped
            self.assertIn("测试 &lt;对比&gt;", content)
            # Script-context breakout prevented: raw </script> must not appear inside ITEMS JSON
            script_part = content.split("<script>", 1)[1].rsplit("</script>", 1)[0]
            self.assertNotIn("</script>", script_part)
            self.assertIn("\\u003c/script\\u003e", script_part)
            # Default iframe sandbox without allow-same-origin
            self.assertIn('"allow-scripts allow-forms"', script_part)
            self.assertNotIn("allow-same-origin", script_part)
            # Segment URL encoding for '#' and spaces
            self.assertIn("../dir%20%231/index%20v2.html", script_part)
            self.assertIn("../shot%20%23desk.png", script_part)
            self.assertIn("../shot%20mob.png", script_part)
            # Native <dialog> lightbox & clipboard fallback
            self.assertIn("<dialog id=\"lightbox\"", content)
            self.assertIn(".catch(() => window.prompt", content)

    def test_refuses_overwrite_without_force_and_allows_with_force(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_html = Path(tmp) / "rev.html"
            out_html.write_text("ORIGINAL", encoding="utf-8")

            # Must refuse overwrite by default
            proc1 = subprocess.run(
                [
                    sys.executable,
                    str(BUILD_COMPARE),
                    "--mode",
                    "revision",
                    "--out",
                    str(out_html),
                    "--item",
                    "修改前=http://127.0.0.1:4173/before.png",
                ],
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertNotEqual(proc1.returncode, 0)
            self.assertEqual(out_html.read_text(encoding="utf-8"), "ORIGINAL")

            # Succeeds with explicit --force
            proc2 = subprocess.run(
                [
                    sys.executable,
                    str(BUILD_COMPARE),
                    "--mode",
                    "revision",
                    "--force",
                    "--out",
                    str(out_html),
                    "--item",
                    "修改前=http://127.0.0.1:4173/before.png",
                ],
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(proc2.returncode, 0, msg=proc2.stderr)
            self.assertIn("前后对比模式", out_html.read_text(encoding="utf-8"))

    def test_invalid_item_fails_cleanly(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_html = Path(tmp) / "bad.html"
            proc = subprocess.run(
                [
                    sys.executable,
                    str(BUILD_COMPARE),
                    "--out",
                    str(out_html),
                    "--item",
                    "missing-equals-sign",
                ],
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertNotEqual(proc.returncode, 0)
            self.assertFalse(out_html.exists())


class TestStructureAndScriptContracts(unittest.TestCase):
    def test_js_probes_compile_as_async_functions(self) -> None:
        node = shutil.which("node")
        if not node:
            self.skipTest("node not installed")
        for js_path in (AUDIT_JS, TOKENS_JS):
            checker = (
                "const fs = require('fs');"
                "const src = fs.readFileSync(process.argv[1], 'utf8').trimEnd().replace(/;$/, '');"
                "const fn = new Function('return (\\n' + src + '\\n);')();"
                "if (typeof fn !== 'function' || fn.constructor.name !== 'AsyncFunction') process.exit(1);"
            )
            proc = subprocess.run([node, "-e", checker, str(js_path)], capture_output=True, text=True, check=False)
            self.assertEqual(proc.returncode, 0, msg=f"{js_path}: {proc.stderr}")

    def test_markdown_links_and_unbiased_evals(self) -> None:
        broken = []
        for md in SKILL_DIR.rglob("*.md"):
            text = md.read_text(encoding="utf-8")
            for m in re.finditer(r"\[[^\]]+\]\(([^)]+)\)", text):
                href = m.group(1)
                if href.startswith(("http://", "https://", "#", "mailto:")):
                    continue
                target = (md.parent / href.split("#", 1)[0]).resolve()
                if not target.exists():
                    broken.append((str(md.relative_to(SKILL_DIR)), href))
        self.assertEqual(broken, [], f"Broken markdown links: {broken}")

        data = json.loads((SKILL_DIR / "evals" / "evals.json").read_text(encoding="utf-8"))
        self.assertEqual(data["skill_name"], "otto-ui-craft")
        self.assertGreaterEqual(len(data["evals"]), 5)
        # Ensure expectations do not award internal skill filenames/scripts directly
        for ev in data["evals"]:
            for exp in ev["expectations"]:
                self.assertNotIn("build_compare.py", exp)
                self.assertNotIn("devtools-audit.js", exp)
                self.assertNotIn("direction-and-art-anchors.md", exp)


class TestLiveChromeProbeBehavior(unittest.TestCase):
    """Real headless Chrome CDP behavioral tests for devtools-audit.js & extract-design-tokens.js."""

    def _run_cdp_probe(self, html_content: str, script_path: Path, width: int = 1280, height: int = 800, mobile: bool = False) -> dict[str, Any]:
        browser = find_browser()
        node = shutil.which("node")
        if not browser or not node:
            self.skipTest("Local Chrome/Edge or Node.js not available for live browser behavior test")

        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            (tmp_path / "index.html").write_text(html_content, encoding="utf-8")

            runner = tmp_path / "cdp_runner.mjs"
            runner.write_text(
                f"""
import fs from 'node:fs';
import http from 'node:http';
import {{ spawn }} from 'node:child_process';

const html = fs.readFileSync({json.dumps(str(tmp_path / 'index.html'))}, 'utf8');
const scriptSrc = fs.readFileSync({json.dumps(str(script_path))}, 'utf8').trimEnd().replace(/;$/, '');
const server = http.createServer((req, res) => {{
  res.writeHead(200, {{ 'Content-Type': 'text/html; charset=utf-8' }});
  res.end(html);
}});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const userDataDir = {json.dumps(str(tmp_path / 'profile'))};
const chrome = spawn({json.dumps(str(browser))}, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=0', `--user-data-dir=${{userDataDir}}`, 'about:blank'
], {{ stdio: ['ignore', 'pipe', 'pipe'] }});

const wsUrl = await new Promise((resolve, reject) => {{
  let buf = '';
  const t = setTimeout(() => reject(new Error('CDP timeout')), 15000);
  chrome.stderr.on('data', d => {{
    buf += d.toString();
    const m = buf.match(/DevTools listening on (ws:\\/\\/[^\\s]+)/);
    if (m) {{ clearTimeout(t); resolve(m[1]); }}
  }});
}});
const listUrl = wsUrl.replace(/^ws:/, 'http:').replace(/\\/devtools\\/browser\\/.*/, '/json/list');
const targets = await (await fetch(listUrl)).json();
const pageTarget = targets.find(t => t.type === 'page');
const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r, {{ once: true }}));
let seq = 0;
const pending = new Map();
ws.addEventListener('message', ev => {{
  const m = JSON.parse(ev.data.toString());
  if (m.id && pending.has(m.id)) {{
    const {{ resolve, reject }} = pending.get(m.id);
    pending.delete(m.id);
    m.error ? reject(new Error(m.error.message)) : resolve(m.result);
  }}
}});
const send = (method, params = {{}}) => new Promise((resolve, reject) => {{
  const id = ++seq;
  pending.set(id, {{ resolve, reject }});
  ws.send(JSON.stringify({{ id, method, params }}));
}});
await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', {{ width: {width}, height: {height}, deviceScaleFactor: 1, mobile: {'true' if mobile else 'false'} }});
await send('Page.navigate', {{ url: `http://127.0.0.1:${{port}}/` }});
await new Promise(r => setTimeout(r, 450));
const res = await send('Runtime.evaluate', {{
  expression: `(${{scriptSrc}})()`,
  awaitPromise: true,
  returnByValue: true
}});
console.log(JSON.stringify(res.result.value));
ws.close();
chrome.kill();
server.close();
""",
                encoding="utf-8",
            )
            proc = subprocess.run([node, str(runner)], capture_output=True, text=True, timeout=30, check=False)
            self.assertEqual(proc.returncode, 0, msg=f"CDP runner failed: {proc.stderr}")
            return json.loads(proc.stdout.strip().splitlines()[-1])

    def test_audit_three_tier_contrast_labels_root_clip_and_modals(self) -> None:
        fixture = """<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>
          html, body { margin: 0; background: #fff; color: #111; overflow-x: hidden; }
          .low-contrast { color: #c7c7c7; font-size: 14px; }
          .grad-hero { background-image: linear-gradient(90deg, #111, #333); color: #fff; padding: 16px; }
          .wide-hidden { width: 2000px; height: 20px; }
          .dlg-clipped { position: fixed; top: 10px; left: 10px; height: 1200px; overflow: hidden; background: #fff; }
          .dlg-scroll { position: fixed; top: 10px; right: 10px; height: 300px; overflow-y: auto; background: #fff; }
        </style></head><body>
          <p class="low-contrast">极低对比度文字</p>
          <div class="grad-hero">渐变图上的文字需人工复核</div>
          <div class="wide-hidden">宽元素</div>
          <form><input type="text" placeholder="仅占位符无标签" style="font-size:13px" /><button type="button" style="width:40px;height:40px">点</button></form>
          <div class="dlg-clipped" role="dialog" aria-modal="true"><div style="height:1100px">长</div><button type="submit">被硬裁切按钮</button></div>
          <div class="dlg-scroll" role="dialog" aria-modal="true"><div style="height:600px">可滚</div><button type="submit">可滚到达按钮</button></div>
        </body></html>"""

        res = self._run_cdp_probe(fixture, AUDIT_JS, width=390, height=844, mobile=True)
        blocker_rules = {item["rule"] for item in res["confirmed_blockers"]}
        review_rules = {item["rule"] for item in res["needs_review"]}
        warning_rules = {item["rule"] for item in res["warnings"]}

        self.assertEqual(res["status"], "HAS_CONFIRMED_BLOCKERS")
        # Confirmed blockers: low contrast (<3.0), placeholder-only input, hard-clipped dialog button
        self.assertIn("contrastBelowWCAGAA", blocker_rules)
        self.assertIn("unlabeledFormField", blocker_rules)
        self.assertIn("dialogActionsUnreachable", blocker_rules)
        # Needs review: gradient background text, root overflow-x:hidden clip, scrollable modal, iOS input zoom risk
        self.assertIn("contrastComplexBackground", review_rules)
        self.assertIn("rootOverflowClipped", review_rules)
        self.assertIn("dialogActionsRequireScroll", review_rules)
        self.assertIn("iosInputZoomRisk", review_rules)
        self.assertGreaterEqual(res["coverage"]["contrastNeedsReview"], 1)
        # Warning: strict 44px touch target
        self.assertIn("smallTouchTargets", warning_rules)

    def test_extract_tokens_walks_layer_and_reports_coverage(self) -> None:
        fixture = """<!doctype html><html><head><meta charset="utf-8"><style>
          @layer tokens { :root { --brand-primary: #14532d; } }
          @media screen { body { --surface-bg: #f6f5f2; background: var(--surface-bg); color: #111; } }
        </style></head><body><h1>Title</h1><button style="background:var(--brand-primary);color:#fff">Go</button></body></html>"""

        res = self._run_cdp_probe(fixture, TOKENS_JS, width=1280, height=800, mobile=False)
        self.assertEqual(res["role"], "runtime-fingerprint-for-drift-check")
        self.assertIn("--brand-primary", res["cssVariablesSample"])
        self.assertEqual(res["cssVariablesSample"]["--brand-primary"], "#14532d")
        self.assertIn("body:--surface-bg", res["cssVariablesSample"])
        self.assertGreaterEqual(res["coverage"]["stylesheetsReadable"], 1)


if __name__ == "__main__":
    unittest.main()

from __future__ import annotations

import json
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SKILL_DIR = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = SKILL_DIR / "scripts"
BUILD_COMPARE = SCRIPTS_DIR / "build_compare.py"


class TestBuildCompare(unittest.TestCase):
    def test_direction_mode_html_and_image_items(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            proto = tmp_path / "dir-a" / "index.html"
            proto.parent.mkdir(parents=True, exist_ok=True)
            proto.write_text("<h1>A</h1>", encoding="utf-8")

            shot = tmp_path / "shot.png"
            shot.write_bytes(b"\x89PNG\r\n\x1a\n")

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
                    f"方案A|暗房银盐={proto}",
                    "--item",
                    f"方案B|静态截图={shot}",
                    "--item",
                    "方案C=http://127.0.0.1:4173/c.html",
                ],
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(proc.returncode, 0, msg=proc.stderr)
            self.assertTrue(out_html.exists())

            content = out_html.read_text(encoding="utf-8")
            self.assertIn("测试 &lt;对比&gt;", content)
            self.assertIn("多方向对比模式", content)
            self.assertIn('"kind": "iframe"', content)
            self.assertIn('"kind": "image"', content)
            self.assertIn("../dir-a/index.html", content)
            self.assertIn("../shot.png", content)
            self.assertIn("http://127.0.0.1:4173/c.html", content)
            self.assertNotIn("{{", content)
            self.assertNotIn("}}", content)

    def test_revision_mode_badge(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_html = Path(tmp) / "rev.html"
            proc = subprocess.run(
                [
                    sys.executable,
                    str(BUILD_COMPARE),
                    "--title",
                    "前后对比",
                    "--mode",
                    "revision",
                    "--out",
                    str(out_html),
                    "--item",
                    "修改前=http://127.0.0.1:4173/before.png",
                    "--item",
                    "修改后=http://127.0.0.1:4173/after.png",
                ],
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(proc.returncode, 0, msg=proc.stderr)
            content = out_html.read_text(encoding="utf-8")
            self.assertIn("前后对比模式", content)
            self.assertIn('"revision"', content)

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


class TestDevToolsScriptsAndStructure(unittest.TestCase):
    def test_js_probes_compile_as_async_functions(self) -> None:
        node = shutil.which("node")
        if not node:
            self.skipTest("node not installed")

        js_files = [
            SCRIPTS_DIR / "devtools-audit.js",
            SCRIPTS_DIR / "extract-design-tokens.js",
        ]
        for js_path in js_files:
            self.assertTrue(js_path.exists(), f"Missing {js_path}")
            checker = (
                "const fs = require('fs');"
                "const src = fs.readFileSync(process.argv[1], 'utf8').trimEnd().replace(/;$/, '');"
                "const fn = new Function('return (\\n' + src + '\\n);')();"
                "if (typeof fn !== 'function' || fn.constructor.name !== 'AsyncFunction') {"
                "  console.error('Expected AsyncFunction, got', typeof fn, fn && fn.constructor && fn.constructor.name);"
                "  process.exit(1);"
                "}"
            )
            proc = subprocess.run(
                [node, "-e", checker, str(js_path)],
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(proc.returncode, 0, msg=f"{js_path}: {proc.stderr}")

    def test_markdown_links_and_evals_json(self) -> None:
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

        evals_path = SKILL_DIR / "evals" / "evals.json"
        data = json.loads(evals_path.read_text(encoding="utf-8"))
        self.assertEqual(data["skill_name"], "otto-ui-craft")
        self.assertGreaterEqual(len(data["evals"]), 3)

        # Verify v1.1.0 visual craft manual and new audit rules exist
        craft_doc = SKILL_DIR / "references" / "visual-craft-and-media.md"
        self.assertTrue(craft_doc.is_file())
        audit_js = (SCRIPTS_DIR / "devtools-audit.js").read_text(encoding="utf-8")
        self.assertIn("crudeLargeSvgPlaceholder", audit_js)
        self.assertIn("belowFoldHeadingClipped", audit_js)


if __name__ == "__main__":
    unittest.main()

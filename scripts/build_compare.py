#!/usr/bin/env python3
"""
otto-ui-craft: Self-contained side-by-side comparison board generator.

Generates a single offline HTML file to compare:
  - 3 distinct design directions (HTML prototypes, running dev URLs, or screenshots)
  - Before vs After UI renovation / revision states

Features:
  - Desktop (1440x900) / Mobile (390x844) true-ratio preview switcher
  - Squint / Massing Blur mode (checks visual hierarchy & anti-clone without reading text)
  - Full-size lightbox modal + Left/Right/Escape keyboard navigation
  - One-click "Select & Copy Handoff Prompt" button

Usage:
  python scripts/build_compare.py \
    --title "首页设计方向对比" \
    --out compare.html \
    --item "方案 A · 暗房银盐=dir-a/index.html" \
    --item "方案 B · 瑞士版画=dir-b/index.html" \
    --item "方案 C · 冷白浮雕=dir-c/index.html"
"""

from __future__ import annotations

import argparse
import html
import json
import os
from pathlib import Path
from typing import List, Dict

IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif", ".svg"}


def parse_item(raw: str, out_dir: Path) -> Dict[str, str]:
    if "=" not in raw:
        raise ValueError(f"Invalid --item '{raw}'. Expected format: 'Label=path_or_url'")
    label, src = raw.split("=", 1)
    label = label.strip()
    src = src.strip()
    if not label or not src:
        raise ValueError(f"Empty label or source in --item '{raw}'")

    note = ""
    if "|" in label:
        label, note = [part.strip() for part in label.split("|", 1)]

    is_url = src.startswith(("http://", "https://", "data:"))
    if is_url:
        resolved = src
        ext = Path(src.split("?", 1)[0]).suffix.lower()
    else:
        src_path = Path(src).resolve()
        ext = src_path.suffix.lower()
        try:
            resolved = os.path.relpath(src_path, out_dir.resolve()).replace("\\", "/")
        except ValueError:
            resolved = src_path.as_uri()

    kind = "image" if ext in IMAGE_EXTS else "iframe"
    return {"label": label, "note": note, "src": resolved, "kind": kind}


def build_html(title: str, mode: str, items: List[Dict[str, str]]) -> str:
    safe_title = html.escape(title)
    data_json = json.dumps(items, ensure_ascii=False)
    badge = "前后对比模式" if mode == "revision" else "多方向对比模式"

    return f"""<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>{safe_title}</title>
  <style>
    :root {{
      --bg: #f6f5f2;
      --surface: #ffffff;
      --ink: #17181a;
      --muted: #666a70;
      --border: rgba(23, 24, 26, 0.10);
      --accent: #184e3b;
      --accent-ink: #ffffff;
    }}
    * {{ box-sizing: border-box; }}
    body {{
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      background: var(--bg);
      color: var(--ink);
      -webkit-font-smoothing: antialiased;
    }}
    header {{
      position: sticky;
      top: 0;
      z-index: 20;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 14px 24px;
      background: rgba(246, 245, 242, 0.92);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--border);
    }}
    .title-group {{ display: flex; align-items: baseline; gap: 10px; }}
    h1 {{ margin: 0; font-size: 16px; font-weight: 600; letter-spacing: -0.01em; }}
    .mode-tag {{ font-size: 12px; color: var(--muted); }}
    .controls {{ display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }}
    .seg {{
      display: inline-flex;
      background: rgba(23, 24, 26, 0.06);
      padding: 3px;
      border-radius: 8px;
      gap: 2px;
    }}
    button {{
      font: inherit;
      font-size: 13px;
      border: 0;
      border-radius: 6px;
      padding: 6px 12px;
      background: transparent;
      color: var(--ink);
      cursor: pointer;
      transition: background 140ms ease, color 140ms ease;
    }}
    button:hover {{ background: rgba(23, 24, 26, 0.07); }}
    button.active {{ background: var(--surface); box-shadow: 0 1px 2px rgba(0,0,0,0.08); font-weight: 500; }}
    button.toggle.on {{ background: var(--ink); color: #fff; }}
    main {{
      padding: 24px;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
      gap: 20px;
      max-width: 1800px;
      margin: 0 auto;
    }}
    body[data-viewport="mobile"] main {{
      grid-template-columns: repeat(auto-fit, minmax(300px, 390px));
      justify-content: center;
    }}
    .card {{
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }}
    .card-head {{
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 12px 14px;
      border-bottom: 1px solid var(--border);
    }}
    .card-title {{ font-size: 14px; font-weight: 600; }}
    .card-note {{ font-size: 12px; color: var(--muted); margin-top: 2px; }}
    .card-actions {{ display: flex; gap: 6px; flex-shrink: 0; }}
    .btn-outline {{ border: 1px solid var(--border); background: var(--surface); }}
    .btn-primary {{ background: var(--accent); color: var(--accent-ink); }}
    .btn-primary:hover {{ background: #133e2f; }}
    .stage-wrap {{
      position: relative;
      width: 100%;
      background: #eae9e5;
      overflow: hidden;
    }}
    .stage-inner {{
      transform-origin: top left;
      transition: filter 180ms ease;
    }}
    body.squint .stage-inner {{
      filter: blur(7px) saturate(0.25);
    }}
    iframe {{
      display: block;
      border: 0;
      background: #fff;
    }}
    .stage-img {{
      display: block;
      width: 100%;
      height: auto;
      transition: filter 180ms ease;
    }}
    body.squint .stage-img {{
      filter: blur(7px) saturate(0.25);
    }}
    .lightbox {{
      position: fixed;
      inset: 0;
      z-index: 50;
      background: rgba(15, 16, 18, 0.86);
      display: none;
      flex-direction: column;
    }}
    .lightbox.open {{ display: flex; }}
    .lb-bar {{
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 20px;
      color: #fff;
      border-bottom: 1px solid rgba(255,255,255,0.12);
    }}
    .lb-bar button {{ color: #fff; border: 1px solid rgba(255,255,255,0.2); }}
    .lb-body {{
      flex: 1;
      overflow: auto;
      display: flex;
      justify-content: center;
      align-items: flex-start;
      padding: 20px;
    }}
    .toast {{
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%) translateY(16px);
      background: var(--ink);
      color: #fff;
      padding: 10px 16px;
      border-radius: 8px;
      font-size: 13px;
      opacity: 0;
      pointer-events: none;
      transition: opacity 180ms ease, transform 180ms ease;
      z-index: 60;
    }}
    .toast.show {{ opacity: 1; transform: translateX(-50%) translateY(0); }}
  </style>
</head>
<body data-viewport="desktop">
  <header>
    <div class="title-group">
      <h1>{safe_title}</h1>
      <span class="mode-tag">{badge} · 快捷键 ← / → 切换大图，S 切换眯眼块面</span>
    </div>
    <div class="controls">
      <div class="seg" role="group" aria-label="视口切换">
        <button id="vp-desktop" class="active" type="button">桌面 1440×900</button>
        <button id="vp-mobile" type="button">手机 390×844</button>
      </div>
      <button id="btn-squint" class="toggle" type="button">眯眼看块面（遮字查重）</button>
    </div>
  </header>
  <main id="grid"></main>

  <div id="lightbox" class="lightbox" role="dialog" aria-modal="true" aria-label="实尺寸放大预览">
    <div class="lb-bar">
      <div id="lb-title"></div>
      <div style="display:flex;gap:8px;">
        <button id="lb-prev" type="button">← 上一项</button>
        <button id="lb-next" type="button">下一项 →</button>
        <button id="lb-close" type="button">关闭 (Esc)</button>
      </div>
    </div>
    <div id="lb-body" class="lb-body"></div>
  </div>

  <div id="toast" class="toast" role="status" aria-live="polite"></div>

  <script>
    const ITEMS = {data_json};
    const MODE = {json.dumps(mode)};
    let viewport = "desktop";
    let lbIndex = -1;

    const grid = document.getElementById("grid");
    const toast = document.getElementById("toast");

    function showToast(msg) {{
      toast.textContent = msg;
      toast.classList.add("show");
      clearTimeout(showToast._t);
      showToast._t = setTimeout(() => toast.classList.remove("show"), 2400);
    }}

    function copyChoice(item) {{
      const prompt = MODE === "revision"
        ? `我已看完前后对比，确认采用「${{item.label}}」（${{item.src}}），请按此版本继续推进。`
        : `我选定「${{item.label}}」（${{item.src}}）作为最终视觉方向，请沿用这套北极星继续深化完整页面。`;
      if (navigator.clipboard && navigator.clipboard.writeText) {{
        navigator.clipboard.writeText(prompt).then(() => showToast("已复制选型指令，直接发给 Agent 即可"));
      }} else {{
        window.prompt("复制以下指令发给 Agent：", prompt);
      }}
    }}

    function renderGrid() {{
      grid.innerHTML = "";
      const targetW = viewport === "desktop" ? 1440 : 390;
      const targetH = viewport === "desktop" ? 900 : 844;

      ITEMS.forEach((item, idx) => {{
        const card = document.createElement("section");
        card.className = "card";

        const head = document.createElement("div");
        head.className = "card-head";
        head.innerHTML = `
          <div>
            <div class="card-title"></div>
            ${{item.note ? '<div class="card-note"></div>' : ''}}
          </div>
          <div class="card-actions">
            <button type="button" class="btn-outline" data-zoom="${{idx}}">实际大小</button>
            <button type="button" class="btn-primary" data-pick="${{idx}}">选定并复制</button>
          </div>
        `;
        head.querySelector(".card-title").textContent = item.label;
        if (item.note) head.querySelector(".card-note").textContent = item.note;
        card.appendChild(head);

        const wrap = document.createElement("div");
        wrap.className = "stage-wrap";
        if (item.kind === "image") {{
          const img = document.createElement("img");
          img.className = "stage-img";
          img.src = item.src;
          img.alt = item.label;
          wrap.appendChild(img);
        }} else {{
          const inner = document.createElement("div");
          inner.className = "stage-inner";
          const iframe = document.createElement("iframe");
          iframe.src = item.src;
          iframe.title = item.label;
          iframe.width = targetW;
          iframe.height = targetH;
          inner.appendChild(iframe);
          wrap.appendChild(inner);
          wrap.dataset.targetW = targetW;
          wrap.dataset.targetH = targetH;
        }}
        card.appendChild(wrap);
        grid.appendChild(card);
      }});

      grid.querySelectorAll("[data-zoom]").forEach((btn) =>
        btn.addEventListener("click", () => openLightbox(Number(btn.dataset.zoom)))
      );
      grid.querySelectorAll("[data-pick]").forEach((btn) =>
        btn.addEventListener("click", () => copyChoice(ITEMS[Number(btn.dataset.pick)]))
      );
      rescaleIframes();
    }}

    function rescaleIframes() {{
      grid.querySelectorAll(".stage-wrap[data-target-w]").forEach((wrap) => {{
        const tw = Number(wrap.dataset.targetW);
        const th = Number(wrap.dataset.targetH);
        const w = wrap.clientWidth || 400;
        const scale = Math.min(1, w / tw);
        const inner = wrap.querySelector(".stage-inner");
        inner.style.transform = `scale(${{scale}})`;
        wrap.style.height = `${{Math.round(th * scale)}}px`;
      }});
    }}

    function openLightbox(index) {{
      lbIndex = (index + ITEMS.length) % ITEMS.length;
      const item = ITEMS[lbIndex];
      const lb = document.getElementById("lightbox");
      const body = document.getElementById("lb-body");
      document.getElementById("lb-title").textContent = `${{lbIndex + 1}} / ${{ITEMS.length}} · ${{item.label}}`;
      body.innerHTML = "";
      if (item.kind === "image") {{
        const img = document.createElement("img");
        img.src = item.src;
        img.alt = item.label;
        img.style.maxWidth = "100%";
        body.appendChild(img);
      }} else {{
        const iframe = document.createElement("iframe");
        iframe.src = item.src;
        iframe.title = item.label;
        iframe.width = viewport === "desktop" ? 1440 : 390;
        iframe.height = viewport === "desktop" ? 900 : 844;
        body.appendChild(iframe);
      }}
      lb.classList.add("open");
    }}

    function closeLightbox() {{
      document.getElementById("lightbox").classList.remove("open");
      lbIndex = -1;
    }}

    document.getElementById("vp-desktop").addEventListener("click", () => {{
      viewport = "desktop";
      document.body.dataset.viewport = "desktop";
      document.getElementById("vp-desktop").classList.add("active");
      document.getElementById("vp-mobile").classList.remove("active");
      renderGrid();
    }});
    document.getElementById("vp-mobile").addEventListener("click", () => {{
      viewport = "mobile";
      document.body.dataset.viewport = "mobile";
      document.getElementById("vp-mobile").classList.add("active");
      document.getElementById("vp-desktop").classList.remove("active");
      renderGrid();
    }});
    document.getElementById("btn-squint").addEventListener("click", (e) => {{
      const on = document.body.classList.toggle("squint");
      e.currentTarget.classList.toggle("on", on);
    }});
    document.getElementById("lb-close").addEventListener("click", closeLightbox);
    document.getElementById("lb-prev").addEventListener("click", () => openLightbox(lbIndex - 1));
    document.getElementById("lb-next").addEventListener("click", () => openLightbox(lbIndex + 1));

    window.addEventListener("resize", rescaleIframes);
    window.addEventListener("keydown", (e) => {{
      if (e.key === "Escape" && lbIndex >= 0) closeLightbox();
      if (e.key === "ArrowLeft" && lbIndex >= 0) openLightbox(lbIndex - 1);
      if (e.key === "ArrowRight" && lbIndex >= 0) openLightbox(lbIndex + 1);
      if (e.key.toLowerCase() === "s" && !e.metaKey && !e.ctrlKey && lbIndex < 0) {{
        document.getElementById("btn-squint").click();
      }}
    }});

    renderGrid();
  </script>
</body>
</html>
"""


def main() -> None:
    parser = argparse.ArgumentParser(description="Build an offline side-by-side UI comparison board.")
    parser.add_argument("--title", default="UI 设计对比页", help="Page title")
    parser.add_argument("--mode", choices=["direction", "revision"], default="direction", help="Comparison mode")
    parser.add_argument("--out", required=True, help="Output HTML file path")
    parser.add_argument(
        "--item",
        action="append",
        required=True,
        help="Repeatable item in format 'Label=path_or_url' (optional subtitle: 'Label|Note=path')",
    )
    args = parser.parse_args()

    out_path = Path(args.out).resolve()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    parsed = [parse_item(raw, out_path.parent) for raw in args.item]
    out_path.write_text(build_html(args.title, args.mode, parsed), encoding="utf-8")
    print(f"Generated comparison board ({len(parsed)} items): {out_path}")


if __name__ == "__main__":
    main()

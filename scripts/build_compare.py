#!/usr/bin/env python3
"""
otto-ui-craft v1.2.0: Safe side-by-side comparison board generator.

Security & reliability defaults:
  - Script-context safe JSON encoding (escapes <, >, &, U+2028, U+2029)
  - Sandboxed iframes by default (sandbox="allow-scripts allow-forms", no same-origin parent access)
  - Refuses to overwrite existing --out unless --force is explicitly passed
  - Segment-level URL encoding for relative local paths (#, spaces, non-ASCII safe)
  - Supports dual-viewport image items ('Label=desktop.png|mobile.png')
  - Native <dialog> lightbox with focus return & clipboard fallback

Usage:
  python scripts/build_compare.py \
    --title "首页设计方向对比" \
    --out compare.html \
    --item "方案 A|红外胶片=dir-a/index.html" \
    --item "方案 B|蓝晒档案=dir-b/index.html"
"""

from __future__ import annotations

import argparse
import html
import json
import os
import sys
from pathlib import Path
from typing import Dict, List
from urllib.parse import quote

IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif", ".svg"}


def safe_json_for_script(obj: object) -> str:
    """Serialize JSON safely for embedding inside an inline HTML <script> block."""
    raw = json.dumps(obj, ensure_ascii=False)
    return (
        raw.replace("&", "\\u0026")
        .replace("<", "\\u003c")
        .replace(">", "\\u003e")
        .replace("\u2028", "\\u2028")
        .replace("\u2029", "\\u2029")
    )


def encode_relative_url(src_path: Path, out_dir: Path) -> str:
    try:
        rel_str = os.path.relpath(src_path.resolve(), out_dir.resolve())
    except ValueError:
        # Cross-drive fallback on Windows (note: HTTP-served comparison page cannot load file://)
        return src_path.resolve().as_uri()
    parts = Path(rel_str).parts
    encoded_parts = [part if part in (".", "..") else quote(part, safe="") for part in parts]
    return "/".join(encoded_parts)


def resolve_single_source(src: str, out_dir: Path) -> tuple[str, str]:
    src = src.strip()
    is_url = src.startswith(("http://", "https://", "data:"))
    if is_url:
        ext = Path(src.split("?", 1)[0].split("#", 1)[0]).suffix.lower()
        return src, ("image" if ext in IMAGE_EXTS else "iframe")
    src_path = Path(src)
    ext = src_path.suffix.lower()
    return encode_relative_url(src_path, out_dir), ("image" if ext in IMAGE_EXTS else "iframe")


def parse_item(raw: str, out_dir: Path) -> Dict[str, str]:
    if "=" not in raw:
        raise ValueError(f"Invalid --item '{raw}'. Expected format: 'Label=path_or_url'")
    label, src_spec = raw.split("=", 1)
    label = label.strip()
    src_spec = src_spec.strip()
    if not label or not src_spec:
        raise ValueError(f"Empty label or source in --item '{raw}'")

    note = ""
    if "|" in label:
        label, note = [part.strip() for part in label.split("|", 1)]

    mobile_src = ""
    if "|" in src_spec and not src_spec.startswith("data:"):
        desktop_part, mobile_part = [part.strip() for part in src_spec.split("|", 1)]
        resolved, kind = resolve_single_source(desktop_part, out_dir)
        mobile_src, _ = resolve_single_source(mobile_part, out_dir)
    else:
        resolved, kind = resolve_single_source(src_spec, out_dir)

    return {
        "label": label,
        "note": note,
        "src": resolved,
        "mobileSrc": mobile_src,
        "kind": kind,
    }


def build_html(title: str, mode: str, items: List[Dict[str, str]], allow_same_origin: bool) -> str:
    safe_title = html.escape(title)
    data_json = safe_json_for_script(items)
    mode_json = safe_json_for_script(mode)
    sandbox_attr = (
        "allow-scripts allow-forms allow-same-origin"
        if allow_same_origin
        else "allow-scripts allow-forms"
    )
    sandbox_json = safe_json_for_script(sandbox_attr)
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
      --muted: #5f646b;
      --border: rgba(23, 24, 26, 0.11);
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
      padding: 14px 20px;
      background: rgba(246, 245, 242, 0.94);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--border);
    }}
    .title-group {{ display: flex; flex-wrap: wrap; align-items: baseline; gap: 10px; }}
    h1 {{ margin: 0; font-size: 16px; font-weight: 600; }}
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
      padding: 7px 12px;
      min-height: 36px;
      background: transparent;
      color: var(--ink);
      cursor: pointer;
    }}
    button:hover {{ background: rgba(23, 24, 26, 0.07); }}
    button.active {{ background: var(--surface); box-shadow: 0 1px 2px rgba(0,0,0,0.08); font-weight: 500; }}
    button.toggle.on {{ background: var(--ink); color: #fff; }}
    button:focus-visible {{ outline: 2px solid var(--accent); outline-offset: 2px; }}
    main {{
      padding: 20px;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
      gap: 20px;
      max-width: 1800px;
      margin: 0 auto;
    }}
    body[data-viewport="mobile"] main {{
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 390px));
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
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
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
    .stage-inner {{ transform-origin: top left; transition: filter 180ms ease; }}
    body.squint .stage-inner, body.squint .stage-img {{ filter: blur(7px) saturate(0.25); }}
    iframe {{ display: block; border: 0; background: #fff; }}
    .stage-img {{ display: block; width: 100%; height: auto; transition: filter 180ms ease; }}
    .shot-meta {{
      padding: 6px 12px;
      font-size: 11px;
      color: var(--muted);
      background: #faf9f6;
      border-top: 1px solid var(--border);
    }}
    dialog.lightbox {{
      width: min(96vw, 1520px);
      max-width: 96vw;
      height: 92vh;
      max-height: 92vh;
      padding: 0;
      border: 1px solid rgba(255,255,255,0.16);
      border-radius: 12px;
      background: #121417;
      color: #fff;
      overflow: hidden;
    }}
    dialog.lightbox::backdrop {{ background: rgba(10, 12, 14, 0.82); }}
    .lb-wrap {{ display: flex; flex-direction: column; height: 100%; }}
    .lb-bar {{
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 12px 18px;
      border-bottom: 1px solid rgba(255,255,255,0.12);
    }}
    .lb-bar button {{ color: #fff; border: 1px solid rgba(255,255,255,0.22); }}
    .lb-body {{
      flex: 1;
      overflow: auto;
      display: flex;
      justify-content: center;
      align-items: flex-start;
      padding: 18px;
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
      <span class="mode-tag">{badge} · 静态截图请以实际尺寸标注为准，含网络请求或 ES Module 的交互页请用本地同源 HTTP 打开</span>
    </div>
    <div class="controls">
      <div class="seg" role="group" aria-label="视口切换">
        <button id="vp-desktop" class="active" type="button">桌面 1440×900</button>
        <button id="vp-mobile" type="button">手机 390×844</button>
      </div>
      <button id="btn-squint" class="toggle" type="button">眯眼看块面</button>
    </div>
  </header>
  <main id="grid"></main>

  <dialog id="lightbox" class="lightbox" aria-label="放大预览">
    <div class="lb-wrap">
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
  </dialog>

  <div id="toast" class="toast" role="status" aria-live="polite"></div>

  <script>
    const ITEMS = {data_json};
    const MODE = {mode_json};
    const SANDBOX = {sandbox_json};
    let viewport = "desktop";
    let lbIndex = -1;
    let lastTrigger = null;

    const grid = document.getElementById("grid");
    const toast = document.getElementById("toast");
    const lb = document.getElementById("lightbox");

    function showToast(msg) {{
      toast.textContent = msg;
      toast.classList.add("show");
      clearTimeout(showToast._t);
      showToast._t = setTimeout(() => toast.classList.remove("show"), 2600);
    }}

    function copyChoice(item) {{
      const prompt = MODE === "revision"
        ? `我已看完前后对比，确认采用「${{item.label}}」（${{item.src}}），请按此版本继续推进。`
        : `我选定「${{item.label}}」（${{item.src}}）作为视觉方向，请按此版本继续深化。`;
      if (navigator.clipboard && navigator.clipboard.writeText) {{
        navigator.clipboard.writeText(prompt)
          .then(() => showToast("已复制选型指令，直接发给 Agent 即可"))
          .catch(() => window.prompt("剪贴板被拒，请手动复制以下指令：", prompt));
      }} else {{
        window.prompt("复制以下指令发给 Agent：", prompt);
      }}
    }}

    function currentSrc(item) {{
      if (viewport === "mobile" && item.mobileSrc) return item.mobileSrc;
      return item.src;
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
        const left = document.createElement("div");
        const titleEl = document.createElement("div");
        titleEl.className = "card-title";
        titleEl.textContent = item.label;
        left.appendChild(titleEl);
        if (item.note) {{
          const noteEl = document.createElement("div");
          noteEl.className = "card-note";
          noteEl.textContent = item.note;
          left.appendChild(noteEl);
        }}
        const actions = document.createElement("div");
        actions.className = "card-actions";
        const zoomBtn = document.createElement("button");
        zoomBtn.type = "button";
        zoomBtn.className = "btn-outline";
        zoomBtn.textContent = "放大预览";
        zoomBtn.addEventListener("click", () => openLightbox(idx, zoomBtn));
        const pickBtn = document.createElement("button");
        pickBtn.type = "button";
        pickBtn.className = "btn-primary";
        pickBtn.textContent = "选定并复制";
        pickBtn.addEventListener("click", () => copyChoice(item));
        actions.append(zoomBtn, pickBtn);
        head.append(left, actions);
        card.appendChild(head);

        const wrap = document.createElement("div");
        wrap.className = "stage-wrap";
        const src = currentSrc(item);

        if (item.kind === "image") {{
          const img = document.createElement("img");
          img.className = "stage-img";
          img.src = src;
          img.alt = item.label;
          wrap.appendChild(img);
          card.appendChild(wrap);
          const meta = document.createElement("div");
          meta.className = "shot-meta";
          meta.textContent = viewport === "mobile" && !item.mobileSrc
            ? "未提供单独手机截图，当前仍显示同一张静态源图"
            : `静态截图源：${{src}}`;
          img.addEventListener("load", () => {{
            const sizeNote = `${{img.naturalWidth}}×${{img.naturalHeight}}px`;
            meta.textContent = viewport === "mobile" && !item.mobileSrc
              ? `未提供单独手机截图（源图实尺寸 ${{sizeNote}}）`
              : `静态截图实尺寸：${{sizeNote}}`;
          }});
          card.appendChild(meta);
        }} else {{
          const inner = document.createElement("div");
          inner.className = "stage-inner";
          const iframe = document.createElement("iframe");
          iframe.setAttribute("sandbox", SANDBOX);
          iframe.src = src;
          iframe.title = item.label;
          iframe.width = targetW;
          iframe.height = targetH;
          inner.appendChild(iframe);
          wrap.appendChild(inner);
          wrap.dataset.targetW = targetW;
          wrap.dataset.targetH = targetH;
          card.appendChild(wrap);
        }}
        grid.appendChild(card);
      }});
      rescaleIframes();
    }}

    function rescaleIframes() {{
      grid.querySelectorAll(".stage-wrap[data-target-w]").forEach((wrap) => {{
        const tw = Number(wrap.dataset.targetW);
        const th = Number(wrap.dataset.targetH);
        const w = wrap.clientWidth || 340;
        const scale = Math.min(1, w / tw);
        const inner = wrap.querySelector(".stage-inner");
        inner.style.transform = `scale(${{scale}})`;
        wrap.style.height = `${{Math.round(th * scale)}}px`;
      }});
    }}

    function openLightbox(index, trigger) {{
      if (trigger) lastTrigger = trigger;
      lbIndex = (index + ITEMS.length) % ITEMS.length;
      const item = ITEMS[lbIndex];
      const body = document.getElementById("lb-body");
      document.getElementById("lb-title").textContent = `${{lbIndex + 1}} / ${{ITEMS.length}} · ${{item.label}}`;
      body.innerHTML = "";
      const src = currentSrc(item);
      if (item.kind === "image") {{
        const img = document.createElement("img");
        img.src = src;
        img.alt = item.label;
        img.style.maxWidth = "100%";
        body.appendChild(img);
      }} else {{
        const iframe = document.createElement("iframe");
        iframe.setAttribute("sandbox", SANDBOX);
        iframe.src = src;
        iframe.title = item.label;
        iframe.width = viewport === "desktop" ? 1440 : 390;
        iframe.height = viewport === "desktop" ? 900 : 844;
        body.appendChild(iframe);
      }}
      if (!lb.open) lb.showModal();
      document.getElementById("lb-close").focus();
    }}

    lb.addEventListener("close", () => {{
      lbIndex = -1;
      if (lastTrigger && typeof lastTrigger.focus === "function") lastTrigger.focus();
    }});

    document.getElementById("lb-close").addEventListener("click", () => lb.close());
    document.getElementById("lb-prev").addEventListener("click", () => openLightbox(lbIndex - 1));
    document.getElementById("lb-next").addEventListener("click", () => openLightbox(lbIndex + 1));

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

    window.addEventListener("resize", rescaleIframes);
    window.addEventListener("keydown", (e) => {{
      if (lb.open && e.key === "ArrowLeft") openLightbox(lbIndex - 1);
      if (lb.open && e.key === "ArrowRight") openLightbox(lbIndex + 1);
    }});

    renderGrid();
  </script>
</body>
</html>
"""


def main() -> None:
    parser = argparse.ArgumentParser(description="Build a safe side-by-side UI comparison board.")
    parser.add_argument("--title", default="UI 设计对比页", help="Page title")
    parser.add_argument("--mode", choices=["direction", "revision"], default="direction", help="Comparison mode")
    parser.add_argument("--out", required=True, help="Output HTML file path")
    parser.add_argument(
        "--force",
        action="store_true",
        help="Allow overwriting an existing --out file (refused by default)",
    )
    parser.add_argument(
        "--allow-same-origin",
        action="store_true",
        help="Add allow-same-origin to iframe sandbox (only for trusted same-origin HTTP apps)",
    )
    parser.add_argument(
        "--item",
        action="append",
        required=True,
        help="Repeatable item: 'Label=path_or_url' (optional note: 'Label|Note=path'; dual images: 'Label=desktop.png|mobile.png')",
    )
    args = parser.parse_args()

    out_path = Path(args.out).resolve()
    if out_path.exists() and not args.force:
        print(f"Refusing to overwrite existing file without --force: {out_path}", file=sys.stderr)
        sys.exit(2)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    parsed = [parse_item(raw, out_path.parent) for raw in args.item]
    out_path.write_text(
        build_html(args.title, args.mode, parsed, allow_same_origin=args.allow_same_origin),
        encoding="utf-8",
    )
    print(f"Generated comparison board ({len(parsed)} items): {out_path}")


if __name__ == "__main__":
    main()

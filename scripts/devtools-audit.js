async () => {
  // otto-ui-craft: Chrome DevTools MCP comprehensive UI/UX, A11y & Anti-Slop probe
  // Invoke via chrome-devtools evaluate_script with default format: "function".
  try {
    if (document.fonts && document.fonts.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]);
    }
  } catch (_) {}

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isMobile = vw <= 480;
  const doc = document.documentElement;
  const css = (el, pseudo) => window.getComputedStyle(el, pseudo || null);

  const shown = (el) => {
    const r = el.getBoundingClientRect();
    const s = css(el);
    return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
  };

  const effectiveOpacity = (el) => {
    let a = 1;
    for (let node = el; node && node.nodeType === 1; node = node.parentElement) {
      const o = parseFloat(css(node).opacity);
      if (Number.isFinite(o)) a *= o;
    }
    return a;
  };

  const describe = (el) => {
    const tag = el.tagName.toLowerCase();
    const id = el.id ? "#" + el.id : "";
    const cls =
      typeof el.className === "string" && el.className.trim()
        ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".")
        : "";
    const text = (el.innerText || el.textContent || "")
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, 28);
    return tag + id + cls + (text ? `「${text}」` : "");
  };

  const ownText = (el) => {
    let out = "";
    for (const n of el.childNodes) {
      if (n.nodeType === 3) out += n.nodeValue || "";
    }
    return out.trim().replace(/\s+/g, " ");
  };

  // Resolve any CSS color (including oklch / color-mix / lab) via 1x1 canvas
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const colorCache = new Map();
  const parseColor = (val) => {
    if (!ctx || !val) return { r: 0, g: 0, b: 0, a: 0 };
    if (colorCache.has(val)) return colorCache.get(val);
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = "rgba(0,0,0,0)";
    ctx.fillStyle = val;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    const c = { r: d[0], g: d[1], b: d[2], a: d[3] / 255 };
    colorCache.set(val, c);
    return c;
  };

  const blend = (top, bottom) => ({
    r: top.r * top.a + bottom.r * (1 - top.a),
    g: top.g * top.a + bottom.g * (1 - top.a),
    b: top.b * top.a + bottom.b * (1 - top.a),
    a: 1,
  });

  const luminance = ({ r, g, b }) => {
    const ch = (v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
  };

  const contrastRatio = (c1, c2) => {
    const l1 = luminance(c1);
    const l2 = luminance(c2);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };

  const resolveBg = (el) => {
    const stack = [];
    for (let node = el; node && node.nodeType === 1; node = node.parentElement) {
      const s = css(node);
      if (s.backgroundImage && s.backgroundImage !== "none") {
        return null; // Skip gradient/photo backgrounds to avoid false positives
      }
      const bg = parseColor(s.backgroundColor);
      if (bg.a > 0) stack.push(bg);
      if (bg.a >= 0.99) break;
    }
    let result = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = stack.length - 1; i >= 0; i--) {
      result = blend(stack[i], result);
    }
    return result;
  };

  const buckets = {
    blockers: new Map(),
    warnings: new Map(),
    slopSignals: new Map(),
  };

  const record = (group, rule, label, el, note) => {
    const map = buckets[group];
    let item = map.get(rule);
    if (!item) {
      item = { rule, label, count: 0, examples: [] };
      map.set(rule, item);
    }
    item.count++;
    if (item.examples.length < 4) {
      const desc = el ? describe(el) : "";
      item.examples.push(desc + (note ? `（${note}）` : ""));
    }
  };

  const all = [...document.body.querySelectorAll("*")];

  // 1. Horizontal overflow
  const rootNoClip = [doc, document.body].every(
    (el) => !["hidden", "clip"].includes(css(el).overflowX)
  );
  if (doc.scrollWidth > vw + 2 && rootNoClip) {
    let foundOffender = false;
    for (const el of all) {
      if (!shown(el) || effectiveOpacity(el) <= 0.05) continue;
      const r = el.getBoundingClientRect();
      if (r.right > vw + 2) {
        record(
          "blockers",
          "horizontalOverflow",
          `横向溢出（页面宽 ${doc.scrollWidth}px > 视口 ${vw}px）`,
          el,
          `右侧超出 ${(r.right - vw).toFixed(1)}px`
        );
        foundOffender = true;
        if (buckets.blockers.get("horizontalOverflow").examples.length >= 4) break;
      }
    }
    if (!foundOffender) {
      record(
        "blockers",
        "horizontalOverflow",
        `横向溢出（页面宽 ${doc.scrollWidth}px > 视口 ${vw}px）`,
        document.body,
        `超出 ${doc.scrollWidth - vw}px`
      );
    }
  }

  // 2. Broken images & failed webfonts
  for (const img of document.images) {
    if (img.complete && img.naturalWidth === 0 && shown(img)) {
      record(
        "blockers",
        "brokenImages",
        "图片加载失败（naturalWidth === 0）",
        img,
        (img.getAttribute("src") || "").slice(0, 80)
      );
    }
    if (
      shown(img) &&
      !img.hasAttribute("alt") &&
      img.getAttribute("aria-hidden") !== "true" &&
      img.getAttribute("role") !== "presentation"
    ) {
      record("warnings", "missingAlt", "可见图片缺少 alt 属性", img);
    }
  }

  if (document.fonts) {
    for (const f of document.fonts) {
      if (f.status === "error") {
        record("blockers", "failedFonts", "自定义字体加载失败", null, f.family);
      }
    }
  }

  // 3. Typography, contrast, mobile input zoom, measure & stuck opacity
  const nonTextInputs = new Set([
    "hidden",
    "checkbox",
    "radio",
    "range",
    "color",
    "file",
    "button",
    "submit",
    "reset",
    "image",
  ]);

  let lastHeadingLevel = 0;

  for (const el of all) {
    const tag = el.tagName;
    const s = css(el);
    const r = el.getBoundingClientRect();
    const isVis = r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
    const alpha = isVis ? effectiveOpacity(el) : 0;

    // 3a. Stuck invisible above-the-fold elements
    if (
      r.top < vh &&
      r.bottom > 0 &&
      r.width >= 40 &&
      r.height >= 16 &&
      s.display !== "none" &&
      s.visibility !== "hidden" &&
      alpha < 0.05 &&
      !el.closest("[role='dialog'],[role='tooltip'],[role='menu'],[hidden],dialog:not([open]),details:not([open])")
    ) {
      const hasContent = ownText(el).length >= 4 || (tag === "IMG" && el.complete);
      if (hasContent && !/absolute|fixed/.test(s.position) && s.pointerEvents !== "none") {
        record(
          "blockers",
          "stuckHiddenAboveFold",
          "首屏内容停留在透明状态（opacity < 0.05，疑似出场动画未触发）",
          el
        );
      }
    }

    if (!isVis || alpha <= 0.05) continue;

    // 3b. Heading hierarchy skips
    if (/^H[1-6]$/.test(tag)) {
      const lvl = parseInt(tag[1], 10);
      if (lastHeadingLevel > 0 && lvl > lastHeadingLevel + 1) {
        record(
          "warnings",
          "skippedHeadings",
          "标题层级跳级（影响屏幕阅读器与文档大纲）",
          el,
          `h${lastHeadingLevel} -> h${lvl}`
        );
      }
      lastHeadingLevel = lvl;
    }

    // 3c. Mobile input zoom (< 16px)
    const isTextControl =
      tag === "TEXTAREA" ||
      tag === "SELECT" ||
      (tag === "INPUT" && !nonTextInputs.has((el.getAttribute("type") || "text").toLowerCase()));
    const fontSize = parseFloat(s.fontSize);

    if (isMobile && isTextControl && fontSize < 16) {
      record(
        "blockers",
        "mobileInputZoom",
        "移动端输入框字号小于 16px（聚焦时 iOS Safari 会自动放大视口）",
        el,
        `${fontSize.toFixed(1)}px`
      );
    }

    // 3d. Text checks
    const text = ownText(el);
    if (text.length >= 2 || isTextControl) {
      if (fontSize < 11 && !el.closest("svg")) {
        record("warnings", "smallText", "存在小于 11px 的过小文字", el, `${fontSize.toFixed(1)}px`);
      }

      // Contrast check
      const bg = resolveBg(el);
      if (bg && text.length >= 2) {
        const fgRaw = parseColor(s.color);
        const fg = blend({ ...fgRaw, a: fgRaw.a * alpha }, bg);
        const cr = contrastRatio(fg, bg);
        const weight = parseInt(s.fontWeight, 10) || 400;
        const isLarge = fontSize >= 24 || (fontSize >= 18.66 && weight >= 700);
        const minReq = isLarge ? 3.0 : 4.5;
        if (cr < minReq - 0.05) {
          record(
            cr < 2.8 ? "blockers" : "warnings",
            "contrastLow",
            `文字对比度低于 WCAG AA 要求（当前要求 ≥ ${minReq}:1）`,
            el,
            `${cr.toFixed(2)}:1 @ ${fontSize.toFixed(0)}px`
          );
        }
      }

      // Multi-line leading & overly wide prose measure
      const hasCJK = /[\u4e00-\u9fff]/.test(text);
      if (
        text.length >= (hasCJK ? 28 : 65) &&
        !el.closest("code,pre,table,nav,button,label,figcaption,kbd")
      ) {
        const lh = s.lineHeight === "normal" ? fontSize * 1.2 : parseFloat(s.lineHeight);
        if (r.height >= lh * 1.8) {
          const ratioLh = lh / fontSize;
          if (ratioLh < (hasCJK ? 1.4 : 1.3)) {
            record(
              "warnings",
              "tightLeading",
              "多行正文行高偏紧（建议中文 ≥1.5，英文 ≥1.4）",
              el,
              `line-height: ${ratioLh.toFixed(2)}`
            );
          }
          const maxReadablePx = hasCJK ? fontSize * 46 : fontSize * 48;
          if (r.width > maxReadablePx && vw >= 1024) {
            record(
              "warnings",
              "overlyWideMeasure",
              "多行正文单行过宽（建议控制 max-width 为 60–75ch 提升扫读舒适度）",
              el,
              `宽 ${Math.round(r.width)}px`
            );
          }
        }
      }
    }

    // 3e. Interactive accessibility & mobile touch target size
    const isInteractive =
      tag === "BUTTON" ||
      (tag === "A" && el.hasAttribute("href")) ||
      tag === "INPUT" ||
      tag === "SELECT" ||
      tag === "TEXTAREA" ||
      el.getAttribute("role") === "button";

    if (isInteractive && !el.matches(":disabled") && el.getAttribute("aria-hidden") !== "true") {
      const accessibleName = (
        el.getAttribute("aria-label") ||
        el.getAttribute("title") ||
        el.getAttribute("placeholder") ||
        el.innerText ||
        el.value ||
        ""
      ).trim();
      const hasLabelEl =
        el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      const wrappedInLabel = el.closest("label");
      if (!accessibleName && !el.getAttribute("aria-labelledby") && !hasLabelEl && !wrappedInLabel) {
        record(
          "warnings",
          "unlabeledControls",
          "可交互控件缺少可访问名称（屏幕阅读器无法播报用途）",
          el
        );
      }

      if (isMobile && !el.closest("p,li,span") && (r.width < 42 || r.height < 42)) {
        record(
          "warnings",
          "smallTouchTargets",
          "移动端可点控件热区小于 44×44px",
          el,
          `${Math.round(r.width)}×${Math.round(r.height)}px`
        );
      }
    }
  }

  // 4. Open modal/dialog action reachability
  const isReachable = (el, root) => {
    const r = el.getBoundingClientRect();
    if (r.bottom > vh + 1 || r.top < -1 || r.right > vw + 1 || r.left < -1) return false;
    for (let node = el.parentElement; node && node !== root.parentElement; node = node.parentElement) {
      if (!["auto", "scroll", "hidden", "clip"].includes(css(node).overflowY)) continue;
      const nr = node.getBoundingClientRect();
      if (r.bottom > nr.bottom + 1 || r.top < nr.top - 1) return false;
    }
    return true;
  };

  for (const dlg of document.querySelectorAll(
    "dialog[open],[role='dialog'],[role='alertdialog'],[aria-modal='true']"
  )) {
    if (dlg.closest("[hidden],[aria-hidden='true']") || !shown(dlg) || effectiveOpacity(dlg) <= 0.05) {
      continue;
    }
    const buttons = [
      ...dlg.querySelectorAll("button,[role='button'],input[type='submit'],input[type='button']"),
    ].filter((b) => shown(b) && !b.matches(":disabled") && effectiveOpacity(b) > 0.05);
    if (!buttons.length) continue;
    const critical = new Set([
      buttons[buttons.length - 1],
      ...buttons.filter((b) => b.getAttribute("type") === "submit"),
    ]);
    for (const btn of critical) {
      if (!isReachable(btn, dlg)) {
        record(
          "blockers",
          "dialogActionsClipped",
          "打开的弹窗/抽屉主操作按钮被视口或滚动区裁切（需固定底部操作栏）",
          btn
        );
      }
    }
  }

  // 5. Anti-Slop Signals (Pro automated visual-hygiene probes)
  const framedInside =
    "table,dialog,[role='dialog'],[role='alertdialog'],[role='menu'],[role='listbox'],[role='tooltip'],[popover]";
  const hasAllBorders = (el) => {
    const s = css(el);
    if (/absolute|fixed/.test(s.position)) return false;
    return ["Top", "Right", "Bottom", "Left"].every(
      (side) =>
        parseFloat(s["border" + side + "Width"]) >= 1 &&
        !/none|hidden/.test(s["border" + side + "Style"]) &&
        parseColor(s["border" + side + "Color"]).a >= 0.12
    );
  };

  const borderedBlocks = all.filter(
    (el) =>
      el !== document.body &&
      !el.matches("input,select,textarea,button,img,video,canvas,iframe,picture,hr") &&
      !el.closest(framedInside) &&
      shown(el) &&
      effectiveOpacity(el) > 0.05 &&
      (el.innerText || "").trim().length > 0 &&
      hasAllBorders(el)
  );

  const cards = borderedBlocks.filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width >= 120 && r.height >= 48;
  });
  const cardSet = new Set(cards);
  const outerCards = cards.filter((el) => {
    for (let p = el.parentElement; p; p = p.parentElement) if (cardSet.has(p)) return false;
    return true;
  });
  const firstScreenCards = outerCards.filter((el) => {
    const r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < vh;
  });
  if (firstScreenCards.length >= 4) {
    record(
      "slopSignals",
      "boxedGroupsFirstScreen",
      "首屏独立加框内容块偏多（建议先用留白与层级分组，删掉 50% 非交互边框）",
      firstScreenCards[0],
      `首屏共 ${firstScreenCards.length} 块`
    );
  }

  const nestedCounts = new Map();
  for (const el of borderedBlocks) {
    const r = el.getBoundingClientRect();
    if (r.width < 28 || r.height < 24) continue;
    for (let p = el.parentElement; p; p = p.parentElement) {
      if (cardSet.has(p)) {
        nestedCounts.set(p, (nestedCounts.get(p) || 0) + 1);
        break;
      }
    }
  }
  for (const [card, count] of nestedCounts) {
    if (count >= 2) {
      record(
        "slopSignals",
        "nestedCards",
        "检测到卡片套娃（边框容器内部又套嵌多个带框子块）",
        card,
        `内含 ${count} 个带框块`
      );
    }
  }

  // Colored left vertical stripe slop
  for (const el of all) {
    if (!shown(el) || effectiveOpacity(el) <= 0.05 || el.matches("blockquote")) continue;
    const s = css(el);
    const bl = parseFloat(s.borderLeftWidth);
    const bt = parseFloat(s.borderTopWidth);
    const br = parseFloat(s.borderRightWidth);
    const bb = parseFloat(s.borderBottomWidth);
    if (bl >= 3 && bl <= 8 && bt <= 1.5 && br <= 1.5 && bb <= 1.5 && parseColor(s.borderLeftColor).a > 0.3) {
      const r = el.getBoundingClientRect();
      if (r.width >= 140 && r.height >= 40) {
        record(
          "slopSignals",
          "coloredLeftStripe",
          "检测到疑似 AI 套路左侧粗彩条边框（建议取消彩条，用网格对齐或极细 1px 顶线替代）",
          el,
          `border-left: ${bl}px`
        );
      }
    }
  }

  // Eyebrow pill overuse above headings
  const eyebrowPills = [];
  for (const h of document.querySelectorAll("h1,h2,h3")) {
    if (!shown(h)) continue;
    const prev = h.previousElementSibling;
    if (!prev || !shown(prev)) continue;
    const ps = css(prev);
    const pr = prev.getBoundingClientRect();
    const radius = parseFloat(ps.borderTopLeftRadius) || 0;
    const bgAlpha = parseColor(ps.backgroundColor).a;
    const hasBorder = parseFloat(ps.borderTopWidth) >= 1 && parseColor(ps.borderTopColor).a >= 0.1;
    if (
      pr.height >= 16 &&
      pr.height <= 36 &&
      pr.width <= 260 &&
      radius >= pr.height * 0.45 &&
      (bgAlpha > 0.04 || hasBorder) &&
      (prev.innerText || "").trim().length <= 32
    ) {
      eyebrowPills.push(prev);
    }
  }
  if (eyebrowPills.length >= 3) {
    for (const pill of eyebrowPills.slice(0, 4)) {
      record(
        "slopSignals",
        "eyebrowPillOveruse",
        `全页多个标题上方悬挂圆角胶囊眉标（共 ${eyebrowPills.length} 处，建议改为纯文本编号或仅保留 1 处真实状态）`,
        pill
      );
    }
  }

  // Numeric table cells missing tabular-nums
  for (const td of document.querySelectorAll("table td")) {
    if (!shown(td)) continue;
    const txt = (td.innerText || "").trim();
    if (!/^[$¥€£+\-]?\d[\d,.:/%-]*$/.test(txt)) continue;
    const fvn = css(td).fontVariantNumeric || "";
    if (!fvn.includes("tabular-nums")) {
      record(
        "slopSignals",
        "missingTabularNums",
        "数据表格数字单元格未设置 font-variant-numeric: tabular-nums",
        td,
        txt
      );
    }
  }

  // Crude large polygon-only SVG pretending to be a map / hero illustration
  for (const svg of document.querySelectorAll("svg")) {
    if (!shown(svg) || effectiveOpacity(svg) <= 0.05) continue;
    const r = svg.getBoundingClientRect();
    if (r.width < 280 || r.height < 180) continue;
    const polygons = svg.querySelectorAll("polygon").length;
    const paths = svg.querySelectorAll("path").length;
    if (polygons >= 3 && paths <= 6) {
      record(
        "slopSignals",
        "crudeLargeSvgPlaceholder",
        "检测到较大尺寸的多边形简笔画 SVG（疑似用粗糙矢量冒充地图/插画，建议替换为定制生图、实景摄影或真实界面切片）",
        svg,
        `${Math.round(r.width)}×${Math.round(r.height)}px, ${polygons} polygons`
      );
    }
  }

  // Awkward heading clipped right across the bottom edge of initial desktop viewport
  if (vw >= 1024 && vh >= 700) {
    for (const h of document.querySelectorAll("h1,h2,h3")) {
      if (!shown(h) || effectiveOpacity(h) <= 0.05) continue;
      const r = h.getBoundingClientRect();
      if (r.top > vh - 72 && r.top < vh - 4 && r.bottom > vh + 4) {
        record(
          "warnings",
          "belowFoldHeadingClipped",
          "下一区块标题刚好在首屏底边被腰斩裁断（建议微调首屏高度或上下留白，让首屏自然收束）",
          h,
          `top=${Math.round(r.top)}px / vh=${vh}px`
        );
      }
    }
  }

  const toList = (map) => [...map.values()];
  const blockers = toList(buckets.blockers);
  const warnings = toList(buckets.warnings);
  const slopSignals = toList(buckets.slopSignals);

  return {
    url: window.location.href,
    title: document.title,
    viewport: { width: vw, height: vh, devicePixelRatio: window.devicePixelRatio },
    status: blockers.length === 0 ? "PASS_BLOCKERS" : "HAS_BLOCKERS",
    counts: {
      blockers: blockers.reduce((sum, x) => sum + x.count, 0),
      warnings: warnings.reduce((sum, x) => sum + x.count, 0),
      slopSignals: slopSignals.reduce((sum, x) => sum + x.count, 0),
    },
    blockers,
    warnings,
    slopSignals,
  };
}

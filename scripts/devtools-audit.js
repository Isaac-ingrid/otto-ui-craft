async () => {
  // otto-ui-craft v1.2.0: Objective UI/UX & A11y runtime audit probe.
  // Returns confirmed_blockers, needs_review, warnings, and explicit coverage metrics.
  // Invoke via chrome-devtools evaluate_script (default format: "function").
  const t0 = performance.now();
  let fontsReady = false;
  try {
    if (document.fonts && document.fonts.ready) {
      await Promise.race([
        document.fonts.ready.then(() => {
          fontsReady = true;
        }),
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]);
    }
  } catch (_) {}

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isNarrowViewport = vw <= 480;
  const doc = document.documentElement;
  const css = (el, pseudo) => window.getComputedStyle(el, pseudo || null);

  const shown = (el) => {
    const r = el.getBoundingClientRect();
    const s = css(el);
    return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
  };

  const opacityChain = (el) => {
    let alpha = 1;
    let hasIntermediateGroupOpacity = false;
    for (let node = el; node && node.nodeType === 1; node = node.parentElement) {
      const o = parseFloat(css(node).opacity);
      if (Number.isFinite(o)) {
        if (node !== el && o < 0.999 && o > 0) hasIntermediateGroupOpacity = true;
        alpha *= o;
      }
    }
    return { alpha, hasIntermediateGroupOpacity };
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

  // Resolve CSS colors (including oklch / color-mix / lab) via 1x1 canvas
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

  // Standard WCAG 2.x sRGB linearization (0.04045 threshold)
  const luminance = ({ r, g, b }) => {
    const ch = (v) => {
      const s = v / 255;
      return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
  };

  const contrastRatio = (c1, c2) => {
    const l1 = luminance(c1);
    const l2 = luminance(c2);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };

  // Detect whether background behind element can be resolved reliably as solid colors.
  // Returns { reliable: true, color } or { reliable: false, reason }.
  const resolveReliableBg = (el) => {
    const stack = [];
    const rect = el.getBoundingClientRect();
    const cx = Math.min(Math.max(rect.left + rect.width / 2, 0), vw - 1);
    const cy = Math.min(Math.max(rect.top + rect.height / 2, 0), vh - 1);

    // Check if non-ancestor media/positioned backdrop sits underneath center point
    if (document.elementsFromPoint && rect.top < vh && rect.bottom > 0 && rect.left < vw && rect.right > 0) {
      const hit = document.elementsFromPoint(cx, cy);
      for (const h of hit) {
        if (h === el || h.contains(el) || el.contains(h)) continue;
        const hs = css(h);
        if (
          h.matches("img,video,canvas,svg,picture") ||
          (hs.backgroundImage && hs.backgroundImage !== "none") ||
          (hs.backdropFilter && hs.backdropFilter !== "none")
        ) {
          return { reliable: false, reason: "文本下方存在图片/媒体/滤镜或独立背景层" };
        }
      }
    }

    for (let node = el; node && node.nodeType === 1; node = node.parentElement) {
      const s = css(node);
      if (s.backgroundImage && s.backgroundImage !== "none") {
        return { reliable: false, reason: "祖先节点存在 background-image/渐变" };
      }
      if (s.backdropFilter && s.backdropFilter !== "none") {
        return { reliable: false, reason: "祖先节点存在 backdrop-filter" };
      }
      if (s.mixBlendMode && s.mixBlendMode !== "normal") {
        return { reliable: false, reason: "祖先节点存在 mix-blend-mode" };
      }
      for (const pseudo of ["::before", "::after"]) {
        const ps = css(node, pseudo);
        if (
          ps &&
          ps.content &&
          ps.content !== "none" &&
          ps.content !== "normal" &&
          (/absolute|fixed/.test(ps.position)) &&
          ((ps.backgroundImage && ps.backgroundImage !== "none") || parseColor(ps.backgroundColor).a > 0.05)
        ) {
          return { reliable: false, reason: `祖先节点存在定位伪元素 ${pseudo} 遮罩` };
        }
      }
      const bg = parseColor(s.backgroundColor);
      if (bg.a > 0) stack.push(bg);
      if (bg.a >= 0.999) break;
    }

    let result = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = stack.length - 1; i >= 0; i--) {
      result = blend(stack[i], result);
    }
    return { reliable: true, color: result };
  };

  const buckets = {
    confirmed_blockers: new Map(),
    needs_review: new Map(),
    warnings: new Map(),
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

  const MAX_SCAN = 3000;
  const allNodes = [...document.body.querySelectorAll("*")];
  const truncatedScan = allNodes.length > MAX_SCAN;
  const all = truncatedScan ? allNodes.slice(0, MAX_SCAN) : allNodes;

  // 1. Horizontal overflow & root clipping visibility
  const docOverflowX = css(doc).overflowX;
  const bodyOverflowX = css(document.body).overflowX;
  const rootClipsX = ["hidden", "clip"].includes(docOverflowX) || ["hidden", "clip"].includes(bodyOverflowX);

  if (doc.scrollWidth > vw + 2) {
    let foundOffender = false;
    for (const el of all) {
      if (!shown(el) || opacityChain(el).alpha <= 0.05) continue;
      const r = el.getBoundingClientRect();
      if (r.right > vw + 2) {
        record(
          "confirmed_blockers",
          "horizontalOverflow",
          `横向溢出（页面宽 ${doc.scrollWidth}px > 视口 ${vw}px）`,
          el,
          `右侧超出 ${(r.right - vw).toFixed(1)}px`
        );
        foundOffender = true;
        if (buckets.confirmed_blockers.get("horizontalOverflow").examples.length >= 4) break;
      }
    }
    if (!foundOffender) {
      record(
        "confirmed_blockers",
        "horizontalOverflow",
        `横向溢出（页面宽 ${doc.scrollWidth}px > 视口 ${vw}px）`,
        document.body,
        `超出 ${doc.scrollWidth - vw}px`
      );
    }
  } else if (rootClipsX) {
    let clippedOffscreen = 0;
    for (const el of all) {
      if (!shown(el) || opacityChain(el).alpha <= 0.05) continue;
      const r = el.getBoundingClientRect();
      if (r.right > vw + 4 && !el.closest("[style*='overflow'],.overflow-x-auto")) {
        clippedOffscreen++;
        record(
          "needs_review",
          "rootOverflowClipped",
          `根容器设置了 overflow-x: ${docOverflowX}/${bodyOverflowX} 且存在超出视口右缘的元素，需人工核查内容是否被静默裁切`,
          el,
          `right=${Math.round(r.right)}px > vw=${vw}px`
        );
        if (clippedOffscreen >= 3) break;
      }
    }
  }

  // 2. Broken images & failed webfonts
  for (const img of document.images) {
    if (img.complete && img.naturalWidth === 0 && shown(img)) {
      record(
        "confirmed_blockers",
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
        record("confirmed_blockers", "failedFonts", "自定义字体加载失败", null, f.family);
      }
    }
  }

  // 3. Typography, contrast (strict AA + needs_review), accessibility & touch targets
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
  let contrastChecked = 0;
  let contrastNeedsReview = 0;

  for (const el of all) {
    const tag = el.tagName;
    const s = css(el);
    const r = el.getBoundingClientRect();
    const isVis = r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
    const { alpha, hasIntermediateGroupOpacity } = isVis
      ? opacityChain(el)
      : { alpha: 0, hasIntermediateGroupOpacity: false };

    // 3a. Stuck invisible above-the-fold elements
    if (
      r.top < vh &&
      r.bottom > 0 &&
      r.width >= 40 &&
      r.height >= 16 &&
      s.display !== "none" &&
      s.visibility !== "hidden" &&
      alpha < 0.05 &&
      !el.closest("[role='dialog'],[role='tooltip'],[role='menu'],[hidden],dialog:not([open]),details:not([open]),[inert]")
    ) {
      const hasContent = ownText(el).length >= 2 || (tag === "IMG" && el.complete);
      if (hasContent && !/absolute|fixed/.test(s.position) && s.pointerEvents !== "none") {
        record(
          "needs_review",
          "stuckHiddenAboveFold",
          "首屏内容处于极低透明度（opacity < 0.05），需核查是否出场动画未触发或有意隐藏",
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
          "标题层级跳级（影响屏幕阅读器文档大纲）",
          el,
          `h${lastHeadingLevel} -> h${lvl}`
        );
      }
      lastHeadingLevel = lvl;
    }

    // 3c. Narrow viewport input font-size heuristic for iOS Safari zoom risk
    const isTextControl =
      tag === "TEXTAREA" ||
      tag === "SELECT" ||
      (tag === "INPUT" && !nonTextInputs.has((el.getAttribute("type") || "text").toLowerCase()));
    const fontSize = parseFloat(s.fontSize);

    if (isNarrowViewport && isTextControl && fontSize < 16) {
      record(
        "needs_review",
        "iosInputZoomRisk",
        "窄屏（≤480px）输入框字号小于 16px，存在 iOS Safari 聚焦自动放大风险（需在真机确认或提至 ≥16px）",
        el,
        `${fontSize.toFixed(1)}px`
      );
    }

    // 3d. Text contrast & typography checks
    const text = ownText(el);
    if (text.length >= 1) {
      if (fontSize < 11 && !el.closest("svg")) {
        record("warnings", "smallText", "存在小于 11px 的过小文字", el, `${fontSize.toFixed(1)}px`);
      }

      if (hasIntermediateGroupOpacity) {
        contrastNeedsReview++;
        record(
          "needs_review",
          "contrastGroupOpacity",
          "文本位于半透明祖先容器内（组透明合成不可仅衰减前景色），需人工看图复核对比度",
          el
        );
      } else {
        const bgRes = resolveReliableBg(el);
        if (!bgRes.reliable) {
          contrastNeedsReview++;
          record(
            "needs_review",
            "contrastComplexBackground",
            `复杂背景上的文字对比度无法仅靠 CSS 纯色可靠计算（${bgRes.reason}），需人工看图核验`,
            el
          );
        } else {
          contrastChecked++;
          const fgRaw = parseColor(s.color);
          const fg = blend({ ...fgRaw, a: fgRaw.a * alpha }, bgRes.color);
          const cr = contrastRatio(fg, bgRes.color);
          const weight = parseInt(s.fontWeight, 10) || 400;
          const isLarge = fontSize >= 24 || (fontSize >= 18.66 && weight >= 700);
          const minAA = isLarge ? 3.0 : 4.5;
          // Strict WCAG AA without rounding forgiveness
          if (cr < minAA) {
            const severityGroup = cr < 3.0 ? "confirmed_blockers" : "warnings";
            record(
              severityGroup,
              "contrastBelowWCAGAA",
              `纯色背景文字对比度未达 WCAG AA（要求 ≥ ${minAA}:1，当前未达标）`,
              el,
              `${cr.toFixed(2)}:1 @ ${fontSize.toFixed(0)}px`
            );
          }
        }
      }

      // Multi-line prose leading check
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
        }
      }
    }

    // 3e. Interactive accessibility & touch target size (strict 44x44px)
    const isFormField = tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA";
    const isInteractive =
      tag === "BUTTON" ||
      (tag === "A" && el.hasAttribute("href")) ||
      isFormField ||
      el.getAttribute("role") === "button";

    if (isInteractive && !el.matches(":disabled") && el.getAttribute("aria-hidden") !== "true") {
      const ariaLabel = (el.getAttribute("aria-label") || "").trim();
      const labelledBy = (el.getAttribute("aria-labelledby") || "").trim();
      const hasLabelEl =
        el.id && Boolean(document.querySelector(`label[for="${CSS.escape(el.id)}"]`));
      const wrappedInLabel = Boolean(el.closest("label"));

      if (isFormField && (el.getAttribute("type") || "text").toLowerCase() !== "hidden") {
        // Do NOT let placeholder or current value mask a missing real label!
        const isButtonInput = ["submit", "button", "reset"].includes(
          (el.getAttribute("type") || "").toLowerCase()
        );
        if (!isButtonInput && !ariaLabel && !labelledBy && !hasLabelEl && !wrappedInLabel) {
          record(
            "confirmed_blockers",
            "unlabeledFormField",
            "表单控件缺少关联 <label> / aria-label / aria-labelledby（placeholder 不能替代标签）",
            el
          );
        }
      } else {
        const accessibleName = (
          ariaLabel ||
          el.getAttribute("title") ||
          el.innerText ||
          el.value ||
          ""
        ).trim();
        if (!accessibleName && !labelledBy) {
          record(
            "confirmed_blockers",
            "unlabeledInteractiveControl",
            "可交互按钮或链接缺少可访问名称",
            el
          );
        }
      }

      // Strict 44x44px touch target threshold on narrow viewports (skip only inline prose links inside <p>)
      const isInlineProseLink = tag === "A" && Boolean(el.closest("p")) && s.display === "inline";
      if (isNarrowViewport && !isInlineProseLink && (r.width < 44 || r.height < 44)) {
        record(
          "warnings",
          "smallTouchTargets",
          "窄屏可交互控件热区小于 44×44px",
          el,
          `${Math.round(r.width)}×${Math.round(r.height)}px`
        );
      }
    }
  }

  // 4. Open modal/dialog action reachability (distinguish truly clipped vs scrollable!)
  const inspectReachability = (el, root) => {
    const r = el.getBoundingClientRect();
    const inViewport = r.bottom <= vh + 1 && r.top >= -1 && r.right <= vw + 1 && r.left >= -1;
    let hardClipped = false;
    let requiresScroll = !inViewport;

    for (let node = el.parentElement; node && node !== root.parentElement; node = node.parentElement) {
      const ns = css(node);
      const nr = node.getBoundingClientRect();
      const outY = r.bottom > nr.bottom + 1 || r.top < nr.top - 1;
      if (!outY) continue;
      if (ns.overflowY === "hidden" || ns.overflowY === "clip") {
        hardClipped = true;
      } else if (ns.overflowY === "auto" || ns.overflowY === "scroll") {
        requiresScroll = true;
      }
    }
    if (!inViewport) {
      const rs = css(root);
      const rootCanScroll =
        (["auto", "scroll"].includes(rs.overflowY) && root.scrollHeight > root.clientHeight) ||
        (["auto", "scroll"].includes(css(doc).overflowY) && !/fixed/.test(rs.position));
      if (!rootCanScroll && /fixed/.test(rs.position) && ["hidden", "clip", "visible"].includes(rs.overflowY)) {
        if (r.bottom > vh + 1 && !["auto", "scroll"].includes(rs.overflowY)) {
          hardClipped = true;
        }
      }
    }
    return { inViewport, hardClipped, requiresScroll };
  };

  for (const dlg of document.querySelectorAll(
    "dialog[open],[role='dialog'],[role='alertdialog'],[aria-modal='true']"
  )) {
    if (dlg.closest("[hidden],[aria-hidden='true'],[inert]") || !shown(dlg) || opacityChain(dlg).alpha <= 0.05) {
      continue;
    }
    const buttons = [
      ...dlg.querySelectorAll("button,[role='button'],input[type='submit'],input[type='button']"),
    ].filter((b) => shown(b) && !b.matches(":disabled") && opacityChain(b).alpha > 0.05);
    if (!buttons.length) continue;
    const critical = new Set([
      buttons[buttons.length - 1],
      ...buttons.filter((b) => b.getAttribute("type") === "submit"),
    ]);
    for (const btn of critical) {
      const reach = inspectReachability(btn, dlg);
      if (reach.hardClipped) {
        record(
          "confirmed_blockers",
          "dialogActionsUnreachable",
          "打开的弹窗/抽屉主操作按钮被 overflow:hidden/clip 或固定定位硬裁切且无法滚到",
          btn
        );
      } else if (reach.requiresScroll) {
        record(
          "needs_review",
          "dialogActionsRequireScroll",
          "弹窗主操作按钮当前在首屏视口外（需内部滚动到达），请核验滚动与 Tab 可达性",
          btn
        );
      }
    }
  }

  // 5. Optional numeric table alignment hint (kept informational in warnings, only for multi-row numeric columns)
  for (const table of document.querySelectorAll("table")) {
    if (!shown(table)) continue;
    const rows = [...table.querySelectorAll("tbody tr")];
    if (rows.length < 2) continue;
    for (const td of table.querySelectorAll("tbody td")) {
      if (!shown(td)) continue;
      const txt = (td.innerText || "").trim();
      if (!/^[$¥€£+\-]?\d[\d,.:/%-]*$/.test(txt)) continue;
      if (!(css(td).fontVariantNumeric || "").includes("tabular-nums")) {
        record(
          "warnings",
          "missingTabularNums",
          "多行数据表格的数字列未启用 font-variant-numeric: tabular-nums（影响纵向对齐扫读）",
          td,
          txt
        );
      }
    }
  }

  const toList = (map) => [...map.values()];
  const confirmed_blockers = toList(buckets.confirmed_blockers);
  const needs_review = toList(buckets.needs_review);
  const warnings = toList(buckets.warnings);

  const status =
    confirmed_blockers.length > 0
      ? "HAS_CONFIRMED_BLOCKERS"
      : needs_review.length > 0
        ? "NO_CONFIRMED_BLOCKERS_NEEDS_REVIEW"
        : "CLEAN_CHECKED_SCOPE";

  return {
    url: window.location.href,
    title: document.title,
    viewport: { width: vw, height: vh, devicePixelRatio: window.devicePixelRatio },
    status,
    counts: {
      confirmed_blockers: confirmed_blockers.reduce((sum, x) => sum + x.count, 0),
      needs_review: needs_review.reduce((sum, x) => sum + x.count, 0),
      warnings: warnings.reduce((sum, x) => sum + x.count, 0),
    },
    coverage: {
      scannedElements: all.length,
      totalElementsInDom: allNodes.length,
      truncatedScan,
      fontsReady,
      contrastChecked,
      contrastNeedsReview,
      rootOverflowX: `${docOverflowX}/${bodyOverflowX}`,
      scanDurationMs: Math.round(performance.now() - t0),
    },
    confirmed_blockers,
    needs_review,
    warnings,
  };
}

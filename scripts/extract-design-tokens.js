async () => {
  // otto-ui-craft v1.2.0: Runtime style fingerprint & drift extractor.
  // NOTE: Treat repository theme config & real component source as primary SSOT;
  // use this script to detect live drift and disclose sampling/CORS coverage.
  try {
    if (document.fonts && document.fonts.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 1200)),
      ]);
    }
  } catch (_) {}

  const css = (el) => window.getComputedStyle(el);
  const shown = (el) => {
    const r = el.getBoundingClientRect();
    const s = css(el);
    return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
  };

  // 1. Recursively collect custom properties across CSSOM (including @media, @layer, @supports, @scope)
  const rootStyle = css(document.documentElement);
  const bodyStyle = css(document.body);
  const rootPropNames = new Set();
  const bodyPropNames = new Set();
  let sheetsTotal = document.styleSheets.length;
  let sheetsReadable = 0;
  let sheetsCrossOriginSkipped = 0;

  const walkRules = (ruleList) => {
    if (!ruleList) return;
    for (const rule of ruleList) {
      if (rule.cssRules && rule.cssRules.length) {
        walkRules(rule.cssRules);
      }
      if (!rule.selectorText || !rule.style) continue;
      const sel = rule.selectorText.trim();
      const targetsRoot = /(^|,\s*)(:root|html)(\[|::?|\s|,|$)/i.test(sel);
      const targetsBody = /(^|,\s*)body(\[|::?|\s|,|$)/i.test(sel);
      if (!targetsRoot && !targetsBody) continue;
      for (const prop of rule.style) {
        if (!prop.startsWith("--")) continue;
        if (targetsRoot) rootPropNames.add(prop);
        if (targetsBody) bodyPropNames.add(prop);
      }
    }
  };

  for (const sheet of document.styleSheets) {
    try {
      const rules = sheet.cssRules;
      sheetsReadable++;
      walkRules(rules);
    } catch (_) {
      sheetsCrossOriginSkipped++;
    }
  }
  // Include inline custom properties on <html> and <body>
  for (const prop of document.documentElement.style) {
    if (prop.startsWith("--")) rootPropNames.add(prop);
  }
  for (const prop of document.body.style) {
    if (prop.startsWith("--")) bodyPropNames.add(prop);
  }

  const customProps = {};
  for (const name of [...rootPropNames].slice(0, 120)) {
    const val = rootStyle.getPropertyValue(name).trim();
    if (val) customProps[name] = val;
  }
  for (const name of [...bodyPropNames].slice(0, 60)) {
    if (name in customProps) continue;
    const val = bodyStyle.getPropertyValue(name).trim();
    if (val) customProps[`body:${name}`] = val;
  }

  // 2. Sample computed visual values (disclosing total DOM vs sampled count)
  const bump = (map, key) => {
    if (!key || key === "none" || key === "rgba(0, 0, 0, 0)" || key === "transparent") return;
    map.set(key, (map.get(key) || 0) + 1);
  };
  const topN = (map, n = 10) =>
    [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([value, count]) => ({ value, count }));

  const bgColors = new Map();
  const textColors = new Map();
  const borderColors = new Map();
  const buttonAccents = new Map();
  const fontFamilies = new Map();
  const fontSizes = new Map();
  const radii = new Map();
  const shadows = new Map();
  const maxWidths = new Map();

  bump(bgColors, bodyStyle.backgroundColor);
  bump(textColors, bodyStyle.color);
  bump(fontFamilies, bodyStyle.fontFamily);

  const headings = {};
  for (const level of ["h1", "h2", "h3", "h4"]) {
    const el = document.querySelector(level);
    if (el && shown(el)) {
      const s = css(el);
      headings[level] = {
        fontFamily: s.fontFamily,
        fontSize: s.fontSize,
        fontWeight: s.fontWeight,
        lineHeight: s.lineHeight,
        letterSpacing: s.letterSpacing,
        color: s.color,
      };
    }
  }

  const allDomNodes = [...document.body.querySelectorAll("*")];
  const SAMPLE_LIMIT = 1500;
  const nodes = allDomNodes.slice(0, SAMPLE_LIMIT);
  const classSample = new Set();

  for (const el of nodes) {
    if (!shown(el)) continue;
    const s = css(el);
    bump(bgColors, s.backgroundColor);
    bump(textColors, s.color);
    if (parseFloat(s.borderTopWidth) >= 1 && s.borderTopStyle !== "none") {
      bump(borderColors, s.borderTopColor);
    }
    if (el.matches("button,a[role='button'],input[type='submit'],.btn,[class*='button']")) {
      bump(buttonAccents, s.backgroundColor);
    }
    bump(fontFamilies, s.fontFamily);
    bump(fontSizes, s.fontSize);
    if (s.borderRadius && s.borderRadius !== "0px") bump(radii, s.borderRadius);
    if (s.boxShadow && s.boxShadow !== "none") bump(shadows, s.boxShadow);
    if (s.maxWidth && s.maxWidth !== "none" && s.maxWidth.endsWith("px")) {
      bump(maxWidths, s.maxWidth);
    }
    if (typeof el.className === "string") {
      for (const c of el.className.split(/\s+/)) {
        if (c && classSample.size < 800) classSample.add(c);
      }
    }
  }

  // 3. Conservative unverified UI-library hints (verify against package.json in repo!)
  const clsArr = [...classSample];
  const libraryHints = [];
  const twCount = clsArr.filter((c) => /^(px-\d|py-\d|gap-\d|rounded-(md|lg|xl)|bg-[a-z]+-\d{2,3}|text-(xs|sm|base|lg|xl))$/.test(c)).length;
  if (twCount >= 4) libraryHints.push("Tailwind CSS (utility pattern)");
  if (clsArr.some((c) => /^ant-(btn|table|modal|input|layout)/.test(c))) libraryHints.push("Ant Design");
  if (clsArr.some((c) => /^el-(button|table|dialog|input|form)/.test(c))) libraryHints.push("Element UI / Element Plus");
  if (clsArr.some((c) => /^Mui(Button|Paper|Dialog|Typography|Table)/.test(c))) libraryHints.push("Material UI (MUI)");
  if (clsArr.some((c) => /^chakra-/.test(c))) libraryHints.push("Chakra UI");
  if (document.querySelector("[data-radix-popper-content-wrapper],[data-radix-collection-item]")) {
    libraryHints.push("Radix UI");
  }

  const prefersDark =
    typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches;

  return {
    role: "runtime-fingerprint-for-drift-check",
    note: "以仓库主题配置与组件源码为第一事实来源；本输出仅反映当前采样视口与主题下的运行态指纹。",
    url: window.location.href,
    title: document.title,
    viewport: { width: window.innerWidth, height: window.innerHeight },
    colorSchemeHint: prefersDark ? "dark" : "light",
    coverage: {
      stylesheetsTotal: sheetsTotal,
      stylesheetsReadable: sheetsReadable,
      stylesheetsCrossOriginSkipped: sheetsCrossOriginSkipped,
      sampledElements: nodes.length,
      totalElementsInDom: allDomNodes.length,
      truncatedDom: allDomNodes.length > SAMPLE_LIMIT,
    },
    unverifiedLibraryHints: libraryHints,
    bodyDefaults: {
      backgroundColor: bodyStyle.backgroundColor,
      color: bodyStyle.color,
      fontFamily: bodyStyle.fontFamily,
      fontSize: bodyStyle.fontSize,
      lineHeight: bodyStyle.lineHeight,
    },
    headings,
    palette: {
      backgrounds: topN(bgColors, 8),
      textColors: topN(textColors, 8),
      borderColors: topN(borderColors, 6),
      buttonAccents: topN(buttonAccents, 6),
    },
    typography: {
      fontFamilies: topN(fontFamilies, 6),
      fontSizes: topN(fontSizes, 10),
    },
    radii: topN(radii, 8),
    shadows: topN(shadows, 6),
    containerMaxWidths: topN(maxWidths, 6),
    cssVariablesCount: rootPropNames.size + bodyPropNames.size,
    cssVariablesSample: customProps,
  };
}

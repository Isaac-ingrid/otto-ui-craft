async () => {
  // otto-ui-craft: Live Design Token & Legacy UI Fingerprint Extractor
  // Invoke via chrome-devtools evaluate_script (default format: "function").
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

  // 1. Extract CSS custom properties defined on :root / html / body
  const rootStyle = css(document.documentElement);
  const customProps = {};
  const propNames = new Set();
  for (const sheet of document.styleSheets) {
    let rules;
    try {
      rules = sheet.cssRules;
    } catch (_) {
      continue; // Cross-origin stylesheet
    }
    if (!rules) continue;
    for (const rule of rules) {
      if (rule.selectorText && /^(:root|html|body)(\s|,|$)/i.test(rule.selectorText.trim())) {
        for (const prop of rule.style) {
          if (prop.startsWith("--")) propNames.add(prop);
        }
      }
    }
  }
  for (const name of [...propNames].slice(0, 120)) {
    const val = rootStyle.getPropertyValue(name).trim();
    if (val) customProps[name] = val;
  }

  // 2. Frequency counters for real computed visual tokens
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

  const bodyStyle = css(document.body);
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

  const nodes = [...document.body.querySelectorAll("*")].slice(0, 1500);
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
        if (c && classSample.size < 600) classSample.add(c);
      }
    }
  }

  // 3. Detect UI libraries / CSS frameworks present in the live DOM
  const clsArr = [...classSample];
  const libraries = [];
  if (clsArr.some((c) => /^(flex|grid|px-\d|py-\d|text-(sm|base|lg|xl)|bg-\w+-\d{2,3})$/.test(c))) {
    libraries.push("Tailwind CSS");
  }
  if (clsArr.some((c) => c.startsWith("ant-"))) libraries.push("Ant Design");
  if (clsArr.some((c) => c.startsWith("el-"))) libraries.push("Element UI / Element Plus");
  if (clsArr.some((c) => c.startsWith("Mui"))) libraries.push("Material UI (MUI)");
  if (clsArr.some((c) => c.startsWith("chakra-"))) libraries.push("Chakra UI");
  if (document.querySelector("[data-radix-popper-content-wrapper],[data-slot]")) {
    libraries.push("Radix UI / shadcn/ui");
  }
  if (clsArr.some((c) => /^(container|row|col-md-|btn-primary)$/.test(c))) {
    libraries.push("Bootstrap");
  }

  return {
    url: window.location.href,
    title: document.title,
    viewport: { width: window.innerWidth, height: window.innerHeight },
    detectedLibraries: libraries,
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
    cssVariablesCount: propNames.size,
    cssVariablesSample: customProps,
  };
}

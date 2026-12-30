// Shared SVG primitives for the RITM design system.
const { COLORS, escapeXml } = require("./theme");

// Type stacks (font families are embedded in each SVG as subset data URIs).
const T = {
  display: "'Space Grotesk', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
  body: "'Inter', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
  serif: "'Instrument Serif', Georgia, 'Times New Roman', serif",
  persian: "'Vazirmatn', Tahoma, 'Segoe UI', sans-serif",
};

const n = (v) => String(Number(Number(v).toFixed(2)));

// Four-point sparkle — the repeating signature motif.
const sparkPath = (x, y, r) =>
  `M${n(x)} ${n(y - r)}Q${n(x + r * 0.16)} ${n(y - r * 0.16)} ${n(x + r)} ${n(y)}Q${n(x + r * 0.16)} ${n(y + r * 0.16)} ${n(x)} ${n(y + r)}Q${n(x - r * 0.16)} ${n(y + r * 0.16)} ${n(x - r)} ${n(y)}Q${n(x - r * 0.16)} ${n(y - r * 0.16)} ${n(x)} ${n(y - r)}Z`;

// Rotated square.
const diamondPath = (x, y, r) =>
  `M${n(x)} ${n(y - r)}L${n(x + r)} ${n(y)}L${n(x)} ${n(y + r)}L${n(x - r)} ${n(y)}Z`;

const plus = (x, y, s, { color = COLORS.violet, opacity = 0.45, sw = 1 } = {}) =>
  `<path d="M${n(x - s)} ${n(y)}H${n(x + s)}M${n(x)} ${n(y - s)}V${n(y + s)}" stroke="${color}" stroke-width="${sw}" opacity="${opacity}" stroke-linecap="round"/>`;

const cornerTicks = (w, h, inset = 22, opts = {}) =>
  [
    plus(inset, inset, 5, opts),
    plus(w - inset, inset, 5, opts),
    plus(inset, h - inset, 5, opts),
    plus(w - inset, h - inset, 5, opts),
  ].join("");

// The standard RITM surface: near-black gradient, controlled purple aura,
// a top sheen and a hairline gradient border.
const panel = (
  w,
  h,
  {
    rx = 20,
    id = "s",
    aura = { cx: 0.88, cy: 0.0, r: 0.95, opacity: 0.2 },
    aura2 = null,
    bg = null,
    border = true,
  } = {}
) => {
  const p = id ? `${id}-` : "";
  const bgStops = bg || [
    ["0", "#0C0C15"],
    ["0.52", "#0A0813"],
    ["1", "#120A23"],
  ];

  const defs = [
    `<linearGradient id="${p}bg" x1="0" y1="0" x2="1" y2="1">${bgStops
      .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`)
      .join("")}</linearGradient>`,
    `<radialGradient id="${p}aura" cx="${aura.cx}" cy="${aura.cy}" r="${aura.r}">
      <stop offset="0" stop-color="${COLORS.electric}" stop-opacity="${aura.opacity}"/>
      <stop offset="0.48" stop-color="${COLORS.deepPurple}" stop-opacity="${n(aura.opacity * 0.36)}"/>
      <stop offset="1" stop-color="${COLORS.black}" stop-opacity="0"/>
    </radialGradient>`,
    aura2
      ? `<radialGradient id="${p}aura2" cx="${aura2.cx}" cy="${aura2.cy}" r="${aura2.r}">
      <stop offset="0" stop-color="${COLORS.violet}" stop-opacity="${aura2.opacity}"/>
      <stop offset="1" stop-color="${COLORS.black}" stop-opacity="0"/>
    </radialGradient>`
      : "",
    `<linearGradient id="${p}edge" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${COLORS.violet}" stop-opacity="0.42"/>
      <stop offset="0.28" stop-color="${COLORS.electric}" stop-opacity="0.34"/>
      <stop offset="0.62" stop-color="${COLORS.violet}" stop-opacity="0.2"/>
      <stop offset="1" stop-color="${COLORS.violet}" stop-opacity="0.1"/>
    </linearGradient>`,
    `<linearGradient id="${p}sheen" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.055"/>
      <stop offset="0.28" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>`,
  ].join("\n    ");

  const shape = `x="0.75" y="0.75" width="${w - 1.5}" height="${h - 1.5}" rx="${rx}"`;
  const body = [
    `<rect ${shape} fill="url(#${p}bg)"/>`,
    `<rect ${shape} fill="url(#${p}aura)"/>`,
    aura2 ? `<rect ${shape} fill="url(#${p}aura2)"/>` : "",
    `<rect ${shape} fill="url(#${p}sheen)"/>`,
    border ? `<rect ${shape} fill="none" stroke="url(#${p}edge)" stroke-width="1.5"/>` : "",
  ]
    .filter(Boolean)
    .join("\n    ");

  return { defs, body, p };
};

// Small rounded label used for project tags and status chips.
const pill = (
  x,
  y,
  label,
  width,
  {
    height = 26,
    rx = 13,
    size = 10.5,
    weight = 600,
    spacing = 1.1,
    fill = "#120E1F",
    stroke = "#2B2145",
    color = COLORS.ink,
    font = T.body,
  } = {}
) =>
  `<g>
    <rect x="${n(x)}" y="${n(y)}" width="${n(width)}" height="${height}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="1"/>
    <text x="${n(x + width / 2)}" y="${n(y + height / 2 + size * 0.36)}" text-anchor="middle" font-family="${font}" font-size="${size}" font-weight="${weight}" letter-spacing="${spacing}" fill="${color}">${escapeXml(label)}</text>
  </g>`;

const svgOpen = (w, h, label, { role = "img" } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="${role}" aria-label="${escapeXml(label)}">`;

module.exports = {
  T,
  n,
  sparkPath,
  diamondPath,
  plus,
  cornerTicks,
  panel,
  pill,
  svgOpen,
  escapeXml,
  COLORS,
};

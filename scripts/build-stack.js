// Generates assets/stack.svg — the technology stack board (1000x336).
// Only tools evidenced by RITM's public site, README and repositories appear.
// Run `node scripts/build-stack.js` (or `npm run build`).
const fs = require("fs");
const path = require("path");
const { FontBook } = require("./lib/fonts");
const { getIcon, placeIcon } = require("./lib/icons");
const { T, n, sparkPath, diamondPath, cornerTicks, panel, svgOpen, escapeXml, COLORS } = require("./lib/svg");
const { STACK } = require("./data");

const W = 1000;
const H = 336;
const OUT = path.join(__dirname, "..", "assets", "stack.svg");

const TILE_W = 92;
const TILE_H = 86;
const TILE_GAP = 11;

const render = (book, icons) => {
  const { defs, body, p } = panel(W, H, {
    rx: 24,
    id: "s",
    aura: { cx: 0.96, cy: 0.04, r: 0.55, opacity: 0.2 },
    aura2: { cx: 0.04, cy: 1.0, r: 0.5, opacity: 0.17 },
  });

  const labelSize = 10.5;
  const labelSpacing = 2.2;
  const tileLabelSize = 10.5;

  const tile = (x, y, item) => {
    const icon = icons[item.label];
    const labelW = book.measure("body", 500, "normal", item.label, tileLabelSize, 0.1);
    const size = labelW > TILE_W - 10 ? tileLabelSize * ((TILE_W - 10) / labelW) : tileLabelSize;
    return `<g>
      <rect x="${n(x)}" y="${n(y)}" width="${TILE_W}" height="${TILE_H}" rx="16" fill="url(#s-tile)" stroke="#281F42" stroke-width="1"/>
      <rect x="${n(x + 1)}" y="${n(y + 1)}" width="${TILE_W - 2}" height="${TILE_H - 2}" rx="15" fill="url(#s-tileSheen)"/>
      ${placeIcon(icon, x + (TILE_W - 30) / 2, y + 15, 30, { fill: "#E7E1F6" })}
      <text x="${n(x + TILE_W / 2)}" y="${n(y + 71)}" text-anchor="middle" font-family="${T.body}" font-size="${n(size)}" font-weight="500" letter-spacing="0.1" fill="#CFC9DE">${escapeXml(item.label)}</text>
    </g>`;
  };

  const groupLabel = (x, y, text, rightText, anchorEnd = false) => {
    if (anchorEnd) {
      return `<text x="${n(x)}" y="${n(y)}" text-anchor="end" font-family="${T.body}" font-size="${labelSize}" font-weight="600" letter-spacing="${labelSpacing}" fill="#8F89A6">${escapeXml(rightText)}</text>`;
    }
    return `<g>
      <path d="${diamondPath(x + 4, y - 3.6, 4)}" fill="${COLORS.violet}"/>
      <text x="${n(x + 16)}" y="${n(y)}" font-family="${T.body}" font-size="${labelSize}" font-weight="600" letter-spacing="${labelSpacing}" fill="#B7A6E2">${escapeXml(text)}</text>
    </g>`;
  };

  // ---- Band 1: Languages ----
  const band1 = STACK[0];
  const b1Count = band1.tiles.length;
  const b1Total = b1Count * TILE_W + (b1Count - 1) * TILE_GAP;
  const b1Start = (W - b1Total) / 2;
  const b1LabelY = 46;
  const b1LabelW = book.measure("body", 600, "normal", band1.title.toUpperCase(), labelSize, labelSpacing);
  const b1LabelX = 48;
  const b1TilesY = 64;
  const band1Markup = `<g>
    ${groupLabel(b1LabelX, b1LabelY, band1.title.toUpperCase(), "")}
    <line x1="${n(b1LabelX + 16 + b1LabelW + 14)}" y1="${b1LabelY - 3.6}" x2="${W - 82}" y2="${b1LabelY - 3.6}" stroke="url(#s-hair)" stroke-width="1"/>
    ${groupLabel(W - 46, b1LabelY, "", String(b1Count).padStart(2, "0"), true)}
    ${band1.tiles.map((item, i) => tile(b1Start + i * (TILE_W + TILE_GAP), b1TilesY, item)).join("\n    ")}
  </g>`;

  // ---- Band 2: three groups spread across the board ----
  const band2 = STACK.slice(1);
  const groupW = TILE_W * 2 + TILE_GAP; // 195
  const side = 44;
  const gap = (W - side * 2 - groupW * band2.length) / (band2.length - 1);
  const b2LabelY = 190;
  const b2TilesY = 208;
  const band2Markup = band2
    .map((group, gi) => {
      const gx = side + gi * (groupW + gap);
      const titleW = book.measure("body", 600, "normal", group.title.toUpperCase(), labelSize, labelSpacing);
      if (16 + titleW > groupW - 26) throw new Error(`Group title "${group.title}" too wide for its column`);
      return `<g>
      ${groupLabel(gx, b2LabelY, group.title.toUpperCase(), "")}
      <text x="${n(gx + groupW)}" y="${b2LabelY}" text-anchor="end" font-family="${T.body}" font-size="${labelSize}" font-weight="600" letter-spacing="${labelSpacing}" fill="#7F7A93">${String(group.tiles.length).padStart(2, "0")}</text>
      ${group.tiles.map((item, i) => tile(gx + i * (TILE_W + TILE_GAP), b2TilesY, item)).join("\n      ")}
    </g>`;
    })
    .join("\n    ");

  return `${svgOpen(W, H, "Technology stack — languages, creative tools, AI and automation, platforms.")}
  <title>Technology Stack</title>
  <defs>
    <style>${book.css()}</style>
    ${defs}
    <linearGradient id="s-tile" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#161026"/>
      <stop offset="0.55" stop-color="#0E0B19"/>
      <stop offset="1" stop-color="#0B0814"/>
    </linearGradient>
    <linearGradient id="s-tileSheen" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.05"/>
      <stop offset="0.45" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="s-hair" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${COLORS.violet}" stop-opacity="0.45"/>
      <stop offset="0.7" stop-color="${COLORS.electric}" stop-opacity="0.18"/>
      <stop offset="1" stop-color="${COLORS.electric}" stop-opacity="0.05"/>
    </linearGradient>
    <linearGradient id="s-sep" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${COLORS.violet}" stop-opacity="0"/>
      <stop offset="0.18" stop-color="${COLORS.violet}" stop-opacity="0.34"/>
      <stop offset="0.82" stop-color="${COLORS.violet}" stop-opacity="0.34"/>
      <stop offset="1" stop-color="${COLORS.violet}" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="s-glowL" cx="0.02" cy="0.02" r="0.4">
      <stop offset="0" stop-color="${COLORS.electric}" stop-opacity="0.22"/>
      <stop offset="1" stop-color="${COLORS.black}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  ${body}
  <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="23" fill="url(#s-glowL)"/>
  ${cornerTicks(W, H, 22, { color: COLORS.violet, opacity: 0.32 })}

  <!-- Band 1 -->
  ${band1Markup}

  <!-- separator -->
  <line x1="46" y1="167" x2="${W - 46}" y2="167" stroke="url(#s-sep)" stroke-width="1"/>
  <path d="${sparkPath(W / 2, 167, 4)}" fill="${COLORS.violet}" opacity="0.8"/>

  <!-- Band 2 -->
  ${band2Markup}
</svg>
`;
};

const main = async () => {
  const book = new FontBook();
  const allLabels = STACK.flatMap((g) => g.tiles.map((t) => t.label));
  book.add("body", 500, "normal", allLabels.join(""));
  book.add(
    "body",
    600,
    "normal",
    STACK.map((g) => g.title.toUpperCase()).join("") + STACK.map((g) => String(g.tiles.length).padStart(2, "0")).join("")
  );
  await book.load();

  const icons = {};
  for (const group of STACK) {
    for (const item of group.tiles) {
      icons[item.label] = await getIcon(item.icon);
    }
  }

  const svg = render(book, icons);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, svg);
  console.log(`Wrote assets/stack.svg (${(svg.length / 1024).toFixed(1)} KB)`);
};

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = { main };

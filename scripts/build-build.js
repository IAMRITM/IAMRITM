// Generates assets/build.svg — the four-column "What I Build" capability strip.
// Run `node scripts/build-build.js` (or `npm run build`).
const fs = require("fs");
const path = require("path");
const { FontBook } = require("./lib/fonts");
const { getIcon, placeIcon } = require("./lib/icons");
const { T, n, sparkPath, panel, svgOpen, escapeXml, COLORS } = require("./lib/svg");
const { wrapText } = require("./lib/theme");
const { CAPABILITIES } = require("./data");

const W = 1000;
const H = 242;
const OUT = path.join(__dirname, "..", "assets", "build.svg");
const PAD_X = 36;
const COL_W = 198;
const COLS = [PAD_X, PAD_X + 234, PAD_X + 468, PAD_X + 702];

const render = (book, icons) => {
  const { defs, body, p } = panel(W, H, {
    rx: 24,
    id: "b",
    aura: { cx: 0.02, cy: 0.1, r: 0.55, opacity: 0.22 },
    aura2: { cx: 0.98, cy: 0.95, r: 0.55, opacity: 0.18 },
  });

  const titleSize = 19.5;
  const textSize = 12.5;
  const textLeading = 19.5;

  const separators = COLS.slice(1)
    .map((x0) => {
      const sx = x0 - 18;
      return `<line x1="${sx}" y1="46" x2="${sx}" y2="${H - 42}" stroke="url(#b-sep)" stroke-width="1"/>`;
    })
    .join("\n  ");

  const cols = CAPABILITIES.map((cap, i) => {
    const x = COLS[i];
    const tileX = x + COL_W - 38;
    const title = cap.title;
    const titleWidths = title.map((line) => book.measure("display", 600, "normal", line, titleSize, 0.1));
    if (Math.max(...titleWidths) > COL_W) throw new Error(`Capability "${title.join(" ")}" title overflows`);
    const textLines = wrapText((s) => book.measure("body", 400, "normal", s, textSize, 0), cap.text, COL_W - 6, 3);
    for (const line of textLines) {
      if (book.measure("body", 400, "normal", line, textSize, 0) > COL_W) throw new Error("Capability text overflows");
    }

    return `<g>
    <!-- index + glyph tile -->
    <text x="${x}" y="${55}" font-family="${T.display}" font-size="11.5" font-weight="700" letter-spacing="1.6" fill="${COLORS.violet}">${escapeXml(cap.index)}</text>
    <rect x="${tileX}" y="34" width="40" height="40" rx="11" fill="url(#b-tile)" stroke="#33245A" stroke-width="1"/>
    ${placeIcon(icons[cap.icon], tileX + 9, 43, 22, { fill: "#D9C6FB" })}
    <!-- title -->
    ${title
      .map(
        (line, li) =>
          `<text x="${x}" y="${n(116 + li * 24)}" font-family="${T.display}" font-size="${titleSize}" font-weight="600" letter-spacing="0.1" fill="${COLORS.softWhite}">${escapeXml(line)}</text>`
      )
      .join("\n    ")}
    <!-- description -->
    ${textLines
      .map(
        (line, li) =>
          `<text x="${x}" y="${n(170 + li * textLeading)}" font-family="${T.body}" font-size="${textSize}" font-weight="400" fill="${COLORS.muted}">${escapeXml(line)}</text>`
      )
      .join("\n    ")}
  </g>`;
  }).join("\n  ");

  return `${svgOpen(W, H, "What I build — AI-powered development, creative engineering, digital products and experiences, experimental technology.")}
  <title>What I Build</title>
  <defs>
    <style>${book.css()}</style>
    ${defs}
    <linearGradient id="b-sep" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${COLORS.violet}" stop-opacity="0"/>
      <stop offset="0.22" stop-color="${COLORS.violet}" stop-opacity="0.38"/>
      <stop offset="0.78" stop-color="${COLORS.violet}" stop-opacity="0.38"/>
      <stop offset="1" stop-color="${COLORS.violet}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="b-tile" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#1B1233"/>
      <stop offset="1" stop-color="#100B1D"/>
    </linearGradient>
  </defs>
  ${body}
  ${separators}
  <path d="${sparkPath(W - 26, 26, 5)}" fill="${COLORS.violet}" opacity="0.5"/>

  ${cols}
</svg>
`;
};

const main = async () => {
  const book = new FontBook();
  book.add("display", 700, "normal", CAPABILITIES.map((c) => c.index).join(""));
  book.add("display", 600, "normal", CAPABILITIES.flatMap((c) => c.title).join(""));
  book.add("body", 400, "normal", CAPABILITIES.map((c) => c.text).join(" "));
  await book.load();

  const icons = {};
  for (const cap of CAPABILITIES) icons[cap.icon] = await getIcon(cap.icon);

  const svg = render(book, icons);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, svg);
  console.log(`Wrote assets/build.svg (${(svg.length / 1024).toFixed(1)} KB)`);
};

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = { main };

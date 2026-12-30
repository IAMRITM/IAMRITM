// Generates assets/about.svg — the editorial "About RITM" plate.
// Run `node scripts/build-about.js` (or `npm run build`).
const fs = require("fs");
const path = require("path");
const { FontBook } = require("./lib/fonts");
const { T, n, sparkPath, diamondPath, panel, svgOpen, escapeXml, COLORS } = require("./lib/svg");
const { wrapText } = require("./lib/theme");
const { ABOUT } = require("./data");

const W = 1000;
const H = 524;
const OUT = path.join(__dirname, "..", "assets", "about.svg");

const render = (book) => {
  const { defs, body, p } = panel(W, H, {
    rx: 24,
    id: "a",
    aura: { cx: 0.9, cy: 0.02, r: 0.62, opacity: 0.24 },
    aura2: { cx: 0.02, cy: 0.98, r: 0.5, opacity: 0.16 },
  });

  const padX = 48;
  const innerW = W - padX * 2;

  // --- overline ---
  const overline = ABOUT.overline;
  const overSize = 11;
  const overSpacing = 2.7;

  // --- headline (mixed display + serif italic accent) ---
  const hSize = 40;
  const hSpacing = -0.4;
  const serifSize = 58;
  const hLine1Prefix = `${ABOUT.headline.line1} `;
  const hLine2 = ABOUT.headline.line2;
  const prefixW = book.measure("display", 600, "normal", hLine1Prefix, hSize, hSpacing);
  const serifW = book.measure("serif", 400, "italic", ABOUT.headline.serif, serifSize, 0);
  const line2W = book.measure("display", 600, "normal", hLine2, hSize, hSpacing);
  if (prefixW + serifW > innerW || line2W > innerW) {
    throw new Error("About headline overflows the plate");
  }
  const hBase1 = 132;
  const hBase2 = 192;

  // --- paragraph ---
  const pSize = 15;
  const pLeading = 27;
  const pMaxW = 660;
  const pLines = wrapText((s) => book.measure("body", 400, "normal", s, pSize, 0), ABOUT.paragraph, pMaxW);
  const pBase = 244;

  // --- principles ---
  const gridCols = [padX, 512];
  const gridRows = [412, 474];
  const prTitleSize = 15.5;
  const prTextSize = 12.5;

  const faSize = 18;
  const faW = book.measure("persian", 500, "normal", ABOUT.quoteFa, faSize);
  const quoteBase = pBase + (pLines.length - 1) * pLeading + 40;
  const quoteX = padX + 19;
  const quoteDotX = quoteX + faW + 15;
  const quoteEnX = quoteDotX + 17;

  const principles = ABOUT.principles
    .map((item, i) => {
      const x = gridCols[i % 2];
      const y = gridRows[Math.floor(i / 2)];
      return `<g>
      <text x="${x}" y="${y}" font-family="${T.display}" font-size="11.5" font-weight="700" letter-spacing="1.4" fill="${COLORS.violet}">${escapeXml(item.index)}</text>
      <line x1="${x + 24}" y1="${y - 11}" x2="${x + 24}" y2="${y + 1}" stroke="${COLORS.violet}" stroke-opacity="0.4" stroke-width="1"/>
      <text x="${x + 36}" y="${y}" font-family="${T.display}" font-size="${prTitleSize}" font-weight="600" letter-spacing="0.1" fill="${COLORS.softWhite}">${escapeXml(item.title)}</text>
      <text x="${x + 36}" y="${y + 23}" font-family="${T.body}" font-size="${prTextSize}" font-weight="400" fill="${COLORS.muted}">${escapeXml(item.text)}</text>
    </g>`;
    })
    .join("\n    ");

  return `${svgOpen(W, H, "About RITM — Ideas, built into reality through code, design and video.")}
  <title>About RITM</title>
  <defs>
    <style>${book.css()}</style>
    ${defs}
    <linearGradient id="a-serif" x1="0" y1="0" x2="1" y2="0.4">
      <stop offset="0" stop-color="#F3EBFF"/>
      <stop offset="0.5" stop-color="${COLORS.lilac}"/>
      <stop offset="1" stop-color="${COLORS.violet}"/>
    </linearGradient>
    <linearGradient id="a-hair" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${COLORS.violet}" stop-opacity="0.45"/>
      <stop offset="0.6" stop-color="${COLORS.electric}" stop-opacity="0.2"/>
      <stop offset="1" stop-color="${COLORS.electric}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  ${body}

  <!-- corner accents -->
  <path d="${sparkPath(W - 52, 48, 8)}" fill="${COLORS.violet}" opacity="0.85"/>
  <path d="${sparkPath(W - 78, 70, 3.4)}" fill="${COLORS.lilac}" opacity="0.55"/>

  <!-- overline -->
  <path d="${sparkPath(padX + 5, 48, 5)}" fill="${COLORS.violet}"/>
  <text x="${padX + 20}" y="52" font-family="${T.body}" font-size="${overSize}" font-weight="600" letter-spacing="${overSpacing}" fill="${COLORS.violet}">${escapeXml(overline)}</text>

  <!-- headline -->
  <text x="${padX}" y="${hBase1}" font-family="${T.display}" font-size="${hSize}" font-weight="600" letter-spacing="${hSpacing}" fill="${COLORS.softWhite}">${escapeXml(hLine1Prefix)}<tspan font-family="${T.serif}" font-style="italic" font-weight="400" font-size="${serifSize}" letter-spacing="0" fill="url(#a-serif)">${escapeXml(ABOUT.headline.serif)}</tspan></text>
  <text x="${padX}" y="${hBase2}" font-family="${T.display}" font-size="${hSize}" font-weight="600" letter-spacing="${hSpacing}" fill="${COLORS.softWhite}">${escapeXml(hLine2)}</text>

  <!-- paragraph -->
  ${pLines
    .map(
      (line, i) =>
        `<text x="${padX}" y="${pBase + i * pLeading}" font-family="${T.body}" font-size="${pSize}" font-weight="400" fill="${COLORS.ink}">${escapeXml(line)}</text>`
    )
    .join("\n  ")}

  <!-- bilingual quote -->
  <g>
    <line x1="${padX + 0.5}" y1="${quoteBase - 22}" x2="${padX + 0.5}" y2="${quoteBase + 8}" stroke="${COLORS.violet}" stroke-width="2" stroke-linecap="round"/>
    <text x="${n(quoteX)}" y="${quoteBase}" direction="rtl" text-anchor="end" font-family="${T.persian}" font-size="${faSize}" font-weight="500" fill="${COLORS.paleLilac}">${escapeXml(ABOUT.quoteFa)}</text>
    <circle cx="${n(quoteDotX)}" cy="${quoteBase - 6}" r="1.6" fill="${COLORS.violet}"/>
    <text x="${n(quoteEnX)}" y="${quoteBase + 1}" font-family="${T.serif}" font-style="italic" font-size="19.5" fill="#B9A6E4">${escapeXml(ABOUT.quoteEn)}</text>
  </g>

  <!-- hairline -->
  <line x1="${padX}" y1="${gridRows[0] - 38}" x2="${W - padX}" y2="${gridRows[0] - 38}" stroke="url(#a-hair)" stroke-width="1"/>

  <!-- principles -->
  <g>
    ${principles}
  </g>
</svg>
`;
};

const main = async () => {
  const book = new FontBook();
  book.add("body", 600, "normal", ABOUT.overline);
  book.add("display", 600, "normal", ABOUT.headline.line1 + " " + ABOUT.headline.line2 + ABOUT.principles.map((p) => p.title).join(""));
  book.add("display", 700, "normal", ABOUT.principles.map((p) => p.index).join(""));
  book.add("serif", 400, "italic", ABOUT.headline.serif + ABOUT.quoteEn);
  book.add("body", 400, "normal", ABOUT.paragraph + ABOUT.principles.map((p) => p.text).join(""));
  book.add("persian", 500, "normal", ABOUT.quoteFa);
  await book.load();

  const svg = render(book);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, svg);
  console.log(`Wrote assets/about.svg (${(svg.length / 1024).toFixed(1)} KB)`);
};

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = { main };

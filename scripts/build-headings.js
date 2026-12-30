// Generates assets/headings/<file>.svg — numbered dark section plates.
// Run `node scripts/build-headings.js` (or `npm run build`).
const fs = require("fs");
const path = require("path");
const { FontBook } = require("./lib/fonts");
const { T, n, diamondPath, plus, panel, svgOpen, escapeXml, COLORS } = require("./lib/svg");
const { HEADINGS } = require("./data");

const W = 1000;
const H = 86;
const OUT_DIR = path.join(__dirname, "..", "assets", "headings");

const render = (book, heading, total) => {
  const { defs, body, p } = panel(W, H, {
    rx: 18,
    id: "h",
    aura: { cx: 0.03, cy: 0.5, r: 0.52, opacity: 0.36 },
    aura2: { cx: 0.99, cy: 0.05, r: 0.4, opacity: 0.15 },
  });

  const midY = 43;
  const padX = 36;
  const indexSize = 25;
  const indexSpacing = 0.8;
  const indexW = book.measure("display", 700, "normal", heading.index, indexSize, indexSpacing);
  const diamondX = padX + indexW + 22;

  const titleSize = 21;
  const titleSpacing = 3.4;
  const titleW = book.measure("display", 600, "normal", heading.title, titleSize, titleSpacing);
  const titleX = diamondX + 24;
  const ruleStart = titleX + titleW + 28;
  const ruleEnd = 846;
  if (ruleEnd - ruleStart < 24) throw new Error(`Heading ${heading.file}: title too long`);

  const counter = `${String(Number(heading.index)).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;

  return `${svgOpen(W, H, `${heading.index} — ${heading.title}`)}
  <title>${escapeXml(`${heading.index} — ${heading.title}`)}</title>
  <defs>
    <style>${book.css()}</style>
    ${defs}
    <linearGradient id="h-rule" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${COLORS.violet}" stop-opacity="0.55"/>
      <stop offset="0.65" stop-color="${COLORS.electric}" stop-opacity="0.28"/>
      <stop offset="1" stop-color="${COLORS.electric}" stop-opacity="0.05"/>
    </linearGradient>
    <linearGradient id="h-title" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFFFFF"/>
      <stop offset="1" stop-color="#D6CCEE"/>
    </linearGradient>
  </defs>
  ${body}

  <!-- index -->
  <text x="${padX}" y="${n(midY + indexSize * 0.36)}" font-family="${T.display}" font-size="${indexSize}" font-weight="700" letter-spacing="${indexSpacing}" fill="${COLORS.violet}">${escapeXml(heading.index)}</text>

  <!-- diamond marker -->
  <path d="${diamondPath(diamondX, midY, 8.5)}" fill="none" stroke="${COLORS.violet}" stroke-opacity="0.55" stroke-width="1.1"/>
  <path d="${diamondPath(diamondX, midY, 4)}" fill="${COLORS.paleLilac}"/>

  <!-- title -->
  <text x="${n(titleX)}" y="${n(midY + titleSize * 0.355)}" font-family="${T.display}" font-size="${titleSize}" font-weight="600" letter-spacing="${titleSpacing}" fill="url(#h-title)">${escapeXml(heading.title)}</text>

  <!-- rule + tick -->
  <line x1="${n(ruleStart)}" y1="${midY}" x2="${ruleEnd}" y2="${midY}" stroke="url(#h-rule)" stroke-width="1"/>
  ${plus(ruleEnd, midY, 4, { color: COLORS.violet, opacity: 0.65 })}
  <circle cx="${ruleEnd + 22}" cy="${midY}" r="1.4" fill="${COLORS.violet}" opacity="0.55"/>

  <!-- counter -->
  <text x="${W - padX}" y="${n(midY + 10.5 * 0.36)}" text-anchor="end" font-family="${T.body}" font-size="10.5" font-weight="600" letter-spacing="1.9" fill="#7F7A93">${escapeXml(counter)}</text>
</svg>
`;
};

const main = async () => {
  const book = new FontBook();
  for (const h of HEADINGS) {
    book.add("display", 700, "normal", h.index);
    book.add("display", 600, "normal", h.title);
  }
  book.add("body", 600, "normal", "0123456789 / " + HEADINGS.map((h) => h.index).join(""));
  await book.load();

  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const heading of HEADINGS) {
    const svg = render(book, heading, HEADINGS.length);
    const out = path.join(OUT_DIR, `${heading.file}.svg`);
    fs.writeFileSync(out, svg);
    console.log(`Wrote assets/headings/${heading.file}.svg (${(svg.length / 1024).toFixed(1)} KB)`);
  }
};

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = { main };

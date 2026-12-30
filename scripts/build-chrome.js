// Generates the non-text divider (assets/divider.svg) and the closing
// signature plate (assets/footer.svg).
// Run `node scripts/build-chrome.js` (or `npm run build`).
const fs = require("fs");
const path = require("path");
const { FontBook } = require("./lib/fonts");
const { T, n, sparkPath, diamondPath, cornerTicks, panel, svgOpen, escapeXml, COLORS } = require("./lib/svg");
const { BRAND } = require("./data");

const OUT_DIR = path.join(__dirname, "..", "assets");

// ---------------------------------------------------------------- divider --
const DIV_W = 1000;
const DIV_H = 26;

const renderDivider = () => {
  const cy = DIV_H / 2;
  const gap = 30;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${DIV_W}" height="${DIV_H}" viewBox="0 0 ${DIV_W} ${DIV_H}" role="presentation" aria-hidden="true">
  <defs>
    <linearGradient id="div-l" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${COLORS.violet}" stop-opacity="0"/>
      <stop offset="0.72" stop-color="${COLORS.violet}" stop-opacity="0.38"/>
      <stop offset="1" stop-color="${COLORS.lilac}" stop-opacity="0.85"/>
    </linearGradient>
    <linearGradient id="div-r" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${COLORS.lilac}" stop-opacity="0.85"/>
      <stop offset="0.28" stop-color="${COLORS.violet}" stop-opacity="0.38"/>
      <stop offset="1" stop-color="${COLORS.violet}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <line x1="0" y1="${cy}" x2="${DIV_W / 2 - gap}" y2="${cy}" stroke="url(#div-l)" stroke-width="1.2"/>
  <line x1="${DIV_W / 2 + gap}" y1="${cy}" x2="${DIV_W}" y2="${cy}" stroke="url(#div-r)" stroke-width="1.2"/>
  <path d="${diamondPath(DIV_W / 2, cy, 8)}" fill="#0B0B12" stroke="${COLORS.violet}" stroke-opacity="0.8" stroke-width="1.2"/>
  <path d="${diamondPath(DIV_W / 2, cy, 3.6)}" fill="${COLORS.paleLilac}"/>
  <path d="${sparkPath(DIV_W / 2 - 44, cy, 3.2)}" fill="${COLORS.violet}" opacity="0.55"/>
  <path d="${sparkPath(DIV_W / 2 + 44, cy, 3.2)}" fill="${COLORS.violet}" opacity="0.55"/>
  <circle cx="${DIV_W / 2 - 62}" cy="${cy}" r="1.3" fill="${COLORS.lilac}" opacity="0.5"/>
  <circle cx="${DIV_W / 2 + 62}" cy="${cy}" r="1.3" fill="${COLORS.lilac}" opacity="0.5"/>
</svg>
`;
};

// ----------------------------------------------------------------- footer --
const FOOT_W = 1000;
const FOOT_H = 162;

const FOOT_COPY = {
  wordmark: BRAND.name,
  statement: BRAND.statement,
  site: BRAND.websiteLabel,
  handle: `GITHUB / ${BRAND.username}`,
};

const renderFooter = (book) => {
  const { defs, body, p } = panel(FOOT_W, FOOT_H, {
    rx: 22,
    id: "f",
    aura: { cx: 0.5, cy: -0.08, r: 0.62, opacity: 0.32 },
    aura2: { cx: 0.08, cy: 1.0, r: 0.4, opacity: 0.14 },
  });

  const wmSize = 38;
  const wmSpacing = 3;
  const wmW = book.measure("display", 700, "normal", FOOT_COPY.wordmark, wmSize, wmSpacing);
  const wmX = (FOOT_W - wmW) / 2;
  const wmBase = 68;

  const stSize = 12.5;
  const stSpacing = 4.4;
  const stW = book.measure("display", 600, "normal", FOOT_COPY.statement, stSize, stSpacing);
  const stX = (FOOT_W - stW) / 2;

  return `${svgOpen(FOOT_W, FOOT_H, "RITM — I AM THE ALL WEB RITM — TheRITM.cv")}
  <title>RITM — ${escapeXml(BRAND.statement)}</title>
  <defs>
    <style>${book.css()}</style>
    ${defs}
    <linearGradient id="f-wm" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFFFFF"/>
      <stop offset="0.55" stop-color="#F1EBFF"/>
      <stop offset="1" stop-color="#B39AE8"/>
    </linearGradient>
    <linearGradient id="f-hair" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${COLORS.violet}" stop-opacity="0"/>
      <stop offset="0.5" stop-color="${COLORS.violet}" stop-opacity="0.42"/>
      <stop offset="1" stop-color="${COLORS.violet}" stop-opacity="0"/>
    </linearGradient>
    <filter id="f-glow" x="-15%" y="-40%" width="130%" height="180%">
      <feDropShadow dx="0" dy="0" stdDeviation="9" flood-color="${COLORS.electric}" flood-opacity="0.35"/>
    </filter>
  </defs>
  ${body}
  ${cornerTicks(FOOT_W, FOOT_H, 24, { color: COLORS.violet, opacity: 0.4 })}

  <!-- centred lockup -->
  <g>
    <path d="${sparkPath(wmX - 24, wmBase - 12, 6)}" fill="${COLORS.violet}"/>
    <path d="${sparkPath(wmX + wmW + 24, wmBase - 12, 6)}" fill="${COLORS.violet}"/>
    <text x="${n(wmX - wmSpacing / 2)}" y="${wmBase}" font-family="${T.display}" font-size="${wmSize}" font-weight="700" letter-spacing="${wmSpacing}" fill="url(#f-wm)" filter="url(#f-glow)">${escapeXml(FOOT_COPY.wordmark)}</text>
    <text x="${n(stX + stSpacing / 2)}" y="96" font-family="${T.display}" font-size="${stSize}" font-weight="600" letter-spacing="${stSpacing}" fill="${COLORS.lilac}">${escapeXml(FOOT_COPY.statement)}</text>
  </g>

  <!-- hairline with centre diamond -->
  <line x1="40" y1="120" x2="${FOOT_W / 2 - 16}" y2="120" stroke="url(#f-hair)" stroke-width="1"/>
  <line x1="${FOOT_W / 2 + 16}" y1="120" x2="${FOOT_W - 40}" y2="120" stroke="url(#f-hair)" stroke-width="1"/>
  <path d="${diamondPath(FOOT_W / 2, 120, 4.6)}" fill="${COLORS.violet}"/>

  <!-- bottom row -->
  <text x="44" y="143" font-family="${T.display}" font-size="13" font-weight="600" letter-spacing="0.4" fill="${COLORS.softWhite}">${escapeXml(FOOT_COPY.site)}</text>
  <text x="${FOOT_W - 44}" y="143" text-anchor="end" font-family="${T.body}" font-size="10.5" font-weight="600" letter-spacing="2" fill="#7F7A93">${escapeXml(FOOT_COPY.handle)}</text>
</svg>
`;
};

const main = async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const divider = renderDivider();
  fs.writeFileSync(path.join(OUT_DIR, "divider.svg"), divider);
  console.log(`Wrote assets/divider.svg (${(divider.length / 1024).toFixed(1)} KB)`);

  const book = new FontBook();
  book.add("display", 700, "normal", FOOT_COPY.wordmark);
  book.add("display", 600, "normal", FOOT_COPY.statement + FOOT_COPY.site);
  book.add("body", 600, "normal", FOOT_COPY.handle);
  await book.load();

  const footer = renderFooter(book);
  fs.writeFileSync(path.join(OUT_DIR, "footer.svg"), footer);
  console.log(`Wrote assets/footer.svg (${(footer.length / 1024).toFixed(1)} KB)`);
};

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = { main };

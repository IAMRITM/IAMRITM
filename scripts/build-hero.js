// Generates assets/hero.svg — the RITM profile hero banner.
// Run `node scripts/build-hero.js` (or `npm run build`).
const fs = require("fs");
const path = require("path");
const { FontBook } = require("./lib/fonts");
const { T, n, sparkPath, plus, COLORS, escapeXml } = require("./lib/svg");
const { BRAND } = require("./data");

const W = 1280;
const H = 600;
const OUT = path.join(__dirname, "..", "assets", "hero.svg");
const LOGO = path.join(__dirname, "..", "assets", "brand", "logo.png");

const COPY = {
  eyebrow: "INDEPENDENT DIGITAL IDENTITY",
  wordmark: "RITM",
  statementBefore: "I AM THE ",
  statementAccent: "ALL WEB",
  statementAfter: " RITM",
  descriptor: "AI-POWERED DEVELOPMENT · CREATIVE ENGINEERING · DIGITAL PRODUCTS",
  pill: "TheRITM.cv",
  serif: "Ideas, built into reality.",
  metaTL: "RITM / DIGITAL IDENTITY",
  metaTR: "TheRITM.cv",
  metaBL: "GITHUB / IAMRITM",
  metaBR: "AI · CREATIVE · ENGINEERING",
};

const render = (book, logoDataUri) => {
  // ---- layout constants ----
  const colX = 566;
  const cx = 272;
  const cy = 302;

  // ---- measured type ----
  const wordSize = 214;
  const wordSpacing = 1.5;
  const wordWidth = book.measure("display", 700, "normal", COPY.wordmark, wordSize, wordSpacing);
  const eyebrowSize = 13;
  const eyebrowSpacing = 3.4;
  const stSize = 26;
  const stSpacing = 4.4;
  const stBeforeW = book.measure("display", 600, "normal", COPY.statementBefore, stSize, stSpacing);
  const stAccentW = book.measure("display", 600, "normal", COPY.statementAccent, stSize, stSpacing);
  const descSize = 12.5;
  const descSpacing = 1.7;
  const descW = book.measure("body", 500, "normal", COPY.descriptor, descSize, descSpacing);
  const pillTextSize = 14.5;
  const pillTextW = book.measure("display", 600, "normal", COPY.pill, pillTextSize, 0.4);
  const pillW = Math.ceil(pillTextW + 24 + 18 + 22);
  const serifSize = 22;

  for (const [label, value, limit] of [
    ["wordmark", colX + wordWidth, W - 60],
    ["statement", colX + stBeforeW + stAccentW, W - 60],
    ["descriptor", colX + descW, W - 60],
  ]) {
    if (value > limit) throw new Error(`Hero ${label} overflows: ${value.toFixed(1)} > ${limit}`);
  }

  // ---- geometry ----
  const ringR = 226;
  const dotRingR = 208;
  const diamondR = 243;
  const logoW = 352;
  const logoH = Math.round((logoW * 601) / 640);
  const logoX = cx - logoW / 2;
  const logoY = cy - logoH / 2;

  const polar = (r, deg) => {
    const a = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  const arc = (from, to) => {
    const [x1, y1] = polar(ringR, from);
    const [x2, y2] = polar(ringR, to);
    const large = Math.abs(to - from) > 180 ? 1 : 0;
    return `M${n(x1)} ${n(y1)}A${ringR} ${ringR} 0 ${large} 1 ${n(x2)} ${n(y2)}`;
  };

  const sparkles = [
    [118, 132, 7, COLORS.lilac, 0, 0.85],
    [438, 150, 5, COLORS.violet, 1.3, 0.7],
    [86, 468, 5.5, COLORS.violet, 2.2, 0.75],
    [456, 456, 7.5, COLORS.paleLilac, 0.8, 0.9],
    [505, 246, 4, COLORS.lilac, 1.9, 0.65],
    [176, 98, 3.5, COLORS.violet, 2.6, 0.6],
    [372, 514, 4, COLORS.lilac, 0.4, 0.6],
  ]
    .map(
      ([x, y, r, color, delay, opacity]) =>
        `<path class="tw" d="${sparkPath(x, y, r)}" fill="${color}" opacity="${opacity}" style="animation-delay:${delay}s"/>`
    )
    .join("\n      ");

  const meta = (x, y, text, anchor = "start") =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${T.body}" font-size="10.5" font-weight="600" letter-spacing="2" fill="#726E84">${escapeXml(text)}</text>`;

  const pillY = 458;
  const pillH = 42;
  const pillMidY = pillY + pillH / 2;
  const serifX = colX + pillW + 22;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeXml(
    "RITM — I AM THE ALL WEB RITM. Independent digital identity: AI-powered development, creative engineering and digital products."
  )}">
  <title>RITM — ${escapeXml(BRAND.statement)}</title>
  <desc>RITM hero banner: the purple crystalline RITM crest inside precision orbit rings, beside the RITM wordmark, the statement “${escapeXml(
    BRAND.statement
  )}” and TheRITM.cv.</desc>
  <defs>
    <style>
      ${book.css()}
      .pulse { animation: pulse 7s ease-in-out infinite; }
      .tw { animation: tw 4.8s ease-in-out infinite; }
      .orbit { animation: orbit 80s linear infinite; transform-origin: ${cx}px ${cy}px; transform-box: view-box; }
      .scan { animation: scan 6.5s ease-in-out infinite; }
      @keyframes pulse { 0%, 100% { opacity: .6; } 50% { opacity: 1; } }
      @keyframes tw { 0%, 100% { opacity: .2; } 50% { opacity: 1; } }
      @keyframes orbit { to { transform: rotate(360deg); } }
      @keyframes scan { 0% { transform: translateY(0); opacity: 0; } 12% { opacity: .85; } 82% { opacity: .85; } 100% { transform: translateY(430px); opacity: 0; } }
      @media (prefers-reduced-motion: reduce) { .pulse, .tw, .orbit, .scan { animation: none; } .scan { opacity: 0; } }
    </style>
    <linearGradient id="base" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#060509"/>
      <stop offset="0.55" stop-color="${COLORS.black}"/>
      <stop offset="1" stop-color="#080512"/>
    </linearGradient>
    <radialGradient id="auraL" cx="0.2125" cy="0.5" r="0.47">
      <stop offset="0" stop-color="${COLORS.electric}" stop-opacity="0.42"/>
      <stop offset="0.38" stop-color="#4C1D95" stop-opacity="0.2"/>
      <stop offset="0.72" stop-color="${COLORS.deepPurple}" stop-opacity="0.08"/>
      <stop offset="1" stop-color="${COLORS.black}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="auraR" cx="0.9" cy="0.02" r="0.46">
      <stop offset="0" stop-color="${COLORS.violet}" stop-opacity="0.14"/>
      <stop offset="0.5" stop-color="${COLORS.deepPurple}" stop-opacity="0.05"/>
      <stop offset="1" stop-color="${COLORS.black}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="auraB" cx="0.3" cy="1.02" r="0.45">
      <stop offset="0" stop-color="#3B1D8F" stop-opacity="0.2"/>
      <stop offset="1" stop-color="${COLORS.black}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="crestGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="${COLORS.electric}" stop-opacity="0.62"/>
      <stop offset="0.5" stop-color="#4C1D95" stop-opacity="0.28"/>
      <stop offset="1" stop-color="${COLORS.black}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="gridFade" cx="0.5" cy="0.5" r="0.62">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.9"/>
      <stop offset="0.6" stop-color="#FFFFFF" stop-opacity="0.35"/>
      <stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="vignette" cx="0.5" cy="0.5" r="0.72">
      <stop offset="0.55" stop-color="#000000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000000" stop-opacity="0.55"/>
    </radialGradient>
    <pattern id="grid" width="56" height="56" patternUnits="userSpaceOnUse">
      <path d="M56 0H0V56" fill="none" stroke="${COLORS.violet}" stroke-opacity="0.16" stroke-width="1"/>
    </pattern>
    <mask id="gridMask">
      <rect width="${W}" height="${H}" fill="url(#gridFade)"/>
    </mask>
    <linearGradient id="wmGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFFFFF"/>
      <stop offset="0.48" stop-color="#F3EEFF"/>
      <stop offset="1" stop-color="#AF96E6"/>
    </linearGradient>
    <linearGradient id="stGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${COLORS.paleLilac}"/>
      <stop offset="0.55" stop-color="${COLORS.lilac}"/>
      <stop offset="1" stop-color="${COLORS.violet}"/>
    </linearGradient>
    <linearGradient id="edge" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${COLORS.violet}" stop-opacity="0.62"/>
      <stop offset="0.38" stop-color="${COLORS.electric}" stop-opacity="0.38"/>
      <stop offset="0.72" stop-color="${COLORS.violet}" stop-opacity="0.16"/>
      <stop offset="1" stop-color="${COLORS.violet}" stop-opacity="0.05"/>
    </linearGradient>
    <linearGradient id="topLine" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${COLORS.lilac}" stop-opacity="0"/>
      <stop offset="0.5" stop-color="${COLORS.paleLilac}" stop-opacity="0.85"/>
      <stop offset="1" stop-color="${COLORS.lilac}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="arcGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${COLORS.paleLilac}"/>
      <stop offset="0.6" stop-color="${COLORS.violet}"/>
      <stop offset="1" stop-color="${COLORS.electric}" stop-opacity="0.2"/>
    </linearGradient>
    <linearGradient id="vline" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${COLORS.violet}" stop-opacity="0"/>
      <stop offset="0.22" stop-color="${COLORS.violet}" stop-opacity="0.4"/>
      <stop offset="0.5" stop-color="${COLORS.lilac}" stop-opacity="0.75"/>
      <stop offset="0.78" stop-color="${COLORS.violet}" stop-opacity="0.4"/>
      <stop offset="1" stop-color="${COLORS.violet}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="scanGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${COLORS.lilac}" stop-opacity="0"/>
      <stop offset="0.5" stop-color="${COLORS.paleLilac}" stop-opacity="0.95"/>
      <stop offset="1" stop-color="${COLORS.lilac}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="pillEdge" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${COLORS.violet}" stop-opacity="0.85"/>
      <stop offset="1" stop-color="${COLORS.electric}" stop-opacity="0.45"/>
    </linearGradient>
    <filter id="wmGlow" x="-12%" y="-25%" width="124%" height="150%">
      <feDropShadow dx="0" dy="0" stdDeviation="16" flood-color="${COLORS.electric}" flood-opacity="0.32"/>
    </filter>
    <filter id="crestShadow" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="${COLORS.electric}" flood-opacity="0.38"/>
    </filter>
    <clipPath id="frame"><rect width="${W}" height="${H}" rx="26"/></clipPath>
  </defs>

  <g clip-path="url(#frame)">
    <rect width="${W}" height="${H}" fill="url(#base)"/>
    <rect width="${W}" height="${H}" fill="url(#auraL)"/>
    <rect width="${W}" height="${H}" fill="url(#auraR)"/>
    <rect width="${W}" height="${H}" fill="url(#auraB)"/>
    <rect width="${W}" height="${H}" fill="url(#grid)" mask="url(#gridMask)" opacity="0.55"/>

    <!-- Emblem stage -->
    <g>
      <ellipse class="pulse" cx="${cx}" cy="${cy + 4}" rx="212" ry="196" fill="url(#crestGlow)"/>
      <path d="M${cx} ${cy - diamondR}L${cx + diamondR} ${cy}L${cx} ${cy + diamondR}L${cx - diamondR} ${cy}Z" fill="none" stroke="${COLORS.electric}" stroke-opacity="0.26" stroke-width="1"/>
      <circle cx="${cx}" cy="${cy}" r="${ringR}" fill="none" stroke="${COLORS.violet}" stroke-opacity="0.2" stroke-width="1.2"/>
      <circle cx="${cx}" cy="${cy}" r="${dotRingR}" fill="none" stroke="${COLORS.violet}" stroke-opacity="0.42" stroke-width="2" stroke-linecap="round" stroke-dasharray="0.5 10.2"/>
      <path d="${arc(-152)}" fill="none" stroke="url(#arcGrad)" stroke-width="2.2" stroke-linecap="round"/>
      <path d="${arc(28)}" fill="none" stroke="url(#arcGrad)" stroke-width="2.2" stroke-linecap="round"/>
      <image href="${logoDataUri}" x="${n(logoX)}" y="${n(logoY)}" width="${logoW}" height="${logoH}" filter="url(#crestShadow)"/>
      <g class="orbit">
        <circle cx="${cx}" cy="${cy - ringR}" r="9" fill="${COLORS.violet}" opacity="0.22"/>
        <path d="${sparkPath(cx, cy - ringR, 5.5)}" fill="${COLORS.paleLilac}"/>
      </g>
      ${sparkles}
      <circle cx="170" cy="508" r="1.6" fill="${COLORS.lilac}" opacity="0.55"/>
      <circle cx="392" cy="92" r="1.5" fill="${COLORS.violet}" opacity="0.6"/>
      <circle cx="512" cy="196" r="1.4" fill="${COLORS.lilac}" opacity="0.5"/>
    </g>

    <!-- Vertical separator with travelling scan -->
    <g>
      <line x1="534" y1="84" x2="534" y2="522" stroke="url(#vline)" stroke-width="1"/>
      <path d="M534 296L540 302L534 308L528 302Z" fill="${COLORS.violet}"/>
      <path d="M534 298.4L537.6 302L534 305.6L530.4 302Z" fill="${COLORS.paleLilac}"/>
      <rect class="scan" x="512" y="84" width="44" height="1.4" fill="url(#scanGrad)"/>
    </g>

    <!-- Identity lockup -->
    <g>
      <path d="${sparkPath(colX + 6, 134, 6)}" fill="${COLORS.violet}"/>
      <text x="${colX + 22}" y="138" font-family="${T.display}" font-size="${eyebrowSize}" font-weight="600" letter-spacing="${eyebrowSpacing}" fill="${COLORS.violet}">${escapeXml(COPY.eyebrow)}</text>

      <text x="${colX - 2}" y="320" font-family="${T.display}" font-size="${wordSize}" font-weight="700" letter-spacing="${wordSpacing}" fill="url(#wmGrad)" filter="url(#wmGlow)">${escapeXml(COPY.wordmark)}</text>

      <text x="${colX}" y="386" font-family="${T.display}" font-size="${stSize}" font-weight="600" letter-spacing="${stSpacing}" fill="${COLORS.softWhite}">${escapeXml(COPY.statementBefore)}<tspan fill="url(#stGrad)">${escapeXml(COPY.statementAccent)}</tspan><tspan fill="${COLORS.softWhite}">${escapeXml(COPY.statementAfter)}</tspan></text>

      <text x="${colX}" y="430" font-family="${T.body}" font-size="${descSize}" font-weight="500" letter-spacing="${descSpacing}" fill="${COLORS.muted}">${escapeXml(COPY.descriptor)}</text>

      <!-- Site pill -->
      <rect x="${colX}" y="${pillY}" width="${pillW}" height="${pillH}" rx="${pillH / 2}" fill="${COLORS.electric}" fill-opacity="0.16" stroke="url(#pillEdge)" stroke-width="1.2"/>
      <text x="${colX + 24}" y="${n(pillMidY + pillTextSize * 0.35)}" font-family="${T.display}" font-size="${pillTextSize}" font-weight="600" letter-spacing="0.4" fill="${COLORS.softWhite}">${escapeXml(COPY.pill)}</text>
      <g transform="translate(${colX + pillW - 38} ${pillMidY - 8})">
        <path d="M2 14L14 2M5 2H14V11" fill="none" stroke="${COLORS.lilac}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
      <text x="${serifX}" y="${n(pillMidY + 7)}" font-family="${T.serif}" font-style="italic" font-size="${serifSize}" fill="#C7B5EE">${escapeXml(COPY.serif)}</text>
    </g>

    <!-- Card chrome -->
    <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="26" fill="none" stroke="url(#edge)" stroke-width="1.5"/>
    <rect x="300" y="0.75" width="680" height="1.6" fill="url(#topLine)" opacity="0.85"/>

    <!-- Corner metadata -->
    <g>
      <path d="${sparkPath(46, 42, 4.5)}" fill="${COLORS.violet}" opacity="0.9"/>
      <text x="58" y="46" font-family="${T.body}" font-size="10.5" font-weight="600" letter-spacing="2" fill="#726E84">${escapeXml(COPY.metaTL)}</text>
      ${meta(W - 44, 46, COPY.metaTR, "end")}
      ${meta(46, 570, COPY.metaBL)}
      ${meta(W - 44, 570, COPY.metaBR, "end")}
    </g>
  </g>
  <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="25" fill="none" stroke="#FFFFFF" stroke-opacity="0.03" stroke-width="1"/>
</svg>
`;
};

const main = async () => {
  const book = new FontBook();
  book.add("display", 700, "normal", COPY.wordmark);
  book.add(
    "display",
    600,
    "normal",
    COPY.eyebrow + COPY.statementBefore + COPY.statementAccent + COPY.statementAfter + COPY.pill
  );
  book.add("body", 500, "normal", COPY.descriptor);
  book.add("body", 600, "normal", COPY.metaTL + COPY.metaTR + COPY.metaBL + COPY.metaBR);
  book.add("serif", 400, "italic", COPY.serif);
  await book.load();

  const logo = fs.readFileSync(LOGO);
  const svg = render(book, `data:image/png;base64,${logo.toString("base64")}`);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, svg);
  console.log(`Wrote assets/hero.svg (${(svg.length / 1024).toFixed(1)} KB)`);
};

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = { main };

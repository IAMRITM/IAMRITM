// Generates assets/links/<id>.svg — the website feature row and six paired
// social link buttons. All official destinations come from scripts/data.js.
// Run `node scripts/build-links.js` (or `npm run build`).
const fs = require("fs");
const path = require("path");
const { FontBook } = require("./lib/fonts");
const { getIcon, placeIcon } = require("./lib/icons");
const { T, n, sparkPath, panel, svgOpen, escapeXml, COLORS } = require("./lib/svg");
const { LINKS } = require("./data");

const OUT_DIR = path.join(__dirname, "..", "assets", "links");

// ---------------------------------------------------------- website feature --
const FEAT_W = 1000;
const FEAT_H = 104;

const renderFeature = (book, link, icon) => {
  const { defs, body, p } = panel(FEAT_W, FEAT_H, {
    rx: 20,
    id: "w",
    aura: { cx: 0.07, cy: 0.5, r: 0.42, opacity: 0.46 },
    aura2: { cx: 0.97, cy: 0.08, r: 0.36, opacity: 0.16 },
  });
  const tileX = 28;
  const tileY = 26;
  const tile = 52;
  const overlineSize = 10.5;
  const overlineSpacing = 2.4;
  const handleSize = 26;
  const arrowCx = FEAT_W - 52;
  const noteSize = 12.5;

  return `${svgOpen(FEAT_W, FEAT_H, `${link.overline}: ${link.handle}${link.note ? " — " + link.note : ""}`)}
  <title>${escapeXml(link.overline)} — ${escapeXml(link.handle)}</title>
  <defs>
    <style>${book.css()}</style>
    ${defs}
    <linearGradient id="w-tile" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#2A1552"/>
      <stop offset="1" stop-color="#130C25"/>
    </linearGradient>
    <linearGradient id="w-handle" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#FFFFFF"/>
      <stop offset="1" stop-color="#E3D6FF"/>
    </linearGradient>
  </defs>
  ${body}

  <!-- icon tile -->
  <rect x="${tileX}" y="${tileY}" width="${tile}" height="${tile}" rx="15" fill="url(#w-tile)" stroke="${COLORS.violet}" stroke-opacity="0.65" stroke-width="1.1"/>
  ${placeIcon(icon, tileX + (tile - 26) / 2, tileY + (tile - 26) / 2, 26, { fill: COLORS.paleLilac })}

  <!-- label + handle -->
  <text x="100" y="43" font-family="${T.body}" font-size="${overlineSize}" font-weight="600" letter-spacing="${overlineSpacing}" fill="${COLORS.lilac}">${escapeXml(link.overline)}</text>
  <text x="100" y="77" font-family="${T.display}" font-size="${handleSize}" font-weight="600" letter-spacing="0.2" fill="url(#w-handle)">${escapeXml(link.handle)}</text>

  <!-- note + arrow -->
  ${link.note ? `<text x="${arrowCx - 32}" y="58" text-anchor="end" font-family="${T.body}" font-size="${noteSize}" font-weight="400" fill="${COLORS.muted}">${escapeXml(link.note)}</text>` : ""}
  <circle cx="${arrowCx - 1}" cy="52" r="17.5" fill="#160E2C" stroke="${COLORS.violet}" stroke-opacity="0.62" stroke-width="1.2"/>
  ${placeIcon(iconArrow, arrowCx - 9, 44, 16, { fill: COLORS.paleLilac })}
  <path d="${sparkPath(FEAT_W - 100, 22, 4)}" fill="${COLORS.violet}" opacity="0.6"/>
</svg>
`;
};

let iconArrow;

// ------------------------------------------------------------ paired button --
const PAIR_W = 492;
const PAIR_H = 96;

const renderPair = (book, link, icon) => {
  const { defs, body, p } = panel(PAIR_W, PAIR_H, {
    rx: 18,
    id: "l",
    aura: { cx: 0.07, cy: 0.5, r: 0.5, opacity: 0.34 },
    aura2: { cx: 0.98, cy: 0.05, r: 0.3, opacity: 0.12 },
  });

  const tile = 44;
  const tileX = 24;
  const tileY = 26;
  const textX = 84;
  const overlineSize = 9.5;
  const overlineSpacing = 1.9;
  const handleSize = 19.5;
  const overlineW = book.measure("body", 600, "normal", link.overline, overlineSize, overlineSpacing);
  const handleW = book.measure("display", 600, "normal", link.handle, handleSize, 0.2);
  if (textX + Math.max(overlineW, handleW) > PAIR_W - 74) {
    throw new Error(`Link "${link.id}" text overflows: ${link.handle}`);
  }
  const arrowCx = PAIR_W - 38;

  return `${svgOpen(PAIR_W, PAIR_H, `${link.overline}: ${link.handle}`)}
  <title>${escapeXml(link.overline)} — ${escapeXml(link.handle)}</title>
  <defs>
    <style>${book.css()}</style>
    ${defs}
    <linearGradient id="l-tile" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#1D1238"/>
      <stop offset="1" stop-color="#110C1F"/>
    </linearGradient>
  </defs>
  ${body}

  <!-- icon tile -->
  <rect x="${tileX}" y="${tileY}" width="${tile}" height="${tile}" rx="13" fill="url(#l-tile)" stroke="#3A2B63" stroke-width="1.1"/>
  ${placeIcon(icon, tileX + (tile - 22) / 2, tileY + (tile - 22) / 2, 22, { fill: "#E4D8FA" })}

  <!-- labels -->
  <text x="${textX}" y="40" font-family="${T.body}" font-size="${overlineSize}" font-weight="600" letter-spacing="${overlineSpacing}" fill="#B5A2DE">${escapeXml(link.overline)}</text>
  <text x="${textX}" y="68" font-family="${T.display}" font-size="${handleSize}" font-weight="600" letter-spacing="0.2" fill="${COLORS.softWhite}">${escapeXml(link.handle)}</text>

  <!-- arrow -->
  <circle cx="${arrowCx}" cy="48" r="15" fill="#130E22" stroke="#3D2E68" stroke-width="1.1"/>
  ${placeIcon(iconArrow, arrowCx - 6.5, 41.5, 13, { fill: "#C9B8F2" })}
</svg>
`;
};

const main = async () => {
  iconArrow = await getIcon("arrowUpRight");
  const feature = LINKS[0];
  const pairs = LINKS.slice(1);

  const book = new FontBook();
  book.add("body", 600, "normal", feature.overline + pairs.map((l) => l.overline).join(""));
  book.add("display", 600, "normal", feature.handle + pairs.map((l) => l.handle).join(""));
  if (feature.note) book.add("body", 400, "normal", feature.note);
  await book.load();

  fs.mkdirSync(OUT_DIR, { recursive: true });

  const featureSvg = renderFeature(book, feature, LINKS[0].icon === "spark" ? await getIcon("spark") : await getIcon(feature.icon));
  fs.writeFileSync(path.join(OUT_DIR, `${feature.id}.svg`), featureSvg);
  console.log(`Wrote assets/links/${feature.id}.svg (${(featureSvg.length / 1024).toFixed(1)} KB)`);

  for (const link of pairs) {
    const svg = renderPair(book, link, await getIcon(link.icon));
    fs.writeFileSync(path.join(OUT_DIR, `${link.id}.svg`), svg);
    console.log(`Wrote assets/links/${link.id}.svg (${(svg.length / 1024).toFixed(1)} KB)`);
  }
};

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = { main };

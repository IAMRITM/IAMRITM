// Generates assets/projects/<id>.svg — six project cards (600x290).
// Cards are static images; linking is handled by the README only when a
// verified URL exists in scripts/data.js.
// Run `node scripts/build-projects.js` (or `npm run build`).
const fs = require("fs");
const path = require("path");
const { FontBook } = require("./lib/fonts");
const { getIcon, placeIcon } = require("./lib/icons");
const { T, n, sparkPath, diamondPath, plus, panel, svgOpen, escapeXml, COLORS } = require("./lib/svg");
const { wrapText } = require("./lib/theme");
const { PROJECTS } = require("./data");

const W = 600;
const H = 290;
const RX = 22;
const OUT_DIR = path.join(__dirname, "..", "assets", "projects");

const STATUS = {
  ONGOING: { label: "ONGOING PROJECT", fill: "#1A0F35", stroke: "#6D2BE0", dot: "#C084FC", text: "#E9D5FF" },
  CONCEPT: { label: "CONCEPT", fill: "#121019", stroke: "#342D4B", dot: "#8B86A0", text: "#BDB8CE" },
};

const render = (book, project, icons) => {
  const { defs, body, p } = panel(W, H, {
    rx: RX,
    id: "p",
    aura: { cx: 0.83, cy: 0.3, r: 0.62, opacity: 0.26 },
    aura2: { cx: 0.02, cy: 1.0, r: 0.5, opacity: 0.16 },
  });

  const padX = 40;

  // --- top-left index label ---
  const indexLabel = `PROJECT ${project.index}`;
  const indexSize = 10;
  const indexSpacing = 2;
  const indexW = book.measure("body", 600, "normal", indexLabel, indexSize, indexSpacing);

  // --- status pill (right aligned) ---
  const status = STATUS[project.status];
  const stSize = 9.5;
  const stSpacing = 1.4;
  const stTextW = book.measure("body", 600, "normal", status.label, stSize, stSpacing);
  const stH = 24;
  const stPadL = 12;
  const stDot = 4;
  const stGap = 7;
  const stPadR = 11;
  const stW = stPadL + stDot + stGap + stTextW + stPadR;
  const stX = W - padX - stW;
  const stY = 34;

  // --- name ---
  const nameSize = 31;
  const nameSpacing = 0.2;
  const nameW = book.measure("display", 600, "normal", project.name, nameSize, nameSpacing);
  if (nameW > 342) throw new Error(`Project "${project.name}" name too wide (${nameW.toFixed(1)})`);

  // --- description ---
  const descSize = 14;
  const descLeading = 22;
  const descMaxW = 344;
  const descLines = wrapText((s) => book.measure("body", 400, "normal", s, descSize, 0), project.description, descMaxW, 2);
  const descBase = 166;

  // --- tags ---
  const tagSize = 10.5;
  const tagSpacing = 1.0;
  const tagH = 26;
  const tagY = 226;
  let tagX = padX;
  const tags = project.tags.map((tag) => {
    const tw = Math.ceil(book.measure("body", 600, "normal", tag, tagSize, tagSpacing) + 14) + 14;
    const el = `<g>
      <rect x="${tagX}" y="${tagY}" width="${tw}" height="${tagH}" rx="${tagH / 2}" fill="#130F21" stroke="#2C2247" stroke-width="1"/>
      <text x="${n(tagX + tw / 2)}" y="${n(tagY + tagH / 2 + tagSize * 0.36)}" text-anchor="middle" font-family="${T.body}" font-size="${tagSize}" font-weight="600" letter-spacing="${tagSpacing}" fill="#C6C0D8">${escapeXml(tag)}</text>
    </g>`;
    tagX += tw + 8;
    return el;
  });
  if (tagX - 8 > 386) throw new Error(`Project "${project.name}" tags overflow: ${tagX - 8}`);

  // --- glyph tile ---
  const tile = 152;
  const tileX = W - padX - tile;
  const tileY = 92;
  const gcx = tileX + tile / 2;
  const gcy = tileY + tile / 2;
  const glyphSize = 66;

  return `${svgOpen(W, H, `${project.name} — ${status.label}: ${project.description}`)}
  <title>${escapeXml(project.name)} — ${escapeXml(status.label)}</title>
  <defs>
    <style>${book.css()}
      .ring-spin { animation: ringSpin 60s linear infinite; transform-box: fill-box; transform-origin: center; }
      @keyframes ringSpin { to { transform: rotate(360deg); } }
      @media (prefers-reduced-motion: reduce) { .ring-spin { animation: none; } }
    </style>
    ${defs}
    <linearGradient id="p-name" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFFFFF"/>
      <stop offset="1" stop-color="#D9CFF2"/>
    </linearGradient>
    <linearGradient id="p-tile" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#1B1236"/>
      <stop offset="0.55" stop-color="#110C20"/>
      <stop offset="1" stop-color="#0B0814"/>
    </linearGradient>
    <linearGradient id="p-tileEdge" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${COLORS.violet}" stop-opacity="0.75"/>
      <stop offset="0.5" stop-color="${COLORS.electric}" stop-opacity="0.35"/>
      <stop offset="1" stop-color="${COLORS.violet}" stop-opacity="0.12"/>
    </linearGradient>
    <radialGradient id="p-tileGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="${COLORS.electric}" stop-opacity="0.42"/>
      <stop offset="1" stop-color="${COLORS.electric}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="p-rule" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${COLORS.violet}"/>
      <stop offset="1" stop-color="${COLORS.violet}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  ${body}

  <!-- top-left: project index -->
  <path d="${sparkPath(padX + 4, 46, 4)}" fill="${COLORS.violet}"/>
  <text x="${padX + 16}" y="50" font-family="${T.body}" font-size="${indexSize}" font-weight="600" letter-spacing="${indexSpacing}" fill="#8E88A4">${escapeXml(indexLabel)}</text>
  ${plus(padX + indexW + 30, 46, 3.5, { color: COLORS.violet, opacity: 0.5 })}

  <!-- top-right: status -->
  <g>
    <rect x="${n(stX)}" y="${stY}" width="${n(stW)}" height="${stH}" rx="${stH / 2}" fill="${status.fill}" stroke="${status.stroke}" stroke-width="1"/>
    <circle cx="${n(stX + stPadL + stDot / 2)}" cy="${stY + stH / 2}" r="2.4" fill="${status.dot}"/>
    <text x="${n(stX + stPadL + stDot + stGap - stSpacing / 2)}" y="${n(stY + stH / 2 + stSize * 0.36)}" font-family="${T.body}" font-size="${stSize}" font-weight="600" letter-spacing="${stSpacing}" fill="${status.text}">${escapeXml(status.label)}</text>
  </g>

  <!-- name -->
  <text x="${padX}" y="116" font-family="${T.display}" font-size="${nameSize}" font-weight="600" letter-spacing="${nameSpacing}" fill="url(#p-name)">${escapeXml(project.name)}</text>
  <line x1="${padX}" y1="135" x2="${padX + 42}" y2="135" stroke="url(#p-rule)" stroke-width="2" stroke-linecap="round"/>

  <!-- description -->
  ${descLines
    .map(
      (line, i) =>
        `<text x="${padX}" y="${descBase + i * descLeading}" font-family="${T.body}" font-size="${descSize}" font-weight="400" fill="#B7B2C8">${escapeXml(line)}</text>`
    )
    .join("\n  ")}

  <!-- tags -->
  ${tags.join("\n  ")}

  <!-- glyph tile -->
  <g>
    <rect x="${tileX}" y="${tileY}" width="${tile}" height="${tile}" rx="24" fill="url(#p-tile)"/>
    <rect x="${tileX}" y="${tileY}" width="${tile}" height="${tile}" rx="24" fill="url(#p-tileGlow)"/>
    <rect x="${tileX}" y="${tileY}" width="${tile}" height="${tile}" rx="24" fill="none" stroke="url(#p-tileEdge)" stroke-width="1.2"/>
    <circle cx="${gcx}" cy="${gcy}" r="55" fill="none" stroke="${COLORS.violet}" stroke-opacity="0.2" stroke-width="1"/>
    <circle class="ring-spin" cx="${gcx}" cy="${gcy}" r="43" fill="none" stroke="${COLORS.violet}" stroke-opacity="0.5" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="0.6 8"/>
    <path d="${diamondPath(gcx, gcy, 66)}" fill="none" stroke="${COLORS.electric}" stroke-opacity="0.16" stroke-width="1"/>
    ${placeIcon(icons[project.glyph], gcx - glyphSize / 2, gcy - glyphSize / 2, glyphSize, { fill: "#E2D4FF" })}
    <path d="${sparkPath(tileX + tile - 18, tileY + 18, 5)}" fill="${COLORS.paleLilac}"/>
    <path d="${sparkPath(tileX + 18, tileY + tile - 18, 3.2)}" fill="${COLORS.violet}" opacity="0.75"/>
  </g>
</svg>
`;
};

const main = async () => {
  const book = new FontBook();
  book.add("display", 600, "normal", PROJECTS.map((p) => p.name).join(""));
  book.add("body", 600, "normal", Object.values(STATUS).map((s) => s.label).join("") + PROJECTS.map((p) => `PROJECT ${p.index}${p.tags.join("")}`).join(""));
  book.add("body", 400, "normal", PROJECTS.map((p) => p.description).join(" "));
  await book.load();

  const icons = {};
  for (const p of PROJECTS) icons[p.glyph] = await getIcon(p.glyph);

  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const project of PROJECTS) {
    const svg = render(book, project, icons);
    fs.writeFileSync(path.join(OUT_DIR, `${project.id}.svg`), svg);
    console.log(`Wrote assets/projects/${project.id}.svg (${(svg.length / 1024).toFixed(1)} KB)`);
  }
};

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = { main };

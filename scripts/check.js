// Self-contained validation for the RITM profile repository — no dependencies.
// Run `npm run check` / `node scripts/check.js`.
const fs = require("fs");
const path = require("path");
const { BRAND, HEADINGS, PROJECTS, STACK, LINKS } = require("./data");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

const errors = [];
const warnings = [];
const pass = [];
const fail = (message) => errors.push(message);
const warn = (message) => warnings.push(message);
const ok = (message) => pass.push(message);

// ----------------------------------------------------------------- expected --
const EXPECTED_LINKS = [
  "https://TheRITM.cv",
  "https://t.me/RITM_Freelancer",
  "https://t.me/TheRITM_Co",
  "https://x.com/TheRITM_Co",
  "https://x.com/RITM_org",
  "https://ble.ir/RITM_Freelancer",
  "https://ble.me/TheRITM_Co",
];
const EXPECTED_PROJECTS = {
  ritenger: "ONGOING",
  iranemrooz: "ONGOING",
  "ritm-workspace": "CONCEPT",
  "ritm-mail": "CONCEPT",
  riflow: "CONCEPT",
  rifile: "CONCEPT",
};
const EXPECTED_HEADINGS = ["about", "build", "projects", "stack", "activity", "contributions", "connect"];
const EXPECTED_STACK = ["JavaScript", "TypeScript", "Python", "Rust", "Java", "Kotlin", "C#", "HTML", "CSS", "Premiere Pro", "After Effects", "AI Tools", "Telegram Bots", "Tauri", "Supabase"];
// Legacy strings left over from the previous profile template. They are written
// as hex escapes so this scanner never contains them verbatim.
const BANNED = [
  /\x61\x6e\x6e\x61\s*\x76\x69\x6c\x6c\x61\x72\x72\x65\x61\x6c/i,
  /\x61\x6e\x6e\x61\x76\x69\x31\x31\x61\x72\x72\x65\x61/i,
  /\x61\x6e\x6e\x61\x76\x69\x6c\x6c\x61\x72\x72\x65\x61\x6c/i,
  /\x65\x76\x65\x72\x66\x6c\x75\x6f\x72\x65\x73\x63\x65\x6e\x74/i,
  /\b\x67\x6f\x76\x65\x6e\x64\b/i,
  /\b\x70\x65\x65\x6b\x79\b/i,
  /\x64\x65\x76\.\x74\x6f/i,
  /\x64\x65\x76\x74\x6f/i,
  /\b\x63\x6f\x73\x6d\x69\x63\b/i,
];

// -------------------------------------------------------------- XML checker --
// Lightweight well-formedness check (tags, nesting, entities) + SVG rules.
function checkSvg(rel) {
  const src = read(rel);
  const local = [];
  const ids = new Set();
  for (const m of src.matchAll(/\bid="([^"]+)"/g)) ids.add(m[1]);

  // 1. Structural well-formedness.
  const stack = [];
  const tagRe = /<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<!DOCTYPE[^>]*>/g;
  let last = 0;
  let match;
  while ((match = tagRe.exec(src))) {
    const between = src.slice(last, match.index);
    if (/</.test(between)) local.push(`raw "<" outside a tag near offset ${match.index}`);
    last = tagRe.lastIndex;
    if (!match[2]) continue; // comment / PI / doctype
    const [, closing, name, , selfClosing] = match;
    if (closing) {
      const open = stack.pop();
      if (open !== name) local.push(`mismatched closing </${name}> (expected </${open}>)`);
    } else if (!selfClosing) {
      stack.push(name);
    }
  }
  if (/</.test(src.slice(last))) local.push("raw \"<\" after last tag");
  if (stack.length) local.push(`unclosed tags: ${stack.join(", ")}`);

  // 2. Raw ampersands must be entities.
  for (const m of src.matchAll(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g)) {
    local.push(`unescaped "&" near offset ${m.index}`);
    break;
  }

  // 3. Root attributes.
  const rootTag = src.slice(0, src.indexOf(">") + 1);
  if (!/^<svg\b/.test(rootTag)) local.push("does not start with <svg>");
  for (const attr of ["xmlns", "width", "height", "viewBox"]) {
    if (!new RegExp(`\\b${attr}="[^"]+"`).test(rootTag)) local.push(`root <svg> missing ${attr}`);
  }

  // 4. No active or external content.
  if (/<script\b/i.test(src)) local.push("contains <script>");
  if (/<foreignObject\b/i.test(src)) local.push("contains <foreignObject>");
  if (/\son[a-z]+\s*=/i.test(src)) local.push("contains inline event handler attribute");
  if (/@import\b/i.test(src)) local.push("contains CSS @import");
  if (/(?:xlink:)?href="(?!#|data:)/i.test(src)) local.push("contains a non-data external href");
  for (const m of src.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) {
    const target = m[2].trim();
    if (target.startsWith("#")) {
      if (!ids.has(target.slice(1))) local.push(`unresolved reference url(${target})`);
    } else if (!/^(data:|https:\/\/fonts\.googleapis\.com|https:\/\/fonts\.gstatic\.com)/.test(target)) {
      local.push(`unexpected url(${target.slice(0, 60)})`);
    } else if (/^https?:/.test(target)) {
      local.push(`external runtime url(${target.slice(0, 60)})`);
    }
  }
  for (const m of src.matchAll(/(?:xlink:)?href="#([^"]+)"/g)) {
    if (!ids.has(m[1])) local.push(`unresolved href #${m[1]}`);
  }

  // 5. Text-bearing SVGs must carry a dark panel and embedded fonts.
  if (/<text\b/.test(src)) {
    if (!/<rect[^>]*fill="url\(#[^"]+\)"/.test(src)) local.push("text-bearing SVG without a full panel background");
    if (!/@font-face\s*\{/.test(src)) local.push("text-bearing SVG without embedded @font-face");
  }
  // 6. Embedded images must be data URIs.
  for (const m of src.matchAll(/<image\b[^>]*href="([^"]+)"/g)) {
    if (!m[1].startsWith("data:image/")) local.push("<image> is not a data URI");
  }

  // 7. Accessibility basics (purely decorative SVGs opt out explicitly).
  const decorative = /aria-hidden="true"/.test(rootTag) || /role="presentation"/.test(rootTag);
  if (!decorative) {
    if (!/aria-label="[^"]+"/.test(rootTag)) local.push("missing aria-label on root <svg>");
    if (!/<title>/.test(src)) local.push("missing <title>");
  }

  const sizeKb = Buffer.byteLength(src) / 1024;
  if (sizeKb > 420) warn(`${rel} is large (${sizeKb.toFixed(0)} KB)`);

  for (const message of local) fail(`${rel}: ${message}`);
  return { sizeKb, hasText: /<text\b/.test(src) };
}

// ------------------------------------------------------------------ checks --
// 1. Data file.
if (BRAND.username !== "IAMRITM") fail(`BRAND.username is "${BRAND.username}", expected "IAMRITM"`);
if (BRAND.website !== "https://TheRITM.cv") fail(`BRAND.website is "${BRAND.website}"`);
if (BRAND.statement !== "I AM THE ALL WEB RITM") fail("BRAND.statement mismatch");
ok("Brand constants: IAMRITM · TheRITM.cv · I AM THE ALL WEB RITM");

const linkUrls = LINKS.map((l) => l.href);
if (JSON.stringify(linkUrls) !== JSON.stringify(EXPECTED_LINKS)) fail(`Official links mismatch:\n  got      ${linkUrls.join(", ")}\n  expected ${EXPECTED_LINKS.join(", ")}`);
else ok(`Official links: all ${LINKS.length} URLs match the brief`);

if (JSON.stringify(HEADINGS.map((h) => h.file)) !== JSON.stringify(EXPECTED_HEADINGS)) fail("Section heading list changed unexpectedly");
else ok(`Section headings: ${HEADINGS.length} ordered plates`);

for (const p of PROJECTS) {
  if (EXPECTED_PROJECTS[p.id] !== p.status) fail(`Project "${p.id}" status is "${p.status}", expected "${EXPECTED_PROJECTS[p.id]}"`);
  if (p.url && !/^https:\/\//.test(p.url)) fail(`Project "${p.id}" has a non-HTTPS url`);
}
if (Object.keys(EXPECTED_PROJECTS).length !== PROJECTS.length) fail("Project count mismatch");
else ok(`Projects: ${PROJECTS.length} cards (${PROJECTS.filter((p) => p.status === "ONGOING").length} ongoing, ${PROJECTS.filter((p) => p.status === "CONCEPT").length} concepts)`);

const stackLabels = STACK.flatMap((g) => g.tiles.map((t) => t.label));
if (JSON.stringify(stackLabels) !== JSON.stringify(EXPECTED_STACK)) fail(`Tech stack list mismatch: ${stackLabels.join(", ")}`);
else ok(`Tech stack: ${stackLabels.length} verified tools in ${STACK.length} groups`);

// 2. README ↔ assets.
const readme = read("README.md");
const localRefs = [...readme.matchAll(/src="(assets\/[^"]+)"/g)].map((m) => m[1]);
for (const ref of new Set(localRefs)) {
  if (!exists(ref)) fail(`README references missing file: ${ref}`);
}
const assetFiles = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) walk(rel);
    else assetFiles.push(rel);
  }
};
walk("assets");
for (const file of assetFiles) {
  if (file.endsWith(".png")) continue; // master logo is embedded by generators, not linked directly
  if (!localRefs.includes(file)) fail(`Unused asset not referenced by README: ${file}`);
}
const allSvgs = assetFiles.filter((f) => f.endsWith(".svg")).sort();
ok(`README references ${new Set(localRefs).size} local images; all ${allSvgs.length} SVGs in assets/ are used`);

for (const url of EXPECTED_LINKS) {
  if (!readme.includes(`href="${url}"`)) fail(`README has no anchor for ${url}`);
}
ok("README anchors: every official URL is linked");

for (const h of HEADINGS) {
  if (!readme.includes(`src="assets/headings/${h.file}.svg"`)) fail(`README missing heading ${h.file}`);
}
for (const p of PROJECTS) {
  if (!readme.includes(`src="assets/projects/${p.id}.svg"`)) fail(`README missing project card ${p.id}`);
  if (p.url && !readme.includes(p.url)) fail(`Project ${p.id} has url in data.js but README does not link it`);
}
for (const l of LINKS) {
  if (!readme.includes(`src="assets/links/${l.id}.svg"`)) fail(`README missing link button ${l.id}`);
}
const todoCount = (readme.match(/TODO\(project URL\)/g) || []).length;
const unlinked = PROJECTS.filter((p) => !p.url).length;
if (todoCount < unlinked) fail(`README has ${todoCount} project-URL TODOs for ${unlinked} unlinked projects`);
else ok(`Project link state: ${PROJECTS.length - unlinked} linked, ${unlinked} awaiting verified URLs (${todoCount} TODO markers)`);

if (!/raw\.githubusercontent\.com\/IAMRITM\/IAMRITM\/output\/ritm-contribution-snake-dark\.svg/.test(readme) ||
    !/raw\.githubusercontent\.com\/IAMRITM\/IAMRITM\/output\/ritm-contribution-snake\.svg/.test(readme)) {
  fail("README snake <picture> must reference both RITM snake SVGs on the output branch");
} else ok("Snake <picture>: dark + light variants wired to IAMRITM/IAMRITM@output");

// 3. Asset checks.
let totalKb = 0;
for (const file of allSvgs) {
  const { sizeKb } = checkSvg(file);
  totalKb += sizeKb;
  // No runtime references to anything other than data URIs or in-document ids.
  const src = read(file);
  for (const m of src.matchAll(/<image\b[^>]*\bhref="([^"]+)"/g)) {
    if (!m[1].startsWith("data:")) fail(`${file}: <image> references external content "${m[1]}"`);
  }
}
if (!errors.some((e) => e.includes(".svg:"))) ok(`SVG suite: ${allSvgs.length} files, well-formed, self-contained, ${totalKb.toFixed(0)} KB total`);

// Master logo PNG.
const logoRel = "assets/brand/logo.png";
if (!exists(logoRel)) {
  fail("assets/brand/logo.png is missing (needed by the hero generator)");
} else {
  const png = fs.readFileSync(path.join(ROOT, logoRel));
  const isPng = png.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const w = png.readUInt32BE(16);
  const h = png.readUInt32BE(20);
  if (!isPng) fail("assets/brand/logo.png is not a PNG");
  if (w !== 640 || h !== 601) warn(`assets/brand/logo.png is ${w}x${h}, expected 640x601`);
  if (png.length > 160 * 1024) warn(`assets/brand/logo.png is ${(png.length / 1024).toFixed(0)} KB`);
  ok(`Master logo: PNG ${w}x${h}, ${(png.length / 1024).toFixed(1)} KB`);
}

// Hero embeds the master logo as a data URI.
const hero = read("assets/hero.svg");
if (!hero.includes("data:image/png;base64,")) fail("assets/hero.svg does not embed the crest as a data URI");
if (exists(logoRel)) {
  const b64 = fs.readFileSync(path.join(ROOT, logoRel)).toString("base64");
  if (!hero.includes(b64)) fail("assets/hero.svg embedded crest differs from assets/brand/logo.png — run npm run build");
  else ok("Hero crest is embedded from assets/brand/logo.png (identical bytes)");
}

// Activity card content sanity.
const activity = read("assets/activity.svg");
for (const token of ["CONTRIBUTION PULSE", "LANGUAGE DNA", "PUBLIC REPOSITORIES", "LONGEST STREAK"]) {
  if (!activity.includes(token)) fail(`assets/activity.svg missing "${token}" — run npm run stats`);
}
if (!/data:font\/ttf;base64/.test(activity)) fail("assets/activity.svg is missing embedded fonts");

// 4. Workflows.
const snake = read(".github/workflows/snake.yml");
const activityWf = read(".github/workflows/update-activity.yml");
for (const [label, wf] of [["snake.yml", snake], ["update-activity.yml", activityWf]]) {
  if (!/permissions:\s*\n\s+contents:\s*write/.test(wf)) fail(`${label}: missing "permissions: contents: write"`);
  if (!/workflow_dispatch:/.test(wf)) fail(`${label}: missing workflow_dispatch trigger`);
  if (!/schedule:\s*\n(?:\s*#[^\n]*\n)*\s*-\s*cron:/.test(wf)) fail(`${label}: missing schedule trigger`);
}
if (!snake.includes("github_user_name: IAMRITM")) fail("snake.yml: wrong github_user_name");
if (!snake.includes("target_branch: output")) fail("snake.yml: target_branch must be output");
if (!snake.includes("dist/ritm-contribution-snake.svg?") || !snake.includes("dist/ritm-contribution-snake-dark.svg?")) fail("snake.yml: snake output filenames must match README");
if (!snake.includes("uses: Platane/snk/svg-only@v3.5.0")) fail("snake.yml: pin Platane/snk/svg-only@v3.5.0");
if (!snake.includes("uses: crazy-max/ghaction-github-pages@v5.1.0")) fail("snake.yml: pin crazy-max/ghaction-github-pages@v5.1.0");
if (/\$\([^)]*\)/.test(snake.replace(/\$\{\{[^}]*\}\}/g, ""))) fail("snake.yml: contains shell substitution in YAML (should be GitHub expressions)");
if (!activityWf.includes("node scripts/update-github-stats.js")) fail("update-activity.yml: does not run the stats script");
if (!activityWf.includes("assets/activity.svg")) fail("update-activity.yml: does not commit assets/activity.svg");
if (!activityWf.includes("GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}")) fail("update-activity.yml: missing GITHUB_TOKEN env for API rate limits");
// The original author's handle must never appear in a workflow (assembled from
// fragments so this check itself stays clean).
const legacyHandle = String.fromCharCode(...[97, 110, 110, 97, 118, 105, 49, 49, 97, 114, 114, 101, 97, 49]);
for (const wf of [snake, activityWf]) {
  if (wf.toLowerCase().includes(legacyHandle)) fail("workflow references the original author's handle");
}
ok("Workflows: snake.yml and update-activity.yml wired for IAMRITM with write permissions");

// 5. Leak scan across every text file that ships.
const textFiles = ["README.md", "package.json", ".gitignore", ".github/workflows/snake.yml", ".github/workflows/update-activity.yml"];
for (const entry of fs.readdirSync(path.join(ROOT, "scripts"), { withFileTypes: true })) {
  if (entry.isFile() && /\.(js|json)$/.test(entry.name)) textFiles.push(`scripts/${entry.name}`);
}
for (const entry of fs.readdirSync(path.join(ROOT, "scripts", "lib"), { withFileTypes: true })) {
  if (entry.isFile() && /\.js$/.test(entry.name)) textFiles.push(`scripts/lib/${entry.name}`);
}
textFiles.push(...allSvgs);
const leaks = [];
for (const file of textFiles) {
  const content = read(file);
  for (const pattern of BANNED) {
    if (pattern.test(content)) leaks.push(`${file} matches ${pattern}`);
  }
}
if (leaks.length) leaks.forEach((l) => fail(`Original-author / unwanted reference: ${l}`));
else ok(`Leak scan: no original-author or forbidden references across ${textFiles.length} text files`);

// 6. Declared dependencies stay empty (zero-install build).
const pkg = JSON.parse(read("package.json"));
if (Object.keys(pkg.dependencies || {}).length || Object.keys(pkg.devDependencies || {}).length) {
  warn("package.json declares dependencies — README is documented as zero-dependency");
}

// ---------------------------------------------------------------- report ----
console.log("\nRITM profile check\n──────────────────");
for (const line of pass) console.log(`  ✓ ${line}`);
for (const line of warnings) console.log(`  ! ${line}`);
for (const line of errors) console.log(`  ✗ ${line}`);
console.log("");
if (errors.length) {
  console.error(`FAILED — ${errors.length} error(s), ${warnings.length} warning(s).`);
  process.exit(1);
}
console.log(`PASSED — ${pass.length} checks, ${warnings.length} warning(s).`);

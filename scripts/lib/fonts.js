// Font pipeline for generated SVGs.
// GitHub renders README SVGs through <img>, so web fonts cannot be linked — each
// SVG embeds a tiny subset of the glyphs it actually draws (TTF, base64 data URI).
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { FONTS } = require("./theme");

const CACHE_DIR = path.join(__dirname, "..", ".cache", "fonts");

const sha1 = (value) => crypto.createHash("sha1").update(value).digest("hex");

const isItalic = (style) => (style || "normal") === "italic";

// Build the Google Fonts CSS2 URL for one family, a set of weight/style specs and
// the exact characters that will be drawn with it.
const cssUrl = (family, specs, text) => {
  const normalized = specs.map((s) => ({ weight: Number(s.weight), style: isItalic(s.style) ? "italic" : "normal" }));
  const normals = [...new Set(normalized.filter((s) => s.style === "normal").map((s) => s.weight))].sort((a, b) => a - b);
  const italics = [...new Set(normalized.filter((s) => s.style === "italic").map((s) => s.weight))].sort((a, b) => a - b);
  const name = family.trim().replace(/\s+/g, "+");

  let axis;
  if (normals.length && italics.length) {
    axis = `ital,wght@${[...normals.map((w) => `0,${w}`), ...italics.map((w) => `1,${w}`)].join(";")}`;
  } else if (italics.length) {
    axis = italics.length === 1 && italics[0] === 400 ? "ital@1" : `ital,wght@${italics.map((w) => `1,${w}`).join(";")}`;
  } else {
    axis = `wght@${normals.join(";")}`;
  }

  return `https://fonts.googleapis.com/css2?family=${name}:${axis}&text=${encodeURIComponent(text)}`;
};

const parseFaces = (css, family) => {
  const blocks = css.match(/@font-face\s*\{[^}]*\}/g) || [];
  const faces = [];
  for (const block of blocks) {
    const familyMatch = /font-family:\s*'([^']+)'/.exec(block);
    const styleMatch = /font-style:\s*([^;]+);/.exec(block);
    const weightMatch = /font-weight:\s*([^;]+);/.exec(block);
    const srcMatch = /src:\s*url\(([^)]+)\)\s*format\('truetype'\)/.exec(block);
    if (!familyMatch || !srcMatch) continue;
    faces.push({
      family: familyMatch[1],
      style: styleMatch ? styleMatch[1].trim() : "normal",
      weight: weightMatch ? parseInt(weightMatch[1], 10) : 400,
      url: srcMatch[1],
    });
  }
  if (!faces.length) {
    throw new Error(`No TrueType @font-face returned for ${family}. CSS was:\n${css.slice(0, 600)}`);
  }
  return faces;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Small retry wrapper: builds should survive a transient network blip.
const fetchWithRetry = async (url, { retries = 3, timeoutMs = 20000 } = {}) => {
  let lastError;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return res;
    } catch (error) {
      lastError = error;
      if (attempt < retries) await sleep(400 * attempt);
    }
  }
  throw lastError;
};

const download = async (url) => {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const file = path.join(CACHE_DIR, `${sha1(url)}.ttf`);
  if (fs.existsSync(file)) return fs.readFileSync(file);
  const res = await fetchWithRetry(url);
  const buffer = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(file, buffer);
  return buffer;
};

// --- Minimal TrueType reader: enough of cmap/hmtx to measure advance widths ---
const readAdvance = (font) => {
  const tables = {};
  const numTables = font.readUInt16BE(4);
  for (let i = 0; i < numTables; i++) {
    const rec = 12 + i * 16;
    tables[font.toString("latin1", rec, rec + 4)] = font.readUInt32BE(rec + 8);
  }

  const unitsPerEm = font.readUInt16BE(tables.head + 18);
  const numHMetrics = font.readUInt16BE(tables.hhea + 34);
  const glyphAdvance = (gid) => font.readUInt16BE(tables.hmtx + 4 * Math.min(gid, numHMetrics - 1));

  const cmap = tables.cmap;
  const glyphFor = new Map();
  const numSub = font.readUInt16BE(cmap + 2);
  for (let i = 0; i < numSub; i++) {
    const sub = cmap + font.readUInt32BE(cmap + 4 + i * 8 + 4);
    const format = font.readUInt16BE(sub);
    if (format === 4) {
      const segX2 = font.readUInt16BE(sub + 6);
      const ends = sub + 14;
      const starts = ends + segX2 + 2;
      const deltas = starts + segX2;
      const offsets = deltas + segX2;
      for (let s = 0; s < segX2 / 2; s++) {
        const end = font.readUInt16BE(ends + s * 2);
        const start = font.readUInt16BE(starts + s * 2);
        const delta = font.readInt16BE(deltas + s * 2);
        const rangeOffset = font.readUInt16BE(offsets + s * 2);
        for (let c = start; c <= end && c !== 0xffff; c++) {
          let gid;
          if (rangeOffset === 0) gid = (c + delta) & 0xffff;
          else {
            gid = font.readUInt16BE(offsets + s * 2 + rangeOffset + (c - start) * 2);
            if (gid !== 0) gid = (gid + delta) & 0xffff;
          }
          if (gid) glyphFor.set(c, gid);
        }
      }
    } else if (format === 12) {
      const groups = font.readUInt32BE(sub + 12);
      for (let g = 0; g < groups; g++) {
        const rec = sub + 16 + g * 12;
        const start = font.readUInt32BE(rec);
        const end = font.readUInt32BE(rec + 4);
        const startGid = font.readUInt32BE(rec + 8);
        for (let c = start; c <= end; c++) glyphFor.set(c, startGid + c - start);
      }
    }
  }

  return (text, size) => {
    let units = 0;
    for (const ch of String(text)) {
      const gid = glyphFor.get(ch.codePointAt(0)) || 0;
      units += glyphAdvance(gid);
    }
    return (units / unitsPerEm) * size;
  };
};

const measurers = new WeakMap();
const measurerFor = (buffer) => {
  if (!measurers.has(buffer)) measurers.set(buffer, readAdvance(buffer));
  return measurers.get(buffer);
};

// Collects every string drawn in each family/weight/style, then resolves the
// embedded @font-face CSS once per SVG.
class FontBook {
  constructor() {
    this.families = new Map();
    this.faces = [];
    this.buffers = new Map();
  }

  add(fontKey, weight, style, text) {
    const font = FONTS[fontKey];
    if (!font) throw new Error(`Unknown font key: ${fontKey}`);
    const family = font.family;
    if (!this.families.has(family)) this.families.set(family, { specs: new Map(), chars: new Set([" "]) });
    const bucket = this.families.get(family);
    const normalizedStyle = isItalic(style) ? "italic" : "normal";
    bucket.specs.set(`${weight}|${normalizedStyle}`, { weight: Number(weight), style: normalizedStyle });
    for (const ch of String(text)) {
      if (ch !== "\n" && ch !== "\r" && ch !== "\t") bucket.chars.add(ch);
    }
    return this;
  }

  async load() {
    const jobs = [...this.families].map(async ([family, bucket]) => {
      const specs = [...bucket.specs.values()];
      const text = [...bucket.chars].sort().join("");
      const res = await fetchWithRetry(cssUrl(family, specs, text));
      const faces = parseFaces(await res.text(), family);
      return Promise.all(
        faces.map(async (face) => ({ ...face, buffer: await download(face.url) }))
      );
    });
    const groups = await Promise.all(jobs);
    for (const faces of groups) {
      for (const face of faces) {
        this.faces.push(face);
        this.buffers.set(`${face.family}|${face.weight}|${face.style}`, face.buffer);
      }
    }
    return this;
  }

  css() {
    return this.faces
      .map(
        (f) =>
          `@font-face { font-family: '${f.family}'; font-style: ${f.style}; font-weight: ${f.weight}; src: url(data:font/ttf;base64,${f.buffer.toString("base64")}) format('truetype'); }`
      )
      .join("\n      ");
  }

  buffer(fontKey, weight, style = "normal") {
    const family = FONTS[fontKey].family;
    const buffer = this.buffers.get(`${family}|${Number(weight)}|${isItalic(style) ? "italic" : "normal"}`);
    if (!buffer) throw new Error(`Font not loaded: ${family} ${weight} ${style}`);
    return buffer;
  }

  measure(fontKey, weight, style, text, size, letterSpacing = 0) {
    const buffer = this.buffer(fontKey, weight, style);
    const chars = [...String(text)].length;
    return measurerFor(buffer)(text, size) + letterSpacing * chars;
  }
}

module.exports = { FontBook };

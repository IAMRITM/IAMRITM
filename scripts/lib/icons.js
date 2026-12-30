// Icon sources. Technology icons come from Simple Icons (pinned version) and are
// cached locally; brand, UI and project glyphs are drawn in-house on the same
// 24-unit grid. Icons are either solid `paths` or `raw` markup (which may use
// currentColor for strokes/fills).
const fs = require("fs");
const path = require("path");

const SIMPLE_ICONS_VERSION = "16.42.0";
// These three marks were retired from newer Simple Icons releases, so they are
// pinned to the last version that shipped them.
const LEGACY_ICON_VERSIONS = {
  csharp: "12.0.0",
  adobepremierepro: "12.0.0",
  adobeaftereffects: "12.0.0",
};
const CACHE_DIR = path.join(__dirname, "..", ".cache", "icons");

const CUSTOM_ICONS = {
  // Four-point sparkle — the RITM signature repeating motif.
  spark: {
    viewBox: [0, 0, 24, 24],
    paths: ["M12 1.2Q13.7 10.3 22.8 12Q13.7 13.7 12 22.8Q10.3 13.7 1.2 12Q10.3 10.3 12 1.2Z"],
  },
  // Rotated square — the second brand motif.
  diamond: {
    viewBox: [0, 0, 24, 24],
    paths: ["M12 2.4L21.6 12L12 21.6L2.4 12Z"],
  },
  // Hollow variant used for markers.
  diamondRing: {
    viewBox: [0, 0, 24, 24],
    paths: ["M12 1.6L22.4 12L12 22.4L1.6 12ZM12 5.1L5.1 12L12 18.9L18.9 12Z"],
  },
  // Chat bubble for Bale (no official Simple Icons mark exists).
  chat: {
    viewBox: [0, 0, 24, 24],
    paths: [
      "M12 3C6.7 3 2.4 6.7 2.4 11.3c0 2.4 1.2 4.6 3.2 6.1-.1 1.3-.7 2.6-1.7 3.6 2.1-.1 4-.9 5.4-2.2.8.2 1.7.3 2.7.3 5.3 0 9.6-3.7 9.6-8.3S17.3 3 12 3Z",
    ],
  },
  // Up-right arrow (used next to link labels).
  arrowUpRight: {
    viewBox: [0, 0, 24, 24],
    paths: ["M7 5h12v12h-2.4V9.1L6.7 19 5 17.3 14.9 7.4H7V5Z"],
  },

  // ---- capability glyphs (stroke based, inherit currentColor) ----
  ai: {
    viewBox: [0, 0, 24, 24],
    raw: `<path d="M10.6 4.2Q12 11.4 19.2 12.8Q12 14.2 10.6 21.4Q9.2 14.2 2 12.8Q9.2 11.4 10.6 4.2Z" fill="currentColor"/>
      <path d="M18.6 2.2Q19.2 5.2 22.2 5.8Q19.2 6.4 18.6 9.4Q18 6.4 15 5.8Q18 5.2 18.6 2.2Z" fill="currentColor" opacity="0.72"/>
      <circle cx="19.4" cy="18.6" r="1.4" fill="currentColor" opacity="0.8"/>`,
  },
  creative: {
    viewBox: [0, 0, 24, 24],
    raw: `<path d="M12 2.4L18.6 9.2C18.6 13.8 15.8 17.8 12 21.2C8.2 17.8 5.4 13.8 5.4 9.2Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
      <circle cx="12" cy="10.2" r="2.3" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <path d="M12 12.5V17.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M20 2.4Q20.5 4.9 23 5.4Q20.5 5.9 20 8.4Q19.5 5.9 17 5.4Q19.5 4.9 20 2.4Z" fill="currentColor" opacity="0.8"/>`,
  },
  products: {
    viewBox: [0, 0, 24, 24],
    raw: `<rect x="2.4" y="3.6" width="19.2" height="16.8" rx="3" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <path d="M2.4 8.6H21.6" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <circle cx="5.7" cy="6.1" r="0.85" fill="currentColor"/>
      <circle cx="8.4" cy="6.1" r="0.85" fill="currentColor" opacity="0.55"/>
      <rect x="5.2" y="11.2" width="4.6" height="6.4" rx="1.1" fill="currentColor"/>
      <rect x="11.8" y="11.2" width="7" height="2.6" rx="0.9" fill="currentColor" opacity="0.6"/>
      <rect x="11.8" y="15" width="4.6" height="2.6" rx="0.9" fill="currentColor" opacity="0.6"/>`,
  },
  experimental: {
    viewBox: [0, 0, 24, 24],
    raw: `<path d="M9.2 3H14.8M10.2 3V9L4.6 18.4A2 2 0 0 0 6.3 21.4H17.7A2 2 0 0 0 19.4 18.4L13.8 9V3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M7.4 15.6H16.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity="0.55"/>
      <path d="M12 11.6Q12.4 13.8 14.6 14.2Q12.4 14.6 12 16.8Q11.6 14.6 9.4 14.2Q11.6 13.8 12 11.6Z" fill="currentColor"/>`,
  },

  // ---- project glyphs (stroke based, inherit currentColor) ----
  assistant: {
    viewBox: [0, 0, 24, 24],
    raw: `<path d="M5.2 4.2H18.8A2.8 2.8 0 0 1 21.6 7V14.6A2.8 2.8 0 0 1 18.8 17.4H12.4L7.2 21.2V17.4H5.2A2.8 2.8 0 0 1 2.4 14.6V7A2.8 2.8 0 0 1 5.2 4.2Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M12 6.9Q12.8 10.2 16.1 11Q12.8 11.8 12 15.1Q11.2 11.8 7.9 11Q11.2 10.2 12 6.9Z" fill="currentColor"/>`,
  },
  signal: {
    viewBox: [0, 0, 24, 24],
    raw: `<circle cx="12" cy="12" r="2.1" fill="currentColor"/>
      <path d="M8.5 8.5A4.95 4.95 0 0 0 8.5 15.5M15.5 8.5A4.95 4.95 0 0 1 15.5 15.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M5.4 5.4A9.35 9.35 0 0 0 5.4 18.6M18.6 5.4A9.35 9.35 0 0 1 18.6 18.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.55"/>`,
  },
  panes: {
    viewBox: [0, 0, 24, 24],
    raw: `<rect x="2.6" y="4" width="6.4" height="16" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <rect x="11.4" y="4" width="10" height="7" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <rect x="11.4" y="13" width="10" height="7" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <circle cx="15.9" cy="7.5" r="0.95" fill="currentColor"/>
      <circle cx="15.9" cy="16.5" r="0.95" fill="currentColor" opacity="0.6"/>`,
  },
  mail: {
    viewBox: [0, 0, 24, 24],
    raw: `<rect x="2.6" y="4.8" width="18.8" height="14.4" rx="2.8" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <path d="M4.2 7.8L12 13.5L19.8 7.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M12 15.4Q12.4 17.2 14.2 17.6Q12.4 18 12 19.8Q11.6 18 9.8 17.6Q11.6 17.2 12 15.4Z" fill="currentColor" opacity="0.9"/>`,
  },
  timeline: {
    viewBox: [0, 0, 24, 24],
    raw: `<rect x="2.6" y="4.4" width="18.8" height="15.2" rx="2.8" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <path d="M10 8.8V15.2L15.4 12Z" fill="currentColor"/>
      <path d="M5.2 8.4V15.6M18.8 8.4V15.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.5"/>`,
  },
  folders: {
    viewBox: [0, 0, 24, 24],
    raw: `<path d="M3 7.6V6.2A2.2 2.2 0 0 1 5.2 4H9L11 5.9H17.2A2.2 2.2 0 0 1 19.4 8.1V9.3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.65"/>
      <path d="M3 9.4H18.4A2 2 0 0 1 20.4 11.7L19.2 18.6A2.2 2.2 0 0 1 17 20.4H5.2A2.2 2.2 0 0 1 3 18.2Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M7 13.8H13.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.55"/>`,
  },
};

const readCache = (file) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null);

async function loadSimpleIcon(slug) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const file = path.join(CACHE_DIR, `${slug}.svg`);
  let svg = readCache(file);
  if (!svg) {
    const version = LEGACY_ICON_VERSIONS[slug] || SIMPLE_ICONS_VERSION;
    const url = `https://cdn.jsdelivr.net/npm/simple-icons@${version}/icons/${slug}.svg`;
    let lastError;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
        if (!res.ok) throw new Error(`Simple Icons: "${slug}" not found (${res.status})`);
        svg = await res.text();
        break;
      } catch (error) {
        lastError = error;
        if (attempt === 3) throw lastError;
        await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
      }
    }
    fs.writeFileSync(file, svg);
  }
  const viewBox = (/viewBox="([^"]+)"/.exec(svg)?.[1] || "0 0 24 24").split(/\s+/).map(Number);
  const paths = [...svg.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((m) => m[1]);
  if (!paths.length) throw new Error(`Simple Icons: no path found for "${slug}"`);
  return { viewBox, paths };
}

async function getIcon(slug) {
  if (CUSTOM_ICONS[slug]) return CUSTOM_ICONS[slug];
  return loadSimpleIcon(slug);
}

// Place an icon inside a square box (top-left x/y, side `size`), centred.
const placeIcon = (icon, x, y, size, { fill = "#F5F3FA", opacity = 1 } = {}) => {
  const [minX, minY, w, h] = icon.viewBox || [0, 0, 24, 24];
  const scale = Math.min(size / w, size / h);
  const tx = x + (size - w * scale) / 2 - minX * scale;
  const ty = y + (size - h * scale) / 2 - minY * scale;
  const attrs = `fill="${fill}" color="${fill}"${opacity < 1 ? ` opacity="${opacity}"` : ""}`;
  const inner = icon.raw ? icon.raw : icon.paths.map((d) => `<path d="${d}"/>`).join("");
  return `<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${scale.toFixed(4)})" ${attrs}>${inner}</g>`;
};

module.exports = { SIMPLE_ICONS_VERSION, getIcon, placeIcon, CUSTOM_ICONS };

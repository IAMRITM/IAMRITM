// RITM visual system — palette, type stacks and XML helpers.
// Every generated SVG in this repository pulls its colors and fonts from here.

const COLORS = {
  black: "#050507",
  nearBlack: "#0B0B12",
  deepPurple: "#160B2B",
  electric: "#762BFF",
  violet: "#A855F7",
  lilac: "#C084FC",
  paleLilac: "#E9D5FF",
  softWhite: "#F5F3FA",
  muted: "#92909E",
  ink: "#C9C5D6",
  inkDim: "#A7A3B8",
  hairline: "#241A3D",
  tile: "#0F0C1A",
};

// Fonts follow TheRITM.cv: Space Grotesk for display, Inter for reading,
// Instrument Serif italic for editorial accents, Vazirmatn for Persian.
const FONTS = {
  display: {
    family: "Space Grotesk",
    stack: "'Space Grotesk', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
  },
  body: {
    family: "Inter",
    stack: "'Inter', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
  },
  serif: {
    family: "Instrument Serif",
    stack: "'Instrument Serif', Georgia, 'Times New Roman', serif",
  },
  persian: {
    family: "Vazirmatn",
    stack: "'Vazirmatn', Tahoma, 'Segoe UI', sans-serif",
  },
};

const escapeXml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

// Greedy word wrap driven by a real TTF advance-width measurement.
const wrapText = (measure, text, maxWidth, maxLines = Infinity) => {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (measure(next) <= maxWidth || !current) {
      current = next;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (last.length > 1 && measure(`${last}…`) > maxWidth) last = last.slice(0, -1).trimEnd();
    kept[maxLines - 1] = `${last}…`;
    return kept;
  }
  return lines;
};

module.exports = { COLORS, FONTS, escapeXml, wrapText };

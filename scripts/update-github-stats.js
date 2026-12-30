// Fetches public GitHub data for IAMRITM and regenerates assets/activity.svg:
// contribution totals, streaks, a week-by-week pulse chart and a language mix.
//
//   node scripts/update-github-stats.js
//
// Optional env: GITHUB_TOKEN (recommended in CI; raises API rate limits).
// Robustness: successful payloads are cached in scripts/.cache/github-data.json.
// If GitHub cannot be reached, the cached payload is rendered instead; if there
// is no cache either, the existing SVG is left untouched.
const fs = require("fs");
const path = require("path");
const { FontBook } = require("./lib/fonts");
const { T, n, sparkPath, cornerTicks, panel, svgOpen, escapeXml, COLORS } = require("./lib/svg");

const GITHUB_USER = "IAMRITM";
const API = "https://api.github.com";
const CONTRIBUTIONS_URL = `https://github.com/users/${GITHUB_USER}/contributions`;
const OUT = path.join(__dirname, "..", "assets", "activity.svg");
const CACHE = path.join(__dirname, ".cache", "github-data.json");

const W = 1000;
const H = 504;
const DAY_MS = 86400000;

// ------------------------------------------------------------------ helpers --
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const pad2 = (v) => String(v).padStart(2, "0");
const toUtcDate = (iso) => new Date(`${iso}T00:00:00Z`);
const isoOf = (date) => date.toISOString().slice(0, 10);
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

const fmtDate = (iso) => {
  const d = toUtcDate(iso);
  return `${pad2(d.getUTCDate())} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

const apiHeaders = () => {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "ritm-profile-readme",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return headers;
};

async function fetchWithRetry(url, { headers = {}, as = "json", retries = 3, timeoutMs = 25000 } = {}) {
  let lastError;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) {
        const err = new Error(`HTTP ${res.status} for ${url}`);
        err.status = res.status;
        // Client errors other than rate limiting will not fix themselves.
        if (res.status >= 400 && res.status < 500 && res.status !== 429 && res.status !== 403) throw Object.assign(err, { fatal: true });
        throw err;
      }
      return as === "json" ? await res.json() : await res.text();
    } catch (error) {
      lastError = error;
      if (error.fatal) break;
      if (attempt < retries) await sleep(500 * attempt);
    }
  }
  throw lastError;
}

// -------------------------------------------------------------- data: github --
async function fetchRepos() {
  const repos = [];
  for (let page = 1; page <= 10; page++) {
    const batch = await fetchWithRetry(
      `${API}/users/${GITHUB_USER}/repos?per_page=100&type=owner&sort=pushed&page=${page}`,
      { headers: apiHeaders() }
    );
    if (!Array.isArray(batch)) throw new Error("Unexpected repositories response");
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  return repos;
}

async function fetchGithubMetrics() {
  const user = await fetchWithRetry(`${API}/users/${GITHUB_USER}`, { headers: apiHeaders() });
  const repos = await fetchRepos();
  const own = repos.filter((r) => !r.fork && !r.private);
  const stars = own.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);

  // Language bytes across own repositories that expose a language breakdown.
  const languageTotals = {};
  const withLanguage = own.filter((r) => r.language && r.languages_url);
  const queue = [...withLanguage];
  const workers = Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const repo = queue.shift();
      const langs = await fetchWithRetry(repo.languages_url, { headers: apiHeaders() });
      for (const [name, bytes] of Object.entries(langs || {})) {
        if (typeof bytes === "number" && bytes > 0) languageTotals[name] = (languageTotals[name] || 0) + bytes;
      }
    }
  });
  await Promise.all(workers);

  const totalBytes = Object.values(languageTotals).reduce((a, b) => a + b, 0);
  if (!totalBytes) throw new Error("No language data returned for own repositories");

  const sorted = Object.entries(languageTotals)
    .map(([name, bytes]) => ({ name, bytes }))
    .sort((a, b) => b.bytes - a.bytes);

  // Top six languages plus an aggregated "Other" slice.
  const top = sorted.slice(0, 6);
  const rest = sorted.slice(6);
  if (rest.length) top.push({ name: "Other", bytes: rest.reduce((sum, r) => sum + r.bytes, 0), other: true });

  // Percentages rounded to one decimal, nudging the largest slice so they total 100.0.
  const languages = top.map((l) => ({ ...l, percent: Math.round((l.bytes / totalBytes) * 1000) / 10 }));
  const diff = Math.round((100 - languages.reduce((sum, l) => sum + l.percent, 0)) * 10) / 10;
  languages[0].percent = Math.round((languages[0].percent + diff) * 10) / 10;

  return {
    publicRepos: user.public_repos,
    ownRepos: own.length,
    forks: repos.length - own.length,
    stars,
    followers: user.followers,
    languages,
    languageTotalBytes: totalBytes,
  };
}

// -------------------------------------------------- data: contributions HTML --
function parseContributions(html) {
  const cells = new Map();

  for (const m of html.matchAll(/<td\b[^>]*>/g)) {
    const tag = m[0];
    const date = /data-date="(\d{4}-\d{2}-\d{2})"/.exec(tag)?.[1];
    const id = /id="(contribution-day-component-\d+-\d+)"/.exec(tag);
    if (!date || !id) continue;
    const [, , weekPart] = /contribution-day-component-(\d+)-(\d+)/.exec(id[1]);
    cells.set(id[1], { date, week: Number(weekPart), count: null });
  }

  for (const m of html.matchAll(/<tool-tip\b[^>]*\bfor="(contribution-day-component-\d+-\d+)"[^>]*>([\s\S]*?)<\/tool-tip>/g)) {
    const cell = cells.get(m[1]);
    if (!cell) continue;
    const text = m[2].replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
    if (/^no contributions/i.test(text)) {
      cell.count = 0;
    } else {
      const num = /^([\d,]+)\s+contributions?\b/i.exec(text);
      if (!num) throw new Error(`Unrecognised contribution tooltip: "${text}"`);
      cell.count = Number(num[1].replace(/,/g, ""));
    }
  }

  const days = [...cells.values()].filter((d) => d.count !== null).sort((a, b) => a.date.localeCompare(b.date));
  if (days.length < 350) throw new Error(`Contribution calendar looks incomplete (${days.length} days parsed)`);

  // Streaks over consecutive calendar days.
  let longest = 0;
  let run = 0;
  let prevMs = null;
  for (const day of days) {
    const ms = toUtcDate(day.date).getTime();
    run = prevMs !== null && ms - prevMs === DAY_MS && day.count > 0 ? run + 1 : day.count > 0 ? 1 : 0;
    if (day.count > 0) longest = Math.max(longest, run);
    prevMs = ms;
  }
  // Current streak: today is still in progress, so a quiet last day does not
  // break a run that is alive through yesterday.
  let current = 0;
  let cursor = days.length - 1;
  if (cursor >= 0 && days[cursor].count === 0) cursor--;
  for (; cursor >= 0 && days[cursor].count > 0; cursor--) current++;

  // Weekly buckets by the calendar-column index GitHub uses in the cell ids.
  const weekMap = new Map();
  for (const day of days) {
    const bucket = weekMap.get(day.week) || { week: day.week, startDate: day.date, count: 0 };
    bucket.count += day.count;
    if (day.date < bucket.startDate) bucket.startDate = day.date;
    weekMap.set(day.week, bucket);
  }
  const weekKeys = [...weekMap.keys()].sort((a, b) => a - b);
  const weeks = [];
  for (let i = weekKeys[0]; i <= weekKeys[weekKeys.length - 1]; i++) {
    weeks.push(weekMap.get(i) || { week: i, startDate: null, count: 0 });
  }

  // Month markers: the week column that contains the first day of each month.
  const monthMarkers = [];
  const seenMonths = new Set();
  for (const day of days) {
    if (!day.date.endsWith("-01")) continue;
    const key = day.date.slice(0, 7);
    if (seenMonths.has(key)) continue;
    seenMonths.add(key);
    const weekPos = weeks.findIndex((w) => w.week === day.week);
    if (weekPos >= 0) {
      const d = toUtcDate(day.date);
      monthMarkers.push({ weekPos, label: MONTHS[d.getUTCMonth()] });
    }
  }

  const total = days.reduce((sum, d) => sum + d.count, 0);
  const activeDays = days.filter((d) => d.count > 0).length;
  const best = days.reduce((a, b) => (b.count > a.count ? b : a), days[0]);
  const counts = weeks.map((w) => w.count);

  return {
    range: { start: days[0].date, end: days[days.length - 1].date },
    totalDays: days.length,
    contributions: total,
    activeDays,
    currentStreak: current,
    longestStreak: longest,
    bestDay: { date: best.date, count: best.count },
    weeksTotal: weeks.length,
    weekCounts: counts,
    maxWeek: Math.max(...counts),
    monthMarkers,
  };
}

async function fetchContributionStats() {
  const html = await fetchWithRetry(CONTRIBUTIONS_URL, {
    headers: {
      Accept: "text/html,application/xhtml+xml",
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
      "Accept-Language": "en-US,en;q=0.9",
    },
    as: "text",
  });
  return parseContributions(html);
}

// ------------------------------------------------------------------ render --
const SEGMENT_COLORS = ["#A855F7", "#8B5CF6", "#762BFF", "#5A3FD0", "#4430A6", "#2F226F", "#211840"];

const render = (book, stats) => {
  const { defs, body } = panel(W, H, {
    rx: 24,
    id: "g",
    aura: { cx: 0.03, cy: 0.0, r: 0.55, opacity: 0.26 },
    aura2: { cx: 0.97, cy: 1.0, r: 0.5, opacity: 0.2 },
  });

  const padX = 48;
  const right = W - padX;
  const c = stats.contributions;
  const lang = stats.languages;

  // ---- header ----
  const generated = fmtDate(stats.generatedAt.slice(0, 10));
  const header = `<g>
    <path d="${sparkPath(padX + 5, 44, 4.5)}" fill="${COLORS.violet}"/>
    <text x="${padX + 18}" y="48" font-family="${T.body}" font-size="10.5" font-weight="600" letter-spacing="2.4" fill="#B7A6E2">PUBLIC METRICS</text>
    <text x="${right}" y="48" text-anchor="end" font-family="${T.body}" font-size="10" font-weight="600" letter-spacing="2" fill="#7F7A93">UPDATED ${escapeXml(generated)}</text>
  </g>`;

  // ---- metric cells ----
  const metrics = [
    { value: String(stats.contributions), label: "CONTRIBUTIONS" },
    { value: String(stats.activeDays), label: "ACTIVE DAYS" },
    { value: String(stats.longestStreak), suffix: " days", label: "LONGEST STREAK" },
    { value: String(stats.metrics.publicRepos), label: "PUBLIC REPOSITORIES" },
    { value: String(stats.metrics.stars), label: "STARS RECEIVED" },
  ];
  const cellW = (right - padX) / metrics.length;
  const valSize = 45;
  const metricMarkup = metrics
    .map((m, i) => {
      const x = padX + i * cellW + (i === 0 ? 0 : 20);
      const sep = i === 0 ? "" : `<line x1="${n(padX + i * cellW)}" y1="80" x2="${n(padX + i * cellW)}" y2="148" stroke="#251C3F" stroke-width="1"/>`;
      const suffix = m.suffix
        ? `<tspan font-family="${T.body}" font-size="12.5" font-weight="500" letter-spacing="0.4" fill="#8E89A3">${escapeXml(m.suffix)}</tspan>`
        : "";
      return `${sep}
    <text x="${n(x)}" y="122" font-family="${T.display}" font-size="${valSize}" font-weight="700" letter-spacing="-0.6" fill="url(#g-val)">${escapeXml(m.value)}${suffix}</text>
    <text x="${n(x + 1)}" y="145" font-family="${T.body}" font-size="9.5" font-weight="600" letter-spacing="1.9" fill="#8B86A0">${escapeXml(m.label)}</text>`;
    })
    .join("\n    ");

  // ---- weekly pulse chart ----
  const chartLeft = 80;
  const chartRight = right;
  const chartBase = 328;
  const chartTop = 228;
  const chartH = chartBase - chartTop;
  const weeks = stats.weekCounts;
  const maxWeek = Math.max(1, stats.maxWeek);
  const slotW = (chartRight - chartLeft) / weeks.length;
  const barW = Math.max(4, Math.min(13, slotW - 5));
  const midTick = Math.round(maxWeek / 2);

  const bars = weeks
    .map((count, i) => {
      const cx = chartLeft + i * slotW + slotW / 2;
      const x = cx - barW / 2;
      const zero = count === 0;
      const h = zero ? 2.4 : Math.max(4, (count / maxWeek) * chartH);
      const attrs = zero
        ? `fill="#2B2049"`
        : `fill="url(#g-bar)"${count === maxWeek ? ' filter="url(#g-glow)"' : ""}`;
      return `<rect class="bar" style="animation-delay:${i * 11}ms" x="${n(x)}" y="${n(chartBase - h)}" width="${n(zero ? Math.min(barW, 8) : barW)}" height="${n(h)}" rx="${zero ? 1.2 : 3.2}" ${attrs}/>`;
    })
    .join("\n    ");

  const monthLabels = [];
  let lastLabelX = -Infinity;
  for (const marker of stats.monthMarkers) {
    const cx = chartLeft + marker.weekPos * slotW + slotW / 2;
    if (cx - lastLabelX < 38) continue;
    if (cx > chartRight - 12) continue;
    monthLabels.push(
      `<text x="${n(cx)}" y="${chartBase + 22}" text-anchor="middle" font-family="${T.body}" font-size="9" font-weight="600" letter-spacing="1.6" fill="#7F7A93">${escapeXml(marker.label)}</text>`
    );
    lastLabelX = cx;
  }

  const chartMarkup = `<g>
    <!-- grid + axis -->
    ${[0, 0.5, 1]
      .map((f) => {
        const y = chartBase - f * chartH;
        const label = f === 0 ? "0" : f === 0.5 ? String(midTick) : String(maxWeek);
        return `<line x1="${chartLeft}" y1="${n(y)}" x2="${chartRight}" y2="${n(y)}" stroke="#241A3D" stroke-width="1" stroke-dasharray="${f === 0 ? "0" : "2 5"}"/>
      <text x="${chartLeft - 14}" y="${n(y + 3.2)}" text-anchor="end" font-family="${T.body}" font-size="9.5" font-weight="600" fill="#6F6A82">${escapeXml(label)}</text>`;
      })
      .join("\n      ")}
    <!-- bars -->
    ${bars}
    ${monthLabels.join("\n    ")}
  </g>`;

  // ---- language mix ----
  const barY = 408;
  const barH = 12;
  const barWTotal = right - padX;
  const totalSegBytes = lang.reduce((sum, l) => sum + l.bytes, 0);
  let cursorX = padX;
  const segments = lang
    .map((l, i) => {
      const isLast = i === lang.length - 1;
      const w = isLast ? padX + barWTotal - cursorX : (l.bytes / totalSegBytes) * barWTotal;
      const seg = `<rect x="${n(cursorX)}" y="${barY}" width="${n(Math.max(w, 0.6))}" height="${barH}" fill="${SEGMENT_COLORS[i % SEGMENT_COLORS.length]}"/>`;
      cursorX += w;
      return seg;
    })
    .join("\n      ");

  // Legend: evenly distributed items on one row (or two if space runs out).
  const legSize = 11;
  const legGapDot = 14;
  const legGapPct = 6;
  const items = lang.map((l) => {
    const nameW = book.measure("body", 500, "normal", l.name, legSize, 0.1);
    const pctLabel = `${l.percent.toFixed(1)}%`;
    const pctW = book.measure("body", 600, "normal", pctLabel, legSize, 0.2);
    return { ...l, nameW, pctLabel, pctW, w: legGapDot + nameW + legGapPct + pctW };
  });
  const sumW = items.reduce((sum, it) => sum + it.w, 0);
  const oneRow = sumW + (items.length - 1) * 18 <= barWTotal;
  let legendMarkup = "";
  if (oneRow) {
    const gap = (barWTotal - sumW) / (items.length - 1);
    let x = padX;
    legendMarkup = items
      .map((it, i) => {
        const g = `<g>
        <rect x="${n(x)}" y="${barY + barH + 15}" width="7" height="7" rx="1.6" fill="${SEGMENT_COLORS[i % SEGMENT_COLORS.length]}"/>
        <text x="${n(x + legGapDot)}" y="${barY + barH + 22.5}" font-family="${T.body}" font-size="${legSize}" font-weight="500" letter-spacing="0.1" fill="#DAD5E6">${escapeXml(it.name)}</text>
        <text x="${n(x + legGapDot + it.nameW + legGapPct)}" y="${barY + barH + 22.5}" font-family="${T.body}" font-size="${legSize}" font-weight="600" letter-spacing="0.2" fill="#8E89A3">${escapeXml(it.pctLabel)}</text>
      </g>`;
        x += it.w + gap;
        return g;
      })
      .join("\n      ");
  } else {
    const colW = barWTotal / 4;
    legendMarkup = items
      .map((it, i) => {
        const x = padX + (i % 4) * colW;
        const y = barY + barH + 22.5 + Math.floor(i / 4) * 22;
        return `<g>
        <rect x="${n(x)}" y="${n(y - 7.5)}" width="7" height="7" rx="1.6" fill="${SEGMENT_COLORS[i % SEGMENT_COLORS.length]}"/>
        <text x="${n(x + legGapDot)}" y="${n(y)}" font-family="${T.body}" font-size="${legSize}" font-weight="500" letter-spacing="0.1" fill="#DAD5E6">${escapeXml(it.name)}</text>
        <text x="${n(x + legGapDot + it.nameW + legGapPct)}" y="${n(y)}" font-family="${T.body}" font-size="${legSize}" font-weight="600" letter-spacing="0.2" fill="#8E89A3">${escapeXml(it.pctLabel)}</text>
      </g>`;
      })
      .join("\n      ");
  }

  const rangeLabel = `${stats.weeksTotal} WEEKS · ${stats.totalDays} DAYS · ${fmtDate(stats.range.start)} — ${fmtDate(stats.range.end)}`;

  return `${svgOpen(W, H, `GitHub activity for ${GITHUB_USER}: ${c} contributions across ${stats.activeDays} active days, ${stats.longestStreak}-day longest streak, ${stats.metrics.publicRepos} public repositories, ${stats.metrics.stars} stars; top languages ${lang.map((l) => `${l.name} ${l.percent.toFixed(1)}%`).join(", ")}.`)}
  <title>GitHub Activity — ${GITHUB_USER}</title>
  <defs>
    <style>
      ${book.css()}
      .bar { transform-box: fill-box; transform-origin: 50% 100%; animation: rise .65s cubic-bezier(.2,.7,.2,1) both; }
      @keyframes rise { from { transform: scaleY(.55); opacity: .5; } to { transform: scaleY(1); opacity: 1; } }
      @media (prefers-reduced-motion: reduce) { .bar { animation: none; } }
    </style>
    ${defs}
    <linearGradient id="g-val" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFFFFF"/>
      <stop offset="1" stop-color="#CDB6F8"/>
    </linearGradient>
    <linearGradient id="g-bar" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="#4A2491"/>
      <stop offset="0.55" stop-color="#762BFF"/>
      <stop offset="1" stop-color="#B77CFF"/>
    </linearGradient>
    <linearGradient id="g-hair" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${COLORS.violet}" stop-opacity="0.42"/>
      <stop offset="0.6" stop-color="${COLORS.electric}" stop-opacity="0.18"/>
      <stop offset="1" stop-color="${COLORS.electric}" stop-opacity="0.04"/>
    </linearGradient>
    <linearGradient id="g-sheen" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.22"/>
      <stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    <filter id="g-glow" x="-120%" y="-40%" width="340%" height="180%">
      <feDropShadow dx="0" dy="0" stdDeviation="5" flood-color="#A855F7" flood-opacity="0.75"/>
    </filter>
    <clipPath id="g-langClip"><rect x="${padX}" y="${barY}" width="${barWTotal}" height="${barH}" rx="${barH / 2}"/></clipPath>
  </defs>
  ${body}
  ${cornerTicks(W, H, 24, { color: COLORS.violet, opacity: 0.3 })}

  ${header}

  <!-- metrics -->
  <g>
    ${metricMarkup}
  </g>

  <!-- pulse chart -->
  <line x1="${padX}" y1="170" x2="${right}" y2="170" stroke="url(#g-hair)" stroke-width="1"/>
  <text x="${padX}" y="198" font-family="${T.display}" font-size="12.5" font-weight="600" letter-spacing="2.2" fill="#D7C8F5">CONTRIBUTION PULSE</text>
  <text x="${right}" y="198" text-anchor="end" font-family="${T.body}" font-size="9.5" font-weight="600" letter-spacing="1.8" fill="#7F7A93">${escapeXml(rangeLabel)}</text>
  ${chartMarkup}

  <!-- language mix -->
  <line x1="${padX}" y1="370" x2="${right}" y2="370" stroke="url(#g-hair)" stroke-width="1"/>
  <text x="${padX}" y="398" font-family="${T.display}" font-size="12.5" font-weight="600" letter-spacing="2.2" fill="#D7C8F5">LANGUAGE DNA</text>
  <text x="${right}" y="398" text-anchor="end" font-family="${T.body}" font-size="9.5" font-weight="600" letter-spacing="1.8" fill="#7F7A93">BY CODE VOLUME · SOURCE REPOS</text>
  <g clip-path="url(#g-langClip)">
    ${segments}
    <rect x="${padX}" y="${barY}" width="${barWTotal}" height="${barH}" fill="url(#g-sheen)"/>
  </g>
  ${legendMarkup}

  <!-- footer -->
  <text x="${padX}" y="481" font-family="${T.body}" font-size="9.5" font-weight="600" letter-spacing="2" fill="#7F7A93">GITHUB / ${GITHUB_USER}</text>
  <text x="${right}" y="481" text-anchor="end" font-family="${T.body}" font-size="9.5" font-weight="600" letter-spacing="2" fill="#7F7A93">COMPUTED FROM PUBLIC GITHUB DATA</text>
</svg>
`;
};

async function buildSvg(stats) {
  const book = new FontBook();
  book.add(
    "display",
    700,
    "normal",
    [
      String(stats.contributions),
      String(stats.activeDays),
      String(stats.longestStreak),
      String(stats.metrics.publicRepos),
      String(stats.metrics.stars),
    ].join("")
  );
  book.add("display", 600, "normal", "CONTRIBUTION PULSE LANGUAGE DNA");
  book.add("body", 500, "normal", stats.languages.map((l) => l.name).join("") + " days");
  book.add(
    "body",
    600,
    "normal",
    [
      "PUBLIC METRICS",
      `UPDATED ${fmtDate(stats.generatedAt.slice(0, 10))}`,
      ...["CONTRIBUTIONS", "ACTIVE DAYS", "LONGEST STREAK", "PUBLIC REPOSITORIES", "STARS RECEIVED"],
      "0123456789",
      ...stats.languages.map((l) => `${l.percent.toFixed(1)}%`),
      `${stats.weeksTotal} WEEKS · ${stats.totalDays} DAYS · ${fmtDate(stats.range.start)} — ${fmtDate(stats.range.end)}`,
      ...stats.languages.map((l) => l.name),
      `GITHUB / ${GITHUB_USER}`,
      "BY CODE VOLUME · SOURCE REPOS",
      "COMPUTED FROM PUBLIC GITHUB DATA",
    ].join("")
  );
  book.add("body", 600, "normal", MONTHS.join("") + stats.monthMarkers.map((m) => m.label).join(""));
  await book.load();
  return render(book, stats);
}

// -------------------------------------------------------------------- main --
async function main() {
  const generatedAt = new Date().toISOString();
  let stats;
  let source = "live";

  try {
    const [contributionStats, metrics] = await Promise.all([fetchContributionStats(), fetchGithubMetrics()]);
    stats = { generatedAt, ...contributionStats, metrics, languages: metrics.languages };
    fs.mkdirSync(path.dirname(CACHE), { recursive: true });
    fs.writeFileSync(CACHE, JSON.stringify(stats, null, 2));
  } catch (error) {
    console.warn(`GitHub data fetch failed: ${error.message}`);
    if (fs.existsSync(CACHE)) {
      stats = JSON.parse(fs.readFileSync(CACHE, "utf8"));
      source = `cache from ${stats.generatedAt}`;
      console.warn(`Using cached GitHub data from ${stats.generatedAt}.`);
    } else if (fs.existsSync(OUT)) {
      console.warn("No cache available — keeping the existing assets/activity.svg unchanged.");
      return;
    } else {
      throw new Error("No GitHub data, no cache and no existing assets/activity.svg — cannot generate the activity card.");
    }
  }

  const svg = await buildSvg(stats);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, svg);
  console.log(`Wrote assets/activity.svg (${(svg.length / 1024).toFixed(1)} KB, source: ${source})`);
  console.log(
    `  ${stats.contributions} contributions · ${stats.activeDays} active days · longest streak ${stats.longestStreak} · repos ${stats.metrics.publicRepos} · stars ${stats.metrics.stars}`
  );
  console.log(`  languages: ${stats.languages.map((l) => `${l.name} ${l.percent.toFixed(1)}%`).join(", ")}`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(`\nActivity card update failed: ${error.message}`);
    if (fs.existsSync(OUT)) {
      console.error("Keeping the existing assets/activity.svg.");
      process.exit(0);
    }
    process.exit(1);
  });
}

module.exports = { parseContributions, main };

// Single source of truth for every generated RITM asset and the README.
// Update values here, run `npm run build`, and all SVGs are regenerated.

const BRAND = {
  name: "RITM",
  fullName: "TheRITM",
  username: "IAMRITM",
  website: "https://TheRITM.cv",
  websiteLabel: "TheRITM.cv",
  statement: "I AM THE ALL WEB RITM",
};

// Section headings: index + title, rendered as dark heading plates.
const HEADINGS = [
  { file: "about", index: "01", title: "ABOUT RITM" },
  { file: "build", index: "02", title: "WHAT I BUILD" },
  { file: "projects", index: "03", title: "PROJECTS & PRODUCTS" },
  { file: "stack", index: "04", title: "TECHNOLOGY STACK" },
  { file: "activity", index: "05", title: "GITHUB ACTIVITY" },
  { file: "contributions", index: "06", title: "CONTRIBUTION GRAPH" },
  { file: "connect", index: "07", title: "SOCIAL LINKS" },
];

// About panel content.
const ABOUT = {
  overline: "THE IDENTITY",
  headline: {
    line1: "Ideas, built into",
    serif: "reality",
    line2: "— through code, design & video.",
  },
  paragraph:
    "RITM is an independent digital identity working where AI, engineering and visual craft meet — turning ideas into products, interfaces and experiences.",
  quoteFa: "هر پروژه، یه ریتم خاص خودش رو داره.",
  quoteEn: "Every project has its own rhythm.",
  principles: [
    {
      index: "01",
      title: "Independent identity",
      text: "A distinct point of view, owned end to end.",
    },
    {
      index: "02",
      title: "AI-powered development",
      text: "AI as a daily instrument for building.",
    },
    {
      index: "03",
      title: "Creative engineering",
      text: "Code, design and motion treated as one craft.",
    },
    {
      index: "04",
      title: "Experimental by default",
      text: "Prototypes that explore what comes next.",
    },
  ],
};

// "What I Build" — four capability columns.
const CAPABILITIES = [
  {
    index: "01",
    icon: "ai",
    title: ["AI-Powered", "Development"],
    text: "AI woven into the way products are imagined and built.",
  },
  {
    index: "02",
    icon: "creative",
    title: ["Creative", "Engineering"],
    text: "Code, design and motion shaped as one craft.",
  },
  {
    index: "03",
    icon: "products",
    title: ["Digital Products", "& Experiences"],
    text: "Web platforms, desktop tools and media experiences.",
  },
  {
    index: "04",
    icon: "experimental",
    title: ["Experimental", "Technology"],
    text: "Concepts and prototypes that test what comes next.",
  },
];

// Project showcase. `status` is either "ONGOING" or "CONCEPT".
// Add a verified URL to `url` and run `npm run build` to make a card clickable;
// cards without a verified URL stay deliberately unlinked.
const PROJECTS = [
  {
    id: "ritenger",
    index: "01",
    name: "Ritenger",
    status: "ONGOING",
    description: "An AI-powered assistant platform.",
    tags: ["AI", "Assistant", "Platform"],
    glyph: "assistant",
    url: "",
  },
  {
    id: "iranemrooz",
    index: "02",
    name: "IranEmrooz",
    status: "ONGOING",
    description: "An Iranian live news platform.",
    tags: ["News", "Live", "Web"],
    glyph: "signal",
    url: "",
  },
  {
    id: "ritm-workspace",
    index: "03",
    name: "RITM Workspace",
    status: "CONCEPT",
    description: "A concept for a unified digital workspace.",
    tags: ["Workspace", "Productivity"],
    glyph: "panes",
    url: "",
  },
  {
    id: "ritm-mail",
    index: "04",
    name: "RITM Mail",
    status: "CONCEPT",
    description: "A concept for a modern email platform.",
    tags: ["Email", "Platform"],
    glyph: "mail",
    url: "",
  },
  {
    id: "riflow",
    index: "05",
    name: "RiFlow",
    status: "CONCEPT",
    description: "A video editing application concept.",
    tags: ["Video", "Editing"],
    glyph: "timeline",
    url: "",
  },
  {
    id: "rifile",
    index: "06",
    name: "RiFile",
    status: "CONCEPT",
    description: "A native Windows file manager concept.",
    tags: ["Windows", "Files", "Native"],
    glyph: "folders",
    url: "",
  },
];

// Technology stack — only tools evidenced by RITM's public site, README and repos.
// `icon` is a Simple Icons slug, or one of the in-house glyphs (spark, chat, ...).
const STACK = [
  {
    title: "Languages",
    tiles: [
      { label: "JavaScript", icon: "javascript" },
      { label: "TypeScript", icon: "typescript" },
      { label: "Python", icon: "python" },
      { label: "Rust", icon: "rust" },
      { label: "Java", icon: "openjdk" },
      { label: "Kotlin", icon: "kotlin" },
      { label: "C#", icon: "csharp" },
      { label: "HTML", icon: "html5" },
      { label: "CSS", icon: "css" },
    ],
  },
  {
    title: "Creative",
    tiles: [
      { label: "Premiere Pro", icon: "adobepremierepro" },
      { label: "After Effects", icon: "adobeaftereffects" },
    ],
  },
  {
    title: "AI & Automation",
    tiles: [
      { label: "AI Tools", icon: "spark" },
      { label: "Telegram Bots", icon: "telegram" },
    ],
  },
  {
    title: "Platforms",
    tiles: [
      { label: "Tauri", icon: "tauri" },
      { label: "Supabase", icon: "supabase" },
    ],
  },
];

// Official links. The first entry is rendered full-width, the rest as pairs.
const LINKS = [
  {
    id: "website",
    overline: "WEBSITE",
    handle: "TheRITM.cv",
    href: "https://TheRITM.cv",
    icon: "spark",
    note: "Independent digital identity",
  },
  {
    id: "telegram-freelancer",
    overline: "TELEGRAM · FREELANCER",
    handle: "@RITM_Freelancer",
    href: "https://t.me/RITM_Freelancer",
    icon: "telegram",
  },
  {
    id: "telegram-company",
    overline: "TELEGRAM · COMPANY",
    handle: "@TheRITM_Co",
    href: "https://t.me/TheRITM_Co",
    icon: "telegram",
  },
  {
    id: "x-company",
    overline: "X · COMPANY",
    handle: "@TheRITM_Co",
    href: "https://x.com/TheRITM_Co",
    icon: "x",
  },
  {
    id: "x-org",
    overline: "X · PERSONAL / ORG",
    handle: "@RITM_org",
    href: "https://x.com/RITM_org",
    icon: "x",
  },
  {
    id: "bale-freelancer",
    overline: "BALE · FREELANCER",
    handle: "@RITM_Freelancer",
    href: "https://ble.ir/RITM_Freelancer",
    icon: "chat",
  },
  {
    id: "bale-company",
    overline: "BALE · COMPANY",
    handle: "@TheRITM_Co",
    href: "https://ble.me/TheRITM_Co",
    icon: "chat",
  },
];

module.exports = { BRAND, HEADINGS, ABOUT, CAPABILITIES, PROJECTS, STACK, LINKS };

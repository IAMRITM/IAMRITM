// Runs every SVG generator in order: `npm run build` / `node scripts/build.js`.
const builders = [
  ["hero", () => require("./build-hero").main()],
  ["headings", () => require("./build-headings").main()],
  ["chrome", () => require("./build-chrome").main()],
  ["about", () => require("./build-about").main()],
  ["build", () => require("./build-build").main()],
  ["projects", () => require("./build-projects").main()],
  ["stack", () => require("./build-stack").main()],
  ["links", () => require("./build-links").main()],
];

(async () => {
  const started = Date.now();
  for (const [name, run] of builders) {
    try {
      await run();
    } catch (error) {
      console.error(`\nBuild failed in step "${name}":`);
      throw error;
    }
  }
  console.log(`\nAll assets rebuilt in ${((Date.now() - started) / 1000).toFixed(1)}s.`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});

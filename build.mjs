// Bundles src/ into dist/: one minified JS file, one CSS file, the HTML and
// the static files in public/. No inline scripts or styles are produced, so
// the page works under a strict Content-Security-Policy.
import { build, context } from "esbuild";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const watch = process.argv.includes("--watch");
rmSync("dist", { recursive: true, force: true });
mkdirSync("dist/assets", { recursive: true });

const options = {
  entryPoints: { app: "src/main.js", styles: "src/styles.css" },
  outdir: "dist/assets",
  bundle: true,
  minify: true,
  format: "esm",
  target: ["es2020"],
  legalComments: "external",
  logLevel: "info",
};

function copyStatic() {
  cpSync("public", "dist", { recursive: true });
  writeFileSync("dist/index.html", readFileSync("src/index.html", "utf8"));
}

if (watch) {
  const ctx = await context({
    ...options,
    plugins: [{ name: "static", setup(b) { b.onEnd(copyStatic); } }],
  });
  await ctx.watch();
} else {
  await build(options);
  copyStatic();
}

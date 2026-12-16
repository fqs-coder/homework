import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { build } from "esbuild";

const root = process.cwd();
const temporaryDirectory = await mkdtemp(path.join(root, ".single-file-"));
const outputPath = path.join(root, "public", "probability-single.html");

try {
  const javascriptPath = path.join(temporaryDirectory, "page.js");
  const cssPath = path.join(temporaryDirectory, "page.css");
  const cssInputPath = path.join(temporaryDirectory, "offline.css");

  const globalCss = await readFile(path.join(root, "src", "app", "globals.css"), "utf8");
  const offlineCss = globalCss
    .replace(/^@import url\([^\n]*fonts\.googleapis\.cn[^\n]*\);\n/, "")
    .replace("'./scenes.css'", JSON.stringify(path.join(root, "src", "app", "scenes.css")))
    .replace("'./lab-closing.css'", JSON.stringify(path.join(root, "src", "app", "lab-closing.css")))
    .replace("'./extra-lab.css'", JSON.stringify(path.join(root, "src", "app", "extra-lab.css")))
    .replace("'./game.css'", JSON.stringify(path.join(root, "src", "app", "game.css")))
    .replace("'./button-fx.css'", JSON.stringify(path.join(root, "src", "app", "button-fx.css")));
  await writeFile(cssInputPath, offlineCss, "utf8");

  execFileSync(
    "pnpm",
    ["exec", "tailwindcss", "--input", cssInputPath, "--output", cssPath, "--minify"],
    { cwd: root, stdio: "inherit" },
  );

  await build({
    entryPoints: [path.join(root, "src", "single-file.tsx")],
    outfile: javascriptPath,
    bundle: true,
    minify: true,
    format: "iife",
    platform: "browser",
    target: ["es2020"],
    jsx: "automatic",
    charset: "utf8",
    tsconfig: path.join(root, "tsconfig.json"),
    alias: { "@": path.join(root, "src") },
    define: { "process.env.NODE_ENV": '"production"' },
    legalComments: "none",
  });

  const [javascript, css] = await Promise.all([
    readFile(javascriptPath, "utf8"),
    readFile(cssPath, "utf8"),
  ]);

  const safeJavascript = javascript.replace(/<\/script/gi, "<\\/script");
  const html = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="#fff9ef" />
    <meta name="description" content="下一站，概率：从等公交到集卡的六幕互动概率课。完整离线单文件版。" />
    <title>下一站，概率｜离线互动科普</title>
    <style>${css}</style>
  </head>
  <body>
    <div id="root"></div>
    <noscript>请启用 JavaScript，以使用随机到站、模拟实验、测验和分享图功能。</noscript>
    <script>${safeJavascript}</script>
  </body>
</html>
`;

  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, html, "utf8");
  console.log(`Offline HTML created: ${outputPath} (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`);
} finally {
  await rm(temporaryDirectory, { recursive: true, force: true });
}

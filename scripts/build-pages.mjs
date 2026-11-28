#!/usr/bin/env node
/**
 * GitHub Pages に載せるファイルを _site/ にまとめる。
 * （GitHub Actions が自動で実行する。手元で試すときも同じコマンドでOK）
 *
 *   node scripts/build-pages.mjs
 *
 * やること
 *   1. sites/ 内の JSON がすべて正しく読めるか確認（壊れていたら止める）
 *      あわせて色のコントラストが WCAG 2.2 AA を満たすか確認（足りなければ止める）
 *   2. shared/ と sites/ を _site/ にコピー（中身は変換しない）
 *   3. サイト一覧ページ _site/index.html を作る
 */
import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { checkAll } from "./check-contrast.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "_site");

// 1. JSON チェック
const errors = [];
async function checkJson(dir) {
  for (const name of await readdir(dir)) {
    const path = join(dir, name);
    if ((await stat(path)).isDirectory()) await checkJson(path);
    else if (name.endsWith(".json")) {
      try {
        JSON.parse(await readFile(path, "utf8"));
      } catch (err) {
        errors.push(`${relative(ROOT, path)}: ${err.message}`);
      }
    }
  }
}
await checkJson(join(ROOT, "sites"));
if (errors.length) {
  console.error("✖ JSON の書き方に誤りがあります:\n  " + errors.join("\n  "));
  process.exit(1);
}

// 1-2. コントラストチェック（詳しくは node scripts/check-contrast.mjs）
const lowContrast = (await checkAll())
  .filter((s) => s.label.startsWith("sites/"))
  .flatMap((s) => s.results.filter((r) => r.ok === false).map((r) => `${s.label}: ${r.desc} ${r.ratio.toFixed(2)}:1（必要 ${r.need}:1）`));
if (lowContrast.length) {
  console.error("✖ 色のコントラストが足りません（WCAG 2.2 AA）:\n  " + lowContrast.join("\n  "));
  process.exit(1);
}

// 2. コピー
await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
await cp(join(ROOT, "shared"), join(OUT, "shared"), { recursive: true });
await cp(join(ROOT, "sites"), join(OUT, "sites"), { recursive: true });

// 3. サイト一覧
const sites = [];
for (const slug of (await readdir(join(ROOT, "sites"))).sort()) {
  const siteJson = join(ROOT, "sites", slug, "data", "site.json");
  if (!existsSync(join(ROOT, "sites", slug, "index.html"))) continue;
  const name = existsSync(siteJson) ? JSON.parse(await readFile(siteJson, "utf8")).name : slug;
  sites.push({ slug, name: name || slug });
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const list = sites
  .map((s) => `<li><a href="sites/${esc(s.slug)}/">${esc(s.name)}</a> <code>${esc(s.slug)}</code></li>`)
  .join("\n        ");

await writeFile(
  join(OUT, "index.html"),
  `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Webサイト工房</title>
  <link rel="stylesheet" href="shared/css/shared.css">
</head>
<body>
  <main class="section">
    <div class="container stack">
      <h1>Webサイト工房</h1>
      <p>公開中のサイト一覧</p>
      <ul>
        ${list}
      </ul>
    </div>
  </main>
</body>
</html>
`,
);

console.log(`✔ _site/ を作りました（${sites.length} サイト: ${sites.map((s) => s.slug).join(", ")}）`);

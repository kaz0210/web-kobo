#!/usr/bin/env node
/**
 * 共通部品（shared/）を変える前に、どのサイトに影響するかを調べる。
 *
 *   node scripts/shared-usage.mjs            … 全体の一覧
 *   node scripts/shared-usage.mjs card-list  … 名前で絞り込み（部品名・ファイル名）
 *
 * 調べ方
 *   - 部品（shared/js/components/<名前>.js）… サイトのHTMLに <名前> タグがあるか
 *   - CSS・JS の入口（shared.css / site.js）… サイトのHTMLが読み込んでいるか
 *   - tokens.css などの個別CSS … shared.css 経由で、shared.css を読むサイト全部に効く
 */
import { readdir, readFile, stat } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const filter = process.argv[2];

async function htmlFiles(dir) {
  const out = [];
  for (const name of await readdir(dir)) {
    const path = join(dir, name);
    if ((await stat(path)).isDirectory()) out.push(...(await htmlFiles(path)));
    else if (name.endsWith(".html")) out.push(path);
  }
  return out;
}

// サイトごとに HTML をまとめて読む（テンプレートも対象に含める）
const targets = [];
for (const base of ["sites", "templates"]) {
  for (const name of await readdir(join(ROOT, base))) {
    const dir = join(ROOT, base, name);
    if (!(await stat(dir)).isDirectory()) continue;
    const html = (await Promise.all((await htmlFiles(dir)).map((f) => readFile(f, "utf8")))).join("\n");
    targets.push({ label: `${base}/${name}`, html });
  }
}

const components = (await readdir(join(ROOT, "shared/js/components")))
  .filter((f) => f.endsWith(".js"))
  .map((f) => f.replace(/\.js$/, ""));
const cssFiles = (await readdir(join(ROOT, "shared/css"))).filter((f) => f.endsWith(".css") && f !== "shared.css");

const rows = [
  ["shared/css/shared.css", (t) => t.html.includes("shared/css/shared.css")],
  ...cssFiles.map((f) => [`shared/css/${f}（shared.css 経由）`, (t) => t.html.includes("shared/css/shared.css")]),
  ["shared/js/site.js", (t) => t.html.includes("shared/js/site.js")],
  ...components.map((c) => [`<${c}>  shared/js/components/${c}.js`, (t) => t.html.includes(`<${c}`)]),
];

for (const [label, uses] of rows) {
  if (filter && !label.includes(filter)) continue;
  const users = targets.filter(uses).map((t) => t.label);
  console.log(`${label}\n  → ${users.length ? users.join(", ") : "（使っているサイトなし）"}\n`);
}

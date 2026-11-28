#!/usr/bin/env node
/**
 * テンプレートをコピーして新しいサイトを作る。
 *
 *   node scripts/new-site.mjs <フォルダ名> ["表示名"] [--template basic]
 *
 *   例) node scripts/new-site.mjs cafe-hinata "カフェひなた"
 *       → sites/cafe-hinata/ ができ、サイト名が「カフェひなた」になる
 *
 * フォルダ名は URL の一部になるので、半角英小文字・数字・ハイフンだけにする。
 */
import { cp, readdir, readFile, writeFile, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PLACEHOLDER = "新しいサイト"; // テンプレート内でサイト名として使っている文字

const args = process.argv.slice(2);
let template = "basic";
const rest = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--template") template = args[++i];
  else rest.push(args[i]);
}
const [slug, title = slug] = rest;

function fail(msg) {
  console.error(`✖ ${msg}`);
  process.exit(1);
}

if (!slug) fail('フォルダ名を指定してください。例: node scripts/new-site.mjs my-site "マイサイト"');
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) fail("フォルダ名は半角英小文字・数字・ハイフンだけにしてください（例: my-site）");

const from = join(ROOT, "templates", template);
const to = join(ROOT, "sites", slug);
if (!existsSync(from)) fail(`テンプレート templates/${template}/ がありません`);
if (existsSync(to)) fail(`sites/${slug}/ はすでにあります`);

await cp(from, to, { recursive: true });

// HTML と JSON の中のサイト名を置き換える
async function walk(dir) {
  for (const name of await readdir(dir)) {
    const path = join(dir, name);
    if ((await stat(path)).isDirectory()) await walk(path);
    else if ([".html", ".json"].includes(extname(name))) {
      const text = await readFile(path, "utf8");
      const replaced = extname(name) === ".json"
        ? text.replaceAll(PLACEHOLDER, JSON.stringify(title).slice(1, -1))
        : text.replaceAll(PLACEHOLDER, title.replace(/&/g, "&amp;").replace(/</g, "&lt;"));
      if (replaced !== text) await writeFile(path, replaced);
    }
  }
}
await walk(to);

console.log(`✔ sites/${slug}/ を作りました（テンプレート: ${template}）`);
console.log("");
console.log("次にやること:");
console.log(`  1. sites/${slug}/data/site.json でメニューを整える`);
console.log(`  2. sites/${slug}/css/site.css で色などを上書きする`);
console.log(`  3. プレビュー: python3 -m http.server 8000 を実行して`);
console.log(`     http://localhost:8000/sites/${slug}/ を開く`);

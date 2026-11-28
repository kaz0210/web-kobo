#!/usr/bin/env node
/**
 * 色の組み合わせが WCAG 2.2 AA を満たしているか調べる。
 *
 *   node scripts/check-contrast.mjs          … 全サイトとテンプレート
 *   node scripts/check-contrast.mjs sample   … 名前で絞り込み
 *
 * 調べ方
 *   shared/css/tokens.css の :root を読み、各サイトの css/site.css の :root で上書きした結果の色で、
 *   下の PAIRS にある「文字色 × 背景色」の比を計算する。
 *   文字は 4.5:1 以上、線・フォーカス枠などは 3:1 以上が必要。
 *
 * 色は #rgb / #rrggbb と var(--別の色) だけに対応（それ以外の書き方は「確認できない」と表示）。
 * build-pages.mjs からも呼ばれ、足りない組み合わせがあると公開を止める。
 */
import { readdir, readFile, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

/** [前景, 背景, 必要な比, 説明] */
export const PAIRS = [
  ["--color-text", "--color-bg", 4.5, "本文"],
  ["--color-text", "--color-surface", 4.5, "本文（薄いグレーの面）"],
  ["--color-text-muted", "--color-bg", 4.5, "補足テキスト"],
  ["--color-text-muted", "--color-surface", 4.5, "補足テキスト（薄いグレーの面）"],
  ["--color-primary", "--color-bg", 4.5, "リンク"],
  ["--color-primary", "--color-surface", 4.5, "リンク（薄いグレーの面）"],
  ["--color-primary-contrast", "--color-primary", 4.5, "ボタンの文字"],
  ["--color-info-text", "--color-info-bg", 4.5, "お知らせ帯（案内）"],
  ["--color-warning-text", "--color-warning-bg", 4.5, "お知らせ帯（注意）"],
  ["--color-important-text", "--color-important-bg", 4.5, "お知らせ帯（重要）"],
  ["--color-focus", "--color-bg", 3, "フォーカス枠"],
  ["--color-border-strong", "--color-bg", 3, "意味のある線"],
];

/** CSS の最初の :root { … } から変数を取り出す（メディアクエリの中は見ない） */
function readVars(css) {
  const vars = {};
  const noComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const m = noComments.match(/(^|\n)\s*:root\s*\{([^}]*)\}/);
  if (!m) return vars;
  for (const [, name, value] of m[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) vars[name] = value.trim();
  return vars;
}

function resolve(vars, name, depth = 0) {
  const v = vars[name];
  if (!v || depth > 10) return null;
  const ref = v.match(/^var\((--[\w-]+)\)$/);
  return ref ? resolve(vars, ref[1], depth + 1) : v;
}

function toRgb(value) {
  const m = value?.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  const hex = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

function luminance([r, g, b]) {
  const ch = (c) => {
    c /= 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}

export function ratio(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** すべてのサイトとテンプレートを調べ、{ label, results[] } の配列を返す */
export async function checkAll(filter) {
  const base = readVars(await readFile(join(ROOT, "shared/css/tokens.css"), "utf8"));
  const out = [];
  for (const group of ["sites", "templates"]) {
    for (const name of await readdir(join(ROOT, group))) {
      const dir = join(ROOT, group, name);
      if (!(await stat(dir)).isDirectory()) continue;
      const label = `${group}/${name}`;
      if (filter && !label.includes(filter)) continue;
      const sitecss = join(dir, "css/site.css");
      const vars = { ...base, ...(existsSync(sitecss) ? readVars(await readFile(sitecss, "utf8")) : {}) };
      const results = PAIRS.map(([fg, bg, need, desc]) => {
        const f = toRgb(resolve(vars, fg));
        const b = toRgb(resolve(vars, bg));
        if (!f || !b) return { fg, bg, need, desc, ok: null };
        const r = ratio(f, b);
        return { fg, bg, need, desc, ratio: r, ok: r >= need };
      });
      out.push({ label, results });
    }
  }
  return out;
}

// コマンドとして実行されたとき
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const all = await checkAll(process.argv[2]);
  let failed = 0;
  for (const { label, results } of all) {
    console.log(label);
    for (const r of results) {
      const mark = r.ok === null ? "？" : r.ok ? "✔" : "✖";
      const val = r.ok === null ? "確認できない書き方" : `${r.ratio.toFixed(2)}:1（必要 ${r.need}:1）`;
      if (r.ok === false) failed++;
      console.log(`  ${mark} ${r.desc}：${val}  ${r.fg} / ${r.bg}`);
    }
    console.log("");
  }
  if (failed) {
    console.error(`✖ コントラストが足りない組み合わせが ${failed} 件あります。site.css の色を調整してください。`);
    process.exit(1);
  }
  console.log("✔ すべての組み合わせが AA を満たしています");
}

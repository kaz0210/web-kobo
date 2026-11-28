/**
 * お店の基本情報（data/shop.json）をページに反映する。
 *
 * 1. data-shop="項目名" が付いた要素の文字を差し替える
 *      <span data-shop="access">桜並木駅 南口から徒歩4分</span>
 *    メールアドレス（email）のリンクなら href も mailto: に合わせる。
 *    HTML に書いた文字は、JavaScript が動かないときの予備として残る。
 * 2. 検索エンジン向けの構造化データ（JSON-LD の BookStore）を作って <head> に入れる。
 *    営業時間は data/hours.json から作るので、時間を変えてもここを直す必要はない。
 */
import { loadJSON } from "../../../shared/js/lib/data.js";
import { h } from "../../../shared/js/lib/dom.js";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function fillFields(shop) {
  for (const el of document.querySelectorAll("[data-shop]")) {
    const value = shop[el.dataset.shop];
    if (typeof value !== "string") continue;
    el.textContent = value;
    if (el.dataset.shop === "email" && el.tagName === "A") el.href = `mailto:${value}`;
  }
}

function structuredData(shop, hours) {
  const open = [0, 1, 2, 3, 4, 5, 6].filter((d) => !hours.closedWeekdays.includes(d));
  const spec = (days, t) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: days.map((d) => DAY_NAMES[d]), opens: t.open, closes: t.close });
  return {
    "@context": "https://schema.org",
    "@type": "BookStore",
    name: shop.name,
    description: shop.description,
    url: shop.url,
    email: shop.email,
    image: new URL("images/ogp.png", shop.url).href,
    openingHoursSpecification: [
      spec(open.filter((d) => d >= 1 && d <= 5), hours.regular.weekday),
      spec(open.filter((d) => d === 0 || d === 6), hours.regular.weekend),
    ],
  };
}

async function setup() {
  const [shop, hours] = await Promise.all([loadJSON("data/shop.json"), loadJSON("data/hours.json")]);
  fillFields(shop);
  const script = h("script", { type: "application/ld+json" });
  script.textContent = JSON.stringify(structuredData(shop, hours)); // 文字として入れる（HTMLとして解釈させない）
  document.head.append(script);
}

setup().catch((err) => console.error(err));

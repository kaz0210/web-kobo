/**
 * <link-grid src="data/shortcuts.json"> … アイコン付きカードグリッド
 *
 * 「よく使うメニュー」への入口を、アイコン付きのカードでまとめて並べる。
 * カード全体が押せる（44px 以上）。ホバーで少し浮き、矢印が動く（動きを減らす設定では止まる）。
 *
 * JSONは次の形の配列です（desc / icon は省略可）。
 *   [{ "icon": "clock", "label": "営業時間", "desc": "定休日もこちら", "href": "about.html#hours" }]
 *   icon : shared/js/lib/icons.js にある名前（clock, map-pin, calendar, list, ticket など）
 * 見た目：shared/css/components.css の .link-grid / .link-card
 */
import { loadJSON, siteUrl } from "../lib/data.js";
import { h } from "../lib/dom.js";
import { icon } from "../lib/icons.js";

function linkCard(item) {
  return h(
    "li",
    {},
    h(
      "a",
      { class: "link-card", href: siteUrl(item.href).href },
      item.icon ? icon(item.icon, { class: "link-card__icon" }) : null,
      h("span", { class: "link-card__label" }, item.label, icon("arrow", { class: "link-card__arrow" })),
      item.desc ? h("span", { class: "link-card__desc" }, item.desc) : null,
    ),
  );
}

class LinkGrid extends HTMLElement {
  async connectedCallback() {
    const src = this.getAttribute("src");
    if (!src) return;
    try {
      const items = await loadJSON(src);
      this.replaceChildren(h("ul", { class: "link-grid" }, items.map(linkCard)));
    } catch (err) {
      console.error(err);
      this.replaceChildren(h("p", { class: "card__meta" }, "読み込みに失敗しました。"));
    }
  }
}

customElements.define("link-grid", LinkGrid);

/**
 * メニュー（data/menu.json）を画面に出す部品。
 *
 * <menu-board src="data/menu.json">  … メニュー表。分類（バーガー／サイド／ドリンク）ごとにタブで切り替える
 *   タブは共通部品 <tab-panels> を使う。各商品の「予約に入れる」ボタンは order.js が受け取る。
 * <menu-special src="data/menu.json"> … 今月の限定（menu.json の special と、同じ id の商品）
 *
 * 値段・セット料金はすべて menu.json から作る（HTML や JS に数字を書かない）。
 * 中に書いた HTML は JavaScript が動かないときの予備。
 */
import { loadJSON } from "../../../shared/js/lib/data.js";
import { h } from "../../../shared/js/lib/dom.js";

/** 1080 → "¥1,080" */
export const yen = (n) => `¥${n.toLocaleString("ja-JP")}`;

/** "＋{setPrice}" のような文字の {名前} を menu.json の値で埋める（値段は ¥ 表記にする） */
export const fill = (text, menu) => text.replace(/\{(\w+)\}/g, (_, key) => (typeof menu[key] === "number" ? yen(menu[key]) : menu[key] ?? ""));

/** すべての商品を1列に（分類名つき） */
export const allItems = (menu) => menu.categories.flatMap((c) => c.items.map((item) => ({ ...item, category: c.label })));

const TAGS = {
  new: "今月の限定",
  spicy: "辛い",
  veggie: "肉なし",
  kids: "小さめ",
};

function tagList(item) {
  if (!item.tags?.length) return null;
  return h(
    "ul",
    { class: "kb-tags", "aria-label": "特徴" },
    item.tags.filter((t) => TAGS[t]).map((t) => h("li", { class: `kb-tag kb-tag--${t}` }, TAGS[t])),
  );
}

function itemRow(item) {
  return h(
    "li",
    { class: "kb-item" },
    h(
      "div",
      { class: "kb-item__main" },
      h("h3", { class: "kb-item__name" }, item.name),
      tagList(item),
      h("p", { class: "kb-item__desc" }, item.desc),
      h("p", { class: "kb-item__allergens" }, `アレルギー：${item.allergens?.length ? item.allergens.join("・") : "主なアレルギー物質は使っていません"}`),
    ),
    h(
      "div",
      { class: "kb-item__side" },
      h("p", { class: "kb-item__price" }, yen(item.price), h("span", { class: "kb-item__tax" }, "税込")),
      h("button", { type: "button", class: "kb-mini-button", "data-add-item": item.id, "aria-label": `${item.name}を予約に入れる` }, "＋ 予約に入れる"),
    ),
  );
}

class MenuBoard extends HTMLElement {
  async connectedCallback() {
    try {
      const menu = await loadJSON(this.getAttribute("src"));
      const tabs = h("tab-panels", { label: "メニューの種類" });
      for (const category of menu.categories) {
        const hasSet = category.items.some((i) => i.set);
        tabs.append(
          h(
            "section",
            { "data-tab": category.label, class: "kb-menu-panel" },
            hasSet && menu.setNote ? h("p", { class: "kb-set-note" }, fill(menu.setNote, menu)) : null,
            h("ul", { class: "kb-items" }, category.items.map(itemRow)),
          ),
        );
      }
      this.replaceChildren(tabs, h("p", { class: "kb-note" }, "価格はすべて税込です。店内・テイクアウトとも同じ価格です。"));
    } catch (err) {
      console.error(err); // 読めなければ、中に書いた予備の文章が残る
    }
  }
}

class MenuSpecial extends HTMLElement {
  async connectedCallback() {
    try {
      const menu = await loadJSON(this.getAttribute("src"));
      const sp = menu.special;
      const item = allItems(menu).find((i) => i.id === sp?.id);
      if (!sp || !item) return;
      this.replaceChildren(
        h("p", { class: "kb-special__kicker" }, sp.kicker, h("span", { class: "kb-special__period" }, sp.period)),
        h("h3", { class: "kb-special__name" }, item.name),
        h("p", { class: "kb-special__headline" }, sp.headline),
        h("p", { class: "kb-special__body" }, sp.body),
        h("ul", { class: "kb-special__points", "aria-label": "入っているもの" }, sp.points.map((p) => h("li", {}, p))),
        h(
          "div",
          { class: "kb-special__buy" },
          h("p", { class: "kb-special__price" }, yen(item.price), h("span", { class: "kb-item__tax" }, "税込")),
          h("p", { class: "kb-special__set" }, `セット ${yen(item.price + menu.setPrice)}`),
          h("button", { type: "button", class: "button", "data-add-item": item.id }, "テイクアウト予約に入れる"),
        ),
      );
    } catch (err) {
      console.error(err);
    }
  }
}

customElements.define("menu-board", MenuBoard);
customElements.define("menu-special", MenuSpecial);

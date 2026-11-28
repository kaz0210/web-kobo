/**
 * <card-list src="data/news.json" limit="3"> … データからカードを並べる
 *
 * src   : サイトのルートからのJSONのパス（必須）
 * limit   : 表示する件数（省略すると全部）
 * variant : "ruled" にすると、影の代わりに罫線で区切る（方眼・誌面風）
 *
 * JSONは次の形の配列です（date / url は省略可）。
 *   [{ "date": "2026-11-28", "title": "見出し", "body": "本文", "url": "about.html", "mark": 1 }]
 *   mark : 1〜3 を書くと、上に付箋のような色の目印が付く（飾り。省略可）
 * 見た目：shared/css/components.css の .card
 */
import { loadJSON, siteUrl } from "../lib/data.js";
import { h } from "../lib/dom.js";

function card(item) {
  const title = item.url
    ? h("a", { href: siteUrl(item.url).href }, item.title)
    : item.title;
  return h(
    "article",
    { class: [1, 2, 3].includes(item.mark) ? `card mark mark--${item.mark}` : "card" },
    item.date ? h("time", { class: "card__meta", datetime: item.date }, item.date) : null,
    h("h3", { class: "card__title" }, title),
    item.body ? h("p", { class: "card__body" }, item.body) : null,
  );
}

class CardList extends HTMLElement {
  async connectedCallback() {
    const src = this.getAttribute("src");
    if (!src) return;
    try {
      let items = await loadJSON(src);
      const limit = Number(this.getAttribute("limit"));
      if (limit > 0) items = items.slice(0, limit);
      const grid = this.getAttribute("variant") === "ruled" ? "grid grid--ruled" : "grid";
      this.replaceChildren(h("div", { class: grid }, items.map(card)));
    } catch (err) {
      console.error(err);
      this.replaceChildren(h("p", { class: "card__meta" }, "読み込みに失敗しました。"));
    }
  }
}

customElements.define("card-list", CardList);

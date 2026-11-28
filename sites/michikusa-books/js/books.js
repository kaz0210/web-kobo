/**
 * 本のコーナー（データは data/books.json）
 *   <book-pick src="data/books.json">    … 今週の1冊（pick）
 *   <book-shelves src="data/books.json"> … 今月のテーマ棚（shelves）
 *
 * 表紙は画像を使わず、CSS で描いた「仮の表紙」（.mk-cover）。
 * 本物の書影を使うときは、出版社の利用条件を確認してから pick に "image" を足して拡張する。
 */
import { loadJSON } from "../../../shared/js/lib/data.js";
import { h } from "../../../shared/js/lib/dom.js";

class BookPick extends HTMLElement {
  async connectedCallback() {
    try {
      const { pick } = await loadJSON(this.getAttribute("src"));
      if (!pick) return this.replaceChildren();
      this.replaceChildren(
        h(
          "article",
          { class: "mk-pick" },
          // 仮の表紙（飾り。中身は右側の文字で伝えるので読み上げない）
          h("div", { class: "mk-cover", "aria-hidden": "true" }, h("span", { class: "mk-cover__title" }, pick.title), h("span", { class: "mk-cover__author" }, pick.author)),
          h(
            "div",
            { class: "mk-pick__body" },
            h("h3", { class: "mk-pick__title" }, `『${pick.title}』`),
            h("p", { class: "mk-pick__meta" }, [pick.author && `${pick.author} 著`, pick.genre, pick.price].filter(Boolean).join(" ／ ")),
            pick.comment
              ? h("blockquote", { class: "mk-pick__comment" }, h("p", {}, pick.comment), h("footer", {}, "― 店主より"))
              : null,
            h("a", { class: "button button--outline", href: `contact.html?type=hold&title=${encodeURIComponent(pick.title)}` }, "この本を取り置きする"),
          ),
        ),
      );
    } catch (err) {
      console.error(err);
      this.replaceChildren(h("p", { class: "card__meta" }, "読み込みに失敗しました。"));
    }
  }
}

class BookShelves extends HTMLElement {
  async connectedCallback() {
    try {
      const { shelves = [] } = await loadJSON(this.getAttribute("src"));
      this.replaceChildren(
        h(
          "ul",
          { class: "mk-shelves", tabindex: "0", "aria-label": "今月のテーマ棚（スマホでは横にスクロールできます）" },
          shelves.map((s, i) =>
            h(
              "li",
              { class: `mk-shelf mark mark--${[1, 2, 3].includes(s.mark) ? s.mark : (i % 3) + 1}` },
              h("p", { class: "mk-shelf__no" }, `棚 ${i + 1}`),
              h("h3", { class: "mk-shelf__title" }, s.title),
              h("p", { class: "mk-shelf__desc" }, s.desc),
            ),
          ),
        ),
      );
    } catch (err) {
      console.error(err);
      this.replaceChildren(h("p", { class: "card__meta" }, "読み込みに失敗しました。"));
    }
  }
}

customElements.define("book-pick", BookPick);
customElements.define("book-shelves", BookShelves);

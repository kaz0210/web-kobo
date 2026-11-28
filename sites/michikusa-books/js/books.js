/**
 * 本のコーナー（データは data/books.json）
 *   <book-pick src="data/books.json">    … 今週の1冊（写真＋店主の手書きメモ ／ 紹介文）
 *   <book-shelves src="data/books.json"> … 今月のテーマ棚（開閉できる罫線の一覧。中に棚の本）
 *
 * 「取り置く」ボタンは data-reserve-* 属性を付けておくと、js/contact.js が
 * フォームの種類と書名を入れて、フォームまで移動させる。
 */
import { loadJSON } from "../../../shared/js/lib/data.js";
import { h } from "../../../shared/js/lib/dom.js";

const reserveButton = (label, title, cls) =>
  h("a", { class: cls, href: "#reserve", "data-reserve-type": "hold", "data-reserve-title": title }, label);

class BookPick extends HTMLElement {
  async connectedCallback() {
    try {
      const { pick } = await loadJSON(this.getAttribute("src"));
      if (!pick) return this.replaceChildren();
      const title = `『${pick.title}』（${pick.author} 著）`;
      this.replaceChildren(
        h(
          "div",
          { class: "mk-pick__visual" },
          pick.image
            ? h("div", { class: "mk-pick__photo" }, h("img", { src: pick.image.src, alt: pick.image.alt, width: pick.image.width, height: pick.image.height, loading: "lazy" }))
            : null,
          pick.memo
            ? h("aside", { class: "mk-memo", "aria-label": "店主の手書きメモ" }, h("span", { class: "mk-memo__label" }, pick.memo.label), h("p", { class: "mk-memo__body" }, pick.memo.text))
            : null,
        ),
        h(
          "div",
          { class: "mk-pick__text" },
          pick.place ? h("p", { class: "mk-pick__place" }, pick.place) : null,
          h("h3", { class: "mk-pick__title" }, `『${pick.title}』`),
          h("p", { class: "mk-pick__meta" }, [`${pick.author} 著`, pick.genre, pick.price].filter(Boolean).map((t) => h("span", {}, t))),
          h("p", { class: "mk-pick__comment" }, pick.comment),
          pick.recommend?.length ? h("ul", { class: "mk-pick__recommend", "aria-label": "こんな夜におすすめ" }, pick.recommend.map((t) => h("li", {}, t))) : null,
          h(
            "p",
            { class: "mk-pick__cta" },
            reserveButton("この本を取り置く", title, "button"),
            h("span", { class: "mk-pick__cta-note" }, "お支払いは店頭受け取り時"),
          ),
        ),
      );
    } catch (err) {
      console.error(err);
      this.replaceChildren(h("p", {}, "読み込みに失敗しました。"));
    }
  }
}

class BookShelves extends HTMLElement {
  async connectedCallback() {
    try {
      const { shelves = [] } = await loadJSON(this.getAttribute("src"));
      this.replaceChildren(
        h(
          "div",
          { class: "mk-shelves" },
          shelves.map((shelf, i) => {
            const id = `shelf-${i + 1}`;
            const item = h("div", { class: shelf.open ? "mk-shelf is-open" : "mk-shelf" });
            const trigger = h(
              "button",
              { type: "button", class: "mk-shelf__trigger", "aria-expanded": String(!!shelf.open), "aria-controls": id },
              h("span", { class: "mk-shelf__num" }, String(i + 1).padStart(2, "0")),
              h("span", { class: "mk-shelf__name" }, shelf.title),
              h("span", { class: "mk-shelf__desc" }, shelf.desc),
              h("span", { class: "mk-shelf__icon", "aria-hidden": "true" }, "+"),
            );
            trigger.addEventListener("click", () => {
              const open = item.classList.toggle("is-open");
              trigger.setAttribute("aria-expanded", String(open));
            });
            const books = (shelf.books || []).map((b) =>
              h(
                "div",
                { class: "mk-shelf__book" },
                h("h4", {}, `『${b.title}』`),
                b.meta ? h("p", { class: "mk-shelf__meta" }, b.meta) : null,
                b.note ? h("p", {}, b.note) : null,
                reserveButton("この本を取り置く →", `『${b.title}』（${shelf.title}の棚）`, "mk-text-link"),
              ),
            );
            item.append(h("h3", { class: "mk-shelf__heading" }, trigger), h("div", { class: "mk-shelf__drawer", id }, books.length ? h("div", { class: "mk-shelf__books" }, books) : null));
            return item;
          }),
        ),
      );
    } catch (err) {
      console.error(err);
      this.replaceChildren(h("p", {}, "読み込みに失敗しました。"));
    }
  }
}

customElements.define("book-pick", BookPick);
customElements.define("book-shelves", BookShelves);

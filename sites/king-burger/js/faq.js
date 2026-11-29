/**
 * <faq-list src="data/faq.json"> … よくある質問
 * 質問を押すと答えが開く（<details> を使うので、キーボードでも読み上げでもそのまま使える）。
 * data/faq.json は [{ "q": "質問", "a": "答え" }] の配列。
 */
import { loadJSON } from "../../../shared/js/lib/data.js";
import { h } from "../../../shared/js/lib/dom.js";

class FaqList extends HTMLElement {
  async connectedCallback() {
    try {
      const faq = await loadJSON(this.getAttribute("src"));
      this.replaceChildren(
        h(
          "div",
          { class: "kb-faq" },
          faq.map(({ q, a }) => h("details", { class: "kb-faq__item" }, h("summary", { class: "kb-faq__q" }, q), h("p", { class: "kb-faq__a" }, a))),
        ),
      );
    } catch (err) {
      console.error(err);
    }
  }
}

customElements.define("faq-list", FaqList);

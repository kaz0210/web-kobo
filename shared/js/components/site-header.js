/**
 * <site-header> … サイト名とメニュー
 *
 * 中身は data/site.json の name と nav から作ります。
 *   { "name": "サイト名", "nav": [{ "label": "トップ", "href": "index.html" }] }
 * 今いるページのメニューには aria-current="page" が付きます。
 * キーボード操作の人向けに「本文へ移動」リンクも作ります（ページの <main id="main"> へ飛ぶ）。
 * 見た目：shared/css/components.css の .site-header
 */
import { loadSite, siteUrl } from "../lib/data.js";
import { h } from "../lib/dom.js";

/** index.html の有無を無視してURLを比べる */
function samePage(a, b) {
  const norm = (u) => u.pathname.replace(/index\.html$/, "");
  return norm(a) === norm(b);
}

class SiteHeader extends HTMLElement {
  async connectedCallback() {
    const site = await loadSite();
    const here = new URL(location.href);

    const items = (site.nav || []).map((item) => {
      const url = siteUrl(item.href);
      return h(
        "li",
        {},
        h("a", { href: url.href, "aria-current": samePage(url, here) ? "page" : null }, item.label),
      );
    });

    const skip = document.getElementById("main")
      ? [h("a", { class: "skip-link", href: "#main" }, "本文へ移動")]
      : [];
    this.replaceChildren(
      ...skip,
      h(
        "header",
        { class: "site-header" },
        h(
          "div",
          { class: "container site-header__inner" },
          h("a", { class: "site-header__logo", href: siteUrl("./").href }, site.name),
          h("nav", { class: "site-header__nav", "aria-label": "メインメニュー" }, h("ul", {}, items)),
        ),
      ),
    );
  }
}

customElements.define("site-header", SiteHeader);

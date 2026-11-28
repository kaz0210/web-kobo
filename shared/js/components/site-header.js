/**
 * <site-header> … サイト名とメニュー
 *
 * 中身は data/site.json の name と nav から作ります。
 *   { "name": "サイト名", "nameSub": "Site Name（省略可）", "nav": [{ "label": "トップ", "href": "index.html" }] }
 * 今いるページのメニューには aria-current="page" が付きます（#で始まるページ内リンクには付けない）。
 * メニューが5つ以上あるときは、狭い画面（720px以下）で「メニュー」ボタンの中にたたむ。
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
      const current = !url.hash && samePage(url, here);
      return h("li", {}, h("a", { href: url.href, "aria-current": current ? "page" : null }, item.label));
    });
    const collapsible = items.length > 4;

    const skip = document.getElementById("main")
      ? [h("a", { class: "skip-link", href: "#main" }, "本文へ移動")]
      : [];
    const nav = h("nav", { class: "site-header__nav", id: "site-nav", "aria-label": "メインメニュー" }, h("ul", {}, items));
    const toggle = collapsible
      ? h("button", { type: "button", class: "site-header__toggle", "aria-expanded": "false", "aria-controls": "site-nav" }, "メニュー")
      : null;
    if (toggle) {
      const setOpen = (open) => {
        toggle.setAttribute("aria-expanded", String(open));
        nav.classList.toggle("is-open", open);
      };
      toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
      nav.addEventListener("click", (e) => e.target.closest("a") && setOpen(false));
      nav.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          setOpen(false);
          toggle.focus();
        }
      });
    }

    this.replaceChildren(
      ...skip,
      h(
        "header",
        { class: collapsible ? "site-header site-header--collapsible" : "site-header" },
        h(
          "div",
          { class: "container site-header__inner" },
          h(
            "a",
            { class: "site-header__logo", href: siteUrl("./").href },
            site.name,
            site.nameSub ? h("span", { class: "site-header__sub" }, site.nameSub) : null,
          ),
          toggle,
          nav,
        ),
      ),
    );
  }
}

customElements.define("site-header", SiteHeader);

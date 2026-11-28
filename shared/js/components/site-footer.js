/**
 * <site-footer> … コピーライト表記
 *
 * data/site.json の name（と任意の footerNote）から作ります。
 * 見た目：shared/css/components.css の .site-footer
 */
import { loadSite } from "../lib/data.js";
import { h } from "../lib/dom.js";

class SiteFooter extends HTMLElement {
  async connectedCallback() {
    const site = await loadSite();
    const year = new Date().getFullYear();
    this.replaceChildren(
      h(
        "footer",
        { class: "site-footer" },
        h(
          "div",
          { class: "container" },
          site.footerNote ? h("p", {}, site.footerNote) : null,
          h("small", {}, `© ${year} ${site.name}`),
        ),
      ),
    );
  }
}

customElements.define("site-footer", SiteFooter);

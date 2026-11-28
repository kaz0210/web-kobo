/**
 * <tab-panels label="メニューの種類"> … タブ切り替え
 *
 * 中に data-tab を付けた要素を並べると、その名前のタブが上に並ぶ。
 *   <tab-panels label="メニューの種類">
 *     <section data-tab="ドリンク"> … </section>
 *     <section data-tab="フード"> … </section>
 *   </tab-panels>
 *
 * - JavaScript が動かないときは、全部の中身が縦に並んで表示される（情報は失われない）
 * - キーボード：←→ で隣のタブ、Home / End で最初・最後のタブ（WAI-ARIA のタブの作法）
 * - 切り替え時は短いフェード。動きを減らす設定では止まる
 * 見た目：shared/css/components.css の .tabs__*
 */
import { h } from "../lib/dom.js";

let uid = 0;

class TabPanels extends HTMLElement {
  connectedCallback() {
    if (this.dataset.ready) return; // 二重に組み立てない
    this.dataset.ready = "1";
    const panels = [...this.children].filter((el) => el.dataset.tab);
    if (!panels.length) return;

    const id = `tabs-${++uid}`;
    const tabs = panels.map((panel, i) => {
      panel.id ||= `${id}-panel-${i}`;
      panel.classList.add("tabs__panel");
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", `${id}-tab-${i}`);
      panel.tabIndex = 0;
      return h(
        "button",
        { type: "button", class: "tabs__tab", role: "tab", id: `${id}-tab-${i}`, "aria-controls": panel.id },
        panel.dataset.tab,
      );
    });

    const list = h("div", { class: "tabs__list", role: "tablist", "aria-label": this.getAttribute("label") || null }, tabs);
    this.prepend(list);

    const select = (index, focus = false) => {
      tabs.forEach((tab, i) => {
        const on = i === index;
        tab.setAttribute("aria-selected", String(on));
        tab.tabIndex = on ? 0 : -1;
        panels[i].hidden = !on;
      });
      if (focus) tabs[index].focus();
    };

    list.addEventListener("click", (e) => {
      const i = tabs.indexOf(e.target.closest(".tabs__tab"));
      if (i >= 0) select(i);
    });
    list.addEventListener("keydown", (e) => {
      const now = tabs.indexOf(document.activeElement);
      const last = tabs.length - 1;
      const next = { ArrowRight: now + 1, ArrowLeft: now - 1, Home: 0, End: last }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      select((next + tabs.length) % tabs.length, true);
    });

    select(0);
  }
}

customElements.define("tab-panels", TabPanels);

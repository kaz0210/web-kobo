/**
 * <week-hours src="data/hours.json"> … 今日から7日間の営業時間の一覧
 * 休みの日・時間が変わる日は、色だけでなく文字（「お休み」「臨時」）でも分かるようにする。
 */
import { loadJSON } from "../../../shared/js/lib/data.js";
import { h } from "../../../shared/js/lib/dom.js";
import { addDays, formatDate, nowInShop, scheduleFor } from "./hours.js";

class WeekHours extends HTMLElement {
  async connectedCallback() {
    const src = this.getAttribute("src");
    if (!src) return;
    try {
      const data = await loadJSON(src);
      const today = nowInShop().ymd;
      const rows = Array.from({ length: 7 }, (_, i) => {
        const s = scheduleFor(addDays(today, i), data);
        const cls = ["mk-week__row", s.closed && "is-closed", s.note && "is-changed"].filter(Boolean).join(" ");
        return h(
          "li",
          { class: cls },
          h("span", { class: "mk-week__date" }, i === 0 ? `今日 ${formatDate(s.ymd)}` : formatDate(s.ymd)),
          h(
            "span",
            { class: "mk-week__hours" },
            s.closed ? `お休み（${s.reason}）` : `${s.open}〜${s.close}`,
            s.note ? h("span", { class: "mk-week__note" }, `臨時：${s.note}`) : null,
          ),
        );
      });
      this.replaceChildren(h("ul", { class: "mk-week", "aria-label": "この先7日間の営業時間" }, rows));
    } catch (err) {
      console.error(err); // 読めなくても、下の通常営業時間は表示されている
    }
  }
}

customElements.define("week-hours", WeekHours);

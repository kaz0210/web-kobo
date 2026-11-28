/**
 * <week-hours src="data/hours.json"> … 今日から7日間の営業時間と、通常の営業時間
 * 休みの日・時間が変わる日は、色だけでなく文字（「お休み」「臨時」）でも分かるようにする。
 * 日付が変わったら作り直す。
 */
import { loadJSON } from "../../../shared/js/lib/data.js";
import { h } from "../../../shared/js/lib/dom.js";
import { addDays, everyMinute, formatDate, regularSummary, scheduleFor } from "./hours.js";

function row(s, isToday) {
  const cls = ["mk-week__row", s.closed && "is-closed", s.note && "is-changed"].filter(Boolean).join(" ");
  return h(
    "li",
    { class: cls },
    h("span", { class: "mk-week__date" }, isToday ? `今日 ${formatDate(s.ymd)}` : formatDate(s.ymd)),
    h(
      "span",
      { class: "mk-week__hours" },
      s.closed ? `お休み（${s.reason}）` : `${s.open}〜${s.close}`,
      s.note ? h("span", { class: "mk-week__note" }, `臨時：${s.note}`) : null,
    ),
  );
}

class WeekHours extends HTMLElement {
  async connectedCallback() {
    try {
      const data = await loadJSON(this.getAttribute("src"));
      this.timer = everyMinute(({ ymd }) => {
        if (ymd === this.day) return;
        this.day = ymd;
        const rows = Array.from({ length: 7 }, (_, i) => row(scheduleFor(addDays(ymd, i), data), i === 0));
        this.replaceChildren(
          h("ul", { class: "mk-week", "aria-label": "この先7日間の営業時間" }, rows),
          h("dl", { class: "mk-facts" }, regularSummary(data).map(([dt, dd]) => h("div", {}, h("dt", {}, dt), h("dd", {}, dd)))),
        );
      });
    } catch (err) {
      console.error(err); // 読めなくても、中に書いた通常営業時間が表示されている
    }
  }

  disconnectedCallback() {
    clearInterval(this.timer);
  }
}

customElements.define("week-hours", WeekHours);

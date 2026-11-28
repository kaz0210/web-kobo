/**
 * <hours-list src="data/hours.json"> … 「営業案内」の罫線リスト
 *   本日の営業 ／ 明日の営業 ／ 通常営業時間 ／ 定休日
 *   その下に、これから先の臨時変更（data/hours.json の exceptions）を一覧で出す。
 * 中に書いた HTML は JavaScript が動かないときの予備。日付が変わったら作り直す。
 */
import { loadJSON } from "../../../shared/js/lib/data.js";
import { h } from "../../../shared/js/lib/dom.js";
import { addDays, closedLabel, everyMinute, formatDate, scheduleFor } from "./hours.js";

function dayValue(s) {
  if (s.closed) return h("dd", { class: "mk-rows__val" }, h("span", { class: "mk-closed" }, `休業（${s.reason}）`));
  return h(
    "dd",
    { class: "mk-rows__val" },
    h("span", { class: "mk-open" }, "営業"),
    ` ${s.open}〜${s.close}`,
    s.note ? h("span", { class: "mk-rows__sub" }, `臨時変更：${s.note}`) : null,
  );
}

const row = (key, value) => h("div", { class: "mk-rows__row" }, h("dt", { class: "mk-rows__key" }, key), value);

/** 今日以降の臨時変更（1日だけ・期間の両方） */
function upcoming(data, ymd) {
  return (data.exceptions || [])
    .filter((e) => (e.to || e.date) >= ymd)
    .sort((a, b) => (a.from || a.date).localeCompare(b.from || b.date))
    .map((e) => {
      const when = e.date ? formatDate(e.date) : `${formatDate(e.from)}〜${formatDate(e.to)}`;
      const label = e.closed ? "臨時休業" : "臨時変更";
      return h("li", { class: "mk-notice-line" }, h("span", { class: "mk-notice-line__tag" }, label), `${when}　${e.note || ""}`);
    });
}

class HoursList extends HTMLElement {
  async connectedCallback() {
    try {
      const data = await loadJSON(this.getAttribute("src"));
      const { weekday: wd, weekend: we } = data.regular;
      this.timer = everyMinute(({ ymd }) => {
        if (ymd === this.day) return;
        this.day = ymd;
        const notices = upcoming(data, ymd);
        this.replaceChildren(
          h(
            "dl",
            { class: "mk-rows" },
            row(`本日 ${formatDate(ymd)}`, dayValue(scheduleFor(ymd, data))),
            row(`明日 ${formatDate(addDays(ymd, 1))}`, dayValue(scheduleFor(addDays(ymd, 1), data))),
            row("通常営業時間", h("dd", { class: "mk-rows__val" }, "平日 ", h("strong", {}, `${wd.open}〜${wd.close}`), h("br"), "土日祝 ", h("strong", {}, `${we.open}〜${we.close}`))),
            row("定休日", h("dd", { class: "mk-rows__val" }, `${closedLabel(data)}定休（祝日の場合も定休）`)),
          ),
          notices.length ? h("ul", { class: "mk-notice-lines", "aria-label": "臨時の営業変更" }, notices) : null,
        );
      });
    } catch (err) {
      console.error(err);
    }
  }

  disconnectedCallback() {
    clearInterval(this.timer);
  }
}

customElements.define("hours-list", HoursList);

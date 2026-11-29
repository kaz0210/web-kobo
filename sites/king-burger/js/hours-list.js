/**
 * <hours-list src="data/hours.json"> … 「営業案内」の罫線リスト
 *   本日 ／ 明日 ／ 通常営業時間（ラストオーダー） ／ 定休日
 *   その下に、これから先の臨時変更（data/hours.json の exceptions）を一覧で出す。
 * 中に書いた HTML は JavaScript が動かないときの予備。日付が変わったら作り直す。
 */
import { loadJSON } from "../../../shared/js/lib/data.js";
import { h } from "../../../shared/js/lib/dom.js";
import { addDays, closedLabel, everyMinute, formatDate, scheduleFor, upcomingExceptions } from "../../../shared/js/lib/hours.js";

function dayValue(s) {
  if (s.closed) return h("dd", { class: "kb-rows__val" }, h("span", { class: "kb-closed" }, `休み（${s.reason}）`));
  return h(
    "dd",
    { class: "kb-rows__val" },
    h("span", { class: "kb-open" }, "営業"),
    ` ${s.open}〜${s.close}`,
    h("span", { class: "kb-rows__sub" }, `ラストオーダー ${s.lastOrder}${s.note ? `　${s.note}` : ""}`),
  );
}

const row = (key, value) => h("div", { class: "kb-rows__row" }, h("dt", { class: "kb-rows__key" }, key), value);
const regular = (t) => [h("strong", {}, `${t.open}〜${t.close}`), `（L.O. ${t.lastOrder || t.close}）`];

class HoursList extends HTMLElement {
  async connectedCallback() {
    try {
      const data = await loadJSON(this.getAttribute("src"));
      const { weekday: wd, weekend: we } = data.regular;
      this.timer = everyMinute(({ ymd }) => {
        if (ymd === this.day) return;
        this.day = ymd;
        const notices = upcomingExceptions(data, ymd).map((e) => {
          const when = e.date ? formatDate(e.date) : `${formatDate(e.from)}〜${formatDate(e.to)}`;
          return h("li", { class: "kb-notice-line" }, h("span", { class: "kb-notice-line__tag" }, e.closed ? "臨時休業" : "時間変更"), `${when}　${e.note || ""}`);
        });
        this.replaceChildren(
          h(
            "dl",
            { class: "kb-rows" },
            row(`本日 ${formatDate(ymd)}`, dayValue(scheduleFor(ymd, data))),
            row(`明日 ${formatDate(addDays(ymd, 1))}`, dayValue(scheduleFor(addDays(ymd, 1), data))),
            row("平日", h("dd", { class: "kb-rows__val" }, ...regular(wd))),
            row("土日祝", h("dd", { class: "kb-rows__val" }, ...regular(we))),
            row("定休日", h("dd", { class: "kb-rows__val" }, `${closedLabel(data)}（祝日の場合も定休）`)),
          ),
          notices.length ? h("ul", { class: "kb-notice-lines", "aria-label": "これからの臨時の営業変更" }, notices) : null,
        );
      }, data.timeZone);
    } catch (err) {
      console.error(err);
    }
  }

  disconnectedCallback() {
    clearInterval(this.timer);
  }
}

customElements.define("hours-list", HoursList);

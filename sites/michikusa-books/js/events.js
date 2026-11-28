/**
 * <event-list src="data/events.json"> … イベント一覧（罫線で区切った一覧）
 *
 * JSON は次の形の配列（capacity / status は省略可）。
 *   [{ "date": "2026-11-29", "start": "18:30", "end": "19:30", "title": "…", "fee": "800円", "capacity": "定員6名", "status": "残り2席" }]
 * 終わった日のイベントは自動で出なくなる（日付が変わったら作り直す）。
 * 残席は JSON に書いた表示用の文字で、ブラウザ側で増減はしない（予約の確定はお店からの返信で行う）。
 */
import { loadJSON } from "../../../shared/js/lib/data.js";
import { h } from "../../../shared/js/lib/dom.js";
import { everyMinute, formatDate } from "./hours.js";

function eventRow(ev) {
  return h(
    "li",
    { class: "mk-event" },
    h(
      "p",
      { class: "mk-event__when" },
      h("time", { datetime: `${ev.date}T${ev.start}` }, formatDate(ev.date)),
      h("span", {}, `${ev.start}〜${ev.end || ""}`),
    ),
    h(
      "div",
      { class: "mk-event__body" },
      h("h3", { class: "mk-event__title" }, ev.title),
      h("p", { class: "mk-event__facts" }, [ev.fee && `参加費 ${ev.fee}`, ev.capacity, ev.status].filter(Boolean).join(" ／ ")),
    ),
    h(
      "a",
      { class: "button button--outline mk-event__action", href: `contact.html?type=event&title=${encodeURIComponent(ev.title)}` },
      "予約・問い合わせ",
      h("span", { class: "visually-hidden" }, `（${ev.title}）`),
    ),
  );
}

class EventList extends HTMLElement {
  async connectedCallback() {
    try {
      const all = await loadJSON(this.getAttribute("src"));
      this.timer = everyMinute(({ ymd }) => {
        if (ymd === this.day) return;
        this.day = ymd;
        const events = all
          .filter((ev) => ev.date >= ymd)
          .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
        this.replaceChildren(
          events.length
            ? h("ul", { class: "mk-events" }, events.map(eventRow))
            : h("p", {}, "いま予定しているイベントはありません。決まりしだいここでお知らせします。"),
        );
      });
    } catch (err) {
      console.error(err);
      this.replaceChildren(h("p", { class: "card__meta" }, "読み込みに失敗しました。"));
    }
  }

  disconnectedCallback() {
    clearInterval(this.timer);
  }
}

customElements.define("event-list", EventList);

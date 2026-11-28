/**
 * <event-list src="data/events.json"> … イベント一覧（罫線で区切った一覧）
 *
 * JSON は次の形の配列（desc / capacity / status / few は省略可）。
 *   [{ "date": "2026-11-29", "start": "18:30", "end": "19:30", "title": "…", "desc": "…",
 *      "fee": "800円", "capacity": "定員6名", "status": "残り2席", "few": true }]
 *   few : true にすると、残りわずかとして status を目立つ色にする
 * 終わった日のイベントは自動で出なくなる（日付が変わったら作り直す）。
 * 残席は JSON に書いた表示用の文字で、ブラウザ側で増減はしない（予約の確定はお店からの返信で行う）。
 * 「席を予約する」は js/contact.js がフォームに種類とイベント名を入れる。
 */
import { loadJSON } from "../../../shared/js/lib/data.js";
import { h } from "../../../shared/js/lib/dom.js";
import { everyMinute, formatDate } from "./hours.js";

/** 今日以降のイベント（日付順）。contact.js の選択肢にも使う */
export function upcomingEvents(all, ymd) {
  return all.filter((ev) => ev.date >= ymd).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
}

export const eventLabel = (ev) => `${formatDate(ev.date)} ${ev.start}〜 ${ev.title}`;

function eventRow(ev, i) {
  return h(
    "li",
    { class: "mk-event" },
    h(
      "p",
      { class: "mk-event__when" },
      h("time", { class: "mk-event__date", datetime: `${ev.date}T${ev.start}` }, formatDate(ev.date)),
      h("span", { class: "mk-event__time" }, `${ev.start}〜${ev.end || ""}`),
    ),
    h(
      "div",
      { class: "mk-event__body" },
      h("h3", { class: "mk-event__title" }, ev.title),
      ev.desc ? h("p", { class: "mk-event__desc" }, ev.desc) : null,
      h("p", { class: "mk-event__fee" }, [ev.fee && `参加費：${ev.fee}`, ev.capacity].filter(Boolean).join(" ／ ")),
      ev.status ? h("p", { class: ev.few ? "mk-event__status is-few" : "mk-event__status" }, ev.status) : null,
    ),
    h(
      "a",
      {
        class: i === 0 ? "button" : "button button--outline",
        href: "#reserve",
        "data-reserve-type": "event",
        "data-reserve-title": eventLabel(ev),
      },
      "席を予約する",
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
        const events = upcomingEvents(all, ymd);
        this.replaceChildren(
          events.length
            ? h("ul", { class: "mk-events" }, events.map(eventRow))
            : h("p", { class: "mk-empty" }, "現在予定されているイベントはありません。次回の開催が決まりしだい、こちらでお知らせします。"),
        );
      });
    } catch (err) {
      console.error(err);
      this.replaceChildren(h("p", {}, "読み込みに失敗しました。"));
    }
  }

  disconnectedCallback() {
    clearInterval(this.timer);
  }
}

customElements.define("event-list", EventList);

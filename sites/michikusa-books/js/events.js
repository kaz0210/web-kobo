/**
 * <event-list src="data/events.json"> … イベント一覧
 *
 * JSON は次の形の配列（capacity / status は省略可）。
 *   [{ "date": "2026-11-29", "start": "18:30", "end": "19:30", "title": "…", "fee": "800円", "capacity": "定員6名", "status": "残り2席" }]
 * 終わった日のイベントは自動で出なくなる（JSON から消すのは、たまにでOK）。
 */
import { loadJSON } from "../../../shared/js/lib/data.js";
import { h } from "../../../shared/js/lib/dom.js";
import { icon } from "../../../shared/js/lib/icons.js";
import { formatDate, nowInShop } from "./hours.js";

function eventCard(ev) {
  return h(
    "article",
    { class: "card mk-event" },
    h(
      "p",
      { class: "mk-event__when" },
      icon("calendar", { width: 18, height: 18 }),
      h("time", { datetime: `${ev.date}T${ev.start}` }, `${formatDate(ev.date)} ${ev.start}〜${ev.end || ""}`),
    ),
    h("h3", { class: "card__title" }, ev.title),
    h(
      "ul",
      { class: "mk-event__facts" },
      ev.fee ? h("li", {}, `参加費 ${ev.fee}`) : null,
      ev.capacity ? h("li", {}, ev.capacity) : null,
      ev.status ? h("li", { class: "mk-event__status" }, ev.status) : null,
    ),
    h(
      "a",
      { class: "button", href: `contact.html?type=event&title=${encodeURIComponent(ev.title)}` },
      "予約・問い合わせ",
    ),
  );
}

class EventList extends HTMLElement {
  async connectedCallback() {
    try {
      const today = nowInShop().ymd;
      const events = (await loadJSON(this.getAttribute("src")))
        .filter((ev) => ev.date >= today)
        .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
      this.replaceChildren(
        events.length
          ? h("div", { class: "grid" }, events.map(eventCard))
          : h("p", {}, "いま予定しているイベントはありません。決まりしだいここでお知らせします。"),
      );
    } catch (err) {
      console.error(err);
      this.replaceChildren(h("p", { class: "card__meta" }, "読み込みに失敗しました。"));
    }
  }
}

customElements.define("event-list", EventList);

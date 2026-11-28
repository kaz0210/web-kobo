/**
 * <shop-status src="data/hours.json"> … ヒーローの「本日の営業状況」
 *
 * 今の時刻（日本時間）と data/hours.json から、次の3つを表示する。
 *   - 本日：営業中／開店前／本日の営業は終了／定休日・臨時休業
 *   - 今週末（土・日）の営業時間
 *   - 駅からの距離
 * 中に書いておいた HTML は、JavaScript が動かないときの表示として残る。
 * 1分ごとに表示を更新する（開店・閉店の時刻をまたいでも正しく変わる）。
 */
import { loadJSON } from "../../../shared/js/lib/data.js";
import { h } from "../../../shared/js/lib/dom.js";
import { addDays, formatDate, nextOpenDay, nowInShop, scheduleFor, toMinutes, weekday } from "./hours.js";

const hours = (s) => (s.closed ? `お休み（${s.reason}）` : `${s.open}〜${s.close}`);

/** 今日の状態 → { state: "open" | "before" | "after" | "closed", title, detail } */
function todayStatus(data) {
  const { ymd, minutes } = nowInShop();
  const today = scheduleFor(ymd, data);
  const next = nextOpenDay(ymd, data);
  const nextText = next ? `次の営業は ${formatDate(next.ymd)} ${next.open}〜` : "";

  if (today.closed) return { ymd, state: "closed", title: `本日は${today.reason}です`, detail: nextText };
  const note = today.note ? `（${today.note}）` : "";
  if (minutes < toMinutes(today.open))
    return { ymd, state: "before", title: `本日は ${today.open} 開店`, detail: `${today.open}〜${today.close}${note}` };
  if (minutes < toMinutes(today.close))
    return { ymd, state: "open", title: "ただいま営業中", detail: `本日 ${today.open}〜${today.close}${note}` };
  return { ymd, state: "after", title: "本日の営業は終了しました", detail: [today.note, nextText].filter(Boolean).join(" ／ ") };
}

/** 今週末（今日が土日なら今日を含む）の土・日 */
function weekendDays(ymd) {
  const dow = weekday(ymd);
  if (dow === 0) return [ymd];
  const sat = addDays(ymd, 6 - dow);
  return [sat, addDays(sat, 1)];
}

const LABEL = { open: "営業中", before: "開店前", after: "営業終了", closed: "休業日" };

class ShopStatus extends HTMLElement {
  async connectedCallback() {
    const src = this.getAttribute("src");
    if (!src) return;
    try {
      const data = await loadJSON(src);
      this.render(data);
      this.timer = setInterval(() => this.render(data), 60_000);
    } catch (err) {
      console.error(err); // 読めなければ、中に書いた通常の営業時間がそのまま残る
    }
  }

  disconnectedCallback() {
    clearInterval(this.timer);
  }

  render(data) {
    const s = todayStatus(data);
    const weekend = weekendDays(s.ymd)
      .filter((d) => d !== s.ymd)
      .map((d) => h("div", {}, h("dt", {}, `今週末 ${formatDate(d)}`), h("dd", {}, hours(scheduleFor(d, data)))));

    this.replaceChildren(
      h(
        "div",
        { class: `mk-status mk-status--${s.state}`, role: "status" },
        h("p", { class: "mk-status__date" }, `本日 ${formatDate(s.ymd)}`),
        h(
          "p",
          { class: "mk-status__main" },
          h("span", { class: "mk-status__badge" }, LABEL[s.state]),
          h("span", { class: "mk-status__title" }, s.title),
        ),
        s.detail ? h("p", { class: "mk-status__detail" }, s.detail) : null,
      ),
      h(
        "dl",
        { class: "key-facts" },
        weekend,
        h("div", {}, h("dt", {}, "定休日"), h("dd", {}, "毎週水曜")),
        h("div", {}, h("dt", {}, "場所"), h("dd", {}, "桜並木駅 南口から徒歩4分")),
      ),
    );
  }
}

customElements.define("shop-status", ShopStatus);

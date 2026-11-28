/**
 * <shop-status hours="data/hours.json" shop="data/shop.json"> … ヒーローの「本日の営業状況」
 *
 * 今の時刻（日本時間）と data/hours.json から、次を表示する。
 *   - 本日：営業中／開店前／本日の営業は終了／定休日・臨時休業
 *   - 今週末（土・日）の営業時間、定休日、駅からの距離（data/shop.json）
 * 中に書いておいた HTML は、JavaScript が動かないときの表示として残る。
 * 1分ごとに計算し直す（開店・閉店の時刻や日付をまたいでも正しく変わる）。
 */
import { loadJSON } from "../../../shared/js/lib/data.js";
import { h } from "../../../shared/js/lib/dom.js";
import { addDays, closedLabel, everyMinute, formatDate, nextOpenDay, scheduleFor, toMinutes, warnIfHolidaysExpired, weekday } from "./hours.js";

const hours = (s) => (s.closed ? `お休み（${s.reason}）` : `${s.open}〜${s.close}`);

/** 今日の状態 → { state: "open" | "before" | "after" | "closed", title, detail } */
function todayStatus({ ymd, minutes }, data) {
  const today = scheduleFor(ymd, data);
  const next = nextOpenDay(ymd, data);
  const nextText = next ? `次の営業は ${formatDate(next.ymd)} ${next.open}〜${next.close}` : "";

  if (today.closed) return { state: "closed", title: `本日は${today.reason}です`, detail: nextText };
  const note = today.note ? `（${today.note}）` : "";
  if (minutes < toMinutes(today.open))
    return { state: "before", title: `本日は ${today.open} 開店`, detail: `${today.open}〜${today.close}${note}` };
  if (minutes < toMinutes(today.close))
    return { state: "open", title: "ただいま営業中", detail: `本日 ${today.open}〜${today.close}${note}` };
  return { state: "after", title: "本日の営業は終了しました", detail: [today.note, nextText].filter(Boolean).join(" ／ ") };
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
    try {
      const [data, shop] = await Promise.all([loadJSON(this.getAttribute("hours")), loadJSON(this.getAttribute("shop"))]);
      this.timer = everyMinute((now) => {
        if (!this.rendered) warnIfHolidaysExpired(data, now.ymd);
        this.render(now, data, shop);
      });
    } catch (err) {
      console.error(err); // 読めなければ、中に書いた通常の営業時間がそのまま残る
    }
  }

  disconnectedCallback() {
    clearInterval(this.timer);
  }

  render(now, data, shop) {
    const s = todayStatus(now, data);
    const key = `${now.ymd}|${s.state}|${s.title}|${s.detail}`;
    if (key === this.rendered) return; // 変化がないときは書き換えない（読み上げを邪魔しない）
    this.rendered = key;

    const weekend = weekendDays(now.ymd)
      .filter((d) => d !== now.ymd)
      .map((d) => h("div", {}, h("dt", {}, `今週末 ${formatDate(d)}`), h("dd", {}, hours(scheduleFor(d, data)))));

    this.replaceChildren(
      h(
        "div",
        { class: `mk-status mk-status--${s.state}`, role: "status" },
        h("p", { class: "mk-status__date" }, `本日 ${formatDate(now.ymd)}`),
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
        h("div", {}, h("dt", {}, "定休日"), h("dd", {}, closedLabel(data))),
        h("div", {}, h("dt", {}, "場所"), h("dd", {}, shop.access)),
      ),
    );
  }
}

customElements.define("shop-status", ShopStatus);

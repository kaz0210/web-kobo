/**
 * <shop-status hours="data/hours.json" shop="data/shop.json"> … ページ最上部の「本日の営業状況」の帯
 *
 * 今の時刻（日本時間）と data/hours.json から、
 *   ● 営業中 ／ 開店前 ／ 営業終了 ／ 定休日・臨時休業（色の点＋文字）
 *   本日の営業時間（臨時変更があればその説明）、明日の営業時間
 *   駅からの距離（data/shop.json）と「道順を見る」
 * を1行の帯で出す。中に書いた HTML は JavaScript が動かないときの表示（通常営業時間）。
 * 1分ごとに計算し直す（開店・閉店の時刻や日付をまたいでも正しく変わる）。
 */
import { loadJSON } from "../../../shared/js/lib/data.js";
import { h } from "../../../shared/js/lib/dom.js";
import { addDays, everyMinute, formatDate, scheduleFor, toMinutes, warnIfHolidaysExpired } from "./hours.js";

const hours = (s) => (s.closed ? `休業（${s.reason}）` : `${s.open}〜${s.close}`);

/** 今日の状態 → { state: "open" | "before" | "after" | "closed", label } */
function todayState({ minutes }, today) {
  if (today.closed) return { state: "closed", label: today.reason === "定休日" ? "本日定休日" : "本日休業" };
  if (minutes < toMinutes(today.open)) return { state: "before", label: "開店前" };
  if (minutes < toMinutes(today.close)) return { state: "open", label: today.note ? "営業中（時間変更あり）" : "営業中" };
  return { state: "after", label: "本日の営業は終了" };
}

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
    const today = scheduleFor(now.ymd, data);
    const tomorrow = scheduleFor(addDays(now.ymd, 1), data);
    const s = todayState(now, today);
    const key = `${now.ymd}|${s.state}`;
    if (key === this.rendered) return; // 変化がないときは書き換えない（読み上げを邪魔しない）
    this.rendered = key;

    this.replaceChildren(
      h(
        "div",
        { class: `container mk-today mk-today--${s.state}` },
        h(
          "p",
          { class: "mk-today__primary" },
          h("span", { class: "mk-today__pill" }, h("span", { class: "mk-today__dot", "aria-hidden": "true" }), s.label),
          h("span", { class: "mk-today__hours" }, `本日 ${formatDate(now.ymd)} ${hours(today)}`, today.note ? `（${today.note}）` : ""),
          h("span", { class: "mk-today__next" }, `明日 ${formatDate(tomorrow.ymd)} ${hours(tomorrow)}`),
        ),
        h(
          "p",
          { class: "mk-today__access" },
          h("span", {}, `${shop.access}（青いひさしが目印）`),
          h("a", { class: "mk-link", href: "#hours" }, "道順を見る"),
        ),
      ),
    );
  }
}

customElements.define("shop-status", ShopStatus);

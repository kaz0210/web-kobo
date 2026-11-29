/**
 * <shop-status hours="data/hours.json" shop="data/shop.json"> … ページ最上部の「本日の営業状況」の帯
 *
 * 今の時刻（お店の時間）と data/hours.json から、
 *   ● 営業中 ／ 開店前 ／ ラストオーダー後 ／ 営業終了 ／ 定休日・臨時休業（色の点＋文字）
 *   本日の営業時間とラストオーダー（臨時変更があればその説明）、次の営業日
 *   駅からの距離（data/shop.json）と「テイクアウト予約」へのリンク
 * を1行の帯で出す。中に書いた HTML は JavaScript が動かないときの表示（通常営業時間）。
 * 1分ごとに計算し直す（開店・閉店の時刻や日付をまたいでも正しく変わる）。
 */
import { loadJSON } from "../../../shared/js/lib/data.js";
import { h } from "../../../shared/js/lib/dom.js";
import { addDays, everyMinute, formatDate, nextOpenDay, scheduleFor, stateAt, warnIfHolidaysExpired } from "../../../shared/js/lib/hours.js";

const LABELS = {
  before: "開店前",
  open: "営業中",
  last: "ラストオーダー終了",
  after: "本日の営業は終了",
};

const hoursText = (s) => (s.closed ? `休み（${s.reason}）` : `${s.open}〜${s.close}（L.O. ${s.lastOrder}）`);

class ShopStatus extends HTMLElement {
  async connectedCallback() {
    try {
      const [data, shop] = await Promise.all([loadJSON(this.getAttribute("hours")), loadJSON(this.getAttribute("shop"))]);
      this.timer = everyMinute((now) => {
        if (!this.rendered) warnIfHolidaysExpired(data, now.ymd, "キングバーガー data/hours.json");
        this.render(now, data, shop);
      }, data.timeZone);
    } catch (err) {
      console.error(err); // 読めなければ、中に書いた通常の営業時間がそのまま残る
    }
  }

  disconnectedCallback() {
    clearInterval(this.timer);
  }

  render(now, data, shop) {
    const today = scheduleFor(now.ymd, data);
    const state = stateAt(now.minutes, today);
    const key = `${now.ymd}|${state}`;
    if (key === this.rendered) return; // 変化がないときは書き換えない（読み上げを邪魔しない）
    this.rendered = key;

    const label = state === "closed" ? (today.reason === "定休日" ? "本日は定休日" : "本日はお休み") : LABELS[state];
    // 今日がもう終わっているなら、次に開いている日を出す
    const next = state === "open" || state === "before" ? scheduleFor(addDays(now.ymd, 1), data) : nextOpenDay(now.ymd, data);
    const nextLabel = next && next.ymd === addDays(now.ymd, 1) ? "明日" : "次の営業日";

    this.replaceChildren(
      h(
        "div",
        { class: `container kb-today kb-today--${state}` },
        h(
          "p",
          { class: "kb-today__primary" },
          h("span", { class: "kb-today__pill" }, h("span", { class: "kb-today__dot", "aria-hidden": "true" }), label),
          h("span", { class: "kb-today__hours" }, `本日 ${formatDate(now.ymd)} ${hoursText(today)}`, today.note ? `　${today.note}` : ""),
          next ? h("span", { class: "kb-today__next" }, `${nextLabel} ${formatDate(next.ymd)} ${hoursText(next)}`) : null,
        ),
        h(
          "p",
          { class: "kb-today__access" },
          h("span", {}, shop.access),
          h("a", { class: "kb-link", href: "#order" }, "テイクアウト予約"),
        ),
      ),
    );
  }
}

customElements.define("shop-status", ShopStatus);

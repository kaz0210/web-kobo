/**
 * <notice-bar src="data/notices.json"> … 最上部のお知らせ帯
 *
 * 臨時休業・遅延・締切など「時間で変わる、今いちばん知ってほしいこと」を出す。
 * データが空の配列なら何も表示しない（お知らせが無い日は消えるだけ）。
 *
 * JSONは次の形の配列です（url は省略可）。
 *   [{ "level": "important", "text": "本日は臨時休業です", "url": "about.html", "linkText": "詳しく" }]
 *   level : "important"（重要）/ "warning"（注意）/ "info"（案内）。省略すると info
 *   label : ラベルの文字を変えたいとき（省略すると level に合わせて「重要」「注意」「お知らせ」）
 *   until : "2026-12-31" のように書くと、その日を過ぎたら自動で出なくなる（省略可）
 *
 * time-zone 属性（省略可）：期限をどの地域の日付で判定するか。例 time-zone="Asia/Tokyo"
 *   省略すると見ている人の端末の日付で判定する。お店のサイトなどはお店の地域を書くと、
 *   海外から見た人にも正しい日付で出し分けられる。
 * 1分ごとに期限を確かめ直すので、ページを開いたまま日付が変わっても古いお知らせは消える。
 * 見た目：shared/css/components.css の .notice-bar
 */
import { loadJSON, siteUrl } from "../lib/data.js";
import { h } from "../lib/dom.js";
import { icon } from "../lib/icons.js";

const LABELS = { important: "重要", warning: "注意", info: "お知らせ" };
const ICON = { important: "alert", warning: "alert", info: "info" };

/** 今日の日付 "2026-11-28"（timeZone を指定するとその地域の日付） */
function today(timeZone) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: timeZone || undefined, year: "numeric", month: "2-digit", day: "2-digit" })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/** until の日付（その日の終わりまで）を過ぎていないか */
function isActive(item, day) {
  return !item.until || day <= item.until;
}

function notice(item) {
  const level = LABELS[item.level] ? item.level : "info";
  return h(
    "li",
    { class: `notice-bar__item notice-bar__item--${level}` },
    h(
      "div",
      { class: "container notice-bar__inner" },
      h(
        "span",
        { class: "notice-bar__label" },
        icon(ICON[level], { width: 14, height: 14, style: "vertical-align: -2px; margin-right: 4px" }),
        item.label || LABELS[level],
      ),
      h(
        "p",
        { class: "notice-bar__text" },
        item.text,
        item.url ? " " : null,
        item.url ? h("a", { href: siteUrl(item.url).href }, item.linkText || "詳しく見る") : null,
      ),
    ),
  );
}

class NoticeBar extends HTMLElement {
  async connectedCallback() {
    const src = this.getAttribute("src");
    if (!src) return;
    try {
      const all = await loadJSON(src);
      const render = () => {
        const day = today(this.getAttribute("time-zone"));
        if (day === this.day) return; // 日付が変わったときだけ作り直す
        this.day = day;
        const items = all.filter((item) => isActive(item, day));
        if (!items.length) return this.replaceChildren();
        this.replaceChildren(
          h(
            "section",
            { "aria-label": "重要なお知らせ" },
            h("ul", { class: "notice-bar" }, items.map(notice)),
          ),
        );
      };
      render();
      this.timer = setInterval(render, 60_000);
    } catch (err) {
      // お知らせが読めなくてもページは使えるので、画面には何も出さない
      console.error(err);
    }
  }

  disconnectedCallback() {
    clearInterval(this.timer);
  }
}

customElements.define("notice-bar", NoticeBar);

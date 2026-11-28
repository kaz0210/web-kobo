/**
 * 共通のアイコン（線で描くシンプルな形。24×24 のマスで描いている）。
 * 色は文字色（currentColor）に合わせて変わる。
 *
 *   icon("clock", { class: "link-card__icon" })
 *
 * アイコンを増やすときは ICONS に1行足す（d 属性は SVG の path の形）。
 * 一覧は docs/components.md にある。
 */
const ICONS = {
  clock: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M12 7v5l3 2"],
  calendar: ["M4 6h16v14H4z", "M4 10h16", "M8 3v4", "M16 3v4"],
  "map-pin": ["M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z", "M12 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"],
  info: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M12 11v6", "M12 7.5v.5"],
  alert: ["M12 4 2.5 20h19z", "M12 10v4", "M12 17v.5"],
  list: ["M9 6h11", "M9 12h11", "M9 18h11", "M4 6h1", "M4 12h1", "M4 18h1"],
  book: ["M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z", "M4 21V5", "M19 19v2H6"],
  phone: ["M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"],
  ticket: ["M3 8V6h18v2a2 2 0 0 0 0 4v0a2 2 0 0 0 0 4v2H3v-2a2 2 0 0 0 0-4 2 2 0 0 0 0-4z", "M14 6v12"],
  person: ["M12 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z", "M5 21v-2a7 7 0 0 1 14 0v2"],
  mail: ["M3 6h18v12H3z", "m3 7 9 6 9-6"],
  cup: ["M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z", "M17 10h1.5a2.5 2.5 0 0 1 0 5H17", "M8 3v2", "M12 3v2"],
  news: ["M4 4h13v16H6a2 2 0 0 1-2-2z", "M17 8h3v10a2 2 0 0 1-2 2", "M8 8h5", "M8 12h5", "M8 16h3"],
  question: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14", "M12 17v.5"],
  arrow: ["M5 12h14", "m13 6 6 6-6 6"],
};

const NS = "http://www.w3.org/2000/svg";

/** アイコンの <svg> を作る。名前が無ければ info を使う */
export function icon(name, attrs = {}) {
  const svg = document.createElementNS(NS, "svg");
  const base = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true", // アイコンは飾り。意味は隣の文字で伝える
    focusable: "false",
  };
  for (const [k, v] of Object.entries({ ...base, ...attrs })) svg.setAttribute(k, v);
  for (const d of ICONS[name] || ICONS.info) {
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", d);
    svg.append(path);
  }
  return svg;
}

export const iconNames = Object.keys(ICONS);

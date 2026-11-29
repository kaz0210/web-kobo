/**
 * 営業時間の計算（画面には何も出さない、計算だけの道具）。お店のサイトで使い回す。
 *
 * データ（各サイトの data/hours.json）の形
 *   {
 *     "timeZone": "Asia/Tokyo",                       … お店の地域（省略すると Asia/Tokyo）
 *     "regular": {
 *       "weekday": { "open": "11:00", "close": "22:00", "lastOrder": "21:30" },  … lastOrder は省略可
 *       "weekend": { "open": "10:30", "close": "22:00" }                        … 土日祝
 *     },
 *     "closedWeekdays": [2],                          … 定休日の曜日（0=日〜6=土）
 *     "holidays": ["2027-01-11"],                     … 祝日（土日と同じ時間で営業する日）
 *     "exceptions": [                                 … 臨時の変更
 *       { "date": "2026-12-24", "close": "23:00", "note": "…" },          … 1日だけ
 *       { "from": "2026-12-31", "to": "2027-01-03", "closed": true, "note": "年末年始休業" } … 期間
 *     ]
 *   }
 *
 * 動作確認用：URL の末尾に ?now=2026-12-03T16:30 を付けると、その日時として計算する。
 *
 * ※ みちくさ書店は同じ考え方の計算を sites/michikusa-books/js/hours.js に持っている（このファイルとは別物）。
 *    あちらを移すときは、ラストオーダーと timeZone に対応したこのファイルに置き換えられる。
 */
export const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

/** 今のお店の時間を { ymd: "2026-11-28", minutes: 690 } で返す */
export function nowInShop(timeZone = "Asia/Tokyo") {
  const test = new URLSearchParams(location.search).get("now");
  const m = test?.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/);
  if (m) return { ymd: m[1], minutes: Number(m[2]) * 60 + Number(m[3]) };

  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  );
  return { ymd: `${parts.year}-${parts.month}-${parts.day}`, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

/** "2026-11-28" に n 日足した日付 */
export function addDays(ymd, n) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** 曜日（0=日〜6=土） */
export function weekday(ymd) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** "11月28日（土）" */
export function formatDate(ymd) {
  const [, m, d] = ymd.split("-").map(Number);
  return `${m}月${d}日（${WEEKDAYS[weekday(ymd)]}）`;
}

/** "21:30" → 1290（分） */
export const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** 1290（分） → "21:30" */
export const fromMinutes = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

/** 臨時の変更（1日だけの date か、from〜to の期間）のうち、その日に当たるもの */
function findException(ymd, data) {
  return (data.exceptions || []).find((e) => (e.date ? e.date === ymd : e.from <= ymd && ymd <= e.to));
}

/**
 * その日の営業予定。
 *   { ymd, closed: true, reason }                                  … 休み
 *   { ymd, closed: false, open, close, lastOrder, note? }          … 営業（lastOrder が無ければ close と同じ）
 */
export function scheduleFor(ymd, data) {
  const dow = weekday(ymd);
  const exception = findException(ymd, data);
  if (exception?.closed) return { ymd, closed: true, reason: exception.note || "臨時休業" };
  if ((data.closedWeekdays || []).includes(dow)) return { ymd, closed: true, reason: "定休日" };

  const offDay = dow === 0 || dow === 6 || (data.holidays || []).includes(ymd);
  const base = offDay ? data.regular.weekend : data.regular.weekday;
  const close = exception?.close || base.close;
  // 閉店時間だけ変えた日は、ラストオーダーも同じだけずらす
  const lastOrder = exception?.lastOrder || (base.lastOrder ? fromMinutes(toMinutes(close) - (toMinutes(base.close) - toMinutes(base.lastOrder))) : close);
  return { ymd, closed: false, open: exception?.open || base.open, close, lastOrder, note: exception?.note };
}

/**
 * 今の状態。
 *   "before"（開店前）/ "open"（営業中）/ "last"（ラストオーダー後〜閉店）/ "after"（営業終了）/ "closed"（休み）
 */
export function stateAt(minutes, s) {
  if (s.closed) return "closed";
  if (minutes < toMinutes(s.open)) return "before";
  if (minutes < toMinutes(s.lastOrder)) return "open";
  if (minutes < toMinutes(s.close)) return "last";
  return "after";
}

/** 次に開いている日（ymd の翌日から最大14日先まで探す） */
export function nextOpenDay(ymd, data) {
  for (let i = 1; i <= 14; i++) {
    const s = scheduleFor(addDays(ymd, i), data);
    if (!s.closed) return s;
  }
  return null;
}

/** 定休日の文言（closedWeekdays から作る。例：毎週火曜） */
export function closedLabel(data) {
  const days = (data.closedWeekdays || []).map((d) => WEEKDAYS[d]);
  return days.length ? `毎週${days.join("・")}曜` : "なし";
}

/** 今日以降の臨時変更（1日だけ・期間の両方）を日付順に */
export function upcomingExceptions(data, ymd) {
  return (data.exceptions || [])
    .filter((e) => (e.to || e.date) >= ymd)
    .sort((a, b) => (a.from || a.date).localeCompare(b.from || b.date));
}

/** 祝日リストが古くなっていないか（最後の年を過ぎたら開発者ツールに警告） */
export function warnIfHolidaysExpired(data, today, label = "data/hours.json") {
  const last = (data.holidays || []).at(-1);
  if (!last || today.slice(0, 4) > last.slice(0, 4))
    console.warn(`[${label}] 祝日が ${last || "未登録"} までしかありません。翌年分を足してください。`);
}

/**
 * 1分ごとに fn(now) を呼ぶ。now は nowInShop() の値。戻り値は clearInterval に渡す。
 * 日付が変わったかどうかは now.ymd を前回と比べて判断する。
 */
export function everyMinute(fn, timeZone) {
  const tick = () => fn(nowInShop(timeZone));
  tick();
  return setInterval(tick, 60_000);
}

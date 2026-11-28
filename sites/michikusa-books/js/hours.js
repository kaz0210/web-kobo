/**
 * 営業時間の計算（画面には何も出さない、計算だけの道具）。
 * データは data/hours.json。お店の時間（日本時間）で判定する。
 *
 * 動作確認用：URL の末尾に ?now=2026-12-03T16:30 を付けると、その日時として表示できる。
 */
const TZ = "Asia/Tokyo";
export const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

/** 今の日本時間を { ymd: "2026-11-28", minutes: 690 } で返す */
export function nowInShop() {
  const test = new URLSearchParams(location.search).get("now");
  const m = test?.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/);
  if (m) return { ymd: m[1], minutes: Number(m[2]) * 60 + Number(m[3]) };

  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: TZ,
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

export const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** 臨時の変更（1日だけの date か、from〜to の期間）のうち、その日に当たるもの */
function findException(ymd, data) {
  return (data.exceptions || []).find((e) => (e.date ? e.date === ymd : e.from <= ymd && ymd <= e.to));
}

/**
 * その日の営業予定。
 *   { ymd, closed: true, reason }                       … 休み
 *   { ymd, closed: false, open, close, note? }          … 営業（note は臨時変更の説明）
 */
export function scheduleFor(ymd, data) {
  const dow = weekday(ymd);
  const exception = findException(ymd, data);
  if (exception?.closed) return { ymd, closed: true, reason: exception.note || "臨時休業" };
  if ((data.closedWeekdays || []).includes(dow)) return { ymd, closed: true, reason: "定休日" };

  const offDay = dow === 0 || dow === 6 || (data.holidays || []).includes(ymd);
  const base = offDay ? data.regular.weekend : data.regular.weekday;
  return {
    ymd,
    closed: false,
    open: exception?.open || base.open,
    close: exception?.close || base.close,
    note: exception?.note,
  };
}

/** 次に開いている日（today の翌日から最大14日先まで探す） */
export function nextOpenDay(ymd, data) {
  for (let i = 1; i <= 14; i++) {
    const s = scheduleFor(addDays(ymd, i), data);
    if (!s.closed) return s;
  }
  return null;
}

/** 定休日の文言（closedWeekdays から作る。例：毎週水曜） */
export function closedLabel(data) {
  const days = (data.closedWeekdays || []).map((d) => WEEKDAYS[d]);
  return days.length ? `毎週${days.join("・")}曜` : "なし";
}

/** 通常の営業時間の要約（要点パネル用） */
export function regularSummary(data) {
  const { weekday: wd, weekend: we } = data.regular;
  return [
    ["平日", `${wd.open}〜${wd.close}`],
    ["土日祝", `${we.open}〜${we.close}`],
    ["定休日", closedLabel(data)],
  ];
}

/** 祝日リストが古くなっていないか（最後の年を過ぎたら開発者ツールに警告） */
export function warnIfHolidaysExpired(data, today) {
  const last = (data.holidays || []).at(-1);
  if (!last || today.slice(0, 4) > last.slice(0, 4))
    console.warn(`[みちくさ書店] data/hours.json の祝日が ${last || "未登録"} までしかありません。翌年分を足してください。`);
}

/**
 * 1分ごとに fn(now) を呼ぶ。now は nowInShop() の値。
 * 日付が変わったかどうかは now.ymd を前回と比べて判断する。
 */
export function everyMinute(fn) {
  const tick = () => fn(nowInShop());
  tick();
  return setInterval(tick, 60_000);
}

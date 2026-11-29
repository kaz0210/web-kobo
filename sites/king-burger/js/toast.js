/**
 * 画面下の小さな通知（「コピーしました」「予約に入れました」など）。
 * ページの <p id="toast" role="status" aria-live="polite"> に文字を入れるので、読み上げソフトにも伝わる。
 */
let timer;
export function toast(message) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = message;
  clearTimeout(timer);
  timer = setTimeout(() => (el.textContent = ""), 3000);
}

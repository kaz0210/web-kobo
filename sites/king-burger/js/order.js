/**
 * テイクアウト予約フォーム（index.html の <form class="kb-form">）
 *
 * - 商品の一覧と値段は data/menu.json から作る（バーガーは「セットにする」も選べる）
 * - 受け取り日時の選択肢は data/hours.json から作る
 *     今日（まだ間に合えば）と、この先の営業日 2日分。休みの日は出さない。
 *     時間は「今から readyMinutes 分後」以降〜ラストオーダーまで、slotMinutes 分ごと（data/contact.json）
 * - 合計金額は選ぶたびに計算し直す（読み上げソフトにも伝わる）
 * - ページ内の「予約に入れる」ボタン（data-add-item="商品id"）で、その商品を1つ足す
 *
 * 送信先は data/contact.json で切り替える。
 *   - formEndpoint が空  → 送信ボタンでメールアプリが開き、注文内容が本文に入る（mailto）
 *   - formEndpoint にURL → そのURLへ送信し、届いたことを確かめてから「受け付けました」を出す
 * どちらの場合も「予約の確定」ではなく、お店からの確認の連絡で確定する、と画面に書いている。
 *
 * 入力エラーは、その欄に aria-invalid と説明文（aria-describedby）を付けて、最初の欄へ移動する。
 * 入力された文字は value / textContent でしか扱わない（HTML として解釈させない）。
 */
import { loadJSON } from "../../../shared/js/lib/data.js";
import { h } from "../../../shared/js/lib/dom.js";
import { addDays, formatDate, fromMinutes, nowInShop, scheduleFor, toMinutes } from "../../../shared/js/lib/hours.js";
import { allItems, yen } from "./menu.js";
import { toast } from "./toast.js";

const MAX_QTY = 9;
const MESSAGES = {
  valueMissing: "入力してください。",
  selectMissing: "選んでください。",
  patternMismatch: "数字とハイフンで入力してください（例：090-1234-5678）。",
  items: "商品を1つ以上選んでください。",
};

/** 受け取りできる日と時間の一覧 → [{ ymd, label, times: ["12:15", …] }] */
function pickupDays(hours, contact) {
  const now = nowInShop(hours.timeZone);
  const days = [];
  for (let i = 0; i < 14 && days.length < 3; i++) {
    const ymd = addDays(now.ymd, i);
    const s = scheduleFor(ymd, hours);
    if (s.closed) continue;
    const step = contact.slotMinutes || 15;
    let start = toMinutes(s.open) + (contact.readyMinutes || 20);
    if (i === 0) start = Math.max(start, now.minutes + (contact.readyMinutes || 20));
    start = Math.ceil(start / step) * step;
    const times = [];
    for (let t = start; t <= toMinutes(s.lastOrder); t += step) times.push(fromMinutes(t));
    if (times.length) days.push({ ymd, label: `${i === 0 ? "今日 " : i === 1 ? "明日 " : ""}${formatDate(ymd)}`, times });
  }
  return days;
}

function checkField(input) {
  const error = document.getElementById(`${input.id}-error`);
  const ok = input.disabled || input.checkValidity();
  if (ok) {
    input.removeAttribute("aria-invalid");
    if (error) error.textContent = "";
  } else {
    input.setAttribute("aria-invalid", "true");
    const v = input.validity;
    if (error) error.textContent = v.valueMissing ? (input.tagName === "SELECT" ? MESSAGES.selectMissing : MESSAGES.valueMissing) : MESSAGES.patternMismatch;
  }
  return ok;
}

/** 商品1行（名前・値段・個数の − ＋、バーガーなら「セットにする」） */
function itemRow(item, setPrice) {
  const qtyId = `q-${item.id}`;
  return h(
    "li",
    { class: "kb-order-item", "data-id": item.id },
    h("label", { class: "kb-order-item__name", for: qtyId }, item.name, h("span", { class: "kb-order-item__price" }, yen(item.price))),
    h(
      "div",
      { class: "kb-stepper" },
      h("button", { type: "button", class: "kb-stepper__btn", "data-step": "-1", "aria-label": `${item.name}を1つ減らす` }, "−"),
      h("input", { id: qtyId, name: qtyId, type: "number", inputmode: "numeric", min: 0, max: MAX_QTY, value: 0, class: "kb-stepper__input", "aria-label": `${item.name}の個数` }),
      h("button", { type: "button", class: "kb-stepper__btn", "data-step": "1", "aria-label": `${item.name}を1つ増やす` }, "＋"),
    ),
    item.set
      ? h("label", { class: "kb-order-item__set" }, h("input", { type: "checkbox", name: `set-${item.id}` }), `セットにする（1個につき＋${yen(setPrice)}）`)
      : null,
  );
}

async function setup(form) {
  const [menu, hours, contact, shop] = await Promise.all([loadJSON("data/menu.json"), loadJSON("data/hours.json"), loadJSON("data/contact.json"), loadJSON("data/shop.json")]);
  const items = allItems(menu);
  const f = form.elements;
  const list = document.getElementById("order-items");
  const itemsError = document.getElementById("order-items-error");
  const summary = document.getElementById("order-summary");
  const total = document.getElementById("order-total");
  const float = document.getElementById("order-float");
  const alertBox = document.getElementById("form-alert");
  const receipt = document.getElementById("form-receipt");
  const submit = form.querySelector('button[type="submit"]');

  form.noValidate = true; // ブラウザ標準の吹き出しの代わりに、欄の下に説明を出す

  // 商品の一覧（分類ごと）
  list.replaceChildren(
    ...menu.categories.map((c) =>
      h("fieldset", { class: "kb-order-group" }, h("legend", {}, c.label), h("ul", {}, c.items.map((item) => itemRow(item, menu.setPrice)))),
    ),
  );

  // 受け取り日時
  const days = pickupDays(hours, contact);
  f.date.replaceChildren(
    h("option", { value: "" }, days.length ? "選んでください" : "受付できる日がありません"),
    ...days.map((d) => h("option", { value: d.ymd }, d.label)),
  );
  const syncTimes = () => {
    const day = days.find((d) => d.ymd === f.date.value);
    f.time.replaceChildren(h("option", { value: "" }, day ? "選んでください" : "先に日付を選んでください"), ...(day?.times || []).map((t) => h("option", { value: t }, t)));
    f.time.disabled = !day;
  };
  f.date.addEventListener("change", syncTimes);
  if (days[0]) f.date.value = days[0].ymd;
  syncTimes();

  // いま選ばれている商品 → [{ item, qty, set, subtotal }]
  const picked = () =>
    items
      .map((item) => {
        const qty = Math.min(MAX_QTY, Math.max(0, Math.floor(Number(f[`q-${item.id}`].value) || 0)));
        const set = Boolean(item.set && f[`set-${item.id}`]?.checked);
        return { item, qty, set, subtotal: qty * (item.price + (set ? menu.setPrice : 0)) };
      })
      .filter((p) => p.qty > 0);
  const lineText = (p) => `${p.item.name}${p.set ? "（セット）" : ""} × ${p.qty}　${yen(p.subtotal)}`;

  const update = () => {
    const rows = picked();
    const sum = rows.reduce((a, p) => a + p.subtotal, 0);
    const count = rows.reduce((a, p) => a + p.qty, 0);
    summary.replaceChildren(...(rows.length ? rows.map((p) => h("li", {}, lineText(p))) : [h("li", { class: "kb-order-summary__empty" }, "まだ何も選ばれていません")]));
    total.textContent = `合計 ${count}点　${yen(sum)}（税込）`;
    if (float) {
      float.hidden = count === 0;
      float.querySelector(".kb-float__text").textContent = `予約内容 ${count}点 ${yen(sum)}`;
    }
    if (count) {
      itemsError.textContent = "";
      list.removeAttribute("aria-invalid");
    }
    return { rows, sum, count };
  };

  const setQty = (id, qty) => {
    const input = f[`q-${id}`];
    if (!input) return;
    input.value = String(Math.min(MAX_QTY, Math.max(0, qty)));
    update();
  };

  list.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-step]");
    if (!btn) return;
    const id = btn.closest("[data-id]").dataset.id;
    setQty(id, Number(f[`q-${id}`].value || 0) + Number(btn.dataset.step));
  });
  list.addEventListener("input", update);
  list.addEventListener("change", (e) => e.target.type === "number" && setQty(e.target.closest("[data-id]").dataset.id, Number(e.target.value) || 0));

  // ページ内の「予約に入れる」ボタン
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-add-item]");
    if (!btn) return;
    const id = btn.dataset.addItem;
    const item = items.find((i) => i.id === id);
    if (!item) return;
    setQty(id, Number(f[`q-${id}`].value || 0) + 1);
    const { count } = update();
    toast(`${item.name}を予約に入れました（全部で${count}点）`);
  });

  // 予約欄が見えているあいだは、画面下の「予約内容」ボタンを隠す
  if (float && "IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => float.classList.toggle("is-away", entry.isIntersecting)).observe(document.getElementById("order"));
  }

  form.addEventListener("focusout", (e) => {
    if (e.target.required && e.target.value) checkField(e.target);
  });

  if (contact.formEndpoint) form.querySelector(".kb-form__how").textContent = "送信すると、お店に届きます。";

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    alertBox.hidden = true;
    const { rows, sum, count } = update();
    const invalid = [...form.querySelectorAll("[required]")].filter((el) => !el.disabled && !checkField(el));
    if (!count) {
      itemsError.textContent = MESSAGES.items;
      list.setAttribute("aria-invalid", "true");
      invalid.unshift(list.querySelector("input"));
    }
    if (invalid.length) return invalid[0].focus();

    const when = `${formatDate(f.date.value)} ${f.time.value}`;
    const lines = [`受け取り：${when}`, `お名前：${f.name.value}`, `電話番号：${f.tel.value}`, "", "ご注文：", ...rows.map((p) => `・${lineText(p)}`), `合計：${count}点 ${yen(sum)}（税込）`, "", f.message.value ? `ご要望：${f.message.value}` : null].filter((l) => l !== null);

    if (!contact.formEndpoint) {
      const subject = `【テイクアウト予約】${when} ${f.name.value}様`;
      location.href = `mailto:${shop.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
      return;
    }

    submit.disabled = true;
    try {
      const body = new FormData(form);
      body.set("order", lines.join("\n"));
      const res = await fetch(contact.formEndpoint, { method: "POST", body, headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`送信に失敗しました (${res.status})`);
      receipt.querySelector(".kb-receipt__summary").textContent = `${when} 受け取り ／ ${count}点 ${yen(sum)}`;
      form.hidden = true;
      receipt.hidden = false;
      receipt.querySelector("h3").focus();
    } catch (err) {
      console.error(err);
      alertBox.hidden = false;
      alertBox.focus();
    } finally {
      submit.disabled = false;
    }
  });

  receipt.querySelector(".kb-receipt__again")?.addEventListener("click", () => {
    form.reset();
    if (days[0]) f.date.value = days[0].ymd;
    syncTimes();
    update();
    receipt.hidden = true;
    form.hidden = false;
    f.name.focus();
  });

  update();
}

const form = document.querySelector("form.kb-form");
if (form) setup(form).catch((err) => console.error(err));

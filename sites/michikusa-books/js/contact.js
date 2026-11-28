/**
 * 取り置き・予約フォーム（index.html の <form class="mk-form">）
 *
 * 静的サイトなので、送信先は data/contact.json で切り替える。
 *   - formEndpoint が空  → 送信ボタンでメールアプリが開き、入力内容が本文に入る（mailto）
 *   - formEndpoint にURL → そのURLへ送信し、届いたことを確かめてから「受け付けました」を出す
 *                          （Formspree などのフォームサービス。_gotcha はいたずら送信よけ）
 *
 * ご用件（本の取り置き／イベント予約／その他）で、出す欄と必須の欄が変わる。
 *   data-for="hold" などが付いた欄は、その用件のときだけ表示・送信される。
 * ページ内の data-reserve-type / data-reserve-title が付いたボタンを押すと、
 * 用件と書名・イベントを入れた状態でフォームへ移動する（URL の ?type=…&title=… でも可）。
 *
 * 入力エラーは、その欄に aria-invalid と説明文（aria-describedby）を付けて、最初の欄へ移動する。
 * 入力された文字は value / textContent でしか扱わない（HTML として解釈させない）。
 */
import { loadJSON } from "../../../shared/js/lib/data.js";
import { h } from "../../../shared/js/lib/dom.js";
import { nowInShop } from "./hours.js";
import { eventLabel, upcomingEvents } from "./events.js";

const TYPES = {
  hold: { name: "本の取り置き", submit: "取り置きを申し込む", message: "ご来店予定日・ひとこと（任意）" },
  event: { name: "イベント予約", submit: "イベントを予約する", message: "ひとこと（任意）" },
  other: { name: "その他のお問い合わせ", submit: "送信する", message: "お問い合わせ内容" },
};
const MESSAGES = {
  valueMissing: "入力してください。",
  typeMismatch: "メールアドレスの形（例：name@example.com）で入力してください。",
};

/** 1つの欄を調べ、エラーがあれば説明を出す。正しければ true */
function checkField(input) {
  const error = document.getElementById(`${input.id}-error`);
  const ok = input.disabled || input.checkValidity();
  if (ok) {
    input.removeAttribute("aria-invalid");
    if (error) error.textContent = "";
  } else {
    input.setAttribute("aria-invalid", "true");
    if (error) error.textContent = input.validity.valueMissing ? (input.tagName === "SELECT" ? "選んでください。" : MESSAGES.valueMissing) : MESSAGES.typeMismatch;
  }
  return ok;
}

async function setup(form) {
  const [contact, shop, events] = await Promise.all([loadJSON("data/contact.json"), loadJSON("data/shop.json"), loadJSON("data/events.json")]);
  const f = form.elements;
  const alertBox = document.getElementById("form-alert");
  const receipt = document.getElementById("form-receipt");
  const submit = form.querySelector('button[type="submit"]');
  const messageLabel = document.getElementById("f-message-label");

  form.noValidate = true; // ブラウザ標準の吹き出しの代わりに、欄の下に説明を出す

  // イベントの選択肢（今日以降のもの）
  const upcoming = upcomingEvents(events, nowInShop().ymd);
  f.event.replaceChildren(
    h("option", { value: "" }, upcoming.length ? "選んでください" : "現在受付中のイベントはありません"),
    ...upcoming.map((ev) => h("option", { value: eventLabel(ev) }, eventLabel(ev))),
  );

  // 用件に合わせて、出す欄・必須の欄・ボタンの文字を変える
  const sync = () => {
    const type = f.type.value;
    for (const group of form.querySelectorAll("[data-for]")) {
      const on = group.dataset.for.split(" ").includes(type);
      group.hidden = !on;
      for (const el of group.querySelectorAll("input, select, textarea")) el.disabled = !on;
    }
    f.message.required = type === "other";
    messageLabel.textContent = TYPES[type].message;
    form.querySelector("#f-message-req").hidden = type !== "other";
    submit.textContent = TYPES[type].submit;
  };

  const prefill = (type, title) => {
    if (!TYPES[type]) return;
    form.querySelector(`input[name="type"][value="${type}"]`).checked = true;
    sync();
    const target = type === "event" ? f.event : type === "hold" ? f.book : null;
    if (target && title) {
      target.value = title;
      target.classList.remove("is-prefilled");
      void target.offsetWidth; // アニメーションをもう一度動かすため
      target.classList.add("is-prefilled");
    }
  };

  form.addEventListener("change", (e) => e.target.name === "type" && sync());
  sync();

  // URL の ?type=…&title=… と、ページ内の「取り置く」「予約する」ボタン
  const params = new URLSearchParams(location.search);
  prefill(params.get("type"), params.get("title"));
  document.addEventListener("click", (e) => {
    const link = e.target.closest("[data-reserve-type]");
    if (!link) return;
    prefill(link.dataset.reserveType, link.dataset.reserveTitle);
    setTimeout(() => f.name.focus({ preventScroll: true }), 0);
  });

  const required = () => [...form.querySelectorAll("[required]")].filter((el) => !el.disabled);
  form.addEventListener("focusout", (e) => {
    if (e.target.required && e.target.value) checkField(e.target);
  });

  if (contact.formEndpoint) form.querySelector(".mk-form__how").textContent = "送信すると、お店に届きます。";

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    alertBox.hidden = true;
    const invalid = required().filter((input) => !checkField(input));
    if (invalid.length) return invalid[0].focus();

    const type = f.type.value;
    const what = type === "hold" ? f.book.value : type === "event" ? `${f.event.value}（${f.seats.value}）` : "";

    if (!contact.formEndpoint) {
      const subject = `【${TYPES[type].name}】${what}`.trim();
      const body = [`お名前：${f.name.value}`, `メール：${f.email.value}`, what ? `ご希望：${what}` : null, "", f.message.value].filter((l) => l !== null).join("\n");
      location.href = `mailto:${shop.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      return;
    }

    submit.disabled = true;
    try {
      const res = await fetch(contact.formEndpoint, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`送信に失敗しました (${res.status})`);
      receipt.querySelector(".mk-receipt__summary").textContent = `${TYPES[type].name}${what ? `：${what}` : ""}`;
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

  receipt.querySelector(".mk-receipt__again")?.addEventListener("click", () => {
    form.reset();
    sync();
    receipt.hidden = true;
    form.hidden = false;
    f.name.focus();
  });
}

const form = document.querySelector("form.mk-form");
if (form) setup(form).catch((err) => console.error(err));

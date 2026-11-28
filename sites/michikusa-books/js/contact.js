/**
 * 取り置き・お問い合わせフォーム（contact.html の <form class="mk-form">）
 *
 * 静的サイトなので、送信先は data/contact.json で切り替える。
 *   - formEndpoint が空  → 送信ボタンでメールアプリが開き、入力内容が本文に入る（mailto）
 *   - formEndpoint にURL → そのURLへ送信し、届いたことを確かめてから「受け付けました」を出す
 *                          （Formspree などのフォームサービス。_gotcha はいたずら送信よけ）
 * URL の ?type=hold|event|other&title=… で、種類と書名・イベント名を最初から入れておける。
 *
 * 入力エラーは、その欄に aria-invalid と説明文（aria-describedby）を付けて、最初の欄へ移動する。
 * 入力された文字は value / textContent でしか扱わない（HTML として解釈させない）。
 */
import { loadJSON } from "../../../shared/js/lib/data.js";

const TYPES = { hold: "本の取り置き", event: "イベント予約", other: "その他のお問い合わせ" };
const MESSAGES = {
  valueMissing: "入力してください。",
  typeMismatch: "メールアドレスの形（例：name@example.com）で入力してください。",
};

/** 1つの欄を調べ、エラーがあれば説明を出す。正しければ true */
function checkField(input) {
  const error = document.getElementById(`${input.id}-error`);
  const ok = input.checkValidity();
  if (ok) {
    input.removeAttribute("aria-invalid");
    if (error) error.textContent = "";
  } else {
    input.setAttribute("aria-invalid", "true");
    if (error) error.textContent = input.validity.valueMissing ? MESSAGES.valueMissing : MESSAGES.typeMismatch;
  }
  return ok;
}

async function setup(form) {
  const [contact, shop] = await Promise.all([loadJSON("data/contact.json"), loadJSON("data/shop.json")]);
  const params = new URLSearchParams(location.search);
  const f = form.elements;
  const alertBox = document.getElementById("form-alert");
  const receipt = document.getElementById("form-receipt");

  form.noValidate = true; // ブラウザ標準の吹き出しの代わりに、欄の下に説明を出す

  // 種類と書名・イベント名を URL から入れておく
  const type = params.get("type");
  if (TYPES[type]) form.querySelector(`input[name="type"][value="${type}"]`).checked = true;
  if (params.get("title")) f.title.value = params.get("title");

  // 種類に合わせて「書名」「イベント名」のラベルを変える
  const label = document.getElementById("title-label");
  const sync = () => {
    const t = f.type.value;
    label.textContent = t === "event" ? "イベント名" : t === "hold" ? "書名（わかる範囲で）" : "件名";
  };
  form.addEventListener("change", sync);
  sync();

  const required = [f.name, f.email];
  for (const input of required) input.addEventListener("blur", () => input.value && checkField(input));

  const how = form.querySelector(".mk-form__how");
  if (contact.formEndpoint) how.textContent = "送信すると、お店に届きます。";

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    alertBox.hidden = true;
    const invalid = required.filter((input) => !checkField(input));
    if (invalid.length) return invalid[0].focus();

    if (!contact.formEndpoint) {
      const subject = `【${TYPES[f.type.value]}】${f.title.value}`.trim();
      const body = [`お名前：${f.name.value}`, `メール：${f.email.value}`, `${label.textContent}：${f.title.value}`, "", f.message.value].join("\n");
      location.href = `mailto:${shop.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      return;
    }

    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const res = await fetch(contact.formEndpoint, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`送信に失敗しました (${res.status})`);
      form.hidden = true;
      receipt.hidden = false;
      receipt.querySelector("h2").focus();
    } catch (err) {
      console.error(err);
      alertBox.hidden = false;
      alertBox.focus();
    } finally {
      button.disabled = false;
    }
  });
}

const form = document.querySelector("form.mk-form");
if (form) setup(form).catch((err) => console.error(err));

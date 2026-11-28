/**
 * 取り置き・お問い合わせフォーム（contact.html の <form class="mk-form">）
 *
 * 静的サイトなので、送信先は data/contact.json で切り替える。
 *   - formEndpoint が空  → 送信ボタンでメールアプリが開き、入力内容が本文に入る（mailto）
 *   - formEndpoint にURL → そのURLへ普通に送信する（Formspree などのフォームサービス）
 * URL の ?type=hold|event|other&title=… で、種類と書名・イベント名を最初から入れておける。
 */
import { loadJSON } from "../../../shared/js/lib/data.js";

const TYPES = { hold: "本の取り置き", event: "イベント予約", other: "その他のお問い合わせ" };

async function setup(form) {
  const contact = await loadJSON("data/contact.json");
  const params = new URLSearchParams(location.search);

  // 種類と書名・イベント名を URL から入れておく
  const type = TYPES[params.get("type")] ? params.get("type") : null;
  if (type) form.querySelector(`input[name="type"][value="${type}"]`).checked = true;
  if (params.get("title")) form.elements.title.value = params.get("title");

  // 種類に合わせて「書名」「イベント名」のラベルを変える
  const label = form.querySelector("#title-label");
  const sync = () => {
    const t = form.elements.type.value;
    label.textContent = t === "event" ? "イベント名" : t === "hold" ? "書名（わかる範囲で）" : "件名";
  };
  form.addEventListener("change", sync);
  sync();

  if (contact.formEndpoint) {
    form.action = contact.formEndpoint;
    form.method = "post";
    form.removeAttribute("enctype");
    form.querySelector(".mk-form__how").textContent = "送信すると、お店に届きます。";
    return;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const f = form.elements;
    const subject = `【${TYPES[f.type.value]}】${f.title.value || ""}`.trim();
    const body = [
      `お名前：${f.name.value}`,
      `メール：${f.email.value}`,
      `${label.textContent}：${f.title.value}`,
      "",
      f.message.value,
    ].join("\n");
    location.href = `mailto:${contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
}

const form = document.querySelector("form.mk-form");
if (form) setup(form).catch((err) => console.error(err));

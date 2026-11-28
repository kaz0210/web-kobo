/**
 * 要素を作る小さなヘルパー。
 * 文字は必ず textContent で入れるので、データに < や & があっても安全です。
 *
 *   h("a", { href: "/", class: "logo" }, "トップ")
 */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    el.setAttribute(key, value === true ? "" : String(value));
  }
  for (const child of children.flat()) {
    if (child === undefined || child === null || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return el;
}

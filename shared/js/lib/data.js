/**
 * データ読み込みの共通処理。
 *
 * サイトのデータ（data/*.json）は「サイトのルート」からの相対パスで指定します。
 * サイトのルートは各ページの <meta name="site-root" content="./"> で決めます。
 * （サブフォルダのページなら content="../" のようにする）
 */

/** サイトのルートURL（末尾は /） */
export function siteRoot() {
  const meta = document.querySelector('meta[name="site-root"]');
  return new URL(meta?.content || "./", document.baseURI);
}

/** サイトのルートからの相対パスを、絶対URLにする */
export function siteUrl(path) {
  return new URL(path, siteRoot());
}

const cache = new Map();

/** JSONを読み込む（同じファイルは1回だけ取りに行く） */
export function loadJSON(path) {
  const url = siteUrl(path).href;
  if (!cache.has(url)) {
    cache.set(
      url,
      fetch(url).then((res) => {
        if (!res.ok) throw new Error(`${path} を読み込めませんでした (${res.status})`);
        return res.json();
      }),
    );
  }
  return cache.get(url);
}

/** サイト全体の設定（サイト名・メニューなど） */
export function loadSite() {
  return loadJSON("data/site.json");
}

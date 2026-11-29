# 共通部品の一覧

すべて `shared/` にあり、ページで `shared/css/shared.css` と `shared/js/site.js` を読み込めば使えます。
考え方は [design-principles.md](design-principles.md) を見てください。

## JavaScript で組み立てる部品（データは JSON）

| 部品 | 書き方 | データの形 | 用途 |
| --- | --- | --- | --- |
| サイトヘッダー | `<site-header>` | `data/site.json` の `name` `nameSub?` `nav` | サイト名・メニュー・「本文へ移動」リンク。メニューが5つ以上なら狭い画面で「メニュー」ボタンにたたむ。`#` 付きのページ内リンクには「今いるページ」の印を付けない |
| サイトフッター | `<site-footer>` | `data/site.json` の `name` `footerNote` | コピーライト |
| お知らせ帯 | `<notice-bar src="data/notices.json">` | `[{ level, text, url?, linkText?, label?, until? }]` | 最上部の最重要情報。空なら消える |
| アイコン付きカードグリッド | `<link-grid src="data/shortcuts.json">` | `[{ icon?, label, desc?, href }]` | よく使うメニューへの入口 |
| カード一覧 | `<card-list src="…" limit="3" variant="ruled">` | `[{ date?, title, body?, url?, mark? }]` | お知らせ・メニュー・実績など |
| タブ切り替え | `<tab-panels label="…">` ＋ 中に `<section data-tab="名前">` | （HTMLに直接書く） | 種類・フロア・学年などの切り替え |

- `notice-bar` に `time-zone="Asia/Tokyo"` を付けると、期限 `until` をその地域の日付で判定する（省略すると見ている人の端末の日付）。1分ごとに確かめ直す
- `notice-bar` の `level` は `important`（重要）/ `warning`（注意）/ `info`（お知らせ）
- `card-list` の `variant="ruled"` は影の代わりに罫線で区切る版。`mark` は 1〜3 で付箋のような色の目印

## CSS だけの部品・レイアウト

| 名前 | 書き方 | 用途 |
| --- | --- | --- |
| 要点パネル | `<dl class="key-facts"><div><dt>営業時間</dt><dd>8:00〜18:00</dd></div>…</dl>` | いつも聞かれることをヒーローの中に |
| ボタン | `class="button"` / `class="button button--outline"` | 高さ 44px 以上 |
| ヒーロー | `<section class="hero">` ＋ `.hero__lead` `.hero__actions` | ページ冒頭 |
| グリッド | `class="grid"` / `class="grid grid--ruled"` | 自動で折り返す並び / 罫線で区切る並び |
| 方眼の背景 | `class="surface--graph"` | 誌面・ノート風の背景 |
| 色の目印 | `class="mark mark--1"`（1〜3） | 上に付箋のような色の帯 |
| 読み上げ専用 | `class="visually-hidden"` | 見た目は隠すが読み上げる見出しなど |

## アイコン（`shared/js/lib/icons.js`）

`clock` `calendar` `map-pin` `info` `alert` `list` `book` `phone` `ticket` `person` `mail` `cup` `news` `question` `arrow`

アイコンは飾りとして扱い（読み上げない）、意味は必ず隣の文字で伝えます。増やすときは `icons.js` の `ICONS` に1行足します。

## 営業時間の計算（`shared/js/lib/hours.js`）

お店のサイトで使い回す、計算だけの道具です（画面には何も出しません）。各サイトの `data/hours.json`（通常の時間・ラストオーダー・定休日・祝日・臨時変更）から、

- `scheduleFor(日付, data)` … その日の営業時間か休みか
- `stateAt(分, その日の予定)` … 開店前 / 営業中 / ラストオーダー後 / 営業終了 / 休み
- `nextOpenDay` `upcomingExceptions` `formatDate` `everyMinute` など

を計算します。お店の地域の時間（既定は日本時間）で判定し、URL に `?now=2026-12-03T16:30` を付けるとその日時として確かめられます。
使っているサイト：`king-burger`（`michikusa-books` は同じ考え方の計算を自分のフォルダに持っています）。

# web-kobo（Webサイト工房）

いろいろな Web サイトをくり返し作るための作業場です。
ビルド不要の静的サイト（HTML / CSS / 少しの JavaScript）で、GitHub Pages にそのまま公開できます。

どのサイトも **「迷わせない・ストレスがない・必然性がある」** を目指して作ります。
考え方とルールは [docs/design-principles.md](docs/design-principles.md)、使える部品は [docs/components.md](docs/components.md) にまとめています。

## フォルダ構成

```
web-kobo/
├─ docs/
│  ├─ design-principles.md … デザイン指針（最初に読む）
│  └─ components.md        … 共通部品の一覧と書き方
├─ shared/                 … 全サイト共通（ここを変えると全サイトに影響）
│  ├─ css/
│  │  ├─ shared.css        … 共通CSSの入口（ページはこれだけ読む）
│  │  ├─ tokens.css        … 色・文字・余白などの「値」（デザイントークン）
│  │  ├─ base.css          … タグそのものの見た目
│  │  ├─ layout.css        … 骨組み（.container / .section / .grid など）
│  │  └─ components.css    … 部品の見た目（ボタン・カード・ヘッダーなど）
│  └─ js/
│     ├─ site.js           … 共通JSの入口（ページはこれだけ読む）
│     ├─ components/       … 共通部品（1部品 = 1ファイル）
│     │  ├─ site-header.js … <site-header> サイト名とメニュー
│     │  ├─ site-footer.js … <site-footer> コピーライト
│     │  ├─ card-list.js   … <card-list>  JSONからカードを並べる
│     │  ├─ notice-bar.js  … <notice-bar> 最上部のお知らせ帯
│     │  ├─ link-grid.js   … <link-grid>  アイコン付きカードグリッド
│     │  └─ tab-panels.js  … <tab-panels> タブ切り替え
│     └─ lib/              … 部品が使う小さな道具（データ読み込み・アイコン・営業時間の計算など）
├─ templates/
│  └─ basic/               … 新しいサイトのひな形
├─ sites/
│  ├─ sample/              … 動作確認用のサンプルサイト
│  ├─ michikusa-books/     … みちくさ書店（本屋）
│  └─ king-burger/         … キングバーガー（ハンバーガー店・架空）
├─ scripts/
│  ├─ new-site.mjs         … テンプレートから新しいサイトを作る
│  ├─ shared-usage.mjs     … 共通部品がどのサイトで使われているか調べる
│  ├─ check-contrast.mjs   … 色の読みやすさ（WCAG 2.2 AA）を調べる
│  └─ build-pages.mjs      … 公開用ファイルを _site/ にまとめる
└─ .github/workflows/pages.yml … main に push すると GitHub Pages に公開
```

### 1つのサイトの中身

```
sites/<サイト名>/
├─ index.html, about.html … ページ（文章と並び順だけを書く）
├─ css/site.css           … このサイトだけの見た目（まず共通トークンを上書き）
├─ js/main.js             … このサイトだけの動き
└─ data/
   ├─ site.json           … サイト名・メニュー・フッターの一言
   ├─ notices.json        … 最上部のお知らせ帯（無い日は [] にする）
   ├─ shortcuts.json      … よく使うメニュー（アイコン付きカード）
   └─ news.json など       … くり返し出てくる一覧のデータ
```

**ページ・部品・データを分ける**のが基本ルールです。

| 直したいもの | 触る場所 |
| --- | --- |
| 文章・ページの並び | `sites/<サイト名>/*.html` |
| お知らせ・メニューなどの一覧 | `sites/<サイト名>/data/*.json` |
| 臨時のお知らせ（休業・締切など） | `sites/<サイト名>/data/notices.json` |
| そのサイトの色や文字 | `sites/<サイト名>/css/site.css` の `:root`（変えたら `check-contrast` を実行） |
| 全サイト共通の部品や初期値 | `shared/`（先に影響範囲を確認） |

## 使い方

必要なもの：Node.js（18以上）と、プレビュー用に Python 3（どちらも追加インストールのパッケージは不要）。

### 新しいサイトを作る

```sh
node scripts/new-site.mjs cafe-hinata "カフェひなた"
```

`templates/basic/` が `sites/cafe-hinata/` にコピーされ、サイト名が「カフェひなた」に置き換わります。
フォルダ名は URL の一部になるので、半角英小文字・数字・ハイフンにしてください。

手でやる場合は、`templates/basic/` を `sites/<サイト名>/` にコピーして、中の「新しいサイト」という文字を書き換えるだけです。

### 手元で見る

JSON を読み込むため、ファイルを直接ダブルクリックでは開けません。リポジトリの一番上で簡易サーバーを起動します。

```sh
python3 -m http.server 8000
```

ブラウザで http://localhost:8000/sites/sample/ を開きます。

### 色を変えたら

```sh
node scripts/check-contrast.mjs          # 全サイト
node scripts/check-contrast.mjs sample   # サイト名で絞り込み
```

文字と背景の組み合わせが WCAG 2.2 AA（文字 4.5:1、線や枠 3:1）を満たしているかを表示します。
公開時（`build-pages.mjs`）にも自動で確認され、足りないと公開が止まります。

### 共通部品を変える前に

```sh
node scripts/shared-usage.mjs            # 全体
node scripts/shared-usage.mjs card-list  # 部品名で絞り込み
```

どのサイト（とテンプレート）がその部品を使っているかが表示されます。

### 共通部品を増やす

1. `shared/js/components/<部品名>.js` を作る（既存の `card-list.js` が見本。部品名にはハイフンを1つ以上入れる）
2. 見た目は `shared/css/components.css` に追記する
3. `shared/js/site.js` に `import` を1行足す
4. ページで `<部品名></部品名>` と書けば使える

## 公開（GitHub Pages）

1. 初回だけ、GitHub のリポジトリで **Settings → Pages → Build and deployment → Source** を **GitHub Actions** にする
2. 以降は `main` に push（または PR をマージ）するたびに自動で公開される

公開URL：`https://kaz0210.github.io/web-kobo/`（サイト一覧）、各サイトは `https://kaz0210.github.io/web-kobo/sites/<サイト名>/`

公開前に手元で確かめたいときは `node scripts/build-pages.mjs` を実行すると `_site/` ができます（JSON の書き間違いと色のコントラスト不足もここで見つかります）。

> 無料プランで公開できるのは、公開（public）リポジトリのときだけです。非公開にすると Pages は使えなくなります。

## この構成にした理由と、今後

- まずはビルド不要にして、HTML を開けばすぐ直せるようにしています。
- ヘッダーなどの共通部品は JavaScript（Web Components）で組み立てています。JavaScript が無効だとヘッダーが出ない、検索エンジン向けには不利、という弱点があります。
- ページ数が増えて共通部品を HTML の段階で埋め込みたくなったら、Astro などの静的サイトジェネレーターに移行します。トークン（CSS変数）とデータ（JSON）はそのまま持っていけるように分けてあります。

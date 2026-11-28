# web-kobo（Webサイト工房）

いろいろな Web サイトをくり返し作るための作業場です。
ビルド不要の静的サイト（HTML / CSS / 少しの JavaScript）で、GitHub Pages にそのまま公開できます。

## フォルダ構成

```
web-kobo/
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
│     │  └─ card-list.js   … <card-list>  JSONからカードを並べる
│     └─ lib/              … 部品が使う小さな道具（データ読み込みなど）
├─ templates/
│  └─ basic/               … 新しいサイトのひな形
├─ sites/
│  └─ sample/              … 動作確認用のサンプルサイト
├─ scripts/
│  ├─ new-site.mjs         … テンプレートから新しいサイトを作る
│  ├─ shared-usage.mjs     … 共通部品がどのサイトで使われているか調べる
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
   └─ news.json など       … くり返し出てくる一覧のデータ
```

**ページ・部品・データを分ける**のが基本ルールです。

| 直したいもの | 触る場所 |
| --- | --- |
| 文章・ページの並び | `sites/<サイト名>/*.html` |
| お知らせ・メニューなどの一覧 | `sites/<サイト名>/data/*.json` |
| そのサイトの色や文字 | `sites/<サイト名>/css/site.css` の `:root` |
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

公開前に手元で確かめたいときは `node scripts/build-pages.mjs` を実行すると `_site/` ができます（JSON の書き間違いもここで見つかります）。

> 無料プランで公開できるのは、公開（public）リポジトリのときだけです。非公開にすると Pages は使えなくなります。

## この構成にした理由と、今後

- まずはビルド不要にして、HTML を開けばすぐ直せるようにしています。
- ヘッダーなどの共通部品は JavaScript（Web Components）で組み立てています。JavaScript が無効だとヘッダーが出ない、検索エンジン向けには不利、という弱点があります。
- ページ数が増えて共通部品を HTML の段階で埋め込みたくなったら、Astro などの静的サイトジェネレーターに移行します。トークン（CSS変数）とデータ（JSON）はそのまま持っていけるように分けてあります。

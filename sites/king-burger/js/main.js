// キングバーガーだけの JavaScript。
// 共通部品（ヘッダー・フッター・お知らせ帯・タブ）は shared/js/site.js が読み込む。
// ここではこのサイト専用の部品を読み込む（1部品 = 1ファイル）。
// 営業時間の計算は共通の道具 shared/js/lib/hours.js を使う。
import "./shop-info.js"; // お店の基本情報の反映・コピーボタン・構造化データ（data/shop.json）
import "./shop-status.js"; // <shop-status> 最上部の本日の営業状況（data/hours.json）
import "./hours-list.js"; // <hours-list>  営業案内の罫線リスト（data/hours.json）
import "./menu.js"; // <menu-board> <menu-special> メニュー表・今月の限定（data/menu.json）
import "./faq.js"; // <faq-list> よくある質問（data/faq.json）
import "./order.js"; // テイクアウト予約フォーム（data/menu.json・data/hours.json・data/contact.json）

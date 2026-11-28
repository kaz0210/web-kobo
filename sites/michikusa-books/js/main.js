// みちくさ書店だけの JavaScript。
// 共通部品（ヘッダー・フッター・お知らせ帯など）は shared/js/site.js が読み込む。
// ここではこのサイト専用の部品を読み込む（1部品 = 1ファイル）。
import "./shop-info.js"; // お店の基本情報の反映・コピーボタン・構造化データ（data/shop.json）
import "./shop-status.js"; // <shop-status> 最上部の本日の営業状況（data/hours.json）
import "./hours-list.js"; // <hours-list>  営業案内の罫線リストと臨時変更（data/hours.json）
import "./books.js"; // <book-pick> <book-shelves> 今週の1冊・テーマ棚（data/books.json）
import "./events.js"; // <event-list>  イベント（data/events.json）
import "./contact.js"; // 取り置き・予約フォーム（data/contact.json）

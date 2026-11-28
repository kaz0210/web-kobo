// みちくさ書店だけの JavaScript。
// 共通部品（ヘッダー・フッター・お知らせ帯など）は shared/js/site.js が読み込む。
// ここではこのサイト専用の部品を読み込む（1部品 = 1ファイル）。
import "./shop-info.js"; // お店の基本情報の反映と、検索エンジン向けの構造化データ（data/shop.json）
import "./shop-status.js"; // <shop-status> 本日の営業状況（data/hours.json）
import "./week-hours.js"; // <week-hours>  この先7日間の営業時間（data/hours.json）
import "./books.js"; // <book-pick> <book-shelves> 今週の1冊・テーマ棚（data/books.json）
import "./events.js"; // <event-list>  イベント（data/events.json）
import "./contact.js"; // 問い合わせフォーム（data/contact.json）

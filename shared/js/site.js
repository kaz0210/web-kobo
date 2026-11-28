/**
 * 共通JSの入口。各ページは最後にこの1ファイルだけ読み込めばよい。
 *   <script type="module" src="../../shared/js/site.js"></script>
 *
 * 新しい共通部品を作ったら、ここに import を1行足す。
 */
import "./components/site-header.js";
import "./components/site-footer.js";
import "./components/card-list.js";
import "./components/notice-bar.js";
import "./components/link-grid.js";
import "./components/tab-panels.js";

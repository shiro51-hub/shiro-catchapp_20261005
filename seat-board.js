// ===== 【座席ボード・データ管理・32号船自動連携】seat-board.js =====
const BOAT_LIST = ["31号船", "32号船", "27号船", "25号船", "智丸"];
const PRESET_FISH = ["カワハギ", "アジ", "アマダイ", "スミイカ", "カサゴ", "マゴチ", "乗合", "不明"];
const STORE_KEY = "yamashitamaru_seat_flow_v18";
const SHARED_32 = "yamashitamaru_seat_32_export";

let draftBoats = [];
let uidCounter = 1;
let lastOcrImageDataUrl = null;
let undoStack = [];
let redoStack = [];
let shopLongPressTimer = null;
let shopLongPressFired = false;
let _pendingScrollTarget = null;
// 画面内の説明文章・ヘッダー拡大・メニューボタン2段表示・細文字統一・店取り色調統一・31号船タブ背景＆縁取り統一・スイッチ色変更・自動振り分け二重枠線・予約一覧2段高さ＆左端人数バッジ・カスタム確認ダイアログ・プライバシー○×表示・荷物モード最前列固定帯・複数枠ボタンカプセル深緑2段デザイン・予約一覧レイアウト強化・最下部切替バーデザインのスタイルを自動注入
(function injectEnhancedReadabilityStyles() {
  if (typeof document === "undefined") return;
  const applyStyles = () => {
    if (document.getElementById("yamashitamaruReadabilityStyle")) return;
    const style = document.createElement("style");
    style.id = "yamashitamaruReadabilityStyle";
    style.textContent = `
      /* ヘッダータイトル「山下丸 座席管理」の拡大＆細字統一 */
      header h1,
      .header-title,
      .app-title,
      #appTitle,
      .h-title-gold {
        font-size: 24px !important;
        font-weight: 400 !important;
        letter-spacing: 0.03em !important;
      }

      /* 上部メニュー全体の細文字化 */
      #staffHeaderBtns,
      #staffHeaderBtns button,
      #staffModeBar,
      #staffModeBar button,
      #boatTabs,
      #boatTabs .tab,
      #boatTabs .tab span,
      .menu-toggle-btn {
        font-weight: 400 !important;
      }

/* ヘッダー1段目・2段目の動的レイアウト：閉時はタイトル横へ、開時は2段目に4ボタン横一列・薄枠・フォント15.5px統一 */
      header .h-top,
      #staffHeaderBtns {
        box-sizing: border-box !important;
        width: 100% !important;
        padding-left: 0 !important;
        padding-right: 0 !important;
        margin-left: 0 !important;
        margin-right: 0 !important;
      }
      #staffHeaderBtns {
        display: flex !important;
        align-items: center !important;
        justify-content: flex-start !important;
        gap: 6px !important;
      }
      #staffHeaderBtns button {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 4px !important;
        min-width: 0 !important;
        min-height: 38px !important;
        padding: 6px 6px !important;
        font-size: 15.5px !important;
        line-height: 1.1 !important;
        font-weight: 400 !important;
        border-radius: 999px !important;
        background: rgba(15, 23, 42, 0.85) !important;
        color: #e2e8f0 !important;
        border: 1px solid rgba(148, 163, 184, 0.55) !important;
        box-shadow: none !important;
        white-space: nowrap !important;
        box-sizing: border-box !important;
      }
      /* 「設定」ボタン：右半分（SEATの真上）に配置し、縁・背景なしで右寄せ（カレンダーの下あたり）＋文字拡大 */
      #staffHeaderBtns button[onclick*="setupModal"] {
        flex: 2 1 0 !important;
        justify-content: flex-end !important;
        width: auto !important;
        min-width: 0 !important;
        padding: 6px 10px 6px 8px !important;
        font-size: 19px !important;
        background: transparent !important;
        color: #f1f5f9 !important;
        border: none !important;
      }
      /* 「戻る」「進む」ボタン：左半分（荷物の真上）に均等割り振り（枠線あり） */
      #undoBtn,
      #redoBtn {
        flex: 1 1 0 !important;
        width: auto !important;
        font-size: 15.5px !important;
      }
      #undoBtn:disabled,
      #redoBtn:disabled {
        opacity: 0.62 !important;
        background: rgba(15, 23, 42, 0.72) !important;
        color: #94a3b8 !important;
        border: 1px solid rgba(148, 163, 184, 0.45) !important;
      }
      #undoBtn:not(:disabled),
      #redoBtn:not(:disabled) {
        opacity: 1 !important;
        background: rgba(15, 23, 42, 0.85) !important;
        color: #e2e8f0 !important;
        border: 1px solid rgba(148, 163, 184, 0.75) !important;
      }
      /* 右上「Privacy ON / OFF」2段ボタン（最下部のPrivacyボタンと背景・枠線・ON時の薄黄色を完全統一） */
      #menuToggleBtn,
      .menu-toggle-btn,
      #staffHeaderBtns #menuToggleBtn {
        display: inline-flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 1px !important;
        flex: 0 0 78px !important;
        width: 78px !important;
        min-width: 78px !important;
        max-width: 78px !important;
        padding: 4px 6px !important;
        min-height: 38px !important;
        border-radius: 9px !important;
        background: #1e293b !important;
        color: #cbd5e1 !important;
        border: 1.5px solid #64748b !important;
        line-height: 1.1 !important;
        font-weight: 400 !important;
        box-shadow: none !important;
        box-sizing: border-box !important;
        flex-shrink: 0 !important;
      }
      #menuToggleBtn .qp-label,
      #staffHeaderBtns #menuToggleBtn .qp-label {
        font-size: 11.5px !important;
        font-weight: 400 !important;
        letter-spacing: 0.02em !important;
        color: #cbd5e1 !important;
        line-height: 1.1 !important;
        white-space: nowrap !important;
      }
      #menuToggleBtn .qp-state,
      #staffHeaderBtns #menuToggleBtn .qp-state {
        font-size: 13.5px !important;
        font-weight: 400 !important;
        letter-spacing: 0.06em !important;
        color: #f8fafc !important;
        line-height: 1.1 !important;
        white-space: nowrap !important;
      }
      #menuToggleBtn.is-on .qp-state,
      #staffHeaderBtns #menuToggleBtn.is-on .qp-state {
        color: #fef08a !important;
      }     

/* 画面最下部「予約一覧へ （釣り物）」（濃い青）と「座席管理へ （釣り物）」（薄めの黄色枠）の切替ボタン */
      #quickGuestBtn,
      .quick-guest-btn {
        background: #0c1e3e !important;
        border: 2px solid #2563eb !important;
        color: #ffffff !important;
        box-shadow: 0 6px 18px rgba(2, 6, 23, 0.72) !important;
      }
      #quickGuestBtn.is-open,
      .quick-guest-btn.is-open {
        background: #0c1e3e !important;
        border: 2px solid #fef08a !important;
        color: #ffffff !important;
        box-shadow: 0 6px 18px rgba(2, 6, 23, 0.72) !important;
      }
      #quickGuestBtn .qg-row-top {
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 9px !important;
        width: 100% !important;
      }
      #quickGuestBtn .qg-nav-ico {
        width: 23px !important;
        height: 23px !important;
        flex-shrink: 0 !important;
        color: #93c5fd !important;
      }
      #quickGuestBtn.is-open .qg-nav-ico {
        color: #fef08a !important;
      }
      #quickGuestBtn .qg-main-label {
        font-size: 21px !important;
        font-weight: 400 !important;
        letter-spacing: 0.08em !important;
        color: #ffffff !important;
        line-height: 1.2 !important;
      }
      #quickGuestBtn .qg-fish-paren {
        font-size: 14.5px !important;
        font-weight: 400 !important;
        letter-spacing: 0.02em !important;
        color: #cbd5e1 !important;
        line-height: 1.2 !important;
        margin-left: -3px !important;
      }
      #quickGuestToggleState {
        display: none !important;
      }

      /* 最下部固定バー右脇の「Privacy ON / OFF」長方形ボタン */
      #quickPrivacyBtn,
      .quick-privacy-btn {
        flex: 0 0 84px !important;
        width: 84px !important;
        min-height: 54px !important;
        padding: 5px 6px !important;
        border-radius: 9px !important;
        background: #1e293b !important;
        border: 1.5px solid #64748b !important;
        color: #cbd5e1 !important;
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 1px !important;
        line-height: 1.15 !important;
        box-sizing: border-box !important;
        flex-shrink: 0 !important;
      }
      #quickPrivacyBtn .qp-label {
        font-size: 13.5px !important;
        font-weight: 400 !important;
        letter-spacing: 0.02em !important;
        color: #cbd5e1 !important;
      }
      #quickPrivacyBtn .qp-state {
        font-size: 16.5px !important;
        font-weight: 400 !important;
        letter-spacing: 0.06em !important;
        color: #f8fafc !important;
      }
/* Privacy ON（○/×プライバシーモード中）：縁はグレーのまま統一し、「ON」の文字色だけを薄黄色でさりげなく表示 */
      #quickPrivacyBtn.is-on .qp-state,
      .quick-privacy-btn.is-on .qp-state {
        color: #fef08a !important;
      }

      /* 荷物スイッチ（.bag-btn.on）の配色・縁取り太さ・四角マークに合わせた最上部固定表示 */
      #bagFixedTopBanner,
      .bag-mode-fixed-top-banner {
        position: fixed !important;
        top: 6px !important;
        left: 10px !important;
        right: 10px !important;
        z-index: 9990 !important;
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 2px !important;
        padding: 9px 14px !important;
        border-radius: 12px !important;
        background: var(--bag, #0c4a6e) !important;
        border: 2.5px solid var(--bag-bd, #38bdf8) !important;
        box-shadow: 0 8px 22px rgba(2, 6, 23, 0.78) !important;
        color: #ffffff !important;
        cursor: pointer !important;
        text-align: center !important;
        line-height: 1.28 !important;
      }
      .bag-mode-fixed-line1 {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 6px !important;
        font-size: 18px !important;
        font-weight: 400 !important;
        color: #ffffff !important;
        letter-spacing: 0.03em !important;
      }
      .bag-mode-sq-mark {
        color: var(--bag-tx, #7dd3fc) !important;
        font-size: 17px !important;
        font-weight: 400 !important;
        line-height: 1 !important;
      }
      .bag-mode-label-white {
        color: #ffffff !important;
        font-weight: 400 !important;
      }
      .bag-mode-on-chars {
        color: #fde047 !important;
        font-weight: 400 !important;
      }
      .bag-mode-fixed-line2 {
        font-size: 13.5px !important;
        font-weight: 400 !important;
        color: #94a3b8 !important;
        letter-spacing: 0.02em !important;
      }

      /* 各船詳細画面の大きめ「座席 ＋ / −」ボタン */
      .seat-edit-toggle-large {
        display: flex !important;
        align-items: baseline !important;
        justify-content: center !important;
        flex-wrap: wrap !important;
        gap: 2px !important;
        width: 100% !important;
        padding: 13px 16px !important;
        font-size: 20px !important;
        font-weight: 400 !important;
        letter-spacing: 0.03em !important;
        border-radius: 12px !important;
        background: rgba(15, 23, 42, 0.88) !important;
        color: #f8fafc !important;
        border: 1.5px solid rgba(148, 163, 184, 0.55) !important;
        cursor: pointer !important;
      }
      .seat-edit-toggle-large .seat-edit-main-label {
        font-size: 20px !important;
        font-weight: 400 !important;
        color: #f8fafc !important;
      }
      .seat-edit-toggle-large .seat-edit-sub-note {
        font-size: 15.5px !important;
        font-weight: 400 !important;
        color: #93c5fd !important;
      }
      .seat-edit-toggle-large.is-deficit-pulse .seat-edit-sub-note {
        color: #fecaca !important;
      }
      .seat-edit-toggle-large.on {
        background: #1e3a8a !important;
        color: #ffffff !important;
        border: 2px solid #facc15 !important;
      }

      /* 各船詳細画面の3ボタン横並び（座席 ＋/− ｜ ⇄ 席交換 ｜ 画像共有） */
      .detail-action-row {
        display: grid !important;
        grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
        gap: 6px !important;
        margin-bottom: 10px !important;
        width: 100% !important;
      }
      .detail-action-btn {
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 2px !important;
        min-height: 52px !important;
        padding: 7px 4px !important;
        border-radius: 11px !important;
        background: rgba(15, 23, 42, 0.88) !important;
        color: #f8fafc !important;
        border: 1.5px solid rgba(148, 163, 184, 0.55) !important;
        font-size: 16px !important;
        font-weight: 400 !important;
        line-height: 1.2 !important;
        white-space: nowrap !important;
        cursor: pointer !important;
      }
      .detail-action-btn .da-main {
        font-size: 16px !important;
        font-weight: 400 !important;
        color: #f8fafc !important;
      }
      .detail-action-btn .da-sub {
        font-size: 11.5px !important;
        font-weight: 400 !important;
        color: #93c5fd !important;
        line-height: 1.15 !important;
      }
      .detail-action-btn.is-deficit-pulse {
        border: 2px solid #f87171 !important;
        box-shadow: 0 0 10px rgba(248, 113, 113, 0.55) !important;
      }
      .detail-action-btn.is-deficit-pulse .da-sub {
        color: #fecaca !important;
      }
      .detail-action-btn.is-swap-btn {
        border-color: rgba(250, 204, 21, 0.65) !important;
      }
      .detail-action-btn.is-share-btn {
        border-color: rgba(52, 211, 153, 0.65) !important;
      }
      .seat-swap-banner {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 10px !important;
        background: #172554 !important;
        border: 2px solid #facc15 !important;
        border-radius: 14px !important;
        padding: 10px 14px !important;
        margin-bottom: 10px !important;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45) !important;
      }
      .seat-swap-banner-title {
        font-size: 16.5px !important;
        font-weight: 400 !important;
        color: #fef08a !important;
        line-height: 1.3 !important;
      }
      .seat-swap-banner-sub {
        font-size: 13.5px !important;
        color: #e2e8f0 !important;
        margin-top: 2px !important;
      }
      .seat-swap-cancel-btn {
        background: rgba(15, 23, 42, 0.9) !important;
        color: #f8fafc !important;
        border: 1.5px solid #fde047 !important;
        border-radius: 10px !important;
        padding: 8px 13px !important;
        font-size: 15.5px !important;
        font-weight: 400 !important;
        white-space: nowrap !important;
        flex-shrink: 0 !important;
      }
      .seat.swap-selected,
      .seat.ym-is-selected,
      .mini-seat.ym-is-selected {
        border: 3px solid #facc15 !important;
        box-shadow: 0 0 0 2px rgba(250, 204, 21, 0.45), 0 0 14px rgba(250, 204, 21, 0.72) !important;
        z-index: 5 !important;
      }
      .seat.ym-is-bag-peer,
      .mini-seat.ym-is-bag-peer {
        border: 2px dashed rgba(250, 204, 21, 0.65) !important;
        box-shadow: none !important;
      }
      #selFixedTopBanner {
        position: fixed !important;
        top: 6px !important;
        left: 10px !important;
        right: 10px !important;
        z-index: 9989 !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 6px !important;
        padding: 9px 11px !important;
        border-radius: 13px !important;
        background: linear-gradient(180deg, #1d4ed8 0%, #172554 100%) !important;
        border: 2.5px solid #93c5fd !important;
        box-shadow: 0 8px 22px rgba(2, 6, 23, 0.82) !important;
        color: #ffffff !important;
      }
      #selFixedTopBanner.is-shop {
        background: linear-gradient(180deg, #1e3a5f 0%, #0f172a 100%) !important;
        border-color: #fde047 !important;
      }
      #selFixedTopBanner.is-bag {
        background: linear-gradient(180deg, #0284c7 0%, #0369a1 100%) !important;
        border-color: #bae6fd !important;
      }
      .sel-fixed-row {
        display: flex !important;
        flex-direction: column !important;
        align-items: stretch !important;
        gap: 8px !important;
        width: 100% !important;
      }
      .sel-fixed-info {
        width: 100% !important;
        min-width: 0 !important;
      }
      .sel-fixed-title {
        font-size: 17.5px !important;
        font-weight: 400 !important;
        color: #ffffff !important;
        line-height: 1.3 !important;
        white-space: normal !important;
        overflow: visible !important;
        text-overflow: clip !important;
        word-break: break-word !important;
      }
      .sel-fixed-sub {
        font-size: 13.5px !important;
        color: #dbeafe !important;
        line-height: 1.35 !important;
        margin-top: 2px !important;
      }
      .sel-fixed-btns {
        display: flex !important;
        align-items: stretch !important;
        gap: 6px !important;
        width: 100% !important;
      }
      .sel-fixed-btn {
        flex: 1 1 0 !important;
        min-width: 0 !important;
        display: inline-flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: center !important;
        padding: 6px 6px !important;
        border-radius: 9px !important;
        font-size: 14.5px !important;
        font-weight: 400 !important;
        line-height: 1.2 !important;
        white-space: nowrap !important;
        text-align: center !important;
        background: rgba(15, 23, 42, 0.72) !important;
        color: #ffffff !important;
        border: 1.5px solid rgba(255, 255, 255, 0.55) !important;
      }
      .sel-fixed-btn-sub {
        font-size: 12px !important;
        line-height: 1.15 !important;
        margin-top: 1px !important;
        opacity: 0.92 !important;
      }
      .sel-fixed-btn.is-danger {
        background: rgba(153, 27, 27, 0.85) !important;
        border-color: #fca5a5 !important;
        color: #fee2e2 !important;
      }
      .sel-fixed-btn.is-confirm {
        background: rgba(6, 95, 70, 0.92) !important;
        border-color: #6ee7b7 !important;
        color: #ecfdf5 !important;
      }

     /* 船首シルエット外枠（全体表示・個別表示 共通：中央1/3フラット＋左右斜め切り落とし角丸） */
      #main .ov-card.has-boat-bow,
      #main .single-boat-frame.has-boat-bow {
        position: relative !important;
        background: transparent !important;
        border: none !important;
        box-shadow: none !important;
        padding: 10px 10px 12px !important;
        isolation: isolate !important;
      }
      .boat-hull-bg {
        position: absolute !important;
        inset: 0 !important;
        z-index: -1 !important;
        display: flex !important;
        flex-direction: column !important;
        pointer-events: none !important;
      }
      .boat-bow-cap {
        display: block !important;
        width: 100% !important;
        height: 56px !important;
        flex: 0 0 56px !important;
        overflow: visible !important;
      }
      .boat-hull-body-bg {
        flex: 1 1 auto !important;
        width: 100% !important;
        margin-top: -1px !important;
        border-top: none !important;
        border-radius: 0 0 12px 12px !important;
        box-sizing: border-box !important;
      }
      .bow-header-wrap {
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        width: 100% !important;
        margin-bottom: 8px !important;
      }
      .bow-top-slot {
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 100% !important;
        min-height: 36px !important;
        margin-bottom: 6px !important;
      }
      .bow-sheet-btn {
        min-width: 96px !important;
        height: 34px !important;
        padding: 0 16px !important;
        border-radius: 999px !important;
        background: rgba(39, 53, 73, 0.88) !important;
        border: 1.5px solid #cbd5e1 !important;
        color: #ffffff !important;
        font-size: 16.5px !important;
        font-weight: 400 !important;
        letter-spacing: 0.08em !important;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.28) !important;
      }
      .bow-boat-name {
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 100% !important;
        min-height: 44px !important;
        font-size: 25px !important;
        font-weight: 400 !important;
        letter-spacing: 0.03em !important;
        color: #ffffff !important;
        text-shadow: 0 1px 6px rgba(0, 0, 0, 0.55) !important;
        text-align: center !important;
        cursor: pointer !important;
        padding-bottom: 6px !important;
        border-bottom: 1px solid rgba(255, 255, 255, 0.2) !important;
      }
      .bow-boat-name .boat-name-gap {
        display: inline-block !important;
        width: 0.26em !important;
      }
      .bow-helm-btn {
        width: 44px !important;
        height: 36px !important;
        padding: 0 !important;
        border-radius: 999px !important;
        background: rgba(39, 53, 73, 0.88) !important;
        border: 1.5px solid #cbd5e1 !important;
        color: #ffffff !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.28) !important;
      }
      .card-31 .bow-sheet-btn,
      .frame-31 .bow-helm-btn {
        background: rgba(158, 34, 98, 0.86) !important;
        border-color: #ffc2e0 !important;
      }
      .card-32 .bow-sheet-btn,
      .frame-32 .bow-helm-btn {
        background: rgba(29, 78, 216, 0.86) !important;
        border-color: #93c5fd !important;
      }
      .card-27 .bow-sheet-btn,
      .frame-27 .bow-helm-btn {
        background: rgba(12, 107, 83, 0.86) !important;
        border-color: #6ee7b7 !important;
      }
      .card-25 .bow-sheet-btn,
      .frame-25 .bow-helm-btn {
        background: rgba(34, 69, 35, 0.88) !important;
        border-color: #86efac !important;
      }
      #main .has-boat-bow .bow-helm-btn.is-open {
        border: 2px solid #fde047 !important;
        color: #fef08a !important;
        box-shadow: 0 0 10px rgba(253, 224, 71, 0.48) !important;
      }
      @keyframes ymDeficitPulseGlow {
        0%, 100% {
          opacity: 0.2;
          transform: scale(0.98);
        }
        50% {
          opacity: 1;
          transform: scale(1.04);
        }
      }
      #main .has-boat-bow .bow-sheet-btn.is-deficit-pulse,
      #main .has-boat-bow .bow-helm-btn.is-deficit-pulse,
      #main .has-boat-bow .detail-action-btn.is-deficit-pulse {
        position: relative !important;
        background: #991b1b !important;
        border: 2px solid #ef4444 !important;
        color: #ffffff !important;
        box-shadow: 0 0 8px rgba(239, 68, 68, 0.6) !important;
      }
      #main .has-boat-bow .bow-sheet-btn.is-deficit-pulse::after,
      #main .has-boat-bow .bow-helm-btn.is-deficit-pulse::after,
      #main .has-boat-bow .detail-action-btn.is-deficit-pulse::after {
        content: "" !important;
        position: absolute !important;
        inset: -3px !important;
        border-radius: inherit !important;
        border: 2.5px solid #fecaca !important;
        box-shadow: 0 0 12px 2px rgba(239, 68, 68, 0.95), inset 0 0 10px rgba(239, 68, 68, 0.55) !important;
        pointer-events: none !important;
        animation: ymDeficitPulseGlow 1.5s ease-in-out infinite !important;
      }
      .detail-slot-stage {
        width: 100% !important;
        min-height: 54px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
      }
      .detail-slot-stage .bow-boat-name {
        min-height: 54px !important;
        padding-bottom: 0 !important;
        border-bottom: none !important;
        cursor: default !important;
      }
      .detail-slot-stage .detail-action-row,
      .detail-slot-stage .seat-editing-banner,
      .detail-slot-stage .seat-swap-banner {
        width: 100% !important;
        margin-bottom: 0 !important;
      }

      /* 店取りパネル・予約一覧内の複数枠自動配置・再配置・自動枠解除ボタン（カプセル型・深緑系・2段表示） */
      .shop-auto-actions-wrap {
        display: flex !important;
        flex-direction: column !important;
        gap: 10px !important;
        margin-top: 12px !important;
      }
      .shop-auto-actions-row {
        display: grid !important;
        grid-template-columns: 1.45fr 1fr !important;
        gap: 8px !important;
      }
      .shop-auto-place-btn {
        width: 100% !important;
        min-height: 58px !important;
        padding: 10px 20px !important;
        font-weight: 400 !important;
        color: #ffffff !important;
        background: linear-gradient(180deg, #065f46 0%, #064e3b 100%) !important;
        border: 1.5px solid #34d399 !important;
        border-radius: 999px !important;
        box-shadow: 0 4px 12px rgba(2, 6, 23, 0.42) !important;
        cursor: pointer !important;
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 2px !important;
        text-align: center !important;
      }
      .shop-auto-place-btn.is-recalc {
        background: linear-gradient(180deg, #115e59 0%, #134e4a 100%) !important;
        border-color: #5eead4 !important;
        color: #f0fdfa !important;
      }
      .shop-auto-clear-btn {
        width: 100% !important;
        min-height: 58px !important;
        padding: 10px 14px !important;
        font-weight: 400 !important;
        color: #e2e8f0 !important;
        background: rgba(15, 23, 42, 0.88) !important;
        border: 1.5px solid #64748b !important;
        border-radius: 999px !important;
        cursor: pointer !important;
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 2px !important;
        text-align: center !important;
      }
      .shop-auto-btn-main {
        font-size: 17.5px !important;
        font-weight: 400 !important;
        line-height: 1.25 !important;
        letter-spacing: 0.04em !important;
        color: #ffffff !important;
        white-space: nowrap !important;
      }
      .shop-auto-place-btn.is-recalc .shop-auto-btn-main {
        color: #f0fdfa !important;
      }
      .shop-auto-clear-btn .shop-auto-btn-main {
        font-size: 16px !important;
        color: #f1f5f9 !important;
      }
      .shop-auto-btn-sub {
        font-size: 13px !important;
        font-weight: 400 !important;
        line-height: 1.2 !important;
        letter-spacing: 0.02em !important;
        color: #a7f3d0 !important;
        white-space: nowrap !important;
      }
      .shop-auto-place-btn.is-recalc .shop-auto-btn-sub {
        color: #99f6e4 !important;
      }
      .shop-auto-clear-btn .shop-auto-btn-sub {
        color: #94a3b8 !important;
      }
      .shop-auto-place-btn:disabled,
      .shop-auto-clear-btn:disabled {
        opacity: 0.45 !important;
        cursor: not-allowed !important;
        box-shadow: none !important;
      }

          #staffModeBar button {
        font-size: 20px !important;
      }
    /* 荷物ボタン＋SEATボタンの親枠：常に完全な 1:1 */
      #staffModeBar .mark-split {
        display: grid !important;
        grid-template-columns: 1fr 1fr !important;
        align-items: stretch !important;
        gap: 8px !important;
        width: 100% !important;
      }
      #staffModeBar .shop-btn {
        width: 100% !important;
        min-width: 0 !important;
        box-sizing: border-box !important;
      }
      .bag-control-group {
        display: flex !important;
        align-items: stretch !important;
        width: 100% !important;
        min-width: 0 !important;
        min-height: 52px !important;
        background: transparent !important;
        border: none !important;
        padding: 0 !important;
        box-sizing: border-box !important;
      }
      /* OFF時：■ 荷物ボタン単体（四隅すべて角丸12px・グレー枠統一） */
      .bag-control-group .bag-btn {
        flex: 1 !important;
        min-width: 0 !important;
        min-height: 52px !important;
        padding: 8px 10px !important;
        font-size: 20px !important;
        font-weight: 400 !important;
        white-space: nowrap !important;
        border-radius: 12px !important;
        border: 1.5px solid #64748b !important;
        transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease !important;
      }
      /* ON時：四隅角丸のまま明るい水色太枠＋発光 */
      .bag-control-group .bag-btn.on {
        position: relative !important;
        z-index: 2 !important;
        border-radius: 12px !important;
        background: linear-gradient(180deg, #0284c7 0%, #0369a1 100%) !important;
        border: 3px solid #bae6fd !important;
        color: #ffffff !important;
        box-shadow: 0 0 0 1.5px #e0f2fe, 0 0 14px rgba(125, 211, 252, 0.72) !important;
      }
      /* 最上部固定帯：左＝OFF切替エリア ／ 右＝人数ステッパー（− 1人分 ＋・直接入力可） */
      #bagFixedTopBanner,
      .bag-mode-fixed-top-banner {
        flex-direction: row !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 8px !important;
        padding: 7px 10px !important;
        background: linear-gradient(180deg, #0284c7 0%, #0369a1 100%) !important;
        border: 3px solid #bae6fd !important;
        box-shadow: 0 0 0 1px #e0f2fe, 0 8px 22px rgba(2, 6, 23, 0.78) !important;
        cursor: default !important;
        text-align: left !important;
      }
      .bag-banner-off-area {
        flex: 1 1 auto !important;
        min-width: 0 !important;
        display: flex !important;
        flex-direction: column !important;
        align-items: flex-start !important;
        justify-content: center !important;
        gap: 2px !important;
        padding: 2px 4px !important;
        background: transparent !important;
        border: none !important;
        box-shadow: none !important;
        color: #ffffff !important;
        text-align: left !important;
        cursor: pointer !important;
      }
      .bag-banner-off-area .bag-mode-fixed-line1 {
        justify-content: flex-start !important;
        font-size: 16.5px !important;
        gap: 5px !important;
        white-space: nowrap !important;
      }
      .bag-banner-off-area .bag-mode-fixed-line2 {
        font-size: 12.5px !important;
        color: #e0f2fe !important;
        white-space: nowrap !important;
      }
      .bag-banner-stepper {
        flex: 0 0 auto !important;
        display: inline-flex !important;
        align-items: center !important;
        gap: 4px !important;
        padding: 3px !important;
        border-radius: 10px !important;
        background: rgba(12, 30, 62, 0.72) !important;
        border: 1.5px solid rgba(186, 230, 253, 0.65) !important;
      }
      .bag-step-btn {
        width: 36px !important;
        height: 36px !important;
        min-width: 36px !important;
        padding: 0 !important;
        border-radius: 8px !important;
        background: #0f294a !important;
        border: 1.5px solid #7dd3fc !important;
        color: #ffffff !important;
        font-size: 22px !important;
        font-weight: 400 !important;
        line-height: 1 !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        cursor: pointer !important;
      }
      .bag-step-btn:disabled {
        opacity: 0.35 !important;
        border-color: #475569 !important;
        cursor: default !important;
      }
      .bag-banner-count-box {
        display: inline-flex !important;
        align-items: baseline !important;
        justify-content: center !important;
        min-width: 66px !important;
        height: 36px !important;
        padding: 0 6px !important;
        border-radius: 8px !important;
        background: rgba(15, 23, 42, 0.55) !important;
        border: 1px solid rgba(125, 211, 252, 0.4) !important;
        cursor: text !important;
        box-sizing: border-box !important;
      }
      .bag-banner-count-box:focus-within {
        background: #0c4a6e !important;
        border-color: #fef08a !important;
      }
      .bag-banner-count-box input {
        width: 28px !important;
        background: transparent !important;
        border: none !important;
        box-shadow: none !important;
        color: #fef08a !important;
        font-size: 21px !important;
        font-weight: 400 !important;
        text-align: right !important;
        line-height: 34px !important;
        padding: 0 !important;
        margin: 0 !important;
        outline: none !important;
      }
      .bag-banner-count-box span {
        font-size: 13.5px !important;
        font-weight: 400 !important;
        color: #e0f2fe !important;
        margin-left: 2px !important;
        white-space: nowrap !important;
      }
      /* 仮席取りボタン（OFF時はグレー枠統一・ON時のみ黄色太枠で発光） */
      #staffModeBar .shop-btn {
        border-radius: 12px !important;
        background: #132238 !important;
        border: 1.5px solid #64748b !important;
        color: #fef9c3 !important;
      }
      /* 仮席取りON時：深い濃紺ベースに明るいシャンパンゴールド太枠＋発光 */
      #staffModeBar .shop-btn.on {
        background: linear-gradient(180deg, #1e3a5f 0%, #172554 100%) !important;
        border: 3px solid #fef08a !important;
        color: #ffffff !important;
        box-shadow: 0 0 0 1.5px #fde047, 0 0 14px rgba(250, 204, 21, 0.55) !important;
      }
      #bagPersonCountInput::-webkit-inner-spin-button,
      #bagPersonCountInput::-webkit-outer-spin-button {
        -webkit-appearance: none;
        margin: 0;
      }
      #bagPersonCountInput {
        -moz-appearance: textfield;
      }
      #boatTabs .tab .tab-ship-label {
        font-size: 17px !important;
      }
      #boatTabs .tab .tab-emp-label {
        font-size: 14.5px !important;
      }

      /* 並び配置・自由配置スイッチ（予約一覧選択時・店取りパネル共通）の落ち着いたトーン化 */
      .placement-capsule-switch {
        background: #0f172a !important;
        border: 1px solid #334155 !important;
        border-radius: 999px !important;
        padding: 3px !important;
        gap: 4px !important;
      }
      .placement-capsule-btn {
        background: transparent !important;
        color: #94a3b8 !important;
        border: 1px solid transparent !important;
        border-radius: 999px !important;
        font-weight: 400 !important;
        font-size: 15.5px !important;
      }
      .placement-capsule-btn.is-selected {
        background: #1e293b !important;
        color: #f1f5f9 !important;
        border: 1px solid #64748b !important;
      }

      /* 自動振り分けで確定した席の二重枠線 */
      .seat.assigned.auto-assigned {
        border: 1.5px solid #7dd3fc !important;
        outline: 1.5px solid #7dd3fc !important;
        outline-offset: -5px !important;
      }
      .mini-seat.assigned.auto-assigned {
        border: 1.5px solid #7dd3fc !important;
        outline: 1px solid #7dd3fc !important;
        outline-offset: -3.5px !important;
      }

   /* プライバシー○/●/×表示（丸の位置を1人分と完全一致させ、右脇に人数・連結棒・点線枠を表示） */
      .seat.priv-open,
      .mini-seat.priv-open {
        position: relative !important;
        overflow: visible !important;
        background: rgba(15, 23, 42, 0.72) !important;
        border: 1.5px solid rgba(148, 163, 184, 0.55) !important;
      }
      .seat.priv-auto-slot,
      .mini-seat.priv-auto-slot {
        position: relative !important;
        overflow: visible !important;
        background: rgba(15, 45, 58, 0.78) !important;
        border: 1.5px dashed rgba(52, 211, 153, 0.85) !important;
      }
     .seat.priv-manual-slot,
      .mini-seat.priv-manual-slot {
        position: relative !important;
        overflow: visible !important;
        background: linear-gradient(180deg, #172554 0%, #0f172a 100%) !important;
        border: 1.5px solid rgba(250, 204, 21, 0.85) !important;
      }
      .seat.priv-bag,
      .mini-seat.priv-bag {
        position: relative !important;
        overflow: visible !important;
        background: rgba(12, 53, 86, 0.86) !important;
        border: 1.5px solid rgba(125, 211, 252, 0.78) !important;
        color: #bae6fd !important;
      }
      .seat.priv-bag .bag-seat-line,
      .mini-seat.priv-bag .bag-seat-line {
        position: absolute !important;
        left: 50% !important;
        top: 50% !important;
        transform: translate(-50%, -50%) !important;
        font-size: 19px !important;
        font-weight: 400 !important;
        color: #bae6fd !important;
        white-space: nowrap !important;
        pointer-events: none !important;
      }
      .seat.priv-bag .bag-dot-mark,
      .mini-seat.priv-bag .bag-dot-mark {
        color: #7dd3fc !important;
      }
      .seat.priv-closed,
      .mini-seat.priv-closed {
        position: relative !important;
        background: rgba(15, 23, 42, 0.45) !important;
        border-color: rgba(100, 116, 139, 0.45) !important;
        overflow: hidden !important;
        cursor: default !important;
      }
      /* 全体表示・詳細表示ともに左端に席番号を固定し、マスのど真ん中に丸（○/●）、右脇に同サイズの人数を配置 */
      .seat.priv-open,
      .seat.priv-auto-slot,
      .seat.priv-manual-slot,
      .seat.priv-closed,
      .mini-seat.priv-open,
      .mini-seat.priv-auto-slot,
      .mini-seat.priv-manual-slot,
      .mini-seat.priv-closed {
        position: relative !important;
        display: flex !important;
        flex-direction: row !important;
        align-items: center !important;
        justify-content: flex-start !important;
      }
      .seat.priv-open,
      .seat.priv-auto-slot,
      .seat.priv-manual-slot,
      .mini-seat.priv-open,
      .mini-seat.priv-auto-slot,
      .mini-seat.priv-manual-slot {
        overflow: visible !important;
      }
      .seat.priv-closed {
        height: 74px !important;
        min-height: 74px !important;
        max-height: 74px !important;
        overflow: hidden !important;
      }
      .mini-seat.priv-closed {
        height: 56px !important;
        min-height: 56px !important;
        max-height: 56px !important;
        overflow: hidden !important;
      }
      /* プライバシーOFF時：片側8人以下の船はマスの高さ・文字サイズをプライバシーON時と同じサイズ（74px・21px）へ拡大 */
      .ov-card.normal-fit-8 .mini-hull .mini-seat {
        height: 74px !important;
        min-height: 74px !important;
        max-height: 74px !important;
        padding: 6px 10px !important;
        font-size: 21px !important;
      }
      .ov-card.normal-fit-8 .mini-hull .mini-seat .mini-seat-num {
        width: 32px !important;
        min-width: 32px !important;
        flex: 0 0 32px !important;
        font-size: 17px !important;
      }
      .ov-card.normal-fit-8 .mini-hull .mini-seat .m-shop-line,
      .ov-card.normal-fit-8 .mini-hull .mini-seat .bag-seat-line {
        font-size: 21px !important;
      }
      .single-boat-frame.normal-fit-8 .seat {
        height: 74px !important;
        min-height: 74px !important;
        max-height: 74px !important;
        padding: 6px 10px !important;
        font-size: 21px !important;
      }
      .single-boat-frame.normal-fit-8 .seat .s-pos {
        width: 32px !important;
        min-width: 32px !important;
        flex: 0 0 32px !important;
        font-size: 17px !important;
      }
      .single-boat-frame.normal-fit-8 .seat .s-name,
      .single-boat-frame.normal-fit-8 .seat .s-shop-line,
      .single-boat-frame.normal-fit-8 .seat .bag-seat-line {
        font-size: 21px !important;
      }
     /* プライバシーON時：25号船・27号船の9〜10席用（高さは収めつつ文字・丸サイズは通常時と統一） */
      .priv-fit-10 .seat.priv-open,
      .priv-fit-10 .seat.priv-auto-slot,
      .priv-fit-10 .seat.priv-manual-slot,
      .priv-fit-10 .seat.priv-bag,
      .priv-fit-10 .seat.priv-closed {
        height: 57px !important;
        min-height: 57px !important;
        max-height: 57px !important;
        padding: 4px 10px !important;
      }
      /* プライバシーON時：31号船・32号船などの11〜12席用（高さは収めつつ文字・丸サイズは通常時と統一） */
      .priv-fit-12 .seat.priv-open,
      .priv-fit-12 .seat.priv-auto-slot,
      .priv-fit-12 .seat.priv-manual-slot,
      .priv-fit-12 .seat.priv-bag,
      .priv-fit-12 .seat.priv-closed {
        height: 47px !important;
        min-height: 47px !important;
        max-height: 47px !important;
        padding: 3px 10px !important;
      }
      .seat.priv-open .s-pos,
      .seat.priv-auto-slot .s-pos,
      .seat.priv-manual-slot .s-pos,
      .seat.priv-closed .s-pos {
        position: static !important;
        inset: auto !important;
        left: auto !important;
        right: auto !important;
        top: auto !important;
        bottom: auto !important;
        transform: none !important;
        margin: 0 !important;
        padding: 0 !important;
        width: 32px !important;
        min-width: 32px !important;
        flex: 0 0 32px !important;
        text-align: left !important;
        font-size: 17px !important;
        font-variant-numeric: tabular-nums !important;
        line-height: 1.1 !important;
        z-index: 2 !important;
      }
      .mini-seat.priv-open .mini-seat-num,
      .mini-seat.priv-auto-slot .mini-seat-num,
      .mini-seat.priv-manual-slot .mini-seat-num,
      .mini-seat.priv-closed .mini-seat-num {
        position: static !important;
        inset: auto !important;
        left: auto !important;
        right: auto !important;
        top: auto !important;
        bottom: auto !important;
        transform: none !important;
        margin: 0 !important;
        padding: 0 !important;
        width: 24px !important;
        min-width: 24px !important;
        flex: 0 0 24px !important;
        text-align: left !important;
        font-variant-numeric: tabular-nums !important;
        line-height: 1.1 !important;
        z-index: 2 !important;
      }
     .priv-open-circle {
        position: absolute !important;
        left: 50% !important;
        top: 50% !important;
        transform: translate(-50%, -50%) !important;
        margin: 0 !important;
        font-size: 21px !important;
        font-weight: 400 !important;
        color: #e2e8f0 !important;
        line-height: 1 !important;
        text-align: center !important;
        pointer-events: none !important;
      }
      .priv-slot-center-wrap,
      .mini-seat .priv-slot-center-wrap {
        position: static !important;
        width: 0 !important;
        height: 0 !important;
      }
      .priv-slot-sym {
        position: absolute !important;
        left: 50% !important;
        top: 50% !important;
        transform: translate(-50%, -50%) !important;
        margin: 0 !important;
        font-size: 21px !important;
        font-weight: 400 !important;
        line-height: 1 !important;
        text-align: center !important;
        pointer-events: none !important;
      }
      .priv-auto-slot .priv-slot-sym {
        color: #6ee7b7 !important;
      }
      .priv-manual-slot .priv-slot-sym {
        color: #fde047 !important;
      }
      .priv-slot-cnt {
        position: absolute !important;
        left: calc(50% + 16px) !important;
        top: 50% !important;
        transform: translateY(-50%) !important;
        font-size: 21px !important;
        font-weight: 400 !important;
        line-height: 1 !important;
        white-space: nowrap !important;
        pointer-events: none !important;
      }
      .priv-auto-slot .priv-slot-cnt {
        color: #a7f3d0 !important;
      }
      .priv-manual-slot .priv-slot-cnt {
        color: #fef9c3 !important;
      }
      /* プライバシーモード中の連結棒の色と最前面表示 */
      .priv-auto-slot.grp-bracket { --grp-line-color: #34d399; }
      .priv-manual-slot.grp-bracket { --grp-line-color: #fde047; }
      .seat.grp-bracket .grp-corner-line,
      .mini-seat.grp-bracket .grp-corner-line {
        display: block !important;
        visibility: visible !important;
        opacity: 1 !important;
        z-index: 60 !important;
      }
      .priv-full-x-svg {
        position: absolute !important;
        inset: 0 !important;
        width: 100% !important;
        height: 100% !important;
        pointer-events: none !important;
      }

      /* 予約一覧モーダル：左▲／▼コンパクト、残り幅を追加と編集で1:1半分ずつ、白っぽい縁取り・左端固定人数バッジ・右隣名前2段高さ */
      #guestListModalBody .gs-top-action {
        margin-bottom: 6px !important;
      }
      #guestListModalBody .gs-head {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 8px !important;
        margin-bottom: 7px !important;
      }
      #guestListModalBody .gs-head .gs-title {
        flex: 1 1 auto !important;
        min-width: 0 !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
      }
      .ym-seat-hold-btn {
        flex: 0 0 auto !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 6px !important;
        padding: 5px 11px !important;
        border-radius: 999px !important;
        background: #1e293b !important;
        color: #cbd5e1 !important;
        border: 1.5px solid #475569 !important;
        font-size: 14.5px !important;
        font-weight: 400 !important;
        letter-spacing: 0.06em !important;
        line-height: 1.15 !important;
        cursor: pointer !important;
        transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease !important;
      }
      .ym-seat-hold-btn .ym-seat-dot {
        display: inline-block !important;
        width: 10px !important;
        height: 10px !important;
        border-radius: 50% !important;
        border: 1.5px solid #94a3b8 !important;
        background: transparent !important;
        box-sizing: border-box !important;
      }
      .ym-seat-hold-btn.is-on {
        background: linear-gradient(180deg, #1e3a5f 0%, #172554 100%) !important;
        color: #fef08a !important;
        border: 1.5px solid #fde047 !important;
        box-shadow: 0 0 8px rgba(255, 234, 0, 0.38) !important;
      }
      .ym-seat-hold-btn.is-on .ym-seat-dot {
        border-color: #ffea00 !important;
        background: #ffea00 !important;
      }
      #guestListModalBody .gs-action-row {
        display: grid !important;
        grid-template-columns: 54px minmax(0, 1fr) minmax(0, 1fr) !important;
        gap: 6px !important;
        width: 100% !important;
        margin-bottom: 8px !important;
      }
      #guestListModalBody .gs-action-row.is-collapsed-single {
        grid-template-columns: 1fr !important;
      }
      #guestListModalBody .gs-action-row button,
      #guestListModalBody .gs-uniform-btn {
        width: 100% !important;
        min-width: 0 !important;
        padding: 9px 6px !important;
        font-size: 15.5px !important;
        font-weight: 400 !important;
        line-height: 1.25 !important;
        border-radius: 10px !important;
        background: #1e293b !important;
        color: #f8fafc !important;
        border: 1.5px solid #64748b !important;
        text-align: center !important;
        white-space: nowrap !important;
        cursor: pointer !important;
      }
      #guestListModalBody .gs-action-row button.ym-sort-tri-btn {
        padding: 9px 4px !important;
        font-size: 15px !important;
        letter-spacing: 0.04em !important;
      }
      #guestListModalBody .gs-action-row button[onclick*="toggleGuestEditMode"]:not(.is-active-edit),
      #guestListModalBody .gs-uniform-btn[onclick*="toggleGuestEditMode"]:not(.is-active-edit) {
        background: #475569 !important;
        color: #ffffff !important;
        border: 1.5px solid #94a3b8 !important;
      }
      #guestListModalBody .gs-action-row button.is-active-edit,
      #guestListModalBody .gs-uniform-btn.is-active-edit {
        background: #1e3a8a !important;
        color: #ffffff !important;
        border: 2px solid #facc15 !important;
        box-shadow: 0 0 0 1px rgba(250, 204, 21, 0.35) !important;
      }
      .guest-edit-guide {
        margin: 0 0 8px !important;
        padding: 7px 10px !important;
        border-radius: 8px !important;
        background: rgba(250, 204, 21, 0.14) !important;
        border: 1px solid rgba(250, 204, 21, 0.55) !important;
        color: #fef08a !important;
        font-size: 14.5px !important;
        font-weight: 400 !important;
        text-align: center !important;
      }
      #guestListModalBody .g-list-2col {
        gap: 7px !important;
      }
      #guestListModalBody .g-card-2col {
        padding: 8px 9px !important;
        min-height: 66px !important;
        display: flex !important;
        flex-direction: column !important;
        justify-content: center !important;
        gap: 3px !important;
      }
      #guestListModalBody.is-edit-mode .g-card-2col:not(.done) {
        border-color: rgba(250, 204, 21, 0.65) !important;
      }
      #guestListModalBody .g-card-main-row {
        display: flex !important;
        align-items: center !important;
        gap: 8px !important;
        width: 100% !important;
      }
      #guestListModalBody .g-cnt-badge {
        flex: 0 0 48px !important;
        width: 48px !important;
        text-align: center !important;
        padding: 4px 2px !important;
        border-radius: 8px !important;
        font-size: 16px !important;
        font-weight: 400 !important;
        line-height: 1.2 !important;
        letter-spacing: 0.01em !important;
        white-space: nowrap !important;
      }
      /* 1名〜4名の段階的青系カラー ＋ 5名以上の落ち着いたグラデーション */
      #guestListModalBody .g-cnt-badge.cnt-1 {
        background: #1e293b !important;
        color: #cbd5e1 !important;
        border: 1px solid #475569 !important;
      }
      #guestListModalBody .g-cnt-badge.cnt-2 {
        background: #17335c !important;
        color: #e0f2fe !important;
        border: 1px solid #2563eb !important;
      }
      #guestListModalBody .g-cnt-badge.cnt-3 {
        background: #1d4ed8 !important;
        color: #ffffff !important;
        border: 1px solid #60a5fa !important;
      }
      #guestListModalBody .g-cnt-badge.cnt-4 {
        background: #1e3a8a !important;
        color: #ffffff !important;
        border: 1.5px solid #38bdf8 !important;
      }
      #guestListModalBody .g-cnt-badge.cnt-5plus {
        background: linear-gradient(135deg, #0f294a 0%, #1d4ed8 52%, #0e7490 100%) !important;
        color: #ffffff !important;
        border: 1.5px solid #7dd3fc !important;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16) !important;
      }
      #guestListModalBody .g-card-2col.done .g-cnt-badge,
      #guestListModalBody .g-card-2col.is-cancelled .g-cnt-badge {
        background: rgba(30, 41, 59, 0.65) !important;
        color: #94a3b8 !important;
        border: 1px solid #334155 !important;
        box-shadow: none !important;
      }
      #guestListModalBody .g-name-col {
        flex: 1 1 auto !important;
        min-width: 0 !important;
        display: flex !important;
        flex-direction: column !important;
        justify-content: center !important;
      }
      #guestListModalBody .g-name-txt {
        font-size: 19px !important;
        font-weight: 400 !important;
        line-height: 1.3 !important;
        word-break: break-word !important;
        white-space: normal !important;
      }
      #guestListModalBody .g-compact-subline {
        font-size: 13px !important;
        font-weight: 400 !important;
        line-height: 1.25 !important;
        color: #cbd5e1 !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        margin-top: 2px !important;
      }
      #guestListModalBody .g-compact-subline .g-train-inline {
        color: #fde047 !important;
      }
      #guestListModalBody .g-compact-subline .g-status-inline {
        color: #7dd3fc !important;
      }
      #guestListModalBody .g-compact-subline .g-shop-inline {
        color: #fde047 !important;
      }
      #guestListModalBody .g-compact-subline .g-cancel-inline {
        color: #fca5a5 !important;
      }

      /* 31号船タブ：初期状態は他と同じ濃いめのグレーで統一し、選択・アクティブ時は縁取りピンク（#f9a8d4）＆背景色を31号船座席表の明るめローズピンクと統一 */
      #boatTabs .tab.t-31,
      #boatTabs button[onclick*="31号船"] {
        border-color: #334155 !important;
      }
      #boatTabs .tab.t-31.active,
      #boatTabs .tab.t-31[aria-pressed="true"],
      #boatTabs button[onclick*="31号船"].active,
      #boatTabs button[onclick*="31号船"][aria-pressed="true"] {
        background: linear-gradient(180deg, #5c2249 0%, #451937 100%) !important;
        color: #ffffff !important;
        border-color: #f9a8d4 !important;
        box-shadow: inset 0 0 0 1px rgba(249, 168, 212, 0.65) !important;
      }

/* 31号船（ピンク系：中央の明るいピンクエリアを元の38%〜62%に戻し、左右の外側に向かって引き締める） */
      body.theme-31 {
        background: #591c43 !important;
      }
      .ov-card.card-31,
      .single-boat-frame.frame-31 {
        background: linear-gradient(90deg, #7a2252 0%, #b83b7a 14%, #ff85c0 38%, #ff85c0 62%, #b83b7a 86%, #7a2252 100%) !important;
        border: 2px solid #ffc2e0 !important;
        box-shadow: inset 0 0 18px rgba(255, 194, 224, 0.32) !important;
      }

/* 32号船（鮮やかなミディアムスカイブルー #60A5FA ベース：白飛びを防ぎつつ深みのあるグラデーションへ調整） */
      body.theme-32 {
        background: #0f1c3f !important;
      }
      .ov-card.card-32,
      .single-boat-frame.frame-32 {
        background: linear-gradient(90deg, #172554 0%, #2563eb 14%, #60a5fa 38%, #60a5fa 62%, #2563eb 86%, #172554 100%) !important;
        border: 2px solid #93c5fd !important;
        box-shadow: inset 0 0 18px rgba(147, 197, 253, 0.28) !important;
      }

    /* 27号船（エメラルドグリーン系：両端は深めの青緑＋中央少し明るめで視認性確保） */
      .ov-card.card-27,
      .single-boat-frame.frame-27 {
        background: linear-gradient(90deg, #0c2e28 0%, #115e4b 14%, #10b981 38%, #10b981 62%, #115e4b 86%, #0c2e28 100%) !important;
        border: 2px solid #6ee7b7 !important;
        box-shadow: inset 0 0 18px rgba(110, 231, 183, 0.22) !important;
      }

      /* 25号船（モスグリーン系：落ち着いた深い苔緑ベース＋中央明るめ） */
      .ov-card.card-25,
      .single-boat-frame.frame-25 {
        background: linear-gradient(90deg, #1b331d 0%, #264728 14%, #3d6b35 38%, #3d6b35 62%, #264728 86%, #1b331d 100%) !important;
        border: 2px solid #86efac !important;
        box-shadow: inset 0 0 18px rgba(134, 239, 172, 0.16) !important;
      }

      /* 智丸・その他（スチールネイビー系） */
      .ov-card:not(.card-31):not(.card-32):not(.card-27):not(.card-25),
      .single-boat-frame:not(.frame-31):not(.frame-32):not(.frame-27):not(.frame-25) {
        background: linear-gradient(90deg, #192233 0%, #24314a 14%, #475569 38%, #475569 62%, #24314a 86%, #192233 100%) !important;
        border: 2px solid #cbd5e1 !important;
        box-shadow: inset 0 0 18px rgba(203, 213, 225, 0.14) !important;
      }

      /* 仮席取りパネル・座席マスの茶色みをなくし、濃紺＋シャンパンゴールド（黄色枠）で洗練統一 */
      .selected-banner.shop-banner,
      .shop-banner {
        background: linear-gradient(180deg, #172554 0%, #0f172a 100%) !important;
        border-color: rgba(250, 204, 21, 0.78) !important;
      }
      .shop-frame-card {
        background: rgba(15, 23, 42, 0.84) !important;
        border-color: rgba(250, 204, 21, 0.45) !important;
      }
      .shop-frame-card.active {
        background: rgba(30, 58, 138, 0.88) !important;
        border-color: #fde047 !important;
      }
      .shop-btn.on {
        background: #172554 !important;
        border-color: #fef08a !important;
      }
      .seat.shop,
      .mini-seat.shop {
        background: linear-gradient(180deg, #172554 0%, #0f172a 100%) !important;
        border-color: rgba(250, 204, 21, 0.85) !important;
      }
      .seat.shop.is-cont,
      .mini-seat.shop.is-cont {
        background: linear-gradient(180deg, #131f47 0%, #0b1224 100%) !important;
        border-color: rgba(234, 179, 8, 0.68) !important;
      }

      /* 自動配置された仮席取り枠（点線枠＋白抜き丸で手動確保と識別） */
      .seat.shop.is-auto-shop,
      .mini-seat.shop.is-auto-shop {
        border-style: dashed !important;
        border-width: 1.5px !important;
        border-color: rgba(253, 224, 71, 0.88) !important;
      }
      .seat.shop.is-cont.is-auto-shop,
      .mini-seat.shop.is-cont.is-auto-shop {
        border-color: rgba(250, 204, 21, 0.72) !important;
      }

     /* 個別船（通常モード）の全座席：全体表示と同じく高さを74pxに完全統一し、左端に席番号を固定 */
      .seat {
        position: relative !important;
        display: flex !important;
        flex-direction: row !important;
        align-items: center !important;
        justify-content: flex-start !important;
        height: 74px !important;
        min-height: 74px !important;
        max-height: 74px !important;
        padding: 6px 10px !important;
        box-sizing: border-box !important;
      }
      .seat .s-pos {
        position: static !important;
        inset: auto !important;
        left: auto !important;
        right: auto !important;
        top: auto !important;
        bottom: auto !important;
        transform: none !important;
        margin: 0 !important;
        padding: 0 !important;
        width: 32px !important;
        min-width: 32px !important;
        flex: 0 0 32px !important;
        text-align: left !important;
        font-size: 17px !important;
        font-weight: 400 !important;
        font-variant-numeric: tabular-nums !important;
        line-height: 1.1 !important;
      }
      .seat .s-main-col {
        flex: 1 1 auto !important;
        min-width: 0 !important;
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 3px !important;
        text-align: center !important;
      }
      .seat.assigned .s-main-col {
        align-items: flex-start !important;
        text-align: left !important;
      }
      .seat .s-name {
        width: 100% !important;
        text-align: center !important;
        line-height: 1.25 !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
      }
     .seat.assigned .s-name {
        text-align: left !important;
      }
      .seat .s-name.s-empty {
        padding-right: 1em !important;
        box-sizing: border-box !important;
      }
      .mini-seat .mini-empty-label {
        padding-right: 1em !important;
        box-sizing: border-box !important;
      }
    
     /* 個別船・全体表示とも：左側の余白と席番号幅をさらに半文字分詰めて左寄せにし、4文字苗字＋連番も枠内に収める */
      .seat {
        gap: 2px !important;
        padding-left: 4px !important;
        padding-right: 4px !important;
      }
      .seat .s-pos {
        width: 20px !important;
        min-width: 20px !important;
        flex: 0 0 20px !important;
      }
      .seat.shop .s-shop-line {
        justify-content: flex-start !important;
        padding: 0 2px 0 0 !important;
      }
      .mini-seat {
        justify-content: flex-start !important;
        padding-left: 3px !important;
        padding-right: 3px !important;
      }
      .mini-seat .mini-seat-num {
        width: 19px !important;
        min-width: 19px !important;
        flex: 0 0 19px !important;
      }
      .mini-seat.shop .m-shop-line {
        padding-left: 1px !important;
        padding-right: 2px !important;
      }
     .mini-seat.assigned > span:last-child {
        text-align: left !important;
        padding-left: 2px !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
      }
      /* 枠からはみ出る1マスのみ自動適用：ステップ① 席番号のすぐ右隣まで一番左に詰める */
      .seat.is-overflow-left {
        gap: 1px !important;
        padding-left: 3px !important;
        padding-right: 3px !important;
      }
      .seat.is-overflow-left .s-pos {
        width: 19px !important;
        min-width: 19px !important;
        flex: 0 0 19px !important;
      }
      .seat.is-overflow-left .s-main-col {
        align-items: flex-start !important;
        text-align: left !important;
      }
      .seat.is-overflow-left .s-name,
      .seat.is-overflow-left .s-shop-line {
        justify-content: flex-start !important;
        text-align: left !important;
        padding: 0 !important;
        text-overflow: clip !important;
      }
      .seat.is-overflow-left .shop-dot-mark,
      .seat.is-overflow-left .bag-dot-mark {
        margin-right: 2px !important;
      }
      .mini-seat.is-overflow-left {
        justify-content: flex-start !important;
        padding-left: 2px !important;
        padding-right: 2px !important;
      }
      .mini-seat.is-overflow-left .mini-seat-num {
        width: 18px !important;
        min-width: 18px !important;
        flex: 0 0 18px !important;
      }
      .mini-seat.is-overflow-left > span:last-child,
      .mini-seat.is-overflow-left .m-shop-line {
        justify-content: flex-start !important;
        text-align: left !important;
        padding-left: 0 !important;
        padding-right: 0 !important;
        text-overflow: clip !important;
      }
      .mini-seat.is-overflow-left .shop-dot-mark,
      .mini-seat.is-overflow-left .bag-dot-mark {
        margin-right: 2px !important;
      }
      .seat .s-badges {
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        flex-wrap: nowrap !important;
        gap: 4px !important;
        margin-top: 0 !important;
      }

      /* 仮席取り席のフォントサイズ・位置を確定したお客さんの名前と統一 */
     .seat.shop .s-shop-line {
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        flex: 1 1 auto !important;
        min-width: 0 !important;
        padding: 0 4px !important;
        box-sizing: border-box !important;
        font-size: inherit !important;
        font-weight: 400 !important;
        color: #fef9c3 !important;
        line-height: 1.25 !important;
        white-space: nowrap !important;
      }
      .seat.shop.is-cont .s-shop-line {
        color: #fef08a !important;
      }
      .seat.shop .shop-dot-mark,
      .mini-seat.shop .shop-dot-mark {
        color: #fde047 !important;
      }
      .shop-banner button[onclick="clearSel()"] {
        border-color: #fde047 !important;
      }

      /* 座席表の「■ 荷物」マス（背景はそのまま・文字と■マークを落ち着いた薄めの水色で統一） */
      .seat.bag,
      .mini-seat.bag {
        border-color: rgba(125, 211, 252, 0.58) !important;
        color: #bae6fd !important;
      }
      .seat.bag .s-name,
      .mini-seat.bag .bag-seat-line {
        color: #bae6fd !important;
        font-weight: 400 !important;
      }
      .seat.bag .bag-dot-mark,
      .mini-seat.bag .bag-dot-mark {
        color: #7dd3fc !important;
        font-weight: 400 !important;
      }
     .mini-seat .mini-seat-num {
        display: inline-block !important;
        width: 24px !important;
        min-width: 24px !important;
        flex: 0 0 24px !important;
        text-align: left !important;
        font-size: 15.5px !important;
        font-weight: 400 !important;
        line-height: 1.1 !important;
        font-variant-numeric: tabular-nums !important;
        box-sizing: border-box !important;
      }
      .mini-seat.shop .m-shop-line {
        display: flex !important;
        align-items: center !important;
        justify-content: flex-start !important;
        width: 100% !important;
        padding-left: 4px !important;
        padding-right: 4px !important;
        box-sizing: border-box !important;
        font-size: inherit !important;
        font-weight: 400 !important;
        line-height: 1.2 !important;
        white-space: nowrap !important;
      }
      .seat .s-name-cont {
        font-size: inherit !important;
        font-weight: 400 !important;
        line-height: 1.25 !important;
        white-space: nowrap !important;
      }

      /* 複数人グループの縦の直線＆上下端の直角曲げ（専用要素で隙間なく1本に連結） */
      .ov-card,
      .single-boat-frame,
      .hull,
      .mini-hull,
      .seat-row-box,
      .hull > div,
      .mini-hull > div,
      .seat.grp-bracket,
      .mini-seat.grp-bracket {
        overflow: visible !important;
        position: relative !important;
      }
      .grp-corner-line {
        position: absolute !important;
        pointer-events: none !important;
        box-sizing: border-box !important;
        z-index: 40 !important;
        background: transparent !important;
        border-radius: 0 !important;
      }
      /* 詳細表示（太さ3.5px・上下の隙間をまたいで直線連結・上下端は12px直角に内側へ曲げる） */
      .seat .grp-corner-line {
        width: 12px !important;
        top: -8px !important;
        bottom: -8px !important;
      }
      .seat.grp-port .grp-corner-line {
        left: -6px !important;
        border-left: 3.5px solid var(--grp-line-color) !important;
      }
      .seat.grp-stbd .grp-corner-line {
        right: -6px !important;
        border-right: 3.5px solid var(--grp-line-color) !important;
      }
      .seat.grp-start .grp-corner-line {
        top: 0px !important;
        border-top: 3.5px solid var(--grp-line-color) !important;
      }
      .seat.grp-end .grp-corner-line {
        bottom: 0px !important;
        border-bottom: 3.5px solid var(--grp-line-color) !important;
      }
      /* 全体表示・ミニ座席表（太さ2.5px・上下の隙間をまたいで直線連結・上下端は9px直角に内側へ曲げる） */
      .mini-seat .grp-corner-line {
        width: 9px !important;
        top: -6px !important;
        bottom: -6px !important;
      }
      .mini-seat.grp-port .grp-corner-line {
        left: -4px !important;
        border-left: 2.5px solid var(--grp-line-color) !important;
      }
      .mini-seat.grp-stbd .grp-corner-line {
        right: -4px !important;
        border-right: 2.5px solid var(--grp-line-color) !important;
      }
      .mini-seat.grp-start .grp-corner-line {
        top: 0px !important;
        border-top: 2.5px solid var(--grp-line-color) !important;
      }
      .mini-seat.grp-end .grp-corner-line {
        bottom: 0px !important;
        border-bottom: 2.5px solid var(--grp-line-color) !important;
      }
     /* 線の色（● SEAT＝明るいイエロー系／確定客＝明るいスカイブルー系） */
      .grp-shop { --grp-line-color: #fde047; }
      .grp-cust { --grp-line-color: #7dd3fc; }

      /* 名前・人数未確定（要確認）行の赤枠・目立つ表示 */
      .verify-row.is-unconfirmed {
        border: 1.5px solid #ef4444 !important;
        background: rgba(127, 29, 29, 0.28) !important;
      }
      .unconfirmed-badge {
        display: inline-block;
        padding: 2px 8px;
        border-radius: 999px;
        font-size: 14px;
        font-weight: 400;
        background: rgba(239, 68, 68, 0.28);
        color: #fecaca;
        border: 1px solid rgba(248, 113, 113, 0.85);
      }

      .w-sub,
      .empty-ocr-sub,
      .selected-banner-sub,
      .step-sub {
        font-size: 16.5px !important;
        line-height: 1.6 !important;
        font-weight: 400 !important;
      }
      .selected-banner-info {
        font-size: 19px !important;
        font-weight: 400 !important;
      }
      .shop-frame-sub {
        font-size: 15px !important;
        font-weight: 400 !important;
      }
      #draftMatchBox {
        font-size: 17.5px !important;
        font-weight: 400 !important;
        letter-spacing: 0.02em !important;
      }
      /* ステップ2（配船・人数指定）の数字入力欄：スマホタップ時に確実にキーボードを開く */
      .w-cap-ctrl .cap-num-inp {
        pointer-events: auto !important;
        -webkit-user-select: text !important;
        user-select: text !important;
        touch-action: manipulation !important;
        position: relative !important;
        z-index: 2 !important;
        min-width: 48px !important;
        min-height: 40px !important;
        cursor: text !important;
      }
      #toast {
        left: 12px !important;
        right: 12px !important;
        width: auto !important;
        max-width: calc(100vw - 24px) !important;
        transform: none !important;
        text-align: center !important;
        background: #0f254e !important;
        color: #ffffff !important;
        border: 2px solid #38bdf8 !important;
        border-radius: 16px !important;
        font-size: 19px !important;
        font-weight: 400 !important;
        line-height: 1.45 !important;
        padding: 11px 16px !important;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.65) !important;
        letter-spacing: 0.03em !important;
      }
      #ymConfirmBackdrop {
        position: fixed;
        inset: 0;
        background: rgba(2, 6, 23, 0.78);
        display: none;
        align-items: center;
        justify-content: center;
        padding: 18px;
        z-index: 99999;
      }
      #ymConfirmBackdrop.open {
        display: flex;
      }
      .ym-confirm-box {
        width: 100%;
        max-width: 440px;
        background: #0c1e3e;
        color: #ffffff;
        border: 2px solid #38bdf8;
        border-radius: 20px;
        padding: 24px 20px 20px;
        box-shadow: 0 18px 40px rgba(0, 0, 0, 0.78);
      }
      .ym-confirm-msg {
        font-size: 21px;
        font-weight: 400;
        line-height: 1.6;
        letter-spacing: 0.03em;
        color: #ffffff;
        white-space: pre-line;
        margin-bottom: 22px;
      }
      .ym-confirm-actions {
        display: flex;
        gap: 12px;
      }
      .ym-confirm-btn {
        flex: 1;
        padding: 14px 12px;
        font-size: 19px;
        font-weight: 400;
        letter-spacing: 0.03em;
        border-radius: 999px;
        cursor: pointer;
      }
      .ym-confirm-btn.cancel {
        background: #172554;
        color: #e2e8f0;
        border: 1.5px solid #64748b;
      }
      #ymConfirmBackdrop.is-alert-only #ymConfirmCancelBtn {
        display: none !important;
      }
      #ymAutoSeatBackdrop,
      #ymAutoReduceBackdrop {
        position: fixed;
        inset: 0;
        background: rgba(2, 6, 23, 0.8);
        display: none;
        align-items: center;
        justify-content: center;
        padding: 16px;
        z-index: 99998;
      }
      #ymAutoSeatBackdrop.open,
      #ymAutoReduceBackdrop.open {
        display: flex;
      }
      .ym-autoseat-box {
        width: 100%;
        max-width: 460px;
        max-height: 90vh;
        overflow-y: auto;
        background: #0c1e3e;
        color: #ffffff;
        border: 2px solid #38bdf8;
        border-radius: 20px;
        padding: 20px 18px 18px;
        box-shadow: 0 18px 40px rgba(0, 0, 0, 0.78);
      }
      .ym-autoseat-msg {
        font-size: 20px;
        font-weight: 400;
        line-height: 1.5;
        color: #ffffff;
        white-space: pre-line;
        margin-bottom: 6px;
      }
      .ym-autoseat-sub {
        font-size: 14.5px;
        font-weight: 400;
        line-height: 1.45;
        color: #93c5fd;
        margin-bottom: 14px;
      }
      .ym-autoseat-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-bottom: 14px;
      }
      .ym-autoseat-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 11px 12px;
        border-radius: 12px;
        background: rgba(15, 23, 42, 0.86);
        border: 1.5px solid #475569;
        cursor: pointer;
      }
      .ym-autoseat-row.is-checked {
        border-color: #38bdf8;
        background: rgba(23, 37, 84, 0.86);
      }
      .ym-autoseat-row.is-current-boat {
        border: 2px solid #facc15;
        box-shadow: 0 0 0 1px rgba(250, 204, 21, 0.45);
      }
      .ym-autoseat-cur-badge {
        display: inline-block;
        margin-left: 6px;
        padding: 1px 7px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 400;
        background: rgba(250, 204, 21, 0.22);
        border: 1px solid #facc15;
        color: #fef08a;
        vertical-align: middle;
      }
      .ym-autoseat-left {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }
      .ym-autoseat-left input[type="checkbox"] {
        width: 22px;
        height: 22px;
        accent-color: #38bdf8;
        flex-shrink: 0;
        margin: 0;
      }
      .ym-autoseat-name {
        font-size: 18px;
        font-weight: 400;
        color: #ffffff;
        line-height: 1.25;
      }
      .ym-autoseat-cap {
        font-size: 13.5px;
        font-weight: 400;
        color: #cbd5e1;
        margin-top: 2px;
      }
      .ym-autoseat-plan {
        font-size: 15px;
        font-weight: 400;
        padding: 4px 10px;
        border-radius: 999px;
        background: rgba(56, 189, 248, 0.18);
        border: 1px solid rgba(56, 189, 248, 0.6);
        color: #e0f2fe;
        white-space: nowrap;
        flex-shrink: 0;
      }
      .ym-autoseat-plan.is-zero {
        background: rgba(71, 85, 105, 0.25);
        border-color: #475569;
        color: #94a3b8;
      }
      .ym-autoseat-plan.is-over {
        background: rgba(239, 68, 68, 0.24);
        border-color: #f87171;
        color: #fecaca;
      }
      .ym-autoseat-warn {
        font-size: 14.5px;
        font-weight: 400;
        color: #fecaca;
        background: rgba(127, 29, 29, 0.42);
        border: 1px solid #f87171;
        border-radius: 10px;
        padding: 9px 11px;
        margin-bottom: 12px;
        line-height: 1.45;
      }
      .ym-autoseat-actions {
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .ym-autoseat-btn {
        width: 100%;
        padding: 13px 14px;
        font-size: 18px;
        font-weight: 400;
        border-radius: 999px;
        cursor: pointer;
        text-align: center;
      }
      .ym-autoseat-btn.primary {
        background: #2563eb;
        border: 1.5px solid #93c5fd;
        color: #ffffff;
      }
      .ym-autoseat-btn.manual {
        background: #172554;
        border: 1.5px solid #64748b;
        color: #e2e8f0;
      }

      /* 残席・過不足メーター（常に現在の総座席数と予約人数の過不足を一目で確認） */
      .cap-status-meter {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 8px !important;
        margin: 0 0 8px !important;
        padding: 7px 12px !important;
        border-radius: 10px !important;
        font-size: 15.5px !important;
        font-weight: 400 !important;
        line-height: 1.3 !important;
        background: rgba(15, 23, 42, 0.86) !important;
        border: 1px solid rgba(148, 163, 184, 0.45) !important;
        color: #e2e8f0 !important;
      }
      .cap-status-meter.is-short {
        background: rgba(127, 29, 29, 0.48) !important;
        border: 1.5px solid #f87171 !important;
        color: #fecaca !important;
      }
      .cap-status-meter.is-exact {
        border-color: rgba(52, 211, 153, 0.65) !important;
        color: #d1fae5 !important;
      }
      .cap-status-badge {
        padding: 2px 9px !important;
        border-radius: 999px !important;
        font-size: 14.5px !important;
        white-space: nowrap !important;
        background: rgba(56, 189, 248, 0.16) !important;
        color: #7dd3fc !important;
        border: 1px solid rgba(56, 189, 248, 0.45) !important;
      }
      .cap-status-meter.is-short .cap-status-badge {
        background: rgba(239, 68, 68, 0.32) !important;
        color: #ffffff !important;
        border-color: #fca5a5 !important;
      }
      .cap-status-meter.is-exact .cap-status-badge {
        background: rgba(16, 185, 129, 0.22) !important;
        color: #6ee7b7 !important;
        border-color: rgba(52, 211, 153, 0.55) !important;
      }
      .seat-edit-toggle-large.is-deficit-pulse {
        border: 2px solid #f87171 !important;
        box-shadow: 0 0 12px rgba(248, 113, 113, 0.55) !important;
      }
      .single-reserve-bar {
        margin-top: 8px !important;
        padding: 7px 10px !important;
        border-radius: 9px !important;
        background: rgba(15, 23, 42, 0.62) !important;
        border: 1px solid rgba(253, 224, 71, 0.48) !important;
        color: #fef9c3 !important;
        font-size: 14.5px !important;
        font-weight: 400 !important;
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 6px !important;
      }

/* 座席表上部バー（残席メーター直下）のスリム＆誤タップ防止レイアウト */
      .top-auto-actions-wrap {
        display: flex !important;
        flex-direction: column !important;
        gap: 6px !important;
        margin: 0 6px 12px !important;
      }
      .top-auto-actions-wrap .shop-auto-actions-row {
        display: grid !important;
        grid-template-columns: 1.45fr 1fr !important;
        gap: 8px !important;
      }
      .top-auto-actions-wrap .shop-auto-place-btn,
      .top-auto-actions-wrap .shop-auto-clear-btn {
        min-height: 46px !important;
        padding: 7px 14px !important;
      }
      .top-auto-actions-wrap .shop-auto-btn-main {
        font-size: 16.5px !important;
      }
      .top-auto-actions-wrap .shop-auto-btn-sub {
        font-size: 12px !important;
      }

      /* 予約一覧モーダルの「未配置〇名・〇組」「合計〇名」表示を明るめのグレーに統一 */
      #guestListModalBody .gs-title {
        color: #cbd5e1 !important;
      }

      /* 上部メニューの乱雑さ解消：操作ボタン（荷物・仮席取り）を上へ集約し、船タブは座席表のすぐ真上へ直結 */
      #topBars {
        display: flex !important;
        flex-direction: column !important;
      }
      #topBars #staffModeBar {
        order: 1 !important;
        margin-bottom: 6px !important;
      }
      #topBars #fishTabsBar {
        order: 2 !important;
      }
      #topBars #boatTabs {
        display: none !important;
      }
     .seats-integrated-boat-tabs {
        display: grid !important;
        grid-auto-flow: column !important;
        grid-auto-columns: minmax(76px, 1fr) !important;
        overflow-x: auto !important;
        -webkit-overflow-scrolling: touch !important;
        scrollbar-width: none !important;
        gap: 7px !important;
        margin: 2px 0 10px !important;
        padding: 6px !important;
        border-radius: 13px !important;
        background: #131f38 !important;
        border: 1.5px solid rgba(148, 163, 184, 0.58) !important;
        box-shadow: 0 3px 10px rgba(2, 6, 23, 0.45) !important;
      }
      .seats-integrated-boat-tabs::-webkit-scrollbar {
        display: none !important;
      }
      /* 全船とも左右舷の列幅を画面のど真ん中（50%：50%）で完全固定 */
      .hull,
      .mini-hull {
        display: grid !important;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important;
      }
      .hull > div,
      .mini-hull > div {
        min-width: 0 !important;
      }
      /* 非選択の船タブはすべて落ち着いたモノトーン（ダークスレートグレー）に統一 */
      .seats-integrated-boat-tabs .tab {
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: center !important;
        min-width: 0 !important;
        min-height: 50px !important;
        padding: 5px 8px !important;
        border-radius: 9px !important;
        font-weight: 400 !important;
        background: #1b2538 !important;
        color: #cbd5e1 !important;
        border: 1.5px solid #475569 !important;
        opacity: 1 !important;
        white-space: nowrap !important;
        transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease !important;
      }
      .seats-integrated-boat-tabs .tab,
      .seats-integrated-boat-tabs .tab span,
      .seats-integrated-boat-tabs .tab .tab-ship-label,
      .seats-integrated-boat-tabs .tab .tab-emp-label {
        font-weight: 400 !important;
      }
      .seats-integrated-boat-tabs .tab .tab-ship-label {
        font-size: 18.5px !important;
        line-height: 1.2 !important;
        color: inherit !important;
      }
      .seats-integrated-boat-tabs .tab .tab-emp-label {
        font-size: 14.5px !important;
        line-height: 1.15 !important;
        color: #94a3b8 !important;
      }
      /* 選択中（.active）のタブだけがその船の色でくっきり点灯 */
      .seats-integrated-boat-tabs .tab:not([class*="t-"]).active {
        background: linear-gradient(180deg, #1e40af 0%, #172554 100%) !important;
        color: #ffffff !important;
        border: 2px solid #93c5fd !important;
        box-shadow: 0 0 0 1px rgba(147, 197, 253, 0.5) !important;
      }
      .seats-integrated-boat-tabs .tab.t-31.active {
        background: linear-gradient(180deg, #e05297 0%, #b83274 100%) !important;
        color: #ffffff !important;
        border: 2px solid #ffb3d9 !important;
        box-shadow: 0 0 12px rgba(255, 126, 185, 0.5) !important;
      } 
     .seats-integrated-boat-tabs .tab.t-32.active {
        background: linear-gradient(180deg, #2563eb 0%, #172554 100%) !important;
        color: #ffffff !important;
        border: 2px solid #93c5fd !important;
        box-shadow: 0 0 12px rgba(96, 165, 250, 0.52) !important;
      }     
     .seats-integrated-boat-tabs .tab.t-27.active {
        background: linear-gradient(180deg, #047857 0%, #064e3b 100%) !important;
        color: #ffffff !important;
        border: 2px solid #6ee7b7 !important;
        box-shadow: 0 0 0 1px rgba(110, 231, 183, 0.75) !important;
      }
      .seats-integrated-boat-tabs .tab.t-25.active {
        background: linear-gradient(180deg, #2d5a30 0%, #1e3d20 100%) !important;
        color: #ffffff !important;
        border: 2px solid #86efac !important;
        box-shadow: 0 0 0 1px rgba(134, 239, 172, 0.72) !important;
      }
      .seats-integrated-boat-tabs .tab.active,
      .seats-integrated-boat-tabs .tab.active span,
      .seats-integrated-boat-tabs .tab.active .tab-ship-label,
      .seats-integrated-boat-tabs .tab.active .tab-emp-label {
        font-weight: 400 !important;
      }
      .seats-integrated-boat-tabs .tab.active .tab-emp-label {
        color: #ffffff !important;
      }

     /* 座席表見出し（正式船名 ＋ 【座席表】）のサイズ維持・2段階スペース・細文字統一 */
      .ov-card .ov-head b,
      .ov-card .ov-head .ov-boat-title {
        font-size: 25px !important;
        font-weight: 400 !important;
        letter-spacing: 0.01em !important;
        color: #ffffff !important;
        white-space: nowrap !important;
      }
      .ov-boat-title .boat-name-gap {
        display: inline-block !important;
        width: 0.24em !important;
      }
      .ov-boat-title .boat-title-gap {
        display: inline-block !important;
        width: 0.55em !important;
      }

      /* 座席表内の文字サイズ拡大（Privacy ON/OFF 共通：詳細表示 21px・全体表示 17.5px） */
      .hull .seat {
        font-size: 21px !important;
      }
      .hull .seat .s-name,
      .hull .seat .s-shop-line,
      .hull .seat .bag-seat-line {
        font-size: 21px !important;
      }
      .mini-hull .mini-seat {
        font-size: 17.5px !important;
      }
      .mini-hull .mini-seat .m-shop-line,
      .mini-hull .mini-seat .bag-seat-line {
        font-size: 17.5px !important;
      }
      .ov-card .mini-side-head {
        font-size: 16px !important;
        font-weight: 400 !important;
        color: #f1f5f9 !important;
        letter-spacing: 0.02em !important;
        margin-bottom: 6px !important;
        white-space: nowrap !important;
      }
     .single-boat-frame .hull-side-head {
        text-align: center !important;
        font-size: 18px !important;
        font-weight: 400 !important;
        color: #f8fafc !important;
        letter-spacing: 0.08em !important;
        margin-bottom: 8px !important;
      }

      /* 座席の編集中バナー＆各席・一番後ろの追加・削除ボタン */
      .seat-editing-banner {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 10px !important;
        background: #172033 !important;
        border: 1.5px solid #475569 !important;
        border-radius: 14px !important;
        padding: 10px 14px !important;
        margin-bottom: 12px !important;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4) !important;
      }
      .seat-editing-banner-title {
        display: flex !important;
        align-items: center !important;
        gap: 6px !important;
        font-size: 17px !important;
        font-weight: 400 !important;
        color: #f8fafc !important;
        line-height: 1.3 !important;
      }
      .seat-editing-banner-sub {
        font-size: 13.5px !important;
        color: #fbbf24 !important;
        margin-top: 2px !important;
      }
      .seat-editing-done-btn {
        background: #d97706 !important;
        color: #ffffff !important;
        border: 1px solid #fbbf24 !important;
        border-radius: 10px !important;
        padding: 8px 16px !important;
        font-size: 16.5px !important;
        font-weight: 400 !important;
        white-space: nowrap !important;
        flex-shrink: 0 !important;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35) !important;
      }
      .seat-slot-edit-bar {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 4px !important;
        padding: 5px 6px !important;
        margin-top: 6px !important;
        margin-bottom: 3px !important;
        background: rgba(15, 23, 42, 0.85) !important;
        border: 1px solid #334155 !important;
        border-radius: 8px !important;
      }
      .seat-slot-edit-bar:first-child {
        margin-top: 0 !important;
      }
      .seat-slot-edit-btn {
        background: transparent !important;
        border: none !important;
        padding: 4px 3px !important;
        font-size: 13.5px !important;
        font-weight: 400 !important;
        line-height: 1.2 !important;
        white-space: nowrap !important;
        box-shadow: none !important;
      }
      .seat-slot-edit-btn.add {
        color: #f8fafc !important;
      }
      .seat-slot-edit-btn.del {
        color: #f87171 !important;
      }
      .seat-slot-tail-add-bar {
        margin-top: 6px !important;
      }
      .seat-slot-tail-add-btn {
        width: 100% !important;
        padding: 8px 6px !important;
        font-size: 14px !important;
        font-weight: 400 !important;
        color: #f8fafc !important;
        background: rgba(15, 23, 42, 0.9) !important;
        border: 1px dashed #64748b !important;
        border-radius: 8px !important;
        text-align: center !important;
        white-space: nowrap !important;
      }

      /* 座席表ステップ中：上部の重複した釣り物帯を非表示にし、中段の1枚の状況カードへ集約 */
      body.has-bottom-bar #topBars #fishTabsBar,
      body.has-bottom-bar #topBars #fishTabs,
      body.has-bottom-bar #fishTabs {
        display: none !important;
      }
      .mid-status-wrap {
        margin: 0 0 10px !important;
      }
      .mid-fish-tabs-row {
        display: flex !important;
        align-items: flex-end !important;
        gap: 5px !important;
        margin-bottom: 0 !important;
      }
      .mid-fish-tab {
        position: relative !important;
        z-index: 0 !important;
        min-width: 112px !important;
        padding: 8px 16px 7px !important;
        border-radius: 11px 11px 0 0 !important;
        font-size: 17.5px !important;
        font-weight: 400 !important;
        line-height: 1.2 !important;
        text-align: center !important;
        white-space: nowrap !important;
        background: #233044 !important;
        color: #94a3b8 !important;
        border: 1.5px solid rgba(148, 163, 184, 0.35) !important;
        border-bottom: none !important;
        cursor: pointer !important;
        box-shadow: none !important;
      }
      .mid-fish-tab.is-single {
        cursor: default !important;
      }
     .mid-fish-tab.active {
        z-index: 2 !important;
        margin-bottom: -2px !important;
        padding: 9px 18px 9px !important;
        font-size: 20px !important;
        background: #3b4a62 !important;
        color: #ffffff !important;
        border: 1.5px solid #fcd34d !important;
        border-bottom: none !important;
        box-shadow: none !important;
      }
      .mid-status-card {
        position: relative !important;
        z-index: 1 !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 6px !important;
        margin: 0 !important;
        padding: 10px 12px !important;
        border-radius: 0 13px 13px 13px !important;
        background: #0f172a !important;
        border: 1.5px solid #fcd34d !important;
        box-shadow: 0 4px 14px rgba(2, 6, 23, 0.45) !important;
      }
      .mid-status-wrap.is-short .mid-fish-tab.active {
        background: #45141a !important;
        border: 2px solid #f87171 !important;
        border-bottom: none !important;
      }
      .mid-status-card.is-short {
        background: #45141a !important;
        border: 2px solid #f87171 !important;
      }
      .mid-status-wrap.is-multi-done .mid-fish-tab.active {
        border-color: #e2e8f0 !important;
        border-bottom: none !important;
      }
      .mid-status-card.is-multi-done {
        border-color: #e2e8f0 !important;
      }
      .mid-status-wrap.is-all-done .mid-fish-tab.active {
        background: #064e3b !important;
        border: 2px solid #34d399 !important;
        border-bottom: none !important;
      }
      .mid-status-bottom {
        display: flex !important;
        align-items: baseline !important;
        justify-content: center !important;
        flex-wrap: wrap !important;
        gap: 6px !important;
        padding-top: 0 !important;
        border-top: none !important;
        font-size: 14.5px !important;
        font-weight: 400 !important;
        color: #cbd5e1 !important;
        text-align: center !important;
        white-space: nowrap !important;
      }
      .mid-status-num {
        font-size: 19px !important;
        font-weight: 400 !important;
        color: #ffffff !important;
        font-variant-numeric: tabular-nums !important;
        margin: 0 1px 0 3px !important;
      }
      .mid-status-num.is-short-num {
        color: #fecaca !important;
      }
      .mid-status-sep {
        color: #64748b !important;
        margin: 0 2px !important;
      }
      .mid-empty-detail-bar {
        padding: 2px 4px !important;
        border-radius: 10px !important;
        font-size: 15px !important;
        font-weight: 400 !important;
        line-height: 1.4 !important;
        text-align: center !important;
        background: transparent !important;
        color: #cbd5e1 !important;
        border: none !important;
        word-break: break-word !important;
      }
      .mid-empty-num {
        font-size: 19px !important;
        font-weight: 400 !important;
        color: #ffffff !important;
        font-variant-numeric: tabular-nums !important;
        margin: 0 1px 0 3px !important;
      }
      .mid-status-card.is-short .mid-empty-detail-bar {
        padding: 6px 11px !important;
        background: rgba(239, 68, 68, 0.26) !important;
        color: #fecaca !important;
        border: 1px solid rgba(248, 113, 113, 0.72) !important;
      }
      .mid-status-card.is-short .mid-empty-num {
        color: #fecaca !important;
      }
      .mid-status-card.is-exact .mid-empty-detail-bar {
        background: transparent !important;
        color: #cbd5e1 !important;
        border: none !important;
      }
      .mid-status-card.is-all-done {
        background: linear-gradient(180deg, rgba(6, 78, 59, 0.92) 0%, rgba(6, 54, 44, 0.96) 100%) !important;
        border: 2px solid #34d399 !important;
        box-shadow: 0 0 14px rgba(52, 211, 153, 0.32) !important;
      }
      .mid-status-card.is-all-done .mid-empty-detail-bar {
        padding: 6px 11px !important;
        background: rgba(16, 185, 129, 0.28) !important;
        color: #ecfdf5 !important;
        border: 1.5px solid #6ee7b7 !important;
        font-size: 16.5px !important;
      }
      .mid-status-card .top-auto-actions-wrap {
        margin: 2px 0 0 !important;
      }

      /* 座席表 画像共有プレビューモーダル */
      #ymShareImgBackdrop {
        position: fixed !important;
        inset: 0 !important;
        background: rgba(2, 6, 23, 0.84) !important;
        display: none !important;
        align-items: center !important;
        justify-content: center !important;
        padding: 14px !important;
        z-index: 99999 !important;
      }
      #ymShareImgBackdrop.open {
        display: flex !important;
      }
      .ym-share-box {
        width: 100% !important;
        max-width: 460px !important;
        max-height: 92vh !important;
        display: flex !important;
        flex-direction: column !important;
        background: #0c1e3e !important;
        color: #f8fafc !important;
        border: 2px solid #38bdf8 !important;
        border-radius: 18px !important;
        padding: 14px !important;
        box-shadow: 0 18px 40px rgba(0, 0, 0, 0.8) !important;
        box-sizing: border-box !important;
      }
      .ym-share-head {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 8px !important;
        margin-bottom: 10px !important;
      }
      .ym-share-title {
        font-size: 18px !important;
        font-weight: 400 !important;
        color: #ffffff !important;
      }
      .ym-share-close-btn {
        padding: 6px 12px !important;
        font-size: 15px !important;
        font-weight: 400 !important;
        border-radius: 8px !important;
        background: #1e293b !important;
        border: 1.5px solid #94a3b8 !important;
        color: #f8fafc !important;
      }
      .ym-share-mode-switch {
        display: grid !important;
        grid-template-columns: 1fr 1fr !important;
        gap: 6px !important;
        padding: 4px !important;
        border-radius: 999px !important;
        background: #0f172a !important;
        border: 1px solid #334155 !important;
        margin-bottom: 10px !important;
      }
      .ym-share-mode-btn {
        padding: 7px 10px !important;
        border-radius: 999px !important;
        font-size: 15px !important;
        font-weight: 400 !important;
        background: transparent !important;
        border: 1px solid transparent !important;
        color: #94a3b8 !important;
      }
      .ym-share-mode-btn.is-active {
        background: #1e293b !important;
        border-color: #64748b !important;
        color: #ffffff !important;
      }
      .ym-share-mode-btn.is-active.is-priv {
        border-color: #fde047 !important;
        color: #fef08a !important;
      }
      .ym-share-preview-wrap {
        flex: 1 1 auto !important;
        min-height: 160px !important;
        overflow-y: auto !important;
        background: #020617 !important;
        border: 1px solid #334155 !important;
        border-radius: 12px !important;
        padding: 8px !important;
        text-align: center !important;
        margin-bottom: 12px !important;
      }
      .ym-share-preview-img {
        display: block !important;
        width: 100% !important;
        height: auto !important;
        border-radius: 8px !important;
      }
      .ym-share-actions {
        display: grid !important;
        grid-template-columns: 1.35fr 1fr !important;
        gap: 8px !important;
      }
      .ym-share-action-btn {
        padding: 13px 10px !important;
        border-radius: 999px !important;
        font-size: 16.5px !important;
        font-weight: 400 !important;
        white-space: nowrap !important;
      }
      .ym-share-action-btn.is-line {
        background: linear-gradient(180deg, #059669 0%, #047857 100%) !important;
        border: 1.5px solid #34d399 !important;
        color: #ffffff !important;
      }
      .ym-share-action-btn.is-save {
        background: #1e293b !important;
        border: 1.5px solid #64748b !important;
        color: #f8fafc !important;
      }

    /* コンパクト出船日ピッカー（ヘッダー・予約確認画面共通） */
      .ym-date-pill-wrap {
        position: relative !important;
        display: inline-flex !important;
        align-items: center !important;
        gap: 5px !important;
        padding: 4px 10px !important;
        border-radius: 999px !important;
        background: rgba(15, 23, 42, 0.85) !important;
        border: 1px solid rgba(148, 163, 184, 0.55) !important;
        color: #e2e8f0 !important;
        font-size: 14.5px !important;
        font-weight: 400 !important;
        line-height: 1.2 !important;
        white-space: nowrap !important;
        cursor: pointer !important;
        overflow: hidden !important;
        flex-shrink: 0 !important;
      }
      .ym-date-pill-wrap input[type="date"] {
        position: absolute !important;
        inset: 0 !important;
        width: 100% !important;
        height: 100% !important;
        opacity: 0 !important;
        cursor: pointer !important;
      }

      /* GAS URL設定＆履歴タブ */
      .ym-gas-box {
        background: var(--inp, #0b1324) !important;
        border: 1.5px solid #38bdf8 !important;
        border-radius: 10px !important;
        padding: 11px !important;
        margin-top: 12px !important;
      }
      .ym-gas-title {
        font-size: 16px !important;
        font-weight: 400 !important;
        color: #7dd3fc !important;
        margin-bottom: 4px !important;
      }
      .ym-gas-sub {
        font-size: 13px !important;
        color: #94a3b8 !important;
        line-height: 1.45 !important;
        margin-bottom: 8px !important;
      }
      .ym-gas-box input[type="url"] {
        width: 100% !important;
        box-sizing: border-box !important;
        margin-bottom: 8px !important;
        font-size: 14px !important;
      }
      .ym-gas-btn-row {
        display: grid !important;
        grid-template-columns: 1.2fr 1fr !important;
        gap: 8px !important;
      }
      .ym-gas-btn-row button {
        padding: 9px 8px !important;
        font-size: 15px !important;
        font-weight: 400 !important;
      }
      .ym-gas-status {
        margin-top: 6px !important;
        font-size: 13.5px !important;
        color: #cbd5e1 !important;
        min-height: 18px !important;
      }
      .ym-hist-save-card {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 10px !important;
        padding: 10px 12px !important;
        border-radius: 11px !important;
        background: rgba(15, 23, 42, 0.9) !important;
        border: 1.5px solid #38bdf8 !important;
        margin-bottom: 10px !important;
      }
      .ym-hist-save-title {
        font-size: 15.5px !important;
        color: #ffffff !important;
      }
      .ym-hist-save-sub {
        font-size: 13px !important;
        color: #93c5fd !important;
        margin-top: 2px !important;
      }
      .ym-hist-save-btn {
        flex-shrink: 0 !important;
        padding: 9px 13px !important;
        border-radius: 999px !important;
        background: linear-gradient(180deg, #059669 0%, #047857 100%) !important;
        border: 1.5px solid #34d399 !important;
        color: #ffffff !important;
        font-size: 15px !important;
        font-weight: 400 !important;
        white-space: nowrap !important;
      }
      .ym-hist-search-bar {
        display: flex !important;
        gap: 6px !important;
        margin-bottom: 8px !important;
      }
      .ym-hist-search-bar input {
        flex: 1 1 auto !important;
        min-width: 0 !important;
        font-size: 16px !important;
      }
      .ym-hist-search-bar button {
        flex: 0 0 auto !important;
        padding: 9px 16px !important;
        font-size: 15.5px !important;
        font-weight: 400 !important;
      }
      .ym-hist-filter-row {
        display: flex !important;
        gap: 6px !important;
        margin-bottom: 10px !important;
      }
      .ym-hist-filter-row select {
        flex: 1 1 auto !important;
        min-width: 0 !important;
        padding: 9px 10px !important;
        border-radius: 9px !important;
        background: #0f172a !important;
        color: #f8fafc !important;
        border: 1.5px solid #475569 !important;
        font-size: 15.5px !important;
      }
      .ym-hist-filter-row button {
        flex: 0 0 auto !important;
        padding: 9px 14px !important;
        font-size: 15px !important;
        font-weight: 400 !important;
        background: #1e293b !important;
        border: 1px solid #475569 !important;
        color: #e2e8f0 !important;
      }
      .ym-hist-results {
        max-height: 44vh !important;
        overflow-y: auto !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 7px !important;
      }
      .ym-hist-empty {
        text-align: center !important;
        padding: 18px 10px !important;
        font-size: 14.5px !important;
        color: #94a3b8 !important;
        background: rgba(15, 23, 42, 0.55) !important;
        border: 1px dashed #475569 !important;
        border-radius: 10px !important;
        line-height: 1.55 !important;
      }
      .ym-hist-item {
        width: 100% !important;
        text-align: left !important;
        padding: 10px 12px !important;
        border-radius: 10px !important;
        background: #132038 !important;
        border: 1.5px solid #334155 !important;
        color: #f8fafc !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 3px !important;
      }
      .ym-hist-item-top {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 8px !important;
        font-size: 15.5px !important;
        color: #ffffff !important;
      }
      .ym-hist-item-sub {
        font-size: 13.5px !important;
        color: #93c5fd !important;
      }
      .ym-hist-item-memo {
        font-size: 12.5px !important;
        color: #cbd5e1 !important;
      }

      /* 過去履歴 閲覧専用プレビューモーダル */
      #ymHistPreviewBackdrop {
        position: fixed !important;
        inset: 0 !important;
        background: rgba(2, 6, 23, 0.88) !important;
        display: none !important;
        align-items: center !important;
        justify-content: center !important;
        padding: 10px !important;
        z-index: 99998 !important;
      }
      #ymHistPreviewBackdrop.open {
        display: flex !important;
      }
      .ym-hp-box {
        width: 100% !important;
        max-width: 520px !important;
        max-height: 93vh !important;
        display: flex !important;
        flex-direction: column !important;
        background: #0c1e3e !important;
        color: #f8fafc !important;
        border: 2px solid #38bdf8 !important;
        border-radius: 16px !important;
        padding: 12px !important;
        box-sizing: border-box !important;
      }
      .ym-hp-head {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 8px !important;
        margin-bottom: 10px !important;
      }
      .ym-hp-title {
        font-size: 17px !important;
        color: #ffffff !important;
      }
      .ym-hp-readonly-badge {
        display: inline-block !important;
        margin-left: 6px !important;
        padding: 2px 8px !important;
        border-radius: 999px !important;
        font-size: 12px !important;
        background: rgba(56, 189, 248, 0.18) !important;
        border: 1px solid #38bdf8 !important;
        color: #7dd3fc !important;
      }
      .ym-hp-del-wrap {
        margin-top: 8px !important;
        padding-top: 12px !important;
        border-top: 1px dashed #334155 !important;
      }
      .ym-hp-del-btn {
        width: 100% !important;
        padding: 11px 12px !important;
        font-size: 15px !important;
        font-weight: 400 !important;
        border-radius: 10px !important;
        background: rgba(127, 29, 29, 0.52) !important;
        border: 1.5px solid rgba(248, 113, 113, 0.75) !important;
        color: #fecaca !important;
        white-space: nowrap !important;
      }
      .ym-hp-body {
        flex: 1 1 auto !important;
        overflow-y: auto !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 12px !important;
        padding-right: 2px !important;
      }
      .ym-hp-img-card {
        display: flex !important;
        align-items: center !important;
        gap: 12px !important;
        padding: 9px 10px !important;
        border-radius: 11px !important;
        background: #0f172a !important;
        border: 1.5px solid #38bdf8 !important;
      }
      .ym-hp-thumb {
        width: 82px !important;
        height: 106px !important;
        object-fit: cover !important;
        border-radius: 7px !important;
        border: 1px solid #64748b !important;
        flex-shrink: 0 !important;
        cursor: zoom-in !important;
        background: #020617 !important;
      }
      .ym-hp-img-meta {
        flex: 1 1 auto !important;
        min-width: 0 !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 7px !important;
      }
      .ym-hp-img-title {
        font-size: 15px !important;
        color: #e0f2fe !important;
      }
      .ym-hp-zoom-btn {
        padding: 8px 12px !important;
        border-radius: 999px !important;
        background: #1d4ed8 !important;
        border: 1.5px solid #93c5fd !important;
        color: #ffffff !important;
        font-size: 14.5px !important;
        font-weight: 400 !important;
        align-self: flex-start !important;
      }
      .ym-hp-section-label {
        font-size: 14.5px !important;
        color: #93c5fd !important;
        padding-left: 4px !important;
        margin-bottom: -4px !important;
      }
      .ym-hp-boat {
        background: #0f172a !important;
        border: 1.5px solid #475569 !important;
        border-radius: 12px !important;
        padding: 10px !important;
      }
      .ym-hp-boat-name {
        text-align: center !important;
        font-size: 16.5px !important;
        color: #7dd3fc !important;
        padding-bottom: 6px !important;
        margin-bottom: 8px !important;
        border-bottom: 1px solid #334155 !important;
      }
      .ym-hp-grid {
        display: grid !important;
        grid-template-columns: 1fr 1fr !important;
        gap: 8px !important;
      }
      .ym-hp-side-head {
        text-align: center !important;
        font-size: 14px !important;
        color: #cbd5e1 !important;
        margin-bottom: 5px !important;
      }
      .ym-hp-seat {
        display: flex !important;
        align-items: center !important;
        gap: 5px !important;
        padding: 5px 6px !important;
        margin-bottom: 4px !important;
        border-radius: 7px !important;
        background: #172554 !important;
        border: 1px solid #334155 !important;
        font-size: 14px !important;
        color: #f8fafc !important;
      }
      .ym-hp-seat.is-empty {
        background: rgba(15, 23, 42, 0.6) !important;
        color: #64748b !important;
      }
      .ym-hp-seat.is-hit {
        background: #1e3a8a !important;
        border: 2px solid #fde047 !important;
        color: #fef08a !important;
      }
      .ym-hp-seat-num {
        width: 20px !important;
        flex: 0 0 20px !important;
        color: #94a3b8 !important;
        font-size: 13px !important;
      }
      .ym-hp-guest-box {
        background: #0f172a !important;
        border: 1.5px solid #475569 !important;
        border-radius: 12px !important;
        padding: 10px !important;
      }
      .ym-hp-guest-grid {
        display: grid !important;
        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        gap: 6px !important;
      }
      .ym-hp-guest-card {
        padding: 6px 8px !important;
        border-radius: 8px !important;
        background: #1e293b !important;
        border: 1px solid #334155 !important;
        font-size: 13.5px !important;
        color: #f8fafc !important;
      }
      .ym-hp-guest-card.is-cancel {
        background: rgba(127, 29, 29, 0.35) !important;
        border-color: #b91c1c !important;
        color: #fca5a5 !important;
        text-decoration: line-through !important;
      }
      .ym-hp-guest-card.is-hit {
        border: 2px solid #fde047 !important;
        color: #fef08a !important;
      }
      .ym-hp-guest-sub {
        font-size: 11.5px !important;
        color: #94a3b8 !important;
        margin-top: 2px !important;
        word-break: break-word !important;
      }

      /* 予約票画像 全画面拡大モーダル */
      #ymHistImgZoomBackdrop {
        position: fixed !important;
        inset: 0 !important;
        background: rgba(0, 0, 0, 0.94) !important;
        display: none !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: center !important;
        padding: 12px !important;
        z-index: 99999 !important;
      }
      #ymHistImgZoomBackdrop.open {
        display: flex !important;
      }
      .ym-hp-zoom-top {
        width: 100% !important;
        max-width: 680px !important;
        display: flex !important;
        justify-content: flex-end !important;
        margin-bottom: 8px !important;
      }
      .ym-hp-zoom-scroll {
        width: 100% !important;
        max-width: 680px !important;
        max-height: 85vh !important;
        overflow: auto !important;
        text-align: center !important;
      }
     .ym-hp-zoom-scroll img {
        width: 100% !important;
        height: auto !important;
        border-radius: 8px !important;
        border: 1px solid #475569 !important;
      }

      /* 自動配置・再配置 計算中スピナーオーバーレイ */
      #ymCalcLoadingBackdrop {
        position: fixed !important;
        inset: 0 !important;
        background: rgba(2, 6, 23, 0.72) !important;
        display: none !important;
        align-items: center !important;
        justify-content: center !important;
        padding: 18px !important;
        z-index: 100000 !important;
      }
      #ymCalcLoadingBackdrop.open {
        display: flex !important;
      }
      .ym-calc-loading-box {
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 14px !important;
        min-width: 230px !important;
        padding: 24px 28px !important;
        border-radius: 18px !important;
        background: #0c1e3e !important;
        border: 2px solid #38bdf8 !important;
        box-shadow: 0 18px 40px rgba(0, 0, 0, 0.78) !important;
        color: #ffffff !important;
      }
      @keyframes ymCalcSpin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
      .ym-calc-spinner {
        width: 44px !important;
        height: 44px !important;
        border-radius: 50% !important;
        border: 4px solid rgba(56, 189, 248, 0.25) !important;
        border-top-color: #38bdf8 !important;
        animation: ymCalcSpin 0.85s linear infinite !important;
        box-sizing: border-box !important;
      }
      .ym-calc-loading-text {
        font-size: 19px !important;
        font-weight: 400 !important;
        letter-spacing: 0.04em !important;
        color: #f8fafc !important;
        text-align: center !important;
        white-space: nowrap !important;
      }

      /* 初期化など危険操作用の赤色警告ダイアログ */
      #ymDangerConfirmBackdrop {
        position: fixed !important;
        inset: 0 !important;
        background: rgba(15, 2, 2, 0.82) !important;
        display: none !important;
        align-items: center !important;
        justify-content: center !important;
        padding: 18px !important;
        z-index: 100010 !important;
      }
      #ymDangerConfirmBackdrop.open {
        display: flex !important;
      }
      .ym-danger-confirm-box {
        width: 100% !important;
        max-width: 400px !important;
        background: #1c0b0e !important;
        border: 2.5px solid #ef4444 !important;
        border-radius: 16px !important;
        padding: 20px !important;
        box-shadow: 0 20px 44px rgba(0, 0, 0, 0.85) !important;
        color: #fee2e2 !important;
      }
      .ym-danger-confirm-title {
        font-size: 19px !important;
        font-weight: 700 !important;
        color: #fca5a5 !important;
        margin-bottom: 10px !important;
        display: flex !important;
        align-items: center !important;
        gap: 8px !important;
      }
      .ym-danger-confirm-msg {
        font-size: 16.5px !important;
        line-height: 1.6 !important;
        color: #fef2f2 !important;
        white-space: pre-wrap !important;
        margin-bottom: 18px !important;
      }
      .ym-danger-confirm-actions {
        display: flex !important;
        gap: 10px !important;
        justify-content: flex-end !important;
      }
      .ym-danger-btn-cancel {
        flex: 1 !important;
        padding: 12px !important;
        border-radius: 10px !important;
        background: #334155 !important;
        color: #f8fafc !important;
        border: 1px solid #64748b !important;
        font-size: 16px !important;
      }
     .ym-danger-btn-exec {
        flex: 1 !important;
        padding: 12px !important;
        border-radius: 10px !important;
        background: #dc2626 !important;
        color: #ffffff !important;
        border: 1px solid #f87171 !important;
        font-size: 16px !important;
        font-weight: 700 !important;
      }
      .ym-hp-restore-wrap {
        margin-top: 8px !important;
        padding-top: 10px !important;
        border-top: 1px dashed #334155 !important;
      }
      .ym-hp-restore-btn {
        width: 100% !important;
        padding: 13px 14px !important;
        font-size: 16.5px !important;
        font-weight: 400 !important;
        border-radius: 10px !important;
        background: linear-gradient(180deg, #059669 0%, #047857 100%) !important;
        border: 1.5px solid #34d399 !important;
        color: #ffffff !important;
        white-space: nowrap !important;
      }
      .ym-local-backup-card {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 10px !important;
        padding: 10px 12px !important;
        border-radius: 11px !important;
        background: rgba(30, 58, 138, 0.35) !important;
        border: 1.5px solid #facc15 !important;
        margin-bottom: 10px !important;
      }
      .ym-local-backup-title {
        font-size: 15px !important;
        color: #fef08a !important;
      }
      .ym-local-backup-sub {
        font-size: 12.5px !important;
        color: #e2e8f0 !important;
        margin-top: 2px !important;
        line-height: 1.4 !important;
      }
      .ym-local-backup-btn {
        flex-shrink: 0 !important;
        padding: 9px 12px !important;
        border-radius: 999px !important;
        background: #d97706 !important;
        border: 1.5px solid #fde047 !important;
        color: #ffffff !important;
        font-size: 14.5px !important;
        font-weight: 400 !important;
        white-space: nowrap !important;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", applyStyles);
  } else {
    applyStyles();
  }
})();

let pendingBagGroup = null; // { groupId, targetCount, selectedCoords: [{ bIdx, sk, idx }] }
let bagTargetCount = 1;

function getBagTargetCount() {
  const n = parseInt(bagTargetCount, 10);
  if (Number.isNaN(n) || n < 1) return 1;
  return Math.min(30, n);
}

function setBagTargetCount(val) {
  const clamped = Math.min(30, Math.max(1, parseInt(val, 10) || 1));
  bagTargetCount = clamped;
  const inp = typeof document !== "undefined" ? document.getElementById("bagBannerCountInput") : null;
  if (inp && document.activeElement !== inp) inp.value = String(clamped);
  return clamped;
}

function resetBagCountToDefault() {
  setBagTargetCount(1);
}

function clearPendingBagSelectionsInSlot(slot) {
  if (!pendingBagGroup || !slot) return;
  pendingBagGroup.selectedCoords.forEach(pt => {
    const b = slot.boats[pt.bIdx];
    if (b && b[pt.sk] && b[pt.sk][pt.idx] && b[pt.sk][pt.idx].type === "BAG" && b[pt.sk][pt.idx].bagGroupId === pendingBagGroup.groupId) {
      b[pt.sk][pt.idx] = null;
    }
  });
}

function cancelPendingBagGroup(keepBagMode = false, resetCountToOne = true) {
  if (pendingBagGroup) {
    clearPendingBagSelectionsInSlot(getCur());
    pendingBagGroup = null;
  }
  if (!keepBagMode) deactivateBagMode();
  if (resetCountToOne) resetBagCountToDefault();
}

// 未到着の複数人予約（まだ荷物で埋まっていない分）と照合し、確認メッセージが必要なら返す
function getBagMismatchConfirmMessage(slot, targetCount) {
  const count = Number(targetCount) || 1;
  if (count < 2) return "";
  const s = slot || getCur();

  const unarrivedBySize = new Map();
  getActiveGuests(s).forEach(g => {
    const cnt = getBoardGuestCount(g);
    if (!cnt || cnt < 2) return;
    const assigned = countAssignedSeatsForGuestInSlot(s, g.id);
    if (assigned < cnt) {
      unarrivedBySize.set(cnt, (unarrivedBySize.get(cnt) || 0) + 1);
    }
  });

  const pendingId = pendingBagGroup ? String(pendingBagGroup.groupId) : null;
  const placedBagBySize = new Map();
  getPlacedBagGroups(s).forEach(bg => {
    if (pendingId && String(bg.groupId) === pendingId) return;
    if (bg.count >= 2 && bg.size >= 2) {
      placedBagBySize.set(bg.size, (placedBagBySize.get(bg.size) || 0) + 1);
    }
  });

  const remMultiEntries = [];
  let hasExactMatch = false;
  let hasLargerReserve = false;

  unarrivedBySize.forEach((needCnt, sz) => {
    const rem = Math.max(0, needCnt - (placedBagBySize.get(sz) || 0));
    if (rem > 0) {
      remMultiEntries.push([sz, rem]);
      if (sz === count) hasExactMatch = true;
      if (sz > count) hasLargerReserve = true;
    }
  });

  // 1. ぴったり同じ人数の未到着予約がある場合は確認なしで通す
  if (hasExactMatch) return "";

  remMultiEntries.sort((a, b) => b[0] - a[0]);
  const summaryText = remMultiEntries.length > 0
    ? `未到着の複数人予約：${remMultiEntries.map(([sz, c]) => `${sz}名×${c}`).join("・")}`
    : "未到着の複数人予約はありません";

  // 2. 予約にない人数だが、それより大きい予約がある場合（当日1名減など）
  if (hasLargerReserve) {
    return `未到着の予約に「${count}名組」はありません。\n（${summaryText}）\n\n当日人数減などの変更でしょうか？このまま「${count}人分の荷物」として配置しますか？`;
  }

  // 3. 予約の最大人数より大きい、または複数人予約がない場合
  return `未到着の予約に「${count}名組」はありません。\n（${summaryText}）\n\n予約漏れや入力ミスの可能性がありますが、このまま「${count}人分の荷物」として配置しますか？`;
}

function applyBagTargetCountChange(nextCount) {
  const count = setBagTargetCount(nextCount);
  const curSlot = getCur();

  state.markMode = "BAG";
  state.selShopBlockId = null;
  state.activeShopDraftBlockId = null;
  state.shopSlotSize = null;
  state.customSplitMode = false;
  state.selId = null;

  if (count === 1) {
    if (pendingBagGroup) {
      clearPendingBagSelectionsInSlot(curSlot);
      pendingBagGroup = null;
    }
    render();
    return;
  }

  if (pendingBagGroup && pendingBagGroup.selectedCoords.length < count) {
    pendingBagGroup.targetCount = count;
    pendingBagGroup.confirmedMismatch = false;
    pendingBagGroup.selectedCoords.forEach(pt => {
      const b = curSlot && curSlot.boats[pt.bIdx];
      const cell = b && b[pt.sk] && b[pt.sk][pt.idx];
      if (cell && cell.type === "BAG" && cell.bagGroupId === pendingBagGroup.groupId) {
        cell.bagGroupSize = count;
      }
    });
  } else {
    if (pendingBagGroup) {
      clearPendingBagSelectionsInSlot(curSlot);
    }
    pendingBagGroup = {
      groupId: makeUniqueId("baggrp"),
      targetCount: count,
      selectedCoords: [],
      confirmedMismatch: false
    };
  }
  render();
}

function adjustBagBannerCount(delta) {
  const next = Math.min(30, Math.max(1, getBagTargetCount() + delta));
  if (next === getBagTargetCount()) return;
  applyBagTargetCountChange(next);
}function onBagBannerCountFocus(inputEl) {
  if (!inputEl) return;
  inputEl.value = "";
}

function onBagBannerCountInput(inputEl) {
  if (!inputEl) return;
  const raw = String(inputEl.value || "").replace(/[^0-9]/g, "");
  if (inputEl.value !== raw) inputEl.value = raw;
}

let _bagConfirmLock = false;
function onBagBannerCountConfirm(inputEl) {
  if (!inputEl || _bagConfirmLock) return;
  _bagConfirmLock = true;
  try {
    const raw = String(inputEl.value || "").replace(/[^0-9]/g, "");
    const next = raw ? Math.min(30, Math.max(1, parseInt(raw, 10) || 1)) : getBagTargetCount();
    inputEl.value = String(next);
    if (document.activeElement === inputEl) {
      inputEl.blur();
    }
    if (next !== getBagTargetCount() || (next >= 2 && !pendingBagGroup)) {
      applyBagTargetCountChange(next);
    } else {
      syncBagFixedTopBanner();
    }
  } finally {
    setTimeout(() => { _bagConfirmLock = false; }, 120);
  }
}

function getBagGroupSize(c) {
  if (!c || c.type !== "BAG") return 1;
  const n = Number(c.bagGroupSize);
  return Number.isInteger(n) && n >= 1 ? n : 1;
}

function formatBagSeatLabel(c) {
  const sz = getBagGroupSize(c);
  const labelText = sz > 1 ? `荷物 (${sz}人分)` : "荷物";
  return `<span class="bag-seat-line"><span class="bag-dot-mark">■</span> ${labelText}</span>`;
}
function recalculateBagGroupCount(slot, bagGroupId) {
  if (!slot || !bagGroupId) return 0;
  const matchingSeats = [];
  (slot.boats || []).forEach(b => ["leftSeats", "rightSeats"].forEach(sk => {
    (b[sk] || []).forEach(cell => {
      if (cell && cell.type === "BAG" && cell.bagGroupId === bagGroupId) matchingSeats.push(cell);
    });
  }));
  const newSize = matchingSeats.length;
  matchingSeats.forEach(cell => { cell.bagGroupSize = newSize; });
  return newSize;
}

function checkAndPromptReassignAfterBagDecrease(slot, oldSize, newSize) {
  if (!slot || oldSize <= newSize || oldSize < 2) return;
  const hasAuto = (slot.boats || []).some(b => ["leftSeats", "rightSeats"].some(sk =>
    (b[sk] || []).some(cell => cell && ((cell.type === "ASSIGNED" && cell.autoAssigned) || isAutoPlacedShopSeat(cell)))
  ));
  if (!hasAuto) return;
  const hasUnplacedMatchingParty = getActiveGuests(slot).some(g => {
    const cnt = getBoardGuestCount(g);
    return cnt === oldSize && countAssignedSeatsForGuestInSlot(slot, g.id) < cnt;
  });
  if (hasUnplacedMatchingParty) return;
  const detail = newSize > 0
    ? `${oldSize}人分の荷物が残り ${newSize}人分 になりました。`
    : `${oldSize}人分の荷物が解除されました。`;
  showCustomConfirm(
    `${detail}\nこれまでの自動配置と合わなくなる可能性があります。再度、自動配置を行いますか？`,
    () => { runAutoPlaceMultiShopBlocks(true); }
  );
}

// 最上部に固定表示する荷物モード解除帯＆人数ステッパーの同期
function syncBagFixedTopBanner() {
  if (typeof document === "undefined") return;
  const cur = getCur();
  const shouldShow = Boolean(cur && cur.step === "seats" && (state.markMode === "BAG" || pendingBagGroup));
  let banner = document.getElementById("bagFixedTopBanner");

  if (!shouldShow) {
    if (banner) banner.remove();
    document.body.classList.remove("has-bag-fixed-banner");
    return;
  }

  if (!banner) {
    banner = document.createElement("div");
    banner.id = "bagFixedTopBanner";
    banner.className = "bag-mode-fixed-top-banner";
    banner.innerHTML = `
      <button type="button" id="bagBannerOffArea" class="bag-banner-off-area" onclick="turnOffBagModeFromBanner()">
        <span id="bagBannerLine1" class="bag-mode-fixed-line1"></span>
        <span id="bagBannerLine2" class="bag-mode-fixed-line2"></span>
      </button>
      <div class="bag-banner-stepper" role="group" aria-label="荷物の人数変更">
        <button type="button" id="bagBannerMinusBtn" class="bag-step-btn" onclick="adjustBagBannerCount(-1)" aria-label="1人減らす">−</button>
        <label class="bag-banner-count-box" for="bagBannerCountInput" title="タップして直接入力">
          <input type="tel" id="bagBannerCountInput" inputmode="numeric" pattern="[0-9]*" enterkeyhint="done" value="1" aria-label="荷物の人数" onfocus="onBagBannerCountFocus(this)" oninput="onBagBannerCountInput(this)" onkeydown="if(event.key==='Enter'||event.keyCode===13){event.preventDefault();onBagBannerCountConfirm(this);}" onblur="onBagBannerCountConfirm(this)" />
          <span>人分</span>
        </label>
        <button type="button" id="bagBannerPlusBtn" class="bag-step-btn" onclick="adjustBagBannerCount(1)" aria-label="1人増やす">＋</button>
      </div>
    `;
    document.body.appendChild(banner);
  }

  const count = getBagTargetCount();
  const line1 = document.getElementById("bagBannerLine1");
  const line2 = document.getElementById("bagBannerLine2");
  const minusBtn = document.getElementById("bagBannerMinusBtn");
  const plusBtn = document.getElementById("bagBannerPlusBtn");
  const countInp = document.getElementById("bagBannerCountInput");

  if (line1 && line2) {
    if (pendingBagGroup) {
      const picked = pendingBagGroup.selectedCoords.length;
      const total = pendingBagGroup.targetCount;
      line1.innerHTML = `<span class="bag-mode-sq-mark">■</span><span class="bag-mode-label-white">荷物</span><span class="bag-mode-on-chars">${picked}/${total}席 選択中</span>`;
      line2.textContent = "ここをタップでキャンセル";
    } else {
      line1.innerHTML = `<span class="bag-mode-sq-mark">■</span><span class="bag-mode-label-white">荷物モード</span><span class="bag-mode-on-chars">オン</span>`;
      line2.textContent = "ここをタップでオフ";
    }
  }
 if (minusBtn) minusBtn.disabled = count <= 1;
  if (plusBtn) plusBtn.disabled = count >= 30;
  if (countInp && document.activeElement !== countInp) {
    countInp.value = String(count);
  }
  document.body.classList.add("has-bag-fixed-banner");
}function enhanceGuestListModalLayout() {
  // 予約一覧の描画と区切り線は seat-scan.js の renderGuestListModal() で一元管理
}
window.enhanceGuestListModalLayout = enhanceGuestListModalLayout;

// 見出しなし・黒めの濃紺・大きめの細字カスタム確認ダイアログ
function showCustomConfirm(message, onOk, onCancel) {
  let backdrop = document.getElementById("ymConfirmBackdrop");
  if (!backdrop) {
    backdrop = document.createElement("div");
    backdrop.id = "ymConfirmBackdrop";
    backdrop.innerHTML = `
      <div class="ym-confirm-box" role="dialog" aria-modal="true">
        <div id="ymConfirmMsg" class="ym-confirm-msg"></div>
        <div class="ym-confirm-actions">
          <button type="button" id="ymConfirmCancelBtn" class="ym-confirm-btn cancel">キャンセル</button>
          <button type="button" id="ymConfirmOkBtn" class="ym-confirm-btn ok">OK</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
  }
  const msgEl = document.getElementById("ymConfirmMsg");
  const cancelBtn = document.getElementById("ymConfirmCancelBtn");
  const okBtn = document.getElementById("ymConfirmOkBtn");

  msgEl.textContent = String(message || "");
  backdrop.classList.add("open");

  const closeDialog = () => {
    backdrop.classList.remove("open");
    cancelBtn.onclick = null;
    okBtn.onclick = null;
    backdrop.onclick = null;
  };

  cancelBtn.onclick = () => {
    closeDialog();
    if (typeof onCancel === "function") onCancel();
  };
  backdrop.onclick = (e) => {
    if (e.target === backdrop) {
      closeDialog();
      if (typeof onCancel === "function") onCancel();
    }
  };
  okBtn.onclick = () => {
    closeDialog();
    if (typeof onOk === "function") onOk();
  };
}
function getSharedApiKey() {
  return (localStorage.getItem("fishing_api_key") || localStorage.getItem("gemini_api_key") || "").trim();
}

function setSharedApiKey(val) {
  const cleaned = (val || "").trim();
  if (cleaned) {
    localStorage.setItem("fishing_api_key", cleaned);
    localStorage.setItem("gemini_api_key", cleaned);
  } else {
    localStorage.removeItem("fishing_api_key");
    localStorage.removeItem("gemini_api_key");
  }
}

function getActiveSharedModelInfo() {
  const MODEL_DESC_MAP = {
    "gemini-4-hydrogen": "最先端・高精度解析",
    "gemini-4-argon": "高速・バランス型",
    "gemini-4-neon": "超高速・軽量",
    "gemini-4-carbon": "標準・安定型"
  };

  const rawSaved = (localStorage.getItem("fishing_ai_model") || localStorage.getItem("gemini_seat_model") || "").trim();
  const list = typeof window.getAiModelList === "function"
    ? window.getAiModelList()
    : (Array.isArray(window.AI_MODEL_LIST) ? window.AI_MODEL_LIST : []);

  const matched = list.find(m => {
    if (!m) return false;
    const key = rawSaved.toLowerCase();
    return (
      String(m.value || "").toLowerCase() === key ||
      String(m.id || "").toLowerCase() === key ||
      String(m.label || "").toLowerCase() === key
    );
  });

  const fallbackId = (list[0] && (list[0].id || list[0].value)) || "gemini-4-hydrogen";
  const resolvedRaw = typeof window.getActualModelName === "function"
    ? window.getActualModelName(rawSaved || fallbackId)
    : (rawSaved || fallbackId);

  const modelId = String(resolvedRaw || fallbackId)
    .replace(/^models\//i, "")
    .replace(/[（(].*$/, "")
    .trim() || "gemini-4-hydrogen";

  const matchedDesc = matched && matched.desc ? String(matched.desc).trim() : "";
  const matchedLabel = matched
    ? String(matched.label || "").replace(/（追加）/g, "").trim()
    : "";

  let featureText = matchedDesc || MODEL_DESC_MAP[modelId.toLowerCase()] || "";
  if (!featureText && matchedLabel && matchedLabel.toLowerCase() !== modelId.toLowerCase()) {
    const parenMatch = matchedLabel.match(/[（(]([^）)]+)[）)]/);
    featureText = parenMatch ? parenMatch[1].trim() : matchedLabel;
  }

  const displayLabel = featureText ? `${modelId} (${featureText})` : modelId;
  return { modelId, displayLabel };
}

function refreshActiveModelDisplay() {
  const el = document.getElementById("activeModelDisplay");
  if (el) el.textContent = getActiveSharedModelInfo().displayLabel;
}

function getBoatSortIndex(name) {
  const idx = BOAT_LIST.indexOf(name);
  return idx >= 0 ? idx : 999;
}

function sortBoatsByStandardOrder(arr) {
  return [...(arr || [])].sort((a, b) => getBoatSortIndex(a.name) - getBoatSortIndex(b.name));
}

function getTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getBoatCode(boatName) {
  if (!boatName) return "";
  if (boatName.includes("32")) return "32";
  if (boatName.includes("31")) return "31";
  if (boatName.includes("27")) return "27";
  if (boatName.includes("25")) return "25";
  return "";
}

function formatFormalBoatTitleHtml(boatName) {
  const name = String(boatName || "").trim();
  const titleSuffix = `<span class="boat-title-gap"></span>【座席表】`;
  if (name === "31号船") return `第31<span class="boat-name-gap"></span>山下丸${titleSuffix}`;
  if (name === "32号船") return `第32<span class="boat-name-gap"></span>山下丸${titleSuffix}`;
  if (name === "27号船") return `第27<span class="boat-name-gap"></span>山下丸${titleSuffix}`;
  if (name === "25号船") return `第25<span class="boat-name-gap"></span>山下丸${titleSuffix}`;
  if (name === "智丸") return `智丸${titleSuffix}`;
  return `${name}${titleSuffix}`;
}

function formatFormalBoatNameOnlyHtml(boatName) {
  const name = String(boatName || "").trim();
  if (name === "31号船") return `第31<span class="boat-name-gap"></span>山下丸`;
  if (name === "32号船") return `第32<span class="boat-name-gap"></span>山下丸`;
  if (name === "27号船") return `第27<span class="boat-name-gap"></span>山下丸`;
  if (name === "25号船") return `第25<span class="boat-name-gap"></span>山下丸`;
  if (name === "智丸") return `智丸`;
  return name;
}

function buildBoatBowBgHtml(code, uidKey) {
  const palettes = {
    "31": { stops: ["#7a2252", "#b83b7a", "#ff85c0", "#ff85c0", "#b83b7a", "#7a2252"], border: "#ffc2e0" },
    "32": { stops: ["#172554", "#2563eb", "#60a5fa", "#60a5fa", "#2563eb", "#172554"], border: "#93c5fd" },
    "27": { stops: ["#0c2e28", "#115e4b", "#10b981", "#10b981", "#115e4b", "#0c2e28"], border: "#6ee7b7" },
    "25": { stops: ["#1b331d", "#264728", "#3d6b35", "#3d6b35", "#264728", "#1b331d"], border: "#86efac" },
    "other": { stops: ["#192233", "#24314a", "#475569", "#475569", "#24314a", "#192233"], border: "#cbd5e1" }
  };
  const p = palettes[code] || palettes.other;
  const gradId = `bowGrad_${code || "other"}_${uidKey}`;
  const cssGrad = `linear-gradient(90deg, ${p.stops[0]} 0%, ${p.stops[1]} 14%, ${p.stops[2]} 38%, ${p.stops[3]} 62%, ${p.stops[4]} 86%, ${p.stops[5]} 100%)`;
  const fillPath = "M 0 56 L 0 50 Q 0 43 7 40 L 109 4 Q 116 1 124 1 L 236 1 Q 244 1 251 4 L 353 40 Q 360 43 360 50 L 360 56 Z";
  const strokePath = "M 1 56 L 1 50 Q 1 43 8 40 L 109 4 Q 116 1 124 1 L 236 1 Q 244 1 251 4 L 352 40 Q 359 43 359 50 L 359 56";

  return `<div class="boat-hull-bg" aria-hidden="true"><svg class="boat-bow-cap" viewBox="0 0 360 56" preserveAspectRatio="none"><defs><linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="${p.stops[0]}"/><stop offset="14%" stop-color="${p.stops[1]}"/><stop offset="38%" stop-color="${p.stops[2]}"/><stop offset="62%" stop-color="${p.stops[3]}"/><stop offset="86%" stop-color="${p.stops[4]}"/><stop offset="100%" stop-color="${p.stops[5]}"/></linearGradient></defs><path d="${fillPath}" fill="url(#${gradId})"/><path d="${strokePath}" fill="none" stroke="${p.border}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg><div class="boat-hull-body-bg" style="background:${cssGrad}; border-left:2px solid ${p.border}; border-right:2px solid ${p.border}; border-bottom:2px solid ${p.border};"></div></div>`;
}

function helmIconSvgHtml() {
  return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2.1"/><line x1="12" y1="2.2" x2="12" y2="9.9"/><line x1="12" y1="14.1" x2="12" y2="21.8"/><line x1="2.2" y1="12" x2="9.9" y2="12"/><line x1="14.1" y1="12" x2="21.8" y2="12"/><line x1="5.1" y1="5.1" x2="10.5" y2="10.5"/><line x1="13.5" y1="13.5" x2="18.9" y2="18.9"/><line x1="18.9" y1="5.1" x2="13.5" y2="10.5"/><line x1="10.5" y1="13.5" x2="5.1" y2="18.9"/></svg>`;
}

function closeIconSvgHtml() {
  return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>`;
}

function normalizeFishLabel(raw) {
  const s = String(raw || "不明").trim() || "不明";
  if (s === "皮" || s === "カワ") return "カワハギ";
  return s;
}

function extractSeatAndExportNote(rawNote) {
  return String(rawNote || "")
    .split("/")
    .map(s => s.trim())
    .filter(s => s && !s.includes("前日場所取") && s !== "カラ")
    .join(" / ");
}

// 釣果記録アプリ（乗船名簿）への転送専用：貸し竿（竿○）のみを抽出し、前日場所取・殻・C/W/BY/T/JK・船指定などは送らない
function extractExportOnlyNote(rawNote) {
  return String(rawNote || "")
    .split(/[\/／、,\s]+/)
    .map(s => s.trim())
    .filter(s => {
      if (!s) return false;
      if (s.includes("前日場所取") || s.includes("場所取")) return false;
      if (s === "カラ" || s === "殻" || s.includes("殻")) return false;
      if (/^(?:C\d*|W|BY|T|JK\d*)$/i.test(s)) return false;
      return /^竿\d*$/.test(s);
    })
    .join(" / ");
}

function parseSubCodes(subText) {
  const raw = String(subText || "").trim();
  if (!raw) return { hasTrain: false, tokens: [] };
  const tokens = raw.split(/[\s,、／\/]+/).map(s => s.trim()).filter(Boolean);
  const hasTrain = tokens.some(tok => /^T(\d*)$/i.test(tok));
  return { hasTrain, tokens };
}

function createEmptyFishSlot(fishName) {
  return {
    fish: fishName || "不明",
    step: "verify",
    ocrWrittenTotal: null,
    ocrBoatSplits: [],
    view: "overview",
    boats: [],
    guests: []
  };
}

function formatOcrBoatSplitSuffix(slot) {
  const splits = (slot && Array.isArray(slot.ocrBoatSplits))
    ? slot.ocrBoatSplits.map(n => Number(n)).filter(n => Number.isInteger(n) && n >= 1)
    : [];
  if (splits.length < 2) return "";
  return `（${splits.length}隻：${splits.join("・")}）`;
}

let _boatSplitDraftCount = 1;
let _boatSplitDraftValues = [];

function renderBoatSplitsModalBody() {
  const countRow = document.getElementById("ymBoatSplitCountRow");
  const inputsWrap = document.getElementById("ymBoatSplitInputsWrap");
  if (!countRow || !inputsWrap) return;

  const opts = [
    { val: 1, label: "1隻（なし）" },
    { val: 2, label: "2隻" },
    { val: 3, label: "3隻" },
    { val: 4, label: "4隻" }
  ];
  countRow.innerHTML = opts.map(o => {
    const active = _boatSplitDraftCount === o.val;
    return `<button type="button" onclick="selectBoatSplitsCount(${o.val})" style="flex:1; padding:10px 4px; border-radius:10px; font-size:15px; font-weight:400; white-space:nowrap; background:${active ? '#1d4ed8' : '#172554'}; color:#ffffff; border:1.5px solid ${active ? '#93c5fd' : '#475569'};">${o.label}</button>`;
  }).join("");

  if (_boatSplitDraftCount < 2) {
    inputsWrap.innerHTML = `<div style="text-align:center; padding:14px 8px; font-size:15px; color:#94a3b8; background:rgba(15,23,42,0.65); border-radius:10px; border:1px dashed #475569;">1隻のみ（複数隻メモを表示しません）</div>`;
    return;
  }

  let html = `<div style="display:grid; grid-template-columns:repeat(${_boatSplitDraftCount}, minmax(0, 1fr)); gap:8px;">`;
  for (let i = 0; i < _boatSplitDraftCount; i++) {
    const v = _boatSplitDraftValues[i] !== undefined ? _boatSplitDraftValues[i] : "";
    html += `
      <div style="display:flex; flex-direction:column; align-items:center; gap:4px; padding:8px 6px; border-radius:10px; background:rgba(15,23,42,0.8); border:1px solid #475569;">
        <span style="font-size:13.5px; color:#93c5fd;">${i + 1}隻目</span>
        <input type="tel" inputmode="numeric" pattern="[0-9]*" id="ymBoatSplitInp_${i}" value="${v}" placeholder="人数" onfocus="this.select();" oninput="this.value=this.value.replace(/[^0-9]/g,''); _boatSplitDraftValues[${i}]=this.value;" style="width:100%; text-align:center; font-size:21px; padding:6px 4px; border-radius:8px; background:#0b1324; color:#ffffff; border:1.5px solid #38bdf8; box-sizing:border-box;" />
      </div>
    `;
  }
  html += `</div>`;
  inputsWrap.innerHTML = html;
}

function selectBoatSplitsCount(cnt) {
  const next = Math.min(4, Math.max(1, Number(cnt) || 1));
  if (_boatSplitDraftCount >= 2) {
    for (let i = 0; i < _boatSplitDraftCount; i++) {
      const el = document.getElementById(`ymBoatSplitInp_${i}`);
      if (el) _boatSplitDraftValues[i] = el.value;
    }
  }
  _boatSplitDraftCount = next;
  while (_boatSplitDraftValues.length < next) _boatSplitDraftValues.push("");
  renderBoatSplitsModalBody();
}

function closeBoatSplitsEditModal() {
  const bd = document.getElementById("ymBoatSplitBackdrop");
  if (bd) bd.remove();
}

function saveBoatSplitsEdit() {
  const cur = getCur();
  if (_boatSplitDraftCount < 2) {
    cur.ocrBoatSplits = [];
    closeBoatSplitsEditModal();
    save();
    render();
    toast("複数隻の配船メモをクリアしました");
    return;
  }

  const parsed = [];
  for (let i = 0; i < _boatSplitDraftCount; i++) {
    const el = document.getElementById(`ymBoatSplitInp_${i}`);
    const n = parseInt(el ? el.value : _boatSplitDraftValues[i], 10);
    if (!Number.isInteger(n) || n < 1 || n > 30) {
      toast(`${i + 1}隻目の人数（1〜30）を入力してください`, "alert");
      if (el) el.focus();
      return;
    }
    parsed.push(n);
  }

  cur.ocrBoatSplits = parsed;
  closeBoatSplitsEditModal();
  save();
  render();
  toast(`配船メモを「${parsed.length}隻：${parsed.join("・")}」に更新しました`);
}

function openBoatSplitsEditModal() {
  const cur = getCur();
  const existing = (cur && Array.isArray(cur.ocrBoatSplits))
    ? cur.ocrBoatSplits.map(n => Number(n)).filter(n => Number.isInteger(n) && n >= 1)
    : [];

  _boatSplitDraftCount = existing.length >= 2 ? Math.min(4, existing.length) : 2;
  _boatSplitDraftValues = existing.length >= 2 ? existing.slice(0, 4).map(String) : ["", ""];

  let bd = document.getElementById("ymBoatSplitBackdrop");
  if (bd) bd.remove();
  bd = document.createElement("div");
  bd.id = "ymBoatSplitBackdrop";
  bd.style.cssText = "position:fixed;inset:0;background:rgba(2,6,23,0.8);display:flex;align-items:center;justify-content:center;padding:16px;z-index:99999;";
  bd.innerHTML = `
    <div class="ym-confirm-box" role="dialog" aria-modal="true" style="max-width:420px; padding:20px 18px 18px;">
      <div style="font-size:19px; font-weight:400; color:#ffffff; margin-bottom:4px;">複数隻の配船メモ（${cur.fish}）</div>
      <div style="font-size:13.5px; color:#93c5fd; margin-bottom:14px;">隻数と各船の人数を入力すると、ステップ2の予約人数欄に表示されます。</div>
      <div id="ymBoatSplitCountRow" style="display:flex; gap:6px; margin-bottom:12px;"></div>
      <div id="ymBoatSplitInputsWrap" style="margin-bottom:18px;"></div>
      <div class="ym-confirm-actions">
        <button type="button" class="ym-confirm-btn cancel" onclick="closeBoatSplitsEditModal()">キャンセル</button>
        <button type="button" class="ym-confirm-btn ok" onclick="saveBoatSplitsEdit()">保存</button>
      </div>
    </div>
  `;
  bd.onclick = (e) => {
    if (e.target === bd) closeBoatSplitsEditModal();
  };
  document.body.appendChild(bd);
  renderBoatSplitsModalBody();
}

let state = {
  savedDate: getTodayStr(),
  ocrLoaded: false,
  ocrImage: null,
  menuCollapsed: false,
  parsedSheetOpen: false,
  sortMode: "desc",
  markMode: null,
  shopSlotSize: null,
 activeShopDraftBlockId: null,
  selShopBlockId: null,
  selBagTarget: null,
  customSplitMode: false,
  seatEditMode: false,
  seatSwapMode: false,
  swapSource: null,
  detailToolsOpen: false,
  guestEditMode: false,
  selId: null,
  activeFish: "不明",
  fishList: ["不明"],
  fishData: {
    "不明": createEmptyFishSlot("不明")
  }
};

function getCur() {
  if (!state.fishData[state.activeFish]) {
    const firstKey = state.fishList[0] || "不明";
    if (!state.fishData[firstKey]) {
      state.fishData[firstKey] = createEmptyFishSlot(firstKey);
    }
    state.activeFish = firstKey;
  }
  return state.fishData[state.activeFish];
}

function isGuestCancelled(g) { return Boolean(g && g.cancelled); }
function getActiveGuests(slot) {
  const s = slot || getCur();
  return (s.guests || []).filter(g => !isGuestCancelled(g));
}

function getBoardGuestCount(g) {
  if (!g || g.count === null || g.count === undefined || g.count === "") return null;
  const n = Number(g.count);
  return Number.isInteger(n) && n >= 1 ? n : null;
}

function isBoardGuestCountUnknown(g) {
  if (!g || isGuestCancelled(g)) return false;
  return getBoardGuestCount(g) === null;
}

function isBoardGuestNameUnknown(g) {
  if (!g || isGuestCancelled(g)) return false;
  if (g.nameUnknown === true) return true;
  const s = String(g.name || "").trim();
  return !s || /^(?:不明|未確定|要確認|名前不明|名前未確認|[?？]+)$/.test(s);
}

function handCircleSvgHtml() {
  return `<svg class="hand-circle-svg" viewBox="0 0 120 44" preserveAspectRatio="none" aria-hidden="true"><path d="M10,22 C9,8 34,3 62,4 C92,5 112,11 111,23 C110,35 86,41 58,40 C28,39 11,34 10,22 Z" fill="none" stroke="#fbbf24" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.95" /></svg>`;
}

function cancelCrossSvgHtml() {
  return `<svg class="cancel-x-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="8" y1="8" x2="92" y2="92" stroke="#ef4444" stroke-width="7" stroke-linecap="round" opacity="0.88" /><line x1="92" y1="8" x2="8" y2="92" stroke="#ef4444" stroke-width="7" stroke-linecap="round" opacity="0.88" /></svg>`;
}

function privacyFullCrossSvgHtml() {
  return `<svg class="priv-full-x-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="0" y1="0" x2="100" y2="100" stroke="#cbd5e1" stroke-width="1.6" vector-effect="non-scaling-stroke" opacity="0.72" /><line x1="100" y1="0" x2="0" y2="100" stroke="#cbd5e1" stroke-width="1.6" vector-effect="non-scaling-stroke" opacity="0.72" /></svg>`;
}

function applyBoatBodyTheme() {
  const prevBagFixed = document.body.classList.contains("has-bag-fixed-banner");
  document.body.className = "";
  if (prevBagFixed) document.body.classList.add("has-bag-fixed-banner");
  const cur = getCur();
  if (cur.step === "seats") {
    document.body.classList.add("has-bottom-bar");
    if (cur.view !== "overview") {
      const code = getBoatCode(cur.view);
      if (code) document.body.classList.add(`theme-${code}`);
    }
  }
}

function captureSnapshot(label) {
  return {
    label,
    fishData: JSON.parse(JSON.stringify(state.fishData)),
    fishList: [...state.fishList],
    activeFish: state.activeFish
  };
}

function pushUndo(actionLabel) {
  undoStack.push(captureSnapshot(actionLabel));
  if (undoStack.length > 25) undoStack.shift();
  redoStack = [];
}

function undoLastAction() {
  if (undoStack.length === 0) { toast("これ以上戻せる操作がありません"); return; }
  const prev = undoStack.pop();
  redoStack.push(captureSnapshot(prev.label));
  if (redoStack.length > 25) redoStack.shift();
  state.fishData = prev.fishData;
  if (Array.isArray(prev.fishList)) state.fishList = prev.fishList;
  if (prev.activeFish) state.activeFish = prev.activeFish;
  state.selId = null;
  state.selShopBlockId = null;
  state.activeShopDraftBlockId = null;
  state.customSplitMode = false;
  save(); render();
  toast(`↩ 戻しました（${prev.label}）`);
}

function redoLastAction() {
  if (redoStack.length === 0) { toast("これ以上進める操作がありません"); return; }
  const next = redoStack.pop();
  undoStack.push(captureSnapshot(next.label));
  if (undoStack.length > 25) undoStack.shift();
  state.fishData = next.fishData;
  if (Array.isArray(next.fishList)) state.fishList = next.fishList;
  if (next.activeFish) state.activeFish = next.activeFish;
  state.selId = null;
  state.selShopBlockId = null;
  state.activeShopDraftBlockId = null;
  state.customSplitMode = false;
  save(); render();
  toast(`↪ 進みました（${next.label}）`);
}

function makeUniqueId(prefix) { uidCounter += 1; return `${prefix}_${Date.now()}_${uidCounter}`; }

function assignDefault45Rows(list) {
  let rowIdx = 0, colIdx = 0;
  return (list || []).map(g => {
    const capInRow = (rowIdx % 2 === 0) ? 4 : 5;
    const item = { ...g, row: rowIdx, col: colIdx };
    colIdx++;
    if (colIdx >= capInRow) { rowIdx++; colIdx = 0; }
    return item;
  });
}

function normalizeGuests(list) {
  const seen = new Set();
  const mapped = (list || []).map(g => {
    let id = String(g.id || "");
    if (!id || seen.has(id)) id = makeUniqueId("g");
    seen.add(id);
    const parsedCnt = getBoardGuestCount(g);
    const rawName = String(g.name || "")
      .replace(/（\s*L\s*）/gi, "（L）")
      .replace(/\(\s*L\s*\)/gi, "(L)")
      .trim();
    const nameUnknown = Boolean(g.nameUnknown) || !rawName || /^(?:不明|未確定|要確認|名前不明|名前未確認|[?？]+)$/.test(rawName);
    const subText = String(g.subText || "")
      .replace(/（\s*電車\s*）|\(\s*電車\s*\)|電車/g, "T")
      .replace(/\s+/g, " ")
      .trim();
    return {
      id,
      name: nameUnknown ? "名前未確認" : rawName,
      nameUnknown,
      subText,
      count: parsedCnt,
      note: String(g.note || "").trim(),
      cancelled: Boolean(g.cancelled),
      row: Number.isInteger(g.row) && g.row >= 0 ? g.row : -1,
      col: Number.isInteger(g.col) && g.col >= 0 ? g.col : -1
    };
  });
  const hasExplicitRows = mapped.some(x => x.row > 0) || (mapped.length > 0 && mapped.every(x => x.row === 0 && x.col >= 0 && x.col < 4 && mapped.length <= 4));
  if (!hasExplicitRows && mapped.length > 0) return assignDefault45Rows(mapped);
  return mapped.map((x, idx) => ({ ...x, row: x.row >= 0 ? x.row : 0, col: x.col >= 0 ? x.col : idx }));
}

function isMarkSeat(c) { return c && (c.type === "BAG" || c.type === "SHOP" || c.type === "HOLD"); }
function isShopSeat(c) { return c && (c.type === "SHOP" || c.type === "HOLD"); }

// 仮で自動配置された複数枠かどうか判定
function isAutoPlacedShopSeat(c) {
  return Boolean(c && isShopSeat(c) && !c.holderId && c.autoPlaced);
}

// プライバシーモード（メニュー折りたたみ中）で「お客さんが選べる席」かどうか判定
// ・空席(null)、自動配置枠(autoPlaced)、■ 荷物(BAG) ＝ 選択可
// ・確定済みの席、名前付きの店取り枠、手動の名前なし●枠 ＝ ×（選択不可・非表示）
function isSelectableInPrivacyMode(c) {
  if (c === null || c === undefined) return true;
  if (c.type === "BAG") return true;
  if (isAutoPlacedShopSeat(c)) return true;
  return false;
}

// 確定済みのお客様（オオドモ含む）・店取り・荷物を一切削除せず、途中の純粋な空席（null）だけを後ろ側から間引いて定員を減らす
function shrinkSeatsPreservingOccupied(seatsArr, targetLen) {
  const arr = [...(seatsArr || [])];
  const needRemove = arr.length - Number(targetLen);
  if (needRemove <= 0) {
    while (arr.length < targetLen) arr.push(null);
    return { ok: true, seats: arr };
  }
  const emptyIndices = [];
  for (let i = arr.length - 1; i >= 0; i--) {
    if (arr[i] === null) {
      emptyIndices.push(i);
      if (emptyIndices.length === needRemove) break;
    }
  }
  if (emptyIndices.length < needRemove) {
    const occupiedCount = arr.filter(c => c !== null).length;
    return { ok: false, occupiedCount, emptyCount: emptyIndices.length };
  }
  const removeSet = new Set(emptyIndices);
  const nextSeats = arr.filter((_, idx) => !removeSet.has(idx));
  return { ok: true, seats: nextSeats };
}

// 荷物モードをOFFにする共通ヘルパー（最上部固定帯も同時に消える）
function deactivateBagMode() {
  if (state.markMode === "BAG") {
    state.markMode = null;
  }
}

// お客様が選択されたときの共通処理（荷物モードを自動OFFにし、未配置のお客様を選んだら自動でPrivacy ON）
function selectGuestForSeatAssignment(guestId, options = {}) {
  const nextId = guestId ? String(guestId) : null;
  const hadBagMode = state.markMode === "BAG";
  if (hadBagMode) {
    deactivateBagMode();
  }
  state.selId = nextId;
  if (nextId) {
    state.selShopBlockId = null;
    state.activeShopDraftBlockId = null;
    state.shopSlotSize = null;
    if (!options.keepNormalMode && state.markMode !== "SHOP") {
      const curSlot = getCur();
      const targetG = getActiveGuests(curSlot).find(x => String(x.id) === nextId);
      const totalCnt = targetG ? (getBoardGuestCount(targetG) || 1) : 1;
      if (targetG && countAssignedSeatsForGuestInSlot(curSlot, nextId) < totalCnt) {
        state.menuCollapsed = true;
      }
    }
  }
  if (typeof options.customSplitMode === "boolean") {
    state.customSplitMode = options.customSplitMode;
  } else if (!nextId) {
    state.customSplitMode = false;
  }
  return hadBagMode;
}window.selectGuestForSeatAssignment = selectGuestForSeatAssignment;

function resetShopModeState() {
  if (state.markMode === "SHOP") state.markMode = null;
  state.shopSlotSize = null;
  state.activeShopDraftBlockId = null;
  state.selShopBlockId = null;
  state.customSplitMode = false;
}

let _modeHooksInstalled = false;
function installModeAutoOffHooks() {
  if (_modeHooksInstalled) return;
  _modeHooksInstalled = true;

  const hookGuestModal = () => {
    const guestModal = document.getElementById("guestListModal");
    if (!guestModal || guestModal._modeObserverAttached) return;
    guestModal._modeObserverAttached = true;

    let wasOpen = guestModal.classList.contains("open") ||
      guestModal.classList.contains("show") ||
      guestModal.style.display === "flex" ||
      guestModal.style.display === "block";

    const observer = new MutationObserver(() => {
      const isOpen = guestModal.classList.contains("open") ||
        guestModal.classList.contains("show") ||
        guestModal.style.display === "flex" ||
        guestModal.style.display === "block";

      if (isOpen && !wasOpen) {
        const keepNamedShop = state.markMode === "SHOP" && !state.shopSlotSize && !state.selShopBlockId && !state.activeShopDraftBlockId;
        const hadShop = !keepNamedShop && (state.markMode === "SHOP" || state.shopSlotSize || state.selShopBlockId || state.activeShopDraftBlockId);
        const hadBag = state.markMode === "BAG";
        if (hadShop) resetShopModeState();
        if (hadBag) deactivateBagMode();
        if (hadShop || hadBag) render();
      }
      wasOpen = isOpen;
    });
    observer.observe(guestModal, { attributes: true, attributeFilter: ["class", "style"] });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hookGuestModal);
  } else {
    hookGuestModal();
  }
}
installModeAutoOffHooks();

function countAssignedSeatsForGuestInSlot(slot, guestId) {
  const s = slot || getCur(), targetId = String(guestId);
  let cnt = 0;
  (s.boats || []).forEach(b => ["leftSeats", "rightSeats"].forEach(sk => {
    (b[sk] || []).forEach(c => { if (c && c.type === "ASSIGNED" && String(c.guestId) === targetId) cnt++; });
  }));
  return cnt;
}

function countShopSeatsForGuestInSlot(slot, guestId) {
  const s = slot || getCur(), targetId = String(guestId);
  let cnt = 0;
  (s.boats || []).forEach(b => ["leftSeats", "rightSeats"].forEach(sk => {
    (b[sk] || []).forEach(c => { if (isShopSeat(c) && String(c.holderId) === targetId) cnt++; });
  }));
  return cnt;
}

function countAssignedSeatsForGuest(guestId) {
  return countAssignedSeatsForGuestInSlot(getCur(), guestId);
}

function countShopSeatsForGuest(guestId) {
  return countShopSeatsForGuestInSlot(getCur(), guestId);
}

function clearMarksForGuestInSlot(slot, guestId) {
  const targetId = String(guestId);
  (slot.boats || []).forEach(b => ["leftSeats", "rightSeats"].forEach(sk => {
    for (let i = 0; i < b[sk].length; i++) {
      const c = b[sk][i];
      if (isMarkSeat(c) && String(c.holderId) === targetId) b[sk][i] = null;
    }
  }));
}

function getPlacedShopBlocks(slot) {
  const s = slot || getCur();
  const map = new Map();
  (s.boats || []).forEach((b, bIdx) => ["leftSeats", "rightSeats"].forEach(sk => {
    b[sk].forEach((c, i) => {
      if (isShopSeat(c) && c.blockId && !c.holderId) {
        const bid = String(c.blockId);
        if (!map.has(bid)) {
          map.set(bid, {
            blockId: bid,
            size: Number(c.blockSize) || 1,
            splitGroupId: c.splitGroupId ? String(c.splitGroupId) : null,
            splitTotalSize: Number(c.splitTotalSize) || 0,
            autoPlaced: Boolean(c.autoPlaced),
            bIdx,
            boatName: b.name,
            sk,
            indices: [],
            locs: []
          });
        }
        const entry = map.get(bid);
        if (c.autoPlaced) entry.autoPlaced = true;
        if (c.splitGroupId) entry.splitGroupId = String(c.splitGroupId);
        if (c.splitTotalSize) entry.splitTotalSize = Number(c.splitTotalSize) || entry.splitTotalSize;
        if (entry.bIdx === bIdx && entry.sk === sk) entry.indices.push(i);
        entry.locs.push({ bIdx, boatName: b.name, sk, index: i });
      }
    });
  }));
  return [...map.values()].map(blk => {
    const boatNames = [...new Set(blk.locs.map(x => x.boatName))];
    return {
      ...blk,
      actualLen: blk.locs.length,
      size: Number(blk.size) || blk.locs.length,
      isSplit: boatNames.length > 1 || blk.locs.length !== blk.indices.length,
      boatSummary: boatNames.join("・")
    };
  });
}

function getSplitPairBlocks(splitGroupId, slot) {
  if (!splitGroupId) return [];
  return getPlacedShopBlocks(slot).filter(b => b.splitGroupId && String(b.splitGroupId) === String(splitGroupId));
}

function countAutoPlacedShopBlocks(slot) {
  return getPlacedShopBlocks(slot).filter(blk => blk.autoPlaced).length;
}

function clearAutoPlacedShopBlocksInSlot(slot) {
  const s = slot || getCur();
  let removedSeats = 0;
  (s.boats || []).forEach(b => ["leftSeats", "rightSeats"].forEach(sk => {
    for (let i = 0; i < b[sk].length; i++) {
      const c = b[sk][i];
      if (isShopSeat(c) && c.autoPlaced && !c.holderId) {
        b[sk][i] = c.restoredBag ? c.restoredBag : null;
        removedSeats++;
      }
    }
  }));
  return removedSeats;
}
// 一部が削られて半端（actualLen < size）になった手動店取り枠の残骸を回収する
function purgeBrokenManualShopBlocksInSlot(slot) {
  const s = slot || getCur();
  const blocks = getPlacedShopBlocks(s);
  const brokenBlocks = blocks.filter(blk => !blk.autoPlaced && !blk.splitGroupId && blk.actualLen < blk.size);
  brokenBlocks.forEach(blk => removeShopBlockById(s, blk.blockId));
  return brokenBlocks;
}

// 指定した座席範囲に重なる「自動配置された店取り枠」を特定する
function findOverlappingAutoShopBlocks(slot, targets) {
  const s = slot || getCur();
  const hitIds = new Set();
  (targets || []).forEach(({ bIdx, sk, index }) => {
    const b = (s.boats || [])[bIdx];
    const c = b && b[sk] ? b[sk][index] : null;
    if (c && isShopSeat(c) && c.blockId && !c.holderId && c.autoPlaced) {
      hitIds.add(String(c.blockId));
    }
  });
  const result = [];
  const seen = new Set();
  hitIds.forEach(bid => {
    const blk = findShopBlockById(bid, s);
    if (blk && !seen.has(String(blk.blockId))) {
      seen.add(String(blk.blockId));
      result.push(blk);
    }
  });
  return result;
}

// 指定した座席範囲に重なる「手動で確保した店取り枠（●）」を特定する
function findOverlappingManualShopBlocks(slot, targets) {
  const s = slot || getCur();
  const hitIds = new Set();
  (targets || []).forEach(({ bIdx, sk, index }) => {
    const b = (s.boats || [])[bIdx];
    const c = b && b[sk] ? b[sk][index] : null;
    if (c && isShopSeat(c) && c.blockId && !c.holderId && !c.autoPlaced) {
      hitIds.add(String(c.blockId));
    }
  });
  const result = [];
  const seen = new Set();
  hitIds.forEach(bid => {
    const blk = findShopBlockById(bid, s);
    if (blk && !seen.has(String(blk.blockId))) {
      seen.add(String(blk.blockId));
      result.push(blk);
    }
  });
  return result;
}
// 座席表に置かれている「複数人分の荷物グループ（bagGroupIdあり）」を一覧取得
function getPlacedBagGroups(slot) {
  const s = slot || getCur();
  const map = new Map();
  (s.boats || []).forEach(b => ["leftSeats", "rightSeats"].forEach(sk => {
    (b[sk] || []).forEach(c => {
      if (c && c.type === "BAG" && c.bagGroupId) {
        const gid = String(c.bagGroupId);
        if (!map.has(gid)) {
          map.set(gid, { groupId: gid, declaredSize: Number(c.bagGroupSize) || 1, count: 0 });
        }
        map.get(gid).count += 1;
      }
    });
  }));
  return [...map.values()].map(g => ({
    ...g,
    size: g.count >= 2 ? g.count : g.declaredSize
  }));
}

// 単独（1人分）の荷物席数だけをカウント（複数人分の荷物はグループ枠側で差し引くため二重計算しない）
function countSingleBagSeatsInSlot(slot) {
  const s = slot || getCur();
  let cnt = 0;
  (s.boats || []).forEach(b => ["leftSeats", "rightSeats"].forEach(sk => {
    (b[sk] || []).forEach(c => {
      if (c && c.type === "BAG" && (!c.bagGroupId || getBagGroupSize(c) <= 1)) cnt++;
    });
  }));
  return cnt;
}

// 1人分のまま隣り合って連続している荷物（2席以上の連続ブロック）の長さを一覧取得
function getContiguousSingleBagRuns(slot) {
  const s = slot || getCur();
  const runs = [];
  (s.boats || []).forEach(b => ["leftSeats", "rightSeats"].forEach(sk => {
    let run = 0;
    (b[sk] || []).forEach(c => {
      const isSingleBag = Boolean(c && c.type === "BAG" && (!c.bagGroupId || getBagGroupSize(c) <= 1));
      if (isSingleBag) {
        run++;
      } else {
        if (run >= 2) runs.push(run);
        run = 0;
      }
    });
    if (run >= 2) runs.push(run);
  }));
  return runs.sort((a, b) => b - a);
}

// 連続した1人分荷物ブロック（例：4席連続）を、未確保の複数人予約グループ（3名組・2名組など）に最も多く割り当てられる組み合わせを判定
function matchSingleBagRunsToUnheldMultiGroups(unheldSizesDesc, bagRunsDesc) {
  if (!unheldSizesDesc.length || !bagRunsDesc.length) return [];
  const cap = [...bagRunsDesc];
  let bestMatched = [];

  const dfs = (idx, currentMatched) => {
    if (idx >= unheldSizesDesc.length) {
      if (currentMatched.length > bestMatched.length) {
        bestMatched = [...currentMatched];
      } else if (currentMatched.length === bestMatched.length) {
        const curSum = currentMatched.reduce((a, b) => a + b, 0);
        const bestSum = bestMatched.reduce((a, b) => a + b, 0);
        if (curSum > bestSum) bestMatched = [...currentMatched];
      }
      return;
    }
    if (currentMatched.length + (unheldSizesDesc.length - idx) < bestMatched.length) return;

    const sz = unheldSizesDesc[idx];
    const triedCap = new Set();
    for (let r = 0; r < cap.length; r++) {
      if (cap[r] >= sz && !triedCap.has(cap[r])) {
        triedCap.add(cap[r]);
        cap[r] -= sz;
        currentMatched.push(sz);
        dfs(idx + 1, currentMatched);
        currentMatched.pop();
        cap[r] += sz;
      }
    }
    dfs(idx + 1, currentMatched);
  };

  dfs(0, []);
  return bestMatched;
}

function findShopBlockById(blockId, slot) {
  if (!blockId) return null;
  const s = slot || getCur();
  const blocks = getPlacedShopBlocks(s);
  const baseBlk = blocks.find(x => String(x.blockId) === String(blockId)) || null;
  if (!baseBlk) return null;

  if (baseBlk.splitGroupId) {
    const pairBlocks = blocks.filter(b => b.splitGroupId && String(b.splitGroupId) === String(baseBlk.splitGroupId));
    if (pairBlocks.length >= 2) {
      const allLocs = pairBlocks.flatMap(b => b.locs);
      const boatNames = [...new Set(allLocs.map(x => x.boatName))];
      const totalSize = Number(baseBlk.splitTotalSize) || allLocs.length;
      return {
        ...baseBlk,
        size: totalSize,
        actualLen: allLocs.length,
        isSplit: true,
        isSplitPair: true,
        pairBlockIds: pairBlocks.map(b => String(b.blockId)),
        locs: allLocs,
        boatSummary: boatNames.join("・")
      };
    }
  }
  return baseBlk;
}

function isShopCellInSelectedBlock(c, selectedBlockId, slot) {
  if (!c || !isShopSeat(c) || !c.blockId || !selectedBlockId) return false;
  if (String(c.blockId) === String(selectedBlockId)) return true;
  if (!c.splitGroupId) return false;
  const selBlk = findShopBlockById(selectedBlockId, slot || getCur());
  return Boolean(selBlk && selBlk.splitGroupId && String(selBlk.splitGroupId) === String(c.splitGroupId));
}

function removeShopBlockById(slot, blockId) {
  const targetId = String(blockId);
  const blk = findShopBlockById(targetId, slot);
  const targetBlockIds = (blk && Array.isArray(blk.pairBlockIds) && blk.pairBlockIds.length > 0)
    ? new Set(blk.pairBlockIds.map(String))
    : new Set([targetId]);

  (slot.boats || []).forEach(b => ["leftSeats", "rightSeats"].forEach(sk => {
    for (let i = 0; i < b[sk].length; i++) {
      const c = b[sk][i];
      if (isShopSeat(c) && c.blockId && targetBlockIds.has(String(c.blockId))) b[sk][i] = null;
    }
  }));
}

function getShopFrameSummary(slot) {
  const s = slot || getCur();
  const activeGuests = getActiveGuests(s);
  const blocks = getPlacedShopBlocks(s);
  const bagGroups = getPlacedBagGroups(s);

  const arrivedBySize = new Map();
  const unplacedBySize = new Map();

  activeGuests.forEach(g => {
    const cnt = getBoardGuestCount(g);
    if (!cnt) return;
    const assigned = countAssignedSeatsForGuestInSlot(s, g.id);
    const namedShopHeld = countShopSeatsForGuestInSlot(s, g.id);
    if (assigned >= cnt) {
      arrivedBySize.set(cnt, (arrivedBySize.get(cnt) || 0) + 1);
    } else if ((assigned + namedShopHeld) < cnt) {
      unplacedBySize.set(cnt, (unplacedBySize.get(cnt) || 0) + 1);
    }
  });

  const placedBlocksBySize = new Map();
  const countedSplitGroups = new Set();
  blocks.forEach(blk => {
    if (blk.splitGroupId && blk.splitTotalSize >= 2) {
      const sgid = String(blk.splitGroupId);
      if (!countedSplitGroups.has(sgid)) {
        countedSplitGroups.add(sgid);
        placedBlocksBySize.set(blk.splitTotalSize, (placedBlocksBySize.get(blk.splitTotalSize) || 0) + 1);
      }
    } else if (blk.actualLen >= blk.size) {
      placedBlocksBySize.set(blk.size, (placedBlocksBySize.get(blk.size) || 0) + 1);
    }
  });

  // 2人分以上のグループ荷物（2人分〜15人分）を、その時の予約枠の人数に応じて動的に割り当てる
  // ① まず「同じ人数の予約枠（unplacedBySize）」に未確保の残りがあれば、その人数枠から1組分として差し引く
  // ② 同じ人数の予約枠がもう残っていない場合（例：6名予約に対して3人分＋3人分で置いた場合など）は、
  //    より大人数の未確保予約枠から該当人数分を消化して、自動配置で席数が二重に確保されるのを防ぐ
  const bagBlocksBySize = new Map();
  const bagCoveredPeopleBySize = new Map();
  const sortedBagGroups = [...bagGroups]
    .filter(bg => bg.count >= 2 && bg.size >= 2)
    .sort((a, b) => b.size - a.size);

  sortedBagGroups.forEach(bg => {
    const bSz = bg.size;
    const sameSizeNeed = unplacedBySize.get(bSz) || 0;
    const sameSizeShop = placedBlocksBySize.get(bSz) || 0;
    const sameSizeBag = bagBlocksBySize.get(bSz) || 0;

    if (sameSizeNeed > (sameSizeShop + sameSizeBag)) {
      bagBlocksBySize.set(bSz, sameSizeBag + 1);
    } else {
      // 同人数の空き予約枠がない場合、それより大きい未確保の予約枠の人数から消化する
      const largerSizes = [...unplacedBySize.keys()].filter(k => k > bSz).sort((a, b) => b - a);
      let absorbed = false;
      for (const lSz of largerSizes) {
        const lNeed = unplacedBySize.get(lSz) || 0;
        const lShop = placedBlocksBySize.get(lSz) || 0;
        const lBag = bagBlocksBySize.get(lSz) || 0;
        const lUnheldGroups = Math.max(0, lNeed - lShop - lBag);
        const alreadyCoveredPeople = bagCoveredPeopleBySize.get(lSz) || 0;
        if (lUnheldGroups * lSz - alreadyCoveredPeople >= bSz) {
          bagCoveredPeopleBySize.set(lSz, alreadyCoveredPeople + bSz);
          absorbed = true;
          break;
        }
      }
      if (!absorbed) {
        bagBlocksBySize.set(bSz, sameSizeBag + 1);
      }
    }
  });

  const sizeSet = new Set([
    ...arrivedBySize.keys(),
    ...unplacedBySize.keys(),
    ...placedBlocksBySize.keys(),
    ...bagBlocksBySize.keys()
  ]);
  const sizes = [...sizeSet].filter(n => n >= 1 && n <= 15).sort((a, b) => b - a);

 // 未確保の複数人予約グループ（2名以上）を抽出し、1人分のまま並んだ連続荷物と自動照合する
  const unheldMultiList = [];
  sizes.forEach(sz => {
    if (sz < 2) return;
    const needGroups = unplacedBySize.get(sz) || 0;
    const shopBlocks = placedBlocksBySize.get(sz) || 0;
    const bagBlocks = bagBlocksBySize.get(sz) || 0;
    const coveredPeople = bagCoveredPeopleBySize.get(sz) || 0;
    const coveredBySmallerBags = sz > 0 ? Math.ceil(coveredPeople / sz) : 0;
    const unheld = Math.max(0, needGroups - (shopBlocks + bagBlocks + coveredBySmallerBags));
    for (let k = 0; k < unheld; k++) unheldMultiList.push(sz);
  });
  unheldMultiList.sort((a, b) => b - a);

  return sizes.map(sz => {
    const arrivedGroups = arrivedBySize.get(sz) || 0;
    const needGroups = unplacedBySize.get(sz) || 0;
    const shopBlocks = placedBlocksBySize.get(sz) || 0;
    const bagBlocks = bagBlocksBySize.get(sz) || 0;
    const coveredPeople = bagCoveredPeopleBySize.get(sz) || 0;
    const coveredBySmallerBags = sz > 0 ? Math.ceil(coveredPeople / sz) : 0;
    const heldBlocks = shopBlocks + bagBlocks + coveredBySmallerBags;
    const remGroups = Math.max(0, needGroups - heldBlocks);
    const totalGroups = arrivedGroups + needGroups;
    // 余分通知の自動「解除」ボタンで消す対象は店取り枠（shopBlocks）のみに限定し、荷物席は勝手に消さない
    const excessBlocks = Math.max(0, shopBlocks - Math.max(0, needGroups - bagBlocks - coveredBySmallerBags));
    return {
      size: sz,
      totalGroups,
      arrivedGroups,
      remGroups,
      heldBlocks,
      excessBlocks
    };
  });
}
// 予約人数に対して不要（余分）になった「自動配置の○枠だけ」を自動解除する
// 原則：確定客・名前付き●SEAT・手動●SEAT・■荷物は絶対に自動消去しない
function cleanupExcessShopBlocksInSlot(slot) {
  const s = slot || getCur();
  if (!s) return [];
  const removedLabels = [];

  // 1回の解除で他サイズへの吸収バランスが変わる場合があるため、余分が0になるまで反復確認
  for (let pass = 0; pass < 10; pass++) {
    const excessItems = getShopFrameSummary(s).filter(item => item.excessBlocks > 0);
    if (excessItems.length === 0) break;

    let removedInThisPass = false;
    excessItems.forEach(item => {
      const targetSize = Number(item.size);
      const rawBlocks = getPlacedShopBlocks(s);
      const seenSplitGroups = new Set();
      const autoOnlyCandidates = [];

      rawBlocks.forEach(blk => {
        if (!blk || !blk.autoPlaced) return;
        if (blk.splitGroupId && Number(blk.splitTotalSize) === targetSize) {
          const sgid = String(blk.splitGroupId);
          if (!seenSplitGroups.has(sgid)) {
            seenSplitGroups.add(sgid);
            const fullBlk = findShopBlockById(blk.blockId, s);
            if (fullBlk && fullBlk.autoPlaced) autoOnlyCandidates.push(fullBlk);
          }
        } else if (!blk.splitGroupId && blk.size === targetSize) {
          autoOnlyCandidates.push(blk);
        }
      });

      if (autoOnlyCandidates.length === 0) return;

      const toRemove = autoOnlyCandidates.slice(-item.excessBlocks);
      toRemove.forEach(blk => {
        if (!blk || !blk.autoPlaced) return;
        removeShopBlockById(s, blk.blockId);
        removedLabels.push(`${blk.size}名枠`);
        removedInThisPass = true;
      });
    });

    if (!removedInThisPass) break;
  }

  return removedLabels;
}
// 本席確定後、予約に対して余分になった「手動の ● SEAT（人数枠）」があるときだけ確認ダイアログで解除を聞く
function promptExcessManualShopBlocksIfAny(slot) {
  const s = slot || getCur();
  if (!s) return false;
  const backdrop = typeof document !== "undefined" ? document.getElementById("ymConfirmBackdrop") : null;
  if (backdrop && backdrop.classList.contains("open")) return false;

  const excessItems = getShopFrameSummary(s).filter(item => item.excessBlocks > 0);
  if (excessItems.length === 0) return false;

  const rawBlocks = getPlacedShopBlocks(s);
  const targets = [];
  const labelCounts = new Map();

  excessItems.forEach(item => {
    const targetSize = Number(item.size);
    const seenSplitGroups = new Set();
    const manualCandidates = [];

    rawBlocks.forEach(blk => {
      if (!blk || blk.autoPlaced) return;
      if (blk.splitGroupId && Number(blk.splitTotalSize) === targetSize) {
        const sgid = String(blk.splitGroupId);
        if (!seenSplitGroups.has(sgid)) {
          seenSplitGroups.add(sgid);
          const fullBlk = findShopBlockById(blk.blockId, s);
          if (fullBlk && !fullBlk.autoPlaced) manualCandidates.push(fullBlk);
        }
      } else if (!blk.splitGroupId && blk.size === targetSize) {
        manualCandidates.push(blk);
      }
    });

    if (manualCandidates.length === 0) return;

    const toRemove = manualCandidates.slice(-item.excessBlocks);
    toRemove.forEach(blk => {
      if (!blk || blk.autoPlaced) return;
      targets.push(blk);
      labelCounts.set(targetSize, (labelCounts.get(targetSize) || 0) + 1);
    });
  });

  if (targets.length === 0) return false;

  const summaryText = Array.from(labelCounts.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([sz, cnt]) => `${sz}名枠 × ${cnt}`)
    .join("・");

  showCustomConfirm(
    `該当人数の予約はすべて確定・確保済みのため、手動で確保した「${summaryText}」が余分になっています。\nこの手動枠を解除しますか？`,
    () => {
      pushUndo(`余分な手動 ● SEAT（${summaryText}）の解除`);
      targets.forEach(blk => removeShopBlockById(s, blk.blockId));
      if (state.selShopBlockId && targets.some(blk => isShopCellInSelectedBlock({ type: "SHOP", blockId: state.selShopBlockId, splitGroupId: blk.splitGroupId }, blk.blockId, s))) {
        state.selShopBlockId = null;
      }
      save();
      render();
      toast(`余分な手動 ● SEAT（${summaryText}）を解除しました`);
    }
  );
  return true;
}

// 人数減少・キャンセル・再配置前に、余分が確定した手動 ● SEAT の縮小または解除をダイアログで確認する
function promptAdjustExcessManualShopBlocks(slot, options = {}, onDone = null) {
  const s = slot || getCur();
  const done = (adjusted) => {
    if (typeof onDone === "function") onDone(Boolean(adjusted));
  };
  if (!s || s.step !== "seats") {
    done(false);
    return false;
  }

  const excessItems = getShopFrameSummary(s).filter(item => item.excessBlocks > 0);
  if (excessItems.length === 0) {
    done(false);
    return false;
  }

  const rawBlocks = getPlacedShopBlocks(s);
  const oldSize = Number(options.oldSize) || 0;
  const newSize = Number(options.newSize) || 0;

  // ケース1：人数減少（例：6名 → 5名）で元の人数の手動枠が余分になった場合 → 後ろ側を空けて縮小を提案
  if (oldSize >= 2 && newSize >= 2 && newSize < oldSize) {
    const excessOld = excessItems.find(item => Number(item.size) === oldSize);
    if (excessOld && excessOld.excessBlocks > 0) {
      const shrinkCandidates = rawBlocks.filter(blk =>
        blk && !blk.autoPlaced && !blk.splitGroupId && blk.size === oldSize && blk.actualLen >= oldSize
      );
      if (shrinkCandidates.length > 0) {
        const targetBlk = shrinkCandidates[shrinkCandidates.length - 1];
        const cutCount = oldSize - newSize;
        showCustomConfirm(
          `予約が ${oldSize}名 → ${newSize}名 に変更されました。\n${targetBlk.boatSummary}の「● ${oldSize}名枠」を「● ${newSize}名枠」に変更して、${cutCount}席 空けますか？`,
          () => {
            pushUndo(`手動 ● ${oldSize}名枠を ${newSize}名枠へ縮小`);
            const sortedLocs = [...targetBlk.locs].sort((a, b) => a.index - b.index);
            const keepLocs = sortedLocs.slice(0, newSize);
            const dropLocs = sortedLocs.slice(newSize);
            dropLocs.forEach(loc => {
              const b = s.boats[loc.bIdx];
              if (b && b[loc.sk]) b[loc.sk][loc.index] = null;
            });
            keepLocs.forEach((loc, idx) => {
              const b = s.boats[loc.bIdx];
              const cell = b && b[loc.sk] ? b[loc.sk][loc.index] : null;
              if (cell && isShopSeat(cell)) {
                cell.blockSize = newSize;
                cell.blockPos = idx + 1;
              }
            });
            if (state.selShopBlockId && String(state.selShopBlockId) === String(targetBlk.blockId)) {
              state.selShopBlockId = null;
            }
            save();
            render();
            done(true);
          },
          () => done(false)
        );
        return true;
      }
    }
  }

  // ケース2：キャンセル・削除・1名へ減少などで余分な手動枠が残った場合 → 解除を提案
  const targets = [];
  const labelCounts = new Map();
  excessItems.forEach(item => {
    const targetSize = Number(item.size);
    const seenSplitGroups = new Set();
    const manualCandidates = [];
    rawBlocks.forEach(blk => {
      if (!blk || blk.autoPlaced) return;
      if (blk.splitGroupId && Number(blk.splitTotalSize) === targetSize) {
        const sgid = String(blk.splitGroupId);
        if (!seenSplitGroups.has(sgid)) {
          seenSplitGroups.add(sgid);
          const fullBlk = findShopBlockById(blk.blockId, s);
          if (fullBlk && !fullBlk.autoPlaced) manualCandidates.push(fullBlk);
        }
      } else if (!blk.splitGroupId && blk.size === targetSize) {
        manualCandidates.push(blk);
      }
    });
    if (manualCandidates.length === 0) return;
    manualCandidates.slice(-item.excessBlocks).forEach(blk => {
      targets.push(blk);
      labelCounts.set(targetSize, (labelCounts.get(targetSize) || 0) + 1);
    });
  });

  if (targets.length === 0) {
    done(false);
    return false;
  }

  const summaryText = Array.from(labelCounts.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([sz, cnt]) => `${sz}名枠 × ${cnt}`)
    .join("・");

  showCustomConfirm(
    `予約に対して、手動で確保した「${summaryText}」が余分になっています。\nこの手動枠を解除して空席に戻しますか？`,
    () => {
      pushUndo(`余分な手動 ● SEAT（${summaryText}）の解除`);
      targets.forEach(blk => removeShopBlockById(s, blk.blockId));
      if (state.selShopBlockId && targets.some(blk => isShopCellInSelectedBlock({ type: "SHOP", blockId: state.selShopBlockId, splitGroupId: blk.splitGroupId }, blk.blockId, s))) {
        state.selShopBlockId = null;
      }
      save();
      render();
      done(true);
    },
    () => done(false)
  );
  return true;
}

function removeExcessShopBlocksBySize(size) {
  const curSlot = getCur();
  const targetSize = Number(size);
  const rawBlocks = getPlacedShopBlocks(curSlot);
  const seenSplitGroups = new Set();
  const matchingBlocks = [];
  rawBlocks.forEach(blk => {
    if (blk.splitGroupId && Number(blk.splitTotalSize) === targetSize) {
      const sgid = String(blk.splitGroupId);
      if (!seenSplitGroups.has(sgid)) {
        seenSplitGroups.add(sgid);
        matchingBlocks.push(findShopBlockById(blk.blockId, curSlot));
      }
    } else if (!blk.splitGroupId && blk.size === targetSize) {
      matchingBlocks.push(blk);
    }
  });

  const summaryItem = getShopFrameSummary(curSlot).find(x => x.size === targetSize);
  const removeCount = summaryItem ? summaryItem.excessBlocks : 0;
  if (removeCount <= 0 || matchingBlocks.length === 0) return;

  const toRemove = matchingBlocks.slice(-removeCount);
  pushUndo(`余分な ${targetSize}名枠（${toRemove.length}枠）の ● SEAT を解除`);
  toRemove.forEach(blk => removeShopBlockById(curSlot, blk.blockId));
  if (state.selShopBlockId && toRemove.some(blk => isShopCellInSelectedBlock({ type: "SHOP", blockId: state.selShopBlockId, splitGroupId: blk.splitGroupId }, blk.blockId, curSlot))) {
    state.selShopBlockId = null;
  }
  save();
  render();
  toast(`余分な ${targetSize}名枠（${toRemove.length}枠）の ● SEAT を解除しました`);
}

let _autoPlaceHistory = [];

function captureAutoPlacedPattern(slot) {
  const blocks = getPlacedShopBlocks(slot).filter(blk => blk.autoPlaced && blk.indices && blk.indices.length > 0);
  if (blocks.length === 0) return null;
  const exactKeys = new Set();
  const sideKeys = new Set();
  const boatKeys = new Set();
  const sigParts = [];
  blocks.forEach(blk => {
    const st = Math.min(...blk.indices);
    const sz = blk.actualLen;
    exactKeys.add(`${blk.bIdx}:${blk.sk}:${st}:${sz}`);
    sideKeys.add(`${blk.bIdx}:${blk.sk}:${sz}`);
    boatKeys.add(`${blk.bIdx}:${sz}`);
    sigParts.push(`${blk.bIdx}:${blk.sk}:${st}:${sz}`);
  });
  return {
    sig: sigParts.sort().join("|"),
    exactKeys,
    sideKeys,
    boatKeys
  };
}

// 人数配列（[3, 3, 2] や ["3名組", "3名組"]）を「3人組 × 2・2人組」形式にまとめる
function formatGroupSizeSummary(items) {
  if (!Array.isArray(items) || items.length === 0) return "";
  const counts = new Map();
  items.forEach(item => {
    const m = String(item).match(/\d+/);
    const sz = m ? Number(m[0]) : 0;
    if (sz > 0) counts.set(sz, (counts.get(sz) || 0) + 1);
  });
  return Array.from(counts.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([sz, cnt]) => {
      const label = sz === 1 ? "1名様" : `${sz}人組`;
      return cnt > 1 ? `${label} × ${cnt}` : label;
    })
    .join("・");
}

// 任意の slot クローン上で複数枠（2名以上）を自動再計算する共通エンジン
// 原則：確定客・名前付きSEAT・手動SEAT・荷物は絶対に上書き・消去せず、純粋な空席（null）のみを使用する
function computeMultiShopPlacementOnSlot(targetSlot, options = {}) {
  const avoidPatterns = Array.isArray(options.avoidPatterns) ? options.avoidPatterns : [];
  const avoidExactSigs = options.avoidExactSigs instanceof Set ? options.avoidExactSigs : new Set();
  const allowHalfSplit = Boolean(options.allowHalfSplit);

  clearAutoPlacedShopBlocksInSlot(targetSlot);
  // 保護対象（確定客・名前付きSEAT・手動SEAT・荷物）の事前スナップショット（最終検問用）
  const baseBoatsSnapshot = JSON.parse(JSON.stringify(targetSlot.boats || []));
  const protectedCellsBefore = [];
  baseBoatsSnapshot.forEach((b, bIdx) => {
    ["leftSeats", "rightSeats"].forEach(sk => {
      (b[sk] || []).forEach((c, idx) => {
        if (c !== null) {
          protectedCellsBefore.push({ bIdx, sk, idx, json: JSON.stringify(c) });
        }
      });
    });
  });

  // 反映直前の最終検問（安全ゲート）：保護対象の改変・二重配置・枠数超過を100%ブロック
  const verifyAndCommitBoats = (candidateBoats, expectedMaxBlocks) => {
    for (const p of protectedCellsBefore) {
      const afterCell = candidateBoats[p.bIdx] && candidateBoats[p.bIdx][p.sk]
        ? candidateBoats[p.bIdx][p.sk][p.idx]
        : undefined;
      if (!afterCell || JSON.stringify(afterCell) !== p.json) {
        return false;
      }
    }
    const autoBlockIds = new Set();
    candidateBoats.forEach(b => {
      ["leftSeats", "rightSeats"].forEach(sk => {
        (b[sk] || []).forEach(c => {
          if (isShopSeat(c) && c.autoPlaced && !c.holderId && c.blockId) {
            autoBlockIds.add(String(c.blockId));
          }
        });
      });
    });
    if (typeof expectedMaxBlocks === "number" && autoBlockIds.size > expectedMaxBlocks) {
      return false;
    }
    targetSlot.boats = candidateBoats;
    return true;
  };

  const frameSummary = getShopFrameSummary(targetSlot);
  const multiFrames = frameSummary
    .filter(item => item.size >= 2 && item.remGroups > 0)
    .sort((a, b) => b.size - a.size);

  const rawSizesToPlace = [];
  multiFrames.forEach(item => {
    for (let k = 0; k < item.remGroups; k++) rawSizesToPlace.push(item.size);
  });

  if (rawSizesToPlace.length === 0) {
    return { ok: true, placedCount: 0, unplacedSizes: [], splitNotices: [], bagAssumedSizes: [], cycledReset: false, safetyAborted: false };
  }

  // 予約人数オーバー防止ガード：未到着人数 − 既存の手動枠席数 を超える二重確保を絶対に防ぐ
  const capBeforeAuto = getSlotCapacityBreakdown(targetSlot);
  const unarrivedPeople = getActiveGuests(targetSlot).reduce((acc, g) => {
    const cnt = getBoardGuestCount(g) || 0;
    return acc + Math.max(0, cnt - countAssignedSeatsForGuestInSlot(targetSlot, g.id));
  }, 0);
  let remainingAutoSeatBudget = Math.max(0, unarrivedPeople - capBeforeAuto.manualShopSeats);
  const sizesToPlace = [];
  const overflowBlockedSizes = [];
  rawSizesToPlace.forEach(sz => {
    if (sz <= remainingAutoSeatBudget) {
      sizesToPlace.push(sz);
      remainingAutoSeatBudget -= sz;
    } else {
      overflowBlockedSizes.push(`${sz}名枠`);
    }
  });

  if (sizesToPlace.length === 0) {
    return {
      ok: overflowBlockedSizes.length === 0,
      placedCount: 0,
      unplacedSizes: overflowBlockedSizes,
      splitNotices: [],
      bagAssumedSizes: [],
      cycledReset: false,
      safetyAborted: false
    };
  }

  const singleItem = frameSummary.find(item => item.size === 1);
  const rawSingleRem = singleItem ? singleItem.remGroups : 0;
  const singleBags = countSingleBagSeatsInSlot(targetSlot);
  const effectiveSingleReserve = Math.max(0, rawSingleRem - singleBags);

  const getBoatPriorityRank = (name) => {
    if (name.includes("25")) return 0;
    if (name.includes("27")) return 1;
    return 2;
  };
  const isEasyBoardingBoat = (name) => name.includes("31") || name.includes("32");

  // 純粋な空席（null）のみ配置可能
  const canPlaceInBoats = (boatsArr, bIdx, sk, start, size) => {
    const b = boatsArr[bIdx];
    if (!b || !b[sk]) return false;
    const arr = b[sk], st = Number(start), cnt = Number(size) || 1;
    if (st < 0 || st + cnt > arr.length) return false;
    for (let i = st; i < st + cnt; i++) {
      if (arr[i] !== null) return false;
    }
    return true;
  };

  // 空き区間がぴったりハマる＋船ごとの均等バランス＋別パターン優先で候補生成
  const getOrderedCandidatesForSize = (boatsArr, sz, useAvoidPenalty = true) => {
    const candidates = [];
    boatsArr.forEach((b, bIdx) => {
      const rank = getBoatPriorityRank(b.name);
      const easyBoat = isEasyBoardingBoat(b.name);
      const boatTotal = (b.leftSeats ? b.leftSeats.length : 0) + (b.rightSeats ? b.rightSeats.length : 0);
      const boatUsed = (b.leftSeats ? b.leftSeats.filter(c => c !== null).length : 0)
        + (b.rightSeats ? b.rightSeats.filter(c => c !== null).length : 0);
      const boatOccRatio = boatTotal > 0 ? (boatUsed / boatTotal) : 1;

      ["leftSeats", "rightSeats"].forEach(sk => {
        const arr = b[sk];
        const len = arr.length;
        if (sz > len) return;

        const usedCount = arr.filter(c => c !== null).length;
        const occRatio = len > 0 ? (usedCount / len) : 1;

        for (let st = 0; st <= len - sz; st++) {
          if (!canPlaceInBoats(boatsArr, bIdx, sk, st, sz)) continue;

          let beforeRun = 0;
          for (let k = st - 1; k >= 0 && arr[k] === null; k--) beforeRun++;
          let afterRun = 0;
          for (let k = st + sz; k < len && arr[k] === null; k++) afterRun++;

          const touchesOodomo = (st + sz === len);
          const touchesMiyoshi = (st === 0);
          const exactFitGap = (beforeRun === 0 && afterRun === 0);
          const createsLonelySingle = (beforeRun === 1 ? 1 : 0) + (afterRun === 1 ? 1 : 0);

          let score = 0;
          if (!exactFitGap) score += 2500;
          score += createsLonelySingle * 1800;
          if (touchesOodomo) score += 80000;
          score += rank * 12000;
          if (easyBoat) score += 1500;
          score += boatOccRatio * 6000;
          score += occRatio * 2200;
          score += touchesMiyoshi ? 0 : (st * 15);

          if (useAvoidPenalty && avoidPatterns.length > 0) {
            avoidPatterns.forEach((pat, pIdx) => {
              const isLatest = pIdx === avoidPatterns.length - 1;
              if (pat.exactKeys.has(`${bIdx}:${sk}:${st}:${sz}`)) score += isLatest ? 4800 : 2200;
              else if (pat.sideKeys.has(`${bIdx}:${sk}:${sz}`)) score += isLatest ? 3000 : 1200;
              else if (pat.boatKeys.has(`${bIdx}:${sz}`)) score += isLatest ? 1600 : 600;
            });
          }

          const posKey = bIdx * 10000 + (sk === "leftSeats" ? 0 : 1000) + st;
          candidates.push({ bIdx, sk, st, sz, score, posKey });
        }
      });
    });
    candidates.sort((a, b) => (a.score - b.score) || (a.posKey - b.posKey));
    return candidates;
  };

  const countEmptyOn3132 = (boatsArr) => {
    let empty = 0;
    boatsArr.forEach(ob => {
      if (!isEasyBoardingBoat(ob.name)) return;
      ["leftSeats", "rightSeats"].forEach(osk => {
        ob[osk].forEach(cell => { if (cell === null) empty++; });
      });
    });
    return empty;
  };

  const countAllEmpty = (boatsArr) => {
    let empty = 0;
    boatsArr.forEach(ob => {
      ["leftSeats", "rightSeats"].forEach(osk => {
        ob[osk].forEach(cell => { if (cell === null) empty++; });
      });
    });
    return empty;
  };

  const getMaxEmptyRun = (boatsArr) => {
    let maxRun = 0;
    boatsArr.forEach(ob => {
      ["leftSeats", "rightSeats"].forEach(osk => {
        let run = 0;
        ob[osk].forEach(cell => {
          if (cell === null) {
            run++;
            if (run > maxRun) maxRun = run;
          } else {
            run = 0;
          }
        });
      });
    });
    return maxRun;
  };

  const makePlanSig = (plan) => plan.map(c => `${c.bIdx}:${c.sk}:${c.st}:${c.sz}`).sort().join("|");

  // 人数が多い順のリスト（groupSizes）全員を、1組も分断せず純粋な空席へ収める探索（枝刈り＋1名様最終検算必須）
  const solveAllContinuous = (boatsBase, groupSizes, enforce3132Reserve, enforceAvoidSigs, reqSingleReserve) => {
    if (groupSizes.length === 0) {
      return countAllEmpty(boatsBase) >= reqSingleReserve ? [] : null;
    }
    const workBoats = JSON.parse(JSON.stringify(boatsBase));
    const suffixNeed = new Array(groupSizes.length + 1).fill(0);
    for (let i = groupSizes.length - 1; i >= 0; i--) {
      suffixNeed[i] = suffixNeed[i + 1] + groupSizes[i];
    }
    let curAllEmpty = countAllEmpty(workBoats);
    if (curAllEmpty < suffixNeed[0] + reqSingleReserve) return null;

    const chosenPlan = [];
    const visitedStates = new Set();
    let nodesVisited = 0;
    const MAX_NODES = 80000;

    const dfs = (idx, minPosKey) => {
      if (idx >= groupSizes.length) {
        if (curAllEmpty < reqSingleReserve) return false;
        if (enforce3132Reserve && reqSingleReserve > 0) {
          if (countEmptyOn3132(workBoats) < reqSingleReserve) return false;
        }
        if (enforceAvoidSigs && avoidExactSigs.size > 0) {
          if (avoidExactSigs.has(makePlanSig(chosenPlan))) return false;
        }
        return true;
      }
      if (++nodesVisited > MAX_NODES) return false;
      if (curAllEmpty < suffixNeed[idx] + reqSingleReserve) return false;

      const sz = groupSizes[idx];
      if (getMaxEmptyRun(workBoats) < sz) return false;

      const cands = getOrderedCandidatesForSize(workBoats, sz, enforceAvoidSigs);
      const nextSameSize = (idx + 1 < groupSizes.length && groupSizes[idx + 1] === sz);

      for (const c of cands) {
        if (minPosKey >= 0 && c.posKey <= minPosKey) continue;
        if (enforce3132Reserve && reqSingleReserve > 0 && isEasyBoardingBoat(workBoats[c.bIdx].name)) {
          if (countEmptyOn3132(workBoats) - sz < reqSingleReserve) continue;
        }

        chosenPlan.push(c);
        const stateKey = `${idx + 1}|${makePlanSig(chosenPlan)}`;
        if (visitedStates.has(stateKey)) {
          chosenPlan.pop();
          continue;
        }
        visitedStates.add(stateKey);

        for (let i = c.st; i < c.st + sz; i++) workBoats[c.bIdx][c.sk][i] = { type: "TMP" };
        curAllEmpty -= sz;

        if (dfs(idx + 1, nextSameSize ? c.posKey : -1)) return true;

        curAllEmpty += sz;
        for (let i = c.st; i < c.st + sz; i++) workBoats[c.bIdx][c.sk][i] = null;
        chosenPlan.pop();
      }
      return false;
    };

    if (dfs(0, -1)) return chosenPlan;
    return null;
  };

  const runContinuousSearch = (groupSizes, assumedBagSeats = 0) => {
    const remSingleBags = Math.max(0, singleBags - assumedBagSeats);
    const reqSingle = Math.max(0, rawSingleRem - remSingleBags);
    let resetFlag = false;
    let plan = solveAllContinuous(baseBoatsSnapshot, groupSizes, true, true, reqSingle);
    if (!plan) {
      plan = solveAllContinuous(baseBoatsSnapshot, groupSizes, false, true, reqSingle);
    }
    if (!plan && avoidExactSigs.size > 0) {
      resetFlag = true;
      plan = solveAllContinuous(baseBoatsSnapshot, groupSizes, true, false, reqSingle);
      if (!plan) {
        plan = solveAllContinuous(baseBoatsSnapshot, groupSizes, false, false, reqSingle);
      }
    }
    return { plan, cycledReset: resetFlag };
  };

  const applyPlanToFreshBoats = (plan) => {
    const nextBoats = JSON.parse(JSON.stringify(baseBoatsSnapshot));
    for (const c of plan) {
      const newBlockId = makeUniqueId("sblk");
      const targetArr = nextBoats[c.bIdx][c.sk];
      for (let i = c.st; i < c.st + c.sz; i++) {
        if (targetArr[i] !== null) return null;
        targetArr[i] = {
          type: "SHOP",
          blockId: newBlockId,
          blockSize: c.sz,
          blockPos: i - c.st + 1,
          autoPlaced: true,
          holderId: "",
          holderName: "",
          holderCount: 0
        };
      }
    }
    return nextBoats;
  };

  // 【第1段階】純粋な空席だけで全員を収める（最優先・安全側）
  const stage1 = runContinuousSearch(sizesToPlace);
  if (stage1.plan) {
    const nextBoats = applyPlanToFreshBoats(stage1.plan);
    if (nextBoats && verifyAndCommitBoats(nextBoats, stage1.plan.length)) {
      return {
        ok: overflowBlockedSizes.length === 0,
        placedCount: stage1.plan.length,
        unplacedSizes: [...overflowBlockedSizes],
        splitNotices: [],
        bagAssumedSizes: [],
        cycledReset: stage1.cycledReset,
        safetyAborted: false
      };
    }
    return { ok: false, placedCount: 0, unplacedSizes: [...sizesToPlace.map(s => `${s}名枠`), ...overflowBlockedSizes], splitNotices: [], bagAssumedSizes: [], cycledReset: false, safetyAborted: true };
  }

  // 【第2段階】純粋な空席だけで収まらない場合のみ、連続した1人分荷物に複数組が含まれるとみなして差し引き、残りを純粋な空席へ配置（荷物は絶対に上書きしない）
  const bagRuns = getContiguousSingleBagRuns(targetSlot);
  if (bagRuns.length > 0) {
    const maxMatched = matchSingleBagRunsToUnheldMultiGroups(sizesToPlace, bagRuns);
    if (maxMatched.length > 0) {
      const remaining = [...sizesToPlace];
      const assumed = [];
      let assumedSeats = 0;
      for (const mSz of maxMatched) {
        const pos = remaining.indexOf(mSz);
        if (pos >= 0) {
          remaining.splice(pos, 1);
          assumed.push(mSz);
          assumedSeats += mSz;
          const stage2 = runContinuousSearch(remaining, assumedSeats);
          if (stage2.plan) {
            const nextBoats = applyPlanToFreshBoats(stage2.plan);
            if (nextBoats && verifyAndCommitBoats(nextBoats, stage2.plan.length)) {
              return {
                ok: overflowBlockedSizes.length === 0,
                placedCount: stage2.plan.length,
                unplacedSizes: [...overflowBlockedSizes],
                splitNotices: [],
                bagAssumedSizes: assumed.map(s => `${s}名組`),
                cycledReset: stage2.cycledReset,
                safetyAborted: false
              };
            }
          }
        }
      }
    }
  }

  // 【第3段階】どうしても全員を連続席に収められない場合のみ、純粋な空席の範囲で多い順に配置し、3名以上だけ最小限の半分分割を行う
  const fallbackBoats = JSON.parse(JSON.stringify(baseBoatsSnapshot));
  const tryPlaceHalfSplitGroup = (boatsArr, totalSz) => {
    if (Number(totalSz) <= 2) return false;
    const halfA = Math.ceil(totalSz / 2);
    const halfB = Math.floor(totalSz / 2);
    if (halfB < 1) return false;

    const splitGrpId = makeUniqueId("splitgrp");
    const sameBoatPairs = [];
    boatsArr.forEach((b, bIdx) => {
      const rank = getBoatPriorityRank(b.name);
      const easyBoat = isEasyBoardingBoat(b.name);
      const pairsToTry = halfA === halfB
        ? [{ lSz: halfA, rSz: halfB }]
        : [{ lSz: halfA, rSz: halfB }, { lSz: halfB, rSz: halfA }];

      pairsToTry.forEach(({ lSz, rSz }) => {
        const lLen = b.leftSeats.length;
        const rLen = b.rightSeats.length;
        if (lSz > lLen || rSz > rLen) return;
        for (let lSt = 0; lSt <= lLen - lSz; lSt++) {
          if (!canPlaceInBoats(boatsArr, bIdx, "leftSeats", lSt, lSz)) continue;
          for (let rSt = 0; rSt <= rLen - rSz; rSt++) {
            if (!canPlaceInBoats(boatsArr, bIdx, "rightSeats", rSt, rSz)) continue;
            let score = rank * 15000 + (easyBoat ? 2000 : 0);
            if (lSt + lSz === lLen) score += 50000;
            if (rSt + rSz === rLen) score += 50000;
            score += Math.abs((lLen - (lSt + lSz)) - (rLen - (rSt + rSz))) * 300;
            sameBoatPairs.push({ bIdx, lSt, lSz, rSt, rSz, score });
          }
        }
      });
    });

    if (sameBoatPairs.length > 0) {
      sameBoatPairs.sort((a, b) => a.score - b.score);
      const chosen = sameBoatPairs[0];
      const bidLeft = makeUniqueId("sblk");
      const bidRight = makeUniqueId("sblk");
      for (let i = chosen.lSt; i < chosen.lSt + chosen.lSz; i++) {
        boatsArr[chosen.bIdx].leftSeats[i] = {
          type: "SHOP",
          blockId: bidLeft,
          blockSize: chosen.lSz,
          blockPos: i - chosen.lSt + 1,
          splitGroupId: splitGrpId,
          splitTotalSize: totalSz,
          autoPlaced: true,
          holderId: "",
          holderName: "",
          holderCount: 0
        };
      }
      for (let i = chosen.rSt; i < chosen.rSt + chosen.rSz; i++) {
        boatsArr[chosen.bIdx].rightSeats[i] = {
          type: "SHOP",
          blockId: bidRight,
          blockSize: chosen.rSz,
          blockPos: i - chosen.rSt + 1,
          splitGroupId: splitGrpId,
          splitTotalSize: totalSz,
          autoPlaced: true,
          holderId: "",
          holderName: "",
          holderCount: 0
        };
      }
      return { partA: halfA, partB: halfB, boatName: boatsArr[chosen.bIdx].name };
    }

    const backup = JSON.parse(JSON.stringify(boatsArr));
    const cand1 = getOrderedCandidatesForSize(boatsArr, halfA)[0];
    if (!cand1) return false;
    const bid1 = makeUniqueId("sblk");
    for (let i = cand1.st; i < cand1.st + halfA; i++) {
      boatsArr[cand1.bIdx][cand1.sk][i] = {
        type: "SHOP",
        blockId: bid1,
        blockSize: halfA,
        blockPos: i - cand1.st + 1,
        splitGroupId: splitGrpId,
        splitTotalSize: totalSz,
        autoPlaced: true,
        holderId: "",
        holderName: "",
        holderCount: 0
      };
    }
    const cand2 = getOrderedCandidatesForSize(boatsArr, halfB)[0];
    if (!cand2) {
      boatsArr.splice(0, boatsArr.length, ...backup);
      return false;
    }
    const bid2 = makeUniqueId("sblk");
    for (let i = cand2.st; i < cand2.st + halfB; i++) {
      boatsArr[cand2.bIdx][cand2.sk][i] = {
        type: "SHOP",
        blockId: bid2,
        blockSize: halfB,
        blockPos: i - cand2.st + 1,
        splitGroupId: splitGrpId,
        splitTotalSize: totalSz,
        autoPlaced: true,
        holderId: "",
        holderName: "",
        holderCount: 0
      };
    }
    return { partA: halfA, partB: halfB, boatName: boatsArr[cand1.bIdx].name };
  };

  let placedCount = 0;
  let createdBlocks = 0;
  const unplacedSizes = [];
  const splitNotices = [];

  for (const sz of sizesToPlace) {
    const best = getOrderedCandidatesForSize(fallbackBoats, sz)[0];
    if (best) {
      const newBlockId = makeUniqueId("sblk");
      const targetArr = fallbackBoats[best.bIdx][best.sk];
      for (let i = best.st; i < best.st + sz; i++) {
        targetArr[i] = {
          type: "SHOP",
          blockId: newBlockId,
          blockSize: sz,
          blockPos: i - best.st + 1,
          autoPlaced: true,
          holderId: "",
          holderName: "",
          holderCount: 0
        };
      }
      placedCount++;
      createdBlocks++;
    } else {
      const splitRes = allowHalfSplit ? tryPlaceHalfSplitGroup(fallbackBoats, sz) : false;
      if (splitRes) {
        placedCount++;
        createdBlocks += 2;
        splitNotices.push(`${sz}名様 → ${splitRes.partA}名＋${splitRes.partB}名（${splitRes.boatName}）`);
      } else {
        unplacedSizes.push(`${sz}名枠`);
      }
    }
  }

  if (!verifyAndCommitBoats(fallbackBoats, createdBlocks)) {
    return {
      ok: false,
      placedCount: 0,
      unplacedSizes: [...sizesToPlace.map(s => `${s}名枠`), ...overflowBlockedSizes],
      splitNotices: [],
      bagAssumedSizes: [],
      cycledReset: false,
      safetyAborted: true
    };
  }

  const allUnplacedSizes = [...unplacedSizes, ...overflowBlockedSizes];
  return {
    ok: allUnplacedSizes.length === 0,
    placedCount,
    unplacedSizes: allUnplacedSizes,
    splitNotices,
    bagAssumedSizes: [],
    cycledReset: false,
    safetyAborted: false
  };
}// 船全体の「総座席数」「確定済」「荷物」「手動店取り」「純粋な空き席」を正確に集計するヘルパー
function getSlotCapacityBreakdown(slot) {
  const s = slot || getCur();
  let totalSeats = 0;
  let assignedSeats = 0;
  let bagSeats = 0;
  let manualShopSeats = 0;
  let autoShopSeats = 0;
  let emptySeats = 0;

  (s.boats || []).forEach(b => ["leftSeats", "rightSeats"].forEach(sk => {
    (b[sk] || []).forEach(c => {
      totalSeats++;
      if (!c) {
        emptySeats++;
      } else if (c.type === "ASSIGNED") {
        assignedSeats++;
      } else if (c.type === "BAG") {
        bagSeats++;
      } else if (isShopSeat(c)) {
        if (c.autoPlaced && !c.holderId) autoShopSeats++;
        else manualShopSeats++;
      }
    });
  }));

  return {
    totalSeats,
    assignedSeats,
    bagSeats,
    manualShopSeats,
    autoShopSeats,
    emptySeats
  };
}

// 予約総数と船の総定員を比較（荷物は予約客の場所取りのため二重カウントしない）
function checkSlotSeatDeficit(slot) {
  const s = slot || getCur();
  if (!s || s.step !== "seats") return { isShort: false, shortSeats: 0, totalSeats: 0, totalGuests: 0, adjSeats: 0 };
  const cap = getSlotCapacityBreakdown(s);
  const totalGuests = getActiveGuests(s).reduce((a, g) => a + (getBoardGuestCount(g) || 0), 0);
  const diff = cap.totalSeats - totalGuests;
  return {
    isShort: diff < 0,
    shortSeats: diff < 0 ? Math.abs(diff) : 0,
    totalSeats: cap.totalSeats,
    totalGuests,
    adjSeats: Math.max(0, diff)
  };
}

function alertIfSlotSeatDeficit(slot) {
  const s = slot || getCur();
  const res = checkSlotSeatDeficit(s);
  if (!res.isShort) return false;
  toast(
    `【${s.fish}】の座席数が ${res.shortSeats}席 足りません（船の定員 ${res.totalSeats}席 ／ 予約 ${res.totalGuests}名）\n「座席 ＋ / −」で席を増やすか、配船を調整してください`,
    "alert"
  );
  return true;
}

const BOAT_STD_MAX_MAP = {
  "31号船": 24,
  "32号船": 24,
  "27号船": 20,
  "25号船": 18,
  "智丸": 10
};

function getBoatStdMax(boatName) {
  return BOAT_STD_MAX_MAP[boatName] || 20;
}

const BOAT_SIDE_CAP_MAP = {
  "31号船": 12,
  "32号船": 12,
  "27号船": 10,
  "25号船": 9,
  "智丸": 5
};

function getBoatSideReserveCap(boatName) {
  return BOAT_SIDE_CAP_MAP[boatName] || 12;
}

function isBoatSideOverrideAllowed(slot, boatName, sideKey) {
  if (!slot || !slot.sideOverrideMap || typeof slot.sideOverrideMap !== "object") return false;
  const key = `${boatName || ""}::${sideKey || ""}`;
  return Boolean(slot.sideOverrideMap[key]);
}

function setBoatSideOverrideAllowed(slot, boatName, sideKey, allowed) {
  if (!slot) return;
  if (!slot.sideOverrideMap || typeof slot.sideOverrideMap !== "object") {
    slot.sideOverrideMap = {};
  }
  const key = `${boatName || ""}::${sideKey || ""}`;
  if (allowed) slot.sideOverrideMap[key] = true;
  else delete slot.sideOverrideMap[key];
}

function cleanupBoatSideOverridesIfWithinCap(slot) {
  if (!slot || !slot.sideOverrideMap || !Array.isArray(slot.boats)) return;
  slot.boats.forEach(b => {
    const cap = getBoatSideReserveCap(b.name);
    ["leftSeats", "rightSeats"].forEach(sk => {
      if ((b[sk] || []).length <= cap && isBoatSideOverrideAllowed(slot, b.name, sk)) {
        setBoatSideOverrideAllowed(slot, b.name, sk, false);
      }
    });
  });
}

function formatSideHeaderWithOverride(slot, boat, sideKey, baseText) {
  return baseText;
}
function showSeatNoticeDialog(opts) {
  const {
    title = "確認",
    message = "",
    primaryLabel = "OK",
    secondaryLabel = "",
    tertiaryLabel = "",
    secondaryPrimaryStyle = false,
    onPrimary = null,
    onSecondary = null,
    onTertiary = null
  } = opts || {};

  let backdrop = document.getElementById("ymSeatNoticeBackdrop");
  if (!backdrop) {
    backdrop = document.createElement("div");
    backdrop.id = "ymSeatNoticeBackdrop";
    backdrop.style.cssText = [
      "position:fixed;inset:0;background:rgba(2,6,23,0.82);",
      "display:flex;align-items:center;justify-content:center;padding:16px;z-index:99999;"
    ].join("");
    backdrop.innerHTML = `
      <div class="ym-autoseat-box" role="dialog" aria-modal="true">
        <div id="ymSeatNoticeTitle" class="ym-autoseat-msg"></div>
        <div id="ymSeatNoticeBody" class="ym-autoseat-sub" style="white-space:pre-line;"></div>
        <div class="ym-autoseat-actions">
          <button type="button" id="ymSeatNoticePrimary" class="ym-autoseat-btn primary"></button>
          <button type="button" id="ymSeatNoticeSecondary" class="ym-autoseat-btn manual"></button>
          <button type="button" id="ymSeatNoticeTertiary" class="ym-autoseat-btn manual" style="display:none;"></button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
  }

  const titleEl = document.getElementById("ymSeatNoticeTitle");
  const bodyEl = document.getElementById("ymSeatNoticeBody");
  const priBtn = document.getElementById("ymSeatNoticePrimary");
  const secBtn = document.getElementById("ymSeatNoticeSecondary");
  const terBtn = document.getElementById("ymSeatNoticeTertiary");

  titleEl.textContent = title;
  bodyEl.textContent = message;
  priBtn.textContent = primaryLabel;

  const closeDlg = () => {
    backdrop.remove();
  };

  priBtn.onclick = () => {
    closeDlg();
    if (typeof onPrimary === "function") onPrimary();
  };

  if (secondaryLabel) {
    secBtn.style.display = "";
    secBtn.className = secondaryPrimaryStyle ? "ym-autoseat-btn primary" : "ym-autoseat-btn manual";
    secBtn.textContent = secondaryLabel;
    secBtn.onclick = () => {
      closeDlg();
      if (typeof onSecondary === "function") onSecondary();
    };
  } else {
    secBtn.style.display = "none";
    secBtn.onclick = null;
  }

  if (terBtn) {
    if (tertiaryLabel) {
      terBtn.style.display = "";
      terBtn.textContent = tertiaryLabel;
      terBtn.onclick = () => {
        closeDlg();
        if (typeof onTertiary === "function") onTertiary();
      };
    } else {
      terBtn.style.display = "none";
      terBtn.onclick = null;
    }
  }
}

function showSeatPickShrinkDialog(opts) {
  const {
    title = "空席にする席を選んでください",
    message = "",
    items = [],
    needCount = 1,
    onConfirm = null
  } = opts || {};

  const old = document.getElementById("ymSeatPickShrinkBackdrop");
  if (old) old.remove();

  const backdrop = document.createElement("div");
  backdrop.id = "ymSeatPickShrinkBackdrop";
  backdrop.style.cssText = [
    "position:fixed;inset:0;background:rgba(2,6,23,0.82);",
    "display:flex;align-items:center;justify-content:center;padding:16px;z-index:99999;"
  ].join("");
  backdrop.innerHTML = `
    <div class="ym-autoseat-box" role="dialog" aria-modal="true">
      <div id="ymSeatPickTitle" class="ym-autoseat-msg"></div>
      <div id="ymSeatPickBody" class="ym-autoseat-sub" style="white-space:pre-line;"></div>
      <div id="ymSeatPickList" class="ym-autoseat-list"></div>
      <div id="ymSeatPickHint" class="ym-autoseat-warn" style="display:none;"></div>
      <div class="ym-autoseat-actions">
        <button type="button" id="ymSeatPickExecBtn" class="ym-autoseat-btn primary" disabled></button>
        <button type="button" id="ymSeatPickCancelBtn" class="ym-autoseat-btn manual">キャンセル</button>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);

  const titleEl = document.getElementById("ymSeatPickTitle");
  const bodyEl = document.getElementById("ymSeatPickBody");
  const listEl = document.getElementById("ymSeatPickList");
  const hintEl = document.getElementById("ymSeatPickHint");
  const execBtn = document.getElementById("ymSeatPickExecBtn");
  const cancelBtn = document.getElementById("ymSeatPickCancelBtn");

  titleEl.textContent = title;
  bodyEl.textContent = message;

  const selectedKeys = new Set();

  const closeDlg = () => {
    backdrop.remove();
  };

  const renderPickList = () => {
    listEl.innerHTML = items.map((it, idx) => {
      const checked = selectedKeys.has(it.key);
      return `
        <label class="ym-autoseat-row ${checked ? "is-checked" : ""}">
          <span class="ym-autoseat-left">
            <input type="checkbox" data-pick-idx="${idx}" ${checked ? "checked" : ""} />
            <span class="ym-autoseat-name">${it.label}</span>
          </span>
          <span class="ym-autoseat-plan ${checked ? "is-over" : "is-zero"}">${checked ? "空席にする" : "残す"}</span>
        </label>
      `;
    }).join("");

    listEl.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      cb.onchange = () => {
        const it = items[Number(cb.dataset.pickIdx)];
        if (!it) return;
        if (cb.checked) {
          if (needCount === 1) {
            selectedKeys.clear();
            selectedKeys.add(it.key);
          } else if (selectedKeys.size < needCount) {
            selectedKeys.add(it.key);
          } else {
            cb.checked = false;
            toast(`空席にする席は ${needCount}席 まで選べます`);
            return;
          }
        } else {
          selectedKeys.delete(it.key);
        }
        renderPickList();
      };
    });

    const rem = needCount - selectedKeys.size;
    if (rem > 0) {
      hintEl.style.display = "block";
      hintEl.textContent = `空席にする席をあと ${rem}席 選んでください（${selectedKeys.size}/${needCount}席 選択中）`;
      execBtn.disabled = true;
      execBtn.textContent = `選択した ${needCount}席 を空席にする`;
    } else {
      hintEl.style.display = "none";
      hintEl.textContent = "";
      execBtn.disabled = false;
      execBtn.textContent = `選択した ${needCount}席 を空席にする`;
    }
  };

  execBtn.onclick = () => {
    if (selectedKeys.size !== needCount) return;
    const picked = [...selectedKeys];
    closeDlg();
    if (typeof onConfirm === "function") onConfirm(picked);
  };
  cancelBtn.onclick = closeDlg;

  renderPickList();
}
function isMovableAutoSeatCell(c) {
  return Boolean(c && isShopSeat(c) && !c.holderId && c.autoPlaced && !c.restoredBag);
}

function detectGuestAnchorDirection(seatsArr, origStart, origEnd) {
  const len = (seatsArr || []).length;
  const distToMiyoshi = origStart;
  const distToTomo = (len - 1) - origEnd;
  return distToTomo < distToMiyoshi ? "tomo" : "miyoshi";
}

function findContiguousExpandSpan(slot, boat, sideKey, guestId, targetCount, origStart, origEnd) {
  const arr = boat[sideKey] || [];
  const len = arr.length;
  if (targetCount <= 0 || targetCount > len) return null;
  const targetId = String(guestId);
  const direction = detectGuestAnchorDirection(arr, origStart, origEnd);

  const minStart = Math.max(0, origEnd - targetCount + 1);
  const maxStart = Math.min(origStart, len - targetCount);
  if (minStart > maxStart) return null;

  const candidates = [];
  for (let start = minStart; start <= maxStart; start++) {
    let blocked = false;
    let shiftedAutoCount = 0;
    for (let i = start; i < start + targetCount; i++) {
      const c = arr[i];
      if (!c) continue;
      if (c.type === "ASSIGNED" && String(c.guestId) === targetId) continue;
      if (isMovableAutoSeatCell(c)) {
        shiftedAutoCount += 1;
      } else {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;

    const end = start + targetCount - 1;
    const primaryDiff = direction === "tomo"
      ? Math.abs(end - origEnd)
      : Math.abs(start - origStart);
    candidates.push({ start, shiftedAutoCount, primaryDiff, rebalancePenalty: 0 });
  }

  if (candidates.length === 0) return null;

  if (candidates.length > 1 && countAutoPlacedShopBlocks(slot) > 0) {
    const bIdx = (slot.boats || []).indexOf(boat);
    const guest = (slot.guests || []).find(g => String(g.id) === targetId);
    candidates.forEach(cand => {
      const simSlot = JSON.parse(JSON.stringify(slot));
      const simArr = simSlot.boats[bIdx][sideKey];
      clearAutoPlacedShopBlocksInSlot(simSlot);
      for (let i = 0; i < simArr.length; i++) {
        if (simArr[i] && simArr[i].type === "ASSIGNED" && String(simArr[i].guestId) === targetId) {
          simArr[i] = null;
        }
      }
      for (let k = 0; k < targetCount; k++) {
        simArr[cand.start + k] = {
          type: "ASSIGNED",
          guestId: targetId,
          name: guest ? guest.name : "",
          count: targetCount,
          note: guest ? guest.note : "",
          autoAssigned: false
        };
      }
      const simRes = computeMultiShopPlacementOnSlot(simSlot);
      cand.rebalancePenalty = simRes.ok ? 0 : 1;
    });
  }

  candidates.sort((a, b) =>
    (a.rebalancePenalty - b.rebalancePenalty)
    || (a.primaryDiff - b.primaryDiff)
    || (a.shiftedAutoCount - b.shiftedAutoCount)
    || (direction === "tomo" ? (b.start - a.start) : (a.start - b.start))
  );
  return candidates[0];
}

function expandAssignedGuestInSlot(slot, guestId, oldCount, newCount, options = {}) {
  const { runRebalance = true, expandDir = null } = options;  if (!slot || !Array.isArray(slot.boats)) return { expanded: false, reason: "no_slot" };
  const targetId = String(guestId);
  const guest = (slot.guests || []).find(g => String(g.id) === targetId);
  if (!guest) return { expanded: false, reason: "no_guest" };

  const seatHits = [];
  slot.boats.forEach((b, bIdx) => {
    ["leftSeats", "rightSeats"].forEach(sk => {
      (b[sk] || []).forEach((c, idx) => {
        if (c && c.type === "ASSIGNED" && String(c.guestId) === targetId) {
          seatHits.push({ bIdx, boat: b, sk, idx });
        }
      });
    });
  });

  if (seatHits.length === 0) return { expanded: false, reason: "not_assigned" };
  if (oldCount > 0 && seatHits.length < oldCount) return { expanded: false, reason: "partial" };

  const first = seatHits[0];
  const sameBoatAndSide = seatHits.every(h => h.bIdx === first.bIdx && h.sk === first.sk);
  if (!sameBoatAndSide) return { expanded: false, reason: "split" };

  const indices = seatHits.map(h => h.idx).sort((a, b) => a - b);
  const origStart = indices[0];
  const origEnd = indices[indices.length - 1];
  const isContiguous = (origEnd - origStart + 1) === indices.length;
  if (!isContiguous) return { expanded: false, reason: "non_contiguous" };

  const arrCheck = first.boat[first.sk] || [];
  const need = newCount - indices.length;
  const canDirectRange = (stPos, edPos) => {
    if (stPos < 0 || edPos >= arrCheck.length) return false;
    for (let i = stPos; i <= edPos; i++) {
      const c = arrCheck[i];
      if (!c) continue;
      if (c.type === "ASSIGNED" && String(c.guestId) === targetId) continue;
      if (!isMovableAutoSeatCell(c)) return false;
    }
    return true;
  };
  const bowStart = origStart - need;
  const sternEnd = origEnd + need;
  const canDirectBow = need > 0 && canDirectRange(bowStart, origEnd);
  const canDirectStern = need > 0 && canDirectRange(origStart, sternEnd);

  if (!expandDir && canDirectBow && canDirectStern) {
    return {
      expanded: false,
      reason: "blocked",
      bIdx: first.bIdx,
      sk: first.sk,
      guestId: targetId,
      boatName: first.boat.name,
      sideLabel: first.sk === "leftSeats" ? "左舷" : "右舷",
      guestName: guest.name,
      assignedCount: indices.length,
      newCount,
      directExpandPlans: {
        bow: { start: bowStart, end: origEnd },
        stern: { start: origStart, end: sternEnd }
      }
    };
  }

  let span = null;
  if (expandDir === "bow" && canDirectBow) {
    span = { start: bowStart, shiftedAutoCount: 0 };
  } else if (expandDir === "stern" && canDirectStern) {
    span = { start: origStart, shiftedAutoCount: 0 };
  } else {
    span = findContiguousExpandSpan(slot, first.boat, first.sk, targetId, newCount, origStart, origEnd);
  }

  if (!span) {
    const shiftPlans = buildNeighborShiftExpandPlans(first.boat[first.sk], targetId, newCount, origStart, origEnd);
    return {
      expanded: false,
      reason: "blocked",
      bIdx: first.bIdx,
      sk: first.sk,
      guestId: targetId,
      boatName: first.boat.name,
      sideLabel: first.sk === "leftSeats" ? "左舷" : "右舷",
      guestName: guest.name,
      assignedCount: indices.length,
      newCount,
      shiftPlans
    };
  }

  const hadAutoBlocks = countAutoPlacedShopBlocks(slot) > 0;
  if (hadAutoBlocks) {
    clearAutoPlacedShopBlocksInSlot(slot);
  }

  const arr = first.boat[first.sk];
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] && arr[i].type === "ASSIGNED" && String(arr[i].guestId) === targetId) {
      arr[i] = null;
    }
  }
  for (let k = 0; k < newCount; k++) {
    arr[span.start + k] = {
      type: "ASSIGNED",
      guestId: targetId,
      name: guest.name,
      count: newCount,
      note: guest.note,
      autoAssigned: false
    };
  }

  let rebalRes = null;
  if (runRebalance && hadAutoBlocks) {
    rebalRes = computeMultiShopPlacementOnSlot(slot);
  }

  return {
    expanded: true,
    boatName: first.boat.name,
    sideLabel: first.sk === "leftSeats" ? "左舷" : "右舷",
    startSeat: span.start + 1,
    endSeat: span.start + newCount,
    shiftedAutoCount: span.shiftedAutoCount,
    rebalRes
  };
}

function summarizeShiftedSeatCells(cells) {
  const seen = new Set();
  const labels = [];
  (cells || []).forEach(c => {
    if (!c) return;
    let key = "";
    let label = "";
    if (c.type === "ASSIGNED") {
      key = `g:${c.guestId}`;
      const nm = String(c.name || "").replace(/\(分\)$/, "").trim();
      label = `${nm}様(${c.count || 1}名)`;
    } else if (c.type === "BAG") {
      key = c.bagGroupId ? `b:${c.bagGroupId}` : `b1:${labels.length}`;
      label = formatBagSeatTextLabel(c);
    } else if (isShopSeat(c)) {
      if (c.holderId) {
        key = `sh:${c.holderId}`;
        label = `● ${c.holderName}様(${c.holderCount || 1}名)`;
      } else {
        key = `sb:${c.blockId || labels.length}`;
        label = `● ${c.blockSize || 1}名枠`;
      }
    }
    if (key && !seen.has(key)) {
      seen.add(key);
      labels.push(label);
    }
  });
  return labels;
}

function buildNeighborShiftExpandPlans(seatsArr, targetId, newCount, origStart, origEnd) {
  const arr = seatsArr || [];
  const len = arr.length;
  const origLen = origEnd - origStart + 1;
  const need = newCount - origLen;
  if (need <= 0 || newCount > len) return { bow: null, stern: null };

  const isFreeOrAuto = (c) => !c || isMovableAutoSeatCell(c);

  // 前（ミヨシ側）へずらす案
  let bow = null;
  const freeBefore = [];
  for (let i = origStart - 1; i >= 0; i--) {
    if (isFreeOrAuto(arr[i])) {
      freeBefore.push(i);
      if (freeBefore.length === need) break;
    }
  }
  if (freeBefore.length === need) {
    const boundary = freeBefore[freeBefore.length - 1];
    const movedCells = [];
    for (let i = boundary; i < origStart; i++) {
      if (!isFreeOrAuto(arr[i])) movedCells.push(arr[i]);
    }
    const newStart = origStart - need;
    bow = {
      dir: "bow",
      boundary,
      origStart,
      origEnd,
      newStart,
      newEnd: origEnd,
      need,
      movedLabels: summarizeShiftedSeatCells(movedCells)
    };
  }

  // 後ろ（オオドモ側）へずらす案
  let stern = null;
  const freeAfter = [];
  for (let i = origEnd + 1; i < len; i++) {
    if (isFreeOrAuto(arr[i])) {
      freeAfter.push(i);
      if (freeAfter.length === need) break;
    }
  }
  if (freeAfter.length === need) {
    const boundary = freeAfter[freeAfter.length - 1];
    const movedCells = [];
    for (let i = origEnd + 1; i <= boundary; i++) {
      if (!isFreeOrAuto(arr[i])) movedCells.push(arr[i]);
    }
    const newEnd = origEnd + need;
    stern = {
      dir: "stern",
      boundary,
      origStart,
      origEnd,
      newStart: origStart,
      newEnd,
      need,
      movedLabels: summarizeShiftedSeatCells(movedCells)
    };
  }

  return { bow, stern };
}

function applyNeighborShiftExpandPlan(slot, expandRes, plan) {
  if (!slot || !expandRes || !plan) return;
  const boat = (slot.boats || [])[expandRes.bIdx];
  const arr = boat && boat[expandRes.sk];
  const targetId = String(expandRes.guestId || "");
  const guest = (slot.guests || []).find(g => String(g.id) === targetId);
  if (!boat || !arr || !guest) return;

  const newCount = Number(expandRes.newCount) || 1;
  const hadAutoBlocks = countAutoPlacedShopBlocks(slot) > 0;
  const dirLabel = plan.dir === "bow" ? "前（ミヨシ側）" : "後ろ（オオドモ側）";

  pushUndo(`${guest.name}様（${newCount}名）を${dirLabel}へずらして並び配置`);

  if (hadAutoBlocks) {
    clearAutoPlacedShopBlocksInSlot(slot);
  }

  if (plan.dir === "bow") {
    const packed = [];
    for (let i = plan.boundary; i < plan.origStart; i++) {
      if (arr[i] !== null) packed.push(arr[i]);
    }
    for (let i = plan.boundary; i <= plan.origEnd; i++) {
      arr[i] = null;
    }
    packed.forEach((cell, idx) => {
      arr[plan.boundary + idx] = cell;
    });
  } else {
    const packed = [];
    for (let i = plan.origEnd + 1; i <= plan.boundary; i++) {
      if (arr[i] !== null) packed.push(arr[i]);
    }
    for (let i = plan.origStart; i <= plan.boundary; i++) {
      arr[i] = null;
    }
    const startPack = plan.boundary - packed.length + 1;
    packed.forEach((cell, idx) => {
      arr[startPack + idx] = cell;
    });
  }

  for (let i = plan.newStart; i <= plan.newEnd; i++) {
    arr[i] = {
      type: "ASSIGNED",
      guestId: targetId,
      name: guest.name,
      count: newCount,
      note: guest.note,
      autoAssigned: false
    };
  }

  let rebalRes = null;
  if (hadAutoBlocks) {
    rebalRes = computeMultiShopPlacementOnSlot(slot);
  }

  save();
  render();
  const guestModal = document.getElementById("guestListModal");
  if (guestModal && guestModal.classList.contains("open") && typeof renderGuestListModal === "function") {
    renderGuestListModal();
  }

  const rangeStr = `${expandRes.boatName} ${expandRes.sideLabel}${plan.newStart + 1}番〜${plan.newEnd + 1}番`;
  if (rebalRes && !rebalRes.ok) {
    toast(`${guest.name}様（${newCount}名）を ${rangeStr} に並べて配置しました（未配置：${rebalRes.unplacedSizes.join("・")}）`, "alert");
  } else if (rebalRes && rebalRes.placedCount > 0) {
    toast(`${guest.name}様（${newCount}名）を ${rangeStr} に並べて配置し、○枠を再配置しました`);
  } else {
    toast(`${guest.name}様（${newCount}名）を ${rangeStr} に並べて配置しました`);
  }
}

function showExpandBlockedNoticeDialog(slot, expandRes) {
  if (!slot || !expandRes || expandRes.reason !== "blocked") return;
  const guestName = expandRes.guestName || "お客様";
  const newCount = Number(expandRes.newCount) || 0;
  const assignedCount = Number(expandRes.assignedCount) || 0;
  const remainCount = Math.max(0, newCount - assignedCount);
  const boatName = expandRes.boatName || "";
  const sideLabel = expandRes.sideLabel || "";
  // 前・後ろの両方にそのまま空きがある場合：どちら側へ伸ばすか確認
  if (expandRes.directExpandPlans && expandRes.directExpandPlans.bow && expandRes.directExpandPlans.stern) {
    const bowP = expandRes.directExpandPlans.bow;
    const sternP = expandRes.directExpandPlans.stern;
    const applyDirectDir = (dir) => {
      pushUndo(`${guestName}様（${newCount}名）を${dir === "bow" ? "前（ミヨシ側）" : "後ろ（オオドモ側）"}へ伸ばして配置`);
      const res = expandAssignedGuestInSlot(slot, expandRes.guestId, assignedCount, newCount, { expandDir: dir });
      save();
      render();
      const guestModal = document.getElementById("guestListModal");
      if (guestModal && guestModal.classList.contains("open") && typeof renderGuestListModal === "function") {
        renderGuestListModal();
      }
      if (res && res.expanded) {
        toast(`${guestName}様（${newCount}名）を ${boatName} ${sideLabel}${res.startSeat}番〜${res.endSeat}番 に配置しました`);
      }
    };
    showSeatNoticeDialog({
      title: "どちら側へ席を伸ばしますか？",
      message: `${guestName}様（${boatName} ${sideLabel}）の人数が ${assignedCount}名 → ${newCount}名 に増えます。\n前後どちらにも空きがあるため、伸ばす側を選んでください。`,
      primaryLabel: `前（ミヨシ側）へ伸ばす（${bowP.start + 1}〜${bowP.end + 1}番）`,
      secondaryLabel: `後ろ（オオドモ側）へ伸ばす（${sternP.start + 1}〜${sternP.end + 1}番）`,
      tertiaryLabel: "そのままにする",
      secondaryPrimaryStyle: true,
      onPrimary: () => applyDirectDir("bow"),
      onSecondary: () => applyDirectDir("stern")
    });
    return;
  }

  const bowPlan = expandRes.shiftPlans && expandRes.shiftPlans.bow;
  const sternPlan = expandRes.shiftPlans && expandRes.shiftPlans.stern;

  // 前・後ろの両方にずらせる場合：どちらへずらすか確認
  if (bowPlan && sternPlan) {
    const bowMoved = bowPlan.movedLabels.length > 0 ? bowPlan.movedLabels.join("・") : "隣の席";
    const sternMoved = sternPlan.movedLabels.length > 0 ? sternPlan.movedLabels.join("・") : "隣の席";
    showSeatNoticeDialog({
      title: "隣をずらして並べられます",
      message: `${guestName}様（${newCount}名）は、${boatName} ${sideLabel}で前・後ろのどちらへもずらして並べられます。どちらにずらしますか？\n\n・前へずらす：${bowMoved} を前へ → ${bowPlan.newStart + 1}番〜${bowPlan.newEnd + 1}番\n・後ろへずらす：${sternMoved} を後ろへ → ${sternPlan.newStart + 1}番〜${sternPlan.newEnd + 1}番`,
      primaryLabel: `前（ミヨシ側）へずらす（${bowPlan.newStart + 1}〜${bowPlan.newEnd + 1}番）`,
      secondaryLabel: `後ろ（オオドモ側）へずらす（${sternPlan.newStart + 1}〜${sternPlan.newEnd + 1}番）`,
      tertiaryLabel: "そのままにする",
      secondaryPrimaryStyle: true,
      onPrimary: () => applyNeighborShiftExpandPlan(slot, expandRes, bowPlan),
      onSecondary: () => applyNeighborShiftExpandPlan(slot, expandRes, sternPlan)
    });
    return;
  }

  // 片方だけ（前側のみ、または後ろ側のみ）ずらせる場合
  const singlePlan = bowPlan || sternPlan;
  if (singlePlan) {
    const dirName = singlePlan.dir === "bow" ? "前（ミヨシ側）" : "後ろ（オオドモ側）";
    const movedText = singlePlan.movedLabels.length > 0 ? singlePlan.movedLabels.join("・") : "隣の席";
    showSeatNoticeDialog({
      title: "隣をずらして並べますか？",
      message: `${boatName} ${sideLabel}の「${movedText}」を${dirName}へずらして、${guestName}様（${newCount}名）を ${singlePlan.newStart + 1}番〜${singlePlan.newEnd + 1}番 の並びで配置しますか？`,
      primaryLabel: `${dirName}へずらして並べる`,
      secondaryLabel: "そのままにする",
      onPrimary: () => applyNeighborShiftExpandPlan(slot, expandRes, singlePlan)
    });
    return;
  }

  const goManualAdjust = () => {
    if (slot.fish && state.activeFish !== slot.fish && state.fishData[slot.fish]) {
      state.activeFish = slot.fish;
    }
    if (boatName) {
      slot.view = boatName;
    }
    selectGuestForSeatAssignment(null);
    if (typeof closeModal === "function") {
      closeModal("guestListModal");
    }
    save();
    render();
  };

  const boatObj = (slot.boats || [])[expandRes.bIdx];
  const sideArr = boatObj && boatObj[expandRes.sk];
  const otherSk = expandRes.sk === "leftSeats" ? "rightSeats" : "leftSeats";
  const otherArr = boatObj && boatObj[otherSk];
  const otherSideLabel = otherSk === "leftSeats" ? "左舷" : "右舷";

  if (boatObj && sideArr && remainCount > 0 && (sideArr.length + remainCount) <= 15) {
    const otherFreeCount = (otherArr || []).filter(c => !c || isMovableAutoSeatCell(c)).length;
    const canTransferFromOther = otherArr && otherArr.length > remainCount && otherFreeCount >= remainCount;

    const executeAddAndArrange = (moveFromOtherSide) => {
      const hadAutoBlocks = countAutoPlacedShopBlocks(slot) > 0;
      pushUndo(moveFromOtherSide
        ? `${boatName} ${otherSideLabel}の空席${remainCount}席を${sideLabel}へ移して${guestName}様を並び配置`
        : `${boatName} ${sideLabel}に${remainCount}席追加して${guestName}様を並び配置`
      );

      if (hadAutoBlocks) {
        clearAutoPlacedShopBlocksInSlot(slot);
      }

      if (moveFromOtherSide) {
        for (let k = 0; k < remainCount; k++) {
          const rmIdx = findBestRemoveIndexPreservingEnds(boatObj[otherSk]);
          if (rmIdx >= 0) boatObj[otherSk].splice(rmIdx, 1);
        }
      }
      for (let k = 0; k < remainCount; k++) {
        addOneSeatToBoatSmart(boatObj, expandRes.sk);
      }
      boatObj.leftCap = boatObj.leftSeats.length;
      boatObj.rightCap = boatObj.rightSeats.length;

      const cap = getBoatSideReserveCap(boatObj.name);
      if (boatObj[expandRes.sk].length > cap) {
        setBoatSideOverrideAllowed(slot, boatObj.name, expandRes.sk, true);
      }

      const expRes = expandAssignedGuestInSlot(slot, expandRes.guestId, assignedCount, newCount, { runRebalance: false });
      if (!expRes.expanded && expRes.shiftPlans) {
        const chosenPlan = expRes.shiftPlans.bow || expRes.shiftPlans.stern;
        if (chosenPlan) {
          applyNeighborShiftExpandPlan(slot, expRes, chosenPlan);
          return;
        }
      }

      let rebalRes = null;
      if (hadAutoBlocks) {
        rebalRes = computeMultiShopPlacementOnSlot(slot);
      }
      save();
      render();
      const guestModal = document.getElementById("guestListModal");
      if (guestModal && guestModal.classList.contains("open") && typeof renderGuestListModal === "function") {
        renderGuestListModal();
      }

      if (expRes.expanded) {
        const actionDesc = moveFromOtherSide ? `${otherSideLabel}の空席${remainCount}席を移し、` : `${sideLabel}に${remainCount}席追加し、`;
        if (rebalRes && !rebalRes.ok) {
          toast(`${actionDesc}${guestName}様（${newCount}名）を ${expRes.startSeat}番〜${expRes.endSeat}番 に並べました（未配置：${rebalRes.unplacedSizes.join("・")}）`, "alert");
        } else {
          toast(`${actionDesc}${guestName}様（${newCount}名）を ${expRes.startSeat}番〜${expRes.endSeat}番 に並べました`);
        }
      } else {
        toast(`席数を調整しましたが自動で並べられませんでした。手動で調整してください`, "alert");
      }
    };

    if (canTransferFromOther) {
      showSeatNoticeDialog({
        title: `${sideLabel}の席数が足りません`,
        message: `${boatName} ${sideLabel}は満席ですが、${otherSideLabel}に空席があります。\n${guestName}様（${newCount}名）を並べるために、どのように調整しますか？`,
        primaryLabel: `${otherSideLabel}の空席を${remainCount}席移して並べる（定員維持）`,
        secondaryLabel: `${sideLabel}に${remainCount}席追加して並べる`,
        tertiaryLabel: "座席表へ戻って手動で調整する",
        secondaryPrimaryStyle: true,
        onPrimary: () => executeAddAndArrange(true),
        onSecondary: () => executeAddAndArrange(false),
        onTertiary: goManualAdjust
      });
      return;
    }

    showSeatNoticeDialog({
      title: `${sideLabel}の席数が足りません`,
      message: `${boatName} ${sideLabel}に空きがないため、${guestName}様（${newCount}名）を並べられません。\n${sideLabel}に ${remainCount}席 追加して並べて配置しますか？`,
      primaryLabel: `${sideLabel}に${remainCount}席追加して並べる`,
      secondaryLabel: "座席表へ戻って手動で調整する",
      onPrimary: () => executeAddAndArrange(false),
      onSecondary: goManualAdjust
    });
    return;
  }

  showSeatNoticeDialog({
    title: "この場所には並べられません",
    message: `${guestName}様（${newCount}名）は、${boatName} ${sideLabel}に他の確定客・手動SEAT・荷物があるため、自動で並べて伸ばせませんでした。\n（現在 ${assignedCount}/${newCount}席 確定 ／ 残り ${remainCount}名分が未配置）\n\n座席表へ戻って手動で調整してください。`,
    primaryLabel: "座席表へ戻って調整する",
    secondaryLabel: "あとで調整する（閉じる）",
    onPrimary: goManualAdjust
  });
}

function isLargeBoatName(boatName) {
  return boatName === "31号船" || boatName === "32号船";
}

function getBoatHardMax(boat) {
  const lc = Number(boat.leftCap) || 0;
  const rc = Number(boat.rightCap) || 0;
  if ((lc === 0 && rc > 0) || (rc === 0 && lc > 0)) return 15;
  return 30;
}

function getAutoAddBoatTieOrder(boatName) {
  if (boatName === "32号船") return 0;
  if (boatName === "31号船") return 1;
  if (boatName === "27号船") return 2;
  if (boatName === "25号船") return 3;
  if (boatName === "智丸") return 4;
  return 5;
}

function computeAutoSeatDistribution(slot, selectedIndices, shortSeats) {
  const boats = (slot && slot.boats) || [];
  const items = boats.map((b, idx) => {
    const curCap = (b.leftSeats ? b.leftSeats.length : (Number(b.leftCap) || 0))
      + (b.rightSeats ? b.rightSeats.length : (Number(b.rightCap) || 0));
    return {
      idx,
      name: b.name,
      selected: selectedIndices.has(idx),
      baseCap: curCap,
      curCap,
      addCount: 0,
      stdMax: getBoatStdMax(b.name),
      hardMax: getBoatHardMax(b)
    };
  });

  let remaining = Math.max(0, Number(shortSeats) || 0);

  while (remaining > 0) {
    const underStd = items.filter(it => it.selected && it.curCap < it.stdMax && it.curCap < it.hardMax);
    if (underStd.length > 0) {
      underStd.sort((a, b) => (a.curCap - b.curCap) || (getAutoAddBoatTieOrder(a.name) - getAutoAddBoatTieOrder(b.name)));
      underStd[0].curCap += 1;
      underStd[0].addCount += 1;
      remaining -= 1;
      continue;
    }

    const largeOver = items.filter(it => it.selected && isLargeBoatName(it.name) && it.curCap < it.hardMax);
    if (largeOver.length > 0) {
      largeOver.sort((a, b) => (a.curCap - b.curCap) || (getAutoAddBoatTieOrder(a.name) - getAutoAddBoatTieOrder(b.name)));
      largeOver[0].curCap += 1;
      largeOver[0].addCount += 1;
      remaining -= 1;
      continue;
    }

    const otherOver = items.filter(it => it.selected && it.curCap < it.hardMax);
    if (otherOver.length > 0) {
      otherOver.sort((a, b) => (getAutoAddBoatTieOrder(a.name) - getAutoAddBoatTieOrder(b.name)) || (a.curCap - b.curCap));
      otherOver[0].curCap += 1;
      otherOver[0].addCount += 1;
      remaining -= 1;
      continue;
    }

    break;
  }

  return { items, unallocated: remaining };
}

function isFixedSeatOccupant(c) {
  if (!c) return false;
  if (c.type === "ASSIGNED" || c.type === "BAG") return true;
  if (isShopSeat(c) && (c.holderId || !c.autoPlaced)) return true;
  return false;
}

function isSameSeatGroupPair(a, b) {
  if (!a || !b) return false;
  if (a.type === "ASSIGNED" && b.type === "ASSIGNED" && a.guestId && String(a.guestId) === String(b.guestId)) return true;
  if (isShopSeat(a) && isShopSeat(b)) {
    if (a.holderId && b.holderId && String(a.holderId) === String(b.holderId)) return true;
    if (!a.holderId && !b.holderId && a.blockId && b.blockId && String(a.blockId) === String(b.blockId)) return true;
  }
  if (a.type === "BAG" && b.type === "BAG" && a.bagGroupId && b.bagGroupId && String(a.bagGroupId) === String(b.bagGroupId)) return true;
  return false;
}

function findBestInsertIndexPreservingEnds(arr) {
  const len = arr.length;
  if (len === 0) return 0;

  const miyoshiFixed = isFixedSeatOccupant(arr[0]);
  const oodomoFixed = isFixedSeatOccupant(arr[len - 1]);
  const mid = len / 2;

  let bestPos = len;
  let bestScore = Infinity;

  for (let pos = 0; pos <= len; pos++) {
    let score = 0;
    if (pos === len && oodomoFixed) score += 100000;
    if (pos === 0 && miyoshiFixed) score += 100000;
    if (pos > 0 && pos < len && isSameSeatGroupPair(arr[pos - 1], arr[pos])) score += 10000;
    if (pos === 0 || pos === len) score += 500;
    const touchesEmpty = (pos > 0 && arr[pos - 1] === null) || (pos < len && arr[pos] === null);
    if (!touchesEmpty) score += 50;
    score += Math.abs(pos - mid);

    if (score < bestScore) {
      bestScore = score;
      bestPos = pos;
    }
  }
  return bestPos;
}

function addOneSeatToBoatSmart(boat, preferredSk = null) {
  const lc = boat.leftSeats.length;
  const rc = boat.rightSeats.length;
  let targetSk = null;

  if (preferredSk === "leftSeats" && lc < 15) {
    targetSk = "leftSeats";
  } else if (preferredSk === "rightSeats" && rc < 15) {
    targetSk = "rightSeats";
  } else if (lc === 0 && rc > 0) {
    if (rc < 15) targetSk = "rightSeats";
  } else if (rc === 0 && lc > 0) {
    if (lc < 15) targetSk = "leftSeats";
  } else if (lc < 15 && rc < 15) {
    if (lc < rc) {
      targetSk = "leftSeats";
    } else if (rc < lc) {
      targetSk = "rightSeats";
    } else {
      targetSk = boat.name === "31号船" ? "rightSeats" : "leftSeats";
    }
  } else if (lc < 15) {
    targetSk = "leftSeats";
  } else if (rc < 15) {
    targetSk = "rightSeats";
  }

  if (!targetSk) return false;
  const insertIdx = findBestInsertIndexPreservingEnds(boat[targetSk]);
  boat[targetSk].splice(insertIdx, 0, null);
  boat.leftCap = boat.leftSeats.length;
  boat.rightCap = boat.rightSeats.length;
  return true;
}
function promptAutoAddSeatsIfDeficit(slot, onAfterAdd, options = {}) {
  const preferredBoatName = options && options.preferredBoatName ? options.preferredBoatName : null;
  const preferredSideKey = options && options.preferredSideKey ? options.preferredSideKey : null;
  const s = slot || getCur();
  const res = checkSlotSeatDeficit(s);
  if (!res.isShort) return false;

  if (!s.boats || s.boats.length === 0) {
    return alertIfSlotSeatDeficit(s);
  }

  let backdrop = document.getElementById("ymAutoSeatBackdrop");
  if (!backdrop) {
    backdrop = document.createElement("div");
    backdrop.id = "ymAutoSeatBackdrop";
    backdrop.innerHTML = `
      <div class="ym-autoseat-box" role="dialog" aria-modal="true">
        <div id="ymAutoSeatMsg" class="ym-autoseat-msg"></div>
        <div class="ym-autoseat-sub">自動で席を増やす船を選んでください（チェックを外すと振り分け対象外になります）</div>
        <div id="ymAutoSeatList" class="ym-autoseat-list"></div>
        <div id="ymAutoSeatWarn" class="ym-autoseat-warn" style="display:none;"></div>
        <div class="ym-autoseat-actions">
          <button type="button" id="ymAutoSeatExecBtn" class="ym-autoseat-btn primary">選択した船に自動で席を追加する</button>
          <button type="button" id="ymAutoSeatManualBtn" class="ym-autoseat-btn manual">手動で調整する</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
  }

  const msgEl = document.getElementById("ymAutoSeatMsg");
  const listEl = document.getElementById("ymAutoSeatList");
  const warnEl = document.getElementById("ymAutoSeatWarn");
  const execBtn = document.getElementById("ymAutoSeatExecBtn");
  const manualBtn = document.getElementById("ymAutoSeatManualBtn");

  const selectedIndices = new Set(s.boats.map((_, idx) => idx));
  const currentBoatName = preferredBoatName || (s.view && s.view !== "overview" ? s.view : null);
  msgEl.textContent = `【${s.fish}】の座席数が ${res.shortSeats}席 足りません\n（設定 ${res.totalSeats}席 ／ 予約 ${res.totalGuests}名）`;

  const renderPlanUi = () => {
    const plan = computeAutoSeatDistribution(s, selectedIndices, res.shortSeats);
    listEl.innerHTML = plan.items.map(it => {
      const isCurrent = Boolean(currentBoatName && it.name === currentBoatName);
      const isOver = it.curCap > it.stdMax && it.addCount > 0;
      let planText = "";
      let planCls = "ym-autoseat-plan";
      if (!it.selected) {
        planText = "対象外";
        planCls += " is-zero";
      } else if (it.addCount === 0) {
        planText = it.curCap >= it.stdMax ? "＋0席（上限）" : "＋0席";
        planCls += " is-zero";
      } else if (isOver) {
        planText = `＋${it.addCount}席 → ${it.curCap}名（上限超）`;
        planCls += " is-over";
      } else {
        planText = `＋${it.addCount}席 → 計${it.curCap}名`;
      }
      return `
        <label class="ym-autoseat-row ${it.selected ? "is-checked" : ""} ${isCurrent ? "is-current-boat" : ""}">
          <span class="ym-autoseat-left">
            <input type="checkbox" data-boat-idx="${it.idx}" ${it.selected ? "checked" : ""} />
            <span>
              <div class="ym-autoseat-name">${it.name}${isCurrent ? `<span class="ym-autoseat-cur-badge">操作中</span>` : ""}</div>
              <div class="ym-autoseat-cap">現在 ${it.baseCap}席 ／ 基準上限 ${it.stdMax}名</div>
            </span>
          </span>
          <span class="${planCls}">${planText}</span>
        </label>
      `;
    }).join("");

    listEl.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      cb.onchange = () => {
        const bIdx = Number(cb.dataset.boatIdx);
        if (cb.checked) selectedIndices.add(bIdx);
        else selectedIndices.delete(bIdx);
        renderPlanUi();
      };
    });

    if (selectedIndices.size === 0) {
      warnEl.style.display = "block";
      warnEl.textContent = "振り分ける船を1隻以上選択するか、「手動で調整する」を押してください。";
      execBtn.disabled = true;
    } else if (plan.unallocated > 0) {
      warnEl.style.display = "block";
      warnEl.textContent = `選択中の船の最大席数（片舷15席）を超えるため、あと ${plan.unallocated}席 追加できません。他の船を選ぶか「手動で調整する」から配船を見直してください。`;
      execBtn.disabled = true;
    } else {
      warnEl.style.display = "none";
      warnEl.textContent = "";
      execBtn.disabled = false;
    }
  };

  const closeDialog = () => {
    backdrop.classList.remove("open");
    execBtn.onclick = null;
    manualBtn.onclick = null;
  };

  execBtn.onclick = () => {
    const plan = computeAutoSeatDistribution(s, selectedIndices, res.shortSeats);
    if (selectedIndices.size === 0 || plan.unallocated > 0) return;

    // 対象の舷に増員分の空き（空席または動かせる○枠）がすでに足りていれば、通常の左右均等ルールで増席する
    const getNeedCountOnPreferredSide = (boat, addCount) => {
      if (!preferredBoatName || !preferredSideKey || boat.name !== preferredBoatName) return 0;
      const sideArr = boat[preferredSideKey] || [];
      const freeCount = sideArr.filter(c => !c || isMovableAutoSeatCell(c)).length;
      return Math.max(0, addCount - freeCount);
    };

    // 増席後に片舷の予約上限を超える舷がないか事前シミュレーション
    const overSides = [];
    plan.items.forEach(it => {
      if (it.addCount <= 0) return;
      const boat = s.boats[it.idx];
      const simBoat = JSON.parse(JSON.stringify(boat));
      const needOnPref = getNeedCountOnPreferredSide(boat, it.addCount);
      for (let k = 0; k < it.addCount; k++) {
        addOneSeatToBoatSmart(simBoat, k < needOnPref ? preferredSideKey : null);
      }
      const cap = getBoatSideReserveCap(boat.name);
      ["leftSeats", "rightSeats"].forEach(sk => {
        const afterLen = (simBoat[sk] || []).length;
        if (afterLen > cap && !isBoatSideOverrideAllowed(s, boat.name, sk)) {
          overSides.push({
            boatName: boat.name,
            sk,
            sideLabel: sk === "leftSeats" ? "左舷" : "右舷",
            afterLen,
            cap
          });
        }
      });
    });

    const executeAutoAdd = (grantOverSides) => {
      const addedSummaries = [];
      pushUndo(`${s.fish} 不足分 ${res.shortSeats}席を自動追加`);
      if (Array.isArray(grantOverSides) && grantOverSides.length > 0) {
        grantOverSides.forEach(o => setBoatSideOverrideAllowed(s, o.boatName, o.sk, true));
      }
      plan.items.forEach(it => {
        if (it.addCount <= 0) return;
        const boat = s.boats[it.idx];
        let added = 0;
        const needOnPref = getNeedCountOnPreferredSide(boat, it.addCount);
        for (let k = 0; k < it.addCount; k++) {
          if (addOneSeatToBoatSmart(boat, k < needOnPref ? preferredSideKey : null)) added += 1;
        }
        if (added > 0) addedSummaries.push(`${boat.name} +${added}席`);
      });

      const hadAutoBefore = countAutoPlacedShopBlocks(s) > 0;
      const afterAddRes = typeof onAfterAdd === "function" ? onAfterAdd(s) : null;
      const rebalRes = hadAutoBefore ? computeMultiShopPlacementOnSlot(s) : null;
      closeDialog();
      save();
      render();
      const guestModal = document.getElementById("guestListModal");
      if (guestModal && guestModal.classList.contains("open") && typeof renderGuestListModal === "function") {
        renderGuestListModal();
      }

      const summaryStr = addedSummaries.join("・");
      const expandNote = (afterAddRes && afterAddRes.expanded)
        ? `（${afterAddRes.boatName} ${afterAddRes.sideLabel}${afterAddRes.startSeat}番〜${afterAddRes.endSeat}番へ延伸）`
        : "";
      if (afterAddRes && !afterAddRes.expanded && afterAddRes.reason === "blocked") {
        toast(`${summaryStr} を追加しました`);
        showExpandBlockedNoticeDialog(s, afterAddRes);
      } else if (rebalRes && !rebalRes.ok) {
        toast(`${summaryStr} を追加しました${expandNote}（未配置：${rebalRes.unplacedSizes.join("・")}）`, "alert");
      } else if (rebalRes && rebalRes.placedCount > 0) {
        toast(`${summaryStr} を追加し、複数枠を自動再配置しました${expandNote}`);
      } else {
        toast(`${summaryStr} を追加しました${expandNote}`);
      }
    };

    if (overSides.length > 0) {
      const overLines = overSides.map(o => `・${o.boatName} ${o.sideLabel}：${o.afterLen}席（基準上限 ${o.cap}名）`).join("\n");
      showSeatNoticeDialog({
        title: "片舷の予約上限を超えています",
        message: `自動増席により、以下の舷が片舷の基準上限を超えます。\n${overLines}\n\n船長了解のうえで設定しますか？`,
        primaryLabel: "上限を超えて設定する（船長了解）",
        secondaryLabel: "戻って選び直す",
        onPrimary: () => {
          executeAutoAdd(overSides);
        }
      });
      return;
    }

    executeAutoAdd([]);
  };

  manualBtn.onclick = () => {
    closeDialog();
    if (state.activeFish !== s.fish && state.fishData[s.fish]) {
      state.activeFish = s.fish;
    }
    s.view = s.boats.length === 1 ? s.boats[0].name : "overview";
    if (typeof closeModal === "function") {
      closeModal("guestListModal");
    }
    save();
    render();
    toast(`「${s.fish}」の座席表に戻りました。各船の詳細から「座席 ＋ / −」で調整してください`);
  };

  renderPlanUi();
  backdrop.classList.add("open");
  return true;
}

function getAutoReduceBoatTieOrder(boatName) {
  if (boatName === "智丸") return 0;
  if (boatName === "25号船") return 1;
  if (boatName === "27号船") return 2;
  if (boatName === "31号船") return 3;
  if (boatName === "32号船") return 4;
  return 5;
}
function computeAutoSeatReduction(slot, selectedIndices, targetReduce) {
  const boats = (slot && slot.boats) || [];
  const items = boats.map((b, idx) => {
    const leftArr = b.leftSeats || [];
    const rightArr = b.rightSeats || [];
    const curCap = leftArr.length + rightArr.length;
    const fixedCount = leftArr.filter(c => isFixedSeatOccupant(c)).length
      + rightArr.filter(c => isFixedSeatOccupant(c)).length;
    const minCap = Math.max(1, fixedCount);
    return {
      idx,
      name: b.name,
      selected: selectedIndices.has(idx),
      baseCap: curCap,
      curCap,
      reduceCount: 0,
      stdMax: getBoatStdMax(b.name),
      minCap
    };
  });

  let remaining = Math.max(0, Number(targetReduce) || 0);

  while (remaining > 0) {
    const overStd = items.filter(it => it.selected && it.curCap > it.stdMax && it.curCap > it.minCap);
    if (overStd.length > 0) {
      overStd.sort((a, b) =>
        ((b.curCap - b.stdMax) - (a.curCap - a.stdMax))
        || (b.curCap - a.curCap)
        || (getAutoReduceBoatTieOrder(a.name) - getAutoReduceBoatTieOrder(b.name))
      );
      overStd[0].curCap -= 1;
      overStd[0].reduceCount += 1;
      remaining -= 1;
      continue;
    }

    const normal = items.filter(it => it.selected && it.curCap > it.minCap);
    if (normal.length > 0) {
      normal.sort((a, b) =>
        (b.curCap - a.curCap)
        || (getAutoReduceBoatTieOrder(a.name) - getAutoReduceBoatTieOrder(b.name))
      );
      normal[0].curCap -= 1;
      normal[0].reduceCount += 1;
      remaining -= 1;
      continue;
    }

    break;
  }

  return { items, unallocated: remaining };
}

function findBestRemoveIndexPreservingEnds(arr) {
  const len = arr.length;
  const mid = (len - 1) / 2;
  let bestPos = -1;
  let bestScore = Infinity;

  for (let pos = 0; pos < len; pos++) {
    if (arr[pos] !== null) continue;
    let score = 0;
    if (pos === 0 || pos === len - 1) score += 500;
    score += Math.abs(pos - mid);
    if (score < bestScore) {
      bestScore = score;
      bestPos = pos;
    }
  }
  return bestPos;
}

function removeOneSeatFromBoatSmart(boat) {
  const lc = boat.leftSeats.length;
  const rc = boat.rightSeats.length;
  const canLeft = lc > 0 && !(lc === 1 && rc === 0) && boat.leftSeats.some(c => c === null);
  const canRight = rc > 0 && !(rc === 1 && lc === 0) && boat.rightSeats.some(c => c === null);

  let targetSk = null;
  if (canLeft && canRight) {
    if (lc > rc) {
      targetSk = "leftSeats";
    } else if (rc > lc) {
      targetSk = "rightSeats";
    } else {
      targetSk = boat.name === "31号船" ? "leftSeats" : "rightSeats";
    }
  } else if (canLeft) {
    targetSk = "leftSeats";
  } else if (canRight) {
    targetSk = "rightSeats";
  }

  if (!targetSk) return false;
  const removeIdx = findBestRemoveIndexPreservingEnds(boat[targetSk]);
  if (removeIdx < 0) return false;

  boat[targetSk].splice(removeIdx, 1);
  boat.leftCap = boat.leftSeats.length;
  boat.rightCap = boat.rightSeats.length;
  return true;
}

function promptAutoReduceSeatsIfExcess(slot, reducedCount, hadAutoBefore, options = {}) {
  const s = slot || getCur();
  if (!s || s.step !== "seats" || !s.boats || s.boats.length === 0) return false;

  const reqReduce = Math.max(0, Number(reducedCount) || 0);
  if (reqReduce <= 0) return false;

  const deficit = checkSlotSeatDeficit(s);
  if (deficit.isShort || deficit.adjSeats <= 0) return false;

  const targetReduce = deficit.adjSeats;
  if (targetReduce <= 0) return false;

  const extraAdjCount = Math.max(0, targetReduce - reqReduce);

  let backdrop = document.getElementById("ymAutoReduceBackdrop");
  if (!backdrop) {
    backdrop = document.createElement("div");
    backdrop.id = "ymAutoReduceBackdrop";
    backdrop.innerHTML = `
      <div class="ym-autoseat-box" role="dialog" aria-modal="true">
        <div id="ymAutoReduceMsg" class="ym-autoseat-msg"></div>
        <div class="ym-autoseat-sub">自動で席を減らす船を選んでください（調整用を含めた余剰分をまとめて減らします）</div>
        <div id="ymAutoReduceList" class="ym-autoseat-list"></div>
        <div id="ymAutoReduceWarn" class="ym-autoseat-warn" style="display:none;"></div>
        <div class="ym-autoseat-actions">
          <button type="button" id="ymAutoReduceExecBtn" class="ym-autoseat-btn primary">選択した船の席を自動で減らす</button>
          <button type="button" id="ymAutoReduceKeepBtn" class="ym-autoseat-btn manual">減らさず調整用として残す</button>
          <button type="button" id="ymAutoReduceManualBtn" class="ym-autoseat-btn manual">手動で調整する</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
  }

  const msgEl = document.getElementById("ymAutoReduceMsg");
  const listEl = document.getElementById("ymAutoReduceList");
  const warnEl = document.getElementById("ymAutoReduceWarn");
  const execBtn = document.getElementById("ymAutoReduceExecBtn");
  const keepBtn = document.getElementById("ymAutoReduceKeepBtn");
  const manualBtn = document.getElementById("ymAutoReduceManualBtn");

  const overStdIndices = [];
  s.boats.forEach((b, idx) => {
    const curCap = (b.leftSeats ? b.leftSeats.length : 0) + (b.rightSeats ? b.rightSeats.length : 0);
    if (curCap > getBoatStdMax(b.name)) overStdIndices.push(idx);
  });

  const prefNames = new Set(
    Array.isArray(options && options.preferredBoatNames)
      ? options.preferredBoatNames.filter(Boolean)
      : []
  );
  const prefIndices = [];
  s.boats.forEach((b, idx) => {
    if (prefNames.has(b.name)) prefIndices.push(idx);
  });

  let initialIndices;
  if (overStdIndices.length > 0) {
    initialIndices = overStdIndices;
  } else if (prefIndices.length > 0) {
    initialIndices = prefIndices;
  } else {
    initialIndices = s.boats.map((_, idx) => idx);
  }

  const selectedIndices = new Set(initialIndices);
  const currentBoatNameSet = prefNames.size > 0
    ? prefNames
    : new Set(s.view && s.view !== "overview" ? [s.view] : []);
  msgEl.textContent = `【${s.fish}】の予約が ${reqReduce}名 減りました${extraAdjCount > 0 ? `（調整用含め計 ${targetReduce}席 余剰）` : ""}\n（設定 ${deficit.totalSeats}席 ／ 予約 ${deficit.totalGuests}名）`;

  const renderPlanUi = () => {
    const plan = computeAutoSeatReduction(s, selectedIndices, targetReduce);
    listEl.innerHTML = plan.items.map(it => {
      const isCurrent = currentBoatNameSet.has(it.name);
      let planText = "";
      let planCls = "ym-autoseat-plan";
      if (!it.selected) {
        planText = "対象外";
        planCls += " is-zero";
      } else if (it.reduceCount === 0) {
        planText = it.curCap <= it.minCap ? "−0席（空席なし）" : "−0席";
        planCls += " is-zero";
      } else {
        planText = `−${it.reduceCount}席 → 計${it.curCap}名`;
      }
      return `
        <label class="ym-autoseat-row ${it.selected ? "is-checked" : ""} ${isCurrent ? "is-current-boat" : ""}">
          <span class="ym-autoseat-left">
            <input type="checkbox" data-boat-idx="${it.idx}" ${it.selected ? "checked" : ""} />
            <span>
              <div class="ym-autoseat-name">${it.name}${isCurrent ? `<span class="ym-autoseat-cur-badge">操作中</span>` : ""}</div>
              <div class="ym-autoseat-cap">現在 ${it.baseCap}席 ／ 基準上限 ${it.stdMax}名</div>
            </span>
          </span>
          <span class="${planCls}">${planText}</span>
        </label>
      `;
    }).join("");

    listEl.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      cb.onchange = () => {
        const bIdx = Number(cb.dataset.boatIdx);
        if (cb.checked) selectedIndices.add(bIdx);
        else selectedIndices.delete(bIdx);
        renderPlanUi();
      };
    });

    if (selectedIndices.size === 0) {
      warnEl.style.display = "block";
      warnEl.textContent = "席を減らす船を1隻以上選択するか、下のボタンから選んでください。";
      execBtn.disabled = true;
    } else if (plan.unallocated > 0) {
      warnEl.style.display = "block";
      warnEl.textContent = `選択中の船に減らせる空席が足りないため、あと ${plan.unallocated}席 減らせません。他の船も選ぶか「手動で調整する」から調整してください。`;
      execBtn.disabled = true;
    } else {
      warnEl.style.display = "none";
      warnEl.textContent = "";
      execBtn.disabled = false;
    }
  };

  const closeDialog = () => {
    backdrop.classList.remove("open");
    execBtn.onclick = null;
    keepBtn.onclick = null;
    manualBtn.onclick = null;
  };

  execBtn.onclick = () => {
    const plan = computeAutoSeatReduction(s, selectedIndices, targetReduce);
    if (selectedIndices.size === 0 || plan.unallocated > 0) return;

    const shouldRebalance = Boolean(hadAutoBefore) || countAutoPlacedShopBlocks(s) > 0;
    const reducedSummaries = [];

    pushUndo(`${s.fish} 減少分 ${targetReduce}席を自動減席`);
    if (shouldRebalance) {
      clearAutoPlacedShopBlocksInSlot(s);
    }

    plan.items.forEach(it => {
      if (it.reduceCount <= 0) return;
      const boat = s.boats[it.idx];
      let removed = 0;
      for (let k = 0; k < it.reduceCount; k++) {
        if (removeOneSeatFromBoatSmart(boat)) removed += 1;
      }
      if (removed > 0) reducedSummaries.push(`${boat.name} -${removed}席`);
    });

    let rebalRes = null;
    if (shouldRebalance) {
      rebalRes = computeMultiShopPlacementOnSlot(s);
    }

    closeDialog();
    save();
    render();
    const guestModal = document.getElementById("guestListModal");
    if (guestModal && guestModal.classList.contains("open") && typeof renderGuestListModal === "function") {
      renderGuestListModal();
    }

    const summaryStr = reducedSummaries.join("・");
    if (rebalRes && !rebalRes.ok) {
      toast(`${summaryStr} を減らしました（未配置：${rebalRes.unplacedSizes.join("・")}）`, "alert");
    } else if (rebalRes && rebalRes.placedCount > 0) {
      toast(`${summaryStr} を減らし、複数枠を自動再配置しました`);
    } else {
      toast(`${summaryStr} を減らしました`);
    }
  };

  keepBtn.onclick = () => {
    closeDialog();
    toast("席数はそのまま調整用として残しました");
  };

  manualBtn.onclick = () => {
    closeDialog();
    if (state.activeFish !== s.fish && state.fishData[s.fish]) {
      state.activeFish = s.fish;
    }
    s.view = s.boats.length === 1 ? s.boats[0].name : "overview";
    if (typeof closeModal === "function") {
      closeModal("guestListModal");
    }
    save();
    render();
    toast(`「${s.fish}」の座席表に戻りました。各船の詳細から「座席 ＋ / −」で調整してください`);
  };

  renderPlanUi();
  backdrop.classList.add("open");
  return true;
}
// 未到着の予約残り人数より「■ 荷物」が多くなった場合の記載漏れ注意チェック
function checkBagExceedsUnarrivedGuests(slot) {
  const s = slot || getCur();
  if (!s) return null;
  const active = getActiveGuests(s);
  const unarrivedGuests = active.reduce((acc, g) => {
    const cnt = getBoardGuestCount(g) || 0;
    const assigned = countAssignedSeatsForGuestInSlot(s, g.id);
    return acc + Math.max(0, cnt - assigned);
  }, 0);
  const cap = getSlotCapacityBreakdown(s);
  if (cap.bagSeats > unarrivedGuests) {
    return { bagSeats: cap.bagSeats, unarrivedGuests };
  }
  return null;
}

// 同じ船に同姓のお客様がすでに配置されているかチェック
function findSameSurnameOnBoat(slot, bIdx, guest) {
  if (!slot || !guest || typeof extractSurnameKey !== "function") return null;
  const targetKey = extractSurnameKey(guest.name);
  if (!targetKey) return null;
  const boat = (slot.boats || [])[bIdx];
  if (!boat) return null;
  const foundNames = new Set();
  ["leftSeats", "rightSeats"].forEach(sk => {
    (boat[sk] || []).forEach(c => {
      if (c && c.type === "ASSIGNED" && String(c.guestId) !== String(guest.id)) {
        if (extractSurnameKey(c.name) === targetKey) {
          foundNames.add(String(c.name || "").replace(/\(分\)$/, ""));
        }
      }
    });
  });
  return foundNames.size > 0 ? { boatName: boat.name, names: [...foundNames] } : null;
}

let _isAutoPlaceComputing = false;

function showCalcLoadingOverlay(message) {
  if (typeof document === "undefined") return;
  let bd = document.getElementById("ymCalcLoadingBackdrop");
  if (!bd) {
    bd = document.createElement("div");
    bd.id = "ymCalcLoadingBackdrop";
    bd.innerHTML = `
      <div class="ym-calc-loading-box" role="status" aria-live="polite">
        <div class="ym-calc-spinner" aria-hidden="true"></div>
        <div id="ymCalcLoadingText" class="ym-calc-loading-text"></div>
      </div>
    `;
    document.body.appendChild(bd);
  }
  const textEl = document.getElementById("ymCalcLoadingText");
  if (textEl) textEl.textContent = String(message || "配置を計算中…");
  bd.classList.add("open");
}

function hideCalcLoadingOverlay() {
  if (typeof document === "undefined") return;
  const bd = document.getElementById("ymCalcLoadingBackdrop");
  if (bd) bd.classList.remove("open");
}

// 確実にオーバーレイを描画（2フレーム待機）してから重い計算を実行するラッパー
function runWithCalcLoading(message, heavyFn, onDone) {
  showCalcLoadingOverlay(message || "配置を計算中…");

  const exec = () => {
    let result = null;
    try {
      result = heavyFn();
    } finally {
      hideCalcLoadingOverlay();
    }
    if (typeof onDone === "function") onDone(result);
  };

  if (typeof requestAnimationFrame === "function") {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setTimeout(exec, 16));
    });
  } else {
    setTimeout(exec, 30);
  }
}
// 複数枠（2名以上）の自動配置（手動ボタン押下時）
function runAutoPlaceMultiShopBlocks(isRecalc, skipExcessManualCheck = false) {
  if (_isAutoPlaceComputing) return;
  const curSlot = getCur();
  if (!skipExcessManualCheck) {
    const prompted = promptAdjustExcessManualShopBlocks(curSlot, {}, () => {
      runAutoPlaceMultiShopBlocks(isRecalc, true);
    });
    if (prompted) return;
  }

  const existingAutoCount = countAutoPlacedShopBlocks(curSlot);

  if (isRecalc && existingAutoCount === 0) {
    toast("やり直し対象の自動配置枠がありません");
    return;
  }

  const simSlot = JSON.parse(JSON.stringify(curSlot));
  if (isRecalc) {
    clearAutoPlacedShopBlocksInSlot(simSlot);
  }

  // 1. まず船全体の総座席数が予約合計人数を下回っていないかチェック（荷物は予約客の場所取りのため二重加算しない）
  if (alertIfSlotSeatDeficit(simSlot)) {
    return;
  }

  const cap = getSlotCapacityBreakdown(simSlot);
  const frameSummary = getShopFrameSummary(simSlot);

  const multiFrames = frameSummary
    .filter(item => item.size >= 2 && item.remGroups > 0)
    .sort((a, b) => b.size - a.size);

  if (multiFrames.length === 0) {
    toast("未確保の複数枠がありません");
    return;
  }

  const sizesToPlace = [];
  multiFrames.forEach(item => {
    for (let k = 0; k < item.remGroups; k++) sizesToPlace.push(item.size);
  });
  const totalMultiSlotsNeeded = sizesToPlace.reduce((a, b) => a + b, 0);
  const bagRuns = getContiguousSingleBagRuns(simSlot);
  const bagCoveredMaxSeats = matchSingleBagRunsToUnheldMultiGroups(sizesToPlace, bagRuns).reduce((a, b) => a + b, 0);

  if (cap.emptySeats + bagCoveredMaxSeats < totalMultiSlotsNeeded) {
    toast(
      `純粋な空席（${cap.emptySeats}席）が複数枠の必要席数（${totalMultiSlotsNeeded}席）より ${totalMultiSlotsNeeded - (cap.emptySeats + bagCoveredMaxSeats)}席 不足しています\n手動の仮席取り・荷物・確定配置を見直してください`,
      "alert"
    );
    return;
  }
  const nextAvoidPatterns = isRecalc ? [..._autoPlaceHistory] : [];
  if (isRecalc) {
    const curPat = captureAutoPlacedPattern(curSlot);
    if (curPat && !nextAvoidPatterns.some(p => p.sig === curPat.sig)) {
      nextAvoidPatterns.push(curPat);
      if (nextAvoidPatterns.length > 8) nextAvoidPatterns.shift();
    }
  }
  const avoidOptions = {
    avoidPatterns: nextAvoidPatterns,
    avoidExactSigs: new Set(nextAvoidPatterns.map(p => p.sig)),
    allowHalfSplit: true
  };

  _isAutoPlaceComputing = true;
  showCalcLoadingOverlay(isRecalc ? "別パターンを計算中…" : "配置を計算中…");

  const runCalcAndConfirm = () => {
    let previewSim = null;
    let previewRes = null;
    try {
      // 事前シミュレーションで分割や連続荷物への見込みが発生するか確認し、確認ダイアログに明記する
      previewSim = JSON.parse(JSON.stringify(simSlot));
      previewRes = computeMultiShopPlacementOnSlot(previewSim, avoidOptions);
    } finally {
      _isAutoPlaceComputing = false;
      hideCalcLoadingOverlay();
    }

    if (!previewRes || !previewSim) return;

    const splitWarningText = previewRes.splitNotices.length > 0
      ? `\n※片舷に並ばないため半分に分けて最優先で確保します：\n・${previewRes.splitNotices.join("\n・")}\n`
      : "";
    const bagAssumedLabel = formatGroupSizeSummary(previewRes.bagAssumedSizes);
    const bagAssumedText = bagAssumedLabel
      ? `\n※連続した荷物に「${bagAssumedLabel}」が含まれる前提で、残りを純粋な空席へ配置します（荷物の席は上書きしません）\n`
      : "";

    const confirmMsg = isRecalc
      ? `現在とは別の配置パターンで再度割り振りしますか？${bagAssumedText}${splitWarningText}`
      : `未確保の複数枠（${sizesToPlace.length}組・計${totalMultiSlotsNeeded}席）を自動で配置しますか？${bagAssumedText}${splitWarningText}`;

    showCustomConfirm(confirmMsg, () => {
      pushUndo(isRecalc ? "複数枠の別パターン再配置" : `複数枠（${sizesToPlace.length}組）の自動配置`);

      const res = previewRes;
      if (!res.safetyAborted) {
        curSlot.boats = previewSim.boats;
      }
      if (isRecalc) {
        _autoPlaceHistory = res.cycledReset ? [] : nextAvoidPatterns;
      } else {
        _autoPlaceHistory = [];
      }

      resetShopModeState();
      save();
      render();

      if (res.safetyAborted) {
        toast("安全チェックにより自動配置を中止しました（既存の座席・荷物は保護されています）", "alert");
      } else if (!res.ok) {
        toast(`${res.placedCount}組を配置しました（未配置：${formatGroupSizeSummary(res.unplacedSizes)}）`, "alert");
      } else if (res.bagAssumedSizes && res.bagAssumedSizes.length > 0) {
        toast(`連続荷物に「${formatGroupSizeSummary(res.bagAssumedSizes)}」を見込み、残り ${res.placedCount}組を純粋な空席へ配置しました`);
      } else if (res.splitNotices.length > 0) {
        toast(`分割して自動配置しました（${res.splitNotices.join(" / ")}）`);
      } else if (isRecalc && res.cycledReset) {
        toast(`別パターンを一周したため最初の配置に戻しました（${res.placedCount}組）`);
      } else {
        toast(isRecalc
          ? `別パターンに再配置しました（${res.placedCount}組）`
          : `複数枠 ${res.placedCount}組を自動配置しました`);
      }
    });
  };

  if (typeof requestAnimationFrame === "function") {
    requestAnimationFrame(() => setTimeout(runCalcAndConfirm, 20));
  } else {
    setTimeout(runCalcAndConfirm, 20);
  }
}
function clearAutoPlacedShopBlocks() {
  const curSlot = getCur();
  const existingAutoCount = countAutoPlacedShopBlocks(curSlot);
  if (existingAutoCount === 0) {
    toast("自動配置された枠はありません");
    return;
  }
  showCustomConfirm(`自動配置した枠（${existingAutoCount}枠）をすべて解除しますか？`, () => {
    pushUndo(`自動配置枠（${existingAutoCount}枠）の解除`);
    clearAutoPlacedShopBlocksInSlot(curSlot);
    _autoPlaceHistory = [];
    state.shopSlotSize = null;
    state.activeShopDraftBlockId = null;
    state.selShopBlockId = null;
    save();
    render();
    toast(`自動配置枠（${existingAutoCount}枠）を解除しました`);
  });
}

function buildSplitSwitchHtml() {
  const isFree = Boolean(state.customSplitMode);
  return `
    <div class="placement-capsule-switch" role="group" aria-label="配置方法切替">
      <button type="button" class="placement-capsule-btn ${!isFree ? "is-selected" : ""}" aria-pressed="${!isFree}" onclick="setCustomSplitMode(false)">
        並び配置
      </button>
      <button type="button" class="placement-capsule-btn ${isFree ? "is-selected" : ""}" aria-pressed="${isFree}" onclick="setCustomSplitMode(true)">
        自由分割配置
      </button>
    </div>
  `;
}

function getSeatSequenceInfo(seatsArr, idx) {
  const cur = seatsArr[idx];
  if (!cur) return null;

  if (cur.type === "ASSIGNED" && cur.guestId) {
    let start = idx;
    while (start > 0 && seatsArr[start - 1] && seatsArr[start - 1].type === "ASSIGNED" && String(seatsArr[start - 1].guestId) === String(cur.guestId)) start--;
    let end = idx;
    while (end < seatsArr.length - 1 && seatsArr[end + 1] && seatsArr[end + 1].type === "ASSIGNED" && String(seatsArr[end + 1].guestId) === String(cur.guestId)) end++;
    const cleanName = String(cur.name || "").replace(/\(分\)$/, "");
    const total = Number(cur.count) || (end - start + 1);
    return { posInGroup: idx - start + 1, groupLen: end - start + 1, label: `${cleanName}(${total})`, cleanName, total, isUnnamedFrame: false };
  }

  if (isShopSeat(cur) && cur.blockId && !cur.holderId) {
    let start = idx;
    while (start > 0 && isShopSeat(seatsArr[start - 1]) && String(seatsArr[start - 1].blockId) === String(cur.blockId)) start--;
    let end = idx;
    while (end < seatsArr.length - 1 && isShopSeat(seatsArr[end + 1]) && String(seatsArr[end + 1].blockId) === String(cur.blockId)) end++;
    const baseSz = cur.blockSize || (end - start + 1);

    if (cur.splitGroupId && cur.splitTotalSize && Number(cur.splitTotalSize) > Number(baseSz)) {
      const totalSz = Number(cur.splitTotalSize);
      const label = `${totalSz}名`;
      const curSlot = getCur();
      let globalPos = 0;
      let foundPos = 0;
      if (curSlot && Array.isArray(curSlot.boats)) {
        curSlot.boats.forEach(b => ["leftSeats", "rightSeats"].forEach(sk => {
          (b[sk] || []).forEach((cell, cellIdx) => {
            if (cell && isShopSeat(cell) && String(cell.splitGroupId) === String(cur.splitGroupId)) {
              globalPos += 1;
              if (b[sk] === seatsArr && cellIdx === idx) foundPos = globalPos;
            }
          });
        }));
      }
      if (foundPos >= 1) {
        return { posInGroup: foundPos, groupLen: totalSz, label, isUnnamedFrame: true };
      }
      return { posInGroup: idx - start + 1, groupLen: totalSz, label, isUnnamedFrame: true };
    }

    const label = `${baseSz}名`;
    return { posInGroup: idx - start + 1, groupLen: end - start + 1, label, isUnnamedFrame: true };
  }

  if (isShopSeat(cur) && cur.holderId) {
    let start = idx;
    while (start > 0 && isShopSeat(seatsArr[start - 1]) && String(seatsArr[start - 1].holderId) === String(cur.holderId)) start--;
    let end = idx;
    while (end < seatsArr.length - 1 && isShopSeat(seatsArr[end + 1]) && String(seatsArr[end + 1].holderId) === String(cur.holderId)) end++;
    const label = cur.holderCount ? `${cur.holderName}(${cur.holderCount})` : `${cur.holderName}`;
    return { posInGroup: idx - start + 1, groupLen: end - start + 1, label, isUnnamedFrame: false };
  }

  return null;
}

// 複数人グループの直線連結バー判定（左舷＝左外側、右舷＝右外側、2名以上のみ・途切れなし・両端丸め）
function getGroupBracketInfo(seatsArr, idx, sk) {
  const c = seatsArr[idx];
  if (!c || c.type === "BAG") return null;
  const isShop = isShopSeat(c);

  let posInGroup = 1;
  let groupLen = 1;

  if (isShop && c.blockId && !c.holderId) {
    let s = idx;
    while (s > 0 && isShopSeat(seatsArr[s - 1]) && !seatsArr[s - 1].holderId && String(seatsArr[s - 1].blockId) === String(c.blockId)) s--;
    let e = idx;
    while (e < seatsArr.length - 1 && isShopSeat(seatsArr[e + 1]) && !seatsArr[e + 1].holderId && String(seatsArr[e + 1].blockId) === String(c.blockId)) e++;
    posInGroup = idx - s + 1;
    groupLen = e - s + 1;
  } else if (isShop && c.holderId) {
    let s = idx;
    while (s > 0 && isShopSeat(seatsArr[s - 1]) && String(seatsArr[s - 1].holderId) === String(c.holderId)) s--;
    let e = idx;
    while (e < seatsArr.length - 1 && isShopSeat(seatsArr[e + 1]) && String(seatsArr[e + 1].holderId) === String(c.holderId)) e++;
    posInGroup = idx - s + 1;
    groupLen = e - s + 1;
  } else if (c.type === "ASSIGNED" && c.guestId) {
    let s = idx;
    while (s > 0 && seatsArr[s - 1] && seatsArr[s - 1].type === "ASSIGNED" && String(seatsArr[s - 1].guestId) === String(c.guestId)) s--;
    let e = idx;
    while (e < seatsArr.length - 1 && seatsArr[e + 1] && seatsArr[e + 1].type === "ASSIGNED" && String(seatsArr[e + 1].guestId) === String(c.guestId)) e++;
    posInGroup = idx - s + 1;
    groupLen = e - s + 1;
  }

  if (groupLen < 2) return null;
  const sideCls = (sk === "leftSeats") ? "grp-port" : "grp-stbd";
  const typeCls = isShop ? "grp-shop" : "grp-cust";
  let cls = `grp-bracket ${sideCls} ${typeCls}`;
  if (posInGroup === 1) cls += " grp-start";
  if (posInGroup === groupLen) cls += " grp-end";
  return { cls, posInGroup, groupLen };
}
function getGuestMemberOrderInSlot(slot, seatsArr, c, i) {
  const total = Number(c.count) || 1;
  if (total <= 1) return 1;
  const targetId = String(c.guestId || "");
  if (targetId && slot && Array.isArray(slot.boats)) {
    let order = 0;
    let foundOrder = 0;
    slot.boats.forEach(b => ["leftSeats", "rightSeats"].forEach(sk => {
      (b[sk] || []).forEach((cell, idx) => {
        if (cell && cell.type === "ASSIGNED" && String(cell.guestId) === targetId) {
          order += 1;
          if (b[sk] === seatsArr && idx === i) foundOrder = order;
        }
      });
    }));
    if (foundOrder >= 1) return foundOrder;
  }
  const seq = getSeatSequenceInfo(seatsArr, i);
  return (seq && seq.posInGroup >= 1) ? seq.posInGroup : 1;
}

function formatAssignedGuestLabel(seatsArr, c, i) {
  const cleanName = String(c.name || "").replace(/\(分\)$/, "").trim();
  const total = Number(c.count) || 1;
  if (total <= 1) return `${cleanName}(1)`;
  const order = getGuestMemberOrderInSlot(getCur(), seatsArr, c, i);
  return `${cleanName} (${order}/${total})`;
}


function buildExport32JsonString() {
  let b32 = null, b32Fish = "", b32Slot = null;
  for (const f of state.fishList) {
    const found = (state.fishData[f]?.boats || []).find(b => b.name === "32号船");
    if (found) { b32 = found; b32Fish = f; b32Slot = state.fishData[f]; break; }
  }
  if (!b32) return "";

  const mapSeatForExport = (seatsArr) => seatsArr.map((c, i) => {
    if (!c || c.type !== "ASSIGNED") return { seatNo: i + 1, name: "", note: "" };
    const cleanName = String(c.name || "")
      .replace(/\(分\)$/, "")
      .replace(/\(\s*L\s*\)/gi, "（L）")
      .replace(/（\s*L\s*）/gi, "（L）")
      .trim();
    const total = Number(c.count) || 1;
    const order = getGuestMemberOrderInSlot(b32Slot, seatsArr, c, i);
    const groupTag = total >= 2 ? `${order}/${total}` : "";
    const cleanNote = order === 1 ? extractExportOnlyNote(c.note) : "";
    const mergedNote = [groupTag, cleanNote].filter(Boolean).join(" ");
    return { seatNo: i + 1, name: cleanName, note: mergedNote };
  });

  return JSON.stringify({
    date: state.savedDate || getTodayStr(),
    boat: "32号船",
    fish: b32Fish,
    left: mapSeatForExport(b32.leftSeats),
    right: mapSeatForExport(b32.rightSeats)
  }, null, 2);
}

function syncExport32ToSharedStorage() {
  try {
    const jsonStr = buildExport32JsonString();
    if (jsonStr) {
      localStorage.setItem(SHARED_32, jsonStr);
    } else {
      localStorage.removeItem(SHARED_32);
    }
  } catch (e) {}
}
function save() {
  if (!state.savedDate) {
    state.savedDate = getTodayStr();
  }
  (state.fishList || []).forEach(f => {
    if (state.fishData && state.fishData[f]) {
      cleanupBoatSideOverridesIfWithinCap(state.fishData[f]);
    }
  });
  const stateToPersist = {
    ...state,
    selId: null,
    selShopBlockId: null,
    selBagTarget: null,
    activeShopDraftBlockId: null,
    shopSlotSize: null,
    markMode: null,
    customSplitMode: false,
    seatEditMode: false,
    seatSwapMode: false,
    swapSource: null,
    detailToolsOpen: false,
    guestEditMode: false
  };
  try { localStorage.setItem(STORE_KEY, JSON.stringify(stateToPersist)); }
  catch (e) { const copy = { ...stateToPersist, ocrImage: null }; localStorage.setItem(STORE_KEY, JSON.stringify(copy)); }
  syncExport32ToSharedStorage();
}function saveKey() { setSharedApiKey(document.getElementById("apiKeyInput").value); toast("APIキー保存完了（釣果記録アプリと共有）"); }
function showCustomAlert(message, onOk) {
  let backdrop = document.getElementById("ymConfirmBackdrop");
  if (!backdrop) {
    backdrop = document.createElement("div");
    backdrop.id = "ymConfirmBackdrop";
    backdrop.innerHTML = `
      <div class="ym-confirm-box" role="dialog" aria-modal="true">
        <div id="ymConfirmMsg" class="ym-confirm-msg"></div>
        <div class="ym-confirm-actions">
          <button type="button" id="ymConfirmCancelBtn" class="ym-confirm-btn cancel">キャンセル</button>
          <button type="button" id="ymConfirmOkBtn" class="ym-confirm-btn ok">OK</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
  }
  const msgEl = document.getElementById("ymConfirmMsg");
  const cancelBtn = document.getElementById("ymConfirmCancelBtn");
  const okBtn = document.getElementById("ymConfirmOkBtn");

  msgEl.textContent = String(message || "");
  backdrop.classList.add("is-alert-only");
  backdrop.classList.add("open");

  const closeDialog = () => {
    backdrop.classList.remove("open");
    backdrop.classList.remove("is-alert-only");
    cancelBtn.onclick = null;
    okBtn.onclick = null;
    backdrop.onclick = null;
  };

  cancelBtn.onclick = null;
  backdrop.onclick = null;
  okBtn.onclick = () => {
    closeDialog();
    if (typeof onOk === "function") onOk();
  };
}

function classifyToastLevel(cleanedMsg, opt) {
  if (opt === "alert" || opt === "ok") return { type: "alert" };
  if (typeof opt === "number" && opt > 0) return { type: "toast", duration: opt };

  // レベル3：警告・エラー・入力不備・操作不可（OKボタン押下まで消えない）
  const isHardError = /(?:足りません|不足しています|達しています|必要です|できません|置けません|ありません|見つかりませんでした|未確定|読み取れませんでした|入力してください|選択してください|選んでください|読み込まれていません|すでに全員分|すでに座席確定済み|すでに荷物が置かれている|● SEAT が入っている席|確定済みの席|キャンセル済みの予約|連続した○がありません|配置できません|入りきりません|超えています|未配置：)/.test(cleanedMsg);

  if (isHardError) return { type: "alert" };

  // レベル2：次の操作を促す案内・選択中のガイド・配置結果報告（5秒）
  const isNextActionGuide = /(?:してください|選びますか|選択中|を選択：)/.test(cleanedMsg);
  const isPlacementOrStepReport =
    /(?:番〜|番に「|番の位置に|番を削除|本席確定|一括確定|一括確保|確保しました|移動しました|自動配置しました|再度割り振り|再配置しました|配置しました|確定しました|完了しました|残り \d+(?:名|席)|現在 \d+\/\d+(?:名|席)|席追加しました|船を指定してください)/.test(cleanedMsg) &&
    !/人分の荷物を配置しました$/.test(cleanedMsg);

  if (isNextActionGuide || isPlacementOrStepReport) {
    return { type: "toast", duration: 5000 };
  }

  // レベル1：単純な操作完了・モード切替・解除（3秒）
  return { type: "toast", duration: 3000 };
}

function toast(msg, opt) {
  const cleanedMsg = String(msg || "").replace(/（[^）]*自動[^）]*）/g, "").replace(/自動(?:ON|OFF|オン|オフ)/gi, "").trim();
  const level = classifyToastLevel(cleanedMsg, opt);

  if (level.type === "alert") {
    const t = document.getElementById("toast");
    if (t) {
      clearTimeout(t._tm);
      t.style.display = "none";
    }
    showCustomAlert(cleanedMsg);
    return;
  }

  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = cleanedMsg;
  t.style.display = "block";
  clearTimeout(t._tm);
  t._tm = setTimeout(() => { t.style.display = "none"; }, level.duration);
}

function toggleMarkMode(mode) {
  if (mode === "BAG") {
    if (state.markMode === "BAG" || pendingBagGroup) {
      cancelPendingBagGroup(false, true);
      render();
      return;
    }
    resetBagCountToDefault();
    state.markMode = "BAG";
    state.selShopBlockId = null;
    state.selBagTarget = null;
    state.activeShopDraftBlockId = null;
    state.shopSlotSize = null;
    state.customSplitMode = false;
    state.selId = null;
    pendingBagGroup = null;
    _pendingScrollTarget = "boatTabs";
    render();
    return;
  }

  if (pendingBagGroup) {
    cancelPendingBagGroup(false, true);
  }
  const wasShop = state.markMode === "SHOP";
  state.markMode = wasShop ? null : mode;
  state.selShopBlockId = null;
  state.activeShopDraftBlockId = null;
  state.shopSlotSize = null;
  state.customSplitMode = false;
 if (state.markMode === "SHOP") {
    state.selId = null;
    _pendingScrollTarget = "staffModeBar";
  }
  render();
}

function turnOffBagModeFromBanner() {
  if (state.markMode !== "BAG" && !pendingBagGroup) return;
  cancelPendingBagGroup(false, true);
  render();
}
window.turnOffBagModeFromBanner = turnOffBagModeFromBanner;
function selectShopSlotSize(sz) {
  const num = Number(sz);
  state.shopSlotSize = (state.shopSlotSize === num) ? null : num;
  state.selShopBlockId = null;
  state.activeShopDraftBlockId = null;
  if (state.shopSlotSize) {
    _pendingScrollTarget = "boatTabs";
  }
  render();
  if (state.shopSlotSize) toast(`${state.shopSlotSize}名枠を選択：確保する場所の席をタップしてください`);
  else toast("人数枠の選択を解除しました");
}

function deleteSelectedShopBlock() {
  if (!state.selShopBlockId) return;
  const curSlot = getCur();
  const blk = findShopBlockById(state.selShopBlockId, curSlot);
  if (!blk) { state.selShopBlockId = null; render(); return; }
  showCustomConfirm(`${blk.boatSummary} の「${blk.size}名枠」（${blk.actualLen}席分）の ● SEAT を解除しますか？`, () => {
    pushUndo(`● SEAT ${blk.size}名枠の解除`);
    removeShopBlockById(curSlot, blk.blockId);
    state.selShopBlockId = null;
    save(); render();
    toast(`${blk.size}名枠の ● SEAT を解除しました`);
  });
}

function clearSelectedHolderShopMarks() {
  if (!state.selId) return;
  const curSlot = getCur();
  const g = getActiveGuests(curSlot).find(x => String(x.id) === String(state.selId));
  if (!g) return;
  const shopNow = countShopSeatsForGuest(g.id);
  if (shopNow <= 0) return;
  showCustomConfirm(`${g.name}様（${shopNow}席分）の ● SEAT をすべて解除しますか？`, () => {
    pushUndo(`${g.name}様の ● SEAT 解除`);
    clearMarksForGuestInSlot(curSlot, g.id);
    selectGuestForSeatAssignment(null);
    resetShopModeState();
    save();
    render();
    toast(`${g.name}様の ● SEAT を解除しました`);
  });
}
window.clearSelectedHolderShopMarks = clearSelectedHolderShopMarks;
function setCustomSplitMode(isSplit) {
  state.customSplitMode = Boolean(isSplit);
  state.activeShopDraftBlockId = null;
  render();
  toast(state.customSplitMode ? "自由分割配置：1席ずつ好きな場所をタップしてください" : "並び配置に切り替えました");
}

function toggleCustomSplitMode() {
  setCustomSplitMode(!state.customSplitMode);
}

function toggleDetailToolsMenu() {
  if (state.seatEditMode || state.seatSwapMode) {
    state.seatEditMode = false;
    state.seatSwapMode = false;
    state.swapSource = null;
    state.detailToolsOpen = false;
    render();
    return;
  }
  state.detailToolsOpen = !state.detailToolsOpen;
  render();
}

function toggleSeatEditMode() {
  state.seatEditMode = !state.seatEditMode;
  state.detailToolsOpen = false;
  if (state.seatEditMode) {
    state.seatSwapMode = false;
    state.swapSource = null;
    state.selId = null; state.selShopBlockId = null; state.activeShopDraftBlockId = null;
    state.markMode = null; state.shopSlotSize = null;
  }
  render();
}

function toggleSeatSwapMode() {
  state.seatSwapMode = !state.seatSwapMode;
  state.swapSource = null;
  state.detailToolsOpen = false;
  if (state.seatSwapMode) {
    state.seatEditMode = false;
    state.selId = null;
    state.selShopBlockId = null;
    state.activeShopDraftBlockId = null;
    state.markMode = null;
    state.shopSlotSize = null;
    state.customSplitMode = false;
  }
  render();
  if (state.seatSwapMode) {
    toast("席交換モード：入れ替える1つ目の席をタップしてください");
  }
}

let _sharePreviewCtx = {
  bIdx: 0,
  privacyMode: false,
  blob: null,
  objectUrl: null,
  fileName: "yamashitamaru_seat.png",
  renderSeq: 0
};
function formatFormalBoatNamePlain(boatName) {
  const name = String(boatName || "").trim();
  if (name === "31号船") return "第31 山下丸";
  if (name === "32号船") return "第32 山下丸";
  if (name === "27号船") return "第27 山下丸";
  if (name === "25号船") return "第25 山下丸";
  if (name === "智丸") return "智丸";
  return name;
}

function formatShareDateJa() {
  const baseStr = state.savedDate || getTodayStr();
  const m = String(baseStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date();
  const w = ["日", "月", "火", "水", "木", "金", "土"][d.getDay()];
  return `${d.getMonth() + 1}/${d.getDate()}(${w})`;
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function fitCanvasFontSize(ctx, text, maxWidth, baseSize, minSize, fontFamily) {
  let sz = baseSize;
  while (sz > minSize) {
    ctx.font = `400 ${sz}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxWidth) return sz;
    sz -= 1;
  }
  return minSize;
}

function buildBoatSeatCanvas(slot, boat, privacyMode) {
  const code = getBoatCode(boat.name);
  const palettes = {
    "31": { bg: "#3b122d", stops: ["#7a2252", "#b83b7a", "#ff85c0", "#ff85c0", "#b83b7a", "#7a2252"], border: "#ffc2e0" },
    "32": { bg: "#0b1633", stops: ["#172554", "#2563eb", "#60a5fa", "#60a5fa", "#2563eb", "#172554"], border: "#93c5fd" },
    "27": { bg: "#071e1a", stops: ["#0c2e28", "#115e4b", "#10b981", "#10b981", "#115e4b", "#0c2e28"], border: "#6ee7b7" },
    "25": { bg: "#112113", stops: ["#1b331d", "#264728", "#3d6b35", "#3d6b35", "#264728", "#1b331d"], border: "#86efac" },
    "other": { bg: "#0b1120", stops: ["#192233", "#24314a", "#475569", "#475569", "#24314a", "#192233"], border: "#cbd5e1" }
  };
  const pal = palettes[code] || palettes.other;
  const fontFamily = '"Hiragino Kaku Gothic ProN", "Yu Gothic", "Meiryo", sans-serif';

  const leftSeats = boat.leftSeats || [];
  const rightSeats = boat.rightSeats || [];
  const maxRows = Math.max(leftSeats.length, rightSeats.length, 1);

  const W = 860;
  const outerPadX = 24;
  const outerPadTop = 22;
  const outerPadBottom = 24;
  const hullX = outerPadX;
  const hullW = W - outerPadX * 2;
  const bowCapH = 122;
  const headerBottomY = outerPadTop + 162;
  const sideHeadH = 44;
  const seatH = maxRows <= 8 ? 82 : (maxRows <= 10 ? 72 : 64);
  const seatGap = 12;
  const innerPadX = 22;
  const colGap = 24;
  const bottomInnerPad = 24;

  const seatsTopY = headerBottomY + sideHeadH;
  const seatsBlockH = maxRows * seatH + Math.max(0, maxRows - 1) * seatGap;
  const hullBottomY = seatsTopY + seatsBlockH + bottomInnerPad;
  const H = hullBottomY + outerPadBottom;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  // 外側背景
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, W, H);

  // 船首シルエット＋船体パス（SVGの比率 360x56 を hullW x bowCapH へ忠実に展開）
  const sx = (v) => hullX + (v / 360) * hullW;
  const sy = (v) => outerPadTop + (v / 56) * bowCapH;
  const bodyBottomR = 22;

  ctx.beginPath();
  ctx.moveTo(hullX, hullBottomY - bodyBottomR);
  ctx.lineTo(hullX, sy(50));
  ctx.quadraticCurveTo(sx(0), sy(43), sx(7), sy(40));
  ctx.lineTo(sx(109), sy(4));
  ctx.quadraticCurveTo(sx(116), sy(1), sx(124), sy(1));
  ctx.lineTo(sx(236), sy(1));
  ctx.quadraticCurveTo(sx(244), sy(1), sx(251), sy(4));
  ctx.lineTo(sx(353), sy(40));
  ctx.quadraticCurveTo(sx(360), sy(43), sx(360), sy(50));
  ctx.lineTo(hullX + hullW, hullBottomY - bodyBottomR);
  ctx.quadraticCurveTo(hullX + hullW, hullBottomY, hullX + hullW - bodyBottomR, hullBottomY);
  ctx.lineTo(hullX + bodyBottomR, hullBottomY);
  ctx.quadraticCurveTo(hullX, hullBottomY, hullX, hullBottomY - bodyBottomR);
  ctx.closePath();

  const grad = ctx.createLinearGradient(hullX, 0, hullX + hullW, 0);
  grad.addColorStop(0.0, pal.stops[0]);
  grad.addColorStop(0.14, pal.stops[1]);
  grad.addColorStop(0.38, pal.stops[2]);
  grad.addColorStop(0.62, pal.stops[3]);
  grad.addColorStop(0.86, pal.stops[4]);
  grad.addColorStop(1.0, pal.stops[5]);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.lineWidth = 4;
  ctx.strokeStyle = pal.border;
  ctx.lineJoin = "round";
  ctx.stroke();

  // 上部ヘッダー：日付＋釣り物（船首中央フラット内）
  const metaText = `${formatShareDateJa()}  ${slot.fish || ""}`.trim();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `400 24px ${fontFamily}`;
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 6;
  ctx.fillText(metaText, W / 2, outerPadTop + 44);

  // 船名
  const formalName = formatFormalBoatNamePlain(boat.name);
  ctx.font = `400 44px ${fontFamily}`;
  ctx.fillStyle = "#ffffff";
  ctx.shadowBlur = 10;
  ctx.fillText(formalName, W / 2, outerPadTop + 108);
  ctx.shadowBlur = 0;

  // 左舷・右舷の見出し
  const colW = (hullW - innerPadX * 2 - colGap) / 2;
  const leftColX = hullX + innerPadX;
  const rightColX = leftColX + colW + colGap;

  ctx.font = `400 30px ${fontFamily}`;
  ctx.fillStyle = "#f8fafc";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("左 舷", leftColX + colW / 2, headerBottomY + sideHeadH / 2 - 4);
  ctx.fillText("右 舷", rightColX + colW / 2, headerBottomY + sideHeadH / 2 - 4);

  // 座席描画ヘルパー
  const drawSide = (sk, seatsArr, colX) => {
    if (seatsArr.length === 0) {
      ctx.font = `400 24px ${fontFamily}`;
      ctx.fillStyle = "rgba(226,232,240,0.85)";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const emptyLabel = sk === "leftSeats" ? "0席（右舷寄せ）" : "0席（左舷寄せ）";
      ctx.fillText(emptyLabel, colX + colW / 2, seatsTopY + seatH / 2);
      return;
    }

    seatsArr.forEach((c, idx) => {
      const y = seatsTopY + idx * (seatH + seatGap);
      const r = 12;

      if (privacyMode) {
        const selectable = isSelectableInPrivacyMode(c);
        if (!selectable) {
          drawRoundedRectPath(ctx, colX, y, colW, seatH, r);
          ctx.fillStyle = "rgba(15, 23, 42, 0.52)";
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = "rgba(100, 116, 139, 0.55)";
          ctx.stroke();

          // マスいっぱいの×線
          ctx.save();
          drawRoundedRectPath(ctx, colX, y, colW, seatH, r);
          ctx.clip();
          ctx.beginPath();
          ctx.moveTo(colX, y);
          ctx.lineTo(colX + colW, y + seatH);
          ctx.moveTo(colX + colW, y);
          ctx.lineTo(colX, y + seatH);
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = "rgba(203, 213, 225, 0.72)";
          ctx.stroke();
          ctx.restore();

          ctx.font = `400 26px ${fontFamily}`;
          ctx.fillStyle = "#cbd5e1";
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillText(String(idx + 1), colX + 14, y + seatH / 2);
          return;
        }

       if (c && c.type === "BAG") {
          drawRoundedRectPath(ctx, colX, y, colW, seatH, r);
          ctx.fillStyle = "rgba(12, 53, 86, 0.88)";
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = "rgba(125, 211, 252, 0.82)";
          ctx.stroke();

          ctx.font = `400 26px ${fontFamily}`;
          ctx.fillStyle = "#cbd5e1";
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillText(String(idx + 1), colX + 14, y + seatH / 2);

          const bagTxt = formatBagSeatTextLabel(c);
          const bagSize = fitCanvasFontSize(ctx, bagTxt, colW - 68, 28, 19, fontFamily);
          ctx.font = `400 ${bagSize}px ${fontFamily}`;
          ctx.fillStyle = "#bae6fd";
          ctx.textAlign = "center";
          ctx.fillText(bagTxt, colX + colW / 2 + 8, y + seatH / 2);
          return;
        }

        const isUnnamedShop = Boolean(isShopSeat(c) && !c.holderId);
        const isAuto = isAutoPlacedShopSeat(c);

        drawRoundedRectPath(ctx, colX, y, colW, seatH, r);
        if (isUnnamedShop && isAuto) {
          ctx.fillStyle = "rgba(15, 45, 58, 0.85)";
          ctx.fill();
          ctx.save();
          ctx.setLineDash([8, 5]);
          ctx.lineWidth = 3;
          ctx.strokeStyle = "rgba(52, 211, 153, 0.92)";
          ctx.stroke();
          ctx.restore();
        } else if (isUnnamedShop) {
          const sg = ctx.createLinearGradient(0, y, 0, y + seatH);
          sg.addColorStop(0, "#172554");
          sg.addColorStop(1, "#0f172a");
          ctx.fillStyle = sg;
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = "rgba(250, 204, 21, 0.9)";
          ctx.stroke();
        } else {
          ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = "rgba(148, 163, 184, 0.65)";
          ctx.stroke();
        }

        // 席番号
        ctx.font = `400 26px ${fontFamily}`;
        ctx.fillStyle = "#cbd5e1";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(String(idx + 1), colX + 14, y + seatH / 2);

        // 中央の○/●と右脇の人数
        if (isUnnamedShop) {
          const seq = getSeatSequenceInfo(seatsArr, idx);
          const szLabel = (seq && seq.label) ? seq.label : `${c.blockSize || ""}名`;
          const sym = isAuto ? "○" : "●";
          ctx.font = `400 32px ${fontFamily}`;
          ctx.fillStyle = isAuto ? "#6ee7b7" : "#fde047";
          ctx.textAlign = "center";
          ctx.fillText(sym, colX + colW / 2, y + seatH / 2);

          ctx.fillStyle = isAuto ? "#a7f3d0" : "#fef9c3";
          ctx.textAlign = "left";
          ctx.fillText(szLabel, colX + colW / 2 + 24, y + seatH / 2);
        } else {
          ctx.font = `400 32px ${fontFamily}`;
          ctx.fillStyle = "#e2e8f0";
          ctx.textAlign = "center";
          ctx.fillText("○", colX + colW / 2, y + seatH / 2);
        }
        return;
      }

      // 通常モード（名前表示）
      let fillStyle = "rgba(15, 23, 42, 0.78)";
      let strokeStyle = "rgba(148, 163, 184, 0.55)";
      let isDashed = false;
      let isDoubleBorder = false;
      let textColor = "#94a3b8";
      let displayText = "空席";
      let alignLeft = false;

      if (c) {
        if (c.type === "BAG") {
          fillStyle = "#0c3556";
          strokeStyle = "rgba(125, 211, 252, 0.75)";
          textColor = "#bae6fd";
          displayText = formatBagSeatTextLabel(c);
          alignLeft = false;
        } else if (isShopSeat(c)) {
          const isAuto = isAutoPlacedShopSeat(c);
          const sg = ctx.createLinearGradient(0, y, 0, y + seatH);
          sg.addColorStop(0, "#172554");
          sg.addColorStop(1, "#0f172a");
          fillStyle = sg;
          strokeStyle = isAuto ? "rgba(253, 224, 71, 0.9)" : "rgba(250, 204, 21, 0.9)";
          isDashed = isAuto;
          textColor = "#fef9c3";
          alignLeft = true;

          const dotMark = isAuto ? "○" : "●";
          const seq = getSeatSequenceInfo(seatsArr, idx);
          if (seq && seq.groupLen >= 2) {
            const baseSeqLabel = c.holderName ? c.holderName : seq.label;
            displayText = `${dotMark} ${baseSeqLabel} (${seq.posInGroup}/${seq.groupLen})`;
          } else if (c.holderName) {
            displayText = `${dotMark} ${c.holderCount ? `${c.holderName}(${c.holderCount})` : c.holderName}`;
          } else if (c.blockId) {
            const displaySize = (c.splitTotalSize && Number(c.splitTotalSize) > Number(c.blockSize || 0)) ? c.splitTotalSize : (c.blockSize || "");
            displayText = `${dotMark} ${displaySize}名`;
          } else {
            displayText = `${dotMark} SEAT`;
          }
        } else {
          fillStyle = "#173164";
          strokeStyle = c.autoAssigned ? "#7dd3fc" : "#3b82f6";
          isDoubleBorder = Boolean(c.autoAssigned);
          textColor = "#ffffff";
          displayText = formatAssignedGuestLabel(seatsArr, c, idx);
          alignLeft = true;
        }
      }

      drawRoundedRectPath(ctx, colX, y, colW, seatH, r);
      ctx.fillStyle = fillStyle;
      ctx.fill();

      ctx.save();
      if (isDashed) ctx.setLineDash([8, 5]);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = strokeStyle;
      ctx.stroke();
      ctx.restore();

      if (isDoubleBorder) {
        drawRoundedRectPath(ctx, colX + 5, y + 5, colW - 10, seatH - 10, Math.max(4, r - 4));
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#7dd3fc";
        ctx.stroke();
      }

      // 席番号
      ctx.font = `400 25px ${fontFamily}`;
      ctx.fillStyle = "#cbd5e1";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(String(idx + 1), colX + 12, y + seatH / 2);

      // 中身テキスト（長すぎる名前は自動縮小）
      const contentLeft = colX + 50;
      const contentMaxW = colW - 62;
      const baseFontSize = maxRows <= 8 ? 31 : 29;
      const fittedSize = fitCanvasFontSize(ctx, displayText, contentMaxW, baseFontSize, 19, fontFamily);
      ctx.font = `400 ${fittedSize}px ${fontFamily}`;
      ctx.fillStyle = textColor;
      if (alignLeft) {
        ctx.textAlign = "left";
        ctx.fillText(displayText, contentLeft, y + seatH / 2);
      } else {
        ctx.textAlign = "center";
        ctx.fillText(displayText, contentLeft + contentMaxW / 2 - 12, y + seatH / 2);
      }
    });

    // 複数人グループの連結線（左舷＝左外側、右舷＝右外側）
    seatsArr.forEach((c, idx) => {
      if (privacyMode && !isSelectableInPrivacyMode(c)) return;
      const brk = getGroupBracketInfo(seatsArr, idx, sk);
      if (!brk) return;
      const y = seatsTopY + idx * (seatH + seatGap);
      const isStart = brk.posInGroup === 1;
      const isEnd = brk.posInGroup === brk.groupLen;
      const isShop = isShopSeat(c);
      let lineColor = isShop ? "#fde047" : "#7dd3fc";
      if (privacyMode && isShop && isAutoPlacedShopSeat(c)) {
        lineColor = "#34d399";
      }

      const lineX = sk === "leftSeats" ? (colX - 8) : (colX + colW + 8);
      const tickX = sk === "leftSeats" ? (lineX + 14) : (lineX - 14);
      const topY = isStart ? y : (y - seatGap / 2 - 1);
      const botY = isEnd ? (y + seatH) : (y + seatH + seatGap / 2 + 1);

      ctx.save();
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 5;
      ctx.lineCap = "square";
      ctx.lineJoin = "miter";
      ctx.beginPath();
      if (isStart) {
        ctx.moveTo(tickX, topY);
        ctx.lineTo(lineX, topY);
      } else {
        ctx.moveTo(lineX, topY);
      }
      ctx.lineTo(lineX, botY);
      if (isEnd) {
        ctx.lineTo(tickX, botY);
      }
      ctx.stroke();
      ctx.restore();
    });
  };

  drawSide("leftSeats", leftSeats, leftColX);
  drawSide("rightSeats", rightSeats, rightColX);

  return canvas;
}

function closeShareImageModal() {
  _sharePreviewCtx.renderSeq += 1;
  const bd = document.getElementById("ymShareImgBackdrop");
  if (bd) bd.classList.remove("open");
  const imgEl = document.getElementById("ymSharePreviewImg");
  if (imgEl) imgEl.removeAttribute("src");
  if (_sharePreviewCtx.objectUrl) {
    URL.revokeObjectURL(_sharePreviewCtx.objectUrl);
    _sharePreviewCtx.objectUrl = null;
  }
  _sharePreviewCtx.blob = null;
}

function renderSharePreviewImage() {
  const cur = getCur();
  const boat = (cur.boats || [])[_sharePreviewCtx.bIdx];
  if (!boat) {
    closeShareImageModal();
    return;
  }

  const seq = ++_sharePreviewCtx.renderSeq;
  const priv = Boolean(_sharePreviewCtx.privacyMode);
  const imgEl = document.getElementById("ymSharePreviewImg");
  const titleEl = document.getElementById("ymShareTitle");
  const btnNormal = document.getElementById("ymShareModeNormal");
  const btnPriv = document.getElementById("ymShareModePriv");
  const execBtn = document.getElementById("ymShareExecBtn");
  const saveBtn = document.getElementById("ymShareSaveBtn");

  if (_sharePreviewCtx.objectUrl) {
    URL.revokeObjectURL(_sharePreviewCtx.objectUrl);
    _sharePreviewCtx.objectUrl = null;
  }
  _sharePreviewCtx.blob = null;
  if (execBtn) execBtn.disabled = true;
  if (saveBtn) saveBtn.disabled = true;

  if (titleEl) {
    titleEl.textContent = `${formatFormalBoatNamePlain(boat.name)} 画像共有`;
  }
  if (btnNormal && btnPriv) {
    btnNormal.className = `ym-share-mode-btn ${!priv ? "is-active" : ""}`;
    btnPriv.className = `ym-share-mode-btn ${priv ? "is-active is-priv" : ""}`;
  }

  const dateTag = (state.savedDate || getTodayStr()).replace(/-/g, "");
  const modeTag = priv ? "privacy" : "staff";
  _sharePreviewCtx.fileName = `yamashitamaru_${boat.name}_${dateTag}_${modeTag}.png`;

  const canvas = buildBoatSeatCanvas(cur, boat, priv);
  if (imgEl) {
    imgEl.src = canvas.toDataURL("image/png");
  }

  canvas.toBlob((blob) => {
    if (seq !== _sharePreviewCtx.renderSeq) return;
    if (!blob) {
      toast("画像の生成に失敗しました", "alert");
      return;
    }
    _sharePreviewCtx.blob = blob;
    _sharePreviewCtx.objectUrl = URL.createObjectURL(blob);
    if (execBtn) execBtn.disabled = false;
    if (saveBtn) saveBtn.disabled = false;
  }, "image/png");
}

function setSharePreviewMode(isPriv) {
  _sharePreviewCtx.privacyMode = Boolean(isPriv);
  renderSharePreviewImage();
}

function downloadCurrentShareImage() {
  if (!_sharePreviewCtx.blob || !_sharePreviewCtx.objectUrl) return;
  const a = document.createElement("a");
  a.href = _sharePreviewCtx.objectUrl;
  a.download = _sharePreviewCtx.fileName || "yamashitamaru_seat.png";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  toast("座席表の画像を保存しました");
}

async function execNativeShareSeatImage() {
  if (!_sharePreviewCtx.blob) return;
  const cur = getCur();
  const boat = (cur.boats || [])[_sharePreviewCtx.bIdx];
  const boatTitle = boat ? formatFormalBoatNamePlain(boat.name) : "山下丸";
  const fileName = _sharePreviewCtx.fileName || "yamashitamaru_seat.png";

  try {
    const file = new File([_sharePreviewCtx.blob], fileName, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        files: [file],
        title: `${boatTitle} 座席表`
      });
      closeShareImageModal();
      return;
    }
  } catch (err) {
    if (err && err.name === "AbortError") return;
  }

  downloadCurrentShareImage();
  toast("お使いの環境では直接共有に非対応のため画像を保存しました。LINEから写真を選んで送信してください");
}

function shareBoatSeatImage(bIdx) {
  const cur = getCur();
  const boat = (cur.boats || [])[bIdx];
  if (!boat) return;

  state.detailToolsOpen = false;
  render();

  let bd = document.getElementById("ymShareImgBackdrop");
  if (!bd) {
    bd = document.createElement("div");
    bd.id = "ymShareImgBackdrop";
    bd.innerHTML = `
      <div class="ym-share-box" role="dialog" aria-modal="true">
        <div class="ym-share-head">
          <div id="ymShareTitle" class="ym-share-title">画像共有</div>
          <button type="button" id="ymShareCloseBtn" class="ym-share-close-btn">✕ 閉じる</button>
        </div>
        <div class="ym-share-mode-switch" role="group" aria-label="出力モード切替">
          <button type="button" id="ymShareModeNormal" class="ym-share-mode-btn">名前表示（スタッフ用）</button>
          <button type="button" id="ymShareModePriv" class="ym-share-mode-btn">○/×表示（お客様用）</button>
        </div>
        <div class="ym-share-preview-wrap">
          <img id="ymSharePreviewImg" class="ym-share-preview-img" alt="座席表プレビュー" />
        </div>
        <div class="ym-share-actions">
          <button type="button" id="ymShareExecBtn" class="ym-share-action-btn is-line">LINE等で共有</button>
          <button type="button" id="ymShareSaveBtn" class="ym-share-action-btn is-save">画像を保存</button>
        </div>
      </div>
    `;
    document.body.appendChild(bd);

    document.getElementById("ymShareCloseBtn").onclick = () => closeShareImageModal();
    document.getElementById("ymShareModeNormal").onclick = () => setSharePreviewMode(false);
    document.getElementById("ymShareModePriv").onclick = () => setSharePreviewMode(true);
    document.getElementById("ymShareExecBtn").onclick = () => execNativeShareSeatImage();
    document.getElementById("ymShareSaveBtn").onclick = () => downloadCurrentShareImage();
    bd.onclick = (e) => {
      if (e.target === bd) closeShareImageModal();
    };
  }

  _sharePreviewCtx.bIdx = bIdx;
  _sharePreviewCtx.privacyMode = Boolean(state.menuCollapsed);
  renderSharePreviewImage();
  bd.classList.add("open");
}
function isCellCurrentlySelected(bi, sk, i, c) {
  if (!c) return false;
  if (state.selId && c.type === "ASSIGNED" && String(c.guestId) === String(state.selId)) return true;
  if (state.markMode === "SHOP" && state.selId && isShopSeat(c) && String(c.holderId) === String(state.selId)) return true;
  if (state.selShopBlockId && isShopCellInSelectedBlock(c, state.selShopBlockId)) return true;
  if (state.selBagTarget && c.type === "BAG") {
    const t = state.selBagTarget;
    return t.bIdx === bi && t.sk === sk && t.idx === i;
  }
  return false;
}

function isBagPeerSelected(bi, sk, i, c) {
  if (!c || c.type !== "BAG" || !state.selBagTarget) return false;
  const t = state.selBagTarget;
  if (t.bIdx === bi && t.sk === sk && t.idx === i) return false;
  return Boolean(t.groupId && c.bagGroupId && String(c.bagGroupId) === String(t.groupId));
}

function removeSelectedGuestSeats() {
  if (!state.selId) return;
  const curSlot = getCur();
  const g = getActiveGuests(curSlot).find(x => String(x.id) === String(state.selId));
  if (!g) { clearSel(); return; }
  const assignedNow = countAssignedSeatsForGuest(g.id);
  if (assignedNow <= 0) { clearSel(); return; }
  showCustomConfirm(`${g.name}様（${assignedNow}席分）を席から外しますか？`, () => {
    pushUndo(`${g.name}様の解除`);
    removeGuest(g.id);
    selectGuestForSeatAssignment(null);
    save();
    render();
    toast(`${g.name}様を席から外しました`);
  });
}

function removeSelectedBagSeats(singleOnly) {
  const t = state.selBagTarget;
  if (!t) return;
  const curSlot = getCur();
  const boat = (curSlot.boats || [])[t.bIdx];
  const cell = boat && boat[t.sk] ? boat[t.sk][t.idx] : null;
  if (!cell || cell.type !== "BAG") {
    state.selBagTarget = null;
    render();
    return;
  }
  const grpId = cell.bagGroupId || null;
  const oldSize = getBagGroupSize(cell);
  const sideLabel = t.sk === "leftSeats" ? "左舷" : "右舷";

  if (!singleOnly && grpId && oldSize >= 2) {
    showCustomConfirm(`■ 荷物（${oldSize}人分・全${oldSize}席）をすべて外しますか？`, () => {
      pushUndo(`■ 荷物（${oldSize}人分）の解除`);
      (curSlot.boats || []).forEach(b => ["leftSeats", "rightSeats"].forEach(sk => {
        for (let i = 0; i < b[sk].length; i++) {
          if (b[sk][i] && b[sk][i].type === "BAG" && String(b[sk][i].bagGroupId) === String(grpId)) {
            b[sk][i] = null;
          }
        }
      }));
      state.selBagTarget = null;
      save();
      render();
      toast(`${oldSize}人分の荷物をすべて外しました`);
      checkAndPromptReassignAfterBagDecrease(curSlot, oldSize, 0);
    });
    return;
  }

  const label = formatBagSeatTextLabel(cell);
  const msg = (grpId && oldSize >= 2)
    ? `${boat.name} ${sideLabel}${t.idx + 1}番の「${label}」を1席だけ外しますか？`
    : `${boat.name} ${sideLabel}${t.idx + 1}番の「${label}」を外しますか？`;
  showCustomConfirm(msg, () => {
    pushUndo(`${label}の解除`);
    curSlot.boats[t.bIdx][t.sk][t.idx] = null;
    let newSize = 0;
    if (grpId && oldSize > 1) newSize = recalculateBagGroupCount(curSlot, grpId);
    state.selBagTarget = null;
    save();
    render();
    if (grpId && oldSize > 1) {
      toast(newSize > 0 ? `1席外し、残りを「${newSize}人分」に更新しました` : `${oldSize}人分の荷物をすべて外しました`);
      checkAndPromptReassignAfterBagDecrease(curSlot, oldSize, newSize);
    } else {
      toast("■ 荷物を外しました");
    }
  });
}

function confirmSelectedHolderShopSeats() {
  if (!state.selId) return;
  const curSlot = getCur();
  const g = getActiveGuests(curSlot).find(x => String(x.id) === String(state.selId));
  if (!g) { clearSel(); return; }
  const targets = [];
  (curSlot.boats || []).forEach((bObj, bi) => ["leftSeats", "rightSeats"].forEach(sKey => {
    (bObj[sKey] || []).forEach((seatObj, si) => {
      if (isShopSeat(seatObj) && String(seatObj.holderId) === String(g.id)) targets.push({ bi, sk: sKey, si });
    });
  }));
  if (targets.length === 0) { clearSel(); return; }
  showCustomConfirm(`${g.name} 様の ● SEAT（${targets.length}席分）をまとめて本席確定していいですか？`, () => {
    pushUndo(`${g.name}様の ● SEAT ${targets.length}席を一括確定`);
    targets.forEach(t => {
      curSlot.boats[t.bi][t.sk][t.si] = {
        type: "ASSIGNED",
        guestId: String(g.id),
        name: g.name,
        count: Number(g.count),
        note: g.note,
        autoAssigned: false
      };
    });
    selectGuestForSeatAssignment(null);
    resetShopModeState();
    save();
    render();
    toast(`${g.name} 様の席（${targets.length}席）をまとめて確定しました`);
  });
}

function syncSelectionFixedTopBanner() {
  if (typeof document === "undefined") return;
  const cur = getCur();
  let el = document.getElementById("selFixedTopBanner");
  const isBagModeActive = state.markMode === "BAG" || Boolean(pendingBagGroup);
  if (!cur || cur.step !== "seats" || isBagModeActive) {
    if (el) el.remove();
    return;
  }

  const activeGuests = getActiveGuests(cur);
  const selG = activeGuests.find(g => String(g.id) === String(state.selId)) || null;
  const selBlk = (!state.menuCollapsed && !selG && state.selShopBlockId) ? findShopBlockById(state.selShopBlockId, cur) : null;
  const selBag = (!state.menuCollapsed && !selG && !selBlk && state.selBagTarget) ? state.selBagTarget : null;

  if (!selG && !selBlk && !selBag) {
    if (el) el.remove();
    return;
  }

  if (!el) {
    el = document.createElement("div");
    el.id = "selFixedTopBanner";
    document.body.appendChild(el);
  }

  let cls = "";
  let title = "";
  let sub = "";
  let btnsHtml = "";
  let extraHtml = "";

  if (selBag) {
    cls = "is-bag";
    const isMulti = (Number(selBag.size) || 1) >= 2;
    const bagSideLabel = selBag.sk === "leftSeats" ? "左舷" : "右舷";
    const bagSeatLabel = `${bagSideLabel}${selBag.idx + 1}番`;
    title = isMulti ? `■ 荷物 (${selBag.size}人分) 選択中` : "■ 荷物 選択中";
    sub = isMulti
      ? `外したい席をタップで切替（移動先の空席をタップで移動）`
      : "移動先の空席をタップ（同じ席を再タップで解除）";
    btnsHtml = isMulti
      ? `<button type="button" class="sel-fixed-btn is-danger" onclick="removeSelectedBagSeats(true)"><span>1席外す</span><span class="sel-fixed-btn-sub">（${bagSeatLabel}）</span></button><button type="button" class="sel-fixed-btn is-danger" onclick="removeSelectedBagSeats(false)">すべて外す</button><button type="button" class="sel-fixed-btn" onclick="clearSel()">閉じる</button>`
      : `<button type="button" class="sel-fixed-btn is-danger" onclick="removeSelectedBagSeats(false)">荷物を外す</button><button type="button" class="sel-fixed-btn" onclick="clearSel()">閉じる</button>`;
  } else if (selBlk) {
    cls = "is-shop";
    title = `${blkTitle(selBlk)} 選択中（${selBlk.boatSummary}）`;
    sub = selBlk.isSplitPair
      ? `左右分割枠（計${selBlk.actualLen}席）`
      : "移動先の空席をタップ（同じ枠を再タップで解除）";
    btnsHtml = `<button type="button" class="sel-fixed-btn is-danger" onclick="deleteSelectedShopBlock()">枠を外す</button><button type="button" class="sel-fixed-btn" onclick="clearSel()">閉じる</button>`;
  } else if (selG) {
    const isShopMode = !state.menuCollapsed && state.markMode === "SHOP";
    const assignedNow = countAssignedSeatsForGuest(selG.id);
    const shopNow = countShopSeatsForGuest(selG.id);
    cls = isShopMode ? "is-shop" : "";
    title = isShopMode ? `● SEAT：${selG.name}様 (${selG.count}名)` : `${selG.name}様 (${selG.count}名)`;
    const remAssign = Math.max(0, (Number(selG.count) || 1) - assignedNow);
    const isPartialAssign = !isShopMode && state.customSplitMode && assignedNow > 0 && remAssign > 0;
    if (state.menuCollapsed) {
      sub = isPartialAssign
        ? `あと ${remAssign}名 入力して確定してください（現在 ${assignedNow}/${selG.count}名）`
        : (state.customSplitMode ? "空いている○を1席ずつタップ" : "空いている○をタップで確定");
    } else if (isShopMode) {
      sub = state.customSplitMode
        ? `1席ずつタップ（現在 ${shopNow}/${selG.count}席・再タップで1席取消）`
        : "移動・確保先の空席をタップ（同じ席を再タップで解除）";
    } else {
      sub = isPartialAssign
        ? `あと ${remAssign}名 入力して確定してください（現在 ${assignedNow}/${selG.count}名・再タップで1席取消）`
        : (state.customSplitMode
            ? `1席ずつタップ（現在 ${assignedNow}/${selG.count}名・再タップで1席取消）`
            : "移動先の空席・枠をタップ（同じ席を再タップで解除）");
    }
    const confirmBtn = (!state.menuCollapsed && isShopMode && shopNow > 0)
      ? `<button type="button" class="sel-fixed-btn is-confirm" onclick="confirmSelectedHolderShopSeats()">本席確定</button>`
      : "";
    const editBtn = (!state.menuCollapsed && !isShopMode && assignedNow > 0)
      ? `<button type="button" class="sel-fixed-btn" onclick="openEdit('${selG.id}')">✎ 編集</button>`
      : "";
    const dangerBtn = (!state.menuCollapsed && isShopMode && shopNow > 0)
      ? `<button type="button" class="sel-fixed-btn is-danger" onclick="clearSelectedHolderShopMarks()">SEATを外す</button>`
      : ((!state.menuCollapsed && !isShopMode && assignedNow > 0)
          ? `<button type="button" class="sel-fixed-btn is-danger" onclick="removeSelectedGuestSeats()">席から外す</button>`
          : "");
    btnsHtml = `${confirmBtn}${editBtn}${dangerBtn}<button type="button" class="sel-fixed-btn" onclick="clearSel()">閉じる</button>`;
    if (Number(selG.count) >= 2 && state.markMode !== "BAG") {
      extraHtml = buildSplitSwitchHtml();
    }
  }

  el.className = cls;
  el.innerHTML = `<div class="sel-fixed-row"><div class="sel-fixed-info"><div class="sel-fixed-title">${title}</div><div class="sel-fixed-sub">${sub}</div></div><div class="sel-fixed-btns">${btnsHtml}</div></div>${extraHtml}`;
}

function clearSel(force) {
  if (!force && state.selId && state.customSplitMode && !state.markMode) {
    const curSlot = getCur();
    const g = getActiveGuests(curSlot).find(x => String(x.id) === String(state.selId));
    if (g) {
      const total = Number(g.count) || 1;
      const assignedNow = countAssignedSeatsForGuest(g.id);
      if (assignedNow > 0 && assignedNow < total) {
        const rem = total - assignedNow;
        showCustomConfirm(
          `${g.name}様は現在 ${assignedNow}/${total}名 しか配置されていません。\nあと ${rem}名 入力して確定してください。\nこのまま選択を閉じますか？`,
          () => clearSel(true)
        );
        return;
      }
    }
  }
  state.selId = null;
  state.selShopBlockId = null;
  state.selBagTarget = null;
  state.activeShopDraftBlockId = null;
  state.markMode = null;
  state.shopSlotSize = null;
  state.customSplitMode = false;
  state.seatSwapMode = false;
  state.swapSource = null;
  state.detailToolsOpen = false;
  render();
}
function setView(v) {
  const cur = getCur();
  cur.view = v;
  state.detailToolsOpen = false;
  state.seatEditMode = false;
  state.seatSwapMode = false;
  state.swapSource = null;
  _pendingScrollTarget = "boatTabs";
  render();
}function insertSeatAt(bIdx, sk, index) {
  const cur = getCur(), b = cur.boats[bIdx];
  if (!b) return;
  const capKey = sk === "leftSeats" ? "leftCap" : "rightCap", sideLabel = sk === "leftSeats" ? "左舷" : "右舷";
  if (b[sk].length >= 15) { toast("1舷あたりの最大席数（15席）に達しています"); return; }
  pushUndo(`${b.name} ${sideLabel}${index + 1}番に座席追加`);
  b[sk].splice(index, 0, null); b[capKey] = b[sk].length; save(); render();
  toast(`${b.name} ${sideLabel}${index + 1}番に1席追加しました`);
}

function deleteSeatAt(bIdx, sk, index) {
  const cur = getCur(), b = cur.boats[bIdx];
  if (!b) return;
  const capKey = sk === "leftSeats" ? "leftCap" : "rightCap", sideLabel = sk === "leftSeats" ? "左舷" : "右舷";
  const target = b[sk][index];
  if (target && target.type === "ASSIGNED") { toast(`${index + 1}番には ${target.name}様 が座っているため削除できません（先に移動か解除してください）`); return; }
  if (isMarkSeat(target)) { toast(`${index + 1}番には「${formatMarkLabel(target)}」が入っているため削除できません（先に解除してください）`); return; }
  showCustomConfirm(`${b.name} ${sideLabel}${index + 1}番を削除して、後ろの席を1つずつ前へ詰めますか？`, () => {
    pushUndo(`${b.name} ${sideLabel}${index + 1}番を削除`);
    b[sk].splice(index, 1); b[capKey] = b[sk].length; save(); render();
    if (!alertIfSlotSeatDeficit(cur)) {
      toast(`${b.name} ${sideLabel}${index + 1}番を削除しました`);
    }
  });
}
function canFitAll(boatsSnap, unplaced) {
  if (!unplaced || unplaced.length === 0) return true;

  // 隣り合う「空席(null)」と「■ 荷物(BAG)」は1つの連続空間として繋げて数える（離れ離れの荷物同士は合算しない）
  const contiguousBlocks = [];
  let totalAvailSeats = 0;
  boatsSnap.forEach(b => ["leftSeats", "rightSeats"].forEach(sk => {
    let openOrBagRun = 0;
    let shopRun = 0;
    const flushOpenOrBag = () => {
      if (openOrBagRun > 0) {
        contiguousBlocks.push(openOrBagRun);
        totalAvailSeats += openOrBagRun;
        openOrBagRun = 0;
      }
    };
    const flushShop = () => {
      if (shopRun > 0) {
        contiguousBlocks.push(shopRun);
        totalAvailSeats += shopRun;
        shopRun = 0;
      }
    };
    b[sk].forEach(c => {
      if (c === null || (c && c.type === "BAG")) {
        flushShop();
        openOrBagRun++;
      } else if (isShopSeat(c)) {
        flushOpenOrBag();
        shopRun++;
      } else {
        flushOpenOrBag();
        flushShop();
      }
    });
    flushOpenOrBag();
    flushShop();
  }));

  const multiNeeds = [];
  let singleNeeds = 0;
  unplaced.forEach(g => {
    const cnt = Number(g.count || 1);
    if (cnt >= 2) multiNeeds.push(cnt);
    else if (cnt === 1) singleNeeds += 1;
  });

  const totalNeed = multiNeeds.reduce((a, b) => a + b, 0) + singleNeeds;
  if (totalAvailSeats < totalNeed) return false;
  if (multiNeeds.length === 0) return true;

  multiNeeds.sort((a, b) => b - a);
  contiguousBlocks.sort((a, b) => b - a);

  let steps = 0;
  const MAX_STEPS = 20000;
  let timedOut = false;
  function tryAssignMulti(idx, remBlocks) {
    if (idx === multiNeeds.length) return true;
    if (++steps > MAX_STEPS) {
      timedOut = true;
      return false;
    }
    const need = multiNeeds[idx];
    const triedSizes = new Set();
    for (let k = 0; k < remBlocks.length; k++) {
      if (remBlocks[k] >= need && !triedSizes.has(remBlocks[k])) {
        triedSizes.add(remBlocks[k]);
        const nextBlocks = [...remBlocks];
        nextBlocks[k] -= need;
        if (tryAssignMulti(idx + 1, nextBlocks)) return true;
        if (timedOut) return false;
      }
    }
    return false;
  }

  const ok = tryAssignMulti(0, contiguousBlocks);
  // 荷物が多く組み合わせが膨大で判定しきれない場合は、誤報で案内を止めない
  return ok || timedOut;
}function evalPlace(bIdx, sk, start, guest) {
  const cur = getCur(), b = cur.boats[bIdx];
  if (!b || !b[sk]) return { valid: false };
  const arr = b[sk], st = Number(start), cnt = Number(guest.count) || 1;
  if (st < 0 || st + cnt > arr.length) return { valid: false };
  for (let i = st; i < st + cnt; i++) {
    if (arr[i] && arr[i].type === "ASSIGNED" && String(arr[i].guestId) !== String(guest.id)) return { valid: false };
  }
  const clone = JSON.parse(JSON.stringify(cur.boats));
  clone.forEach(boat => ["leftSeats", "rightSeats"].forEach(s => {
    boat[s] = boat[s].map(c => {
      if (c && c.type === "ASSIGNED" && String(c.guestId) === String(guest.id)) return null;
      if (isAutoPlacedShopSeat(c)) return null;
      return c;
    });
  }));
  for (let i = st; i < st + cnt; i++) clone[bIdx][sk][i] = { type: "ASSIGNED", guestId: String(guest.id) };

  const unplaced = getActiveGuests(cur).map(g => {
    let assigned = 0;
    clone.forEach(boat => ["leftSeats", "rightSeats"].forEach(s => {
      boat[s].forEach(c => { if (c && c.type === "ASSIGNED" && String(c.guestId) === String(g.id)) assigned++; });
    }));
    const rem = Math.max(0, (getBoardGuestCount(g) || 1) - assigned);
    return rem > 0 ? { ...g, count: rem } : null;
  }).filter(Boolean);

  return { valid: true, fits: canFitAll(clone, unplaced) };
}

// 並び不可・再配置不可のときに「荷物を1席詰める」「手動枠を移す」「別の空き席へ案内する」ヒントを作成（提案のみで自動変更はしない）
function buildSeatAdviceText(curSlot, bIdx, sk, st, guest, mode) {
  if (!curSlot || !guest) return "";
  const cnt = Number(guest.count) || 1;
  const sideText = (sKey) => (sKey === "leftSeats" ? "左舷" : "右舷");
  const hints = [];

  // 今回のお客さんを仮配置した盤面を作成
  const baseSlot = JSON.parse(JSON.stringify(curSlot));
  removeGuestFromSlot(baseSlot, guest.id);
  const baseArr = baseSlot.boats[bIdx] && baseSlot.boats[bIdx][sk];
  if (!baseArr || st < 0 || st + cnt > baseArr.length) return "";
  for (let i = st; i < st + cnt; i++) {
    baseArr[i] = {
      type: "ASSIGNED",
      guestId: String(guest.id),
      name: guest.name,
      count: cnt,
      note: guest.note,
      autoAssigned: false
    };
  }
  cleanupExcessShopBlocksInSlot(baseSlot);

  const checkSolved = (testSlot) => {
    if (mode === "rebalance") {
      return computeMultiShopPlacementOnSlot(testSlot).ok;
    }
    const workBoats = JSON.parse(JSON.stringify(testSlot.boats));
    workBoats.forEach(boat => ["leftSeats", "rightSeats"].forEach(s => {
      boat[s] = boat[s].map(c => (isAutoPlacedShopSeat(c) ? null : c));
    }));
    const unplaced = getActiveGuests(testSlot).map(g => {
      let assigned = 0;
      workBoats.forEach(boat => ["leftSeats", "rightSeats"].forEach(s => {
        boat[s].forEach(c => { if (c && c.type === "ASSIGNED" && String(c.guestId) === String(g.id)) assigned++; });
      }));
      const rem = Math.max(0, (getBoardGuestCount(g) || 1) - assigned);
      return rem > 0 ? { ...g, count: rem } : null;
    }).filter(Boolean);
    return canFitAll(workBoats, unplaced);
  };

  // 1. 荷物を隣の空席へ1席詰める提案（純粋な空席が繋がるケース）
  let bagHint = "";
  let bagTries = 0;
  for (let bi = 0; bi < baseSlot.boats.length && !bagHint && bagTries < 16; bi++) {
    const b = baseSlot.boats[bi];
    for (const sKey of ["leftSeats", "rightSeats"]) {
      const arr = b[sKey] || [];
      for (let i = 0; i < arr.length && !bagHint && bagTries < 16; i++) {
        const c = arr[i];
        if (!c || c.type !== "BAG" || (c.bagGroupId && getBagGroupSize(c) > 1)) continue;
        for (const adj of [i - 1, i + 1]) {
          if (adj < 0 || adj >= arr.length || arr[adj] !== null) continue;
          // 動かすことで反対側の空席や隣と繋がる可能性がある場合のみ試す
          const opp = i + (i - adj);
          const hasEmptyOpposite = (opp >= 0 && opp < arr.length && arr[opp] === null);
          const adjNext = adj + (adj - i);
          const movesTowardEdgeOrOccupied = (adjNext < 0 || adjNext >= arr.length || arr[adjNext] !== null);
          if (!hasEmptyOpposite && !movesTowardEdgeOrOccupied) continue;

          bagTries++;
          const testSlot = JSON.parse(JSON.stringify(baseSlot));
          testSlot.boats[bi][sKey][adj] = testSlot.boats[bi][sKey][i];
          testSlot.boats[bi][sKey][i] = null;
          if (checkSolved(testSlot)) {
            bagHint = `💡 ヒント：${b.name} ${sideText(sKey)}${i + 1}番の「■ 荷物」を${adj + 1}番へ1席詰めると、後続も並んで座れます`;
            break;
          }
        }
      }
    }
  }
  if (bagHint) hints.push(bagHint);

  // 2. 手動の ● SEAT（人数枠）を別の空き席へ移す提案
  if (!bagHint) {
    let shopHint = "";
    const manualBlocks = getPlacedShopBlocks(baseSlot).filter(blk => !blk.autoPlaced && !blk.isSplit && blk.actualLen >= 2);
    let shopTries = 0;
    for (const blk of manualBlocks) {
      if (shopHint || shopTries >= 12) break;
      const sz = blk.actualLen;
      const srcStart = Math.min(...blk.indices);
      const srcEnd = Math.max(...blk.indices);
      for (let bi = 0; bi < baseSlot.boats.length && !shopHint && shopTries < 12; bi++) {
        const dstBoat = baseSlot.boats[bi];
        for (const sKey of ["leftSeats", "rightSeats"]) {
          const arr = dstBoat[sKey] || [];
          for (let dstSt = 0; dstSt <= arr.length - sz && !shopHint && shopTries < 12; dstSt++) {
            if (bi === blk.bIdx && sKey === blk.sk && dstSt === srcStart) continue;
            let allEmpty = true;
            for (let k = dstSt; k < dstSt + sz; k++) {
              if (arr[k] !== null) { allEmpty = false; break; }
            }
            if (!allEmpty) continue;
            shopTries++;
            const testSlot = JSON.parse(JSON.stringify(baseSlot));
            removeShopBlockById(testSlot, blk.blockId);
            for (let k = dstSt; k < dstSt + sz; k++) {
              testSlot.boats[bi][sKey][k] = {
                type: "SHOP",
                blockId: blk.blockId,
                blockSize: blk.size,
                blockPos: k - dstSt + 1,
                autoPlaced: false,
                holderId: "",
                holderName: "",
                holderCount: 0
              };
            }
            if (checkSolved(testSlot)) {
              shopHint = `💡 ヒント：${blk.boatName} ${sideText(blk.sk)}${srcStart + 1}〜${srcEnd + 1}番の「● ${blk.size}名枠」を ${dstBoat.name} ${sideText(sKey)}${dstSt + 1}〜${dstSt + sz}番へ移すと収まります`;
              break;
            }
          }
        }
      }
    }
    if (shopHint) hints.push(shopHint);
  }

  // 3. 誰も動かさずにそのまま案内できる別の空き席を提案（最大1件）
  let altSeatHint = "";
  for (let bi = 0; bi < curSlot.boats.length && !altSeatHint; bi++) {
    const ob = curSlot.boats[bi];
    for (const sKey of ["leftSeats", "rightSeats"]) {
      const arr = ob[sKey] || [];
      for (let ost = 0; ost <= arr.length - cnt && !altSeatHint; ost++) {
        if (bi === bIdx && sKey === sk && ost === st) continue;
        let pureEmpty = true;
        for (let k = ost; k < ost + cnt; k++) {
          const cell = arr[k];
          if (cell !== null && !isAutoPlacedShopSeat(cell)) { pureEmpty = false; break; }
        }
        if (!pureEmpty) continue;
        const altEv = evalPlace(bi, sKey, ost, guest);
        if (!altEv.valid || !altEv.fits) continue;
        if (mode === "rebalance") {
          const altSlot = JSON.parse(JSON.stringify(curSlot));
          removeGuestFromSlot(altSlot, guest.id);
          for (let k = ost; k < ost + cnt; k++) {
            altSlot.boats[bi][sKey][k] = {
              type: "ASSIGNED",
              guestId: String(guest.id),
              name: guest.name,
              count: cnt,
              note: guest.note,
              autoAssigned: false
            };
          }
          cleanupExcessShopBlocksInSlot(altSlot);
          if (!computeMultiShopPlacementOnSlot(altSlot).ok) continue;
        }
        const rangeStr = cnt > 1 ? `${ost + 1}〜${ost + cnt}番` : `${ost + 1}番`;
        altSeatHint = `💡 別の案内候補：${ob.name} ${sideText(sKey)}${rangeStr}（このまま並んで座れます）`;
      }
    }
  }
  if (altSeatHint) hints.push(altSeatHint);

  return hints.length > 0 ? `\n\n${hints.join("\n")}` : "";
}

function canPlaceShopBlockAt(bIdx, sk, start, size, ignoreBlockId, ignoreHolderId) {
  const cur = getCur(), b = cur.boats[bIdx];
  if (!b || !b[sk]) return false;
  const arr = b[sk], st = Number(start), cnt = Number(size) || 1;
  if (st < 0 || st + cnt > arr.length) return false;
  for (let i = st; i < st + cnt; i++) {
    const c = arr[i];
    if (!c) continue;
    if (c.type === "ASSIGNED") return false;
    if (isShopSeat(c) && ignoreBlockId && String(c.blockId) === String(ignoreBlockId)) continue;
    if (isShopSeat(c) && ignoreHolderId && String(c.holderId) === String(ignoreHolderId)) continue;
    if (isMarkSeat(c)) return false;
  }
  return true;
}

// 自動配置枠が存在する状態で「人数が合わない場所・自動枠以外の場所」へ配置した際、
// 残りの自動配置枠を裏側で再計算できるか事前チェックし、実行用のヘルパーを提供
function simulatePlacementWithAutoRebalance(curSlot, applyMutationFn) {
  const hasAutoBlocksBefore = countAutoPlacedShopBlocks(curSlot) > 0;
  if (!hasAutoBlocksBefore) {
    return { active: false, canRebalance: true, unplacedSizes: [], placedCount: 0, simBoats: null, rebalRes: null };
  }
  const simSlot = JSON.parse(JSON.stringify(curSlot));
  applyMutationFn(simSlot);
  const res = computeMultiShopPlacementOnSlot(simSlot);
  return {
    active: true,
    canRebalance: res.ok,
    unplacedSizes: res.unplacedSizes,
    placedCount: res.placedCount,
    simBoats: simSlot.boats,
    rebalRes: res
  };
}
function startSeatPress(bIdx, sk, idx) {
  shopLongPressFired = false;
  clearTimeout(shopLongPressTimer);
  if (state.menuCollapsed) return;
  const curSlot = getCur(), boat = curSlot.boats[bIdx];
  if (!boat || !boat[sk]) return;
  const c = boat[sk][idx];
  if (!isShopSeat(c)) return;

  shopLongPressTimer = setTimeout(() => {
    shopLongPressFired = true;
    if (!c.holderName || !c.holderId) return;
    const g = getActiveGuests(curSlot).find(x => String(x.id) === String(c.holderId));
    if (!g) return;
    const targets = [];
    curSlot.boats.forEach((bObj, bi) => ["leftSeats", "rightSeats"].forEach(sKey => {
      bObj[sKey].forEach((seatObj, si) => {
        if (isShopSeat(seatObj) && String(seatObj.holderId) === String(g.id)) targets.push({ bi, sk: sKey, si });
      });
    }));
    if (targets.length === 0) return;
    showCustomConfirm(`${g.name} 様の ● SEAT（${targets.length}席分）をまとめて本席確定していいですか？`, () => {
      pushUndo(`${g.name}様の ● SEAT ${targets.length}席を一括確定`);
      targets.forEach(t => {
        curSlot.boats[t.bi][t.sk][t.si] = { type: "ASSIGNED", guestId: String(g.id), name: g.name, count: Number(g.count), note: g.note, autoAssigned: false };
      });
      save(); render();
      toast(`${g.name} 様の席（${targets.length}席）をまとめて確定しました`);
    });
  }, 600);
}

function cancelSeatPress() { clearTimeout(shopLongPressTimer); }
function onSeatClickWrapper(bIdx, sk, idx) {
  if (shopLongPressFired) { shopLongPressFired = false; return; }
  handleSeatClick(bIdx, sk, idx);
}

function handleSeatClick(bIdx, sk, idx) {
  const curSlot = getCur(), boat = curSlot.boats[bIdx];
  if (!boat || !boat[sk]) return;
  let seatIdx = Number(idx);
  const cur = boat[sk][seatIdx], sideLabel = sk === "leftSeats" ? "左舷" : "右舷";

  if (state.seatSwapMode) {
    const isMultiGroupCell = Boolean(
      cur && (
        (cur.type === "ASSIGNED" && Number(cur.count) >= 2) ||
        (isShopSeat(cur) && (Number(cur.holderCount) >= 2 || Number(cur.blockSize) >= 2 || Number(cur.splitTotalSize) >= 2)) ||
        (cur.type === "BAG" && getBagGroupSize(cur) >= 2)
      )
    );
    if (isMultiGroupCell) {
      toast("複数人グループの一部は席交換できません（グループごと移動する場合は席交換を終了してタップしてください）", "alert");
      return;
    }

    if (!state.swapSource) {
      state.swapSource = { bIdx, sk, idx: seatIdx };
      render();
      toast(`${boat.name} ${sideLabel}${seatIdx + 1}番を選択：入れ替える席をタップしてください`);
      return;
    }

    const src = state.swapSource;
    if (src.bIdx === bIdx && src.sk === sk && src.idx === seatIdx) {
      state.swapSource = null;
      render();
      toast("1つ目の席の選択を解除しました");
      return;
    }

    if (src.bIdx !== bIdx) {
      toast("同じ船の中の席を選んでください");
      return;
    }

    const srcSideLabel = src.sk === "leftSeats" ? "左舷" : "右舷";
    pushUndo(`${boat.name} ${srcSideLabel}${src.idx + 1}番と${sideLabel}${seatIdx + 1}番の席交換`);
    const srcCell = curSlot.boats[src.bIdx][src.sk][src.idx];
    const dstCell = curSlot.boats[bIdx][sk][seatIdx];
    curSlot.boats[src.bIdx][src.sk][src.idx] = dstCell;
    curSlot.boats[bIdx][sk][seatIdx] = srcCell;

    state.seatSwapMode = false;
    state.swapSource = null;
    state.detailToolsOpen = false;
    save();
    render();
    toast(`${boat.name} ${srcSideLabel}${src.idx + 1}番 と ${sideLabel}${seatIdx + 1}番 を入れ替えました`);
    return;
  }

  // マルバツモード（メニュー折りたたみ中：確定名・名前付き・荷物は×、自動配置枠は○＋何名、それ以外の空き席は○）の処理
  if (state.menuCollapsed) {
    if (!isSelectableInPrivacyMode(cur)) return;

    if (!state.selId) {
      toast("下の「予約一覧」からお客様を選んでから、○の席をタップしてください");
      return;
    }

    const g = getActiveGuests(curSlot).find(x => String(x.id) === String(state.selId));
    if (!g) { selectGuestForSeatAssignment(null); render(); return; }

    if (state.customSplitMode) {
      const alreadyCnt = countAssignedSeatsForGuest(g.id);
      if (alreadyCnt >= Number(g.count)) {
        selectGuestForSeatAssignment(null); render();
        return;
      }
      const hitManualBlocks = findOverlappingManualShopBlocks(curSlot, [{ bIdx, sk, index: seatIdx }]);
      const hitAutoBlocks = findOverlappingAutoShopBlocks(curSlot, [{ bIdx, sk, index: seatIdx }]);
      const applyCustomPrivacySeat = (slotObj) => {
        hitManualBlocks.forEach(blk => removeShopBlockById(slotObj, blk.blockId));
        hitAutoBlocks.forEach(blk => removeShopBlockById(slotObj, blk.blockId));
        slotObj.boats[bIdx][sk][seatIdx] = {
          type: "ASSIGNED",
          guestId: String(g.id),
          name: g.name,
          count: Number(g.count),
          note: g.note,
          autoAssigned: false
        };
      };
      const afterCnt = alreadyCnt + 1;
      const shouldRebalanceCustomPrivacy = hitManualBlocks.length > 0 || hitAutoBlocks.length > 0 || afterCnt >= Number(g.count);

      const proceedCustomPrivacy = (simCheck) => {
        const execCustomPrivacyWithSim = (shouldRebalance) => {
          pushUndo(`${g.name}様の個別1席配置`);
          applyCustomPrivacySeat(curSlot);
          const autoCleaned = (afterCnt >= Number(g.count)) ? cleanupExcessShopBlocksInSlot(curSlot) : [];
          let rebalRes = null;
          if (shouldRebalance && simCheck.simBoats && simCheck.rebalRes && !simCheck.rebalRes.safetyAborted) {
            curSlot.boats = simCheck.simBoats;
            rebalRes = simCheck.rebalRes;
          } else if (shouldRebalance || (autoCleaned.length > 0 && countAutoPlacedShopBlocks(curSlot) > 0)) {
            rebalRes = computeMultiShopPlacementOnSlot(curSlot);
          }
          if (afterCnt >= Number(g.count)) {
            selectGuestForSeatAssignment(null);
            save();
            render();
            const cleanedNote = autoCleaned.length > 0 ? `（不要になった${autoCleaned.join("・")}を自動解除）` : "";
            if (rebalRes && rebalRes.placedCount > 0) {
              toast(`${g.name}様（全${g.count}名）を確定し、残りの複数枠を再配置しました${cleanedNote}`);
            } else {
              toast(`${g.name}様（全${g.count}名）の座席を確定しました${cleanedNote}`);
            }
            const bagWarnAfterCustom = checkBagExceedsUnarrivedGuests(curSlot);
            if (bagWarnAfterCustom) {
              toast(`未到着の予約人数（残り${bagWarnAfterCustom.unarrivedGuests}名）より荷物（計${bagWarnAfterCustom.bagSeats}席）が多くなっています。\n不要になった荷物が残っていないか確認してください。`, "alert");
            } else {
              promptExcessManualShopBlocksIfAny(curSlot);
            }
          } else {
            save();
            render();
            toast(`${g.name}様：${afterCnt}/${g.count}名 配置（あと ${g.count - afterCnt}名 入力して確定してください）`);
          }
        };

       if (simCheck.active && !simCheck.canRebalance) {
          showCustomAlert("選択不可です。\n他の座席を選んでください。");
          return;
        }
        execCustomPrivacyWithSim(simCheck.active);
      };

     const startCustomPrivacy = () => {
        if (shouldRebalanceCustomPrivacy) {
          runWithCalcLoading(
            "配置を計算中…",
            () => simulatePlacementWithAutoRebalance(curSlot, (sObj) => {
              applyCustomPrivacySeat(sObj);
              if (afterCnt >= Number(g.count)) cleanupExcessShopBlocksInSlot(sObj);
            }),
            proceedCustomPrivacy
          );
          return;
        }
        proceedCustomPrivacy({ active: false, canRebalance: true, unplacedSizes: [] });
      };

      if (cur && cur.type === "BAG") {
        showCustomConfirm(
          `${boat.name} ${sideLabel}${seatIdx + 1}番の「${formatBagSeatTextLabel(cur)}」に ${g.name}様（1名分）を確定しますか？`,
          startCustomPrivacy
        );
        return;
      }

      startCustomPrivacy();
      return;
    }

    const cnt = Number(g.count) || 1, currentLen = curSlot.boats[bIdx][sk].length;
    if (cnt > currentLen) {
      toast(`${g.name}様は${cnt}名のため片舷に入りきりません。「自由分割配置」に切り替えてください`);
      return;
    }

    // 名前なしの店取り枠（blockId あり）をタップした場合はその枠全体を基準にする（分割ペア・通常枠とも一括対応）
    if (cur && isShopSeat(cur) && cur.blockId && !cur.holderId) {
      const blk = findShopBlockById(cur.blockId, curSlot);
      if (blk) {
        if (blk.splitGroupId) {
          const pairBlocks = getSplitPairBlocks(blk.splitGroupId, curSlot);
          const totalPairSeats = pairBlocks.reduce((acc, b) => acc + b.actualLen, 0);
          if (totalPairSeats === cnt) {
            pushUndo(`${g.name}様(${cnt}名)を分割枠へ一括確定`);
            removeGuestFromSlot(curSlot, g.id);
            pairBlocks.forEach(pb => {
              pb.locs.forEach(loc => {
                curSlot.boats[loc.bIdx][loc.sk][loc.index] = {
                  type: "ASSIGNED",
                  guestId: String(g.id),
                  name: g.name,
                  count: cnt,
                  note: g.note,
                  autoAssigned: false
                };
              });
            });
            selectGuestForSeatAssignment(null);
            save();
            render();
            toast(`${g.name}様(${cnt}名)を分割された全${cnt}席へ一括確定しました`);
            promptExcessManualShopBlocksIfAny(curSlot);
            return;
          }
        }
        if (blk.actualLen === cnt) {
          const execConfirmExactShopBlockPrivacy = () => {
            pushUndo(`${g.name}様(${cnt}名)を枠へ一括確定`);
            removeGuestFromSlot(curSlot, g.id);
            blk.locs.forEach(loc => {
              curSlot.boats[loc.bIdx][loc.sk][loc.index] = {
                type: "ASSIGNED",
                guestId: String(g.id),
                name: g.name,
                count: cnt,
                note: g.note,
                autoAssigned: false
              };
            });
            selectGuestForSeatAssignment(null);
            save();
            render();
            toast(`${g.name}様(${cnt}名)を本席確定しました`);
            promptExcessManualShopBlocksIfAny(curSlot);
          };
          if (blk.autoPlaced) {
            execConfirmExactShopBlockPrivacy();
          } else {
            showCustomConfirm(`${blk.boatSummary} の「${blk.size}名枠」に ${g.name}様（${cnt}名）を本席確定しますか？`, execConfirmExactShopBlockPrivacy);
          }
          return;
        }
      }
    }

   let st = seatIdx;
    if (st + cnt > currentLen) st = Math.max(0, currentLen - cnt);

    const hasBlockedInRange = (startPos) => {
      for (let i = startPos; i < startPos + cnt; i++) {
        if (!isSelectableInPrivacyMode(curSlot.boats[bIdx][sk][i])) return true;
      }
      return false;
    };
    if (hasBlockedInRange(st)) {
      for (let trySt = st - 1; trySt >= 0; trySt--) {
        if (!hasBlockedInRange(trySt)) {
          st = trySt;
          break;
        }
      }
    }

    if (hasBlockedInRange(st)) {
      toast(`ここには ${cnt}名分 の連続した○がありません。別の○をタップするか「自由分割配置」にしてください`);
      return;
    }

    const ev = evalPlace(bIdx, sk, st, g);
    if (!ev.valid) {
      toast(`配置できません。別の○をタップするか「自由分割配置」にしてください`);
      return;
    }

    const privacyTargetCoords = [];
    for (let i = st; i < st + cnt; i++) privacyTargetCoords.push({ bIdx, sk, index: i });
    const hitPrivacyManualBlocks = findOverlappingManualShopBlocks(curSlot, privacyTargetCoords);
    const hitPrivacyAutoBlocks = findOverlappingAutoShopBlocks(curSlot, privacyTargetCoords);

    const applyPrivacyGroupToSlot = (slotObj) => {
      hitPrivacyManualBlocks.forEach(blk => removeShopBlockById(slotObj, blk.blockId));
      hitPrivacyAutoBlocks.forEach(blk => removeShopBlockById(slotObj, blk.blockId));
      removeGuestFromSlot(slotObj, g.id);
      const targetArr = slotObj.boats[bIdx][sk];
      for (let i = st; i < st + cnt; i++) {
        targetArr[i] = {
          type: "ASSIGNED",
          guestId: String(g.id),
          name: g.name,
          count: cnt,
          note: g.note,
          autoAssigned: false
        };
      }
    };

    const proceedAssignInPrivacyMode = (simCheck) => {
      const execAssignInPrivacyMode = () => {
        pushUndo(`${g.name}様の配置`);
        applyPrivacyGroupToSlot(curSlot);
        const autoCleaned = cleanupExcessShopBlocksInSlot(curSlot);
        let rebalRes = null;
        if (simCheck.active && simCheck.simBoats && simCheck.rebalRes && !simCheck.rebalRes.safetyAborted) {
          curSlot.boats = simCheck.simBoats;
          rebalRes = simCheck.rebalRes;
        } else if (simCheck.active || (autoCleaned.length > 0 && countAutoPlacedShopBlocks(curSlot) > 0)) {
          rebalRes = computeMultiShopPlacementOnSlot(curSlot);
        }
        selectGuestForSeatAssignment(null);
        save();
        render();
        const cleanedNote = autoCleaned.length > 0 ? `（不要になった${autoCleaned.join("・")}を自動解除）` : "";
        if (rebalRes && rebalRes.placedCount > 0) {
          toast(`${g.name}様(${cnt}名)を ${boat.name} ${sideLabel}${st + 1}番〜 に確定し、残りの複数枠を再配置しました${cleanedNote}`);
        } else {
          toast(`${g.name}様(${cnt}名)を ${boat.name} ${sideLabel}${st + 1}番〜 に確定しました${cleanedNote}`);
        }
        promptExcessManualShopBlocksIfAny(curSlot);
      };

     if (simCheck.active && !simCheck.canRebalance) {
          showCustomAlert("選択不可です。\n他の座席を選んでください。");
          return;
        }

    if (!ev.fits) {
        showCustomAlert("選択不可です。\n他の座席を選んでください。");
        return;
      }

      let privBagCount = 0;
      for (let i = st; i < st + cnt; i++) {
        const cell = curSlot.boats[bIdx][sk][i];
        if (cell && cell.type === "BAG") privBagCount++;
      }
      if (privBagCount > 0) {
        const bagLabel = cnt === 1
          ? `${boat.name} ${sideLabel}${st + 1}番の「■ 荷物」に ${g.name}様 をそのまま確定しますか？`
          : `${boat.name} ${sideLabel}${st + 1}番〜の「■ 荷物」を含む席に ${g.name}様(${cnt}名) をそのまま確定しますか？`;
        showCustomConfirm(bagLabel, execAssignInPrivacyMode);
        return;
      }

      execAssignInPrivacyMode();
    };

    runWithCalcLoading(
      "配置を計算中…",
      () => simulatePlacementWithAutoRebalance(curSlot, (sObj) => {
        applyPrivacyGroupToSlot(sObj);
        cleanupExcessShopBlocksInSlot(sObj);
      }),
      proceedAssignInPrivacyMode
    );
    return;
  }

  if (state.markMode) {
    if (cur && cur.type === "ASSIGNED") { toast("確定済みの席です"); return; }

    if (state.markMode === "SHOP" && !state.selId && state.shopSlotSize) {
      const sz = Number(state.shopSlotSize);
      const currentLen = curSlot.boats[bIdx][sk].length;

      if (state.customSplitMode) {
        let draftBlk = state.activeShopDraftBlockId ? findShopBlockById(state.activeShopDraftBlockId, curSlot) : null;
        if (!draftBlk || draftBlk.size !== sz || draftBlk.actualLen >= sz) {
          draftBlk = null;
          state.activeShopDraftBlockId = null;
        }

        if (cur && isShopSeat(cur) && cur.blockId && draftBlk && String(cur.blockId) === String(draftBlk.blockId)) {
          pushUndo(`● SEAT ${sz}名枠の1席解除`);
          curSlot.boats[bIdx][sk][seatIdx] = null;
          const afterBlk = findShopBlockById(draftBlk.blockId, curSlot);
          if (!afterBlk) state.activeShopDraftBlockId = null;
          save(); render();
          toast(`${sz}名枠の1席を解除（現在 ${afterBlk ? afterBlk.actualLen : 0}/${sz}席）`);
          return;
        }

        if (cur && isMarkSeat(cur)) {
          toast("すでに他の荷物・● SEAT が入っている席です"); return;
        }

        const blockIdToUse = draftBlk ? draftBlk.blockId : makeUniqueId("sblk");
        const nextPos = draftBlk ? (draftBlk.actualLen + 1) : 1;
        pushUndo(`● SEAT ${sz}名枠の自由分割配置(${nextPos}/${sz})`);
        curSlot.boats[bIdx][sk][seatIdx] = {
          type: "SHOP",
          blockId: blockIdToUse,
          blockSize: sz,
          blockPos: nextPos,
          autoPlaced: false,
          holderId: "",
          holderName: "",
          holderCount: 0
        };

        if (nextPos >= sz) {
          resetShopModeState();
          save(); render();
          toast(`${sz}名枠（全${sz}席）の確保が完了しました`);
        } else {
          state.activeShopDraftBlockId = blockIdToUse;
          save(); render();
          toast(`${sz}名枠：${nextPos}/${sz}席 確保（残り ${sz - nextPos}席）`);
        }
        return;
      }

      if (sz > currentLen) {
        toast(`${sz}名枠は片舷（${currentLen}席）に入りきりません。「自由分割配置」に切り替えてください`); return;
      }
      if (cur && isShopSeat(cur) && cur.blockId && !cur.holderId) {
        state.markMode = null;
        state.shopSlotSize = null;
        state.selShopBlockId = String(cur.blockId);
        render();
        const blk = findShopBlockById(state.selShopBlockId, curSlot);
        toast(`${blk ? blk.size : ""}名枠を選択中（移動先の席をタップ、または再タップで解除）`);
        return;
      }

      let st = seatIdx;
      if (st + sz > currentLen) st = Math.max(0, currentLen - sz);
      if (!canPlaceShopBlockAt(bIdx, sk, st, sz, null, null)) {
        toast(`他の確定客や荷物・● SEAT と重なるため ${sz}名枠を置けません`); return;
      }

      const newBlockId = makeUniqueId("sblk");
      pushUndo(`● SEAT ${sz}名枠の配置`);
      const targetArr = curSlot.boats[bIdx][sk];
      for (let i = st; i < st + sz; i++) {
        targetArr[i] = {
          type: "SHOP",
          blockId: newBlockId,
          blockSize: sz,
          blockPos: i - st + 1,
          autoPlaced: false,
          holderId: "",
          holderName: "",
          holderCount: 0
        };
      }
      resetShopModeState();
      save(); render();
      toast(`${boat.name} ${sideLabel}${st + 1}番〜 に「${sz}名枠」を確保しました`);
      return;
    }

    const selHolder = getActiveGuests(curSlot).find(x => String(x.id) === String(state.selId));
    if (state.markMode === "SHOP" && selHolder) {
      const holderName = selHolder.name, holderCount = Number(selHolder.count) || 1;
      const currentLen = curSlot.boats[bIdx][sk].length;

      if (state.customSplitMode) {
        if (cur && isShopSeat(cur) && String(cur.holderId) === String(selHolder.id)) {
          pushUndo(`${holderName}様の ● SEAT 1席解除`);
          curSlot.boats[bIdx][sk][seatIdx] = null;
          save(); render();
          toast(`${holderName}様の ● SEAT 1席を解除（現在 ${countShopSeatsForGuest(selHolder.id)}/${holderCount}席）`);
          return;
        }
        if (countShopSeatsForGuest(selHolder.id) >= holderCount) {
          toast(`${holderName} 様の ● SEAT は上限（${holderCount}席）に達しています`); return;
        }
        const execCustomHolderShop = () => {
          pushUndo(`${holderName}様の ● SEAT 1席入力`);
          curSlot.boats[bIdx][sk][seatIdx] = { type: "SHOP", holderId: String(selHolder.id), holderName, holderCount };
          const afterShop = countShopSeatsForGuest(selHolder.id);
          if (afterShop >= holderCount) {
            selectGuestForSeatAssignment(null);
            resetShopModeState();
            save(); render();
            toast(`${holderName}様（全${holderCount}名）の ● SEAT が完了しました`);
          } else {
            save(); render();
            toast(`${holderName}様：● SEAT ${afterShop}/${holderCount}席（残り ${holderCount - afterShop}席）`);
          }
        };
        if (cur && isMarkSeat(cur)) {
          showCustomConfirm(`${boat.name} ${sideLabel}${seatIdx + 1}番の「${formatMarkLabel(cur)}」を「${holderName}(${holderCount})」に変更しますか？`, execCustomHolderShop);
          return;
        }
        execCustomHolderShop();
        return;
      }

     if (cur && isShopSeat(cur) && String(cur.holderId) === String(selHolder.id)) {
        clearSel();
        return;
      }

     if (holderCount > currentLen) {
        toast(`${holderName}様は${holderCount}名のため片舷に入りきりません。「自由分割配置」に切り替えてください`); return;
      }

      let st = seatIdx;
      if (st + holderCount > currentLen) st = Math.max(0, currentLen - holderCount);
      if (!canPlaceShopBlockAt(bIdx, sk, st, holderCount, null, selHolder.id)) {
        toast(`他の確定客や荷物・● SEAT と重なるため一括確保できません。分ける場合は「自由分割配置」に切り替えてください`); return;
      }

      pushUndo(`${holderName}様(${holderCount}名)の ● SEAT 一括確保`);
      clearMarksForGuestInSlot(curSlot, selHolder.id);
      const targetArr = curSlot.boats[bIdx][sk];
      for (let i = st; i < st + holderCount; i++) {
        targetArr[i] = { type: "SHOP", holderId: String(selHolder.id), holderName, holderCount };
      }
      selectGuestForSeatAssignment(null);
      resetShopModeState();
      save(); render();
      toast(`${holderName}様(${holderCount}名)を ${boat.name} ${sideLabel}${st + 1}番〜 に ● SEAT 確保しました`);
      return;
    }

    if (state.markMode === "SHOP") {
      if (cur && isShopSeat(cur)) {
        if (cur.blockId && !cur.holderId) {
          state.markMode = null;
          state.shopSlotSize = null;
          state.selShopBlockId = String(cur.blockId);
          render();
          const blk = findShopBlockById(state.selShopBlockId, curSlot);
          toast(`${blk ? blk.size : ""}名枠を選択中（移動先の席をタップ、または再タップで解除）`);
          return;
        }
        const oldDesc = formatMarkLabel(cur);
        showCustomConfirm(`${boat.name} ${sideLabel}${seatIdx + 1}番の「${oldDesc}」を解除しますか？`, () => {
          pushUndo(`${oldDesc}の解除`);
          curSlot.boats[bIdx][sk][seatIdx] = null;
          save(); render();
          toast(`${oldDesc}を解除しました`);
        });
        return;
      }
      toast("上の人数枠をタップするか、「複数枠を自動配置」を押してください");
      return;
    }

    // 荷物モード（1人分および複数人分の選択・解除）
    if (pendingBagGroup) {
      const existingIdx = pendingBagGroup.selectedCoords.findIndex(
        pt => pt.bIdx === bIdx && pt.sk === sk && pt.idx === seatIdx
      );
      if (existingIdx >= 0) {
        curSlot.boats[bIdx][sk][seatIdx] = null;
        pendingBagGroup.selectedCoords.splice(existingIdx, 1);
        render();
        toast(`選択を取り消しました（${pendingBagGroup.selectedCoords.length}/${pendingBagGroup.targetCount}席）`);
        return;
      }
      if (cur && cur.type === "BAG") {
        toast("すでに荷物が置かれている席です。別の空席を選んでください");
        return;
      }
      if (cur && isMarkSeat(cur) && !isAutoPlacedShopSeat(cur)) {
        toast("手動の ● SEAT が入っている席です。別の空席を選んでください");
        return;
      }

      const execPickPendingBagSeat = () => {
        if (!pendingBagGroup) return;
        const hitAutoForBag = findOverlappingAutoShopBlocks(curSlot, [{ bIdx, sk, index: seatIdx }]);
        hitAutoForBag.forEach(blk => removeShopBlockById(curSlot, blk.blockId));

        curSlot.boats[bIdx][sk][seatIdx] = {
          type: "BAG",
          holderId: "",
          holderName: "",
          holderCount: 0,
          bagGroupId: pendingBagGroup.groupId,
          bagGroupSize: pendingBagGroup.targetCount
        };
        pendingBagGroup.selectedCoords.push({ bIdx, sk, idx: seatIdx });

        const picked = pendingBagGroup.selectedCoords.length;
        const total = pendingBagGroup.targetCount;
        if (picked >= total) {
          const coordsCopy = pendingBagGroup.selectedCoords.map(pt => ({ ...pt }));
          const savedGroupId = pendingBagGroup.groupId;
          const hadAutoBefore = countAutoPlacedShopBlocks(curSlot) > 0;
          coordsCopy.forEach(pt => {
            curSlot.boats[pt.bIdx][pt.sk][pt.idx] = null;
          });
          pushUndo(`■ 荷物（${total}人分）の配置`);
          coordsCopy.forEach(pt => {
            curSlot.boats[pt.bIdx][pt.sk][pt.idx] = {
              type: "BAG",
              holderId: "",
              holderName: "",
              holderCount: 0,
              bagGroupId: savedGroupId,
              bagGroupSize: total
            };
          });
          pendingBagGroup = null;
          resetBagCountToDefault();

          const finishPendingBag = (rebalRes) => {
            save();
            render();
            const openAfterBagDialog = () => {
              const rebalNote = (rebalRes && rebalRes.ok && rebalRes.placedCount > 0)
                ? "\n（※自動枠もあわせて再配置しました）"
                : "";
              showSeatNoticeDialog({
                title: `${total}人分の荷物を配置しました`,
                message: `引き続き荷物を入力しますか？${rebalNote}\n※次も複数人分の場合は、画面一番上の「＋」で人数を変更してください。`,
                primaryLabel: "続けて荷物を置く（1人分）",
                secondaryLabel: "荷物モードを終了する",
                onPrimary: () => {
                  toast("続けて1人分の荷物を配置できます");
                },
                onSecondary: () => {
                  deactivateBagMode();
                  render();
                  toast("荷物モードを終了しました");
                }
              });
            };

            const bagWarn = checkBagExceedsUnarrivedGuests(curSlot);
            if (bagWarn) {
              showCustomAlert(
                `未到着の予約人数（残り${bagWarn.unarrivedGuests}名）より荷物（計${bagWarn.bagSeats}席）が多くなっています。\n予約リストの記載漏れ・追加はありませんか？`,
                openAfterBagDialog
              );
            } else if (rebalRes && !rebalRes.ok) {
              showCustomAlert(
                `${total}人分の荷物を配置しました（自動枠の再配置で未配置：${formatGroupSizeSummary(rebalRes.unplacedSizes)}）`,
                openAfterBagDialog
              );
            } else {
              openAfterBagDialog();
            }
          };

          if (hadAutoBefore) {
            runWithCalcLoading("自動枠を再配置中…", () => computeMultiShopPlacementOnSlot(curSlot), finishPendingBag);
          } else {
            finishPendingBag(null);
          }
        } else {
          render();
          toast(`どの席を ${total} つ選びますか？（${picked}/${total}席）`);
        }
      };

      if (!pendingBagGroup.confirmedMismatch) {
        const mismatchMsg = getBagMismatchConfirmMessage(curSlot, pendingBagGroup.targetCount);
        if (mismatchMsg) {
          showCustomConfirm(mismatchMsg, () => {
            if (pendingBagGroup) pendingBagGroup.confirmedMismatch = true;
            execPickPendingBagSeat();
          });
          return;
        }
      }

      execPickPendingBagSeat();
      return;
    }

   if (cur && cur.type === "BAG") {
      toast("移動・解除は上の帯で荷物モードをオフにしてからタップしてください");
      return;
    }
    const execApplyBagMark = () => {
      const hitAutoBlocks = findOverlappingAutoShopBlocks(curSlot, [{ bIdx, sk, index: seatIdx }]);
      const hadAutoBefore = countAutoPlacedShopBlocks(curSlot) > 0;
      const newMark = { type: "BAG", holderId: "", holderName: "", holderCount: 0, bagGroupId: null, bagGroupSize: 1 };
      pushUndo("■ 荷物の入力");
      hitAutoBlocks.forEach(blk => removeShopBlockById(curSlot, blk.blockId));
      curSlot.boats[bIdx][sk][seatIdx] = newMark;

      let rebalRes = null;
      if (hitAutoBlocks.length > 0 || hadAutoBefore) {
        rebalRes = computeMultiShopPlacementOnSlot(curSlot);
      }

      save(); render();
      const bagWarn = checkBagExceedsUnarrivedGuests(curSlot);
      if (bagWarn) {
        toast(`未到着の予約人数（残り${bagWarn.unarrivedGuests}名）より荷物（計${bagWarn.bagSeats}席）が多くなっています。\n予約リストの記載漏れ・追加はありませんか？`, "alert");
      } else if (rebalRes && !rebalRes.ok) {
        toast(`${boat.name} ${sideLabel}${seatIdx + 1}番に「■ 荷物」を記録しました（自動枠の再配置で未配置：${formatGroupSizeSummary(rebalRes.unplacedSizes)}）`, "alert");
      } else if (hitAutoBlocks.length > 0 && rebalRes && rebalRes.placedCount > 0) {
        toast(`${boat.name} ${sideLabel}${seatIdx + 1}番に「■ 荷物」を優先配置し、自動枠を再配置しました`);
      } else {
        toast(`${boat.name} ${sideLabel}${seatIdx + 1}番に「■ 荷物」を記録`);
      }
    };
    if (cur && isMarkSeat(cur) && cur.type !== "BAG" && !isAutoPlacedShopSeat(cur)) {
      const oldDesc = formatMarkLabel(cur);
      showCustomConfirm(`${boat.name} ${sideLabel}${seatIdx + 1}番の「${oldDesc}」を「■ 荷物」に変更しますか？`, execApplyBagMark);
      return;
    }
    execApplyBagMark();
    return;
  }

  if (state.selBagTarget) {
    const t = state.selBagTarget;
    const srcBoat = (curSlot.boats || [])[t.bIdx];
    const srcCell = srcBoat && srcBoat[t.sk] ? srcBoat[t.sk][t.idx] : null;
    if (!srcCell || srcCell.type !== "BAG") {
      state.selBagTarget = null;
      render();
      return;
    }
    if (t.bIdx === bIdx && t.sk === sk && t.idx === seatIdx) {
      state.selBagTarget = null;
      render();
      return;
    }
    if (cur && cur.type === "BAG" && t.groupId && cur.bagGroupId && String(cur.bagGroupId) === String(t.groupId)) {
      state.selBagTarget = { ...t, bIdx, sk, idx: seatIdx };
      render();
      return;
    }
    if (cur) {
      toast("他の確定客や荷物・● SEAT が入っている席には移動できません");
      return;
    }
    const sz = getBagGroupSize(srcCell);
    const currentLen = curSlot.boats[bIdx][sk].length;
    if (sz > currentLen) {
      toast(`${sz}人分の荷物は片舷（${currentLen}席）に入りきりません`);
      return;
    }
    let st = seatIdx;
    if (st + sz > currentLen) st = Math.max(0, currentLen - sz);
    const canMoveBag = (startPos) => {
      for (let i = startPos; i < startPos + sz; i++) {
        const cell = curSlot.boats[bIdx][sk][i];
        if (!cell) continue;
        if (t.groupId && cell.type === "BAG" && String(cell.bagGroupId) === String(t.groupId)) continue;
        if (!t.groupId && bIdx === t.bIdx && sk === t.sk && i === t.idx) continue;
        return false;
      }
      return true;
    };
    if (!canMoveBag(st)) {
      for (let trySt = st - 1; trySt >= 0; trySt--) {
        if (canMoveBag(trySt)) { st = trySt; break; }
      }
    }
    if (!canMoveBag(st)) {
      toast(`他の確定客や荷物・● SEAT と重なるため ${sz}人分の荷物を移動できません`);
      return;
    }
    pushUndo(`${formatBagSeatTextLabel(srcCell)}を ${boat.name} ${sideLabel}${st + 1}番へ移動`);
    if (t.groupId && sz >= 2) {
      (curSlot.boats || []).forEach(b => ["leftSeats", "rightSeats"].forEach(sKey => {
        for (let i = 0; i < b[sKey].length; i++) {
          if (b[sKey][i] && b[sKey][i].type === "BAG" && String(b[sKey][i].bagGroupId) === String(t.groupId)) {
            b[sKey][i] = null;
          }
        }
      }));
    } else {
      curSlot.boats[t.bIdx][t.sk][t.idx] = null;
    }
    for (let i = st; i < st + sz; i++) {
      curSlot.boats[bIdx][sk][i] = {
        type: "BAG",
        holderId: "",
        holderName: "",
        holderCount: 0,
        bagGroupId: t.groupId || null,
        bagGroupSize: sz
      };
    }
    state.selBagTarget = null;
    save();
    render();
    toast(`${formatBagSeatTextLabel(srcCell)}を ${boat.name} ${sideLabel}${st + 1}番${sz > 1 ? "〜" : ""}へ移動しました`);
    return;
  }

  if (state.selShopBlockId) {
    const blk = findShopBlockById(state.selShopBlockId, curSlot);
    if (!blk) { state.selShopBlockId = null; render(); return; }

    if (cur && isShopSeat(cur) && isShopCellInSelectedBlock(cur, state.selShopBlockId, curSlot)) {
      state.selShopBlockId = null;
      render();
      return;
    }

   const sz = blk.actualLen;
    const currentLen = curSlot.boats[bIdx][sk].length;
    if (sz > currentLen) {
      toast(`${sz}名枠は片舷（${currentLen}席）に入りきりません（解除する場合は枠を再タップしてください）`); return;
    }

    let st = seatIdx;
    if (st + sz > currentLen) st = Math.max(0, currentLen - sz);
    if (!canPlaceShopBlockAt(bIdx, sk, st, sz, blk.blockId, null)) {
      for (let trySt = st - 1; trySt >= 0; trySt--) {
        if (canPlaceShopBlockAt(bIdx, sk, trySt, sz, blk.blockId, null)) {
          st = trySt;
          break;
        }
      }
    }
    if (!canPlaceShopBlockAt(bIdx, sk, st, sz, blk.blockId, null)) {
      toast(`他の確定客や荷物・● SEAT と重なるため移動できません`); return;
    }

    pushUndo(`● SEAT ${sz}名枠を ${boat.name} ${sideLabel}${st + 1}番〜 へ移動`);
    removeShopBlockById(curSlot, blk.blockId);
    const targetArr = curSlot.boats[bIdx][sk];
    for (let i = st; i < st + sz; i++) {
      targetArr[i] = {
        type: "SHOP",
        blockId: blk.blockId,
        blockSize: blk.size,
        blockPos: i - st + 1,
        autoPlaced: false,
        holderId: "",
        holderName: "",
        holderCount: 0
      };
    }
    state.selShopBlockId = null;
    save(); render();
    toast(`${sz}名枠を ${boat.name} ${sideLabel}${st + 1}番〜 へ移動しました`);
    return;
  }

  if (state.selId) {
    const g = getActiveGuests(curSlot).find(x => String(x.id) === String(state.selId));
    if (!g) { selectGuestForSeatAssignment(null); render(); return; }

    if (state.customSplitMode) {
      if (cur && cur.type === "ASSIGNED" && String(cur.guestId) === String(g.id)) {
        pushUndo(`${g.name}様の1席解除`); curSlot.boats[bIdx][sk][seatIdx] = null; save(); render();
        toast(`${g.name}様の1席を解除（現在 ${countAssignedSeatsForGuest(g.id)}/${g.count}名）`); return;
      }
      if (cur && cur.type === "ASSIGNED") { toast(`${cur.name}様が確定済みの席です`); return; }
      const alreadyCnt = countAssignedSeatsForGuest(g.id);
      if (alreadyCnt >= Number(g.count)) { toast(`${g.name}様はすでに全員分（${g.count}名）配置済みです`); return; }

      const hitManualBlocks = findOverlappingManualShopBlocks(curSlot, [{ bIdx, sk, index: seatIdx }]);
      const hitAutoBlocks = findOverlappingAutoShopBlocks(curSlot, [{ bIdx, sk, index: seatIdx }]);
      const hasAnyAutoBefore = countAutoPlacedShopBlocks(curSlot) > 0;

      const applyCustomSingleSeat = (slotObj) => {
        hitManualBlocks.forEach(blk => removeShopBlockById(slotObj, blk.blockId));
        hitAutoBlocks.forEach(blk => removeShopBlockById(slotObj, blk.blockId));
        slotObj.boats[bIdx][sk][seatIdx] = {
          type: "ASSIGNED",
          guestId: String(g.id),
          name: g.name,
          count: Number(g.count),
          note: g.note,
          autoAssigned: false
        };
      };

      const afterCnt = alreadyCnt + 1;
      const shouldRebalanceOnCustom = hitManualBlocks.length > 0 || hitAutoBlocks.length > 0 || (afterCnt >= Number(g.count) && hasAnyAutoBefore);

      const execCustomGuestSeat = (shouldRebalance, cachedSim) => {
        pushUndo(`${g.name}様の個別1席配置`);
        applyCustomSingleSeat(curSlot);
        const autoCleaned = (afterCnt >= Number(g.count)) ? cleanupExcessShopBlocksInSlot(curSlot) : [];
        let rebalRes = null;
        if (cachedSim && cachedSim.simBoats && cachedSim.rebalRes && !cachedSim.rebalRes.safetyAborted) {
          curSlot.boats = cachedSim.simBoats;
          rebalRes = cachedSim.rebalRes;
        } else if (shouldRebalance || (autoCleaned.length > 0 && countAutoPlacedShopBlocks(curSlot) > 0)) {
          rebalRes = computeMultiShopPlacementOnSlot(curSlot);
        }
        if (afterCnt >= Number(g.count)) {
          selectGuestForSeatAssignment(null);
          save();
          render();
          const cleanedNote = autoCleaned.length > 0 ? `（不要になった${autoCleaned.join("・")}を自動解除）` : "";
          if (rebalRes && !rebalRes.ok) {
            toast(`${g.name}様（全${g.count}名）を確定しました${cleanedNote}（未配置：${rebalRes.unplacedSizes.join("・")}）`, "alert");
          } else if (rebalRes && rebalRes.placedCount > 0) {
            toast(`${g.name}様（全${g.count}名）を確定し、複数枠を自動再配置しました${cleanedNote}`);
          } else {
            toast(`${g.name}様（全${g.count}名）の自由分割配置が完了しました${cleanedNote}`);
          }
          const bagWarnAfterCustom = checkBagExceedsUnarrivedGuests(curSlot);
          if (bagWarnAfterCustom) {
            toast(`未到着の予約人数（残り${bagWarnAfterCustom.unarrivedGuests}名）より荷物（計${bagWarnAfterCustom.bagSeats}席）が多くなっています。\n不要になった荷物が残っていないか確認してください。`, "alert");
          } else {
            promptExcessManualShopBlocksIfAny(curSlot);
          }
        } else {
          save();
          render();
          if (rebalRes && !rebalRes.ok) {
            toast(`${g.name}様：${afterCnt}/${g.count}名 配置（未配置：${rebalRes.unplacedSizes.join("・")}）`, "alert");
          } else {
            toast(`${g.name}様：${afterCnt}/${g.count}名 配置（あと ${g.count - afterCnt}名 入力して確定してください）`);
          }
        }
      };

      if (hitManualBlocks.length > 0) {
        const frameNames = hitManualBlocks.map(b => `${b.size}名枠`).join("・");
        const simManual = JSON.parse(JSON.stringify(curSlot));
        applyCustomSingleSeat(simManual);
        if (afterCnt >= Number(g.count)) cleanupExcessShopBlocksInSlot(simManual);
        const simManualRes = computeMultiShopPlacementOnSlot(simManual);
        const manualWarnMsg = simManualRes.ok
          ? `手動で確保していた「${frameNames}」と人数が合いません。\nこの席に ${g.name}様 を配置し、元の「${frameNames}」は他の空き席へ自動再配置してよろしいですか？`
          : `手動で確保していた「${frameNames}」と人数が合いません。\nさらに他に空き席がないため「${simManualRes.unplacedSizes.join("・")}」が再配置できなくなりますが、このまま配置しますか？`;
        showCustomConfirm(manualWarnMsg, () => execCustomGuestSeat(true, { simBoats: simManual.boats, rebalRes: simManualRes }));
        return;
      }

      const simCheck = shouldRebalanceOnCustom
        ? (() => {
            const sCopy = JSON.parse(JSON.stringify(curSlot));
            applyCustomSingleSeat(sCopy);
            if (afterCnt >= Number(g.count)) cleanupExcessShopBlocksInSlot(sCopy);
            const r = computeMultiShopPlacementOnSlot(sCopy);
            return { active: true, canRebalance: r.ok, unplacedSizes: r.unplacedSizes, simBoats: sCopy.boats, rebalRes: r };
          })()
        : { active: false, canRebalance: true, unplacedSizes: [], simBoats: null, rebalRes: null };

     if (simCheck.active && !simCheck.canRebalance) {
        showCustomAlert("選択不可です。\n他の座席を選んでください。");
        return;
      }

      if (isMarkSeat(cur) && !cur.autoPlaced) {
        showCustomConfirm(
          `${boat.name} ${sideLabel}${seatIdx + 1}番の「${formatMarkLabel(cur)}」に ${g.name}様（1名分）をそのまま確定しますか？`,
          () => execCustomGuestSeat(simCheck.active, simCheck.active ? simCheck : null)
        );
        return;
      }
      execCustomGuestSeat(simCheck.active, simCheck.active ? simCheck : null);
      return;
    }

    if (cur && cur.type === "ASSIGNED" && String(cur.guestId) === String(g.id)) {
      selectGuestForSeatAssignment(null);
      render();
      return;
    }

    const cnt = Number(g.count) || 1, currentLen = curSlot.boats[bIdx][sk].length;
    const tappedBagDirectly = Boolean(cur && cur.type === "BAG");

   // 1. 店取り枠（身代わり枠）のどのマスをタップした場合でも、その枠全体（blockId・分割ペア含む）を基準に処理する
    if (cur && isShopSeat(cur) && cur.blockId && !cur.holderId) {
      const blk = findShopBlockById(cur.blockId, curSlot);
      if (blk) {
        if (blk.splitGroupId) {
          const pairBlocks = getSplitPairBlocks(blk.splitGroupId, curSlot);
          const totalPairSeats = pairBlocks.reduce((acc, b) => acc + b.actualLen, 0);
          if (totalPairSeats === cnt) {
            pushUndo(`${g.name}様(${cnt}名)を分割枠へ本席確定`);
            removeGuest(g.id);
            pairBlocks.forEach(pb => {
              pb.locs.forEach(loc => {
                curSlot.boats[loc.bIdx][loc.sk][loc.index] = {
                  type: "ASSIGNED",
                  guestId: String(g.id),
                  name: g.name,
                  count: cnt,
                  note: g.note,
                  autoAssigned: false
                };
              });
            });
            selectGuestForSeatAssignment(null);
            save();
            render();
            toast(`${g.name}様(${cnt}名)を分割された全${cnt}席へ本席確定しました`);
            promptExcessManualShopBlocksIfAny(curSlot);
            return;
          }
        }
        if (blk.actualLen === cnt) {
          const execConfirmExactShopBlock = () => {
            pushUndo(`${g.name}様(${cnt}名)を ● SEAT 枠へ本席確定`);
            removeGuest(g.id);
            blk.locs.forEach(loc => {
              curSlot.boats[loc.bIdx][loc.sk][loc.index] = {
                type: "ASSIGNED",
                guestId: String(g.id),
                name: g.name,
                count: cnt,
                note: g.note,
                autoAssigned: false
              };
            });
            selectGuestForSeatAssignment(null);
            save(); render();
            toast(`${g.name}様(${cnt}名)を本席確定しました`);
            promptExcessManualShopBlocksIfAny(curSlot);
          };
          if (blk.autoPlaced) {
            execConfirmExactShopBlock();
          } else {
            showCustomConfirm(`${blk.boatSummary} の「${blk.size}名枠」に ${g.name}様（${cnt}名）を本席確定しますか？`, execConfirmExactShopBlock);
          }
          return;
        }
      }
    }

    // 2. 複数人分の荷物グループ（bagGroupId あり）をタップし、席数がお客さんの人数と一致する場合は一括で本席確定する
    if (cur && cur.type === "BAG" && cur.bagGroupId && cnt >= 2) {
      const targetBagGroupId = String(cur.bagGroupId);
      const bagLocs = [];
      (curSlot.boats || []).forEach((bObj, bi) => {
        ["leftSeats", "rightSeats"].forEach(sKey => {
          (bObj[sKey] || []).forEach((cell, si) => {
            if (cell && cell.type === "BAG" && String(cell.bagGroupId) === targetBagGroupId) {
              bagLocs.push({ bIdx: bi, boatName: bObj.name, sk: sKey, index: si });
            }
          });
        });
      });

      if (bagLocs.length === cnt) {
        const boatNamesSummary = [...new Set(bagLocs.map(x => x.boatName))].join("・");
        const execConfirmExactBagGroup = () => {
          pushUndo(`${g.name}様(${cnt}名)を ${cnt}人分の荷物へ一括本席確定`);
          removeGuestFromSlot(curSlot, g.id);
          bagLocs.forEach(loc => {
            curSlot.boats[loc.bIdx][loc.sk][loc.index] = {
              type: "ASSIGNED",
              guestId: String(g.id),
              name: g.name,
              count: cnt,
              note: g.note,
              autoAssigned: false
            };
          });
          const autoCleaned = cleanupExcessShopBlocksInSlot(curSlot);
          let rebalRes = null;
          if (autoCleaned.length > 0 && countAutoPlacedShopBlocks(curSlot) > 0) {
            rebalRes = computeMultiShopPlacementOnSlot(curSlot);
          }
          selectGuestForSeatAssignment(null);
          save();
          render();
          const cleanedNote = autoCleaned.length > 0 ? `（不要になった${autoCleaned.join("・")}を自動解除）` : "";
          if (rebalRes && !rebalRes.ok) {
            toast(`${g.name}様(${cnt}名)を荷物の全${cnt}席へ一括確定しました${cleanedNote}（未配置：${rebalRes.unplacedSizes.join("・")}）`, "alert");
          } else {
            toast(`${g.name}様(${cnt}名)を ${boatNamesSummary} の荷物（全${cnt}席）へ一括確定しました${cleanedNote}`);
          }
          promptExcessManualShopBlocksIfAny(curSlot);
        };

        showCustomConfirm(
          `${boatNamesSummary} の「■ 荷物（${cnt}人分・全${cnt}席）」に ${g.name}様（${cnt}名）をまとめて本席確定しますか？`,
          execConfirmExactBagGroup
        );
        return;
      }
    }

    if (cnt > currentLen) {
      toast(`${g.name}様は${cnt}名のため片舷に入りきりません。「自由分割配置」に切り替えて左右に分けてください`); return;
    }

    // 連続した「■ 荷物」をタップした場合も先頭へずらさず、タップした席をそのまま起点にする

    let st = seatIdx;
    if (st + cnt > currentLen) st = Math.max(0, currentLen - cnt);

   const tappedManualShopDirectly = Boolean(cur && isShopSeat(cur) && cur.blockId && !cur.holderId && !cur.autoPlaced);

    // 「■ 荷物」または「手動の店取り枠」を直接タップした場合は上の空席へスライドせず、その位置にそのまま確定する
    if (!tappedBagDirectly && !tappedManualShopDirectly) {
      const hasObstacleInRange = (startPos) => {
        for (let i = startPos; i < startPos + cnt; i++) {
          const cell = curSlot.boats[bIdx][sk][i];
          if (!cell) continue;
          if (cell.type === "ASSIGNED") {
            if (String(cell.guestId) !== String(g.id)) return true;
            continue;
          }
          if (isMarkSeat(cell) && !cell.autoPlaced) return true;
        }
        return false;
      };
      if (hasObstacleInRange(st)) {
        for (let trySt = st - 1; trySt >= 0; trySt--) {
          if (!hasObstacleInRange(trySt)) {
            st = trySt;
            break;
          }
        }
      }
    }

   const ev = evalPlace(bIdx, sk, st, g);
    if (!ev.valid) {
      toast(`他の確定済みのお客様と重なるため配置できません。分ける場合は「自由分割配置」に切り替えてください`); return;
    }

    const targetCoords = [];
    for (let i = st; i < st + cnt; i++) targetCoords.push({ bIdx, sk, index: i });
    const hitManualBlocks = findOverlappingManualShopBlocks(curSlot, targetCoords);
    const hitAutoBlocks = findOverlappingAutoShopBlocks(curSlot, targetCoords);
    const hasAnyAutoBefore = countAutoPlacedShopBlocks(curSlot) > 0;
    const shouldRebalanceOnGroup = hitManualBlocks.length > 0 || hitAutoBlocks.length > 0 || hasAnyAutoBefore;

    const applyGroupPlacementToSlot = (slotObj) => {
      hitManualBlocks.forEach(blk => removeShopBlockById(slotObj, blk.blockId));
      hitAutoBlocks.forEach(blk => removeShopBlockById(slotObj, blk.blockId));
      removeGuestFromSlot(slotObj, g.id);
      const targetArr = slotObj.boats[bIdx][sk];
      for (let i = st; i < st + cnt; i++) {
        targetArr[i] = {
          type: "ASSIGNED",
          guestId: String(g.id),
          name: g.name,
          count: cnt,
          note: g.note,
          autoAssigned: false
        };
      }
    };

    const proceedAfterSimCheck = (simCheck) => {
      const execAssignGuestGroup = () => {
        const affectedBagGroups = new Map();
        for (let i = st; i < st + cnt; i++) {
          const prevCell = curSlot.boats[bIdx][sk][i];
          if (prevCell && prevCell.type === "BAG" && prevCell.bagGroupId) {
            affectedBagGroups.set(prevCell.bagGroupId, getBagGroupSize(prevCell));
          }
        }

        pushUndo(`${g.name}様の配置`);
        applyGroupPlacementToSlot(curSlot);

        const decreasedSummaries = [];
        affectedBagGroups.forEach((oldSize, grpId) => {
          if (oldSize > 1) {
            const newSize = recalculateBagGroupCount(curSlot, grpId);
            decreasedSummaries.push({ oldSize, newSize });
          }
        });

        const autoCleaned = cleanupExcessShopBlocksInSlot(curSlot);
        let rebalRes = null;
        if (simCheck.active && decreasedSummaries.length === 0 && simCheck.simBoats && simCheck.rebalRes && !simCheck.rebalRes.safetyAborted) {
          curSlot.boats = simCheck.simBoats;
          rebalRes = simCheck.rebalRes;
        } else if (simCheck.active || (autoCleaned.length > 0 && countAutoPlacedShopBlocks(curSlot) > 0)) {
          rebalRes = computeMultiShopPlacementOnSlot(curSlot);
        }
        selectGuestForSeatAssignment(null);
        save();
        render();
        const sameSurnameHit = findSameSurnameOnBoat(curSlot, bIdx, g);
        const sameSurnameNote = sameSurnameHit
          ? `（※注意：${sameSurnameHit.boatName}に同姓の「${sameSurnameHit.names.join("・")}様」がいます）`
          : "";
        const cleanedNote = autoCleaned.length > 0 ? `（不要になった${autoCleaned.join("・")}を自動解除）` : "";
        if (rebalRes && !rebalRes.ok) {
          toast(`${g.name}様(${cnt}名)を ${boat.name} ${sideLabel}${st + 1}番〜 に確定しました${cleanedNote}（未配置：${rebalRes.unplacedSizes.join("・")}）${sameSurnameNote}`, "alert");
        } else if (rebalRes && rebalRes.placedCount > 0) {
          toast(`${g.name}様(${cnt}名)を ${boat.name} ${sideLabel}${st + 1}番〜 に確定し、残りの複数枠を再配置しました${cleanedNote}${sameSurnameNote}`);
        } else if (decreasedSummaries.length > 0) {
          const s = decreasedSummaries[0];
          toast(s.newSize > 0
            ? `${g.name}様(${cnt}名)を確定し、残りの荷物を「${s.newSize}人分」に更新しました${cleanedNote}${sameSurnameNote}`
            : `${g.name}様(${cnt}名)を確定しました${cleanedNote}${sameSurnameNote}`);
        } else {
          toast(`${g.name}様(${cnt}名)を ${boat.name} ${sideLabel}${st + 1}番〜 に確定${cleanedNote}${sameSurnameNote}`);
        }
        decreasedSummaries.forEach(s => {
          checkAndPromptReassignAfterBagDecrease(curSlot, s.oldSize, s.newSize);
        });
        const bagWarnAfterGroup = checkBagExceedsUnarrivedGuests(curSlot);
        if (bagWarnAfterGroup) {
          const bd = document.getElementById("ymConfirmBackdrop");
          if (!bd || !bd.classList.contains("open")) {
            toast(`未到着の予約人数（残り${bagWarnAfterGroup.unarrivedGuests}名）より荷物（計${bagWarnAfterGroup.bagSeats}席）が多くなっています。\n不要になった荷物が残っていないか確認してください。`, "alert");
          }
        } else {
          promptExcessManualShopBlocksIfAny(curSlot);
        }
      };

      if (hitManualBlocks.length > 0) {
        const frameNames = hitManualBlocks.map(b => `${b.size}名枠`).join("・");
        const manualWarnMsg = simCheck.canRebalance
          ? `手動で確保していた「${frameNames}」と人数が合いません。\nこの場所に ${g.name}様(${cnt}名) を配置し、元の「${frameNames}」は他の空き席へ自動再配置してよろしいですか？`
          : `手動で確保していた「${frameNames}」と人数が合いません。\nさらに他に空き席がないため「${simCheck.unplacedSizes.join("・")}」が再配置できなくなりますが、このまま配置しますか？`;
        showCustomConfirm(manualWarnMsg, execAssignGuestGroup);
        return;
      }

      let bagCount = 0;
      let manualShopCount = 0;
      for (let i = st; i < st + cnt; i++) {
        const cell = curSlot.boats[bIdx][sk][i];
        if (!isMarkSeat(cell)) continue;
        if (cell.type === "BAG") bagCount++;
        else if (!cell.autoPlaced) manualShopCount++;
      }

      if (simCheck.active && !simCheck.canRebalance) {
        showCustomAlert("選択不可です。\n他の座席を選んでください。");
        return;
      }

      if (!ev.fits) {
        showCustomAlert("選択不可です。\n他の座席を選んでください。");
        return;
      }

      if (bagCount > 0 && manualShopCount === 0) {
        const bagLabel = cnt === 1
          ? `${boat.name} ${sideLabel}${st + 1}番の「■ 荷物」に ${g.name}様 をそのまま確定しますか？`
          : `${boat.name} ${sideLabel}${st + 1}番〜の「■ 荷物」を含む席に ${g.name}様(${cnt}名) をそのまま確定しますか？`;
        showCustomConfirm(bagLabel, execAssignGuestGroup);
        return;
      }

      if (bagCount + manualShopCount > 0) {
        showCustomConfirm(`この場所には「■ 荷物」または「● SEAT」が${bagCount + manualShopCount}席含まれています。上書きして ${g.name}様(${cnt}名) を配置しますか？`, execAssignGuestGroup);
        return;
      }

      execAssignGuestGroup();
    };

    if (shouldRebalanceOnGroup) {
      runWithCalcLoading(
        "配置を計算中…",
        () => {
          const sCopy = JSON.parse(JSON.stringify(curSlot));
          applyGroupPlacementToSlot(sCopy);
          cleanupExcessShopBlocksInSlot(sCopy);
          const r = computeMultiShopPlacementOnSlot(sCopy);
          return { active: true, canRebalance: r.ok, unplacedSizes: r.unplacedSizes, simBoats: sCopy.boats, rebalRes: r };
        },
        proceedAfterSimCheck
      );
      return;
    }

    proceedAfterSimCheck({ active: false, canRebalance: true, unplacedSizes: [], simBoats: null, rebalRes: null });
    return;
  }

  if (cur && cur.type === "ASSIGNED") {
    const assignedNow = countAssignedSeatsForGuest(cur.guestId);
    const gObj = getActiveGuests(curSlot).find(x => String(x.id) === String(cur.guestId));
    const isPartialSplit = !!(gObj && assignedNow > 0 && assignedNow < Number(gObj.count));
    state.selBagTarget = null;
    selectGuestForSeatAssignment(String(cur.guestId), { customSplitMode: isPartialSplit });
    render();
    return;
  }

  if (cur && isShopSeat(cur) && cur.blockId && !cur.holderId) {
    state.selBagTarget = null;
    state.selShopBlockId = String(cur.blockId);
    selectGuestForSeatAssignment(null);
    render();
    return;
  }

  if (cur && isShopSeat(cur) && cur.holderId) {
    const shopNow = countShopSeatsForGuest(cur.holderId);
    const gObj = getActiveGuests(curSlot).find(x => String(x.id) === String(cur.holderId));
    const totalCnt = gObj ? (Number(gObj.count) || 1) : (Number(cur.holderCount) || 1);
    const isPartialSplit = Boolean(gObj && shopNow > 0 && shopNow < totalCnt);
    state.selBagTarget = null;
    state.markMode = "SHOP";
    state.shopSlotSize = null;
    state.selShopBlockId = null;
    state.activeShopDraftBlockId = null;
    state.selId = String(cur.holderId);
    state.customSplitMode = isPartialSplit;
    render();
    return;
  }

  if (isMarkSeat(cur)) {
    if (cur.type === "BAG") {
      selectGuestForSeatAssignment(null);
      state.selShopBlockId = null;
      state.selBagTarget = {
        bIdx,
        sk,
        idx: seatIdx,
        groupId: cur.bagGroupId || null,
        size: getBagGroupSize(cur)
      };
      render();
      return;
    }

    const desc = formatMarkLabel(cur);
    showCustomConfirm(`${boat.name} ${sideLabel}${seatIdx + 1}番の「${desc}」を解除しますか？`, () => {
      pushUndo(`${desc}の解除`);
      curSlot.boats[bIdx][sk][seatIdx] = null;
      save(); render();
      toast(`${desc}を解除しました`);
    });
    return;
  }

  toast("下の「予約一覧」からお名前を選ぶか、「● SEAT」で人数枠を確保してください");
}

function formatBagSeatTextLabel(c) {
  const sz = getBagGroupSize(c);
  return sz > 1 ? `■ 荷物 (${sz}人分)` : "■ 荷物";
}

function formatMarkLabel(c) {
  if (!c) return "";
  if (c.type === "BAG") {
    return formatBagSeatTextLabel(c);
  }
  if (c.blockId && !c.holderName) {
    return `${c.blockSize || ""}名枠`;
  }
  return c.holderName ? (c.holderCount ? `${c.holderName}(${c.holderCount})` : `${c.holderName}`) : "● SEAT";
}

function removeGuestFromSlot(slot, id) {
  const targetId = String(id);
  (slot.boats || []).forEach(b => ["leftSeats", "rightSeats"].forEach(sk => {
    for (let i = 0; i < b[sk].length; i++) {
      if (b[sk][i] && b[sk][i].type === "ASSIGNED" && String(b[sk][i].guestId) === targetId) b[sk][i] = null;
    }
  }));
}
function removeGuest(id) { removeGuestFromSlot(getCur(), id); }

function getFullyPlacedIds() {
  const cur = getCur(), ids = new Set();
  getActiveGuests(cur).forEach(g => {
    const cnt = getBoardGuestCount(g);
    if (cnt !== null && countAssignedSeatsForGuest(g.id) >= cnt) ids.add(String(g.id));
  });
  return ids;
}

function getGuestAssignedBoats(guestId) {
  const cur = getCur(), targetId = String(guestId), names = [];
  sortBoatsByStandardOrder(cur.boats).forEach(b => {
    const found = b.leftSeats.some(c => c && c.type === "ASSIGNED" && String(c.guestId) === targetId)
      || b.rightSeats.some(c => c && c.type === "ASSIGNED" && String(c.guestId) === targetId);
    if (found) names.push(b.name.replace("船", ""));
  });
  return names.join("・");
}

function changeCap(bIdx, side, d) {
  const cur = getCur(), b = cur.boats[bIdx], k = side === "left" ? "leftCap" : "rightCap", sk = side === "left" ? "leftSeats" : "rightSeats";
  const sideLabel = side === "left" ? "左舷" : "右舷";
  const nxt = Number(b[k]) + d;
  if (nxt < 0 || nxt > 15) return;
  if (nxt === 0) {
    const otherCap = side === "left" ? (Number(b.rightCap) || 0) : (Number(b.leftCap) || 0);
    if (otherCap <= 0) { toast("左右の両方を0にはできません"); return; }
  }
  if (d < 0) {
    const shrinkRes = shrinkSeatsPreservingOccupied(b[sk], nxt);
    if (!shrinkRes.ok) {
      toast(`${b.name} ${sideLabel}には確定済み・● SEAT・荷物が${shrinkRes.occupiedCount}席入っているため減らせません`);
      return;
    }
    pushUndo(`${b.name}の人数変更`);
    b[k] = nxt;
    b[sk] = shrinkRes.seats;
    save(); render();
    return;
  }
  pushUndo(`${b.name}の人数変更`);
  b[k] = nxt;
  while (b[sk].length < nxt) b[sk].push(null);
  save(); render();
}

function swapCaps(bIdx) {
  const cur = getCur(), b = cur.boats[bIdx];
  const nextLeftCap = Number(b.rightCap);
  const nextRightCap = Number(b.leftCap);
  const leftRes = shrinkSeatsPreservingOccupied(b.leftSeats, nextLeftCap);
  const rightRes = shrinkSeatsPreservingOccupied(b.rightSeats, nextRightCap);
  if (!leftRes.ok || !rightRes.ok) {
    toast("確定済み・● SEAT・荷物の席数が移動先の定員を超えるため入れ替えできません");
    return;
  }
  pushUndo(`${b.name}の左右入替`);
  b.leftCap = nextLeftCap;
  b.rightCap = nextRightCap;
  b.leftSeats = leftRes.seats;
  b.rightSeats = rightRes.seats;
  save(); render(); toast("左右の定員を入れ替えました");
}

function blkTitle(blk) {
  return `${blk.size}名枠`;
}

function renderSideSeatsColumn(bi, sk, seatsArr, tot, hl) {
  const editMode = Boolean(state.seatEditMode);
  if (!editMode) {
    return seatsArr.map((c, i) => seatBtnHtml(bi, sk, seatsArr, c, i, tot, hl[`${bi}-${sk}-${i}`])).join("");
  }
  let html = "";
  seatsArr.forEach((c, i) => {
    const posNum = i + 1;
    html += `<div class="seat-slot-edit-bar"><button type="button" class="seat-slot-edit-btn add" onclick="insertSeatAt(${bi},'${sk}',${i})">+ ${posNum}番に追加</button><button type="button" class="seat-slot-edit-btn del" onclick="deleteSeatAt(${bi},'${sk}',${i})">× ${posNum}番を削除</button></div>`;
    html += seatBtnHtml(bi, sk, seatsArr, c, i, tot, hl[`${bi}-${sk}-${i}`]);
  });
  const tailNum = seatsArr.length + 1;
  html += `<div class="seat-slot-tail-add-bar"><button type="button" class="seat-slot-tail-add-btn" onclick="insertSeatAt(${bi},'${sk}',${seatsArr.length})">+ ${tailNum}番に追加</button></div>`;
  return html;
}

function miniBtnHtml(bi, sk, seatsArr, c, i, h) {
  if (state.menuCollapsed) {
    const privPos = `${i + 1}`;
    const seatKeyAttr = `data-seat-key="ov-${bi}-${sk}-${i}"`;
    if (!isSelectableInPrivacyMode(c)) {
      return `<button type="button" class="seat priv-closed" ${seatKeyAttr} onclick="onSeatClickWrapper(${bi},'${sk}',${i})">${privacyFullCrossSvgHtml()}<div class="s-pos" style="position:relative;z-index:2;">${privPos}</div></button>`;
    }
    if (c && c.type === "BAG") {
      let cls = "seat priv-bag";
      if (h) cls += " " + h;
      return `<button type="button" class="${cls}" ${seatKeyAttr} onclick="onSeatClickWrapper(${bi},'${sk}',${i})"><div class="s-pos">${privPos}</div>${formatBagSeatLabel(c)}</button>`;
    }
    const brk = getGroupBracketInfo(seatsArr, i, sk);
    const brkCls = brk ? ` ${brk.cls}` : "";
    const brkHtml = brk ? `<span class="grp-corner-line" aria-hidden="true"></span>` : "";

    if (isShopSeat(c) && !c.holderId) {
      const isAuto = isAutoPlacedShopSeat(c);
      const seq = getSeatSequenceInfo(seatsArr, i);
      const szLabel = (seq && seq.label) ? seq.label : `${c.blockSize || ""}名`;
      const sym = isAuto ? "○" : "●";
      let cls = `seat ${isAuto ? "priv-auto-slot" : "priv-manual-slot"}${brkCls}`;
      if (h) cls += " " + h;
      return `<button type="button" class="${cls}" ${seatKeyAttr} onclick="onSeatClickWrapper(${bi},'${sk}',${i})">${brkHtml}<div class="s-pos">${privPos}</div><div class="priv-slot-center-wrap"><span class="priv-slot-sym">${sym}</span><span class="priv-slot-cnt">${szLabel}</span></div></button>`;
    }
    let cls = `seat priv-open${brkCls}`;
    if (h) cls += " " + h;
    return `<button type="button" class="${cls}" ${seatKeyAttr} onclick="onSeatClickWrapper(${bi},'${sk}',${i})">${brkHtml}<div class="s-pos">${privPos}</div><div class="priv-open-circle">○</div></button>`;
  }  
 const brk = getGroupBracketInfo(seatsArr, i, sk);
  let cls = "mini-seat", txt = "空";
  if (brk) cls += ` ${brk.cls}`;
  if (isCellCurrentlySelected(bi, sk, i, c)) cls += " ym-is-selected";
  else if (isBagPeerSelected(bi, sk, i, c)) cls += " ym-is-bag-peer";
  if (c) {
    if (c.type === "BAG") {
      cls += " bag";
      txt = formatBagSeatLabel(c);
    } else if (c.type === "SHOP" || c.type === "HOLD") {
      cls += " shop";
      if (isAutoPlacedShopSeat(c)) cls += " is-auto-shop";
      if (isShopCellInSelectedBlock(c, state.selShopBlockId)) cls += " slot-selected";
      const dotMark = isAutoPlacedShopSeat(c) ? "○" : "●";
      const seq = getSeatSequenceInfo(seatsArr, i);
      if (seq && seq.groupLen >= 2) {
        if (seq.posInGroup >= 2) cls += " is-cont";
        const baseSeqLabel = c.holderName ? c.holderName : seq.label;
        txt = `<span class="m-shop-line"><span class="shop-dot-mark" style="margin-right:3px;">${dotMark}</span><span>${baseSeqLabel} (${seq.posInGroup}/${seq.groupLen})</span></span>`;
      } else if (c.holderName) {
        const label = c.holderCount ? `${c.holderName}(${c.holderCount})` : `${c.holderName}`;
        txt = `<span class="m-shop-line"><span class="shop-dot-mark" style="margin-right:4px;">${dotMark}</span><span>${label}</span></span>`;
      } else if (c.blockId) {
        const displaySize = (c.splitTotalSize && Number(c.splitTotalSize) > Number(c.blockSize || 0)) ? c.splitTotalSize : (c.blockSize || "");
        txt = `<span class="m-shop-line"><span class="shop-dot-mark" style="margin-right:4px;">${dotMark}</span><span>${displaySize}名</span></span>`;
      } else {
        txt = `<span class="m-shop-line"><span class="shop-dot-mark" style="margin-right:4px;">${dotMark}</span><span>SEAT</span></span>`;
      }
    } else {
      cls += " assigned";
      if (c.autoAssigned) cls += " auto-assigned";
      txt = formatAssignedGuestLabel(seatsArr, c, i);
    }
  } else if (h) {
    cls += " " + h;
    if (h === "fit-shop-ok") txt = "+ 確保OK";
    else txt = h === "fit-ok" ? "+ 案内OK" : "並び不可";
  }
  const brkHtml = brk ? `<span class="grp-corner-line" aria-hidden="true"></span>` : "";
  const isPureEmpty = !c && !h;
  return `<button type="button" class="${cls}" data-seat-key="ov-${bi}-${sk}-${i}" onpointerdown="startSeatPress(${bi},'${sk}',${i})" onpointerup="cancelSeatPress()" onpointerleave="cancelSeatPress()" onpointercancel="cancelSeatPress()" onclick="onSeatClickWrapper(${bi},'${sk}',${i})">${brkHtml}<span class="mini-seat-num">${i + 1}</span><span class="${isPureEmpty ? "mini-empty-label" : ""}" style="flex:1;text-align:center;word-break:break-word;line-height:1.2;">${txt}</span></button>`;
}

function seatBtnHtml(bi, sk, seatsArr, c, i, tot, h) {
  const pos = `${i + 1}`;

  if (state.menuCollapsed) {
    const privPos = `${i + 1}`;
    const seatKeyAttr = `data-seat-key="sg-${bi}-${sk}-${i}"`;
    if (!isSelectableInPrivacyMode(c)) {
      return `<button type="button" class="seat priv-closed" ${seatKeyAttr} onclick="onSeatClickWrapper(${bi},'${sk}',${i})">${privacyFullCrossSvgHtml()}<div class="s-pos" style="position:relative;z-index:2;">${privPos}</div></button>`;
    }
    if (c && c.type === "BAG") {
      let cls = "seat priv-bag";
      if (h) cls += " " + h;
      return `<button type="button" class="${cls}" ${seatKeyAttr} onclick="onSeatClickWrapper(${bi},'${sk}',${i})"><div class="s-pos">${privPos}</div>${formatBagSeatLabel(c)}</button>`;
    }
    const brk = getGroupBracketInfo(seatsArr, i, sk);
    const brkCls = brk ? ` ${brk.cls}` : "";
    const brkHtml = brk ? `<span class="grp-corner-line" aria-hidden="true"></span>` : "";

    if (isShopSeat(c) && !c.holderId) {
      const isAuto = isAutoPlacedShopSeat(c);
      const seq = getSeatSequenceInfo(seatsArr, i);
      const szLabel = (seq && seq.label) ? seq.label : `${c.blockSize || ""}名`;
      const sym = isAuto ? "○" : "●";
      let cls = `seat ${isAuto ? "priv-auto-slot" : "priv-manual-slot"}${brkCls}`;
      if (h) cls += " " + h;
      return `<button type="button" class="${cls}" ${seatKeyAttr} onclick="onSeatClickWrapper(${bi},'${sk}',${i})">${brkHtml}<div class="s-pos">${privPos}</div><div class="priv-slot-center-wrap"><span class="priv-slot-sym">${sym}</span><span class="priv-slot-cnt">${szLabel}</span></div></button>`;
    }
    let cls = `seat priv-open${brkCls}`;
    if (h) cls += " " + h;
    return `<button type="button" class="${cls}" ${seatKeyAttr} onclick="onSeatClickWrapper(${bi},'${sk}',${i})">${brkHtml}<div class="s-pos">${privPos}</div><div class="priv-open-circle">○</div></button>`;
  }
  const brk = getGroupBracketInfo(seatsArr, i, sk);
  let cls = "seat", body = `<div class="s-main-col"><div class="s-name s-empty">空席</div></div>`;
  if (brk) cls += ` ${brk.cls}`;
  if (isCellCurrentlySelected(bi, sk, i, c)) cls += " ym-is-selected";
  else if (isBagPeerSelected(bi, sk, i, c)) cls += " ym-is-bag-peer";
  if (state.seatSwapMode && state.swapSource && state.swapSource.bIdx === bi && state.swapSource.sk === sk && state.swapSource.idx === i) {
    cls += " swap-selected";
  }
  if (c) {
    if (c.type === "BAG") {
      cls += " bag";
      body = `<div class="s-main-col"><div class="s-name" style="color:var(--bag-tx);">${formatBagSeatLabel(c)}</div></div>`;
    } else if (c.type === "SHOP" || c.type === "HOLD") {
      cls += " shop";
      if (isAutoPlacedShopSeat(c)) cls += " is-auto-shop";
      if (isShopCellInSelectedBlock(c, state.selShopBlockId)) cls += " slot-selected";
      const dotMark = isAutoPlacedShopSeat(c) ? "○" : "●";
      const seq = getSeatSequenceInfo(seatsArr, i);
      if (seq && seq.groupLen >= 2) {
        if (seq.posInGroup >= 2) cls += " is-cont";
        const baseSeqLabel = c.holderName ? c.holderName : seq.label;
        body = `<div class="s-shop-line"><span class="shop-dot-mark" style="margin-right:3px;">${dotMark}</span><span>${baseSeqLabel} (${seq.posInGroup}/${seq.groupLen})</span></div>`;
      } else if (c.holderName) {
        const label = c.holderCount ? `${c.holderName}(${c.holderCount})` : `${c.holderName}`;
        body = `<div class="s-shop-line"><span class="shop-dot-mark" style="margin-right:6px;">${dotMark}</span><span>${label}</span></div>`;
      } else if (c.blockId) {
        const displaySize = (c.splitTotalSize && Number(c.splitTotalSize) > Number(c.blockSize || 0)) ? c.splitTotalSize : (c.blockSize || "");
        body = `<div class="s-shop-line"><span class="shop-dot-mark" style="margin-right:6px;">${dotMark}</span><span>${displaySize}名</span></div>`;
      } else {
        body = `<div class="s-shop-line"><span class="shop-dot-mark" style="margin-right:6px;">${dotMark}</span><span>SEAT</span></div>`;
      }
   } else {
      cls += " assigned";
      if (c.autoAssigned) cls += " auto-assigned";
      const guestLabel = formatAssignedGuestLabel(seatsArr, c, i);
      body = `<div class="s-main-col"><div class="s-name">${guestLabel}</div></div>`;
    }
  } else if (h) {
    cls += " " + h;
    if (h === "fit-shop-ok") {
      body = `<div class="s-main-col"><div class="s-name" style="color:#6ee7b7;font-size:17px;">+ 確保OK</div></div>`;
    } else {
      body = h === "fit-ok" ? `<div class="s-main-col"><div class="s-name" style="color:#6ee7b7;font-size:17px;">+ 案内OK</div></div>` : `<div class="s-main-col"><div class="s-warn-msg">この配置だと後続グループが並んで座れません</div></div>`;
    }
  }
  const brkHtml = brk ? `<span class="grp-corner-line" aria-hidden="true"></span>` : "";
  return `<button type="button" class="${cls}" data-seat-key="sg-${bi}-${sk}-${i}" onpointerdown="startSeatPress(${bi},'${sk}',${i})" onpointerup="cancelSeatPress()" onpointerleave="cancelSeatPress()" onpointercancel="cancelSeatPress()" onclick="onSeatClickWrapper(${bi},'${sk}',${i})">${brkHtml}<div class="s-pos">${pos}</div>${body}</button>`;
}

// 全体表示・個別表示・中身の種類を問わず、枠からはみ出る1マスだけを自動検出して「①一番左に詰める → ②フォントサイズ自動縮小」を行う
function fitOverflowingSeatCells(container) {
  const root = container || (typeof document !== "undefined" ? document.getElementById("main") : null);
  if (!root || state.menuCollapsed) return;
  const cells = root.querySelectorAll(".seat, .mini-seat");
  cells.forEach(cell => {
    if (cell.classList.contains("priv-closed") || cell.classList.contains("priv-open")) return;
    const isMini = cell.classList.contains("mini-seat");
    const target = cell.querySelector(".s-shop-line, .s-name, .m-shop-line") || (isMini ? cell.querySelector("span:last-child") : null);
    if (!target) return;

    const textContent = (target.textContent || "").trim();
    if (!textContent || textContent === "空" || textContent === "空席") return;

    // 前回の縮小スタイルがあれば一旦リセットして素の状態で判定する
    cell.classList.remove("is-overflow-left");
    target.style.removeProperty("font-size");

    // 箱(span/div)全体の幅ではなく、実際の文字(テキストノード)だけの実測幅と右端を測る
    const getActualTextRight = () => {
      try {
        const range = document.createRange();
        range.selectNodeContents(target);
        const rects = range.getClientRects();
        if (rects && rects.length > 0) {
          let maxRight = 0;
          for (let r = 0; r < rects.length; r++) {
            if (rects[r].width > 0 && rects[r].right > maxRight) {
              maxRight = rects[r].right;
            }
          }
          if (maxRight > 0) return maxRight;
        }
      } catch (e) {}
      return 0;
    };

    const isOverflowing = () => {
      const cellRect = cell.getBoundingClientRect();
      if (!cellRect.width) return false;
      const rightMargin = isMini ? 5 : 4;
      const rightLimit = cellRect.right - rightMargin;
      const actualTextRight = getActualTextRight();
      if (actualTextRight > 0) {
        return actualTextRight > rightLimit;
      }
      return target.scrollWidth > Math.ceil(target.clientWidth) + 1;
    };

    // はみ出ていない通常のマスは一切変更しない
    if (!isOverflowing()) return;

    // ステップ①：まずその1マスだけ席番号のすぐ右隣まで一番左に詰める
    cell.classList.add("is-overflow-left");

// ステップ②：一番左に詰めてもまだ枠からはみ出る場合のみ、その1マスだけフォントサイズを0.5pxずつ縮小する
    if (isOverflowing()) {
      const isExpandedMini = isMini && Boolean(cell.closest(".normal-fit-8"));
      let currentSize = parseFloat(window.getComputedStyle(target).fontSize) || ((isMini && !isExpandedMini) ? 17.5 : 21);
      const minSize = (isMini && !isExpandedMini) ? 11.5 : 13.5;
      while (isOverflowing() && currentSize > minSize) {
        currentSize = Math.round((currentSize - 0.5) * 10) / 10;
        target.style.setProperty("font-size", `${currentSize}px`, "important");
      }
    }
  });
}
if (typeof window !== "undefined" && !window._seatFitHooksInstalled) {
  window._seatFitHooksInstalled = true;
  let lastViewportWidth = window.innerWidth;
  window.addEventListener("load", () => fitOverflowingSeatCells());
  window.addEventListener("resize", () => {
    const activeEl = document.activeElement;
    const isInputFocused = activeEl && (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA" || activeEl.isContentEditable);
    const currentWidth = window.innerWidth;
    if (isInputFocused || currentWidth === lastViewportWidth) {
      return;
    }
    lastViewportWidth = currentWidth;
    if (typeof render === "function") render();
  });
  if (typeof document !== "undefined" && document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => fitOverflowingSeatCells()).catch(() => {});
  }
}

let _privacyAnchorInfo = null;
let _isPrivacyToggling = false;
function findVisibleSeatAnchor() {
  const root = document.getElementById("seatsArea");
  if (!root) return null;
  const fixedBanner = document.getElementById("bagFixedTopBanner") || document.getElementById("selFixedTopBanner");
  const topGuard = fixedBanner ? (fixedBanner.getBoundingClientRect().bottom + 8) : 16;
  const bottomGuard = window.innerHeight - 76;
  const btns = root.querySelectorAll("button[data-seat-key]");
  let best = null;
  let bestScore = Infinity;

  btns.forEach((btn) => {
    const r = btn.getBoundingClientRect();
    if (r.height <= 0 || r.bottom <= topGuard || r.top >= bottomGuard) return;
    const key = btn.dataset.seatKey;
    const visibleTop = Math.max(r.top, topGuard);
    const score = Math.abs(visibleTop - (topGuard + 40));
    if (score < bestScore) {
      bestScore = score;
      best = { key, top: r.top, scrollY: window.scrollY };
    }
  });

  if (best) return best;
  const frame = root.querySelector(".single-boat-frame, .ov-card") || root;
  const fr = frame.getBoundingClientRect();
  return { key: null, top: fr.top, scrollY: window.scrollY };
}

function capturePrivacySnapshot() {
  _privacyAnchorInfo = findVisibleSeatAnchor();
  _isPrivacyToggling = true;
}

function restorePrivacySnapshotOnReEnable() {
  _privacyAnchorInfo = findVisibleSeatAnchor();
  _isPrivacyToggling = true;
}
function render() {

  if (state.menuCollapsed && (state.markMode === "SHOP" || state.shopSlotSize || state.selShopBlockId || state.activeShopDraftBlockId)) {
    resetShopModeState();
  }
  
    if (state.selId && !state.markMode) {
    const curSlotCheck = getCur();
    const selGuestCheck = getActiveGuests(curSlotCheck).find(x => String(x.id) === String(state.selId));
    if (!selGuestCheck) {
      state.selId = null;
      state.customSplitMode = false;
    }
  }

  const prevSeatsAnchor = document.getElementById("seatsArea");
  const prevSeatsTop = prevSeatsAnchor ? prevSeatsAnchor.getBoundingClientRect().top : null;
  const prevScrollY = window.scrollY;

  applyBoatBodyTheme();
  renderFishTabsBar();

  const cur = getCur(), topBars = document.getElementById("topBars"), bottomGuestBar = document.getElementById("quickGuestBar"), main = document.getElementById("main");
  const staffHeaderBtns = document.getElementById("staffHeaderBtns");
  const headerDateSlot = document.getElementById("headerDateSlot");
  if (headerDateSlot) {
    headerDateSlot.innerHTML = buildCompactDatePickerHtml();
  }
  staffHeaderBtns.style.setProperty("display", state.menuCollapsed ? "none" : "flex", "important");
  const setupBtnEl = staffHeaderBtns.querySelector('button[onclick*="setupModal"]');
  if (setupBtnEl && !setupBtnEl.dataset.styledGear) {
    setupBtnEl.dataset.styledGear = "1";
    setupBtnEl.textContent = "⚙ 設定";
  }

  const undoBtn = document.getElementById("undoBtn");
  const canHist = cur.step === "verify" || cur.step === "seats";
  undoBtn.disabled = !canHist || undoStack.length === 0;
  undoBtn.textContent = (canHist && undoStack.length > 0) ? `↩ 戻る(${undoStack.length})` : "↩ 戻る";

  const redoBtn = document.getElementById("redoBtn");
  redoBtn.disabled = !canHist || redoStack.length === 0;
  redoBtn.textContent = (canHist && redoStack.length > 0) ? `↪ 進む(${redoStack.length})` : "↪ 進む";

  if (cur.step === "verify") {
    topBars.style.display = "none";
    bottomGuestBar.style.display = "none";
    syncBagFixedTopBanner();
    syncSelectionFixedTopBanner();
    if (!state.ocrLoaded && cur.guests.length === 0) {
      main.innerHTML = `<div class="step-card"><div class="step-badge">ステップ 1 / 2：予約表の読込</div><div class="empty-ocr-box"><div class="empty-ocr-msg">予約表を読み込んでください</div><div class="empty-ocr-sub" style="font-size:16.5px;line-height:1.6;font-weight:400;">手書きの予約表を撮影・選択すると、書かれている釣り物（カワハギ・アジ・アマダイ等、「皮」一文字はカワハギ）と人数・名前・下の記号（C1/T/BY/JK等）をAIが自動で振り分けます。</div><button type="button" class="primary" style="width:100%; padding:15px; font-size:18px; font-weight:400;" onclick="openModal('ocrModal')">予約表の画像から追加する</button></div><button type="button" style="width:100%; padding:13px; font-size:17px; font-weight:400;" onclick="openAddModalForFish('${cur.fish}')">＋ 写真を使わず手入力で1組ずつ追加する</button></div>`;
      return;
    }

    const activeGuests = getActiveGuests(cur);
    const totCnt = activeGuests.reduce((a, g) => a + (getBoardGuestCount(g) || 0), 0);
    const unconfirmedGuests = activeGuests.filter(g => isBoardGuestNameUnknown(g) || isBoardGuestCountUnknown(g));
    const hasUnconfirmed = unconfirmedGuests.length > 0;
    const writtenNum = (cur.ocrWrittenTotal !== null && cur.ocrWrittenTotal !== undefined && cur.ocrWrittenTotal !== "" && !isNaN(Number(cur.ocrWrittenTotal))) ? Number(cur.ocrWrittenTotal) : null;
    const writtenInfo = writtenNum !== null ? `（予約表の記載合計：${writtenNum}名）` : "";
    const isMismatch = writtenNum !== null && writtenNum !== totCnt;
    const diffNum = isMismatch ? (totCnt - writtenNum) : 0;

    const unconfirmedBannerHtml = hasUnconfirmed
      ? `<div style="margin:10px 0 6px; padding:11px 13px; border-radius:10px; background:rgba(239,68,68,0.22); border:1.5px solid rgba(248,113,113,0.85); color:#fecaca; font-size:16px; font-weight:400; line-height:1.55;">⚠ 名前または人数が未確定の予約が ${unconfirmedGuests.length}件 あります。赤枠の行をタップして入力してください。</div>`
      : "";

    const mismatchBannerHtml = isMismatch
      ? `<div style="margin:10px 0 6px; padding:11px 13px; border-radius:10px; background:rgba(239,68,68,0.18); border:1px solid rgba(248,113,113,0.72); color:#fecaca; font-size:16px; font-weight:400; line-height:1.55;">⚠ 紙の記載合計（${writtenNum}名）と計算合計（${totCnt}名）が ${Math.abs(diffNum)}名 異なります（${diffNum > 0 ? `+${diffNum}` : diffNum}名）。計算合計を基準に確認・配船します。</div>`
      : "";

    const isUnknownFish = cur.fish === "不明" || cur.fish === "乗合";
    const hasOrigImg = Boolean(lastOcrImageDataUrl || state.ocrImage);
    const splitMemoArr = (cur && Array.isArray(cur.ocrBoatSplits))
      ? cur.ocrBoatSplits.map(n => Number(n)).filter(n => Number.isInteger(n) && n >= 1)
      : [];
    const splitEditBtnHtml = splitMemoArr.length >= 2
      ? `<button type="button" onclick="openBoatSplitsEditModal()" style="padding:3px 10px; border-radius:999px; font-size:14.5px; font-weight:400; background:rgba(56,189,248,0.16); color:#bae6fd; border:1px solid rgba(56,189,248,0.65); white-space:nowrap;">${splitMemoArr.length}隻：${splitMemoArr.join("・")} ✎</button>`
      : `<button type="button" onclick="openBoatSplitsEditModal()" style="padding:3px 10px; border-radius:999px; font-size:13.5px; font-weight:400; background:rgba(56,189,248,0.08); color:#93c5fd; border:1px dashed rgba(147,197,253,0.6); white-space:nowrap;">＋ 複数隻メモ</button>`;
    main.innerHTML = `<div class="step-card"><div class="step-badge">ステップ 1 / 2：予約データの確認【${cur.fish}】</div><div class="w-title">予約確認・修正</div><div class="w-sub" style="font-size:16.5px;line-height:1.6;font-weight:400;">出船日・釣り物名・人数を確認し、修正や未確定がある行はタップまたは「編集」から入力してください。</div><div class="verify-summary" style="align-items:flex-start;"><div class="verify-summary-main"><div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;"><button type="button" class="verify-fish-edit-btn ${isUnknownFish ? 'is-unknown' : ''}" onclick="openRenameFishModal('${cur.fish}')"><span>${cur.fish}</span><span class="verify-fish-edit-tag">釣り物編集</span></button>${buildCompactDatePickerHtml()}</div><div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; font-size:16px; color:#93c5fd; font-weight:400; margin-bottom:2px;"><span>計算合計 ${writtenInfo}</span>${splitEditBtnHtml}</div><div style="font-size:25px; font-weight:400; color:#fff;">${totCnt} 名 <span style="font-size:18px; color:var(--sub);">（${activeGuests.length} 組）</span></div></div><div style="display:flex; flex-direction:column; align-items:flex-end; gap:8px; flex-shrink:0;"><button type="button" class="warning" onclick="openOrigImage()" style="padding:8px 14px; font-size:16px; font-weight:400; opacity:${hasOrigImg ? '1' : '0.45'};">元画像</button><button type="button" onclick="openAddModalForFish('${cur.fish}')">＋ 1組追加</button></div></div>${unconfirmedBannerHtml}${mismatchBannerHtml}${cur.guests.map(g => {
      const isC = isGuestCancelled(g);
      const isUnknownName = !isC && isBoardGuestNameUnknown(g);
      const isUnknownCnt = !isC && isBoardGuestCountUnknown(g);
      const isUnconfirmed = isUnknownName || isUnknownCnt;
      const cntVal = getBoardGuestCount(g);
      const cntText = isUnknownCnt ? "?名" : `${cntVal || 1}名`;
      const displayName = isUnknownName ? "名前未確認" : g.name;
      const tagsHtml = renderVerifyTagsHtml(g);
      const rowCls = `verify-row ${isUnconfirmed ? "is-unconfirmed" : ""}`;
      const rowStyle = isC ? "border-color:#b91c1c; background:#1c1014;" : "";
      const badgeBg = isC
        ? "rgba(185,28,28,0.28)"
        : (isUnknownCnt ? "rgba(239,68,68,0.3)" : ((cntVal || 1) >= 2 ? "rgba(59,130,246,0.28)" : "rgba(148,163,184,0.2)"));
      const badgeColor = isC ? "#fca5a5" : (isUnknownCnt ? "#fecaca" : ((cntVal || 1) >= 2 ? "#93c5fd" : "#e2e8f0"));
      const badgeBorder = isUnknownCnt ? "border:1px solid rgba(248,113,113,0.85);" : "";
      const confirmTag = isUnconfirmed
        ? `<span class="unconfirmed-badge">${[isUnknownName ? "名前要確認" : "", isUnknownCnt ? "人数要確認" : ""].filter(Boolean).join("・")}</span>`
        : "";
      return `<div class="${rowCls}" style="${rowStyle}"><div class="verify-info" onclick="openEdit('${g.id}')"><div class="verify-name" style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; ${isC ? 'text-decoration:line-through; color:#fca5a5;' : (isUnknownName ? 'color:#fecaca;' : '')}"><span>${displayName}</span><span style="display:inline-block; padding:2px 8px; border-radius:999px; font-size:15px; font-weight:400; background:${badgeBg}; color:${badgeColor}; ${badgeBorder}">${cntText}</span>${confirmTag}</div>${isC ? `<div class="verify-note" style="color:#fca5a5; font-size:15px; font-weight:400;">✕ キャンセル済</div>` : (tagsHtml ? `<div class="verify-note" style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-top:4px;">${tagsHtml}</div>` : `<div style="font-size:15px; font-weight:400; color:var(--sub); margin-top:2px;">メモ・記号なし</div>`)}</div><div class="verify-ctrl"><button type="button" style="padding:8px 14px; font-size:16px; font-weight:400; ${isUnconfirmed ? 'border-color:#ef4444; color:#fecaca;' : ''}" onclick="openEdit('${g.id}')">${isUnconfirmed ? "入力" : "編集"}</button></div></div>`;
    }).join("")}<button type="button" class="success" style="width:100%; padding:15px; font-size:19px; font-weight:400; margin-top:12px;" ${hasUnconfirmed ? "disabled" : ""} onclick="confirmVerifiedGuests()">${hasUnconfirmed ? `未確定の ${unconfirmedGuests.length}件 を入力してから次へ` : `「${cur.fish}」（計${totCnt}名）を確定して船を選ぶ ▶`}</button></div>`;
    return;
  }

  if (cur.step === "boats") {
    topBars.style.display = "none";
    bottomGuestBar.style.display = "none";
    syncBagFixedTopBanner();
    syncSelectionFixedTopBanner();
    const totalCap = draftBoats.reduce((a, b) => a + (Number(b.leftCap) || 0) + (Number(b.rightCap) || 0), 0);
    const totalGuests = getActiveGuests(cur).reduce((a, g) => a + (getBoardGuestCount(g) || 0), 0), diff = totalCap - totalGuests;
    const splitSuffix = formatOcrBoatSplitSuffix(cur);

    let matchClass = "match-box", matchText = `「${cur.fish}」予約 ${totalGuests}名${splitSuffix} ／ 入力済み ${totalCap}席`;
    if (draftBoats.length === 0) matchText = `「${cur.fish}」予約 ${totalGuests}名${splitSuffix} ／ 出船する船を選択してください`;
    else if (totalGuests > 0) {
      if (diff === 0) { matchClass += " ok"; matchText = `ぴったり一致：${cur.fish} ${totalGuests}名${splitSuffix} ＝ 入力席数 ${totalCap}席`; }
      else if (diff > 0) { matchClass += " ok"; matchText = `予約 ${totalGuests}名${splitSuffix} ／ 入力 ${totalCap}席（調整用 ${diff}席）`; }
      else { matchClass += " warn"; matchText = `予約 ${totalGuests}名${splitSuffix} ／ 入力済み ${totalCap}席（あと${Math.abs(diff)}席）`; }
    }

    const otherFishBoatMap = new Map();
    state.fishList.forEach(f => {
      if (f === state.activeFish) return;
      const fd = state.fishData[f];
      if (fd && fd.boats) fd.boats.forEach(b => otherFishBoatMap.set(b.name, f));
    });

    const canStart = draftBoats.length > 0 && draftBoats.every(b => ((Number(b.leftCap) || 0) + (Number(b.rightCap) || 0)) > 0);
    const hasOrigImg = Boolean(lastOcrImageDataUrl || state.ocrImage);
    const origImgGridBtnHtml = `<button type="button" class="b-pick warning" style="opacity:${hasOrigImg ? '1' : '0.45'}; font-weight:400;" onclick="openOrigImage()"><span>予約票</span></button>`;

    main.innerHTML = `<form autocomplete="off" onsubmit="return false;"><div class="step-card"><div class="step-badge">ステップ 2 / 2：配船と人数指定【${cur.fish}】</div><div class="w-title">「${cur.fish}」に出船する船を指定</div><div class="w-sub" style="font-size:16.5px;line-height:1.6;font-weight:400;">出船する船をタップして選び、各船の左舷・右舷の人数を入力してください（0も入力でき、片舷寄せにできます）。</div><div class="boat-grid">${BOAT_LIST.map((n, idx) => { const on = draftBoats.some(b => b.name === n), usedBy = otherFishBoatMap.get(n); const btnHtml = `<button type="button" class="b-pick ${on ? 'on' : (usedBy ? 'in-other-fish' : '')}" onclick="toggleDraftBoat('${n}')"><span>${n}</span>${usedBy ? `<span class="b-pick-used">${usedBy}で使用中</span>` : ""}</button>`; return idx === 1 ? (btnHtml + origImgGridBtnHtml) : btnHtml; }).join("")}</div>${draftBoats.length === 0 ? `<div style="text-align:center; padding:18px 12px; font-size:16.5px; font-weight:400; line-height:1.55; color:var(--sub); background:var(--inp); border-radius:10px; border:1px dashed var(--bd);">上の船名ボタンをタップすると、左右の人数入力欄が表示されます</div>` : draftBoats.map((b, i) => { const lc = Number(b.leftCap) || 0, rc = Number(b.rightCap) || 0, leftFlat = i * 2, rightFlat = i * 2 + 1; return `<div class="w-boat-row"><div class="w-boat-top"><span>${b.name}（${cur.fish}）</span><span id="boat-tot-${i}" style="font-size:17px;color:#38bdf8;">計 ${lc + rc}名枠</span></div><div class="w-caps"><div class="w-cap-box"><div style="font-size:16px;color:var(--sub);">左舷</div><div class="w-cap-ctrl"><button type="button" onclick="changeDraftCap(${i},'left',-1)">−</button><input type="tel" inputmode="numeric" pattern="[0-9]*" id="cap-inp-${leftFlat}" name="ship_cap_l_${i}" autocomplete="off" enterkeyhint="next" class="cap-num-inp" value="${lc}" placeholder="0" onclick="this.focus();this.select();" onfocus="this.select();setTimeout(()=>{try{this.scrollIntoView({block:'center',behavior:'smooth'});}catch(e){}},80);" oninput="onDraftCapLiveInput(${i},'left',this)" onkeydown="handleCapEnter(event,${i},'left',${leftFlat})" onkeypress="handleCapEnter(event,${i},'left',${leftFlat})" /><button type="button" onclick="changeDraftCap(${i},'left',1)">＋</button></div></div><div class="w-cap-box"><div style="font-size:16px;color:var(--sub);">右舷</div><div class="w-cap-ctrl"><button type="button" onclick="changeDraftCap(${i},'right',-1)">−</button><input type="tel" inputmode="numeric" pattern="[0-9]*" id="cap-inp-${rightFlat}" name="ship_cap_r_${i}" autocomplete="off" enterkeyhint="${i === draftBoats.length - 1 ? 'done' : 'next'}" class="cap-num-inp" value="${rc}" placeholder="0" onclick="this.focus();this.select();" onfocus="this.select();setTimeout(()=>{try{this.scrollIntoView({block:'center',behavior:'smooth'});}catch(e){}},80);" oninput="onDraftCapLiveInput(${i},'right',this)" onkeydown="handleCapEnter(event,${i},'right',${rightFlat})" onkeypress="handleCapEnter(event,${i},'right',${rightFlat})" /><button type="button" onclick="changeDraftCap(${i},'right',1)">＋</button></div></div></div></div>`; }).join("")}<div id="draftMatchBox" class="${matchClass}" style="margin-top:12px;">${matchText}</div><div style="display:flex; gap:8px; margin-top:12px;"><button type="button" style="display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2px; padding:8px 12px; line-height:1.2; font-weight:400;" onclick="goStep('verify')"><span>◀ 予約確認</span><span style="font-size:12px; color:#cbd5e1;">ステップ1へ</span></button><button type="button" id="startWithDraftBtn" class="primary" style="flex:1; padding:15px; font-size:19px; font-weight:400;" ${canStart ? "" : "disabled"} onclick="startWithDraft()">「${cur.fish}」の座席表を開始する</button></div></div></form>`;
    return;
  }

  cur.boats = sortBoatsByStandardOrder(cur.boats);
  topBars.style.display = "block";
  bottomGuestBar.style.display = "block";
  document.getElementById("staffModeBar").style.display = state.menuCollapsed ? "none" : "flex";
  Array.from(topBars.children).forEach(el => {
    if (el.id !== "staffModeBar" && el.id !== "boatTabs") {
      el.style.setProperty("display", "none", "important");
    }
  });

  const bagBtn = document.getElementById("bagModeBtn");
  const isBagActive = state.markMode === "BAG" || Boolean(pendingBagGroup);
  const isShopActive = state.markMode === "SHOP";
  bagBtn.className = isBagActive ? "bag-btn on" : "bag-btn";
  bagBtn.textContent = "■ 荷物";

  const shopBtn = document.getElementById("shopModeBtn");
  shopBtn.className = isShopActive ? "shop-btn on" : "shop-btn";
  shopBtn.innerHTML = `<span style="color:#ffea00;">●</span> SEAT`;

let tabsHtml = `<button type="button" class="tab ${cur.view === 'overview' ? 'active' : ''}" onclick="setView('overview')"><span class="tab-ship-label">全体</span><span class="tab-emp-label">${cur.boats.length}隻</span></button>`;
  cur.boats.forEach(b => {
    const emp = b.leftSeats.filter(x => !x).length + b.rightSeats.filter(x => !x).length, code = getBoatCode(b.name);
    tabsHtml += `<button type="button" class="tab ${code ? `t-${code}` : ""} ${cur.view === b.name ? 'active' : ''}" onclick="setView('${b.name}')"><span class="tab-ship-label">${b.name}</span><span class="tab-emp-label">空席 ${emp}</span></button>`;
  });
  const oldTopBoatTabs = document.getElementById("boatTabs");
  if (oldTopBoatTabs) oldTopBoatTabs.innerHTML = "";
  const integratedBoatTabsHtml = `<div class="seats-integrated-boat-tabs" role="tablist" aria-label="船の切替">${tabsHtml}</div>`;

  const activeGuests = getActiveGuests(cur);
  updateBottomGuestBarDisplay();

  const selG = activeGuests.find(g => String(g.id) === String(state.selId)) || null;
  const selBlk = (!state.menuCollapsed && !selG && state.selShopBlockId) ? findShopBlockById(state.selShopBlockId, cur) : null;

  let selBannerHtml = "";
  if (!state.menuCollapsed && state.markMode === "SHOP" && !selG) {
    const frameSummary = getShopFrameSummary(cur);
    const excessItems = frameSummary.filter(item => item.excessBlocks > 0);
    const mismatchNoticeHtml = excessItems.length > 0
      ? excessItems.map(item => `
          <div class="shop-mismatch-notice" style="font-size:16px; font-weight:400;">
            <span>通知：${item.size}名枠が ${item.excessBlocks}枠 余分です</span>
            <button type="button" class="shop-notice-del-btn" style="font-size:15px; font-weight:400; padding:6px 12px;" onclick="removeExcessShopBlocksBySize(${item.size})">解除</button>
          </div>
        `).join("")
      : "";

    const cardsHtml = frameSummary.length > 0
      ? frameSummary.map(item => {
          const isAct = Number(state.shopSlotSize) === item.size;
          const isDone = item.remGroups <= 0;
          const isSingle = item.size === 1;
          const unit = isSingle ? "名" : "組";
          const mainLabel = isSingle
            ? `1名様 - 予約${item.totalGroups}名`
            : `${item.size}名様 - 予約${item.totalGroups}組`;
          return `
            <button type="button" class="shop-frame-card ${isAct ? "active" : ""} ${isDone ? "is-done" : ""}" onclick="selectShopSlotSize(${item.size})">
              <div class="shop-frame-row-top">
                <span class="shop-frame-main">${mainLabel}</span>
                <span class="shop-frame-sub">残あと / ${item.remGroups}${unit}</span>
              </div>
              <div class="shop-frame-row-bottom">
                <span class="shop-frame-sub">来店済 / ${item.arrivedGroups}${unit}</span>
                <span class="shop-frame-sub">SEAT / ${item.heldBlocks}${unit}</span>
              </div>
            </button>
          `;
        }).join("")
      : `<div style="text-align:center; font-size:16px; font-weight:400; color:#ffedd5; padding:8px 4px;">表示できる人数枠がありません</div>`;

    const draftBlk = state.activeShopDraftBlockId ? findShopBlockById(state.activeShopDraftBlockId, cur) : null;
    const draftBadge = (state.customSplitMode && draftBlk)
      ? `<span style="font-size:15px; font-weight:400; color:#fef08a;">［${draftBlk.actualLen}/${draftBlk.size}席確保中］</span>`
      : `<span></span>`;

    const singleItem = frameSummary.find(item => item.size === 1);
    const singleRem = singleItem ? singleItem.remGroups : 0;
    const capInfo = getSlotCapacityBreakdown(cur);
    const singleReserveBarHtml = singleRem > 0
      ? `<div class="single-reserve-bar"><span>1名様 残り：<b>${singleRem}名</b></span><span>純粋な空き席：<b>${capInfo.emptySeats}席</b></span></div>`
      : "";

    selBannerHtml = `
      <div class="selected-banner shop-banner">
        <div class="selected-banner-top" style="align-items:center; margin-bottom:2px;">
          ${draftBadge}
          <button type="button" onclick="clearSel()" style="padding:8px 13px; font-size:16px; font-weight:400; background:rgba(0,0,0,0.45); border-color:#fde047; margin-left:auto; flex-shrink:0;">閉じる</button>
        </div>
        ${singleReserveBarHtml}
        ${buildSplitSwitchHtml()}
        <div class="shop-frame-summary-grid">${cardsHtml}</div>
        ${mismatchNoticeHtml}
      </div>
    `;
  }

  const hl = {};
  if (!state.menuCollapsed && state.markMode === "SHOP" && !selG && state.shopSlotSize) {
    const sz = Number(state.shopSlotSize);
    if (state.customSplitMode) {
      cur.boats.forEach((b, bi) => ["leftSeats", "rightSeats"].forEach(sk => {
        b[sk].forEach((c, i) => { if (c === null) hl[`${bi}-${sk}-${i}`] = "fit-shop-ok"; });
      }));
    } else {
      cur.boats.forEach((b, bi) => ["leftSeats", "rightSeats"].forEach(sk => {
        for (let i = 0; i <= b[sk].length - sz; i++) {
          if (canPlaceShopBlockAt(bi, sk, i, sz, null, null)) {
            for (let k = i; k < i + sz; k++) hl[`${bi}-${sk}-${k}`] = "fit-shop-ok";
          }
        }
      }));
    }
  } else if (!state.menuCollapsed && state.markMode === "SHOP" && selG) {
    const cnt = Number(selG.count) || 1;
    if (state.customSplitMode) {
      cur.boats.forEach((b, bi) => ["leftSeats", "rightSeats"].forEach(sk => { b[sk].forEach((c, i) => { if (c === null) hl[`${bi}-${sk}-${i}`] = "fit-shop-ok"; }); }));
    } else {
      cur.boats.forEach((b, bi) => ["leftSeats", "rightSeats"].forEach(sk => {
        for (let i = 0; i <= b[sk].length - cnt; i++) {
          if (canPlaceShopBlockAt(bi, sk, i, cnt, null, selG.id)) {
            for (let k = i; k < i + cnt; k++) hl[`${bi}-${sk}-${k}`] = "fit-shop-ok";
          }
        }
      }));
    }
} else if (selBlk) {
    const sz = selBlk.actualLen;
    cur.boats.forEach((b, bi) => ["leftSeats", "rightSeats"].forEach(sk => {
      for (let i = 0; i <= b[sk].length - sz; i++) {
        if (canPlaceShopBlockAt(bi, sk, i, sz, selBlk.blockId, null)) {
          for (let k = i; k < i + sz; k++) {
            const c = b[sk][k];
            if (!c) hl[`${bi}-${sk}-${k}`] = "fit-shop-ok";
          }
        }
      }
    }));
  }else if (selG && !state.markMode) {
    if (state.customSplitMode) {
      cur.boats.forEach((b, bi) => ["leftSeats", "rightSeats"].forEach(sk => {
        b[sk].forEach((c, i) => {
          const ok = state.menuCollapsed ? isSelectableInPrivacyMode(c) : (c === null);
          if (ok) hl[`${bi}-${sk}-${i}`] = "fit-ok";
        });
      }));
    } else if (state.menuCollapsed) {
      const cnt = Number(selG.count) || 1;
      cur.boats.forEach((b, bi) => ["leftSeats", "rightSeats"].forEach(sk => {
        for (let i = 0; i <= b[sk].length - cnt; i++) {
          let allOpen = true;
          for (let k = i; k < i + cnt; k++) {
            if (!isSelectableInPrivacyMode(b[sk][k])) { allOpen = false; break; }
          }
          if (allOpen) {
            const ev = evalPlace(bi, sk, i, selG);
            if (ev.valid) {
              for (let k = i; k < i + cnt; k++) {
                const key = `${bi}-${sk}-${k}`;
                if (!hl[key] || ev.fits) hl[key] = ev.fits ? "fit-ok" : "fit-warn";
              }
            }
          }
        }
      }));
    } else {
      const cnt = Number(selG.count) || 1;
      cur.boats.forEach((b, bi) => ["leftSeats", "rightSeats"].forEach(sk => {
        for (let i = 0; i <= b[sk].length - cnt; i++) {
          const ev = evalPlace(bi, sk, i, selG);
          if (ev.valid) for (let k = i; k < i + cnt; k++) { const key = `${bi}-${sk}-${k}`; if (!hl[key] || ev.fits) hl[key] = ev.fits ? "fit-ok" : "fit-warn"; }
        }
      }));
    }
  }

  const deficitInfo = checkSlotSeatDeficit(cur);
  const meterCapBreakdown = getSlotCapacityBreakdown(cur);
  const unplacedPeopleCnt = activeGuests.reduce((acc, g) => {
    const cnt = getBoardGuestCount(g) || 0;
    return acc + Math.max(0, cnt - countAssignedSeatsForGuestInSlot(cur, g.id));
  }, 0);
  const hasUnconfirmedInSlot = activeGuests.some(g => isBoardGuestNameUnknown(g) || isBoardGuestCountUnknown(g));
  const isAllConfirmedReady = !deficitInfo.isShort
    && deficitInfo.totalGuests > 0
    && unplacedPeopleCnt === 0
    && !hasUnconfirmedInSlot
    && meterCapBreakdown.bagSeats === 0;
  let meterCls = deficitInfo.isShort
    ? "is-short"
    : (isAllConfirmedReady ? "is-all-done" : "");
  const adjInlineText = deficitInfo.isShort
    ? `<span style="color:#fecaca;">⚠ 不足<span class="mid-status-num is-short-num">${deficitInfo.shortSeats}</span>席</span>`
    : (deficitInfo.adjSeats === 0
      ? `調整用<span class="mid-status-num">0</span>席`
      : `調整用<span class="mid-status-num">+${deficitInfo.adjSeats}</span>席`);

  const topFrameSummary = getShopFrameSummary(cur);
  const hasAnyMultiGroups = topFrameSummary.some(item => item.size >= 2 && item.totalGroups > 0);
  const unheldItems = topFrameSummary
    .filter(item => item.remGroups > 0)
    .sort((a, b) => b.size - a.size);
  const rawMultiUnheldItems = unheldItems.filter(item => item.size >= 2);
  const singleUnheldItem = unheldItems.find(item => item.size === 1);
  const singleUnheldCount = singleUnheldItem ? singleUnheldItem.remGroups : 0;

  // 荷物に含まれる複数組（明示的な複数人分荷物 ＋ 連続した1人分荷物から見込んだ分）を集計
  const explicitBagSizes = getPlacedBagGroups(cur)
    .filter(bg => bg.count >= 2 && bg.size >= 2)
    .map(bg => bg.size);

  const rawMultiUnheldSizes = [];
  rawMultiUnheldItems.forEach(item => {
    for (let k = 0; k < item.remGroups; k++) rawMultiUnheldSizes.push(item.size);
  });
  const totalRawMultiNeedSeats = rawMultiUnheldSizes.reduce((a, b) => a + b, 0);
  const shouldAssumeSingleBags = rawMultiUnheldSizes.length > 0 && (
    countAutoPlacedShopBlocks(cur) > 0 || meterCapBreakdown.emptySeats < totalRawMultiNeedSeats
  );
  const assumedBySingleBagSizes = shouldAssumeSingleBags
    ? matchSingleBagRunsToUnheldMultiGroups(rawMultiUnheldSizes, getContiguousSingleBagRuns(cur))
    : [];

  // 連続荷物で見込んだ分を差し引いた「本当の未確保複数枠」を算出
  const remainingMultiSizes = [...rawMultiUnheldSizes];
  assumedBySingleBagSizes.forEach(sz => {
    const pos = remainingMultiSizes.indexOf(sz);
    if (pos >= 0) remainingMultiSizes.splice(pos, 1);
  });
  if (!deficitInfo.isShort && !isAllConfirmedReady && remainingMultiSizes.length === 0) {
    meterCls = "is-multi-done";
  }
  const remainingMultiMap = new Map();
  remainingMultiSizes.forEach(sz => remainingMultiMap.set(sz, (remainingMultiMap.get(sz) || 0) + 1));
  const multiUnheldItems = Array.from(remainingMultiMap.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([size, remGroups]) => ({ size, remGroups }));

  // 荷物に含まれる複数組の席数と、残りの「1名分の荷物席数」を算出（1行目と3行目で共通利用）
  const bagIncludedSizes = [...explicitBagSizes, ...assumedBySingleBagSizes];
  const bagMultiSeats = bagIncludedSizes.reduce((a, b) => a + b, 0);
  const singleBagSeats = Math.max(0, meterCapBreakdown.bagSeats - bagMultiSeats);

  // 3行目：荷物行（荷物が1席以上あるときのみ表示）
  let bagLineHtml = "";
  if (meterCapBreakdown.bagSeats > 0) {
    const bagIncludedMap = new Map();
    bagIncludedSizes.forEach(sz => {
      bagIncludedMap.set(sz, (bagIncludedMap.get(sz) || 0) + 1);
    });
    const bagIncludedText = Array.from(bagIncludedMap.entries())
      .sort((a, b) => b[0] - a[0])
      .map(([sz, cnt]) => `${sz}名×${cnt}`)
      .join("・");
    let bagIncludedNote = "";
    if (bagIncludedText) {
      bagIncludedNote = singleBagSeats > 0
        ? `（${bagIncludedText} 含む・1名分 ${singleBagSeats}席）`
        : `（${bagIncludedText} 含む）`;
    }
    bagLineHtml = `<div style="color:#bae6fd; margin-top:2px;">■ 荷物 ${meterCapBreakdown.bagSeats}席${bagIncludedNote}</div>`;
  }

  const emptyCntHtml = `<span class="mid-empty-num">${meterCapBreakdown.emptySeats}</span>`;
  let emptyDetailText = "";
  if (deficitInfo.isShort) {
    emptyDetailText = `フリー席${emptyCntHtml}席（先に「座席 ＋ / −」で席を増やしてください）`;
  } else if (isAllConfirmedReady) {
    emptyDetailText = meterCapBreakdown.emptySeats > 0
      ? `✓ 全員確定済み（出船OK） ／ 調整用空席 ${meterCapBreakdown.emptySeats}席`
      : `✓ 全員確定済み（出船OK）`;
  } else if (multiUnheldItems.length > 0) {
    const singleNote = singleUnheldCount > 0 ? `（未配置 1名×${singleUnheldCount}）` : "";
    const multiText = multiUnheldItems.map(item => `${item.size}名×${item.remGroups}`).join("・");
    emptyDetailText = `<div style="color:#fde047; font-size:1.18em; font-weight:normal; margin-bottom:3px;">未確保の複数枠：${multiText}</div><div>フリー席${emptyCntHtml}席${singleNote}</div>${bagLineHtml}`;
  } else if (singleUnheldCount > 0) {
    const multiDoneLine = hasAnyMultiGroups
      ? `<div style="color:#7dd3fc; font-size:1.18em; font-weight:normal; margin-bottom:3px;">複数枠：全て配置完了！</div>`
      : "";
    const singleLineHtml = singleBagSeats > 0
      ? `1名用：空${meterCapBreakdown.emptySeats}＋荷${singleBagSeats}＝<span class="mid-empty-num">${meterCapBreakdown.emptySeats + singleBagSeats}</span>席（未配置 ${singleUnheldCount}名）`
      : `1名用空席${emptyCntHtml}席（未配置 ${singleUnheldCount}名）`;
    emptyDetailText = `${multiDoneLine}<div>${singleLineHtml}</div>${bagLineHtml}`;
  } else if (meterCapBreakdown.emptySeats > 0) {
    emptyDetailText = `<div>フリー席${emptyCntHtml}席（すべて調整用）</div>${bagLineHtml}`;
  } else {
    emptyDetailText = `<div>フリー席<span class="mid-empty-num">0</span>席（すべて確定・仮置き済）</div>${bagLineHtml}`;
  }

  let topAutoActionBarHtml = "";
  if (!state.menuCollapsed) {
    const remMultiTop = multiUnheldItems
      .reduce((acc, item) => acc + item.remGroups, 0);
    const existingAutoTop = countAutoPlacedShopBlocks(cur);

    if (existingAutoTop > 0) {
      topAutoActionBarHtml = `
        <div class="top-auto-actions-wrap">
          ${remMultiTop > 0 ? `<button type="button" class="shop-auto-place-btn" onclick="runAutoPlaceMultiShopBlocks(false)"><span class="shop-auto-btn-main">複数枠を追加配置</span><span class="shop-auto-btn-sub">残り ${remMultiTop}組 を空き席へ仮置き</span></button>` : ""}
          <div class="shop-auto-actions-row">
            <button type="button" class="shop-auto-place-btn is-recalc" onclick="runAutoPlaceMultiShopBlocks(true)">
              <span class="shop-auto-btn-main">複数枠を再配置</span>
              <span class="shop-auto-btn-sub">現在の空き状況で組み直し</span>
            </button>
            <button type="button" class="shop-auto-clear-btn" onclick="clearAutoPlacedShopBlocks()">
              <span class="shop-auto-btn-main">自動枠を解除</span>
              <span class="shop-auto-btn-sub">${existingAutoTop}枠</span>
            </button>
          </div>
        </div>
      `;
    } else if (remMultiTop > 0) {
      topAutoActionBarHtml = `
        <div class="top-auto-actions-wrap">
          <button type="button" class="shop-auto-place-btn" onclick="runAutoPlaceMultiShopBlocks(false)">
            <span class="shop-auto-btn-main">複数枠を自動配置</span>
            <span class="shop-auto-btn-sub">残り ${remMultiTop}組 を空き席へ仮置き</span>
          </button>
        </div>
      `;
    }
  }

  let midStatusCardHtml = "";
  if (!state.menuCollapsed) {
    const isSingleFish = state.fishList.length <= 1;
    const fishTabsHtml = state.fishList.map(f => {
      const isAct = f === state.activeFish;
      if (isSingleFish) {
        return `<span class="mid-fish-tab active is-single">${f}</span>`;
      }
      return `<button type="button" class="mid-fish-tab ${isAct ? "active" : ""}" onclick="switchFish('${f}')">${f}</button>`;
    }).join("");

    midStatusCardHtml = `
      <div class="mid-status-wrap ${meterCls}">
        <div class="mid-fish-tabs-row">${fishTabsHtml}</div>
        <div class="mid-status-card ${meterCls}">
          <div class="mid-status-bottom">
            <span>予約<span class="mid-status-num">${deficitInfo.totalGuests}</span>名<span class="mid-status-sep">／</span>設定<span class="mid-status-num">${deficitInfo.totalSeats}</span>席<span class="mid-status-sep">／</span>${adjInlineText}</span>
          </div>
          <div class="mid-empty-detail-bar">${emptyDetailText}</div>
          ${topAutoActionBarHtml}
        </div>
      </div>
    `;
  }

  const getPrivacyFitClass = (boatObj) => {
    if (!state.menuCollapsed || !boatObj) return "";
    const name = String(boatObj.name || "");
    if (name.includes("智丸")) return "";
    const maxSide = Math.max((boatObj.leftSeats || []).length, (boatObj.rightSeats || []).length);
    if (maxSide <= 8) return "";
    if (name.includes("25") || name.includes("27")) return "priv-fit-10";
    return maxSide <= 10 ? "priv-fit-10" : "priv-fit-12";
  };

  const getNormalFitClass = (boatObj) => {
    if (state.menuCollapsed || !boatObj) return "";
    const maxSide = Math.max((boatObj.leftSeats || []).length, (boatObj.rightSeats || []).length);
    return maxSide <= 8 ? "normal-fit-8" : "";
  };

 let seatsSectionHtml = "";
  if (cur.view === "overview") {
    seatsSectionHtml = midStatusCardHtml + integratedBoatTabsHtml + cur.boats.map((b, bi) => {
      const le = b.leftSeats.filter(x => !x).length, re = b.rightSeats.filter(x => !x).length, code = getBoatCode(b.name);
      const privFitCls = getPrivacyFitClass(b);
      const normFitCls = getNormalFitClass(b);
      const leftHeadHtml = formatSideHeaderWithOverride(cur, b, "leftSeats", `左舷（空${le} / ${b.leftCap}席）`);
      const rightHeadHtml = formatSideHeaderWithOverride(cur, b, "rightSeats", `右舷（空${re} / ${b.rightCap}席）`);
      const ovPulseCls = deficitInfo.isShort ? "is-deficit-pulse" : "";
      const bowBgHtml = buildBoatBowBgHtml(code, `ov_${bi}`);
      const ovHeaderHtml = `<div class="bow-header-wrap"><div class="bow-top-slot"><button type="button" class="bow-sheet-btn ${ovPulseCls}" onclick="setView('${b.name}')">座席表</button></div><div class="bow-boat-name" onclick="setView('${b.name}')">${formatFormalBoatNameOnlyHtml(b.name)}</div></div>`;
      return `<div class="ov-card has-boat-bow ${code ? `card-${code}` : ""} ${privFitCls} ${normFitCls}">${bowBgHtml}${ovHeaderHtml}<div class="mini-hull"><div><div class="mini-side-head">${leftHeadHtml}</div>${b.leftSeats.length > 0 ? b.leftSeats.map((c, i) => miniBtnHtml(bi, "leftSeats", b.leftSeats, c, i, hl[`${bi}-leftSeats-${i}`])).join("") : `<div style="text-align:center;padding:12px 6px;font-size:14px;color:var(--sub);">0席（右舷寄せ）</div>`}</div><div><div class="mini-side-head">${rightHeadHtml}</div>${b.rightSeats.length > 0 ? b.rightSeats.map((c, i) => miniBtnHtml(bi, "rightSeats", b.rightSeats, c, i, hl[`${bi}-rightSeats-${i}`])).join("") : `<div style="text-align:center;padding:12px 6px;font-size:14px;color:var(--sub);">0席（左舷寄せ）</div>`}</div></div></div>`;
    }).join("");
  } else {
    const bi = cur.boats.findIndex(b => b.name === cur.view);
    if (bi === -1) { cur.view = "overview"; render(); return; }
    const b = cur.boats[bi], code = getBoatCode(b.name);
    const privFitCls = getPrivacyFitClass(b);
    const normFitCls = getNormalFitClass(b);
    const pulseCls = deficitInfo.isShort ? "is-deficit-pulse" : "";
    const isMultiBoat = cur.boats.length >= 2;
    const scopePrefix = isMultiBoat ? "全体 " : "";
    const swapGuideSub = (state.seatSwapMode && state.swapSource && state.swapSource.bIdx === bi)
      ? `${state.swapSource.sk === "leftSeats" ? "左舷" : "右舷"}${state.swapSource.idx + 1}番を選択中 → 入れ替える席をタップ`
      : "入れ替える1つ目の席をタップしてください";
    const seatSubMiniHtml = deficitInfo.isShort
      ? `<span class="da-sub">${scopePrefix}不足${deficitInfo.shortSeats}席</span>`
      : (deficitInfo.adjSeats > 0 ? `<span class="da-sub">${scopePrefix}調整+${deficitInfo.adjSeats}</span>` : "");
    const isAnyDetailToolActive = Boolean(state.detailToolsOpen || state.seatEditMode || state.seatSwapMode);
    const helmBtnHtml = `<button type="button" class="bow-helm-btn ${isAnyDetailToolActive ? "is-open" : ""} ${pulseCls}" aria-label="${isAnyDetailToolActive ? "操作メニューを閉じる" : "船の操作メニューを開く"}" onclick="toggleDetailToolsMenu()">${isAnyDetailToolActive ? closeIconSvgHtml() : helmIconSvgHtml()}</button>`;
    const detailStageInnerHtml = state.seatEditMode
      ? `<div class="seat-editing-banner"><div><div class="seat-editing-banner-title"><span>⚠️</span><span>座席の編集中</span></div>${deficitInfo.isShort ? `<div class="seat-editing-banner-sub">${scopePrefix}あと ${deficitInfo.shortSeats} 席不足しています</div>` : ""}</div><button type="button" class="seat-editing-done-btn" onclick="toggleSeatEditMode()">✓ 完了</button></div>`
      : (state.seatSwapMode
          ? `<div class="seat-swap-banner"><div><div class="seat-swap-banner-title">⇄ 席交換モード</div><div class="seat-swap-banner-sub">${swapGuideSub}</div></div><button type="button" class="seat-swap-cancel-btn" onclick="toggleSeatSwapMode()">✕ やめる</button></div>`
          : (state.detailToolsOpen
              ? `<div class="detail-action-row"><button type="button" class="detail-action-btn ${pulseCls}" onclick="toggleSeatEditMode()"><span class="da-main">座席 ＋/−</span>${seatSubMiniHtml}</button><button type="button" class="detail-action-btn is-swap-btn" onclick="toggleSeatSwapMode()"><span class="da-main">⇄ 席交換</span></button><button type="button" class="detail-action-btn is-share-btn" onclick="shareBoatSeatImage(${bi})"><span class="da-main">画像共有</span></button></div>`
              : `<div class="bow-boat-name">${formatFormalBoatNameOnlyHtml(b.name)}</div>`));
    const detailHeaderHtml = `<div class="bow-header-wrap"><div class="bow-top-slot">${helmBtnHtml}</div><div class="detail-slot-stage">${detailStageInnerHtml}</div></div>`;
    const bowBgHtml = buildBoatBowBgHtml(code, `sg_${bi}`);
    const leftEmptyHtml = state.seatEditMode
      ? `<div style="text-align:center;padding:12px 6px 6px;font-size:14px;color:var(--sub);">左舷は0席です</div><div class="seat-slot-tail-add-bar"><button type="button" class="seat-slot-tail-add-btn" onclick="insertSeatAt(${bi},'leftSeats',0)">+ 1番に追加</button></div>`
      : `<div style="text-align:center;padding:18px 8px;font-size:15px;color:var(--sub);">左舷は0席です</div>`;
    const rightEmptyHtml = state.seatEditMode
      ? `<div style="text-align:center;padding:12px 6px 6px;font-size:14px;color:var(--sub);">右舷は0席です</div><div class="seat-slot-tail-add-bar"><button type="button" class="seat-slot-tail-add-btn" onclick="insertSeatAt(${bi},'rightSeats',0)">+ 1番に追加</button></div>`
      : `<div style="text-align:center;padding:18px 8px;font-size:15px;color:var(--sub);">右舷は0席です</div>`;
    const singleLeftHeadHtml = formatSideHeaderWithOverride(cur, b, "leftSeats", "左 舷");
    const singleRightHeadHtml = formatSideHeaderWithOverride(cur, b, "rightSeats", "右 舷");
    seatsSectionHtml = midStatusCardHtml + integratedBoatTabsHtml + `<div class="single-boat-frame has-boat-bow ${code ? `frame-${code}` : ""} ${privFitCls} ${normFitCls}">${bowBgHtml}${detailHeaderHtml}<div class="hull"><div><div class="hull-side-head">${singleLeftHeadHtml}</div>${b.leftSeats.length > 0 ? renderSideSeatsColumn(bi, "leftSeats", b.leftSeats, b.leftCap, hl) : leftEmptyHtml}</div><div><div class="hull-side-head">${singleRightHeadHtml}</div>${b.rightSeats.length > 0 ? renderSideSeatsColumn(bi, "rightSeats", b.rightSeats, b.rightCap, hl) : rightEmptyHtml}</div></div></div>`;
  }

  main.innerHTML = `${selBannerHtml}<div id="seatsArea">${seatsSectionHtml}</div>`;
  syncBagFixedTopBanner();
  syncSelectionFixedTopBanner();

  fitOverflowingSeatCells(main);
  if (typeof requestAnimationFrame === "function") {
    requestAnimationFrame(() => fitOverflowingSeatCells(main));
  }

  const activeBoatTab = main.querySelector(".seats-integrated-boat-tabs .tab.active");
  if (!_isPrivacyToggling && activeBoatTab && typeof activeBoatTab.scrollIntoView === "function") {
    activeBoatTab.scrollIntoView({ behavior: "auto", block: "nearest", inline: "nearest" });
  }

  const scrollTarget = _pendingScrollTarget;
  _pendingScrollTarget = null;
  if (scrollTarget === "staffModeBar") {
    _isPrivacyToggling = false;
    _privacyAnchorInfo = null;
    const barEl = document.getElementById("staffModeBar");
    if (barEl) {
      const topY = Math.max(0, window.scrollY + barEl.getBoundingClientRect().top - 6);
      window.scrollTo({ top: topY, behavior: "smooth" });
    }
  } else if (scrollTarget === "boatTabs") {
    _isPrivacyToggling = false;
    _privacyAnchorInfo = null;
    const tabsEl = main.querySelector(".seats-integrated-boat-tabs");
    if (tabsEl) {
      const bannerEl = document.getElementById("bagFixedTopBanner");
      const offsetTop = bannerEl ? (bannerEl.offsetHeight + 12) : 6;
      const topY = Math.max(0, window.scrollY + tabsEl.getBoundingClientRect().top - offsetTop);
      window.scrollTo({ top: topY, behavior: "smooth" });
    }
 } else if (_isPrivacyToggling) {
    const savedInfo = _privacyAnchorInfo;
    _isPrivacyToggling = false;
    _privacyAnchorInfo = null;
    if (savedInfo && typeof savedInfo.top === "number") {
      const applySingleAlign = () => {
        let targetEl = null;
        if (savedInfo.key) {
          targetEl = main.querySelector(`button[data-seat-key="${savedInfo.key}"]`);
          if (!targetEl) {
            const altKey = savedInfo.key.startsWith("sg-")
              ? savedInfo.key.replace(/^sg-/, "ov-")
              : savedInfo.key.replace(/^ov-/, "sg-");
            targetEl = main.querySelector(`button[data-seat-key="${altKey}"]`);
          }
        }
        if (!targetEl) {
          targetEl = main.querySelector("#seatsArea .single-boat-frame, #seatsArea .ov-card") || document.getElementById("seatsArea");
        }
        if (!targetEl) return;
        const currentTop = targetEl.getBoundingClientRect().top;
        const deltaY = currentTop - savedInfo.top;
        if (Math.abs(deltaY) >= 1) {
          const maxScrollY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
          const nextScrollY = Math.min(maxScrollY, Math.max(0, window.scrollY + deltaY));
          window.scrollTo({ top: nextScrollY, behavior: "instant" });
        }
      };
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(() => {
          fitOverflowingSeatCells(main);
          applySingleAlign();
        });
      } else {
        applySingleAlign();
      }
    }
  } else {
    const nextSeatsAnchor = document.getElementById("seatsArea");
    if (prevSeatsTop !== null && nextSeatsAnchor && prevScrollY > 0) {
      const nextSeatsTop = nextSeatsAnchor.getBoundingClientRect().top;
      const deltaY = nextSeatsTop - prevSeatsTop;
      if (Math.abs(deltaY) >= 1) {
        window.scrollBy(0, deltaY);
      }
    }
  }

  if (isAllConfirmedReady) {
    triggerAutoCloudBackupOnReady();
  }
}

// ==========================================
// 出船日ピッカー ＆ 過去1年 座席履歴（GAS＋Googleドライブ連携）
// ==========================================
const GAS_HISTORY_URL_KEY = "yamashitamaru_seat_gas_url_v1";
const GAS_HISTORY_LAST_SAVED_KEY = "yamashitamaru_seat_gas_last_saved_v1";
let _lastAutoBackedUpSig = "";
let _isCloudBackupRunning = false;
let _histAllDateItems = [];
let _histZoomImageUrl = "";

function _escHistHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatHistDateWithDow(dateStr) {
  const m = String(dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return String(dateStr || "");
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const dow = ["日", "月", "火", "水", "木", "金", "土"][d.getDay()];
  return `${Number(m[2])}/${Number(m[3])}(${dow})`;
}

function buildCompactDatePickerHtml() {
  const curDate = state.savedDate || getTodayStr();
  const disp = formatHistDateWithDow(curDate);
  return `<label class="ym-date-pill-wrap" title="出船日を変更"><span>📅 ${disp}</span><input type="date" value="${curDate}" onchange="onTargetDateChange(this.value)" /></label>`;
}

function onTargetDateChange(newDateStr) {
  const cleaned = String(newDateStr || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) return;
  state.savedDate = cleaned;
  _lastAutoBackedUpSig = "";
  save();
  render();
  toast(`出船日を ${formatHistDateWithDow(cleaned)} に変更しました`);
}

function getGasHistoryUrl() {
  return (localStorage.getItem(GAS_HISTORY_URL_KEY) || "").trim();
}

function syncGasUrlUi() {
  const inp = document.getElementById("gasHistoryUrlInput");
  const st = document.getElementById("gasUrlStatusText");
  const url = getGasHistoryUrl();
  if (inp) inp.value = url;
  if (st) {
    st.textContent = url ? "✓ URL登録済み（この端末に保存されています）" : "未設定：デプロイしたGASの /exec URLを貼り付けてください";
    st.style.color = url ? "#6ee7b7" : "#94a3b8";
  }
}

function saveGasHistoryUrl() {
  const inp = document.getElementById("gasHistoryUrlInput");
  if (!inp) return;
  const val = String(inp.value || "").trim();
  if (val && !/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/i.test(val)) {
    toast("GASのウェブアプリURL（https://script.google.com/macros/s/.../exec）を入力してください", "alert");
    return;
  }
  if (val) {
    localStorage.setItem(GAS_HISTORY_URL_KEY, val);
    toast("GASのURLを保存しました");
  } else {
    localStorage.removeItem(GAS_HISTORY_URL_KEY);
    toast("GASのURLをクリアしました");
  }
  syncGasUrlUi();
}

async function testGasHistoryConnection() {
  const inp = document.getElementById("gasHistoryUrlInput");
  const url = String((inp && inp.value) || getGasHistoryUrl() || "").trim();
  const st = document.getElementById("gasUrlStatusText");
  if (!url) {
    toast("先にGASのURLを入力してください", "alert");
    return;
  }
  if (st) {
    st.textContent = "接続テスト中...";
    st.style.color = "#93c5fd";
  }
  try {
    const res = await fetch(`${url}${url.includes("?") ? "&" : "?"}action=ping`, { method: "GET" });
    const json = await res.json();
    if (json && json.ok) {
      localStorage.setItem(GAS_HISTORY_URL_KEY, url);
      if (st) {
        st.textContent = `✓ 接続OK（直近${json.retentionDays || 365}日分を保持）`;
        st.style.color = "#6ee7b7";
      }
      toast("GASへの接続を確認しました");
    } else {
      throw new Error((json && json.error) || "応答が不正です");
    }
  } catch (err) {
    if (st) {
      st.textContent = `⚠ 接続失敗：${err.message || err}`;
      st.style.color = "#fca5a5";
    }
    toast("GASに接続できませんでした。URLとデプロイ権限（全員）を確認してください", "alert");
  }
}

function buildSeatHistoryCloudPayload() {
  const dateStr = state.savedDate || getTodayStr();
  const fishNames = [];
  const boatSet = new Set();
  const rows = [];
  let totalGuests = 0;

  (state.fishList || []).forEach(f => {
    const slot = state.fishData && state.fishData[f];
    if (!slot) return;
    const activeGuests = getActiveGuests(slot);
    const activeGuestCnt = activeGuests.reduce((acc, g) => acc + (getBoardGuestCount(g) || 0), 0);
    if (activeGuestCnt > 0 || (slot.boats && slot.boats.length > 0)) {
      fishNames.push(f);
    }
    totalGuests += activeGuestCnt;

    (slot.boats || []).forEach(b => {
      boatSet.add(b.name);
      [["leftSeats", "左舷"], ["rightSeats", "右舷"]].forEach(([sk, sideLabel]) => {
        (b[sk] || []).forEach((c, idx) => {
          if (!c) return;
          if (c.type === "ASSIGNED") {
            rows.push({
              fish: f,
              boatName: b.name,
              side: sideLabel,
              seatNo: String(idx + 1),
              guestName: String(c.name || "").replace(/\(分\)$/, "").trim(),
              count: Number(c.count || 1),
              memo: String(c.note || "")
            });
          } else if (isShopSeat(c) && c.holderName) {
            rows.push({
              fish: f,
              boatName: b.name,
              side: sideLabel,
              seatNo: String(idx + 1),
              guestName: `${c.holderName}（仮）`,
              count: Number(c.holderCount || 1),
              memo: "仮席取り"
            });
          }
        });
      });
    });
  });

  const cleanFishData = JSON.parse(JSON.stringify(state.fishData || {}));
  const snapshot = {
    savedDate: dateStr,
    activeFish: state.activeFish,
    fishList: [...(state.fishList || [])],
    fishData: cleanFishData
  };

  return {
    date: dateStr,
    fish: fishNames.join("・"),
    boats: [...boatSet].join("・"),
    totalGuests,
    rows,
    data: snapshot,
    ocrImage: lastOcrImageDataUrl || state.ocrImage || ""
  };
}

function updateHistLastSavedUi() {
  const el = document.getElementById("histLastSavedText");
  if (!el) return;
  const saved = localStorage.getItem(GAS_HISTORY_LAST_SAVED_KEY) || "";
  el.textContent = saved ? `最終保存：${saved}` : "最終保存：未保存";
}

async function sendSeatHistoryToCloud(options = {}) {
  const { silent = false, payloadOverride = null } = options;
  const url = getGasHistoryUrl();
  if (!url) {
    if (!silent) toast("先に「AI」タブでGASのURLを保存してください", "alert");
    return { ok: false, reason: "no_url" };
  }

  const payload = payloadOverride || buildSeatHistoryCloudPayload();
  if (payload.rows.length === 0 && payload.totalGuests <= 0) {
    if (!silent) toast("保存できる座席データがありません");
    return { ok: false, skipped: true };
  }

  if (_isCloudBackupRunning) return { ok: false, reason: "busy" };
  _isCloudBackupRunning = true;

  const btn = document.getElementById("histSaveNowBtn");
  if (btn && !silent) {
    btn.disabled = true;
    btn.textContent = "保存中...";
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (json && json.ok) {
      const stamp = json.savedAt || `${payload.date} 保存済`;
      localStorage.setItem(GAS_HISTORY_LAST_SAVED_KEY, stamp);
      updateHistLastSavedUi();
      if (!silent) toast(`クラウドへ保存しました（${payload.date}）`);
      return { ok: true, json };
    }
    if (json && json.skipped) {
      if (!silent) toast("空データのため保存をスキップしました");
      return { ok: false, skipped: true };
    }
    throw new Error((json && json.error) || "保存に失敗しました");
  } catch (err) {
    if (!silent) toast(`クラウド保存エラー：${err.message || err}`, "alert");
    return { ok: false, error: err };
  } finally {
    _isCloudBackupRunning = false;
    if (btn) {
      btn.disabled = false;
      btn.textContent = "今すぐ保存";
    }
  }
}

let _autoCloudBackupTimer = null;

function cancelPendingAutoCloudBackup() {
  if (_autoCloudBackupTimer) {
    clearTimeout(_autoCloudBackupTimer);
    _autoCloudBackupTimer = null;
  }
}

function triggerAutoCloudBackupOnReady() {
  if (!getGasHistoryUrl()) return;
  const checkPayload = buildSeatHistoryCloudPayload();
  if (checkPayload.rows.length === 0 && checkPayload.totalGuests <= 0) return;
  const checkSig = JSON.stringify({ d: checkPayload.date, r: checkPayload.rows, t: checkPayload.totalGuests, img: Boolean(checkPayload.ocrImage) });
  if (checkSig === _lastAutoBackedUpSig) return;

  cancelPendingAutoCloudBackup();
  _autoCloudBackupTimer = setTimeout(async () => {
    _autoCloudBackupTimer = null;
    if (!getGasHistoryUrl()) return;
    if (_isCloudBackupRunning) {
      triggerAutoCloudBackupOnReady();
      return;
    }
    const latestPayload = buildSeatHistoryCloudPayload();
    if (latestPayload.rows.length === 0 && latestPayload.totalGuests <= 0) return;
    const latestSig = JSON.stringify({ d: latestPayload.date, r: latestPayload.rows, t: latestPayload.totalGuests, img: Boolean(latestPayload.ocrImage) });
    if (latestSig === _lastAutoBackedUpSig) return;

    const res = await sendSeatHistoryToCloud({ silent: true, payloadOverride: latestPayload });
    if (res && res.ok) {
      _lastAutoBackedUpSig = latestSig;
    }
  }, 5000);
}

function saveSeatHistoryNow() {
  cancelPendingAutoCloudBackup();
  sendSeatHistoryToCloud({ silent: false });
}

function backupBeforeResetAllNewDay() {
  cancelPendingAutoCloudBackup();
  if (getGasHistoryUrl()) {
    const payload = buildSeatHistoryCloudPayload();
    if (payload.rows.length > 0 || payload.totalGuests > 0) {
      sendSeatHistoryToCloud({ silent: true, payloadOverride: payload });
    }
  }
  if (typeof resetAllNewDay === "function") {
    resetAllNewDay();
  }
}

function syncHistSearchClearBtn() {
  const inp = document.getElementById("histSearchInput");
  const btn = document.getElementById("histSearchClearBtn");
  if (!btn) return;
  const hasVal = Boolean(inp && String(inp.value || "").trim().length > 0);
  btn.style.display = hasVal ? "inline-flex" : "none";
}

function clearSeatHistorySearch() {
  const inp = document.getElementById("histSearchInput");
  if (inp) inp.value = "";
  syncHistSearchClearBtn();
  renderFilteredHistDateList();
}

function initHistSearchControls() {
  const inp = document.getElementById("histSearchInput");
  if (!inp) return;
  if (!inp.dataset.ymClearHooked) {
    inp.dataset.ymClearHooked = "1";
    inp.addEventListener("input", () => {
      syncHistSearchClearBtn();
      if (!String(inp.value || "").trim()) {
        renderFilteredHistDateList();
      }
    });
  }
  if (!document.getElementById("histSearchClearBtn")) {
    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.id = "histSearchClearBtn";
    clearBtn.textContent = "✕";
    clearBtn.title = "検索をクリア";
    clearBtn.style.cssText = "display:none; align-items:center; justify-content:center; padding:9px 12px; background:#1e293b; border:1px solid #64748b; color:#e2e8f0;";
    clearBtn.onclick = () => clearSeatHistorySearch();
    inp.insertAdjacentElement("afterend", clearBtn);
  }
  syncHistSearchClearBtn();
}

function onOpenHistoryTab() {
  updateHistLastSavedUi();
  renderLocalBackupRestoreCard();
  initHistSearchControls();
  const inp = document.getElementById("histSearchInput");
  if (inp) inp.value = "";
  syncHistSearchClearBtn();
  const area = document.getElementById("histResultArea");
  if (!getGasHistoryUrl()) {
    if (area) {
      area.innerHTML = `<div class="ym-hist-empty">まだGASのURLが設定されていません。<br>上の「AI」タブからGASのURLを保存してください。</div>`;
    }
    return;
  }
  loadSeatHistoryDateList(false);
}
function populateHistMonthSelect(items) {
  const sel = document.getElementById("histMonthSelect");
  if (!sel) return;
  const prevVal = sel.value;
  const monthSet = new Set();
  (items || []).forEach(it => {
    const ym = String(it.date || "").slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(ym)) monthSet.add(ym);
  });
  const months = [...monthSet].sort((a, b) => (a < b ? 1 : a > b ? -1 : 0));

  if (months.length === 0) {
    sel.innerHTML = `<option value="all">履歴なし</option>`;
    return;
  }

  let html = months.map(ym => {
    const [y, m] = ym.split("-");
    return `<option value="${ym}">${y}年${Number(m)}月</option>`;
  }).join("");
  html += `<option value="all">すべて（過去1年）</option>`;
  sel.innerHTML = html;

  if (prevVal && (prevVal === "all" || months.includes(prevVal))) {
    sel.value = prevVal;
  } else {
    sel.value = months[0];
  }
}

function renderFilteredHistDateList() {
  const area = document.getElementById("histResultArea");
  const sel = document.getElementById("histMonthSelect");
  if (!area) return;

  if (!_histAllDateItems || _histAllDateItems.length === 0) {
    area.innerHTML = `<div class="ym-hist-empty">保存されている履歴はまだありません</div>`;
    return;
  }

  const chosenMonth = sel ? sel.value : "all";
  const list = chosenMonth === "all"
    ? _histAllDateItems
    : _histAllDateItems.filter(it => String(it.date || "").startsWith(chosenMonth));

  if (list.length === 0) {
    area.innerHTML = `<div class="ym-hist-empty">選択した月の履歴はありません</div>`;
    return;
  }

  area.innerHTML = list.map(it => `
    <button type="button" class="ym-hist-item" onclick="openSeatHistoryDetail('${_escHistHtml(it.date)}','')">
      <div class="ym-hist-item-top">
        <span>${_escHistHtml(it.date)}（${_escHistHtml(formatHistDateWithDow(it.date))}）${it.hasImage ? " 📷" : ""}</span>
        <span>計 ${Number(it.totalGuests || 0)}名</span>
      </div>
      <div class="ym-hist-item-sub">${_escHistHtml(it.fish || "釣り物未設定")} ／ ${_escHistHtml(it.boats || "-")}</div>
    </button>
  `).join("");
}

function onHistMonthChange() {
  const inp = document.getElementById("histSearchInput");
  if (inp) inp.value = "";
  syncHistSearchClearBtn();
  renderFilteredHistDateList();
}

async function loadSeatHistoryDateList(forceReload) {
  const url = getGasHistoryUrl();
  const area = document.getElementById("histResultArea");
  initHistSearchControls();
  const inp = document.getElementById("histSearchInput");
  if (inp) inp.value = "";
  syncHistSearchClearBtn();
  if (!url) {
    toast("先に「AI」タブでGASのURLを保存してください", "alert");
    return;
  }
  if (!forceReload && _histAllDateItems.length > 0) {
    populateHistMonthSelect(_histAllDateItems);
    renderFilteredHistDateList();
    return;
  }
  if (area) area.innerHTML = `<div class="ym-hist-empty">履歴を読み込み中...</div>`;
  try {
    const res = await fetch(`${url}${url.includes("?") ? "&" : "?"}action=list`, { method: "GET" });
    const json = await res.json();
    if (!json || !json.ok) throw new Error((json && json.error) || "取得に失敗しました");
    _histAllDateItems = json.items || [];
    populateHistMonthSelect(_histAllDateItems);
    renderFilteredHistDateList();
  } catch (err) {
    if (area) area.innerHTML = `<div class="ym-hist-empty">読み込みに失敗しました：${_escHistHtml(err.message || err)}</div>`;
  }
}

async function searchSeatHistoryByName() {
  const url = getGasHistoryUrl();
  const inp = document.getElementById("histSearchInput");
  const area = document.getElementById("histResultArea");
  initHistSearchControls();
  syncHistSearchClearBtn();
  const q = String((inp && inp.value) || "").trim(); 
   if (!url) {
    toast("先に「AI」タブでGASのURLを保存してください", "alert");
    return;
  }
  if (!q) {
    renderFilteredHistDateList();
    return;
  }
  if (area) area.innerHTML = `<div class="ym-hist-empty">過去1年分から「${_escHistHtml(q)}」を検索中...</div>`;
  try {
    const res = await fetch(`${url}${url.includes("?") ? "&" : "?"}action=search&q=${encodeURIComponent(q)}`, { method: "GET" });
    const json = await res.json();
    if (!json || !json.ok) throw new Error((json && json.error) || "検索に失敗しました");
    const items = json.items || [];
    if (items.length === 0) {
      if (area) area.innerHTML = `<div class="ym-hist-empty">「${_escHistHtml(q)}」に一致する乗船履歴はありませんでした</div>`;
      return;
    }
    if (area) {
      area.innerHTML = items.map(it => `
        <button type="button" class="ym-hist-item" onclick="openSeatHistoryDetail('${_escHistHtml(it.date)}','${_escHistHtml(q)}')">
          <div class="ym-hist-item-top">
            <span>${_escHistHtml(it.date)}（${_escHistHtml(formatHistDateWithDow(it.date))}）</span>
            <span>${_escHistHtml(it.guestName)}（${Number(it.count || 1)}名）</span>
          </div>
          <div class="ym-hist-item-sub">${_escHistHtml(it.fish)} ／ ${_escHistHtml(it.boatName)} ${_escHistHtml(it.side)}${_escHistHtml(it.seatNo)}番</div>
          ${it.memo ? `<div class="ym-hist-item-memo">メモ：${_escHistHtml(it.memo)}</div>` : ""}
        </button>
      `).join("");
    }
  } catch (err) {
    if (area) area.innerHTML = `<div class="ym-hist-empty">検索エラー：${_escHistHtml(err.message || err)}</div>`;
  }
}

let _histPreviewData = null;

function closeSeatHistoryPreview() {
  const bd = document.getElementById("ymHistPreviewBackdrop");
  if (bd) bd.classList.remove("open");
  _histZoomImageUrl = "";
  _histPreviewData = null;
}
function openHistZoomImage() {
  if (!_histZoomImageUrl) return;
  let zb = document.getElementById("ymHistImgZoomBackdrop");
  if (!zb) {
    zb = document.createElement("div");
    zb.id = "ymHistImgZoomBackdrop";
    zb.innerHTML = `
      <div class="ym-hp-zoom-top">
        <button type="button" class="ym-share-close-btn" onclick="closeHistZoomImage()">✕ 閉じる</button>
      </div>
      <div class="ym-hp-zoom-scroll">
        <img id="ymHistZoomImgEl" src="" alt="手書き予約票（拡大）" />
      </div>
    `;
    zb.onclick = (e) => {
      if (e.target === zb) closeHistZoomImage();
    };
    document.body.appendChild(zb);
  }
  const img = document.getElementById("ymHistZoomImgEl");
  if (img) img.src = _histZoomImageUrl;
  zb.classList.add("open");
}

function closeHistZoomImage() {
  const zb = document.getElementById("ymHistImgZoomBackdrop");
  if (zb) zb.classList.remove("open");
}

async function deleteSeatHistory(dateStr) {
  const url = getGasHistoryUrl();
  if (!url || !dateStr) return;

  showCustomConfirm(
    `${dateStr}（${formatHistDateWithDow(dateStr)}）の履歴を削除しますか？\n※スプレッドシートの記録と予約票画像（ドライブ）も削除されます。`,
    async () => {
      const delBtn = document.getElementById("ymHpDeleteBtn");
      if (delBtn) {
        delBtn.disabled = true;
        delBtn.textContent = "削除中...";
      }
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "delete", date: dateStr })
        });
        const json = await res.json();
        if (!json || !json.ok) {
          throw new Error((json && json.error) || "削除に失敗しました");
        }
        _histAllDateItems = (_histAllDateItems || []).filter(it => it.date !== dateStr);
        closeSeatHistoryPreview();
        populateHistMonthSelect(_histAllDateItems);
        renderFilteredHistDateList();
        toast(`${dateStr} の履歴を削除しました`);
      } catch (err) {
        toast(`削除エラー：${err.message || err}`, "alert");
      } finally {
        if (delBtn) {
          delBtn.disabled = false;
          delBtn.textContent = "🗑 この日の履歴を削除する";
        }
      }
    }
  );
}

async function openSeatHistoryDetail(dateStr, highlightQuery) {
  const url = getGasHistoryUrl();
  if (!url || !dateStr) return;

  let bd = document.getElementById("ymHistPreviewBackdrop");
  if (!bd) {
    bd = document.createElement("div");
    bd.id = "ymHistPreviewBackdrop";
    bd.innerHTML = `
      <div class="ym-hp-box" role="dialog" aria-modal="true">
        <div class="ym-hp-head">
          <div id="ymHpTitle" class="ym-hp-title">過去履歴</div>
          <button type="button" class="ym-share-close-btn" onclick="closeSeatHistoryPreview()">✕ 閉じる</button>
        </div>
        <div id="ymHpBody" class="ym-hp-body"></div>
      </div>
    `;
    bd.onclick = (e) => {
      if (e.target === bd) closeSeatHistoryPreview();
    };
    document.body.appendChild(bd);
  }

  const titleEl = document.getElementById("ymHpTitle");
  const bodyEl = document.getElementById("ymHpBody");
  if (titleEl) {
    titleEl.innerHTML = `${_escHistHtml(dateStr)}（${_escHistHtml(formatHistDateWithDow(dateStr))}）<span class="ym-hp-readonly-badge">閲覧専用</span>`;
  }
  if (bodyEl) bodyEl.innerHTML = `<div class="ym-hist-empty">座席表・予約票を読み込み中...</div>`;
  _histZoomImageUrl = "";
  _histPreviewData = null;
  bd.classList.add("open");

  try {
    const res = await fetch(`${url}${url.includes("?") ? "&" : "?"}action=detail&date=${encodeURIComponent(dateStr)}`, { method: "GET" });
    const json = await res.json();
    if (!json || !json.ok || !json.dataJson) throw new Error((json && json.error) || "データが見つかりません");
    const snap = JSON.parse(json.dataJson);
    const imgUrl = String(json.imageDataUrl || "").trim();
    _histZoomImageUrl = imgUrl;
    _histPreviewData = { dateStr, snap, imgUrl };

    const qLower = String(highlightQuery || "").replace(/(?:さん|様)$/, "").trim().toLowerCase();
    const fishList = Array.isArray(snap.fishList) ? snap.fishList : Object.keys(snap.fishData || {});
    let html = "";

    // 1. 手書き予約票サムネイル＋拡大ボタン
    if (imgUrl) {
      html += `
        <div class="ym-hp-img-card">
          <img class="ym-hp-thumb" src="${imgUrl}" alt="手書き予約票" onclick="openHistZoomImage()" />
          <div class="ym-hp-img-meta">
            <div class="ym-hp-img-title">📷 手書き予約票（原本）</div>
            <button type="button" class="ym-hp-zoom-btn" onclick="openHistZoomImage()">🔍 拡大表示</button>
          </div>
        </div>
      `;
    } else {
      html += `<div class="ym-hist-empty" style="padding:10px;">手書き予約票の画像はありません</div>`;
    }

    // 2. 船ごとの座席表（左右舷）
    let boatsHtml = "";
    fishList.forEach(f => {
      const slot = snap.fishData && snap.fishData[f];
      if (!slot || !Array.isArray(slot.boats) || slot.boats.length === 0) return;
      slot.boats.forEach(b => {
        const renderCol = (seatsArr) => (seatsArr || []).map((c, idx) => {
          if (!c) {
            return `<div class="ym-hp-seat is-empty"><span class="ym-hp-seat-num">${idx + 1}</span><span>空席</span></div>`;
          }
          let label = "";
          if (c.type === "ASSIGNED") {
            const nm = String(c.name || "").replace(/\(分\)$/, "").trim();
            label = `${nm}(${c.count || 1})`;
          } else if (c.type === "BAG") {
            label = "■ 荷物";
          } else if (isShopSeat(c)) {
            label = c.holderName ? `● ${c.holderName}` : `● ${c.blockSize || ""}名枠`;
          }
          const isHit = Boolean(qLower && label.toLowerCase().includes(qLower));
          return `<div class="ym-hp-seat ${isHit ? "is-hit" : ""}"><span class="ym-hp-seat-num">${idx + 1}</span><span>${_escHistHtml(label)}</span></div>`;
        }).join("");

        boatsHtml += `
          <div class="ym-hp-boat">
            <div class="ym-hp-boat-name">${_escHistHtml(formatFormalBoatNamePlain(b.name))}（${_escHistHtml(f)}）</div>
            <div class="ym-hp-grid">
              <div>
                <div class="ym-hp-side-head">左舷</div>
                ${renderCol(b.leftSeats)}
              </div>
              <div>
                <div class="ym-hp-side-head">右舷</div>
                ${renderCol(b.rightSeats)}
              </div>
            </div>
          </div>
        `;
      });
    });

   if (boatsHtml) {
      html += `<div class="ym-hp-section-label">■ 座席表</div>${boatsHtml}`;
    }

    html += `
      <div class="ym-hp-restore-wrap">
        <button type="button" id="ymHpRestoreBtn" class="ym-hp-restore-btn" onclick="restoreSeatHistoryFromPreview()">↩ この日のデータを座席表へ復元する</button>
      </div>
      <div class="ym-hp-del-wrap">
        <button type="button" id="ymHpDeleteBtn" class="ym-hp-del-btn" onclick="deleteSeatHistory('${_escHistHtml(dateStr)}')">🗑 この日の履歴を削除する</button>
      </div>
    `;

    if (bodyEl) {
      bodyEl.innerHTML = html || `<div class="ym-hist-empty">表示できるデータがありません</div>`;
    }
  } catch (err) {
    if (bodyEl) bodyEl.innerHTML = `<div class="ym-hist-empty">読み込み失敗：${_escHistHtml(err.message || err)}</div>`;
  }
}

// =========================================================
// 赤色警告ダイアログ（2段階確認対応）＆ 端末内バックアップ退避
// =========================================================
const PRE_RESET_BACKUP_KEY = "yamashita_seat_pre_reset_backup_v1";

function showDangerConfirm(message, onConfirm, options = {}) {
  if (typeof document === "undefined") return;
  const title = options.title || "⚠ データの初期化（注意）";
  const execLabel = options.execLabel || "初期化する";
  const cancelLabel = options.cancelLabel || "キャンセル";

  let bd = document.getElementById("ymDangerConfirmBackdrop");
  if (!bd) {
    bd = document.createElement("div");
    bd.id = "ymDangerConfirmBackdrop";
    bd.innerHTML = `
      <div class="ym-danger-confirm-box" role="alertdialog" aria-modal="true">
        <div id="ymDangerConfirmTitle" class="ym-danger-confirm-title"></div>
        <div id="ymDangerConfirmMsg" class="ym-danger-confirm-msg"></div>
        <div class="ym-danger-confirm-actions">
          <button type="button" id="ymDangerCancelBtn" class="ym-danger-btn-cancel"></button>
          <button type="button" id="ymDangerExecBtn" class="ym-danger-btn-exec"></button>
        </div>
      </div>
    `;
    document.body.appendChild(bd);
  }

  const titleEl = document.getElementById("ymDangerConfirmTitle");
  const msgEl = document.getElementById("ymDangerConfirmMsg");
  const cancelBtn = document.getElementById("ymDangerCancelBtn");
  const execBtn = document.getElementById("ymDangerExecBtn");

  if (titleEl) titleEl.textContent = title;
  if (msgEl) msgEl.textContent = String(message || "");
  if (cancelBtn) cancelBtn.textContent = cancelLabel;
  if (execBtn) execBtn.textContent = execLabel;

  const close = () => bd.classList.remove("open");
  if (cancelBtn) {
    cancelBtn.onclick = () => {
      close();
      if (typeof options.onCancel === "function") options.onCancel();
    };
  }
  if (execBtn) {
    execBtn.onclick = () => {
      close();
      if (typeof onConfirm === "function") onConfirm();
    };
  }
  bd.classList.add("open");
}

function showTwoStepResetConfirm(step1Msg, step2Msg, onFinalConfirm) {
  showDangerConfirm(
    step1Msg || "現在の座席表と予約データをすべて消去しますか？\n（消去直前のデータは端末内に1件バックアップされます）",
    () => {
      showDangerConfirm(
        step2Msg || "本当に初期化して初期画面に戻しますか？\nよろしければ下の「完全に初期化する」を押してください。",
        onFinalConfirm,
        { title: "⚠ 最終確認（2 / 2）", execLabel: "完全に初期化する" }
      );
    },
    { title: "⚠ 初期化の確認（1 / 2）", execLabel: "次へ進む" }
  );
}

function hasRestorableSeatData(stateObj) {
  if (!stateObj || !stateObj.fishData) return false;
  const list = Array.isArray(stateObj.fishList) ? stateObj.fishList : Object.keys(stateObj.fishData);
  return list.some(f => {
    const slot = stateObj.fishData[f];
    if (!slot) return false;
    return (Array.isArray(slot.guests) && slot.guests.length > 0) || (Array.isArray(slot.boats) && slot.boats.length > 0);
  });
}

// 初期化直前のデータをスマホ本体の別枠へ退避（空データでは上書きしない）
function savePreResetLocalBackup(rawStateObj, label = "初期化直前の自動退避") {
  try {
    if (!hasRestorableSeatData(rawStateObj)) return false;
    const cloned = JSON.parse(JSON.stringify(rawStateObj));
    const payload = {
      savedAt: new Date().toLocaleString("ja-JP"),
      label,
      data: cloned
    };
    try {
      localStorage.setItem(PRE_RESET_BACKUP_KEY, JSON.stringify(payload));
    } catch (quotaErr) {
      // 容量上限時は元画像を除いて文字・座席データだけでも確実に退避
      cloned.ocrImage = null;
      localStorage.setItem(PRE_RESET_BACKUP_KEY, JSON.stringify(payload));
    }
    return true;
  } catch (e) {
    console.warn("端末内バックアップの保存に失敗:", e);
    return false;
  }
}

function loadPreResetLocalBackup() {
  try {
    const raw = localStorage.getItem(PRE_RESET_BACKUP_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || !hasRestorableSeatData(parsed.data)) return null;
    return parsed;
  } catch (e) {
    return null;
  }
}

function restoreSeatDataFromSnapshot(snap, imgUrl, toastLabel) {
  if (!snap || !snap.fishData) {
    toast("復元できるデータが見つかりませんでした", "alert");
    return false;
  }
  pushUndo("履歴・バックアップからの復元");
  const restoredFishData = JSON.parse(JSON.stringify(snap.fishData));
  let restoredFishList = Array.isArray(snap.fishList) && snap.fishList.length > 0
    ? [...snap.fishList].filter(f => Boolean(restoredFishData[f]))
    : Object.keys(restoredFishData);
  if (restoredFishList.length === 0) {
    restoredFishList = ["不明"];
    restoredFishData["不明"] = createEmptyFishSlot("不明");
  }

  state.savedDate = snap.savedDate || getTodayStr();
  state.fishList = restoredFishList;
  state.fishData = restoredFishData;
  state.activeFish = (snap.activeFish && restoredFishData[snap.activeFish])
    ? snap.activeFish
    : restoredFishList[0];
  state.ocrLoaded = hasRestorableSeatData(state);

  const restoredImg = imgUrl || snap.ocrImage || null;
  lastOcrImageDataUrl = restoredImg;
  state.ocrImage = restoredImg;

  state.selId = null;
  state.selShopBlockId = null;
  state.selBagTarget = null;
  state.activeShopDraftBlockId = null;
  state.shopSlotSize = null;
  state.markMode = null;
  state.customSplitMode = false;
  state.seatEditMode = false;
  state.seatSwapMode = false;
  state.swapSource = null;
  state.detailToolsOpen = false;
  state.guestEditMode = false;
  pendingBagGroup = null;
  _autoPlaceHistory = [];

  save();
  closeSeatHistoryPreview();
  if (typeof closeModal === "function") {
    closeModal("setupModal");
  }
  render();
  toast(toastLabel || "データを座席表へ復元しました");
  return true;
}

function restoreSeatHistoryFromPreview() {
  if (!_histPreviewData || !_histPreviewData.snap) {
    toast("復元する履歴データがありません", "alert");
    return;
  }
  const { dateStr, snap, imgUrl } = _histPreviewData;
  showCustomConfirm(
    `${dateStr}（${formatHistDateWithDow(dateStr)}）の座席表と予約データを現在の画面へ復元しますか？\n※現在表示中の作業データは端末内バックアップへ退避してから復元します。`,
    () => {
      savePreResetLocalBackup(state, "履歴復元直前の自動退避");
      restoreSeatDataFromSnapshot(snap, imgUrl, `${dateStr} の座席表を復元しました`);
    }
  );
}

function restoreFromPreResetLocalBackup() {
  const bk = loadPreResetLocalBackup();
  if (!bk || !bk.data) {
    toast("端末内バックアップが見つかりません", "alert");
    return;
  }
  const dateDisp = bk.data.savedDate ? `${bk.data.savedDate}（${formatHistDateWithDow(bk.data.savedDate)}）` : "日付不明";
  showCustomConfirm(
    `端末内バックアップを復元しますか？\n・保存日時：${bk.savedAt}\n・対象日：${dateDisp}\n・内容：${bk.label}`,
    () => {
      restoreSeatDataFromSnapshot(bk.data, bk.data.ocrImage || null, `端末内バックアップ（${dateDisp}）を復元しました`);
    }
  );
}

function renderLocalBackupRestoreCard() {
  if (typeof document === "undefined") return;
  const area = document.getElementById("histResultArea");
  if (!area || !area.parentNode) return;

  let slotEl = document.getElementById("ymLocalBackupRestoreSlot");
  const bk = loadPreResetLocalBackup();
  if (!bk || !bk.data) {
    if (slotEl) slotEl.remove();
    return;
  }

  if (!slotEl) {
    slotEl = document.createElement("div");
    slotEl.id = "ymLocalBackupRestoreSlot";
    area.parentNode.insertBefore(slotEl, area);
  }

  const list = Array.isArray(bk.data.fishList) ? bk.data.fishList : Object.keys(bk.data.fishData || {});
  let totalGuests = 0;
  list.forEach(f => {
    const s = bk.data.fishData && bk.data.fishData[f];
    if (s) totalGuests += getActiveGuests(s).reduce((a, g) => a + (getBoardGuestCount(g) || 0), 0);
  });
  const dateText = bk.data.savedDate ? `${bk.data.savedDate}（${formatHistDateWithDow(bk.data.savedDate)}）` : "";

  slotEl.innerHTML = `
    <div class="ym-local-backup-card">
      <div>
        <div class="ym-local-backup-title">📱 端末内バックアップ（オフライン復元可）</div>
        <div class="ym-local-backup-sub">${_escHistHtml(bk.savedAt)} ／ ${_escHistHtml(dateText)} 計${totalGuests}名<br>${_escHistHtml(bk.label || "")}</div>
      </div>
      <button type="button" class="ym-local-backup-btn" onclick="restoreFromPreResetLocalBackup()">↩ 復元する</button>
    </div>
  `;
}
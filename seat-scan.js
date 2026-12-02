/* seat-scan.js - OCR予約表読み取り・確認・配船・予約一覧管理 */

const OCR_MODEL_FALLBACKS = [
  "gemini-2.5-flash",
  "gemini-2.0-flash"
];

let ocrBusy = false;
let lastOcrImageDataUrl = "";
let lastOcrRawText = "";
let pendingScanSession = null;
let bookingListVisible = false;

function getOcrModelList() {
  const saved = (typeof state !== "undefined" && state.ocrModel) ? String(state.ocrModel).trim() : "";
  const list = [];
  if (saved) list.push(saved);
  for (const m of OCR_MODEL_FALLBACKS) {
    if (!list.includes(m)) list.push(m);
  }
  return list;
}

function resetViewScrollToTop(targetEl) {
  try {
    if (targetEl && typeof targetEl.scrollTop === "number") {
      targetEl.scrollTop = 0;
    }
  } catch (e) {}
  try {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  } catch (e) {
    try { window.scrollTo(0, 0); } catch (e2) {}
  }
}

function getActiveGuestsForFish(fishObj) {
  if (!fishObj || !Array.isArray(fishObj.guests)) return [];
  return fishObj.guests.filter(g => !isGuestCancelled(g));
}

function calcFishTotalCount(fishObj) {
  return getActiveGuestsForFish(fishObj).reduce((sum, g) => sum + (Number(g.count) || 0), 0);
}

function getAdjustmentSeatCount() {
  if (!state || !Array.isArray(state.boats)) return 0;
  const allocatedSeats = state.boats.reduce((sum, b) => sum + (Number(b.leftCount) || 0) + (Number(b.rightCount) || 0), 0);
  const activeBookings = (state.bookings || []).filter(b => !isGuestCancelled(b));
  const bookedCount = activeBookings.reduce((sum, b) => sum + (Number(b.count) || 0), 0);
  const diff = allocatedSeats - bookedCount;
  return diff > 0 ? diff : 0;
}

function renderAdjustmentSeatBadgeHtml() {
  const adj = getAdjustmentSeatCount();
  if (adj <= 0) return "";
  return `<span class="adj-seat-badge" style="display:inline-flex; align-items:center; padding:2px 8px; border-radius:999px; font-size:12px; font-weight:700; background:rgba(56,189,248,0.14); color:#7dd3fc; border:1px solid rgba(56,189,248,0.35); margin-left:8px;">調整用 ${adj}席</span>`;
}

function injectAdjustmentBadgeIntoBoardHeader() {
  const badgeHtml = renderAdjustmentSeatBadgeHtml();
  const existing = document.querySelectorAll(".adj-seat-badge");
  existing.forEach(el => el.remove());
  if (!badgeHtml) return;

  const target =
    document.querySelector(".board-summary") ||
    document.querySelector(".summary-bar") ||
    document.querySelector(".top-summary") ||
    document.querySelector("header .header-title") ||
    document.querySelector("header h1") ||
    document.querySelector("header");

  if (target) {
    const wrap = document.createElement("span");
    wrap.innerHTML = badgeHtml;
    if (wrap.firstElementChild) {
      target.appendChild(wrap.firstElementChild);
    }
  }
}

function toggleBookingListView(forceState) {
  const nextVisible = typeof forceState === "boolean" ? forceState : !bookingListVisible;
  bookingListVisible = nextVisible;
  if (typeof state === "object" && state !== null) {
    state.bookingListOpen = bookingListVisible;
    if (typeof save === "function") save();
  }
  const listModal = document.getElementById("bookingListModal");
  const listPanel =
    document.getElementById("bookingListPanel") ||
    document.getElementById("bookingListView") ||
    document.querySelector("[data-booking-list]");

  if (listModal) {
    listModal.style.display = bookingListVisible ? "flex" : "none";
    const modalBody = listModal.querySelector(".modal-body, .modal-content, .sheet-body") || listModal;
    if (bookingListVisible) {
      renderBookingListContent(modalBody);
      resetViewScrollToTop(modalBody);
      resetViewScrollToTop(listModal);
    }
  }

  if (listPanel) {
    listPanel.style.display = bookingListVisible ? "block" : "none";
    if (bookingListVisible) {
      renderBookingListContent(listPanel);
      resetViewScrollToTop(listPanel);
    }
  }

  if (typeof render === "function") {
    render();
  }
  if (bookingListVisible) {
    resetViewScrollToTop(document.getElementById("main"));
  }
}

function renderBookingListContent(container) {
  if (!container) return;
  const list = Array.isArray(state.bookings) ? state.bookings : [];
  if (!list.length) {
    container.innerHTML = `<div style="padding:16px; color:var(--sub);">予約データはありません。</div>`;
    return;
  }
  const rowsHtml = list.map(g => {
    const isC = isGuestCancelled(g);
    const badges = [];
    if (g.subText) badges.push(g.subText);
    if (g.note) badges.push(g.note);
    return `
      <div class="booking-list-row" style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding:10px 12px; border-bottom:1px solid rgba(148,163,184,0.2); ${isC ? "opacity:0.6;" : ""}">
        <div>
          <div style="font-weight:700; ${isC ? "text-decoration:line-through; color:#fca5a5;" : ""}">
            ${g.name || "名称未設定"} <span style="color:#93c5fd;">(${Number(g.count) || 1}名)</span>
          </div>
          <div style="font-size:12px; color:var(--sub);">
            ${g.fish || "乗合"}${badges.length ? " / " + badges.join(" / ") : ""}${isC ? " / ✕ キャンセル済" : ""}
          </div>
        </div>
        <button type="button" onclick="openEdit('${g.id}')">編集</button>
      </div>
    `;
  }).join("");
  container.innerHTML = `
    <div class="booking-list-header" style="position:sticky; top:0; z-index:5; background:var(--card, #0f172a); padding:12px; border-bottom:1px solid rgba(148,163,184,0.25); display:flex; justify-content:space-between; align-items:center;">
      <strong>予約一覧（計 ${list.filter(g => !isGuestCancelled(g)).reduce((s, g) => s + (Number(g.count) || 0), 0)} 名 / ${list.filter(g => !isGuestCancelled(g)).length} 組）</strong>
      <button type="button" onclick="toggleBookingListView(false)">閉じる</button>
    </div>
    <div class="booking-list-items">${rowsHtml}</div>
  `;
}

function renderTagBadgesHtml(g) {
  const tags = [];
  const rawTokens = [];
  if (g.subText) {
    String(g.subText).split(/[\s,、/]+/).forEach(t => { if (t.trim()) rawTokens.push(t.trim()); });
  }
  if (g.note) {
    String(g.note).split(/[\s,、/]+/).forEach(t => { if (t.trim()) rawTokens.push(t.trim()); });
  }
  for (const tok of rawTokens) {
    if (/^T$/i.test(tok) || tok.includes("電車")) {
      tags.push(`<span style="display:inline-block; padding:2px 7px; border-radius:6px; font-size:12px; font-weight:700; background:rgba(56,189,248,0.18); color:#7dd3fc; border:1px solid rgba(56,189,248,0.4);">${tok}</span>`);
    } else if (/^C\d*$/i.test(tok) || /^BY$/i.test(tok) || /^JK$/i.test(tok)) {
      tags.push(`<span style="display:inline-block; padding:2px 7px; border-radius:6px; font-size:12px; font-weight:700; background:rgba(148,163,184,0.16); color:#e2e8f0; border:1px solid rgba(148,163,184,0.35);">${tok}</span>`);
    } else {
      tags.push(`<span style="display:inline-block; padding:2px 7px; border-radius:6px; font-size:12px; background:rgba(30,41,59,0.8); color:#cbd5e1; border:1px solid rgba(148,163,184,0.25);">${tok}</span>`);
    }
  }
  return tags.join(" ");
}

function renderScanVerifyStep(main, cur) {
  if (typeof pushUndo === "function") {
    // 描画前のスナップショット管理は各変更操作時に pushUndo() を呼ぶ
  }
  const activeGuests = getActiveGuestsForFish(cur);
  const totCnt = calcFishTotalCount(cur);
  const isUnknownFish = cur.fish === "不明" || cur.fish === "乗合";
  const hasOrigImg = Boolean(lastOcrImageDataUrl || state.ocrImage);

  const writtenRaw = cur.writtenTotal ?? cur.ocrWrittenTotal ?? pendingScanSession?.writtenTotal ?? null;
  const hasWritten = writtenRaw !== null && writtenRaw !== undefined && writtenRaw !== "" && !Number.isNaN(Number(writtenRaw));
  const writtenNum = hasWritten ? Number(writtenRaw) : null;
  const isMismatch = hasWritten && writtenNum !== totCnt;

  const writtenInfo = hasWritten
    ? `紙記載：${writtenNum}名`
    : "紙記載：なし";

  const mismatchBanner = isMismatch
    ? `<div style="margin:10px 0; padding:10px 12px; border-radius:10px; background:rgba(245,158,11,0.14); border:1px solid rgba(245,158,11,0.55); color:#fde68a; font-size:14px; font-weight:700;">
        ⚠ 紙の合計（${writtenNum}名）と計算合計（${totCnt}名）が異なります（差 ${totCnt - writtenNum > 0 ? "+" : ""}${totCnt - writtenNum}名）。計算合計を基準に確認・配船してください。
       </div>`
    : "";

  const rowsHtml = (cur.guests || []).map(g => {
    const isC = isGuestCancelled(g);
    const cnt = Number(g.count) || 1;
    const isGroup = cnt >= 2;
    const badgesHtml = renderTagBadgesHtml(g);

    return `
      <div class="verify-row" style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding:10px 12px; border-radius:10px; border:1px solid ${isC ? "#b91c1c" : "rgba(148,163,184,0.25)"}; background:${isC ? "#1c1014" : "rgba(15,23,42,0.55)"}; margin-bottom:8px;">
        <div class="verify-info" style="flex:1; min-width:0;">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <span class="verify-name" style="font-size:17px; font-weight:800; ${isC ? "text-decoration:line-through; color:#fca5a5;" : "color:#fff;"}">${g.name || "名称未設定"}</span>
            <span style="display:inline-block; padding:2px 8px; border-radius:999px; font-size:13px; font-weight:800; background:${isC ? "rgba(185,28,28,0.25)" : (isGroup ? "rgba(59,130,246,0.25)" : "rgba(148,163,184,0.18)")}; color:${isC ? "#fca5a5" : (isGroup ? "#93c5fd" : "#e2e8f0")};">${cnt}名</span>
            ${isC ? `<span style="display:inline-block; padding:2px 7px; border-radius:6px; font-size:12px; font-weight:700; background:rgba(220,38,38,0.25); color:#fca5a5;">✕ キャンセル済</span>` : ""}
          </div>
          ${badgesHtml ? `<div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-top:6px;">${badgesHtml}</div>` : `<div style="font-size:12px; color:var(--sub); margin-top:4px;">メモ・記号なし</div>`}
        </div>
        <div class="verify-ctrl" style="flex-shrink:0;">
          <button type="button" onclick="openEdit('${g.id}')" style="padding:8px 14px; font-size:15px; font-weight:700;">編集</button>
        </div>
      </div>
    `;
  }).join("");

  main.innerHTML = `
    <div class="step-card">
      <div class="step-badge">ステップ 1 / 2：予約データの確認【${cur.fish}】</div>
      <div class="w-title">予約確認・修正</div>
      <div class="w-sub">釣り物名や人数を確認し、修正が必要な行は「編集」から変更してください。計算合計を基準に確定します。</div>
      <div class="verify-summary" style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px;">
        <div class="verify-summary-main">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <button type="button" class="verify-fish-edit-btn ${isUnknownFish ? "is-unknown" : ""}" onclick="openRenameFishModal('${cur.fish}')">
              <span>${cur.fish}</span>
              <span class="verify-fish-edit-tag">釣り物編集</span>
            </button>
          </div>
          <div style="font-size:14px; color:#93c5fd; font-weight:700; margin-top:6px;">${writtenInfo}</div>
          <div style="font-size:25px; font-weight:800; color:#fff; margin-top:2px;">
            計算合計 ${totCnt} 名 <span style="font-size:17px; color:var(--sub);">（${activeGuests.length} 組）</span>
          </div>
        </div>
        <div style="display:flex; flex-direction:column; align-items:flex-end; gap:8px; flex-shrink:0;">
          <button type="button" class="warning" onclick="openOrigImage()" style="padding:8px 14px; font-size:16px; font-weight:900; opacity:${hasOrigImg ? "1" : "0.45"};">元画像</button>
          <button type="button" onclick="openAddModalForFish('${cur.fish}')">＋ 1組追加</button>
        </div>
      </div>
      ${mismatchBanner}
      <div class="verify-list-vertical" style="display:flex; flex-direction:column; margin-top:10px;">
        ${rowsHtml}
      </div>
      <button type="button" class="success" style="width:100%; padding:15px; font-size:19px; margin-top:12px;" onclick="confirmVerifiedGuests()">
        「${cur.fish}」（計算合計 ${totCnt} 名）を確定して船を選ぶ ▶
      </button>
    </div>
  `;
  resetViewScrollToTop(main);
  return true;
}

function renderScanBoatStep(main, cur) {
  const targetCount = calcFishTotalCount(cur);
  const boats = Array.isArray(cur.boats) ? cur.boats : [];
  const assignedTotal = boats.reduce((s, b) => s + (Number(b.leftCount) || 0) + (Number(b.rightCount) || 0), 0);
  const diff = assignedTotal - targetCount;

  let statusHtml = "";
  if (diff < 0) {
    const rem = Math.abs(diff);
    statusHtml = `<div style="padding:10px 12px; border-radius:10px; background:rgba(56,189,248,0.12); border:1px solid rgba(56,189,248,0.4); color:#bae6fd; font-weight:700;">
      予約 ${targetCount}名 ／ 入力済み ${assignedTotal}席（あと${rem}席）
    </div>`;
  } else if (diff === 0) {
    statusHtml = `<div style="padding:10px 12px; border-radius:10px; background:rgba(34,197,94,0.14); border:1px solid rgba(34,197,94,0.45); color:#86efac; font-weight:700;">
      ぴったり一致：予約 ${targetCount}名 ＝ 入力席数 ${assignedTotal}席
    </div>`;
  } else {
    statusHtml = `<div style="padding:10px 12px; border-radius:10px; background:rgba(251,191,36,0.14); border:1px solid rgba(251,191,36,0.45); color:#fde68a; font-weight:700;">
      予約 ${targetCount}名 ／ 入力 ${assignedTotal}席（調整用 ${diff}席）
    </div>`;
  }

  const boatCardsHtml = boats.map((b, idx) => {
    const lCnt = Number(b.leftCount) || 0;
    const rCnt = Number(b.rightCount) || 0;
    return `
      <div class="boat-alloc-card" style="padding:12px; border-radius:10px; border:1px solid rgba(148,163,184,0.25); margin-bottom:10px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <strong>${b.name || `船 ${idx + 1}`}</strong>
          <span>合計 ${lCnt + rCnt} 席</span>
        </div>
        <div style="display:flex; gap:12px; flex-wrap:wrap;">
          <label>左舷：<input type="number" min="0" value="${lCnt}" onchange="updateScanBoatSeat(${idx}, 'left', this.value)" style="width:72px;" /></label>
          <label>右舷：<input type="number" min="0" value="${rCnt}" onchange="updateScanBoatSeat(${idx}, 'right', this.value)" style="width:72px;" /></label>
        </div>
      </div>
    `;
  }).join("");

  main.innerHTML = `
    <div class="step-card">
      <div class="step-badge">ステップ 2 / 2：配船・席数指定【${cur.fish}】</div>
      <div class="w-title">出船する船と席数の設定</div>
      <div class="w-sub">計算合計（${targetCount}名）に合わせて各船の左右席数を指定してください。</div>
      ${statusHtml}
      <div style="margin-top:12px;">${boatCardsHtml}</div>
      <button type="button" class="success" style="width:100%; padding:15px; font-size:19px; margin-top:12px;" onclick="applyScanBoatsToBoard()">
        この配船で座席表へ反映 ▶
      </button>
    </div>
  `;
  resetViewScrollToTop(main);
  return true;
}

const _origRender = typeof render === "function" ? render : null;
if (_origRender) {
  render = function (...args) {
    if (typeof state === "object" && state !== null && state.scanSession && state.scanSession.active) {
      const cur = state.scanSession;
      const main = document.getElementById("main");
      if (main) {
        if (cur.step === "verify") {
          renderScanVerifyStep(main, cur);
          return;
        }
        if (cur.step === "boats") {
          renderScanBoatStep(main, cur);
          return;
        }
      }
    }
    const res = _origRender.apply(this, args);
    injectAdjustmentBadgeIntoBoardHeader();
    return res;
  };
}

const _origCanUndo = typeof canUndo === "function" ? canUndo : null;
if (_origCanUndo) {
  canUndo = function (...args) {
    if (typeof state === "object" && state !== null && state.scanSession && state.scanSession.active && state.scanSession.step === "verify") {
      return Array.isArray(state.undoStack) && state.undoStack.length > 0;
    }
    return _origCanUndo.apply(this, args);
  };
}

const _origSaveEdit = typeof saveEdit === "function" ? saveEdit : null;
if (_origSaveEdit) {
  saveEdit = function (...args) {
    if (typeof pushUndo === "function") pushUndo();
    return _origSaveEdit.apply(this, args);
  };
}
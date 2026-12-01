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
  const rawSaved = (localStorage.getItem("fishing_ai_model") || localStorage.getItem("gemini_seat_model") || "").trim();
  const list = typeof window.getAiModelList === "function" ? window.getAiModelList() : (window.AI_MODEL_LIST || []);
  const matched = list.find(m =>
    String(m.value || "").toLowerCase() === rawSaved.toLowerCase() ||
    String(m.id || "").toLowerCase() === rawSaved.toLowerCase() ||
    String(m.label || "").toLowerCase() === rawSaved.toLowerCase()
  );
  const fallbackId = (list[0] && (list[0].id || list[0].value)) || "gemini-3.8-flash";
  const modelId = typeof window.getActualModelName === "function"
    ? window.getActualModelName(rawSaved || fallbackId)
    : (rawSaved || fallbackId);
  const displayLabel = matched
    ? `${String(matched.label || matched.value).replace(/（追加）/g, "")} (${modelId})`
    : (rawSaved ? `${rawSaved} (${modelId})` : modelId);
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

function normalizeFishLabel(raw) {
  const s = String(raw || "不明").trim() || "不明";
  if (s === "皮" || s === "カワ") return "カワハギ";
  return s;
}

// 座席表や帳票連携で不要な「前日場所取」を除いたメモを抽出
function extractSeatAndExportNote(rawNote) {
  return String(rawNote || "")
    .split("/")
    .map(s => s.trim())
    .filter(s => s && !s.includes("前日場所取"))
    .join(" / ");
}

// 名前の下の来船・装備記号（C1/C2=車・T=電車・BY=二輪車・JK=ライジャケ）を解析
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
    view: "overview",
    boats: [],
    guests: []
  };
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
  customSplitMode: false,
  seatEditMode: false,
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

function handCircleSvgHtml() {
  return `<svg class="hand-circle-svg" viewBox="0 0 120 44" preserveAspectRatio="none" aria-hidden="true"><path d="M10,22 C9,8 34,3 62,4 C92,5 112,11 111,23 C110,35 86,41 58,40 C28,39 11,34 10,22 Z" fill="none" stroke="#fbbf24" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.95" /></svg>`;
}

function cancelCrossSvgHtml() {
  return `<svg class="cancel-x-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="8" y1="8" x2="92" y2="92" stroke="#ef4444" stroke-width="7" stroke-linecap="round" opacity="0.88" /><line x1="92" y1="8" x2="8" y2="92" stroke="#ef4444" stroke-width="7" stroke-linecap="round" opacity="0.88" /></svg>`;
}

function applyBoatBodyTheme() {
  document.body.className = "";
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
    return {
      id,
      name: String(g.name || "").trim(),
      subText: String(g.subText || "").trim(),
      count: Math.min(15, Math.max(1, parseInt(g.count, 10) || 1)),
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

function countAssignedSeatsForGuest(guestId) {
  const cur = getCur(), targetId = String(guestId);
  let cnt = 0;
  cur.boats.forEach(b => ["leftSeats", "rightSeats"].forEach(sk => {
    b[sk].forEach(c => { if (c && c.type === "ASSIGNED" && String(c.guestId) === targetId) cnt++; });
  }));
  return cnt;
}

function countShopSeatsForGuest(guestId) {
  const cur = getCur(), targetId = String(guestId);
  let cnt = 0;
  cur.boats.forEach(b => ["leftSeats", "rightSeats"].forEach(sk => {
    b[sk].forEach(c => { if (isShopSeat(c) && String(c.holderId) === targetId) cnt++; });
  }));
  return cnt;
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
            bIdx,
            boatName: b.name,
            sk,
            indices: [],
            locs: []
          });
        }
        const entry = map.get(bid);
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

function findShopBlockById(blockId, slot) {
  if (!blockId) return null;
  return getPlacedShopBlocks(slot).find(x => String(x.blockId) === String(blockId)) || null;
}

function removeShopBlockById(slot, blockId) {
  const targetId = String(blockId);
  (slot.boats || []).forEach(b => ["leftSeats", "rightSeats"].forEach(sk => {
    for (let i = 0; i < b[sk].length; i++) {
      const c = b[sk][i];
      if (isShopSeat(c) && String(c.blockId) === targetId) b[sk][i] = null;
    }
  }));
}

function getShopFrameSummary(slot) {
  const s = slot || getCur();
  const activeGuests = getActiveGuests(s);
  const blocks = getPlacedShopBlocks(s);

  const unplacedBySize = new Map();
  activeGuests.forEach(g => {
    const cnt = Number(g.count) || 1;
    const assigned = countAssignedSeatsForGuest(g.id);
    const namedShopHeld = countShopSeatsForGuest(g.id);
    if ((assigned + namedShopHeld) < cnt) {
      unplacedBySize.set(cnt, (unplacedBySize.get(cnt) || 0) + 1);
    }
  });

  const placedBlocksBySize = new Map();
  blocks.forEach(blk => {
    if (blk.actualLen >= blk.size) {
      placedBlocksBySize.set(blk.size, (placedBlocksBySize.get(blk.size) || 0) + 1);
    }
  });

  const sizeSet = new Set([...unplacedBySize.keys(), ...placedBlocksBySize.keys()]);
  const sizes = [...sizeSet].filter(n => n >= 1 && n <= 15).sort((a, b) => b - a);

  return sizes.map(sz => {
    const needGroups = unplacedBySize.get(sz) || 0;
    const heldBlocks = placedBlocksBySize.get(sz) || 0;
    const remGroups = Math.max(0, needGroups - heldBlocks);
    return { size: sz, needGroups, heldBlocks, remGroups };
  });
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
    const label = `${cur.blockSize || (end - start + 1)}名枠`;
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

// グループ内の何番目の席か（1始まり）を船全体から取得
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

// 座席表画面上の表示：1人目は 名前(5)、2人目以降は同じフォントサイズで 名前(2/5)
function formatAssignedGuestLabel(seatsArr, c, i) {
  const cleanName = String(c.name || "").replace(/\(分\)$/, "").trim();
  const total = Number(c.count) || 1;
  if (total <= 1) return `${cleanName}(1)`;
  const order = getGuestMemberOrderInSlot(getCur(), seatsArr, c, i);
  if (order <= 1) return `${cleanName}(${total})`;
  return `${cleanName}(${order}/${total})`;
}

// 帳票アプリ連携用JSON文字列の生成（氏名は名前のみ、1段下のメモ欄に (1/4)〜(4/4) を出力。貸し竿等は代表者1人目のみ、「前日場所取」は除外）
function buildExport32JsonString() {
  let b32 = null, b32Fish = "", b32Slot = null;
  for (const f of state.fishList) {
    const found = (state.fishData[f]?.boats || []).find(b => b.name === "32号船");
    if (found) { b32 = found; b32Fish = f; b32Slot = state.fishData[f]; break; }
  }
  if (!b32) return "";

  const mapSeatForExport = (seatsArr) => seatsArr.map((c, i) => {
    if (!c || c.type !== "ASSIGNED") return { seatNo: i + 1, name: "", note: "" };
    const cleanName = String(c.name || "").replace(/\(分\)$/, "").trim();
    const total = Number(c.count) || 1;
    const order = getGuestMemberOrderInSlot(b32Slot, seatsArr, c, i);
    const groupTag = total >= 2 ? `(${order}/${total})` : "";
    const cleanNote = order === 1 ? extractSeatAndExportNote(c.note) : "";
    const mergedNote = [groupTag, cleanNote].filter(Boolean).join(" ");
    return { seatNo: i + 1, name: cleanName, note: mergedNote };
  });

  return JSON.stringify({
    date: getTodayStr(),
    boat: "32号船",
    fish: b32Fish,
    left: mapSeatForExport(b32.leftSeats),
    right: mapSeatForExport(b32.rightSeats)
  }, null, 2);
}

// 座席確定・変更のたびに自動で共有領域へ上書き保存する
function syncExport32ToSharedStorage() {
  try {
    const jsonStr = buildExport32JsonString();
    if (jsonStr) {
      localStorage.setItem(SHARED_32, jsonStr);
    }
  } catch (e) {}
}

function save() {
  state.savedDate = getTodayStr();
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
  catch (e) { const copy = { ...state, ocrImage: null }; localStorage.setItem(STORE_KEY, JSON.stringify(copy)); }
  syncExport32ToSharedStorage();
}
function saveKey() { setSharedApiKey(document.getElementById("apiKeyInput").value); toast("APIキー保存完了（釣果記録アプリと共有）"); }
function toast(msg) { const t = document.getElementById("toast"); t.textContent = msg; t.style.display = "block"; clearTimeout(t._tm); t._tm = setTimeout(() => t.style.display = "none", 3200); }

function toggleMarkMode(mode) {
  const cur = getCur();
  state.markMode = (state.markMode === mode) ? null : mode;
  state.selShopBlockId = null;
  state.activeShopDraftBlockId = null;
  state.shopSlotSize = null;
  state.customSplitMode = false;
  render();
  const selG = getActiveGuests(cur).find(x => String(x.id) === String(state.selId));
  if (state.markMode === "BAG") toast("■ 荷物モードON：荷物が置いてある席をタップしてください（制限なし）");
  else if (state.markMode === "SHOP") {
    if (selG) toast(`店取りON（${selG.name}様 ${selG.count}名）：確保する席をタップしてください`);
    else toast("店取りON：人数枠をタップするか、席を直接タップしてください");
  } else {
    toast("席マーク入力をoffにしました");
  }
}

function selectShopSlotSize(sz) {
  const num = Number(sz);
  state.shopSlotSize = (state.shopSlotSize === num) ? null : num;
  state.selShopBlockId = null;
  state.activeShopDraftBlockId = null;
  render();
  if (state.shopSlotSize) toast(`${state.shopSlotSize}名枠を選択：確保する場所の席をタップしてください`);
  else toast("人数枠の選択を解除しました");
}

function deleteSelectedShopBlock() {
  if (!state.selShopBlockId) return;
  const curSlot = getCur();
  const blk = findShopBlockById(state.selShopBlockId, curSlot);
  if (!blk) { state.selShopBlockId = null; render(); return; }
  if (!confirm(`${blk.boatSummary} の「${blk.size}名枠」（${blk.actualLen}席分）を解除しますか？`)) return;
  pushUndo(`店取り ${blk.size}名枠の解除`);
  removeShopBlockById(curSlot, blk.blockId);
  state.selShopBlockId = null;
  save(); render();
  toast(`${blk.size}名枠を解除しました`);
}

function setCustomSplitMode(isSplit) {
  state.customSplitMode = Boolean(isSplit);
  state.activeShopDraftBlockId = null;
  render();
  toast(state.customSplitMode ? "バラバラ配置ON：1席ずつ好きな場所をタップしてください" : "連座（一括）に切り替えました");
}

function toggleCustomSplitMode() {
  setCustomSplitMode(!state.customSplitMode);
}

function toggleSeatEditMode() {
  state.seatEditMode = !state.seatEditMode;
  if (state.seatEditMode) {
    state.selId = null; state.selShopBlockId = null; state.activeShopDraftBlockId = null;
    state.markMode = null; state.shopSlotSize = null;
  }
  render();
}

function clearSel() {
  state.selId = null;
  state.selShopBlockId = null;
  state.activeShopDraftBlockId = null;
  state.markMode = null;
  state.shopSlotSize = null;
  state.customSplitMode = false;
  render();
}
function setView(v) { const cur = getCur(); cur.view = v; render(); }

function insertSeatAt(bIdx, sk, index) {
  const cur = getCur(), b = cur.boats[bIdx];
  if (!b) return;
  const capKey = sk === "leftSeats" ? "leftCap" : "rightCap", sideLabel = sk === "leftSeats" ? "左舷" : "右舷";
  if (b[sk].length >= 15) { toast("1舷あたりの最大席数（15席）に達しています"); return; }
  pushUndo(`${b.name} ${sideLabel}${index + 1}番前に1席挿入`);
  b[sk].splice(index, 0, null); b[capKey] = b[sk].length; save(); render();
  const posLabel = index >= b[sk].length - 1 ? "オオドモ（最後尾）" : `${index + 1}番の位置`;
  toast(`＋ ${b.name} ${sideLabel}の${posLabel}に1席追加しました`);
}

function deleteSeatAt(bIdx, sk, index) {
  const cur = getCur(), b = cur.boats[bIdx];
  if (!b) return;
  const capKey = sk === "leftSeats" ? "leftCap" : "rightCap", sideLabel = sk === "leftSeats" ? "左舷" : "右舷";
  if (b[sk].length <= 1) { toast("最低1席は必要です"); return; }
  const target = b[sk][index];
  if (target && target.type === "ASSIGNED") { toast(`${index + 1}番には ${target.name}様 が座っているため削除できません（先に移動か解除してください）`); return; }
  if (isMarkSeat(target)) {
    if (!confirm(`${b.name} ${sideLabel}${index + 1}番には「${formatMarkLabel(target)}」が入っています。この席ごと削除して後ろを詰めますか？`)) return;
  } else {
    if (!confirm(`${b.name} ${sideLabel}${index + 1}番の席を削除して、後ろの席を1つずつ前へ詰めますか？`)) return;
  }
  pushUndo(`${b.name} ${sideLabel}${index + 1}番を削除`);
  b[sk].splice(index, 1); b[capKey] = b[sk].length; save(); render();
  toast(`− ${b.name} ${sideLabel}${index + 1}番を削除し、後ろを詰めました`);
}

function canFitAll(boatsSnap, unplaced) {
  if (!unplaced || unplaced.length === 0) return true;
  let markedSlots = 0; const blocks = [];
  boatsSnap.forEach(b => ["leftSeats", "rightSeats"].forEach(sk => {
    let run = 0;
    b[sk].forEach(c => { if (c === null) run++; else { if (isMarkSeat(c)) markedSlots++; if (run > 0) { blocks.push(run); run = 0; } } });
    if (run > 0) blocks.push(run);
  }));
  const totalEmpty = blocks.reduce((a, b) => a + b, 0);
  const totalUnplacedNeed = unplaced.reduce((a, g) => a + Number(g.count || 0), 0);
  const netNeed = Math.max(0, totalUnplacedNeed - markedSlots);
  if (totalEmpty < netNeed) return false;
  if (netNeed === 0) return true;

  const sorted = [...unplaced].sort((a, b) => Number(b.count || 0) - Number(a.count || 0));
  function tryAssign(idx, remBlocks, remMarks) {
    if (idx === sorted.length) return true;
    const need = Number(sorted[idx].count || 1);
    const triedSizes = new Set();
    for (let k = 0; k < remBlocks.length; k++) {
      if (remBlocks[k] >= need && !triedSizes.has(remBlocks[k])) {
        triedSizes.add(remBlocks[k]);
        const nextBlocks = [...remBlocks]; nextBlocks[k] -= need;
        if (tryAssign(idx + 1, nextBlocks, remMarks)) return true;
      }
    }
    const markCover = Math.min(need, remMarks), remAfterMark = need - markCover, availEmpty = remBlocks.reduce((a, b) => a + b, 0);
    if (availEmpty >= remAfterMark) {
      if (remAfterMark === 0) { if (tryAssign(idx + 1, remBlocks, remMarks - markCover)) return true; }
      else {
        const nextBlocks = [...remBlocks].sort((a, b) => b - a);
        let leftToFill = remAfterMark;
        for (let k = 0; k < nextBlocks.length && leftToFill > 0; k++) { const take = Math.min(nextBlocks[k], leftToFill); nextBlocks[k] -= take; leftToFill -= take; }
        if (leftToFill === 0 && tryAssign(idx + 1, nextBlocks, remMarks - markCover)) return true;
      }
    }
    return false;
  }
  return tryAssign(0, blocks, markedSlots);
}

function evalPlace(bIdx, sk, start, guest) {
  const cur = getCur(), b = cur.boats[bIdx];
  if (!b || !b[sk]) return { valid: false };
  const arr = b[sk], st = Number(start), cnt = Number(guest.count) || 1;
  if (st < 0 || st + cnt > arr.length) return { valid: false };
  for (let i = st; i < st + cnt; i++) {
    if (arr[i] && arr[i].type === "ASSIGNED" && String(arr[i].guestId) !== String(guest.id)) return { valid: false };
  }
  const clone = JSON.parse(JSON.stringify(cur.boats));
  clone.forEach(boat => ["leftSeats", "rightSeats"].forEach(s => {
    boat[s] = boat[s].map(c => (c && c.type === "ASSIGNED" && String(c.guestId) === String(guest.id)) ? null : c);
  }));
  for (let i = st; i < st + cnt; i++) clone[bIdx][sk][i] = { type: "ASSIGNED", guestId: String(guest.id) };

  const unplaced = getActiveGuests(cur).map(g => {
    let assigned = 0;
    clone.forEach(boat => ["leftSeats", "rightSeats"].forEach(s => {
      boat[s].forEach(c => { if (c && c.type === "ASSIGNED" && String(c.guestId) === String(g.id)) assigned++; });
    }));
    const rem = Math.max(0, Number(g.count || 1) - assigned);
    return rem > 0 ? { ...g, count: rem } : null;
  }).filter(Boolean);

  return { valid: true, fits: canFitAll(clone, unplaced) };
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
    if (confirm(`${g.name} 様の店取り（${targets.length}席分）をまとめて本席確定していいですか？`)) {
      pushUndo(`${g.name}様の店取り${targets.length}席を一括確定`);
      targets.forEach(t => {
        curSlot.boats[t.bi][t.sk][t.si] = { type: "ASSIGNED", guestId: String(g.id), name: g.name, count: Number(g.count), note: g.note };
      });
      save(); render();
      toast(`${g.name} 様の席（${targets.length}席）をまとめて確定しました`);
    }
  }, 600);
}

function cancelSeatPress() { clearTimeout(shopLongPressTimer); }
function onSeatClickWrapper(bIdx, sk, idx) {
  if (shopLongPressFired) { shopLongPressFired = false; return; }
  handleSeatClick(bIdx, sk, idx);
}

function handleSeatClick(bIdx, sk, idx) {
  if (state.menuCollapsed) return;
  const curSlot = getCur(), boat = curSlot.boats[bIdx];
  if (!boat || !boat[sk]) return;
  const seatIdx = Number(idx), cur = boat[sk][seatIdx], sideLabel = sk === "leftSeats" ? "左舷" : "右舷";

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
          pushUndo(`店取り ${sz}名枠の1席解除`);
          curSlot.boats[bIdx][sk][seatIdx] = null;
          const afterBlk = findShopBlockById(draftBlk.blockId, curSlot);
          if (!afterBlk) state.activeShopDraftBlockId = null;
          save(); render();
          toast(`${sz}名枠の1席を解除（現在 ${afterBlk ? afterBlk.actualLen : 0}/${sz}席）`);
          return;
        }

        if (cur && isMarkSeat(cur)) {
          toast("すでに他の荷物・店取りが入っている席です"); return;
        }

        const blockIdToUse = draftBlk ? draftBlk.blockId : makeUniqueId("sblk");
        const nextPos = draftBlk ? (draftBlk.actualLen + 1) : 1;
        pushUndo(`店取り ${sz}名枠のバラバラ配置(${nextPos}/${sz})`);
        curSlot.boats[bIdx][sk][seatIdx] = {
          type: "SHOP",
          blockId: blockIdToUse,
          blockSize: sz,
          blockPos: nextPos,
          holderId: "",
          holderName: "",
          holderCount: 0
        };

        if (nextPos >= sz) {
          state.activeShopDraftBlockId = null;
          state.customSplitMode = false;
          save(); render();
          toast(`${sz}名枠（全${sz}席）のバラバラ確保が完了しました`);
        } else {
          state.activeShopDraftBlockId = blockIdToUse;
          save(); render();
          toast(`${sz}名枠：${nextPos}/${sz}席 確保（残り ${sz - nextPos}席）`);
        }
        return;
      }

      if (sz > currentLen) {
        toast(`${sz}名枠は片舷（${currentLen}席）に入りきりません。「バラバラ配置」に切り替えてください`); return;
      }
      if (cur && isShopSeat(cur) && cur.blockId && !cur.holderId) {
        state.markMode = null;
        state.shopSlotSize = null;
        state.selShopBlockId = String(cur.blockId);
        render();
        const blk = findShopBlockById(state.selShopBlockId, curSlot);
        toast(`${blk ? blk.size : ""}名枠を選択中（移動先の席をタップ、または再タップで削除）`);
        return;
      }

      let st = seatIdx;
      if (st + sz > currentLen) st = Math.max(0, currentLen - sz);
      if (!canPlaceShopBlockAt(bIdx, sk, st, sz, null, null)) {
        toast(`他の確定客や荷物・店取りと重なるため ${sz}名枠を置けません`); return;
      }

      const newBlockId = makeUniqueId("sblk");
      pushUndo(`店取り ${sz}名枠の配置`);
      const targetArr = curSlot.boats[bIdx][sk];
      for (let i = st; i < st + sz; i++) {
        targetArr[i] = {
          type: "SHOP",
          blockId: newBlockId,
          blockSize: sz,
          blockPos: i - st + 1,
          holderId: "",
          holderName: "",
          holderCount: 0
        };
      }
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
          pushUndo(`${holderName}様の店取り1席解除`);
          curSlot.boats[bIdx][sk][seatIdx] = null;
          save(); render();
          toast(`${holderName}様の店取り1席を解除（現在 ${countShopSeatsForGuest(selHolder.id)}/${holderCount}席）`);
          return;
        }
        if (countShopSeatsForGuest(selHolder.id) >= holderCount) {
          toast(`${holderName} 様の店取りは上限（${holderCount}席）に達しています`); return;
        }
        if (cur && isMarkSeat(cur)) {
          if (!confirm(`${boat.name} ${sideLabel}${seatIdx + 1}番の「${formatMarkLabel(cur)}」を「${holderName}(${holderCount})」に変更しますか？`)) return;
        }
        pushUndo(`${holderName}様の店取り1席入力`);
        curSlot.boats[bIdx][sk][seatIdx] = { type: "SHOP", holderId: String(selHolder.id), holderName, holderCount };
        const afterShop = countShopSeatsForGuest(selHolder.id);
        if (afterShop >= holderCount) {
          state.selId = null; state.markMode = null; state.customSplitMode = false;
          save(); render();
          toast(`${holderName}様（全${holderCount}名）の店取りが完了しました`);
        } else {
          save(); render();
          toast(`${holderName}様：店取り ${afterShop}/${holderCount}席（残り ${holderCount - afterShop}席）`);
        }
        return;
      }

      if (cur && isShopSeat(cur) && String(cur.holderId) === String(selHolder.id)) {
        if (!confirm(`${holderName}様（${holderCount}名）の店取りをすべて解除しますか？`)) return;
        pushUndo(`${holderName}様の店取り解除`);
        clearMarksForGuestInSlot(curSlot, selHolder.id);
        state.selId = null; state.markMode = null;
        save(); render();
        toast(`${holderName}様の店取りを解除しました`);
        return;
      }

      if (holderCount > currentLen) {
        toast(`${holderName}様は${holderCount}名のため片舷に入りきりません。「バラバラ配置」に切り替えてください`); return;
      }

      let st = seatIdx;
      if (st + holderCount > currentLen) st = Math.max(0, currentLen - holderCount);
      if (!canPlaceShopBlockAt(bIdx, sk, st, holderCount, null, selHolder.id)) {
        toast(`他の確定客や荷物・店取りと重なるため一括確保できません。分ける場合は「バラバラ配置」に切り替えてください`); return;
      }

      pushUndo(`${holderName}様(${holderCount}名)の店取り一括確保`);
      clearMarksForGuestInSlot(curSlot, selHolder.id);
      const targetArr = curSlot.boats[bIdx][sk];
      for (let i = st; i < st + holderCount; i++) {
        targetArr[i] = { type: "SHOP", holderId: String(selHolder.id), holderName, holderCount };
      }
      state.selId = null; state.markMode = null; state.customSplitMode = false;
      save(); render();
      toast(`${holderName}様(${holderCount}名)を ${boat.name} ${sideLabel}${st + 1}番〜 に店取り確保しました`);
      return;
    }

    const holderName = selHolder ? selHolder.name : "", holderCount = selHolder ? Number(selHolder.count) : 0;
    if (cur && cur.type === state.markMode) {
      if (cur.blockId && !cur.holderId) {
        const blk = findShopBlockById(cur.blockId, curSlot);
        if (blk) {
          if (!confirm(`${blk.boatSummary} の「${blk.size}名枠」（${blk.actualLen}席分）をまとめて解除しますか？`)) return;
          pushUndo(`店取り ${blk.size}名枠の解除`);
          removeShopBlockById(curSlot, blk.blockId);
          save(); render();
          toast(`${blk.size}名枠を解除しました`);
          return;
        }
      }
      const oldDesc = formatMarkLabel(cur);
      if (!confirm(`${boat.name} ${sideLabel}${seatIdx + 1}番の「${oldDesc}」を解除しますか？`)) return;
      pushUndo(`${oldDesc}の解除`); curSlot.boats[bIdx][sk][seatIdx] = null; save(); render();
      toast(`${oldDesc}を解除しました`); return;
    }
    if (cur && isMarkSeat(cur) && cur.type !== state.markMode) {
      const oldDesc = formatMarkLabel(cur), newDesc = formatMarkLabel({ type: state.markMode, holderName, holderCount });
      if (!confirm(`${boat.name} ${sideLabel}${seatIdx + 1}番の「${oldDesc}」を「${newDesc}」に変更しますか？`)) return;
    }
    const newMark = { type: state.markMode, holderId: selHolder ? String(selHolder.id) : "", holderName, holderCount };
    pushUndo(`${formatMarkLabel(newMark)}の入力`); curSlot.boats[bIdx][sk][seatIdx] = newMark; save(); render();
    toast(`${boat.name} ${sideLabel}${seatIdx + 1}番に「${formatMarkLabel(newMark)}」を記録`); return;
  }

  if (state.selShopBlockId) {
    const blk = findShopBlockById(state.selShopBlockId, curSlot);
    if (!blk) { state.selShopBlockId = null; render(); return; }

    if (cur && isShopSeat(cur) && String(cur.blockId) === String(blk.blockId)) {
      if (!confirm(`${blk.boatSummary} の「${blk.size}名枠」（${blk.actualLen}席分）を解除しますか？`)) return;
      pushUndo(`店取り ${blk.size}名枠の解除`);
      removeShopBlockById(curSlot, blk.blockId);
      state.selShopBlockId = null;
      save(); render();
      toast(`${blk.size}名枠を解除しました`);
      return;
    }

    const sz = blk.actualLen;
    const currentLen = curSlot.boats[bIdx][sk].length;
    if (sz > currentLen) {
      toast(`${sz}名枠は片舷（${currentLen}席）に入りきりません`); return;
    }
    let st = seatIdx;
    if (st + sz > currentLen) st = Math.max(0, currentLen - sz);
    if (!canPlaceShopBlockAt(bIdx, sk, st, sz, blk.blockId, null)) {
      toast(`他の確定客や荷物・店取りと重なるため移動できません`); return;
    }

    pushUndo(`店取り ${sz}名枠を ${boat.name} ${sideLabel}${st + 1}番〜 へ移動`);
    removeShopBlockById(curSlot, blk.blockId);
    const targetArr = curSlot.boats[bIdx][sk];
    for (let i = st; i < st + sz; i++) {
      targetArr[i] = {
        type: "SHOP",
        blockId: blk.blockId,
        blockSize: blk.size,
        blockPos: i - st + 1,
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
    if (!g) { state.selId = null; state.customSplitMode = false; render(); return; }

    if (state.customSplitMode) {
      if (cur && cur.type === "ASSIGNED" && String(cur.guestId) === String(g.id)) {
        pushUndo(`${g.name}様の1席解除`); curSlot.boats[bIdx][sk][seatIdx] = null; save(); render();
        toast(`${g.name}様の1席を解除（現在 ${countAssignedSeatsForGuest(g.id)}/${g.count}名）`); return;
      }
      if (cur && cur.type === "ASSIGNED") { toast(`${cur.name}様が確定済みの席です`); return; }
      const alreadyCnt = countAssignedSeatsForGuest(g.id);
      if (alreadyCnt >= Number(g.count)) { toast(`${g.name}様はすでに全員分（${g.count}名）配置済みです`); return; }
      if (isMarkSeat(cur)) {
        if (!confirm(`${boat.name} ${sideLabel}${seatIdx + 1}番の「${formatMarkLabel(cur)}」を上書きして ${g.name}様（1名分）を配置しますか？`)) return;
      }
      pushUndo(`${g.name}様の個別1席配置`);
      curSlot.boats[bIdx][sk][seatIdx] = { type: "ASSIGNED", guestId: String(g.id), name: g.name, count: Number(g.count), note: g.note };
      const afterCnt = alreadyCnt + 1;
      if (afterCnt >= Number(g.count)) {
        state.selId = null; state.customSplitMode = false; save(); render();
        toast(`${g.name}様（全${g.count}名）のバラバラ配置が完了しました`);
      } else {
        save(); render();
        toast(`${g.name}様：${afterCnt}/${g.count}名 配置（残り ${g.count - afterCnt}名）`);
      }
      return;
    }

    if (cur && cur.type === "ASSIGNED" && String(cur.guestId) === String(g.id)) {
      if (!confirm(`${g.name}様（${g.count}名）の座席確定を解除しますか？`)) return;
      pushUndo(`${g.name}様の解除`); removeGuest(g.id); state.selId = null; state.customSplitMode = false; save(); render();
      toast(`${g.name}様を解除しました`); return;
    }

    const cnt = Number(g.count) || 1, currentLen = curSlot.boats[bIdx][sk].length;

    if (cur && isShopSeat(cur) && cur.blockId && !cur.holderId) {
      const blk = findShopBlockById(cur.blockId, curSlot);
      if (blk && blk.actualLen === cnt) {
        if (!confirm(`${blk.boatSummary} の「${blk.size}名枠」に ${g.name}様（${cnt}名）を本席確定しますか？`)) return;
        pushUndo(`${g.name}様(${cnt}名)を店取り枠へ本席確定`);
        removeGuest(g.id);
        blk.locs.forEach(loc => {
          curSlot.boats[loc.bIdx][loc.sk][loc.index] = {
            type: "ASSIGNED",
            guestId: String(g.id),
            name: g.name,
            count: cnt,
            note: g.note
          };
        });
        state.selId = null;
        state.customSplitMode = false;
        save(); render();
        toast(`${g.name}様(${cnt}名)を本席確定しました`);
        return;
      }
    }

    if (cnt > currentLen) {
      toast(`${g.name}様は${cnt}名のため片舷に入りきりません。「バラバラ配置」に切り替えて左右に分けてください`); return;
    }

    let st = seatIdx;
    if (st + cnt > currentLen) st = Math.max(0, currentLen - cnt);
    const ev = evalPlace(bIdx, sk, st, g);
    if (!ev.valid) {
      toast(`他の確定済みのお客様と重なるため配置できません。分ける場合は「バラバラ配置」に切り替えてください`); return;
    }
    if (!ev.fits) {
      if (!confirm(`この配置だと後続グループが並んで座れません。\nこのまま ${g.name}様(${cnt}名) を案内しますか？`)) return;
    }

    let overlappingMarks = 0;
    for (let i = st; i < st + cnt; i++) if (isMarkSeat(curSlot.boats[bIdx][sk][i])) overlappingMarks++;
    if (overlappingMarks > 0) {
      if (!confirm(`この場所には「荷物」または「店取り」が${overlappingMarks}席含まれています。上書きして ${g.name}様(${cnt}名) を配置しますか？`)) return;
    }

    pushUndo(`${g.name}様の配置`); removeGuest(g.id);
    const targetArr = curSlot.boats[bIdx][sk];
    for (let i = st; i < st + cnt; i++) {
      targetArr[i] = { type: "ASSIGNED", guestId: String(g.id), name: g.name, count: cnt, note: g.note };
    }
    state.selId = null; state.customSplitMode = false; save(); render();
    toast(`${g.name}様(${cnt}名)を ${boat.name} ${sideLabel}${st + 1}番〜 に確定`); return;
  }

  if (cur && cur.type === "ASSIGNED") {
    state.selId = String(cur.guestId);
    state.selShopBlockId = null;
    const assignedNow = countAssignedSeatsForGuest(cur.guestId);
    const gObj = getActiveGuests(curSlot).find(x => String(x.id) === String(cur.guestId));
    state.customSplitMode = !!(gObj && assignedNow > 0 && assignedNow < Number(gObj.count));
    render();
    toast(`${cur.name}様を選択中（移動先タップ、または再タップで解除）`); return;
  }

  if (cur && isShopSeat(cur) && cur.blockId && !cur.holderId) {
    state.selShopBlockId = String(cur.blockId);
    state.selId = null;
    const blk = findShopBlockById(state.selShopBlockId, curSlot);
    render();
    toast(`${blk ? blk.size : ""}名枠を選択中（移動先の席をタップ、または再タップで削除）`);
    return;
  }

  if (isMarkSeat(cur)) {
    const label = formatMarkLabel(cur);
    if (isShopSeat(cur) && cur.holderId) {
      const cntHolder = countShopSeatsForGuest(cur.holderId);
      if (!confirm(`「${label}」（${cntHolder}席分）の店取りを解除しますか？`)) return;
      pushUndo(`${label}の店取り解除`);
      clearMarksForGuestInSlot(curSlot, cur.holderId);
      save(); render();
      toast(`${label}の店取りを解除しました`);
      return;
    }
    if (!confirm(`${boat.name} ${sideLabel}${seatIdx + 1}番の「${label}」を解除しますか？`)) return;
    pushUndo(`${label}の解除`); curSlot.boats[bIdx][sk][seatIdx] = null; save(); render();
    toast(`${label}を解除しました`); return;
  }

  toast("下の「予約一覧」からお名前を選ぶか、「店取り」で人数枠を確保してください");
}

function formatMarkLabel(c) {
  if (!c) return "";
  if (c.type === "BAG") {
    return c.holderName ? (c.holderCount ? `■ 荷物 ${c.holderName}(${c.holderCount})` : `■ 荷物 ${c.holderName}`) : "■ 荷物";
  }
  if (c.blockId && !c.holderName) {
    return `${c.blockSize || ""}名枠`;
  }
  return c.holderName ? (c.holderCount ? `${c.holderName}(${c.holderCount})` : `${c.holderName}`) : "店取り";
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

function autoAssign() {
  const cur = getCur();
  const unplaced = getActiveGuests(cur)
    .map(g => ({ ...g, remNeed: Math.max(0, Number(g.count) - countAssignedSeatsForGuest(g.id)) }))
    .filter(g => g.remNeed > 0)
    .sort((a, b) => b.remNeed - a.remNeed);
  if (unplaced.length === 0) { toast("全員すでに確定済みです"); return; }

  let pureEmptyTotal = 0, protectedMarks = 0;
  cur.boats.forEach(b => ["leftSeats", "rightSeats"].forEach(sk => {
    b[sk].forEach(c => { if (c === null) pureEmptyTotal++; else if (isMarkSeat(c)) protectedMarks++; });
  }));

  const totalNeed = unplaced.reduce((a, g) => a + g.remNeed, 0);
  if (pureEmptyTotal < totalNeed) {
    if (protectedMarks > 0) {
      alert(`空き席が足りません。\n\n未配置の残り人数：${totalNeed}名\n空いている席：${pureEmptyTotal}席\n保護中の「■荷物・店取り」：${protectedMarks}席\n\n荷物・店取りの席は勝手に消さない設定になっています。先に荷物・店取りの席へお客様を割り当てるか、解除してから再度押してください。`);
    } else {
      alert(`船の空き席（${pureEmptyTotal}席）が未配置の人数（${totalNeed}名）より不足しています。座席数を増やすか調整してください。`);
    }
    return;
  }

  if (!confirm(`「${cur.fish}」の未配置残り${unplaced.length}組（計${totalNeed}名）を、空いている席へ自動振り分けしますか？\n（※「■ 荷物」「店取り」の席はそのまま保護されます）`)) return;

  pushUndo(`${cur.fish} 残り自動振り分け`);
  const runs = () => {
    const r = [];
    cur.boats.forEach((b, bIdx) => ["leftSeats", "rightSeats"].forEach(sk => {
      let st = -1;
      b[sk].forEach((c, i) => {
        if (c === null) { if (st === -1) st = i; }
        else { if (st !== -1) { r.push({ bIdx, sk, st, len: i - st }); st = -1; } }
      });
      if (st !== -1) r.push({ bIdx, sk, st, len: b[sk].length - st });
    }));
    return r;
  };

  let splits = 0;
  for (const g of unplaced) {
    const cnt = g.remNeed, fit = runs().filter(r => r.len >= cnt).sort((a, b) => a.len - b.len);
    if (fit.length > 0) {
      const t = fit[0], arr = cur.boats[t.bIdx][t.sk];
      for (let i = t.st; i < t.st + cnt; i++) arr[i] = { type: "ASSIGNED", guestId: String(g.id), name: g.name, count: Number(g.count), note: g.note };
    } else {
      splits++; let rem = cnt;
      for (const r of runs().sort((a, b) => b.len - a.len)) {
        if (rem <= 0) break;
        const take = Math.min(r.len, rem), arr = cur.boats[r.bIdx][r.sk];
        for (let i = r.st; i < r.st + take; i++) arr[i] = { type: "ASSIGNED", guestId: String(g.id), name: `${g.name}(分)`, count: Number(g.count), note: g.note };
        rem -= take;
      }
    }
  }

  state.selId = null; state.selShopBlockId = null; state.activeShopDraftBlockId = null;
  state.customSplitMode = false; closeModal("guestListModal"); save(); render();
  toast(splits > 0 ? `連番空き不足のため${splits}組が分かれて確定しました` : "残り全員の座席を確定しました");
}

function getFullyPlacedIds() {
  const cur = getCur(), ids = new Set();
  getActiveGuests(cur).forEach(g => { if (countAssignedSeatsForGuest(g.id) >= Number(g.count)) ids.add(String(g.id)); });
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
  const nxt = Number(b[k]) + d;
  if (nxt < 1 || nxt > 15) return;
  if (d < 0) {
    const lastSeat = b[sk][b[sk].length - 1];
    if (lastSeat && lastSeat.type === "ASSIGNED") { toast(`一番後ろに ${lastSeat.name}様 が座っているため減らせません`); return; }
  }
  pushUndo(`${b.name}の人数変更`);
  b[k] = nxt;
  while (b[sk].length < nxt) b[sk].push(null);
  if (b[sk].length > nxt) b[sk].length = nxt;
  save(); render();
}

function swapCaps(bIdx) {
  const cur = getCur(), b = cur.boats[bIdx], tmp = Number(b.leftCap);
  pushUndo(`${b.name}の左右入替`);
  b.leftCap = Number(b.rightCap); b.rightCap = tmp;
  while (b.leftSeats.length < b.leftCap) b.leftSeats.push(null);
  b.leftSeats.length = b.leftCap;
  while (b.rightSeats.length < b.rightCap) b.rightSeats.push(null);
  b.rightSeats.length = b.rightCap;
  save(); render(); toast("左右の定員を入れ替えました");
}

function blkTitle(blk) {
  return `${blk.size}名枠`;
}

function renderSideSeatsColumn(bi, sk, seatsArr, tot, hl) {
  const editMode = !state.menuCollapsed && state.seatEditMode;
  let html = "";
  seatsArr.forEach((c, i) => {
    if (editMode) html += `<button type="button" class="insert-slot-btn" onclick="insertSeatAt(${bi},'${sk}',${i})">＋ ${i + 1}番の前に1席挿入</button>`;
    html += `<div class="seat-row-box">${seatBtnHtml(bi, sk, seatsArr, c, i, tot, hl[`${bi}-${sk}-${i}`])}${editMode ? `<button type="button" class="del-slot-btn" onclick="deleteSeatAt(${bi},'${sk}',${i})">− ${i + 1}番を削除して詰める</button>` : ""}</div>`;
  });
  if (editMode) html += `<button type="button" class="insert-slot-btn" onclick="insertSeatAt(${bi},'${sk}',${seatsArr.length})">＋ オオドモ（最後尾）に1席追加</button>`;
  return html;
}

function miniBtnHtml(bi, sk, seatsArr, c, i, h) {
  let cls = "mini-seat", txt = "空";
  if (c) {
    if (c.type === "BAG") {
      cls += " bag";
      txt = c.holderName ? `■ ${c.holderName}(${c.holderCount || ""})` : "■ 荷物";
    } else if (c.type === "SHOP" || c.type === "HOLD") {
      cls += " shop";
      if (c.blockId && state.selShopBlockId && String(c.blockId) === String(state.selShopBlockId)) cls += " slot-selected";
      const seq = getSeatSequenceInfo(seatsArr, i);
      if (seq && seq.groupLen >= 2 && seq.posInGroup >= 2) {
        cls += " is-cont";
        txt = `<span class="shop-dot-mark">●</span> ${seq.label} (${seq.posInGroup}/${seq.groupLen})`;
      } else if (c.holderName) {
        const label = c.holderCount ? `${c.holderName}(${c.holderCount})` : `${c.holderName}`;
        txt = `<span class="shop-dot-mark">●</span> ${label}`;
      } else if (c.blockId) {
        txt = `<span class="shop-dot-mark">●</span> ${c.blockSize || ""}名枠`;
      } else {
        txt = `<span class="shop-dot-mark">●</span> 店取り`;
      }
    } else {
      cls += " assigned";
      txt = formatAssignedGuestLabel(seatsArr, c, i);
    }
  } else if (h) {
    cls += " " + h;
    if (h === "fit-shop-ok") txt = "+ 確保OK";
    else txt = h === "fit-ok" ? "+ 案内OK" : "並び不可";
  }
  return `<button type="button" class="${cls}" onpointerdown="startSeatPress(${bi},'${sk}',${i})" onpointerup="cancelSeatPress()" onpointerleave="cancelSeatPress()" onpointercancel="cancelSeatPress()" onclick="onSeatClickWrapper(${bi},'${sk}',${i})"><span class="mini-seat-num">${i + 1}</span><span style="flex:1;text-align:center;word-break:break-word;line-height:1.2;">${txt}</span></button>`;
}

function seatBtnHtml(bi, sk, seatsArr, c, i, tot, h) {
  let cls = "seat", body = `<div class="s-name s-empty">空席</div>`;
  const pos = i === 0 ? "1 (ミヨシ)" : (i === tot - 1 ? `${i + 1} (オオドモ)` : `${i + 1}`);
  if (c) {
    if (c.type === "BAG") {
      cls += " bag";
      const who = c.holderName ? `<div class="s-holder" style="color:#e0f2fe;">${c.holderName}様${c.holderCount ? ` (${c.holderCount}名)` : ""}</div>` : "";
      body = `<div class="s-name" style="color:var(--bag-tx);font-size:19px;">■ 荷物</div>${who}`;
    } else if (c.type === "SHOP" || c.type === "HOLD") {
      cls += " shop";
      if (c.blockId && state.selShopBlockId && String(c.blockId) === String(state.selShopBlockId)) cls += " slot-selected";
      const seq = getSeatSequenceInfo(seatsArr, i);
      if (seq && seq.groupLen >= 2 && seq.posInGroup >= 2) {
        cls += " is-cont";
        body = `<div class="s-holder-cont"><span class="shop-dot-mark">●</span> ${seq.label} (${seq.posInGroup}/${seq.groupLen})</div>`;
      } else if (c.holderName) {
        const label = c.holderCount ? `${c.holderName}(${c.holderCount})` : `${c.holderName}`;
        body = `<div class="s-shop-center"><div class="s-holder"><span class="shop-dot-mark">●</span> ${label}</div></div>`;
      } else if (c.blockId) {
        body = `<div class="s-shop-center"><div class="s-holder"><span class="shop-dot-mark">●</span> ${c.blockSize || ""}名枠</div></div>`;
      } else {
        body = `<div class="s-shop-center"><div class="s-shop-dot"><span class="shop-dot-mark">●</span> 店取り</div></div>`;
      }
    } else {
      cls += " assigned";
      const guestLabel = formatAssignedGuestLabel(seatsArr, c, i);
      const order = getGuestMemberOrderInSlot(getCur(), seatsArr, c, i);
      const seatCleanNote = order === 1 ? extractSeatAndExportNote(c.note) : "";
      const bdg = seatCleanNote ? seatCleanNote.split("/").map(n => `<span class="badge">${n.trim()}</span>`).join("") : "";
      body = `<div class="s-name">${guestLabel}</div>${bdg ? `<div class="s-badges">${bdg}</div>` : ""}`;
    }
  } else if (h) {
    cls += " " + h;
    if (h === "fit-shop-ok") {
      body = `<div class="s-name" style="color:#6ee7b7;font-size:17px;">+ 確保OK</div>`;
    } else {
      body = h === "fit-ok" ? `<div class="s-name" style="color:#6ee7b7;font-size:17px;">+ 案内OK</div>` : `<div class="s-warn-msg">この配置だと後続グループが並んで座れません</div>`;
    }
  }
  return `<button type="button" class="${cls}" onpointerdown="startSeatPress(${bi},'${sk}',${i})" onpointerup="cancelSeatPress()" onpointerleave="cancelSeatPress()" onpointercancel="cancelSeatPress()" onclick="onSeatClickWrapper(${bi},'${sk}',${i})"><div class="s-pos">${pos}</div>${body}</button>`;
}
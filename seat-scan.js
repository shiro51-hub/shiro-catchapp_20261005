// ===== 【スキャン・予約一覧・画面初期化】seat-scan.js =====

function normalizeParsedName(rawName) {
  return String(rawName || "")
    .replace(/（\s*L\s*）/gi, "（L）")
    .replace(/\(\s*L\s*\)/gi, "(L)")
    .trim();
}

function isNameUnknownValue(name, flag) {
  if (flag === true) return true;
  const s = String(name || "").trim();
  if (!s) return true;
  if (/^(?:不明|未確定|要確認|名前不明|名前未確認|[?？]+)$/.test(s)) return true;
  return false;
}

function normalizeParsedSubText(rawSub) {
  const s = String(rawSub || "").trim();
  if (!s) return "";
  return s
    .replace(/（\s*電車\s*）|\(\s*電車\s*\)|電車/g, "T")
    .replace(/\s+/g, " ")
    .trim();
}

function parseParsedMemoAndHint(rawNote, rawSub) {
  const noteOnly = String(rawNote || "").trim();
  if (!noteOnly) return { note: "", countHint: null };

  const subTokens = new Set(
    normalizeParsedSubText(rawSub)
      .split(/[\s/／,、]+/)
      .map(s => s.replace(/[()（）]/g, "").toUpperCase())
      .filter(Boolean)
  );

  let countHint = null;
  const parts = [];

  const boatSeatMatch = noteOnly.match(/(31|32|27|25)\s*(?:号船|号線)?\s*(?:[／/・,\s]*)?\s*(\d{1,2})\s*席/);
  if (boatSeatMatch) {
    const boatNum = boatSeatMatch[1];
    const seatNum = parseInt(boatSeatMatch[2], 10);
    parts.push(`${boatNum}号船 ${seatNum}席`);
    if (seatNum >= 1 && seatNum <= 15) countHint = seatNum;
  } else {
    const boatOnlyMatches = [...noteOnly.matchAll(/(?:^|[\s/／,、])(31|32|27|25)(?:\s*(?:号船|号線))?(?=$|[\s/／,、])/g)];
    if (boatOnlyMatches.length > 0) {
      const boatLabels = [...new Set(boatOnlyMatches.map(m => `${m[1]}号船`))];
      parts.push(boatLabels.join("・"));
    }
  }

  const cleanedRest = noteOnly
    .replace(/(31|32|27|25)\s*(?:号船|号線)?\s*(?:[／/・,\s]*)?\s*(\d{1,2})\s*席/g, "")
    .replace(/(?:^|[\s/／,、])(31|32|27|25)(?:\s*(?:号船|号線))?(?=$|[\s/／,、])/g, " ")
    .replace(/[（(]\s*L\s*[）)]/gi, " ")
    .replace(/[／/・,、]+/g, " / ")
    .split("/")
    .map(seg =>
      seg
        .trim()
        .split(/\s+/)
        .filter(tok => {
          const norm = tok.replace(/[()（）]/g, "").toUpperCase();
          if (!norm) return false;
          if (norm === "T" || norm === "L") return false;
          if (subTokens.has(norm)) return false;
          return true;
        })
        .join(" ")
    )
    .filter(Boolean);

  cleanedRest.forEach(item => {
    if (!parts.includes(item)) parts.push(item);
  });

  return {
    note: parts.join(" / ").trim(),
    countHint
  };
}

function parseStrictGuestCount(rawCount, rawNoteText) {
  if (rawCount === null || rawCount === undefined) return null;
  if (typeof rawCount === "boolean") return null;
  const str = String(rawCount).trim();
  if (!str) return null;
  if (/[?？不明未定確認曖昧]/.test(str)) return null;
  if (!/^\d{1,2}$/.test(str)) return null;
  const num = Number(str);
  if (!Number.isInteger(num) || num < 1 || num > 15) return null;
  if (rawNoteText && /(?:人数不明|何名\?|要確認)/.test(String(rawNoteText))) return null;
  return num;
}

function getGuestCountValue(g) {
  if (!g || g.count === null || g.count === undefined || g.count === "") return null;
  const n = Number(g.count);
  return Number.isInteger(n) && n >= 1 ? n : null;
}

function isGuestCountUnknown(g) {
  if (!g || isGuestCancelled(g)) return false;
  return getGuestCountValue(g) === null;
}

function isGuestNameUnknown(g) {
  if (!g || isGuestCancelled(g)) return false;
  return isNameUnknownValue(g.name, g.nameUnknown);
}

function isGuestNeedsConfirm(g) {
  return isGuestCountUnknown(g) || isGuestNameUnknown(g);
}

function hasUnconfirmedGuests(guests) {
  return (guests || []).some(g => isGuestNeedsConfirm(g));
}

function formatGuestCountLabel(g) {
  const v = getGuestCountValue(g);
  return v !== null ? `${v}名` : "?名";
}

function formatGuestNameLabel(g) {
  if (!g) return "";
  if (isGuestNameUnknown(g)) return g.name && !isNameUnknownValue(g.name, false) ? g.name : "名前未確認";
  return g.name;
}

function migrateOldSingleFishState(parsed) {
  const fishName = "カワハギ";
  const slot = createEmptyFishSlot(fishName);
  slot.step = parsed.step || "verify";
  slot.ocrWrittenTotal = parsed.ocrWrittenTotal || null;
  slot.view = "overview";
  slot.boats = sortBoatsByStandardOrder(parsed.boats || []);
  slot.guests = normalizeGuests(parsed.guests || []);
  return {
    savedDate: getTodayStr(),
    ocrLoaded: slot.guests.length > 0 || Boolean(parsed.ocrLoaded),
    ocrImage: parsed.ocrImage || null,
    menuCollapsed: Boolean(parsed.menuCollapsed),
    parsedSheetOpen: Boolean(parsed.parsedSheetOpen),
    placedGuestsOpen: false,
    sortMode: parsed.sortMode === "asc" ? "asc" : "desc",
    markMode: null,
    shopSlotSize: null,
    activeShopDraftBlockId: null,
    selShopBlockId: null,
    customSplitMode: false,
    seatEditMode: false,
    guestEditMode: false,
    selId: null,
    activeFish: fishName,
    fishList: [fishName],
    fishData: { [fishName]: slot }
  };
}

function init() {
  const today = getTodayStr();
  const saved = localStorage.getItem(STORE_KEY) || localStorage.getItem("yamashitamaru_seat_flow_v17") || localStorage.getItem("yamashitamaru_seat_flow_v16");
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      const isNewFormat = Boolean(parsed.fishData && Array.isArray(parsed.fishList));
      const hasData = isNewFormat
        ? parsed.fishList.some(f => {
            const fd = parsed.fishData[f];
            return fd && ((fd.guests && fd.guests.length > 0) || (fd.boats && fd.boats.length > 0 && fd.step === "seats"));
          })
        : ((parsed.guests && parsed.guests.length > 0) || (parsed.boats && parsed.boats.length > 0 && parsed.step === "seats"));

      let useRestored = true;
      if (parsed.savedDate && parsed.savedDate !== today && hasData) {
        const parts = parsed.savedDate.split("-");
        const label = parts.length === 3 ? `${Number(parts[1])}/${Number(parts[2])}` : parsed.savedDate;
        useRestored = !confirm(`前日（${label}）のデータが残っています。\nリセットして新しく始めますか？\n\n・OK：すべて消去して新しく始める\n・キャンセル：前日のデータをそのまま使う`);
      }

      if (!useRestored) {
        state.savedDate = today;
        save();
      } else if (isNewFormat) {
        state = {
          ...state,
          ...parsed,
          savedDate: today,
          sortMode: parsed.sortMode === "asc" ? "asc" : "desc",
          selShopBlockId: null,
          shopSlotSize: null,
          activeShopDraftBlockId: null,
          customSplitMode: false,
          guestEditMode: false
        };
        state.fishList.forEach(f => {
          if (state.fishData[f]) {
            state.fishData[f].guests = normalizeGuests(state.fishData[f].guests);
            state.fishData[f].boats = sortBoatsByStandardOrder(state.fishData[f].boats || []);
            state.fishData[f].view = "overview";
          }
        });
        if (state.ocrImage) lastOcrImageDataUrl = state.ocrImage;
        const cur = getCur();
        if (cur.boats && cur.boats.length > 0) {
          draftBoats = cur.boats.map(b => ({ name: b.name, leftCap: Number(b.leftCap), rightCap: Number(b.rightCap) }));
        }
        save();
      } else {
        state = migrateOldSingleFishState(parsed);
        if (state.ocrImage) lastOcrImageDataUrl = state.ocrImage;
        const cur = getCur();
        if (cur.boats && cur.boats.length > 0) {
          draftBoats = cur.boats.map(b => ({ name: b.name, leftCap: Number(b.leftCap), rightCap: Number(b.rightCap) }));
        }
        save();
      }
    } catch (e) {}
  }
  document.getElementById("apiKeyInput").value = getSharedApiKey();
  refreshActiveModelDisplay();
  render();
}

function switchSettingsTab(paneId) {
  document.querySelectorAll("#settingsTabsBar .set-tab").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.pane === paneId);
  });
  document.querySelectorAll("#setupModal .set-pane").forEach(p => {
    p.classList.toggle("active", p.id === paneId);
  });
}

function cleanupEmptyFishSlot(fishName, preferredNextFish) {
  const slot = state.fishData[fishName];
  if (!slot) return false;
  const activeCount = getActiveGuests(slot).length;
  if (activeCount > 0) return false;

  slot.boats = [];
  slot.step = "verify";
  slot.view = "overview";

  if ((slot.guests || []).length === 0 && state.fishList.length > 1) {
    delete state.fishData[fishName];
    state.fishList = state.fishList.filter(f => f !== fishName);
    if (state.activeFish === fishName) {
      const nextActive = (preferredNextFish && state.fishData[preferredNextFish])
        ? preferredNextFish
        : (state.fishList[0] || "不明");
      state.activeFish = nextActive;
      const dst = state.fishData[nextActive];
      draftBoats = dst
        ? sortBoatsByStandardOrder(dst.boats || []).map(b => ({ name: b.name, leftCap: Number(b.leftCap), rightCap: Number(b.rightCap) }))
        : [];
    }
    return true;
  }
  return false;
}

function openRenameFishModal(fromFish) {
  const target = fromFish || state.activeFish || "不明";
  document.getElementById("renameFromFish").value = target;
  document.getElementById("renameFromLabel").textContent = `現在の釣り物：「${target}」 → 変更後の釣り物`;
  const inp = document.getElementById("renameToFishInput");
  inp.value = target === "不明" || target === "乗合" ? "" : target;
  const chipsEl = document.getElementById("fishPresetChips");
  chipsEl.innerHTML = PRESET_FISH.map(name => `<button type="button" class="preset-chip" onclick="document.getElementById('renameToFishInput').value='${name}'">${name}</button>`).join("");
  const delBtn = document.getElementById("deleteFishBtn");
  if (delBtn) {
    delBtn.style.display = state.fishList.length > 1 ? "block" : "none";
  }
  openModal("renameFishModal");
}

function deleteCurrentFishSlot() {
  const targetFish = document.getElementById("renameFromFish").value;
  if (!targetFish || !state.fishData[targetFish]) {
    closeModal("renameFishModal");
    return;
  }
  if (state.fishList.length <= 1) {
    toast("最後の1つの釣り物は削除できません（全データ消去からリセットしてください）");
    return;
  }
  const slot = state.fishData[targetFish];
  const activeCnt = getActiveGuests(slot).length;
  const confirmMsg = activeCnt > 0
    ? `釣り物「${targetFish}」（有効予約 ${activeCnt}組・配船・座席データ）をすべて削除しますか？`
    : `釣り物「${targetFish}」のタブと配船設定を削除しますか？`;

  showCustomConfirm(confirmMsg, () => {
    pushUndo(`釣り物「${targetFish}」を削除`);
    delete state.fishData[targetFish];
    state.fishList = state.fishList.filter(f => f !== targetFish);
    if (state.activeFish === targetFish) {
      state.activeFish = state.fishList[0] || "不明";
      const nextSlot = state.fishData[state.activeFish];
      draftBoats = nextSlot
        ? sortBoatsByStandardOrder(nextSlot.boats || []).map(b => ({ name: b.name, leftCap: Number(b.leftCap), rightCap: Number(b.rightCap) }))
        : [];
    }
    state.selId = null;
    state.selShopBlockId = null;
    state.activeShopDraftBlockId = null;
    state.customSplitMode = false;
    closeModal("renameFishModal");
    save();
    render();
    toast(`釣り物「${targetFish}」を削除しました`);
  });
}

function applyRenameFish() {
  const fromFish = document.getElementById("renameFromFish").value;
  const toFish = normalizeFishLabel(document.getElementById("renameToFishInput").value);
  if (!toFish) { toast("変更後の釣り物名を入力または選択してください"); return; }
  if (!state.fishData[fromFish]) { closeModal("renameFishModal"); return; }
  if (fromFish === toFish) { closeModal("renameFishModal"); toast(`釣り物は「${toFish}」のままです`); return; }

  pushUndo(`釣り物を「${fromFish}」から「${toFish}」へ変更`);
  const srcSlot = state.fishData[fromFish];
  if (!state.fishData[toFish]) {
    const newSlot = createEmptyFishSlot(toFish);
    newSlot.step = srcSlot.step;
    newSlot.ocrWrittenTotal = srcSlot.ocrWrittenTotal;
    newSlot.view = srcSlot.view;
    newSlot.boats = sortBoatsByStandardOrder(JSON.parse(JSON.stringify(srcSlot.boats || [])));
    newSlot.guests = assignDefault45Rows(srcSlot.guests || []);
    state.fishData[toFish] = newSlot;
    const idx = state.fishList.indexOf(fromFish);
    if (idx >= 0) state.fishList.splice(idx, 1, toFish);
    else state.fishList.push(toFish);
  } else {
    const dstSlot = state.fishData[toFish];
    const baseRow = dstSlot.guests.length > 0 ? Math.max(...dstSlot.guests.map(x => Number(x.row) || 0)) + 1 : 0;
    (srcSlot.guests || []).forEach((g, idx) => {
      dstSlot.guests.push({ ...g, row: baseRow + Math.floor(idx / 4), col: idx % 4 });
    });
    if (!dstSlot.ocrWrittenTotal && srcSlot.ocrWrittenTotal) dstSlot.ocrWrittenTotal = srcSlot.ocrWrittenTotal;
    delete state.fishData[fromFish];
    state.fishList = state.fishList.filter(f => f !== fromFish);
  }

  if (state.activeFish === fromFish) state.activeFish = toFish;
  state.selId = null;
  state.selShopBlockId = null;
  state.activeShopDraftBlockId = null;
  state.customSplitMode = false;
  closeModal("renameFishModal");
  save(); render();
  toast(`釣り物を「${toFish}」に更新しました`);
}

function switchFish(fishName) {
  if (!state.fishData[fishName]) return;
  state.activeFish = fishName;
  state.selId = null; state.selShopBlockId = null; state.activeShopDraftBlockId = null;
  state.markMode = null; state.shopSlotSize = null; state.customSplitMode = false; state.seatEditMode = false; state.guestEditMode = false;
  const cur = getCur();
  draftBoats = sortBoatsByStandardOrder(cur.boats || []).map(b => ({ name: b.name, leftCap: Number(b.leftCap), rightCap: Number(b.rightCap) }));
  save(); render();
  toast(`「${fishName}」に切り替えました`);
}

function toggleMenuCollapse() {
  state.menuCollapsed = !state.menuCollapsed;
  if (state.menuCollapsed) {
    state.selShopBlockId = null;
    state.activeShopDraftBlockId = null;
    state.markMode = null;
    state.shopSlotSize = null;
    state.seatEditMode = false;
    state.guestEditMode = false;
  }
  save(); render();
  const guestModal = document.getElementById("guestListModal");
  if (guestModal && guestModal.classList.contains("open")) {
    renderGuestListModal();
  }
}
function toggleParsedSheetAccordion() {
  state.parsedSheetOpen = !state.parsedSheetOpen;
  save();
  if (document.getElementById("guestListModal").classList.contains("open")) {
    renderGuestListModal();
  }
}

function togglePlacedGuestsAccordion() {
  state.placedGuestsOpen = !state.placedGuestsOpen;
  if (document.getElementById("guestListModal").classList.contains("open")) {
    renderGuestListModal();
  }
}
function toggleGuestListModal() {
  const m = document.getElementById("guestListModal");
  if (m && m.classList.contains("open")) {
    closeModal("guestListModal");
  } else {
    openModal("guestListModal");
  }
}

function toggleGuestEditMode() {
  state.guestEditMode = !state.guestEditMode;
  renderGuestListModal();
}
function toggleNamedSeatHoldMode() {
  if (state.menuCollapsed) return;
  const isCurrentlyNamedShop = state.markMode === "SHOP" && !state.shopSlotSize && !state.selShopBlockId && !state.activeShopDraftBlockId;
  if (isCurrentlyNamedShop) {
    resetShopModeState();
  } else {
    state.markMode = "SHOP";
    state.shopSlotSize = null;
    state.selShopBlockId = null;
    state.activeShopDraftBlockId = null;
    state.guestEditMode = false;
  }
  render();
  if (document.getElementById("guestListModal").classList.contains("open")) {
    renderGuestListModal();
  }
}
window.toggleNamedSeatHoldMode = toggleNamedSeatHoldMode;

function updateBottomGuestBarDisplay() {
  const cur = getCur();
  const m = document.getElementById("guestListModal");
  const isOpen = m && m.classList.contains("open");
  const btn = document.getElementById("quickGuestBtn");
  if (!btn) return;

  btn.classList.toggle("is-open", Boolean(isOpen));
  const rowTop = btn.querySelector(".qg-row-top");
  if (!rowTop) return;

  const listIconSvg = `<svg class="ico qg-nav-ico" viewBox="0 0 24 24"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>`;
  const boatIconSvg = `<svg class="ico qg-nav-ico" viewBox="0 0 24 24"><path d="M2 20c2-1 4-1 6 0s4 1 6 0 4-1 6 0" /><path d="M4 15h16l-2-5H6l-2 5z" /><path d="M12 10V4l4 3-4 3" /></svg>`;

  if (isOpen) {
    rowTop.innerHTML = `${boatIconSvg}<span class="qg-main-label">座席管理へ</span><span class="qg-fish-paren">（${cur.fish}）</span>`;
  } else {
    rowTop.innerHTML = `${listIconSvg}<span class="qg-main-label">予約一覧へ</span><span class="qg-fish-paren">（${cur.fish}）</span>`;
  }

  const privBtn = document.getElementById("quickPrivacyBtn");
  const privState = document.getElementById("quickPrivacyState");
  if (privBtn && privState) {
    const isPrivOn = Boolean(state.menuCollapsed);
    privBtn.classList.toggle("is-on", isPrivOn);
    privState.textContent = isPrivOn ? "ON" : "OFF";
  }
}

function goStep(stepName) {
  const cur = getCur();
  if (stepName === "boats") {
    draftBoats = cur.boats.length > 0
      ? sortBoatsByStandardOrder(cur.boats).map(b => ({ name: b.name, leftCap: Number(b.leftCap), rightCap: Number(b.rightCap) }))
      : [];
  }
  cur.step = stepName;
  state.menuCollapsed = false;
  closeModal("setupModal");
  save(); render();
}

function toggleSortOrder() {
  state.sortMode = (state.sortMode === "asc") ? "desc" : "asc";
  save();
  if (document.getElementById("guestListModal").classList.contains("open")) {
    renderGuestListModal();
  }
}
window.toggleSortOrder = toggleSortOrder;

function findGuestAcrossAllFish(id) {
  const targetId = String(id);
  for (const f of state.fishList) {
    const fd = state.fishData[f];
    if (!fd) continue;
    const g = fd.guests.find(x => String(x.id) === targetId);
    if (g) return { fish: f, slot: fd, guest: g };
  }
  return null;
}

function adjustVerifyCount(id, delta) {
  const found = findGuestAcrossAllFish(id);
  if (!found || isGuestCancelled(found.guest)) return;
  pushUndo(`${formatGuestNameLabel(found.guest)}様の人数変更`);
  const currentNum = getGuestCountValue(found.guest);
  const baseNum = currentNum !== null ? currentNum : 1;
  found.guest.count = Math.min(15, Math.max(1, baseNum + delta));
  removeGuestFromSlot(found.slot, id);
  save(); render();
}

function removeVerifyGuest(id) {
  const found = findGuestAcrossAllFish(id);
  if (!found) return;
  const delName = formatGuestNameLabel(found.guest);
  const delCnt = !isGuestCancelled(found.guest) ? (getGuestCountValue(found.guest) || 0) : 0;
  pushUndo(`${delName}様を削除`);
  removeGuestFromSlot(found.slot, id);
  clearMarksForGuestInSlot(found.slot, id);
  found.slot.guests = found.slot.guests.filter(g => String(g.id) !== String(id));
  const targetSlot = found.slot;
  const wasSeats = targetSlot.step === "seats";
  const tabClosed = cleanupEmptyFishSlot(found.fish, null);
  if (String(state.selId) === String(id)) state.selId = null;
  const anyGuests = state.fishList.some(f => state.fishData[f] && state.fishData[f].guests.length > 0);
  if (!anyGuests) state.ocrLoaded = false;
  save(); render();

  if (delCnt > 0 && wasSeats && !tabClosed) {
    openSeatAdjustConfirmDialog(targetSlot, -delCnt, `${delName}様を削除`, (adjMsg) => {
      runMultiShopRebalanceAndNotify(targetSlot, `${delName}様をリストから削除しました。`, adjMsg);
    });
  } else {
    toast(tabClosed ? `リストから削除し、空になった「${found.fish}」のタブと配船を閉じました` : "リストから削除しました");
  }
}

function confirmVerifiedGuests() {
  const cur = getCur();
  const activeGuests = getActiveGuests(cur);
  if (activeGuests.length === 0) { toast("有効な予約客が1組もありません。予約表を読み込むか追加してください"); return; }
  if (hasUnconfirmedGuests(activeGuests)) {
    toast("名前または人数が未確定の予約があります。赤枠の行をタップして入力してください");
    return;
  }
  draftBoats = cur.boats.length > 0
    ? sortBoatsByStandardOrder(cur.boats).map(b => ({ name: b.name, leftCap: Number(b.leftCap), rightCap: Number(b.rightCap) }))
    : [];
  cur.step = "boats";
  save(); render();
  toast(`「${cur.fish}」の予約人数を確定しました。出船する船と人数を指定してください`);
}

function toggleDraftBoat(name) {
  const idx = draftBoats.findIndex(b => b.name === name);
  if (idx >= 0) {
    const cur = getCur();
    const existingBoat = (cur.boats || []).find(b => b.name === name);
    if (existingBoat) {
      const hasOccupied = [...(existingBoat.leftSeats || []), ...(existingBoat.rightSeats || [])].some(c => c !== null);
      if (hasOccupied) {
        toast(`${name} には確定済み・● SEAT・荷物が残っているため外せません（先に座席を空にしてください）`);
        return;
      }
    }
    draftBoats.splice(idx, 1);
  } else {
    draftBoats.push({ name, leftCap: 0, rightCap: 0 });
    draftBoats = sortBoatsByStandardOrder(draftBoats);
  }
  render();
}

function changeDraftCap(idx, side, d) {
  const key = side === "left" ? "leftCap" : "rightCap";
  draftBoats[idx][key] = Math.min(15, Math.max(0, (Number(draftBoats[idx][key]) || 0) + d));
  render();
}

function updateDraftSummaryDomOnly(idx) {
  const cur = getCur();
  if (idx >= 0 && draftBoats[idx]) {
    const boatTotEl = document.getElementById(`boat-tot-${idx}`);
    if (boatTotEl) {
      const sumBoat = (Number(draftBoats[idx].leftCap) || 0) + (Number(draftBoats[idx].rightCap) || 0);
      boatTotEl.textContent = `計 ${sumBoat}名枠`;
    }
  }
  const totalCap = draftBoats.reduce((a, b) => a + (Number(b.leftCap) || 0) + (Number(b.rightCap) || 0), 0);
  const totalGuests = getActiveGuests(cur).reduce((a, g) => a + (getGuestCountValue(g) || 0), 0);
  const diff = totalCap - totalGuests;
  const matchEl = document.getElementById("draftMatchBox");
  if (matchEl) {
    let cls = "match-box";
    let txt = `「${cur.fish}」予約 ${totalGuests}名 ／ 入力済み ${totalCap}席`;
    if (draftBoats.length === 0) {
      txt = `「${cur.fish}」予約 ${totalGuests}名 ／ 出船する船を選択してください`;
    } else if (totalGuests > 0) {
      if (diff === 0) {
        cls += " ok";
        txt = `ぴったり一致：${cur.fish} ${totalGuests}名 ＝ 入力席数 ${totalCap}席`;
      } else if (diff > 0) {
        cls += " ok";
        txt = `予約 ${totalGuests}名 ／ 入力 ${totalCap}席（調整用 ${diff}席）`;
      } else {
        cls += " warn";
        txt = `予約 ${totalGuests}名 ／ 入力済み ${totalCap}席（あと${Math.abs(diff)}席）`;
      }
    }
    matchEl.className = cls;
    matchEl.textContent = txt;
  }
  const startBtn = document.getElementById("startWithDraftBtn");
  if (startBtn) {
    const canStart = draftBoats.length > 0 && draftBoats.every(b => ((Number(b.leftCap) || 0) + (Number(b.rightCap) || 0)) > 0);
    startBtn.disabled = !canStart;
  }
}

function onDraftCapLiveInput(idx, side, el) {
  const digits = String(el.value || "").replace(/[^0-9]/g, "");
  const key = side === "left" ? "leftCap" : "rightCap";
  if (digits === "") {
    draftBoats[idx][key] = 0;
  } else {
    const parsed = Math.min(15, Math.max(0, parseInt(digits, 10) || 0));
    draftBoats[idx][key] = parsed;
    if (el.value !== String(parsed)) el.value = String(parsed);
  }
  updateDraftSummaryDomOnly(idx);
}

function handleCapEnter(e, idx, side, flatIndex) {
  const isEnter = e.key === "Enter" || e.keyCode === 13 || e.which === 13;
  if (!isEnter) return;
  e.preventDefault();
  e.stopPropagation();
  onDraftCapLiveInput(idx, side, e.target);
  const nextInp = document.getElementById(`cap-inp-${flatIndex + 1}`);
  if (nextInp) {
    nextInp.focus();
    try { nextInp.select(); } catch (err) {}
    setTimeout(() => {
      try {
        const row = nextInp.closest(".w-boat-row") || nextInp;
        const rect = row.getBoundingClientRect();
        const targetY = window.scrollY + rect.top - Math.round(window.innerHeight * 0.28);
        window.scrollTo({ top: Math.max(0, targetY), behavior: "smooth" });
      } catch (err) {
        try { nextInp.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e2) {}
      }
    }, 60);
  } else {
    e.target.blur();
    const startBtn = document.getElementById("startWithDraftBtn");
    if (startBtn) {
      setTimeout(() => {
        try { startBtn.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (err) {}
      }, 100);
      if (!startBtn.disabled) startBtn.focus();
    }
  }
}

function startWithDraft() {
  const cur = getCur();
  if (draftBoats.length === 0) { toast("出船する船を1隻以上選んでください"); return; }
  const invalidBoat = draftBoats.find(b => ((Number(b.leftCap) || 0) + (Number(b.rightCap) || 0)) <= 0);
  if (invalidBoat) { toast(`${invalidBoat.name} の左舷・右舷の人数を入力してください`); return; }

  const orderedDraft = sortBoatsByStandardOrder(draftBoats);
  const oldMap = new Map(cur.boats.map(b => [b.name, b]));

  for (const [oldName, oldBoat] of oldMap.entries()) {
    if (!orderedDraft.some(d => d.name === oldName)) {
      const hasOccupied = [...(oldBoat.leftSeats || []), ...(oldBoat.rightSeats || [])].some(c => c !== null);
      if (hasOccupied) {
        toast(`${oldName} には確定済み・● SEAT・荷物が残っているため外せません`);
        return;
      }
    }
  }

  const nextBoats = [];
  for (const b of orderedDraft) {
    const lc = Math.max(0, Number(b.leftCap) || 0);
    const rc = Math.max(0, Number(b.rightCap) || 0);
    const old = oldMap.get(b.name);
    if (old) {
      const leftRes = shrinkSeatsPreservingOccupied(old.leftSeats, lc);
      if (!leftRes.ok) {
        toast(`${b.name} 左舷には確定済み・● SEAT・荷物が${leftRes.occupiedCount}席入っているため ${lc}席 に減らせません`);
        return;
      }
      const rightRes = shrinkSeatsPreservingOccupied(old.rightSeats, rc);
      if (!rightRes.ok) {
        toast(`${b.name} 右舷には確定済み・● SEAT・荷物が${rightRes.occupiedCount}席入っているため ${rc}席 に減らせません`);
        return;
      }
      nextBoats.push({ name: b.name, leftCap: lc, rightCap: rc, leftSeats: leftRes.seats, rightSeats: rightRes.seats });
    } else {
      nextBoats.push({ name: b.name, leftCap: lc, rightCap: rc, leftSeats: Array(lc).fill(null), rightSeats: Array(rc).fill(null) });
    }
  }

  cur.boats = nextBoats;
  cur.step = "seats";
  cur.view = cur.boats.length === 1 ? cur.boats[0].name : "overview";
  save(); render();
  if (!alertIfSlotSeatDeficit(cur)) {
    toast(`「${cur.fish}」の配船を確定し、座席表を開始しました`);
  }
}

function resetAllNewDay() {
  showCustomConfirm("すべての釣り物の予約一覧と座席を消去して、新しい日の画面に戻りますか？", () => {
    state.ocrLoaded = false; state.ocrImage = null; lastOcrImageDataUrl = null;
    state.menuCollapsed = false; state.parsedSheetOpen = false; state.customSplitMode = false; state.seatEditMode = false; state.guestEditMode = false;
    state.selId = null; state.selShopBlockId = null; state.activeShopDraftBlockId = null;
    state.markMode = null; state.shopSlotSize = null;
    state.activeFish = "不明"; state.fishList = ["不明"]; state.fishData = { "不明": createEmptyFishSlot("不明") };
    draftBoats = []; undoStack = []; redoStack = [];
    try { localStorage.removeItem(SHARED_32); } catch (e) {}
    closeModal("setupModal"); save(); render();
    toast("新しい営業日用に初期化しました");
  });
}

function selectGuestFromModal(id) {
  const found = findGuestAcrossAllFish(id);
  if (state.guestEditMode) {
    openEdit(id);
    return;
  }
  if (found && isGuestCancelled(found.guest)) { openEdit(id); toast("キャンセル済みの予約です（編集画面から解除できます）"); return; }
  if (found && isGuestNeedsConfirm(found.guest)) {
    openEdit(id);
    const missingItems = [
      isGuestNameUnknown(found.guest) ? "名前" : "",
      isGuestCountUnknown(found.guest) ? "人数" : ""
    ].filter(Boolean).join("と");
    toast(`${missingItems}が未確定です。内容を入力して確定してください`);
    return;
  }

  const cur = getCur(), targetId = String(id);

  if (state.menuCollapsed) {
    state.markMode = null;
    state.selShopBlockId = null;
    state.shopSlotSize = null;
    state.activeShopDraftBlockId = null;

    const gObj = getActiveGuests(cur).find(x => String(x.id) === targetId);
    const curAssigned = gObj ? countAssignedSeatsForGuest(gObj.id) : 0;
    if (gObj && curAssigned >= Number(gObj.count)) {
      toast(`${gObj.name}様（${gObj.count}名）はすでに座席確定済みです（変更はメニューを開いて行ってください）`);
      return;
    }

    if (String(state.selId) === targetId) {
      state.selId = null;
      state.customSplitMode = false;
    } else {
      state.selId = targetId;
      state.customSplitMode = !!(gObj && curAssigned > 0 && curAssigned < Number(gObj.count));
    }
    closeModal("guestListModal");
    render();
    if (state.selId && gObj) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      toast(`${gObj.name}様(${gObj.count}名)を選択：○の空席をタップしてください`);
    }
    return;
  }

  state.selShopBlockId = null;
  state.shopSlotSize = null;
  state.activeShopDraftBlockId = null;
  if (String(state.selId) === targetId && !state.markMode) { state.selId = null; state.customSplitMode = false; }
  else {
    state.selId = targetId;
    const g = getActiveGuests(cur).find(x => String(x.id) === targetId);
    const curAssigned = g ? countAssignedSeatsForGuest(g.id) : 0;
    const curShop = g ? countShopSeatsForGuest(g.id) : 0;
    if (state.markMode === "SHOP") {
      state.customSplitMode = !!(g && curShop > 0 && curShop < Number(g.count));
    } else {
      state.customSplitMode = !state.markMode && !!(g && curAssigned > 0 && curAssigned < Number(g.count));
    }
  }
  closeModal("guestListModal"); render();
  if (state.selId) {
    window.scrollTo({ top: 0, behavior: "smooth" });
    const g = getActiveGuests(cur).find(x => String(x.id) === String(state.selId));
    if (g) {
      if (state.markMode) toast(`${state.markMode === "BAG" ? "■ 荷物" : "● SEAT"}（${g.name}様 ${g.count}名）を付ける席をタップしてください`);
      else toast(`${g.name}様(${g.count}名)を選択：空席または「配置済みの人数枠」をタップしてください`);
    }
  }
}

function renderGuestSubCodesHtml(subText) {
  const parsed = parseSubCodes(subText);
  if (parsed.tokens.length === 0) return "";
  const trainTokens = parsed.tokens.filter(t => /^T(\d*)$/i.test(t));
  const otherTokens = parsed.tokens.filter(t => !/^T(\d*)$/i.test(t));
  const trainHtml = trainTokens.map(() => `<span class="g-train-pill">T</span>`).join("");
  const otherHtml = otherTokens.length > 0 ? `<span class="g-sub-code">${otherTokens.join(" ")}</span>` : "";
  return `<div class="g-sub-row">${trainHtml}${otherHtml}</div>`;
}

function getGuestCountToneClass(count) {
  const n = Number(count) || 1;
  if (n <= 1) return "cnt-1";
  if (n === 2) return "cnt-2";
  if (n === 3) return "cnt-3";
  if (n === 4) return "cnt-4";
  if (n === 5) return "cnt-5";
  if (n === 6) return "cnt-6";
  if (n === 7) return "cnt-7";
  if (n === 8) return "cnt-8";
  if (n === 9) return "cnt-9";
  return "cnt-10plus";
}

function extractSurnameKey(name) {
  const raw = String(name || "")
    .replace(/[様さん君ちゃん殿氏]/g, "")
    .replace(/（\s*L\s*）|\(\s*L\s*\)/gi, "")
    .replace(/[\s\u3000]+/g, " ")
    .trim();
  if (!raw || isNameUnknownValue(raw, false)) return "";
  const parts = raw.split(" ");
  if (parts.length >= 2 && parts[0]) return parts[0];
  const kanjiMatch = raw.match(/^[\u4e00-\u9fff\u3005]{1,3}/);
  if (kanjiMatch) return kanjiMatch[0];
  return raw;
}

function buildDuplicateSurnameSet(activeGuests) {
  const counts = new Map();
  (activeGuests || []).forEach(g => {
    if (isGuestNameUnknown(g)) return;
    const key = extractSurnameKey(g && g.name);
    if (!key) return;
    counts.set(key, (counts.get(key) || 0) + 1);
  });
  const dupSet = new Set();
  counts.forEach((cnt, key) => {
    if (cnt >= 2) dupSet.add(key);
  });
  return dupSet;
}

function buildGuestBottomRowHtml(g, isCancel, isP, isPartial, assignedNow, shopNow, boatName, isSameSurname) {
  const leftParts = [];
  if (isCancel) {
    leftParts.push(`<span class="g-cancel-inline">✕ キャンセル</span>`);
  } else {
    if (isGuestNeedsConfirm(g)) {
      leftParts.push(`<span class="g-cancel-inline">要確認</span>`);
    }
    if (isSameSurname) {
      leftParts.push(`<span class="g-same-surname-badge">同姓</span>`);
    }
    if (g.subText) {
      const parsed = parseSubCodes(g.subText);
      parsed.tokens.forEach(tok => {
        if (/^T(\d*)$/i.test(tok)) {
          leftParts.push(`<span class="g-train-inline">T</span>`);
        } else {
          leftParts.push(`<span>${tok}</span>`);
        }
      });
    }
    if (shopNow > 0) {
      leftParts.push(`<span class="g-shop-inline">● SEAT ${shopNow}/${g.count}</span>`);
    }
    if (g.note) {
      leftParts.push(`<span>${g.note}</span>`);
    }
  }

  let rightBoatHtml = "";
  if (!isCancel) {
    if (isP && boatName) {
      rightBoatHtml = `<span class="g-boat-corner">${boatName}</span>`;
    } else if (isPartial && boatName) {
      rightBoatHtml = `<span class="g-boat-corner is-partial">${boatName}(${assignedNow}/${g.count})</span>`;
    }
  }

  if (leftParts.length === 0 && !rightBoatHtml) return "";
  return `<div class="g-card-bottom-row"><div class="g-bottom-memo">${leftParts.join(" ・ ")}</div>${rightBoatHtml}</div>`;
}

function renderVerifyTagsHtml(g) {
  const tags = [];
  if (g.subText) {
    const parsed = parseSubCodes(g.subText);
    parsed.tokens.forEach(tok => {
      if (/^T(\d*)$/i.test(tok)) {
        tags.push(`<span class="g-train-pill" style="font-size:12px; padding:2px 7px;">T</span>`);
      } else {
        tags.push(`<span class="g-sub-code" style="font-size:12px; padding:2px 7px;">${tok}</span>`);
      }
    });
  }
  if (g.note) {
    String(g.note).split("/").map(s => s.trim()).filter(Boolean).forEach(part => {
      tags.push(`<span style="display:inline-block; font-size:12px; padding:2px 7px; border-radius:6px; background:rgba(148,163,184,0.16); color:#cbd5e1; border:1px solid rgba(148,163,184,0.3);">${part}</span>`);
    });
  }
  return tags.join(" ");
}

function ensureGuestCardGradientStyles() {
  if (typeof document === "undefined") return;
  let style = document.getElementById("ymGuestCardGradientOverride");
  if (!style) {
    style = document.createElement("style");
    style.id = "ymGuestCardGradientOverride";
    (document.head || document.documentElement).appendChild(style);
  }
  style.textContent = `
    #guestListModalBody .g-count-groups-wrap {
      display: flex !important;
      flex-direction: column !important;
      gap: 0 !important;
      width: 100% !important;
    }
    #guestListModalBody .g-count-group-block {
      display: grid !important;
      grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
      gap: 6px !important;
      width: 100% !important;
    }
    #guestListModalBody .g-count-group-block + .g-count-group-block {
      position: relative !important;
      margin-top: 13px !important;
      padding-top: 13px !important;
      border-top: none !important;
    }
    #guestListModalBody .g-count-group-block + .g-count-group-block::before {
      content: "" !important;
      position: absolute !important;
      top: 0 !important;
      left: 2px !important;
      right: 2px !important;
      height: 3px !important;
      border-radius: 999px !important;
      background: linear-gradient(
        to right,
        transparent 0%,
        rgba(56, 189, 248, 0.45) 16%,
        rgba(226, 232, 240, 0.98) 50%,
        rgba(56, 189, 248, 0.45) 84%,
        transparent 100%
      ) !important;
    }

    #guestListModalBody .g-card-2col {
      position: relative !important;
      height: 76px !important;
      min-height: 76px !important;
      max-height: 76px !important;
      padding: 6px 8px 5px !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: space-between !important;
      overflow: hidden !important;
      box-sizing: border-box !important;
      background: #263348 !important;
      border-color: rgba(148, 163, 184, 0.62) !important;
    }
    #guestListModalBody .g-card-2col.is-unconfirmed {
      border-color: #ef4444 !important;
      background: rgba(127, 29, 29, 0.28) !important;
    }

    #guestListModalBody .g-card-main-row {
      display: flex !important;
      align-items: flex-start !important;
      justify-content: space-between !important;
      gap: 8px !important;
      width: 100% !important;
      min-height: 0 !important;
    }
    #guestListModalBody .g-name-col {
      order: 1 !important;
      flex: 1 1 auto !important;
      min-width: 0 !important;
      display: block !important;
      text-align: left !important;
    }
    #guestListModalBody .g-cnt-badge {
      order: 2 !important;
      margin-top: 0 !important;
      flex: 0 0 44px !important;
      width: 44px !important;
      text-align: center !important;
      padding: 3px 2px !important;
      border-radius: 7px !important;
      font-size: 15.5px !important;
      font-weight: 400 !important;
      line-height: 1.2 !important;
      white-space: nowrap !important;
    }
    #guestListModalBody .g-name-txt {
      font-size: 19px !important;
      font-weight: 400 !important;
      line-height: 1.22 !important;
      display: -webkit-box !important;
      -webkit-line-clamp: 2 !important;
      -webkit-box-orient: vertical !important;
      overflow: hidden !important;
      word-break: break-word !important;
    }

    #guestListModalBody .g-name-txt.strike-name::before,
    #guestListModalBody .g-name-txt.strike-name::after,
    .strike-name::before,
    .strike-name::after {
      content: none !important;
      display: none !important;
    }
    #guestListModalBody .g-name-txt.strike-name,
    .strike-name {
      background: none !important;
      text-decoration: line-through !important;
      text-decoration-color: #ef4444 !important;
      text-decoration-thickness: 2.4px !important;
      text-decoration-skip-ink: none !important;
    }

    /* 座席確定済み折りたたみ帯（ブルー系統：落ち着いたディープブルー＋スカイブルー枠） */
    #guestListModalBody .placed-guests-accordion {
      margin-top: 14px !important;
      border: 1.5px solid #38bdf8 !important;
      border-radius: 12px !important;
      background: #102647 !important;
      overflow: hidden !important;
    }
    #guestListModalBody .placed-accordion-trigger {
      width: 100% !important;
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      gap: 8px !important;
      padding: 12px 13px !important;
      background: linear-gradient(180deg, #163461 0%, #0e2240 100%) !important;
      border: none !important;
      color: #e0f2fe !important;
      font-size: 18px !important;
      font-weight: 400 !important;
      text-align: left !important;
      cursor: pointer !important;
    }
    #guestListModalBody .placed-accordion-badge {
      flex-shrink: 0 !important;
      padding: 3px 10px !important;
      border-radius: 999px !important;
      font-size: 14.5px !important;
      font-weight: 400 !important;
      color: #bae6fd !important;
      background: rgba(56, 189, 248, 0.18) !important;
      border: 1px solid rgba(56, 189, 248, 0.65) !important;
      white-space: nowrap !important;
    }
    #guestListModalBody .placed-accordion-body {
      padding: 10px 8px 10px !important;
      background: rgba(10, 22, 42, 0.78) !important;
      border-top: 1px solid rgba(56, 189, 248, 0.35) !important;
    }

    /* 解析した予約表アコーディオン（.parsed-sheet-accordion）の枠線調整＆太字解除 */
    #guestListModalBody .parsed-sheet-accordion {
      border: 1.5px solid #94a3b8 !important;
      border-radius: 12px !important;
      overflow: hidden !important;
    }
    #guestListModalBody .parsed-sheet-accordion .accordion-trigger-btn,
    #guestListModalBody .parsed-sheet-accordion .accordion-trigger-btn span {
      font-weight: 400 !important;
    }
    #guestListModalBody .parsed-sheet-accordion .accordion-trigger-btn {
      font-size: 17.5px !important;
    }
    #guestListModalBody .parsed-sheet-accordion .accordion-trigger-badge {
      border: 1px solid #94a3b8 !important;
      color: #e2e8f0 !important;
      font-size: 14.5px !important;
      font-weight: 400 !important;
    }
    #guestListModalBody .parsed-sheet-accordion .accordion-body {
      border-top: 1px solid rgba(148, 163, 184, 0.5) !important;
    }

    #guestListModalBody .g-card-2col .cancel-x-svg line,
    .cancel-x-svg line {
      stroke-width: 1.5 !important;
      vector-effect: non-scaling-stroke !important;
    }

    #guestListModalBody .g-card-bottom-row {
      display: flex !important;
      align-items: flex-end !important;
      justify-content: space-between !important;
      gap: 6px !important;
      width: 100% !important;
      margin-top: auto !important;
      line-height: 1.15 !important;
    }
    #guestListModalBody .g-bottom-memo {
      flex: 1 1 auto !important;
      min-width: 0 !important;
      font-size: 12.5px !important;
      font-weight: 400 !important;
      color: #cbd5e1 !important;
      white-space: nowrap !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
      text-align: left !important;
    }
    #guestListModalBody .g-bottom-memo .g-same-surname-badge {
      display: inline-block !important;
      padding: 0 5px !important;
      border-radius: 5px !important;
      color: #fda4af !important;
      background: rgba(244, 63, 94, 0.14) !important;
      border: 1px solid rgba(251, 113, 133, 0.42) !important;
      font-size: 11.5px !important;
      line-height: 1.25 !important;
      vertical-align: baseline !important;
    }
    #guestListModalBody .g-bottom-memo .g-train-inline {
      color: #fde047 !important;
    }
    #guestListModalBody .g-bottom-memo .g-shop-inline {
      color: #fde047 !important;
    }
    #guestListModalBody .g-bottom-memo .g-cancel-inline {
      color: #fca5a5 !important;
    }
    #guestListModalBody .g-boat-corner {
      flex: 0 0 auto !important;
      font-size: 13px !important;
      font-weight: 400 !important;
      color: #7dd3fc !important;
      white-space: nowrap !important;
      text-align: right !important;
      letter-spacing: 0.01em !important;
    }

    #guestListModalBody .g-card-2col.sel:not(.done):not(.is-cancelled) {
      outline: 2px solid #facc15 !important;
      outline-offset: -2px !important;
    }

    #guestListModalBody .g-card-2col:not(.is-cancelled) .g-cnt-badge.cnt-1 {
      background: #1e293b !important;
      color: #ffffff !important;
      border: 1px solid #475569 !important;
    }
    #guestListModalBody .g-card-2col:not(.is-cancelled) .g-cnt-badge.cnt-2 {
      background: #173b6c !important;
      color: #ffffff !important;
      border: 1px solid #3b82f6 !important;
    }
    #guestListModalBody .g-card-2col:not(.is-cancelled) .g-cnt-badge.cnt-3 {
      background: #1a4789 !important;
      color: #ffffff !important;
      border: 1px solid #4f8ff7 !important;
    }
    #guestListModalBody .g-card-2col:not(.is-cancelled) .g-cnt-badge.cnt-4 {
      background: #1d56b0 !important;
      color: #ffffff !important;
      border: 1px solid #60a5fa !important;
    }
    #guestListModalBody .g-card-2col:not(.is-cancelled) .g-cnt-badge.cnt-5 {
      background: #266dd3 !important;
      color: #ffffff !important;
      border: 1px solid #7dd3fc !important;
    }
    #guestListModalBody .g-card-2col:not(.is-cancelled) .g-cnt-badge.cnt-6 {
      background: #3888e8 !important;
      color: #ffffff !important;
      border: 1px solid #eab308 !important;
    }
    #guestListModalBody .g-card-2col:not(.is-cancelled) .g-cnt-badge.cnt-7 {
      background: #4ca3f5 !important;
      color: #ffffff !important;
      border: 1px solid #facc15 !important;
    }
    #guestListModalBody .g-card-2col:not(.is-cancelled) .g-cnt-badge.cnt-8 {
      background: #4ca3f5 !important;
      color: #ffffff !important;
      border: 1px solid #fde047 !important;
    }
    #guestListModalBody .g-card-2col:not(.is-cancelled) .g-cnt-badge.cnt-9 {
      background: #4ca3f5 !important;
      color: #ffffff !important;
      border: 1px solid #fef08a !important;
    }
    #guestListModalBody .g-card-2col:not(.is-cancelled) .g-cnt-badge.cnt-10plus {
      background: #4ca3f5 !important;
      color: #ffffff !important;
      border: 1.5px solid #ffffff !important;
    }

    #guestListModalBody .g-card-2col.is-cancelled .g-cnt-badge {
      background: rgba(30, 41, 59, 0.65) !important;
      color: #94a3b8 !important;
      border: 1px solid #334155 !important;
    }

    /* 予約一覧モーダルの「未配置〇名/〇組 ・ 計〇名」表示を明るめのグレーに統一 */
    #guestListModalBody .gs-title,
    #guestListModalBody .gs-summary,
    #guestListModalBody .gs-stat,
    #guestListModalBody .gs-stats,
    #guestListModalBody .gs-unplaced,
    #guestListModalBody .gs-total,
    #guestListModalBody [class*="unplaced"],
    #guestListModalBody [class*="total-count"] {
      color: #cbd5e1 !important;
    }
  `;
}

function triggerMultiShopAutoFromModal(isRecalc) {
  closeModal("guestListModal");
  runAutoPlaceMultiShopBlocks(Boolean(isRecalc));
}

function triggerClearAutoShopFromModal() {
  closeModal("guestListModal");
  clearAutoPlacedShopBlocks();
}

function renderGuestListModal() {
  ensureGuestCardGradientStyles();
  const cur = getCur();
  document.getElementById("guestModalTitle").textContent = `予約一覧 ${cur.fish}`;
  const body = document.getElementById("guestListModalBody");

  body.classList.toggle("is-edit-mode", Boolean(state.guestEditMode));

  const activeGuests = getActiveGuests(cur);
  const cancelledGuests = (cur.guests || []).filter(g => isGuestCancelled(g));
  const duplicateSurnames = buildDuplicateSurnameSet(activeGuests);
  const placed = getFullyPlacedIds();
  const unplaced = activeGuests.filter(g => !placed.has(String(g.id)));
  const placedList = activeGuests.filter(g => placed.has(String(g.id)));
  const unpCnt = unplaced.reduce((a, g) => a + Math.max(0, (getGuestCountValue(g) || 0) - countAssignedSeatsForGuest(g.id)), 0);
  const totCnt = activeGuests.reduce((a, g) => a + (getGuestCountValue(g) || 0), 0);
  const isAsc = state.sortMode === "asc";

  let listHtml = "";
  if ((cur.guests || []).length === 0) {
    listHtml = `<div style="grid-column:1 / -1; font-size:16px;color:var(--sub);padding:20px 10px;text-align:center;">「読込」または「＋ 追加」から予約を入れてください</div>`;
  } else {
    const sortByCountFn = (a, b) => {
      const ca = getGuestCountValue(a) ?? 999;
      const cb = getGuestCountValue(b) ?? 999;
      const diff = isAsc ? (ca - cb) : (cb - ca);
      if (diff !== 0) return diff;
      return (Number(a.row) - Number(b.row)) || (Number(a.col) - Number(b.col));
    };
    const buildCountGroupedHtml = (guestArr) => {
      const groups = [];
      guestArr.forEach(g => {
        const cntVal = getGuestCountValue(g) ?? 0;
        const lastGroup = groups[groups.length - 1];
        if (!lastGroup || lastGroup.countVal !== cntVal) {
          groups.push({ countVal: cntVal, items: [g] });
        } else {
          lastGroup.items.push(g);
        }
      });
      return groups.map(grp => {
        const cardsHtml = grp.items.map(renderSingleCardHtml).join("");
        return `<div class="g-count-group-block" data-count-group="${grp.countVal}">${cardsHtml}</div>`;
      }).join("");
    };

    const renderSingleCardHtml = (g) => {
      const isCancel = isGuestCancelled(g);
      const isUnknownCnt = !isCancel && isGuestCountUnknown(g);
      const isUnknownName = !isCancel && isGuestNameUnknown(g);
      const isUnconfirmed = isUnknownCnt || isUnknownName;
      const cntVal = getGuestCountValue(g);
      const displayName = formatGuestNameLabel(g);
      const assignedNow = isCancel ? 0 : countAssignedSeatsForGuest(g.id);
      const shopNow = isCancel ? 0 : countShopSeatsForGuest(g.id);
      const isP = !isCancel && !isUnconfirmed && assignedNow >= (cntVal || 1);
      const isPartial = !isCancel && !isUnconfirmed && assignedNow > 0 && !isP;
      const isS = !isCancel && String(state.selId) === String(g.id);
      const boatName = assignedNow > 0 ? getGuestAssignedBoats(g.id) : "";
      const surnameKey = extractSurnameKey(g.name);
      const isSameSurname = !isCancel && !isUnknownName && Boolean(surnameKey) && duplicateSurnames.has(surnameKey);
      const cntToneCls = isUnknownCnt ? "cnt-1" : getGuestCountToneClass(cntVal || 1);
      const cntBadgeHtml = isUnknownCnt
        ? `<span class="g-cnt-badge ${cntToneCls}" style="border-color:#ef4444;color:#fecaca;">?名</span>`
        : `<span class="g-cnt-badge ${cntToneCls}">${cntVal}名</span>`;
      const nameCore = `<span class="g-name-txt ${isP ? 'strike-name' : ''}" style="${isUnknownName ? 'color:#fecaca;' : ''}">${displayName}</span>`;
      const nameWrapped = (!isCancel && shopNow > 0) ? `<span class="hand-circle-wrap">${handCircleSvgHtml()}${nameCore}</span>` : nameCore;
      const bottomRowHtml = buildGuestBottomRowHtml(g, isCancel, isP, isPartial, assignedNow, shopNow, boatName, isSameSurname);

      return `<div class="g-card-2col ${isS ? 'sel' : ''} ${(!isCancel && shopNow > 0) ? 'shop-marked' : ''} ${isP ? 'done' : ''} ${isPartial ? 'partial' : ''} ${isCancel ? 'is-cancelled' : ''} ${isUnconfirmed ? 'is-unconfirmed' : ''}" onclick="selectGuestFromModal('${g.id}')">${isCancel ? cancelCrossSvgHtml() : ""}<div class="g-card-main-row">${cntBadgeHtml}<div class="g-name-col">${nameWrapped}</div></div>${bottomRowHtml}</div>`;
    };

    const sortedUnplaced = [...unplaced].sort(sortByCountFn);
    const unplacedBlocksHtml = sortedUnplaced.length > 0
      ? buildCountGroupedHtml(sortedUnplaced)
      : `<div style="font-size:15.5px; color:#6ee7b7; padding:14px 8px; text-align:center;">未配置のお客様は全員座席が確定しました</div>`;

    let placedAccordionHtml = "";
    if (placedList.length > 0) {
      const sortedPlaced = [...placedList].sort(sortByCountFn);
      const placedPeopleTotal = placedList.reduce((a, g) => a + (getGuestCountValue(g) || 0), 0);
      const isPlacedOpen = Boolean(state.placedGuestsOpen);
      const placedArrow = isPlacedOpen ? "▲ 閉じる" : "▼ 表示";
     const placedEditBtnHtml = `<div style="display:flex; justify-content:flex-end; margin-bottom:8px;"><button type="button" class="gs-uniform-btn ${state.guestEditMode ? 'is-active-edit' : ''}" onclick="toggleGuestEditMode()">${state.guestEditMode ? "✎ 編集中" : "✎ 編集"}</button></div>`;
      const placedInnerHtml = isPlacedOpen
        ? `<div class="placed-accordion-body">${placedEditBtnHtml}<div class="g-count-groups-wrap">${buildCountGroupedHtml(sortedPlaced)}</div></div>`
        : "";
      placedAccordionHtml = `<div class="placed-guests-accordion"><button type="button" class="placed-accordion-trigger" onclick="togglePlacedGuestsAccordion()"><span>座席確定済（${placedList.length}組・${placedPeopleTotal}名）</span><span class="placed-accordion-badge">${placedArrow}</span></button>${placedInnerHtml}</div>`;
    }

    let cancelledBlockHtml = "";
    if (cancelledGuests.length > 0) {
      const sortedCancelled = [...cancelledGuests].sort(sortByCountFn);
      cancelledBlockHtml = `<div class="g-count-group-block" data-count-group="cancelled" style="margin-top:12px;">${sortedCancelled.map(renderSingleCardHtml).join("")}</div>`;
    }

    listHtml = `<div class="g-count-groups-wrap">${unplacedBlocksHtml}${cancelledBlockHtml}</div>${placedAccordionHtml}`;
  }

  const isNamedShopOn = !state.menuCollapsed && state.markMode === "SHOP" && !state.shopSlotSize && !state.selShopBlockId && !state.activeShopDraftBlockId;
  const seatHoldBtnHtml = (!state.menuCollapsed && cur.step === "seats")
    ? `<button type="button" class="ym-seat-hold-btn ${isNamedShopOn ? "is-on" : ""}" aria-pressed="${isNamedShopOn}" onclick="toggleNamedSeatHoldMode()"><span class="ym-seat-dot" aria-hidden="true"></span><span>SEAT</span></button>`
    : "";

  const sortBtnHtml = `<button type="button" class="gs-uniform-btn ym-sort-tri-btn" aria-label="${isAsc ? '少ない順（現在▼）' : '多い順（現在▲）'}" onclick="toggleSortOrder()">${isAsc ? "▼" : "▲"}</button>`;
  const addBtnHtml = `<button type="button" class="gs-uniform-btn" onclick="openAddModalForFish('${cur.fish}')">＋ 追加</button>`;
  const editToggleBtnHtml = `<button type="button" class="gs-uniform-btn ${state.guestEditMode ? 'is-active-edit' : ''}" onclick="toggleGuestEditMode()">${state.guestEditMode ? "✎ 編集中" : "✎ 編集"}</button>`;
  const actionRowCls = "gs-action-row";
  const editGuideHtml = state.guestEditMode
    ? `<div class="guest-edit-guide">✎ 編集中：内容を変更したい予約マスをタップしてください</div>`
    : "";

  let multiShopAutoHtml = "";
  if (cur.step === "seats") {
    const frameSummary = getShopFrameSummary(cur);
    const remMultiGroups = frameSummary
      .filter(item => item.size >= 2 && item.remGroups > 0)
      .reduce((acc, item) => acc + item.remGroups, 0);
    const existingAutoBlocks = countAutoPlacedShopBlocks(cur);

    if (existingAutoBlocks > 0) {
      multiShopAutoHtml = `
        <div class="shop-auto-actions-wrap" style="margin-top:12px; margin-bottom:4px;">
          ${remMultiGroups > 0 ? `<button type="button" class="shop-auto-place-btn" onclick="triggerMultiShopAutoFromModal(false)"><span class="shop-auto-btn-main">複数枠を追加配置</span><span class="shop-auto-btn-sub">残り ${remMultiGroups}組 を空き席へ仮置き</span></button>` : ""}
          <div class="shop-auto-actions-row">
            <button type="button" class="shop-auto-place-btn is-recalc" onclick="triggerMultiShopAutoFromModal(true)">
              <span class="shop-auto-btn-main">複数枠を再配置</span>
              <span class="shop-auto-btn-sub">現在の空き状況で組み直し</span>
            </button>
            <button type="button" class="shop-auto-clear-btn" onclick="triggerClearAutoShopFromModal()">
              <span class="shop-auto-btn-main">自動枠を解除</span>
              <span class="shop-auto-btn-sub">${existingAutoBlocks}枠</span>
            </button>
          </div>
        </div>
      `;
    } else {
      multiShopAutoHtml = `
        <div class="shop-auto-actions-wrap" style="margin-top:12px; margin-bottom:4px;">
          <button type="button" class="shop-auto-place-btn" ${remMultiGroups === 0 ? "disabled" : ""} onclick="triggerMultiShopAutoFromModal(false)">
            <span class="shop-auto-btn-main">複数枠を自動配置</span>
            <span class="shop-auto-btn-sub">${remMultiGroups > 0 ? `残り ${remMultiGroups}組 を空き席へ仮置き` : "未確保の複数枠なし"}</span>
          </button>
        </div>
      `;
    }
  }

  body.innerHTML = `<div class="gs-top-action"><div class="gs-head"><div class="gs-title" style="font-weight:400;">未配置 ${unpCnt}名/${unplaced.length}組 ・ 計${totCnt}名${cancelledGuests.length > 0 ? `（×${cancelledGuests.length}組）` : ""}</div>${seatHoldBtnHtml}</div><div class="${actionRowCls}">${sortBtnHtml}${addBtnHtml}${editToggleBtnHtml}</div></div>${editGuideHtml}${listHtml}${buildParsedSheetAccordionHtml()}${multiShopAutoHtml}`;
}

function renderFishTabsBar() {
  const bar = document.getElementById("fishTabsBar");
  const cur = getCur();
  if (cur && cur.step === "seats") {
    bar.style.display = "none";
    return;
  }
  const validFish = state.fishList.filter(f => state.fishData[f]);
  if (validFish.length <= 1 && (!state.ocrLoaded && (!state.fishData[validFish[0]] || state.fishData[validFish[0]].guests.length === 0))) {
    bar.style.display = "none"; return;
  }
  bar.style.display = "flex";
  bar.innerHTML = validFish.map(f => {
    const fd = state.fishData[f], tot = getActiveGuests(fd).reduce((a, g) => a + (getGuestCountValue(g) || 0), 0);
    const orderedBoats = sortBoatsByStandardOrder(fd.boats || []);
    const boatsTxt = orderedBoats.length > 0 ? orderedBoats.map(b => b.name.replace("船", "")).join("・") : (fd.step === "verify" ? "確認中" : "船未定");
    return `<button type="button" class="fish-tab ${state.activeFish === f ? 'active' : ''}" onclick="switchFish('${f}')"><span>${f} (${tot}名)</span><span class="fish-tab-sub">${boatsTxt}</span></button>`;
  }).join("");
}

function buildParsedSheetAccordionHtml() {
  const cur = getCur(), activeGuests = getActiveGuests(cur), totCnt = activeGuests.reduce((a, g) => a + (getGuestCountValue(g) || 0), 0), placed = getFullyPlacedIds();
  const placedCnt = activeGuests.reduce((a, g) => a + Math.min(getGuestCountValue(g) || 0, countAssignedSeatsForGuest(g.id)), 0);
  const writtenInfo = cur.ocrWrittenTotal ? ` / 紙記載:${cur.ocrWrittenTotal}名` : "";
  const arrow = state.parsedSheetOpen ? "▲ 閉じる" : "▼ 開く";

  let bodyHtml = "";
  if (state.parsedSheetOpen) {
    if ((cur.guests || []).length === 0) {
      bodyHtml = `<div class="accordion-body"><div style="text-align:center; padding:16px 10px; color:var(--sub); font-size:15px;">読み取った予約データがありません。「読込」から予約表を読み込んでください。</div></div>`;
    } else {
      const rowMap = new Map();
      cur.guests.forEach((g, idx) => {
        const r = Number.isInteger(g.row) && g.row >= 0 ? g.row : 0, c = Number.isInteger(g.col) && g.col >= 0 ? g.col : idx;
        if (!rowMap.has(r)) rowMap.set(r, []);
        rowMap.get(r).push({ ...g, _sortCol: c, _origIdx: idx });
      });

      const flexRowsHtml = [...rowMap.keys()].sort((a, b) => a - b).map((rIdx, displayRowIdx) => {
        const rowGuests = rowMap.get(rIdx).sort((a, b) => (a._sortCol - b._sortCol) || (a._origIdx - b._origIdx));
        const cellsHtml = rowGuests.map(g => {
          const isCancel = isGuestCancelled(g), isUnknownCnt = !isCancel && isGuestCountUnknown(g), isUnknownName = !isCancel && isGuestNameUnknown(g);
          const cntVal = getGuestCountValue(g), displayName = formatGuestNameLabel(g);
          const assignedNow = isCancel ? 0 : countAssignedSeatsForGuest(g.id), shopNow = isCancel ? 0 : countShopSeatsForGuest(g.id);
          const isDone = !isCancel && !isUnknownCnt && !isUnknownName && placed.has(String(g.id)), boatLabel = assignedNow > 0 ? getGuestAssignedBoats(g.id) : "";
          const cntLabelTxt = isUnknownCnt ? " ?名(要確認)" : ` ${cntVal}名`;
          const labelInner = `<span class="cell-guest-name ${isDone ? 'strike-name' : ''}" style="${isCancel ? 'color:#fca5a5;' : (isUnknownName ? 'color:#fecaca;' : '')}">${displayName}</span><span class="cell-guest-cnt" style="${isUnknownCnt ? 'color:#fca5a5;' : ''}">${cntLabelTxt}</span>`;
          const labelWrapped = (!isCancel && shopNow > 0) ? `<span class="hand-circle-wrap" style="padding:1px 7px 2px;">${handCircleSvgHtml()}${labelInner}</span>` : labelInner;
          const subHtml = (!isCancel && g.subText) ? `<div class="cell-guest-sub">${g.subText}</div>` : "";
          return `<div class="layout-cell ${isDone ? 'done-slot' : ''} ${isCancel ? 'is-cancelled' : ''}" style="${(isUnknownCnt || isUnknownName) ? 'border-color:#ef4444;' : ''}" onclick="openEdit('${g.id}')">${isCancel ? cancelCrossSvgHtml() : ""}<div style="position:relative; z-index:4;">${labelWrapped}</div>${subHtml}${isCancel ? `<div class="cell-guest-note" style="color:#fca5a5;">✕ キャンセル</div>` : (g.note ? `<div class="cell-guest-note">${g.note}</div>` : "")}${boatLabel ? `<span class="boat-tag">${boatLabel}${!isDone ? `(${assignedNow}/${cntVal || 1})` : ""}</span>` : ""}</div>`;
        }).join("");
        return `<div class="layout-flex-row"><span class="row-badge-label">${displayRowIdx + 1}段(${rowGuests.length})</span>${cellsHtml}</div>`;
      }).join("");

      bodyHtml = `<div class="accordion-body"><div class="sheet-summary"><div><div style="font-size:13px; color:var(--sub);">【${cur.fish}】段ごと横並び表示（有効${activeGuests.length}組${writtenInfo}）</div><div style="font-size:17px; font-weight:400; color:#fff;">合計 ${totCnt}名 <span style="font-size:14px; color:#6ee7b7;">（確定済 ${placedCnt}名 / 残 ${totCnt - placedCnt}名）</span></div></div><button type="button" class="warning" style="padding:6px 10px; font-size:13px;" onclick="openOrigImage()">元画像</button></div><div class="layout-scroll-wrap">${flexRowsHtml}</div></div>`;
    }
  }
  return `<div class="parsed-sheet-accordion" id="parsedSheetSection"><button type="button" class="accordion-trigger-btn" onclick="toggleParsedSheetAccordion()"><span>解析した予約表【${cur.fish}】（${activeGuests.length}組 / 計${totCnt}名）</span><span class="accordion-trigger-badge">${arrow}</span></button>${bodyHtml}</div>`;
}

function openOrigImage() {
  const src = lastOcrImageDataUrl || state.ocrImage;
  if (!src) { toast("元の予約表画像がまだ読み込まれていません"); return; }
  document.getElementById("origImgContainer").innerHTML = `<img src="${src}" alt="元の予約表画像" style="width:100%; height:auto; border-radius:8px; border:1px solid var(--bd);" />`;
  openModal("origImgModal");
}

function openAddModalForFish(fishName) {
  document.getElementById("addFish").value = fishName || state.activeFish || "カワハギ";
  openModal("addModal");
}

// 複数枠（●SEAT）の自動再配置を実行し、結果（成功・未配置・失敗）をダイアログで通知する
function runMultiShopRebalanceAndNotify(slot, actionMessage, adjMsg) {
  if (!slot || slot.step !== "seats") {
    if (actionMessage) toast(`${actionMessage}${adjMsg || ""}`);
    return;
  }

  let autoCleaned = [];
  let rebalRes = null;
  let rebalError = null;

 try {
    if (typeof cleanupExcessShopBlocksInSlot === "function") {
      autoCleaned = cleanupExcessShopBlocksInSlot(slot) || [];
    }
    if (typeof computeMultiShopPlacementOnSlot === "function") {
      rebalRes = computeMultiShopPlacementOnSlot(slot);
    } else if (typeof runAutoPlaceMultiShopBlocks === "function") {
      runAutoPlaceMultiShopBlocks(true);
    }
  } catch (err) {
    rebalError = err;
  }

  state.guestEditMode = false;
  save();
  render();
  if (document.getElementById("guestListModal").classList.contains("open")) {
    renderGuestListModal();
  }

  const lines = [];
  if (actionMessage) lines.push(actionMessage);
  if (adjMsg) lines.push(adjMsg.replace(/^（|）$/g, ""));
  if (autoCleaned.length > 0) {
    lines.push(`不要になった ${autoCleaned.join("・")} を自動解除しました。`);
  }

  if (rebalError) {
    lines.push(`複数枠の自動再配置に失敗しました：${rebalError.message || rebalError}`);
    if (typeof showCustomAlert === "function") {
      showCustomAlert(lines.join("\n"));
    } else {
      alert(lines.join("\n"));
    }
    return;
  }

  if (rebalRes && !rebalRes.ok) {
    const unplacedTxt = Array.isArray(rebalRes.unplacedSizes) && rebalRes.unplacedSizes.length > 0
      ? rebalRes.unplacedSizes.join("・")
      : "一部";
    lines.push(`複数枠を自動再配置できませんでした（未配置：${unplacedTxt}）。空き席を確認してください。`);
    if (typeof showCustomAlert === "function") {
      showCustomAlert(lines.join("\n"));
    } else {
      alert(lines.join("\n"));
    }
    return;
  }

  if (rebalRes && rebalRes.placedCount > 0) {
    lines.push(`複数枠（${rebalRes.placedCount}枠）の自動再配置に成功しました。`);
    if (typeof showCustomAlert === "function") {
      showCustomAlert(lines.join("\n"));
    } else {
      toast(lines.join(" / "));
    }
    return;
  }

  if (autoCleaned.length > 0) {
    if (typeof showCustomAlert === "function") {
      showCustomAlert(lines.join("\n"));
    } else {
      toast(lines.join(" / "));
    }
    return;
  }

  if (actionMessage) {
    toast(`${actionMessage}${adjMsg || ""}`);
  }
}

// 船選択＋「選んだ船に増やす／から減らす」「自動調整しない」の確認ダイアログを表示
function openSeatAdjustConfirmDialog(slot, delta, reasonText, onDone, targetId = null) {
  if (!slot || slot.step !== "seats" || !slot.boats || slot.boats.length === 0 || !delta) {
    if (typeof onDone === "function") onDone("");
    return;
  }

  const isAdd = delta > 0;
  const absDelta = Math.abs(delta);
  const actionLabel = isAdd ? "選んだ船に増やす" : "選んだ船から減らす";

  const oldModal = document.getElementById("ymSeatAdjustModal");
  if (oldModal) oldModal.remove();

  const overlay = document.createElement("div");
  overlay.id = "ymSeatAdjustModal";
  overlay.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.78);display:flex;align-items:center;justify-content:center;padding:16px;";
  const boatChecksHtml = slot.boats.map((b, i) => {
    const curTotal = (b.leftSeats ? b.leftSeats.length : (b.leftCap || 0)) + (b.rightSeats ? b.rightSeats.length : (b.rightCap || 0));
    const leftLen = b.leftSeats ? b.leftSeats.length : (b.leftCap || 0);
    const rightLen = b.rightSeats ? b.rightSeats.length : (b.rightCap || 0);
    return `
      <label style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;background:#1e293b;border:1px solid #475569;cursor:pointer;color:#f8fafc;font-size:16px;">
        <input type="checkbox" class="ym-adj-boat-chk" value="${b.name}" checked style="width:20px;height:20px;accent-color:#38bdf8;" />
        <span style="flex:1;">${b.name}</span>
        <span style="font-size:13px;color:#cbd5e1;">現在 ${curTotal}席（左${leftLen}・右${rightLen}）</span>
      </label>
    `;
  }).join("");

  overlay.innerHTML = `
    <div style="width:100%;max-width:400px;background:#0f172a;border:1.5px solid #38bdf8;border-radius:16px;padding:18px;color:#f8fafc;box-shadow:0 20px 40px rgba(0,0,0,0.5);">
      <div style="font-size:18px;font-weight:700;margin-bottom:6px;">席数の調整確認</div>
      <div style="font-size:14.5px;color:#cbd5e1;line-height:1.5;margin-bottom:14px;">
        ${reasonText}<br>
        予約が <strong style="color:${isAdd ? '#7dd3fc' : '#fca5a5'};font-size:16px;">${isAdd ? `+${absDelta}名` : `-${absDelta}名`}</strong> 変わりました。対象の船を選んでください。
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">
        ${boatChecksHtml}
      </div>
      <div style="font-size:12px;color:#94a3b8;line-height:1.4;margin-bottom:14px;">
        ※1隻だけ選ぶとその船に増減、2隻以上選ぶと選んだ船で分散します（端数はできる限り31号船の左舷を少なくします）。
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        <button type="button" id="ymSeatAdjApplyBtn" style="width:100%;padding:12px;border-radius:10px;border:none;background:${isAdd ? '#0284c7' : '#dc2626'};color:#fff;font-size:16px;font-weight:700;cursor:pointer;">
          ${actionLabel}（${isAdd ? `+${absDelta}` : `-${absDelta}`}席）
        </button>
        <button type="button" id="ymSeatAdjSkipBtn" style="width:100%;padding:11px;border-radius:10px;border:1px solid #64748b;background:#1e293b;color:#e2e8f0;font-size:15px;cursor:pointer;">
          自動調整しない<span style="display:block;font-size:11.5px;color:#94a3b8;margin-top:2px;">手動で調整</span>
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const closeDlg = () => overlay.remove();

  document.getElementById("ymSeatAdjApplyBtn").onclick = () => {
    const selectedNames = [...overlay.querySelectorAll(".ym-adj-boat-chk:checked")].map(el => el.value);
    if (selectedNames.length === 0) {
      toast("対象の船を1隻以上選んでください");
      return;
    }
    const targetBoats = slot.boats.filter(b => selectedNames.includes(b.name));
    const plan = typeof calcProportionalSeatDelta === "function"
      ? calcProportionalSeatDelta(targetBoats, delta)
      : {};
    const changed = [];
    targetBoats.forEach(b => {
      const d = plan[b.name] || 0;
      if (d > 0) {
        const anchorSide = (seatArr) => {
          if (!Array.isArray(seatArr) || seatArr.length === 0) return "tail";
          const idStr = targetId != null ? String(targetId) : null;
          const indices = [];
          seatArr.forEach((c, i) => {
            if (!c || c.type !== "ASSIGNED") return;
            if (idStr === null || String(c.guestId) === idStr) {
              indices.push(i);
            }
          });
          if (indices.length === 0) return "tail";
          const minIdx = indices[0];
          const maxIdx = indices[indices.length - 1];
          const headHit = minIdx === 0;
          const tailHit = maxIdx === seatArr.length - 1;
          if (headHit && !tailHit) return "head";
          if (tailHit && !headHit) return "tail";
          const center = (minIdx + maxIdx) / 2;
          const mid = (seatArr.length - 1) / 2;
          return center <= mid ? "head" : "tail";
        };
        const appendByAnchor = (seatArr, addCount) => {
          const arr = Array.isArray(seatArr) ? seatArr : [];
          const side = anchorSide(arr);
          for (let i = 0; i < addCount; i++) {
            if (side === "tail") arr.unshift(null);
            else arr.push(null);
          }
          return arr;
        };
        let curLeft = Array.isArray(b.leftSeats) ? b.leftSeats.length : (Number(b.leftCap) || 0);
        let curRight = Array.isArray(b.rightSeats) ? b.rightSeats.length : (Number(b.rightCap) || 0);
        let addLeft = 0;
        let addRight = 0;
        for (let i = 0; i < d; i++) {
          if (curLeft < curRight) {
            addLeft += 1;
            curLeft += 1;
          } else {
            addRight += 1;
            curRight += 1;
          }
        }
        if (addRight > 0) {
          b.rightSeats = appendByAnchor(b.rightSeats, addRight);
          b.rightCap = b.rightSeats.length;
        }
        if (addLeft > 0) {
          b.leftSeats = appendByAnchor(b.leftSeats, addLeft);
          b.leftCap = b.leftSeats.length;
        }
        changed.push(`${b.name}+${d}`);
      } else if (d < 0 && typeof applySeatDeltaToBoat === "function") {
        const applied = applySeatDeltaToBoat(b, d);
        if (applied !== 0) changed.push(`${b.name}${applied}`);
      }
    });
    closeDlg();
    const msg = changed.length > 0 ? `（席調整: ${changed.join("・")}）` : "（確定席の都合で調整できませんでした）";
    if (typeof onDone === "function") onDone(msg);
  };

  document.getElementById("ymSeatAdjSkipBtn").onclick = () => {
    closeDlg();
    if (typeof onDone === "function") onDone("（席数は手動調整）");
  };
}

function addGuest() {
  const fish = normalizeFishLabel(document.getElementById("addFish").value || state.activeFish || "不明");
  const name = normalizeParsedName(document.getElementById("addName").value.trim());
  const subText = normalizeParsedSubText(document.getElementById("addSub").value.trim().toUpperCase());
  const count = Math.min(15, Math.max(1, parseInt(document.getElementById("addCount").value, 10) || 1));
  const note = document.getElementById("addNote").value.trim();
  if (!name) { toast("名前を入力してください"); return; }

  pushUndo(`${fish}に${name}様を追加`);
  if (!state.fishData[fish]) {
    state.fishData[fish] = createEmptyFishSlot(fish);
    if (!state.fishList.includes(fish)) state.fishList.push(fish);
  }
  const targetSlot = state.fishData[fish];
  const nextRow = targetSlot.guests.length > 0 ? Math.max(...targetSlot.guests.map(x => Number(x.row) || 0)) + 1 : 0;
  targetSlot.guests.push({ id: makeUniqueId("add"), name, nameUnknown: false, subText, count, note, cancelled: false, row: nextRow, col: 0 });
  state.activeFish = fish; state.ocrLoaded = true;
  document.getElementById("addName").value = ""; document.getElementById("addSub").value = ""; document.getElementById("addNote").value = "";
  state.guestEditMode = false;
 save(); render();
  if (document.getElementById("guestListModal").classList.contains("open")) renderGuestListModal();
  closeModal("addModal");

  setTimeout(() => {
    openSeatAdjustConfirmDialog(targetSlot, count, `【${fish}】${name}様（${count}名）を追加`, (adjMsg) => {
      save(); render();
      if (document.getElementById("guestListModal").classList.contains("open")) renderGuestListModal();
      const isDeficit = alertIfSlotSeatDeficit(targetSlot);
      if (isDeficit) {
        toast(`【${fish}】に ${name}様（${count}名）を追加しました（要席数確認）${adjMsg || ""}`);
      } else {
        runMultiShopRebalanceAndNotify(targetSlot, `【${fish}】に ${name}様（${count}名）を追加しました。`, adjMsg);
      }
    });
  }, 50);
}

function openEdit(id) {
  const found = findGuestAcrossAllFish(id);
  if (!found) return;
  const dl = document.getElementById("editFishDatalist");
  dl.innerHTML = [...new Set([...state.fishList, ...PRESET_FISH])].map(f => `<option value="${f}">`).join("");
  const currentCnt = getGuestCountValue(found.guest);
  const unknownName = isGuestNameUnknown(found.guest);
  const nameInp = document.getElementById("editName");
  const cntInp = document.getElementById("editCount");

  document.getElementById("editId").value = found.guest.id;
  document.getElementById("editFish").value = found.fish;
  nameInp.value = unknownName ? "" : found.guest.name;
  nameInp.placeholder = unknownName ? "名前を入力（要確認）" : "お客様名";
  document.getElementById("editSub").value = found.guest.subText || "";
  cntInp.value = currentCnt !== null ? currentCnt : "";
  cntInp.placeholder = currentCnt === null ? "人数を入力（例：2）" : "1〜15";
  document.getElementById("editNote").value = found.guest.note || "";

  const cancelBtn = document.getElementById("toggleCancelBtn");
  if (isGuestCancelled(found.guest)) { cancelBtn.textContent = "↺ キャンセルを解除（通常予約に戻す）"; cancelBtn.className = "success"; }
  else { cancelBtn.textContent = "✕ キャンセル（×印をつける）"; cancelBtn.className = "warning"; }
  openModal("editModal");

  if (!isGuestCancelled(found.guest) && (unknownName || currentCnt === null)) {
    setTimeout(() => {
      if (unknownName && nameInp) nameInp.focus();
      else if (currentCnt === null && cntInp) cntInp.focus();
    }, 80);
  }
}

function toggleCancelGuest() {
  const id = document.getElementById("editId").value, found = findGuestAcrossAllFish(id);
  if (!found) return;
  const displayName = formatGuestNameLabel(found.guest);
  const cntLabel = getGuestCountValue(found.guest) ? `${getGuestCountValue(found.guest)}名` : "人数未確定";
  if (!isGuestCancelled(found.guest)) {
    showCustomConfirm(`${displayName} 様（${cntLabel}）をキャンセル扱いにして「×」をつけますか？\n（※確保していた座席・●SEAT マークは解除され、合計人数から除外されます）`, () => {
      pushUndo(`${displayName}様をキャンセル（×）`);
      const cancelCnt = getGuestCountValue(found.guest) || 0;
      found.guest.cancelled = true;
      removeGuestFromSlot(found.slot, id);
      clearMarksForGuestInSlot(found.slot, id);
      if (String(state.selId) === String(id)) { state.selId = null; state.customSplitMode = false; }

      state.guestEditMode = false;
      save(); render();
      if (document.getElementById("guestListModal").classList.contains("open")) renderGuestListModal();
      closeModal("editModal");

      openSeatAdjustConfirmDialog(found.slot, -cancelCnt, `${displayName}様をキャンセル（×）`, (adjMsg) => {
        runMultiShopRebalanceAndNotify(found.slot, `${displayName}様に「×」をつけました。`, adjMsg);
      });
    });
    return;
  } else {
    pushUndo(`${displayName}様のキャンセル解除`);
    const restoreCnt = getGuestCountValue(found.guest) || 0;
    found.guest.cancelled = false;

    state.guestEditMode = false;
    save(); render();
    if (document.getElementById("guestListModal").classList.contains("open")) renderGuestListModal();
    closeModal("editModal");

    openSeatAdjustConfirmDialog(found.slot, restoreCnt, `${displayName}様のキャンセル解除`, (adjMsg) => {
      save(); render();
      if (document.getElementById("guestListModal").classList.contains("open")) renderGuestListModal();
      if (!alertIfSlotSeatDeficit(found.slot)) {
        runMultiShopRebalanceAndNotify(found.slot, `${displayName}様のキャンセルを解除しました。`, adjMsg);
      }
    });
    return;
  }
}

function stepEdit(d) {
  const inp = document.getElementById("editCount");
  const curVal = parseInt(inp.value, 10);
  const base = Number.isInteger(curVal) && curVal >= 1 ? curVal : 1;
  inp.value = Math.min(15, Math.max(1, base + d));
}

function clearAutoShopSeatsForExpansion(slot) {
  if (!slot || !Array.isArray(slot.boats)) return;
  slot.boats.forEach(b => ["leftSeats", "rightSeats"].forEach(sk => {
    const seatsArr = b[sk] || [];
    for (let i = 0; i < seatsArr.length; i++) {
      const c = seatsArr[i];
      if (!c) continue;
      if (isShopSeat(c) && !c.holderId) {
        seatsArr[i] = null;
      }
    }
  }));
}

function expandGuestAssignedContiguous(slot, targetId, name, count, note) {
  if (!slot || !Array.isArray(slot.boats) || slot.boats.length === 0) return 0;
  const orderedBoats = sortBoatsByStandardOrder(slot.boats);
  const assignedLocs = [];
  orderedBoats.forEach(b => ["leftSeats", "rightSeats"].forEach(sk => {
    const seatsArr = b[sk] || [];
    seatsArr.forEach((c, idx) => {
      if (c && c.type === "ASSIGNED" && String(c.guestId) === String(targetId)) {
        assignedLocs.push({ seats: seatsArr, idx, cell: c });
      }
    });
  }));

  if (assignedLocs.length === 0 || assignedLocs.length >= count) return 0;

  // 最も席数が多い舷を基準にする
  const bySeats = new Map();
  assignedLocs.forEach(loc => {
    if (!bySeats.has(loc.seats)) bySeats.set(loc.seats, []);
    bySeats.get(loc.seats).push(loc);
  });
  let seatsArr = assignedLocs[0].seats;
  let baseLoc = assignedLocs[0];
  let maxLen = 0;
  bySeats.forEach((arr, sArr) => {
    if (arr.length > maxLen) {
      maxLen = arr.length;
      seatsArr = sArr;
      baseLoc = arr[0];
    }
  });

  const sideLocs = (bySeats.get(seatsArr) || []).sort((a, b) => a.idx - b.idx);
  const existingIndices = sideLocs.map(l => l.idx);
  const minIdx = existingIndices[0];
  const maxIdx = existingIndices[existingIndices.length - 1];
  const isAvailableForGuest = (c) =>
    !c ||
    c.type === "EMPTY" ||
    (c.type === "ASSIGNED" && String(c.guestId) === String(targetId)) ||
    (isShopSeat(c) && !c.holderId);

  const makeCell = (templateCell) => {
    const hadSplitSuffix = /\(分\)$/.test(String(templateCell.name || ""));
    return {
      ...templateCell,
      type: "ASSIGNED",
      guestId: String(targetId),
      name: hadSplitSuffix ? `${name}(分)` : name,
      count,
      note
    };
  };

  // 既存の確定席（targetId）が先頭寄りならミヨ基準、末尾寄りなら艫基準で連続区間を探索
  const headHit = minIdx === 0;
  const tailHit = maxIdx === seatsArr.length - 1;
  const preferHead = (headHit && !tailHit) || (!headHit && !tailHit && ((minIdx + maxIdx) / 2) <= ((seatsArr.length - 1) / 2));

  const candidates = [];
  if (preferHead) {
    for (let start = 0; start <= seatsArr.length - count; start++) {
      const end = start + count - 1;
      if (start > minIdx || end < maxIdx) continue;
      let ok = true;
      for (let i = start; i <= end; i++) {
        if (!isAvailableForGuest(seatsArr[i])) {
          ok = false;
          break;
        }
      }
      if (ok) candidates.push({ start, end });
    }
  } else {
    for (let start = seatsArr.length - count; start >= 0; start--) {
      const end = start + count - 1;
      if (start > minIdx || end < maxIdx) continue;
      let ok = true;
      for (let i = start; i <= end; i++) {
        if (!isAvailableForGuest(seatsArr[i])) {
          ok = false;
          break;
        }
      }
      if (ok) candidates.push({ start, end });
    }
  }

  if (candidates.length > 0) {
    const chosen = candidates[0];
    const beforeCount = existingIndices.length;
    for (let i = chosen.start; i <= chosen.end; i++) {
      seatsArr[i] = makeCell(baseLoc.cell);
    }
    return Math.max(0, count - beforeCount);
  }

  // 連続区間で取れない場合でも、不足人数分を近くの空き席（同舷→他舷・他船）に必ず埋める
  let need = count - assignedLocs.length;
  let added = 0;
  const anchorIdx = preferHead ? minIdx : maxIdx;

  // 1) まず同じ舷の空き席を基準位置から近い順に埋める
  const sameSideFree = [];
  for (let i = 0; i < seatsArr.length; i++) {
    if (isAvailableForGuest(seatsArr[i]) && !(seatsArr[i] && seatsArr[i].type === "ASSIGNED" && String(seatsArr[i].guestId) === String(targetId))) {
      sameSideFree.push(i);
    }
  }
  sameSideFree.sort((a, b) => Math.abs(a - anchorIdx) - Math.abs(b - anchorIdx));
  for (const idx of sameSideFree) {
    if (need <= 0) break;
    seatsArr[idx] = makeCell(baseLoc.cell);
    need--;
    added++;
  }

  // 2) それでも足りなければ、同じ船・他船の空き席に埋める
  if (need > 0) {
    for (const b of orderedBoats) {
      for (const sk of ["leftSeats", "rightSeats"]) {
        const arr = b[sk] || [];
        if (arr === seatsArr) continue;
        for (let i = 0; i < arr.length; i++) {
          if (need <= 0) break;
          if (!arr[i] || arr[i].type === "EMPTY" || (isShopSeat(arr[i]) && !arr[i].holderId)) {
            arr[i] = makeCell(baseLoc.cell);
            need--;
            added++;
          }
        }
        if (need <= 0) break;
      }
      if (need <= 0) break;
    }
  }

  return added;
}

function saveEdit() {
  const id = document.getElementById("editId").value, nextFish = normalizeFishLabel(document.getElementById("editFish").value);
  const name = normalizeParsedName(document.getElementById("editName").value.trim());
  const rawCnt = parseInt(document.getElementById("editCount").value, 10);
  if (!name || isNameUnknownValue(name, false)) {
    toast("名前が未確定です。正しいお客様名を入力してください");
    return;
  }
  if (!Number.isInteger(rawCnt) || rawCnt < 1) {
    toast("人数が不明・未入力です。1以上の人数を入力してください");
    return;
  }
  const count = Math.min(15, Math.max(1, rawCnt));
  const subText = normalizeParsedSubText(document.getElementById("editSub").value.trim().toUpperCase());
  const note = document.getElementById("editNote").value.trim();
  const found = findGuestAcrossAllFish(id);
  if (!found) return;

  pushUndo(`${name}様の予約修正`);
  const targetId = String(id);

  let editCountDiff = 0;
  if (found.fish === nextFish) {
    const prevCount = getGuestCountValue(found.guest) || 0;
    editCountDiff = !isGuestCancelled(found.guest) ? (count - prevCount) : 0;
    found.guest.name = name;
    found.guest.nameUnknown = false;
    found.guest.subText = subText;
    found.guest.count = count;
    found.guest.note = note;

    // すでに座席表に入っている席の位置は消さずに維持し、名前・人数・メモだけをそのまま更新する
    const orderedBoats = sortBoatsByStandardOrder(found.slot.boats || []);
    const assignedLocs = [];
    const shopLocs = [];
    orderedBoats.forEach(b => ["leftSeats", "rightSeats"].forEach(sk => {
      const seatsArr = b[sk] || [];
      const centerIdx = (seatsArr.length - 1) / 2;
      seatsArr.forEach((c, idx) => {
        if (!c) return;
        const distFromCenter = Math.abs(idx - centerIdx);
        if (c.type === "ASSIGNED" && String(c.guestId) === targetId) {
          assignedLocs.push({ seats: seatsArr, idx, distFromCenter, cell: c });
        } else if (isShopSeat(c) && String(c.holderId) === targetId) {
          shopLocs.push({ seats: seatsArr, idx, distFromCenter, cell: c });
        }
      });
    }));

    // 連続した並びを絶対に崩さず、各並びの両端のうち胴の間（真ん中）に近い側から1席ずつ削る
    const trimSeatsKeepContiguousAndEnds = (locs, targetCount) => {
      if (locs.length <= targetCount) return locs;
      const byArr = new Map();
      locs.forEach(loc => {
        if (!byArr.has(loc.seats)) byArr.set(loc.seats, []);
        byArr.get(loc.seats).push(loc);
      });
      const runs = [];
      byArr.forEach(arrLocs => {
        arrLocs.sort((a, b) => a.idx - b.idx);
        let current = [];
        arrLocs.forEach(loc => {
          if (current.length === 0 || loc.idx === current[current.length - 1].idx + 1) {
            current.push(loc);
          } else {
            runs.push(current);
            current = [loc];
          }
        });
        if (current.length > 0) runs.push(current);
      });

      let remaining = locs.length;
      while (remaining > targetCount) {
        let bestRun = null;
        let bestIsTail = true;
        let bestDist = Infinity;
        let bestIdx = -1;

        runs.forEach(run => {
          if (run.length === 0) return;
          const head = run[0];
          if (head.distFromCenter < bestDist || (head.distFromCenter === bestDist && head.idx > bestIdx)) {
            bestRun = run;
            bestIsTail = false;
            bestDist = head.distFromCenter;
            bestIdx = head.idx;
          }
          if (run.length > 1) {
            const tail = run[run.length - 1];
            if (tail.distFromCenter < bestDist || (tail.distFromCenter === bestDist && tail.idx > bestIdx)) {
              bestRun = run;
              bestIsTail = true;
              bestDist = tail.distFromCenter;
              bestIdx = tail.idx;
            }
          }
        });

        if (!bestRun) break;
        const removed = bestIsTail ? bestRun.pop() : bestRun.shift();
        removed.seats[removed.idx] = null;
        remaining -= 1;
      }

      return runs.flat();
    };

    const keptAssigned = trimSeatsKeepContiguousAndEnds(assignedLocs, count);
    keptAssigned.forEach(loc => {
      const hadSplitSuffix = /\(分\)$/.test(String(loc.cell.name || ""));
      loc.cell.name = hadSplitSuffix ? `${name}(分)` : name;
      loc.cell.count = count;
      loc.cell.note = note;
    });

    // 増席時の自動枠クリアと並び拡張は、席数調整ダイアログ完了後（onDone）にまとめて実行する

    // 名前付き店取り枠が入っていた場合も同様に並びを維持し、胴の間寄りの端から解除する
    const keptShop = trimSeatsKeepContiguousAndEnds(shopLocs, count);
    keptShop.forEach(loc => {
      loc.cell.holderName = name;
      loc.cell.holderCount = count;
    });
  } else {
    const srcFish = found.fish;
    const srcSlot = found.slot;
    removeGuestFromSlot(srcSlot, id);
    clearMarksForGuestInSlot(srcSlot, id);
    srcSlot.guests = srcSlot.guests.filter(x => String(x.id) !== targetId);

    if (!state.fishData[nextFish]) {
      state.fishData[nextFish] = createEmptyFishSlot(nextFish);
      if (!state.fishList.includes(nextFish)) state.fishList.push(nextFish);
    }
    const dstSlot = state.fishData[nextFish];
    const nextRow = dstSlot.guests.length > 0 ? Math.max(...dstSlot.guests.map(x => Number(x.row) || 0)) + 1 : 0;
    dstSlot.guests.push({ ...found.guest, name, nameUnknown: false, subText, count, note, row: nextRow, col: 0 });

    const remainingActiveInSrc = getActiveGuests(srcSlot);
    let srcCleanupNote = "";
    if (remainingActiveInSrc.length === 0) {
      const closedSrcTab = cleanupEmptyFishSlot(srcFish, nextFish);
      srcCleanupNote = closedSrcTab
        ? `（${srcFish}は0名になったため配船とタブを自動解除しました）`
        : `（${srcFish}は0名になったため配船を自動解除しました）`;
    } else if (srcSlot.step === "seats") {
      runMultiShopRebalanceAndNotify(srcSlot, `「${srcFish}」から${name}様を移動しました。`, "");
    }

    toast(`${name} 様を「${nextFish}」へ移動しました${srcCleanupNote}`);
  }

  state.guestEditMode = false;
  save(); render();
  if (document.getElementById("guestListModal").classList.contains("open")) renderGuestListModal();
  closeModal("editModal");
const checkSlot = state.fishData[nextFish];
  if (found.fish === nextFish && editCountDiff !== 0) {
    if (editCountDiff > 0) {
      clearAutoShopSeatsForExpansion(checkSlot);
      expandGuestAssignedContiguous(checkSlot, targetId, name, count, note);
    }
    save();
    const isDeficit = alertIfSlotSeatDeficit(checkSlot);
    runMultiShopRebalanceAndNotify(
      checkSlot,
      isDeficit ? `${name}様の変更を保存しました（要席数確認）。` : `${name}様の変更を保存しました。`,
      ""
    );
    render();
    if (document.getElementById("guestListModal").classList.contains("open")) renderGuestListModal();
  } else if (!alertIfSlotSeatDeficit(checkSlot)) {
    runMultiShopRebalanceAndNotify(
      checkSlot,
      found.fish === nextFish ? `${name}様の変更を保存しました。` : `${name}様を「${nextFish}」へ移動しました。`,
      ""
    );
  }
}
function delGuest() {
  const id = document.getElementById("editId").value;
  showCustomConfirm("この予約をリストから完全に削除しますか？", () => {
    state.guestEditMode = false;
    removeVerifyGuest(id);
    if (document.getElementById("guestListModal").classList.contains("open")) renderGuestListModal();
    closeModal("editModal");
  });
}

function resetSeatsOnly() {
  const cur = getCur();
  showCustomConfirm(`「${cur.fish}」の全座席を空に戻しますか？`, () => {
    pushUndo(`${cur.fish} 全座席リセット`);
    cur.boats.forEach(b => { b.leftSeats = Array(Number(b.leftCap)).fill(null); b.rightSeats = Array(Number(b.rightCap)).fill(null); });
    state.selId = null; state.selShopBlockId = null; state.activeShopDraftBlockId = null;
    save(); render(); closeModal("setupModal"); toast(`「${cur.fish}」の座席をリセットしました`);
  });
}

function createCompressedDataUrl(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxW = 1100, scale = img.width > maxW ? (maxW / img.width) : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.onerror = () => resolve(ev.target.result);
      img.src = ev.target.result;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

function renderOcrDropZonePreview(previewUrl) {
  const previewBox = document.getElementById("ocrPreviewBox");
  const previewImg = document.getElementById("ocrPreviewImg");
  const dz = document.getElementById("ocrDropZone");
  const pickTitle = document.getElementById("ocrPickLabelText");
  const pickSub = document.getElementById("ocrPickSubText");
  if (!dz) return;

  if (previewUrl) {
    lastOcrImageDataUrl = previewUrl;
    if (previewImg) previewImg.src = previewUrl;
    if (previewBox) previewBox.style.display = "flex";
    dz.style.minHeight = "54px";
    dz.style.padding = "10px";
    if (pickTitle) pickTitle.textContent = "🔄 別の写真を選び直す";
    if (pickSub) pickSub.style.display = "none";
  } else {
    lastOcrImageDataUrl = null;
    if (previewImg) previewImg.src = "";
    if (previewBox) previewBox.style.display = "none";
    dz.style.minHeight = "110px";
    dz.style.padding = "16px 14px";
    if (pickTitle) pickTitle.textContent = "📷 ここをタップして予約表の写真を選択";
    if (pickSub) pickSub.style.display = "block";
  }
}

async function onOcrFileSelected(inputEl) {
  const f = inputEl && inputEl.files && inputEl.files[0];
  const btn = document.getElementById("ocrBtn");
  const msg = document.getElementById("ocrMsg");
  if (!f) return;
  if (msg) msg.innerHTML = "";

  if (btn) {
    btn.disabled = false;
    btn.textContent = "この写真でAI解析を開始する";
  }
  toast("写真を選択しました。「この写真でAI解析を開始する」を押してください");

  const compressedUrl = await createCompressedDataUrl(f);
  if (compressedUrl) {
    renderOcrDropZonePreview(compressedUrl);
  }
}

async function runOcr() {
  const key = getSharedApiKey();
  if (!key) { toast("先に設定からAPIキーを入力してください"); return; }
  const f = document.getElementById("ocrFile").files[0];
  if (!f) { toast("上の枠をタップして写真を選択してください"); return; }
  const rawModel = getActiveSharedModelInfo().modelId;
  const normalizedFallback = String(rawModel || "")
    .replace(/^models\//i, "")
    .replace(/[（(].*$/, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9.\s_-]/g, " ")
    .trim()
    .replace(/\s+/g, "-");
  const model = (typeof window.sanitizeGeminiModelId === "function"
    ? window.sanitizeGeminiModelId(typeof window.getActualModelName === "function" ? window.getActualModelName(rawModel) : rawModel)
    : normalizedFallback) || "gemini-3.8-flash";
  const btn = document.getElementById("ocrBtn");
  const closeBtn = document.getElementById("ocrCloseBtn");
  const spinnerBox = document.getElementById("ocrSpinnerBox");
  const spinnerText = document.getElementById("ocrSpinnerText");
  const msg = document.getElementById("ocrMsg");

  btn.disabled = true;
  btn.textContent = "AI解析を実行中...";
  if (closeBtn) closeBtn.disabled = true;
  if (msg) msg.innerHTML = "";
  if (spinnerText) spinnerText.textContent = `AIで予約表を読み取っています...（${model}）`;
  if (spinnerBox) spinnerBox.style.display = "flex";

  let timeoutId = null;
  let slowNoticeId = null;
  const controller = new AbortController();

  try {
    if (!navigator.onLine) {
      throw Object.assign(new Error("インターネットに接続されていません。電波状況を確認してやり直してください。"), { code: "OFFLINE" });
    }

    if (spinnerText) spinnerText.textContent = "画像を最適化しています...";
    const previewUrl = await createCompressedDataUrl(f);
    if (!previewUrl) {
      throw Object.assign(new Error("画像を読み込めませんでした。別の写真を選ぶか、撮影し直してください。"), { code: "IMAGE_ERROR" });
    }
    const mimeMatch = previewUrl.match(/^data:([^;]+);base64,/);
    const mimeType = mimeMatch ? mimeMatch[1] : (f.type || "image/jpeg");
    const b64 = previewUrl.split(",")[1];
    renderOcrDropZonePreview(previewUrl);

    if (spinnerText) spinnerText.textContent = `AIで予約表を読み取っています...（${model}）`;

    const prompt = `釣船「山下丸」の手書き予約表画像を解析し、書かれているすべての釣り物（魚種：例 カワハギ、アジ、アマダイ、スミイカ、カサゴ、マゴチ等）ごとに分類してJSONのみで出力してください。
...（プロンプト本文は変更なしのため省略）...
出力形式:{"targets":[{"fish":"カワハギ","writtenTotal":42,"rows":[[{"name":"井部 (L)","nameUnknown":false,"count":6,"countUnknown":false,"subText":"C1 JK","memo":"32 2席","hasDot":false,"rod":2,"kara":false}]]},{"fish":"アジ","writtenTotal":15,"rows":[[{"name":"","nameUnknown":true,"count":null,"countUnknown":true,"subText":"T","memo":"31号船","hasDot":false,"rod":0,"kara":false}]]}]}`;

    // 10秒以上かかっている場合に遅延案内を表示
    slowNoticeId = setTimeout(() => {
      if (spinnerText) spinnerText.textContent = "通信に少し時間がかかっています。そのままお待ちください...";
    }, 10000);

    // 60秒でタイムアウト
    timeoutId = setTimeout(() => {
      controller.abort();
    }, 60000);

    const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: mimeType, data: b64 } }] }],
        generationConfig: {
          response_mime_type: "application/json",
          temperature: 0
        }
      })
    });

    clearTimeout(timeoutId);
    clearTimeout(slowNoticeId);

    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      if (resp.status === 401 || resp.status === 403) {
        throw Object.assign(new Error("APIキーが無効か権限がありません。設定画面をご確認ください。"), { code: "AUTH" });
      }
      if (resp.status === 429 || resp.status >= 500) {
        throw Object.assign(new Error("AIサーバーが混雑しているか、一時的なエラーです。少し時間をおいてやり直してください。"), { code: "SERVER" });
      }
      throw new Error(data.error?.message || `APIエラー (${resp.status})`);
    }

    const rawText = (data.candidates?.[0]?.content?.parts?.[0]?.text || "").replace(/```json/gi, "").replace(/```/g, "").trim();
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (jsonErr) {
      throw Object.assign(new Error("文字の読み取り結果を取得できませんでした。明るい場所でピントを合わせて撮影し直してください。"), { code: "PARSE" });
    }

    const newFishData = {}, newFishList = [];
    const targets = Array.isArray(parsed.targets) && parsed.targets.length > 0
      ? parsed.targets
      : [{ fish: "不明", writtenTotal: parsed.writtenTotal || null, rows: parsed.rows || [] }];

    let unconfirmedGuestCount = 0;

    targets.forEach(t => {
      const fishName = normalizeFishLabel(t.fish);
      const flatGuests = [];
      if (Array.isArray(t.rows)) {
        t.rows.forEach((rowArr, rIdx) => {
          if (!Array.isArray(rowArr)) return;
          rowArr.forEach((g, cIdx) => {
            if (!g) return;
            const rawName = normalizeParsedName(g.name);
            const nameUnknown = isNameUnknownValue(rawName, Boolean(g.nameUnknown));
            const extraMemo = String(g.memo || g.note || "").trim();
            const rawCnt = g.countUnknown ? null : parseStrictGuestCount(g.count, extraMemo);
            const finalCnt = rawCnt !== null ? rawCnt : null;

            if (nameUnknown && finalCnt === null && !extraMemo && !g.subText && !g.hasDot && !g.rod && !g.kara) {
              return;
            }

            const n = [];
            if (g.hasDot) n.push("前日場所取");
            if (Number(g.rod) > 0) n.push(`竿${g.rod}`);
            if (g.kara) n.push("カラ");
            if (extraMemo) n.push(extraMemo);

            const parsedMemo = parseParsedMemoAndHint(n.join(" / "), g.subText);
            if (nameUnknown || finalCnt === null) unconfirmedGuestCount += 1;

            flatGuests.push({
              id: makeUniqueId("ocr"),
              name: nameUnknown ? "名前未確認" : rawName,
              nameUnknown,
              subText: normalizeParsedSubText(g.subText),
              count: finalCnt,
              note: parsedMemo.note,
              cancelled: false,
              row: rIdx,
              col: cIdx
            });
          });
        });
      }
      if (flatGuests.length === 0) return;

      const parsedWritten = Number(t.writtenTotal);
      const validWritten = Number.isInteger(parsedWritten) && parsedWritten > 0 ? parsedWritten : null;

      if (!newFishData[fishName]) {
        const slot = createEmptyFishSlot(fishName);
        slot.ocrWrittenTotal = validWritten;
        slot.guests = flatGuests;
        newFishData[fishName] = slot;
        newFishList.push(fishName);
      } else {
        const existing = newFishData[fishName];
        const rowOffset = existing.guests.length > 0 ? Math.max(...existing.guests.map(x => x.row)) + 1 : 0;
        flatGuests.forEach(fg => existing.guests.push({ ...fg, row: fg.row + rowOffset }));
        if (validWritten !== null) {
          existing.ocrWrittenTotal = (existing.ocrWrittenTotal || 0) + validWritten;
        }
      }
    });

    if (newFishList.length === 0) {
      throw new Error("予約データが見つかりませんでした。現在の座席表はそのまま保護されています。");
    }

    const totalNewGroups = newFishList.reduce((s, f) => s + (newFishData[f]?.guests?.length || 0), 0);
    if (totalNewGroups === 0) {
      throw new Error("有効な予約グループが見つかりませんでした。現在の座席表はそのまま保護されています。");
    }

    const hasExistingData = (state.fishList || []).some(f => {
      const fd = state.fishData?.[f];
      return fd && ((fd.guests && fd.guests.length > 0) || (fd.boats && fd.boats.some(b => [...(b.leftSeats || []), ...(b.rightSeats || [])].some(c => c !== null))));
    });
    if (hasExistingData) {
      const okOverwrite = confirm("すでに現在の予約・座席表データが入っています。\n新しく読み込んだデータで上書きしてよろしいですか？\n\n・OK：新しいデータで上書きする\n・キャンセル：現在の座席表をそのまま残す");
      if (!okOverwrite) {
        toast("現在の座席表を保護しました");
        return;
      }
    }

    state.fishData = newFishData; state.fishList = newFishList; state.activeFish = newFishList[0];
    state.ocrLoaded = true; lastOcrImageDataUrl = previewUrl; state.ocrImage = previewUrl;
    state.selId = null; state.selShopBlockId = null; state.activeShopDraftBlockId = null;
    draftBoats = []; undoStack = []; redoStack = [];

    save();
    closeModal("ocrModal");
    render();

    const totalGroups = newFishList.reduce((s, f) => s + newFishData[f].guests.length, 0);
    const totalPeople = newFishList.reduce((s, f) => s + newFishData[f].guests.reduce((a, g) => a + (getGuestCountValue(g) || 0), 0), 0);
    const mismatchFishList = newFishList.filter(f => {
      const slot = newFishData[f];
      if (!slot.ocrWrittenTotal) return false;
      const calc = slot.guests.reduce((a, g) => a + (getGuestCountValue(g) || 0), 0);
      return calc !== slot.ocrWrittenTotal;
    });

    if (unconfirmedGuestCount > 0 || mismatchFishList.length > 0) {
      state.parsedSheetOpen = true;
      save();
      render();
    }

    if (unconfirmedGuestCount > 0) {
      toast(`読み取り完了（${newFishList.join("・")} ／ 計${totalGroups}組）。人数または名前が未確定の行が ${unconfirmedGuestCount}件 あります。赤枠をタップして確認してください`, "alert");
    } else if (mismatchFishList.length > 0) {
      toast(`⚠ 読み取り完了（${mismatchFishList.join("・")}の合計人数が紙の記載と一致しません）。内容を確認してください`, "alert");
    } else {
      toast(`読み取り完了！（${newFishList.join("・")} ／ 計${totalGroups}組・${totalPeople}名）`);
    }
  } catch (e) {
    let errText = e?.message || "不明なエラーが発生しました";
    if (e?.name === "AbortError") {
      errText = "通信がタイムアウトしました（60秒）。電波の良い場所でもう一度お試しください。";
    } else if (!navigator.onLine && e?.code !== "OFFLINE") {
      errText = "インターネットに接続されていません。電波状況を確認してやり直してください。";
    }
    if (msg) msg.innerHTML = `<span style="color:#ef4444; font-weight:800;">エラー: ${errText}</span>`;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    if (slowNoticeId) clearTimeout(slowNoticeId);
    if (spinnerBox) spinnerBox.style.display = "none";
    if (closeBtn) closeBtn.disabled = false;
    const hasFile = document.getElementById("ocrFile") && document.getElementById("ocrFile").files.length > 0;
    btn.disabled = !hasFile;
    btn.textContent = "この写真でAI解析を開始する";
  }
}

function forceScrollAllToTop(extraEl) {
  const targets = [
    extraEl,
    document.getElementById("guestListModal"),
    document.getElementById("guestListModalBody"),
    document.getElementById("main"),
    document.scrollingElement,
    document.documentElement,
    document.body
  ];
  targets.forEach(el => {
    if (!el) return;
    try {
      if (el.scrollTop > 0) el.scrollTop = 0;
    } catch (e) {}
  });
  try { window.scrollTo(0, 0); } catch (e) {}
}
function openModal(id) {
  if (id === "setupModal") {
    refreshActiveModelDisplay();
    const jsonStr = buildExport32JsonString();
    document.getElementById("expArea").value = jsonStr || "本日の配船に32号船がありません";
  }
  if (id === "guestListModal") {
    state.placedGuestsOpen = false;
    renderGuestListModal();
  }
  if (id === "ocrModal") {
    const fileInp = document.getElementById("ocrFile");
    const btn = document.getElementById("ocrBtn");
    const spinnerBox = document.getElementById("ocrSpinnerBox");
    if (fileInp) fileInp.value = "";
    if (spinnerBox) spinnerBox.style.display = "none";
    if (btn) {
      btn.disabled = true;
      btn.textContent = "この写真でAI解析を開始する";
    }
    document.getElementById("ocrMsg").innerHTML = "";
    renderOcrDropZonePreview(null);
  }
  const modalEl = document.getElementById(id);
  modalEl.classList.add("open");
  if (id === "guestListModal") {
    updateBottomGuestBarDisplay();
    forceScrollAllToTop(modalEl);
    requestAnimationFrame(() => forceScrollAllToTop(modalEl));
    setTimeout(() => forceScrollAllToTop(modalEl), 60);
  }
}

function closeModal(id) {
  const modalEl = document.getElementById(id);
  if (modalEl) modalEl.classList.remove("open");
  if (id === "guestListModal") {
    state.guestEditMode = false;
    if (state.markMode === "SHOP" && !state.selId && !state.shopSlotSize && !state.selShopBlockId && !state.activeShopDraftBlockId) {
      resetShopModeState();
      render();
    }
    updateBottomGuestBarDisplay();
    forceScrollAllToTop(null);
    requestAnimationFrame(() => forceScrollAllToTop(null));
    setTimeout(() => forceScrollAllToTop(null), 60);
  }
}

function copyExp() { const a = document.getElementById("expArea"); a.select(); navigator.clipboard.writeText(a.value); toast("コピーしました"); }
function saveExp() { localStorage.setItem(SHARED_32, document.getElementById("expArea").value); toast("共有領域に保存しました"); }

init();
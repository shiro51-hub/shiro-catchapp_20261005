// ===== 【スキャン・予約一覧・画面初期化】seat-scan.js =====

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
    sortMode: parsed.sortMode || "desc",
    markMode: null,
    shopSlotSize: null,
    activeShopDraftBlockId: null,
    selShopBlockId: null,
    customSplitMode: false,
    seatEditMode: false,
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
        state = { ...state, ...parsed, savedDate: today, selShopBlockId: null, shopSlotSize: null, activeShopDraftBlockId: null, customSplitMode: false };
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

function openRenameFishModal(fromFish) {
  const target = fromFish || state.activeFish || "不明";
  document.getElementById("renameFromFish").value = target;
  document.getElementById("renameFromLabel").textContent = `現在の釣り物：「${target}」 → 変更後の釣り物`;
  const inp = document.getElementById("renameToFishInput");
  inp.value = target === "不明" || target === "乗合" ? "" : target;
  const chipsEl = document.getElementById("fishPresetChips");
  chipsEl.innerHTML = PRESET_FISH.map(name => `<button type="button" class="preset-chip" onclick="document.getElementById('renameToFishInput').value='${name}'">${name}</button>`).join("");
  openModal("renameFishModal");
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
  state.markMode = null; state.shopSlotSize = null; state.customSplitMode = false; state.seatEditMode = false;
  const cur = getCur();
  draftBoats = sortBoatsByStandardOrder(cur.boats || []).map(b => ({ name: b.name, leftCap: Number(b.leftCap), rightCap: Number(b.rightCap) }));
  save(); render();
  toast(`「${fishName}」に切り替えました`);
}

function toggleMenuCollapse() {
  state.menuCollapsed = !state.menuCollapsed;
  if (state.menuCollapsed) {
    state.selId = null; state.selShopBlockId = null; state.activeShopDraftBlockId = null;
    state.markMode = null; state.shopSlotSize = null; state.customSplitMode = false; state.seatEditMode = false;
  }
  save(); render();
}

function toggleParsedSheetAccordion() {
  state.parsedSheetOpen = !state.parsedSheetOpen;
  save();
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

function updateBottomGuestBarDisplay() {
  const cur = getCur();
  const m = document.getElementById("guestListModal");
  const isOpen = m && m.classList.contains("open");
  const btn = document.getElementById("quickGuestBtn");
  const titleEl = document.getElementById("quickGuestBtnText");
  const stateEl = document.getElementById("quickGuestToggleState");

  if (titleEl) titleEl.textContent = `予約一覧 ${cur.fish}`;
  if (stateEl) stateEl.textContent = isOpen ? "非表示" : "表示";
  if (btn) btn.classList.toggle("is-open", Boolean(isOpen));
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
  if (document.getElementById("guestListModal").classList.contains("open")) renderGuestListModal();
}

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
  pushUndo(`${found.guest.name}様の人数変更`);
  found.guest.count = Math.min(15, Math.max(1, Number(found.guest.count) + delta));
  removeGuestFromSlot(found.slot, id);
  save(); render();
}

function removeVerifyGuest(id) {
  const found = findGuestAcrossAllFish(id);
  if (!found) return;
  pushUndo(`${found.guest.name}様を削除`);
  removeGuestFromSlot(found.slot, id);
  clearMarksForGuestInSlot(found.slot, id);
  found.slot.guests = found.slot.guests.filter(g => String(g.id) !== String(id));
  if (String(state.selId) === String(id)) state.selId = null;
  const anyGuests = state.fishList.some(f => state.fishData[f] && state.fishData[f].guests.length > 0);
  if (!anyGuests) state.ocrLoaded = false;
  save(); render();
  toast("リストから削除しました");
}

function confirmVerifiedGuests() {
  const cur = getCur();
  const activeGuests = getActiveGuests(cur);
  if (activeGuests.length === 0) { toast("有効な予約客が1組もありません。予約表を読み込むか追加してください"); return; }
  draftBoats = cur.boats.length > 0
    ? sortBoatsByStandardOrder(cur.boats).map(b => ({ name: b.name, leftCap: Number(b.leftCap), rightCap: Number(b.rightCap) }))
    : [];
  cur.step = "boats";
  save(); render();
  toast(`「${cur.fish}」の予約人数を確定しました。出船する船と人数を指定してください`);
}

function toggleDraftBoat(name) {
  const idx = draftBoats.findIndex(b => b.name === name);
  if (idx >= 0) draftBoats.splice(idx, 1);
  else {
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
  const totalGuests = getActiveGuests(cur).reduce((a, g) => a + Number(g.count), 0);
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
    startBtn.disabled = !(draftBoats.length > 0 && draftBoats.every(b => (Number(b.leftCap) || 0) > 0 && (Number(b.rightCap) || 0) > 0));
  }
}

function onDraftCapLiveInput(idx, side, el) {
  const digits = String(el.value || "").replace(/[^0-9]/g, "");
  if (el.value !== digits) el.value = digits;
  const key = side === "left" ? "leftCap" : "rightCap";
  const parsed = parseInt(digits, 10);
  draftBoats[idx][key] = isNaN(parsed) ? 0 : Math.min(15, Math.max(0, parsed));
  if (!isNaN(parsed) && parsed > 15) el.value = "15";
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
  const invalidBoat = draftBoats.find(b => (Number(b.leftCap) || 0) <= 0 || (Number(b.rightCap) || 0) <= 0);
  if (invalidBoat) { toast(`${invalidBoat.name} の左舷・右舷の人数を入力してください`); return; }

  const orderedDraft = sortBoatsByStandardOrder(draftBoats);
  const oldMap = new Map(cur.boats.map(b => [b.name, b]));
  cur.boats = orderedDraft.map(b => {
    const lc = Number(b.leftCap), rc = Number(b.rightCap), old = oldMap.get(b.name);
    if (old) {
      const ls = [...old.leftSeats]; while (ls.length < lc) ls.push(null); if (ls.length > lc) ls.length = lc;
      const rs = [...old.rightSeats]; while (rs.length < rc) rs.push(null); if (rs.length > rc) rs.length = rc;
      return { name: b.name, leftCap: lc, rightCap: rc, leftSeats: ls, rightSeats: rs };
    }
    return { name: b.name, leftCap: lc, rightCap: rc, leftSeats: Array(lc).fill(null), rightSeats: Array(rc).fill(null) };
  });

  cur.step = "seats";
  cur.view = "overview";
  save(); render();
  toast(`「${cur.fish}」の配船を確定し、座席表を開始しました`);
}

function resetAllNewDay() {
  if (!confirm("すべての釣り物の予約一覧と座席を消去して、新しい日の画面に戻りますか？")) return;
  state.ocrLoaded = false; state.ocrImage = null; lastOcrImageDataUrl = null;
  state.menuCollapsed = false; state.parsedSheetOpen = false; state.customSplitMode = false; state.seatEditMode = false;
  state.selId = null; state.selShopBlockId = null; state.activeShopDraftBlockId = null;
  state.markMode = null; state.shopSlotSize = null;
  state.activeFish = "不明"; state.fishList = ["不明"]; state.fishData = { "不明": createEmptyFishSlot("不明") };
  draftBoats = []; undoStack = []; redoStack = [];
  closeModal("setupModal"); save(); render();
  toast("新しい営業日用に初期化しました");
}

function selectGuestFromModal(id) {
  const found = findGuestAcrossAllFish(id);
  if (found && isGuestCancelled(found.guest)) { openEdit(id); toast("キャンセル済みの予約です（編集画面から解除できます）"); return; }
  if (state.menuCollapsed) { toast("メニューを開くと座席の割り当てができます"); return; }
  const cur = getCur(), targetId = String(id);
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
      if (state.markMode) toast(`${state.markMode === "BAG" ? "■ 荷物" : "店取り"}（${g.name}様 ${g.count}名）を付ける席をタップしてください`);
      else toast(`${g.name}様(${g.count}名)を選択：座席または店取り枠をタップしてください`);
    }
  }
}

function renderGuestSubCodesHtml(subText) {
  const parsed = parseSubCodes(subText);
  if (parsed.tokens.length === 0) return "";
  const trainTokens = parsed.tokens.filter(t => /^T(\d*)$/i.test(t));
  const otherTokens = parsed.tokens.filter(t => !/^T(\d*)$/i.test(t));
  const trainHtml = trainTokens.map(t => `<span class="g-train-pill">${t}（電車）</span>`).join("");
  const otherHtml = otherTokens.length > 0 ? `<span class="g-sub-code">${otherTokens.join(" ")}</span>` : "";
  return `<div class="g-sub-row">${trainHtml}${otherHtml}</div>`;
}

function renderVerifyTagsHtml(g) {
  const tags = [];
  if (g.subText) {
    const parsed = parseSubCodes(g.subText);
    parsed.tokens.forEach(tok => {
      if (/^T(\d*)$/i.test(tok)) {
        tags.push(`<span class="g-train-pill" style="font-size:12px; padding:2px 7px;">${tok}（電車）</span>`);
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

function renderGuestListModal() {
  const cur = getCur();
  document.getElementById("guestModalTitle").textContent = `${cur.fish} 予約一覧`;
  const body = document.getElementById("guestListModalBody"), origBtn = document.getElementById("modalOrigImgBtn");
  origBtn.style.opacity = (lastOcrImageDataUrl || state.ocrImage) ? "1" : "0.45";

  const activeGuests = getActiveGuests(cur);
  const cancelledGuests = (cur.guests || []).filter(g => isGuestCancelled(g));
  const placed = getFullyPlacedIds();
  const unplaced = activeGuests.filter(g => !placed.has(String(g.id)));
  const placedList = activeGuests.filter(g => placed.has(String(g.id)));
  const unpCnt = unplaced.reduce((a, g) => a + Math.max(0, Number(g.count) - countAssignedSeatsForGuest(g.id)), 0);
  const totCnt = activeGuests.reduce((a, g) => a + Number(g.count), 0);
  const isAsc = state.sortMode === "asc";

  let listHtml = "";
  if ((cur.guests || []).length === 0) {
    listHtml = `<div style="grid-column:1 / -1; font-size:16px;color:var(--sub);padding:20px 10px;text-align:center;">「読込」または「＋ 追加」から予約を入れてください</div>`;
  } else {
    const unplacedSortFn = (a, b) => isAsc ? (Number(a.count) - Number(b.count)) : (Number(b.count) - Number(a.count));
    const placedDescFn = (a, b) => Number(b.count) - Number(a.count);
    const allSorted = [
      ...[...unplaced].sort(unplacedSortFn),
      ...[...placedList].sort(placedDescFn),
      ...[...cancelledGuests].sort(placedDescFn)
    ];

    listHtml = allSorted.map(g => {
      const isCancel = isGuestCancelled(g);
      const assignedNow = isCancel ? 0 : countAssignedSeatsForGuest(g.id);
      const shopNow = isCancel ? 0 : countShopSeatsForGuest(g.id);
      const isP = !isCancel && assignedNow >= Number(g.count);
      const isPartial = !isCancel && assignedNow > 0 && !isP;
      const isS = !isCancel && String(state.selId) === String(g.id);
      const hasDot = (g.note || "").includes("前日場所取");
      const boatName = assignedNow > 0 ? getGuestAssignedBoats(g.id) : "";
      const statusText = isCancel ? "キャンセル（×）" : (isP ? `確定済(${boatName})` : (isPartial ? `分割(${assignedNow}/${g.count}・${boatName})` : (g.note || "")));
      const nameCore = `<span class="g-name-txt ${isP ? 'strike-name' : ''}">${g.name}</span><span class="g-cnt">${g.count}名</span>`;
      const nameWrapped = (!isCancel && shopNow > 0) ? `<span class="hand-circle-wrap">${handCircleSvgHtml()}${nameCore}</span>` : nameCore;
      const subCodeHtml = (!isCancel && g.subText) ? renderGuestSubCodesHtml(g.subText) : "";
      const shopPillHtml = (!isCancel && shopNow > 0) ? `<div class="g-shop-pill">店取り ${shopNow}/${g.count}席</div>` : "";
      const cancelPillHtml = isCancel ? `<div class="g-cancel-pill">✕ キャンセル済</div>` : "";
      const editBtnHtml = state.menuCollapsed ? "" : `<button type="button" class="g-edit-mini" onclick="event.stopPropagation(); openEdit('${g.id}')">編集</button>`;

      return `<div class="g-card-2col ${isS ? 'sel' : ''} ${(!isCancel && shopNow > 0) ? 'shop-marked' : ''} ${isP ? 'done' : ''} ${isPartial ? 'partial' : ''} ${isCancel ? 'is-cancelled' : ''}" onclick="selectGuestFromModal('${g.id}')">${isCancel ? cancelCrossSvgHtml() : ""}<div class="g-card-top">${nameWrapped}</div>${subCodeHtml}${shopPillHtml}${cancelPillHtml}<div class="g-card-foot"><span class="g-meta ${hasDot ? 'dot-mark' : ''}">${statusText}</span>${editBtnHtml}</div></div>`;
    }).join("");
  }

  const addBtnHtml = state.menuCollapsed ? "" : `<button type="button" style="padding:7px 11px; font-size:15px;" onclick="openAddModalForFish('${cur.fish}')">＋ 追加</button>`;
  const autoBtnHtml = (!state.menuCollapsed && cur.step === "seats") ? `<button type="button" class="success modal-bottom-auto-btn" onclick="autoAssign()" ${unpCnt === 0 ? "disabled" : ""}>残り自動振り分け（未配置 ${unpCnt}名）</button>` : "";

  body.innerHTML = `<div class="gs-top-action"><div class="gs-head"><div class="gs-title">未配置 ${unpCnt}名/${unplaced.length}組 ・ 計${totCnt}名${cancelledGuests.length > 0 ? `（×${cancelledGuests.length}組）` : ""}</div>${addBtnHtml}</div></div><div class="gs-controls"><button type="button" class="sort-outline-btn" onclick="toggleSortOrder()">${isAsc ? "未配置の並び：人数が少ない順 ▲（押して多い順へ）" : "未配置の並び：人数が多い順 ▼（押して少ない順へ）"}</button>${state.menuCollapsed ? "" : `<button type="button" style="padding:9px 12px; font-size:15px;" onclick="clearSel(); renderGuestListModal();">選択解除</button>`}</div><div class="g-list-2col">${listHtml}</div>${buildParsedSheetAccordionHtml()}${autoBtnHtml}`;
}

function renderFishTabsBar() {
  const bar = document.getElementById("fishTabsBar");
  const validFish = state.fishList.filter(f => state.fishData[f]);
  if (validFish.length <= 1 && (!state.ocrLoaded && (!state.fishData[validFish[0]] || state.fishData[validFish[0]].guests.length === 0))) {
    bar.style.display = "none"; return;
  }
  bar.style.display = "flex";
  bar.innerHTML = validFish.map(f => {
    const fd = state.fishData[f], tot = getActiveGuests(fd).reduce((a, g) => a + Number(g.count), 0);
    const orderedBoats = sortBoatsByStandardOrder(fd.boats || []);
    const boatsTxt = orderedBoats.length > 0 ? orderedBoats.map(b => b.name.replace("船", "")).join("・") : (fd.step === "verify" ? "確認中" : "船未定");
    return `<button type="button" class="fish-tab ${state.activeFish === f ? 'active' : ''}" onclick="switchFish('${f}')"><span>${f} (${tot}名)</span><span class="fish-tab-sub">${boatsTxt}</span></button>`;
  }).join("");
}

function render() {
  applyBoatBodyTheme();
  renderFishTabsBar();

  const cur = getCur(), topBars = document.getElementById("topBars"), bottomGuestBar = document.getElementById("quickGuestBar"), main = document.getElementById("main");
  const staffHeaderBtns = document.getElementById("staffHeaderBtns"), menuToggleBtn = document.getElementById("menuToggleBtn");

  menuToggleBtn.textContent = state.menuCollapsed ? "メニュー ▼" : "メニュー ▲";
  menuToggleBtn.className = state.menuCollapsed ? "menu-toggle-btn collapsed" : "menu-toggle-btn";
  staffHeaderBtns.style.display = state.menuCollapsed ? "none" : "grid";

  const undoBtn = document.getElementById("undoBtn");
  const canHist = cur.step === "verify" || cur.step === "seats";
  undoBtn.disabled = !canHist || undoStack.length === 0;
  undoBtn.textContent = (canHist && undoStack.length > 0) ? `↩(${undoStack.length})` : "↩";

  const redoBtn = document.getElementById("redoBtn");
  redoBtn.disabled = !canHist || redoStack.length === 0;
  redoBtn.textContent = (canHist && redoStack.length > 0) ? `↪(${redoStack.length})` : "↪";

  if (cur.step === "verify") {
    topBars.style.display = "none";
    bottomGuestBar.style.display = "none";
    if (!state.ocrLoaded && cur.guests.length === 0) {
      main.innerHTML = `<div class="step-card"><div class="step-badge">ステップ 1 / 2：予約表の読込</div><div class="empty-ocr-box"><div class="empty-ocr-msg">予約表を読み込んでください</div><div class="empty-ocr-sub">手書きの予約表を撮影・選択すると、書かれている釣り物（カワハギ・アジ・アマダイ等、「皮」一文字はカワハギ）と人数・名前・下の記号（C1/T/BY/JK等）をAIが自動で振り分けます。</div><button type="button" class="primary" style="width:100%; padding:15px; font-size:18px;" onclick="openModal('ocrModal')">予約表の写真を選択して読み込む</button></div><button type="button" style="width:100%; padding:13px; font-size:16px;" onclick="openAddModalForFish('${cur.fish}')">＋ 写真を使わず手入力で1組ずつ追加する</button></div>`;
      return;
    }

    const activeGuests = getActiveGuests(cur), totCnt = activeGuests.reduce((a, g) => a + Number(g.count), 0);
    const writtenNum = (cur.ocrWrittenTotal !== null && cur.ocrWrittenTotal !== undefined && cur.ocrWrittenTotal !== "" && !isNaN(Number(cur.ocrWrittenTotal))) ? Number(cur.ocrWrittenTotal) : null;
    const writtenInfo = writtenNum !== null ? `（予約表の記載合計：${writtenNum}名）` : "";
    const isMismatch = writtenNum !== null && writtenNum !== totCnt;
    const diffNum = isMismatch ? (totCnt - writtenNum) : 0;
    const mismatchBannerHtml = isMismatch
      ? `<div style="margin:10px 0 6px; padding:10px 12px; border-radius:10px; background:rgba(245,158,11,0.16); border:1px solid rgba(245,158,11,0.6); color:#fde68a; font-size:14px; font-weight:700; line-height:1.45;">⚠ 紙の記載合計（${writtenNum}名）と計算合計（${totCnt}名）が ${Math.abs(diffNum)}名 異なります（${diffNum > 0 ? `+${diffNum}` : diffNum}名）。計算合計を基準に確認・配船します。</div>`
      : "";

    const isUnknownFish = cur.fish === "不明" || cur.fish === "乗合";
    const hasOrigImg = Boolean(lastOcrImageDataUrl || state.ocrImage);
    main.innerHTML = `<div class="step-card"><div class="step-badge">ステップ 1 / 2：予約データの確認【${cur.fish}】</div><div class="w-title">予約確認・修正</div><div class="w-sub">釣り物名や人数を確認し、修正がある行は「編集」から変更してください。</div><div class="verify-summary" style="align-items:flex-start;"><div class="verify-summary-main"><button type="button" class="verify-fish-edit-btn ${isUnknownFish ? 'is-unknown' : ''}" onclick="openRenameFishModal('${cur.fish}')"><span>${cur.fish}</span><span class="verify-fish-edit-tag">釣り物編集</span></button><div style="font-size:14px; color:#93c5fd; font-weight:700;">計算合計 ${writtenInfo}</div><div style="font-size:25px; font-weight:800; color:#fff;">${totCnt} 名 <span style="font-size:17px; color:var(--sub);">（${activeGuests.length} 組）</span></div></div><div style="display:flex; flex-direction:column; align-items:flex-end; gap:8px; flex-shrink:0;"><button type="button" class="warning" onclick="openOrigImage()" style="padding:8px 14px; font-size:16px; font-weight:900; opacity:${hasOrigImg ? '1' : '0.45'};">元画像</button><button type="button" onclick="openAddModalForFish('${cur.fish}')">＋ 1組追加</button></div></div>${mismatchBannerHtml}${cur.guests.map(g => { const isC = isGuestCancelled(g); const cnt = Number(g.count) || 1; const tagsHtml = renderVerifyTagsHtml(g); return `<div class="verify-row" style="${isC ? 'border-color:#b91c1c; background:#1c1014;' : ''}"><div class="verify-info" onclick="openEdit('${g.id}')"><div class="verify-name" style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; ${isC ? 'text-decoration:line-through; color:#fca5a5;' : ''}"><span>${g.name}</span><span style="display:inline-block; padding:2px 8px; border-radius:999px; font-size:14px; font-weight:800; background:${isC ? 'rgba(185,28,28,0.28)' : (cnt >= 2 ? 'rgba(59,130,246,0.28)' : 'rgba(148,163,184,0.2)')}; color:${isC ? '#fca5a5' : (cnt >= 2 ? '#93c5fd' : '#e2e8f0')};">${cnt}名</span></div>${isC ? `<div class="verify-note" style="color:#fca5a5;">✕ キャンセル済</div>` : (tagsHtml ? `<div class="verify-note" style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-top:4px;">${tagsHtml}</div>` : `<div style="font-size:13px; color:var(--sub); margin-top:2px;">メモ・記号なし</div>`)}</div><div class="verify-ctrl"><button type="button" style="padding:8px 14px; font-size:15px; font-weight:700;" onclick="openEdit('${g.id}')">編集</button></div></div>`; }).join("")}<button type="button" class="success" style="width:100%; padding:15px; font-size:19px; margin-top:12px;" onclick="confirmVerifiedGuests()">「${cur.fish}」（計${totCnt}名）を確定して船を選ぶ ▶</button></div>`;
    return;
  }

  if (cur.step === "boats") {
    topBars.style.display = "none";
    bottomGuestBar.style.display = "none";
    const totalCap = draftBoats.reduce((a, b) => a + (Number(b.leftCap) || 0) + (Number(b.rightCap) || 0), 0);
    const totalGuests = getActiveGuests(cur).reduce((a, g) => a + Number(g.count), 0), diff = totalCap - totalGuests;

    let matchClass = "match-box", matchText = `「${cur.fish}」予約 ${totalGuests}名 ／ 入力済み ${totalCap}席`;
    if (draftBoats.length === 0) matchText = `「${cur.fish}」予約 ${totalGuests}名 ／ 出船する船を選択してください`;
    else if (totalGuests > 0) {
      if (diff === 0) { matchClass += " ok"; matchText = `ぴったり一致：${cur.fish} ${totalGuests}名 ＝ 入力席数 ${totalCap}席`; }
      else if (diff > 0) { matchClass += " ok"; matchText = `予約 ${totalGuests}名 ／ 入力 ${totalCap}席（調整用 ${diff}席）`; }
      else { matchClass += " warn"; matchText = `予約 ${totalGuests}名 ／ 入力済み ${totalCap}席（あと${Math.abs(diff)}席）`; }
    }

    const otherFishBoatMap = new Map();
    state.fishList.forEach(f => {
      if (f === state.activeFish) return;
      const fd = state.fishData[f];
      if (fd && fd.boats) fd.boats.forEach(b => otherFishBoatMap.set(b.name, f));
    });

    const canStart = draftBoats.length > 0 && draftBoats.every(b => (Number(b.leftCap) || 0) > 0 && (Number(b.rightCap) || 0) > 0);

    main.innerHTML = `<form autocomplete="off" onsubmit="return false;"><div class="step-card"><div class="step-badge">ステップ 2 / 2：配船と人数指定【${cur.fish}】</div><div class="w-title">「${cur.fish}」に出船する船を指定</div><div class="w-sub">出船する船をタップして選び、各船の左舷・右舷の人数を入力してください。</div><div id="draftMatchBox" class="${matchClass}">${matchText}</div><div class="boat-grid">${BOAT_LIST.map(n => { const on = draftBoats.some(b => b.name === n), usedBy = otherFishBoatMap.get(n); return `<button type="button" class="b-pick ${on ? 'on' : (usedBy ? 'in-other-fish' : '')}" onclick="toggleDraftBoat('${n}')"><span>${n}</span>${usedBy ? `<span class="b-pick-used">${usedBy}で使用中</span>` : ""}</button>`; }).join("")}</div>${draftBoats.length === 0 ? `<div style="text-align:center; padding:18px 10px; color:var(--sub); background:var(--inp); border-radius:10px; border:1px dashed var(--bd);">上の船名ボタンをタップすると、左右の人数入力欄が表示されます</div>` : draftBoats.map((b, i) => { const lc = Number(b.leftCap) || 0, rc = Number(b.rightCap) || 0, leftFlat = i * 2, rightFlat = i * 2 + 1; return `<div class="w-boat-row"><div class="w-boat-top"><span>${b.name}（${cur.fish}）</span><span id="boat-tot-${i}" style="font-size:17px;color:#38bdf8;">計 ${lc + rc}名枠</span></div><div class="w-caps"><div class="w-cap-box"><div style="font-size:15px;color:var(--sub);">左舷</div><div class="w-cap-ctrl"><button type="button" onclick="changeDraftCap(${i},'left',-1)">−</button><input type="text" inputmode="numeric" pattern="[0-9]*" id="cap-inp-${leftFlat}" name="ship_cap_l_${i}_${Date.now()}" autocomplete="off" enterkeyhint="next" class="cap-num-inp" value="${lc === 0 ? '' : lc}" placeholder="0" oninput="onDraftCapLiveInput(${i},'left',this)" onkeydown="handleCapEnter(event,${i},'left',${leftFlat})" onkeypress="handleCapEnter(event,${i},'left',${leftFlat})" /><button type="button" onclick="changeDraftCap(${i},'left',1)">＋</button></div></div><div class="w-cap-box"><div style="font-size:15px;color:var(--sub);">右舷</div><div class="w-cap-ctrl"><button type="button" onclick="changeDraftCap(${i},'right',-1)">−</button><input type="text" inputmode="numeric" pattern="[0-9]*" id="cap-inp-${rightFlat}" name="ship_cap_r_${i}_${Date.now()}" autocomplete="off" enterkeyhint="${i === draftBoats.length - 1 ? 'done' : 'next'}" class="cap-num-inp" value="${rc === 0 ? '' : rc}" placeholder="0" oninput="onDraftCapLiveInput(${i},'right',this)" onkeydown="handleCapEnter(event,${i},'right',${rightFlat})" onkeypress="handleCapEnter(event,${i},'right',${rightFlat})" /><button type="button" onclick="changeDraftCap(${i},'right',1)">＋</button></div></div></div></div>`; }).join("")}<div style="display:flex; gap:8px; margin-top:14px;"><button type="button" style="padding:14px 12px;" onclick="goStep('verify')">◀ 予約確認</button><button type="button" id="startWithDraftBtn" class="primary" style="flex:1; padding:15px; font-size:19px;" ${canStart ? "" : "disabled"} onclick="startWithDraft()">「${cur.fish}」の座席表を開始する</button></div></div></form>`;
    return;
  }

  cur.boats = sortBoatsByStandardOrder(cur.boats);
  topBars.style.display = "block";
  bottomGuestBar.style.display = "block";
  document.getElementById("staffModeBar").style.display = state.menuCollapsed ? "none" : "flex";

  const bagBtn = document.getElementById("bagModeBtn");
  bagBtn.className = state.markMode === "BAG" ? "bag-btn on" : "bag-btn";
  bagBtn.textContent = state.markMode === "BAG" ? "■ 荷物：ON" : "■ 荷物：off";

  const shopBtn = document.getElementById("shopModeBtn");
  shopBtn.className = state.markMode === "SHOP" ? "shop-btn on" : "shop-btn";
  shopBtn.textContent = state.markMode === "SHOP" ? "● 店取り：ON" : "● 店取り：off";

  let tabsHtml = `<button type="button" class="tab ${cur.view === 'overview' ? 'active' : ''}" onclick="setView('overview')"><span class="tab-ship-label">全体</span><span class="tab-emp-label">${cur.boats.length}隻</span></button>`;
  cur.boats.forEach(b => {
    const emp = b.leftSeats.filter(x => !x).length + b.rightSeats.filter(x => !x).length, code = getBoatCode(b.name);
    tabsHtml += `<button type="button" class="tab ${code ? `t-${code}` : ""} ${cur.view === b.name ? 'active' : ''}" onclick="setView('${b.name}')"><span class="tab-ship-label">${b.name}</span><span class="tab-emp-label">空${emp}</span></button>`;
  });
  document.getElementById("boatTabs").innerHTML = tabsHtml;

  const activeGuests = getActiveGuests(cur);
  updateBottomGuestBarDisplay();

  const selG = !state.menuCollapsed ? activeGuests.find(g => String(g.id) === String(state.selId)) : null;
  const selBlk = (!state.menuCollapsed && !selG && state.selShopBlockId) ? findShopBlockById(state.selShopBlockId, cur) : null;

  function buildSplitSwitchHtml() {
    return `<div class="split-seg-wrap" role="group" aria-label="配置方法切替"><button type="button" class="split-seg-btn ${!state.customSplitMode ? 'active' : ''}" onclick="setCustomSplitMode(false)">${!state.customSplitMode ? '✓ ' : ''}連座（一括）</button><button type="button" class="split-seg-btn ${state.customSplitMode ? 'active is-split' : ''}" onclick="setCustomSplitMode(true)">${state.customSplitMode ? '✓ ' : ''}バラバラ配置</button></div>`;
  }

  let selBannerHtml = "";
  if (!state.menuCollapsed && state.markMode === "SHOP" && !selG) {
    const frameSummary = getShopFrameSummary(cur);
    const chipsHtml = frameSummary.length > 0
      ? frameSummary.map(item => {
          const isAct = Number(state.shopSlotSize) === item.size;
          const cntLabel = item.remGroups > 0 ? `残${item.remGroups}` : "済";
          return `<button type="button" class="shop-slot-chip ${isAct ? 'active' : ''} ${item.remGroups === 0 ? 'done' : ''}" onclick="selectShopSlotSize(${item.size})"><span>${item.size}名枠</span><span class="shop-slot-chip-cnt">${cntLabel}</span></button>`;
        }).join("")
      : `<div style="grid-column:1 / -1; text-align:center; font-size:14px; color:#ffedd5; padding:6px 4px;">未配置の予約グループはありません（席タップで1席ずつ入力可能）</div>`;
    const showSplitInShop = frameSummary.some(x => x.size >= 2);
    const draftBlk = state.activeShopDraftBlockId ? findShopBlockById(state.activeShopDraftBlockId, cur) : null;
    const draftBadge = (state.customSplitMode && draftBlk)
      ? `<span style="font-size:14px; color:#fef08a;">［${draftBlk.actualLen}/${draftBlk.size}席確保中］</span>`
      : "";
    const guideSub = state.shopSlotSize
      ? (state.customSplitMode
          ? `${state.shopSlotSize}名枠を選択中：1席ずつ好きな場所をタップ（左右・別船に分けて確保）`
          : `${state.shopSlotSize}名枠を選択中：確保したい場所の席をタップ（連番で一括確保）`)
      : "確保する人数枠をタップするか、席を直接タップしてください";
    const splitSwitchHtml = showSplitInShop ? buildSplitSwitchHtml() : "";
    selBannerHtml = `<div class="selected-banner shop-banner"><div class="selected-banner-top"><div><div class="selected-banner-info">店取り（人数枠・席の事前確保） ${draftBadge}</div><div class="selected-banner-sub">${guideSub}</div></div><button type="button" onclick="clearSel()" style="padding:8px 13px; font-size:15px; background:rgba(0,0,0,0.45); border-color:#fb923c; flex-shrink:0;">閉じる</button></div><div class="shop-slot-chips">${chipsHtml}</div>${splitSwitchHtml}</div>`;
  } else if (selBlk) {
    selBannerHtml = `<div class="selected-banner shop-banner"><div class="selected-banner-top"><div><div class="selected-banner-info">${blkTitle(selBlk)} 選択中（${selBlk.boatSummary}）</div><div class="selected-banner-sub">移動先の点線枠（他の船も可）をタップ、または再タップで削除</div></div><button type="button" onclick="clearSel()" style="padding:8px 13px; font-size:15px; background:rgba(0,0,0,0.45); border-color:#fb923c; flex-shrink:0;">閉じる</button></div><button type="button" class="danger" style="width:100%; padding:9px; font-size:15px;" onclick="deleteSelectedShopBlock()">この ${selBlk.size}名枠 を削除する</button></div>`;
  } else if (selG) {
    const assignedNow = countAssignedSeatsForGuest(selG.id), shopNow = countShopSeatsForGuest(selG.id), remNow = Math.max(0, Number(selG.count) - assignedNow);
    const remShopNow = Math.max(0, Number(selG.count) - shopNow);
    const showCustomBtn = Number(selG.count) >= 2 && (state.markMode !== "BAG");
    const isShopMode = state.markMode === "SHOP";
    const subGuide = state.markMode
      ? (isShopMode
          ? (state.customSplitMode ? `店取り（${selG.name}様：1席ずつタップ・現在 ${shopNow}/${selG.count}席）` : `店取り（${selG.name}様 ${selG.count}名）：確保したい場所をタップ（連座一括確保）`)
          : `■ 荷物（${selG.name}様 ${selG.count}名）を付ける席をタップ`)
      : (state.customSplitMode ? "1席ずつ好きな場所をタップ（左右・別船に分けて配置できます）" : "配置したい座席または「店取り枠」をタップ");
    const bannerCls = isShopMode ? "selected-banner shop-banner" : "selected-banner";
    const remBadge = state.customSplitMode
      ? `<span style="font-size:15px; color:#fed7aa;">［残り ${isShopMode ? remShopNow : remNow}名］</span>`
      : "";
    selBannerHtml = `<div class="${bannerCls}"><div class="selected-banner-top"><div><div class="selected-banner-info">${selG.name}様 (${selG.count}名) ${remBadge}</div><div class="selected-banner-sub">${subGuide}</div></div><button type="button" onclick="clearSel()" style="padding:8px 13px; font-size:15px; background:rgba(0,0,0,0.45); border-color:${isShopMode ? '#fb923c' : '#93c5fd'}; flex-shrink:0;">閉じる</button></div>${showCustomBtn ? buildSplitSwitchHtml() : ""}</div>`;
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
  } else if (selBlk && !selBlk.isSplit) {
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
  } else if (selG && !state.markMode) {
    if (state.customSplitMode) {
      cur.boats.forEach((b, bi) => ["leftSeats", "rightSeats"].forEach(sk => { b[sk].forEach((c, i) => { if (c === null) hl[`${bi}-${sk}-${i}`] = "fit-ok"; }); }));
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

  let seatsSectionHtml = "";
  if (cur.view === "overview") {
    const totalAllocatedSeats = cur.boats.reduce((a, b) => a + (Number(b.leftCap) || 0) + (Number(b.rightCap) || 0), 0);
    const totalBookedGuests = activeGuests.reduce((a, g) => a + Number(g.count), 0);
    const adjSeats = totalAllocatedSeats - totalBookedGuests;
    const adjNoteHtml = adjSeats > 0
      ? `<div style="display:flex; justify-content:flex-end; margin-bottom:6px;"><span style="display:inline-block; padding:2px 9px; border-radius:999px; font-size:12px; font-weight:700; background:rgba(56,189,248,0.14); color:#7dd3fc; border:1px solid rgba(56,189,248,0.35);">調整用 ${adjSeats}席</span></div>`
      : "";

    seatsSectionHtml = adjNoteHtml + cur.boats.map((b, bi) => {
      const le = b.leftSeats.filter(x => !x).length, re = b.rightSeats.filter(x => !x).length, code = getBoatCode(b.name);
      return `<div class="ov-card ${code ? `card-${code}` : ""}"><div class="ov-head"><b style="font-size:20px;">${b.name}【座席表】</b><button type="button" style="padding:7px 12px; font-size:15px;" onclick="setView('${b.name}')">詳細▶</button></div><div class="mini-hull"><div><div class="mini-side-head">左舷（空${le} / ${b.leftCap}席）</div>${b.leftSeats.map((c, i) => miniBtnHtml(bi, "leftSeats", b.leftSeats, c, i, hl[`${bi}-leftSeats-${i}`])).join("")}</div><div><div class="mini-side-head">右舷（空${re} / ${b.rightCap}席）</div>${b.rightSeats.map((c, i) => miniBtnHtml(bi, "rightSeats", b.rightSeats, c, i, hl[`${bi}-rightSeats-${i}`])).join("")}</div></div></div>`;
    }).join("");
  } else {
    const bi = cur.boats.findIndex(b => b.name === cur.view);
    if (bi === -1) { cur.view = "overview"; render(); return; }
    const b = cur.boats[bi], code = getBoatCode(b.name);
    const capEditBar = state.menuCollapsed ? "" : `<div style="background:rgba(15, 23, 42, 0.9);padding:10px;border-radius:9px;border:1px solid rgba(255,255,255,0.2);"><div style="display:flex;gap:8px;align-items:center;"><div style="flex:1;text-align:center;"><div style="font-size:14px;color:var(--sub);">左舷</div><div style="display:flex;justify-content:center;align-items:center;gap:10px;margin-top:4px;font-size:20px;"><button type="button" style="padding:5px 12px;font-size:19px;" onclick="changeCap(${bi},'left',-1)">−</button><b>${b.leftCap}</b><button type="button" style="padding:5px 12px;font-size:19px;" onclick="changeCap(${bi},'left',1)">＋</button></div></div><button type="button" style="padding:9px;font-size:15px;" onclick="swapCaps(${bi})">⇄<br>入替</button><div style="flex:1;text-align:center;"><div style="font-size:14px;color:var(--sub);">右舷</div><div style="display:flex;justify-content:center;align-items:center;gap:10px;margin-top:4px;font-size:20px;"><button type="button" style="padding:5px 12px;font-size:19px;" onclick="changeCap(${bi},'right',-1)">−</button><b>${b.rightCap}</b><button type="button" style="padding:5px 12px;font-size:19px;" onclick="changeCap(${bi},'right',1)">＋</button></div></div></div><button type="button" class="seat-edit-toggle ${state.seatEditMode ? 'on' : ''}" onclick="toggleSeatEditMode()">${state.seatEditMode ? "途中の釣り座 ＋ / −：ON（終了する）" : "途中の釣り座 ＋ / −"}</button></div>`;
    seatsSectionHtml = `<div class="single-boat-frame ${code ? `frame-${code}` : ""}">${capEditBar}<div class="hull"><div><div style="text-align:center;font-size:16px;font-weight:800;color:#e2e8f0;margin-bottom:6px;">左 舷</div>${renderSideSeatsColumn(bi, "leftSeats", b.leftSeats, b.leftCap, hl)}</div><div><div style="text-align:center;font-size:16px;font-weight:800;color:#e2e8f0;margin-bottom:6px;">右 舷</div>${renderSideSeatsColumn(bi, "rightSeats", b.rightSeats, b.rightCap, hl)}</div></div></div>`;
  }

  main.innerHTML = selBannerHtml + seatsSectionHtml;
}

function buildParsedSheetAccordionHtml() {
  const cur = getCur(), activeGuests = getActiveGuests(cur), totCnt = activeGuests.reduce((a, g) => a + Number(g.count), 0), placed = getFullyPlacedIds();
  const placedCnt = activeGuests.reduce((a, g) => a + Math.min(Number(g.count), countAssignedSeatsForGuest(g.id)), 0);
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
          const isCancel = isGuestCancelled(g), assignedNow = isCancel ? 0 : countAssignedSeatsForGuest(g.id), shopNow = isCancel ? 0 : countShopSeatsForGuest(g.id);
          const isDone = !isCancel && placed.has(String(g.id)), boatLabel = assignedNow > 0 ? getGuestAssignedBoats(g.id) : "";
          const labelInner = `<span class="cell-guest-name ${isDone ? 'strike-name' : ''}" style="${isCancel ? 'color:#fca5a5;' : ''}">${g.name}</span><span class="cell-guest-cnt"> ${g.count}名</span>`;
          const labelWrapped = (!isCancel && shopNow > 0) ? `<span class="hand-circle-wrap" style="padding:1px 7px 2px;">${handCircleSvgHtml()}${labelInner}</span>` : labelInner;
          const subHtml = (!isCancel && g.subText) ? `<div class="cell-guest-sub">${g.subText}</div>` : "";
          return `<div class="layout-cell ${isDone ? 'done-slot' : ''} ${isCancel ? 'is-cancelled' : ''}" onclick="openEdit('${g.id}')">${isCancel ? cancelCrossSvgHtml() : ""}<div style="position:relative; z-index:4;">${labelWrapped}</div>${subHtml}${isCancel ? `<div class="cell-guest-note" style="color:#fca5a5;">✕ キャンセル</div>` : (g.note ? `<div class="cell-guest-note">${g.note}</div>` : "")}${boatLabel ? `<span class="boat-tag">${boatLabel}${!isDone ? `(${assignedNow}/${g.count})` : ""}</span>` : ""}</div>`;
        }).join("");
        return `<div class="layout-flex-row"><span class="row-badge-label">${displayRowIdx + 1}段(${rowGuests.length})</span>${cellsHtml}</div>`;
      }).join("");

      bodyHtml = `<div class="accordion-body"><div class="sheet-summary"><div><div style="font-size:13px; color:var(--sub);">【${cur.fish}】段ごと横並び表示（有効${activeGuests.length}組${writtenInfo}）</div><div style="font-size:17px; font-weight:800; color:#fff;">合計 ${totCnt}名 <span style="font-size:14px; color:#6ee7b7;">（確定済 ${placedCnt}名 / 残 ${totCnt - placedCnt}名）</span></div></div><button type="button" class="warning" style="padding:6px 10px; font-size:13px;" onclick="openOrigImage()">元画像</button></div><div class="layout-scroll-wrap">${flexRowsHtml}</div></div>`;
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

function addGuest() {
  const fish = normalizeFishLabel(document.getElementById("addFish").value || state.activeFish || "不明");
  const name = document.getElementById("addName").value.trim();
  const subText = document.getElementById("addSub").value.trim().toUpperCase();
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
  targetSlot.guests.push({ id: makeUniqueId("add"), name, subText, count, note, cancelled: false, row: nextRow, col: 0 });
  state.activeFish = fish; state.ocrLoaded = true;
  document.getElementById("addName").value = ""; document.getElementById("addSub").value = ""; document.getElementById("addNote").value = "";
  save(); render();
  if (document.getElementById("guestListModal").classList.contains("open")) renderGuestListModal();
  closeModal("addModal"); toast(`【${fish}】に ${name}様を追加しました`);
}

function openEdit(id) {
  const found = findGuestAcrossAllFish(id);
  if (!found) return;
  const dl = document.getElementById("editFishDatalist");
  dl.innerHTML = [...new Set([...state.fishList, ...PRESET_FISH])].map(f => `<option value="${f}">`).join("");
  document.getElementById("editId").value = found.guest.id;
  document.getElementById("editFish").value = found.fish;
  document.getElementById("editName").value = found.guest.name;
  document.getElementById("editSub").value = found.guest.subText || "";
  document.getElementById("editCount").value = found.guest.count;
  document.getElementById("editNote").value = found.guest.note || "";

  const cancelBtn = document.getElementById("toggleCancelBtn");
  if (isGuestCancelled(found.guest)) { cancelBtn.textContent = "↺ キャンセルを解除（通常予約に戻す）"; cancelBtn.className = "success"; }
  else { cancelBtn.textContent = "✕ キャンセル（×印をつける）"; cancelBtn.className = "warning"; }
  openModal("editModal");
}

function toggleCancelGuest() {
  const id = document.getElementById("editId").value, found = findGuestAcrossAllFish(id);
  if (!found) return;
  if (!isGuestCancelled(found.guest)) {
    if (!confirm(`${found.guest.name} 様（${found.guest.count}名）をキャンセル扱いにして「×」をつけますか？\n（※確保していた座席・店取りマークは解除され、合計人数から除外されます）`)) return;
    pushUndo(`${found.guest.name}様をキャンセル（×）`);
    found.guest.cancelled = true;
    removeGuestFromSlot(found.slot, id);
    clearMarksForGuestInSlot(found.slot, id);
    if (String(state.selId) === String(id)) { state.selId = null; state.customSplitMode = false; }
    toast(`${found.guest.name} 様に「×」をつけました`);
  } else {
    pushUndo(`${found.guest.name}様のキャンセル解除`);
    found.guest.cancelled = false;
    toast(`${found.guest.name} 様のキャンセルを解除しました`);
  }
  save(); render();
  if (document.getElementById("guestListModal").classList.contains("open")) renderGuestListModal();
  closeModal("editModal");
}

function stepEdit(d) {
  const inp = document.getElementById("editCount");
  inp.value = Math.min(15, Math.max(1, (parseInt(inp.value, 10) || 1) + d));
}

function saveEdit() {
  const id = document.getElementById("editId").value, nextFish = normalizeFishLabel(document.getElementById("editFish").value);
  const name = document.getElementById("editName").value.trim(), count = Math.min(15, Math.max(1, parseInt(document.getElementById("editCount").value, 10) || 1));
  const subText = document.getElementById("editSub").value.trim().toUpperCase();
  const note = document.getElementById("editNote").value.trim();
  if (!name) return;
  const found = findGuestAcrossAllFish(id);
  if (!found) return;

  pushUndo(`${name}様の予約修正`);
  removeGuestFromSlot(found.slot, id);

  if (found.fish === nextFish) {
    found.guest.name = name; found.guest.subText = subText; found.guest.count = count; found.guest.note = note;
  } else {
    clearMarksForGuestInSlot(found.slot, id);
    found.slot.guests = found.slot.guests.filter(x => String(x.id) !== String(id));
    if (!state.fishData[nextFish]) {
      state.fishData[nextFish] = createEmptyFishSlot(nextFish);
      if (!state.fishList.includes(nextFish)) state.fishList.push(nextFish);
    }
    const dstSlot = state.fishData[nextFish];
    const nextRow = dstSlot.guests.length > 0 ? Math.max(...dstSlot.guests.map(x => Number(x.row) || 0)) + 1 : 0;
    dstSlot.guests.push({ ...found.guest, name, subText, count, note, row: nextRow, col: 0 });
    toast(`${name} 様を「${nextFish}」へ移動しました`);
  }

  save(); render();
  if (document.getElementById("guestListModal").classList.contains("open")) renderGuestListModal();
  closeModal("editModal");
  if (found.fish === nextFish) toast("変更を保存しました");
}

function delGuest() {
  const id = document.getElementById("editId").value;
  if (!confirm("この予約をリストから完全に削除しますか？")) return;
  removeVerifyGuest(id);
  if (document.getElementById("guestListModal").classList.contains("open")) renderGuestListModal();
  closeModal("editModal");
}

function resetSeatsOnly() {
  const cur = getCur();
  if (!confirm(`「${cur.fish}」の全座席を空に戻しますか？`)) return;
  pushUndo(`${cur.fish} 全座席リセット`);
  cur.boats.forEach(b => { b.leftSeats = Array(Number(b.leftCap)).fill(null); b.rightSeats = Array(Number(b.rightCap)).fill(null); });
  state.selId = null; state.selShopBlockId = null; state.activeShopDraftBlockId = null;
  save(); render(); closeModal("setupModal"); toast(`「${cur.fish}」の座席をリセットしました`);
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

  const reader = new FileReader();
  reader.onload = function (ev) {
    if (ev && ev.target && ev.target.result) {
      renderOcrDropZonePreview(ev.target.result);
    }
  };
  reader.readAsDataURL(f);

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
  const model = getActiveSharedModelInfo().modelId;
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

  try {
    const [b64, previewUrl] = await Promise.all([
      new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result.split(",")[1]); r.onerror = rej; r.readAsDataURL(f); }),
      createCompressedDataUrl(f)
    ]);
    if (previewUrl) renderOcrDropZonePreview(previewUrl);

    const prompt = `釣船「山下丸」の手書き予約表画像を解析し、書かれているすべての釣り物（魚種：例 カワハギ、アジ、アマダイ、スミイカ、カサゴ、マゴチ等）ごとに分類してJSONのみで出力してください。
重要ルール:
1. 画像に書かれている魚種見出し（カワハギ、アジ、アマダイ、スミイカ、カサゴなど）を自動判別し、魚種ごとに targets 配列の要素として分けること。
  - 漢字一文字で「皮」と書かれている場合は、必ず「カワハギ」に変換すること。
  - 「カワ」「アヂ」「アマ」「スミ」などの略称・崩し字も可能な限り正式名（カワハギ、アジ、アマダイ、スミイカ等）へ補完し、判別できない場合のみ「不明」とすること。
  - 魚種名が1つしか書かれていない場合も targets の1要素として出力すること。
2. 各魚種の枠内では、紙の上から下へ「段（行）」ごとに配列 rows で出力すること。1段目に4組あれば rows[0] に4要素、2段目に5組あれば rows[1] に5要素のように、元の段と左から右の並び順を忠実に再現すること。
3. 名前の横に人数が書かれていない場合（例: 秋場、小柳、菅澤、長谷川、村田、内藤、杉浦、橋本 など）は必ず count: 1 とすること。
4. 仕立船の枠や取消線、下部の合計数字メモ（「63 -> 21 22 20」など）は客リストに含めないこと。
5. 名前の前の点(・)は hasDot: true、竿+数字は rod（数値）、カラは kara: true とすること。
6. 各お客様の名前のすぐ下に書かれているアルファベットや略号（C1、C2など車の台数、T＝電車、BY＝二輪車全般、JK＝ライフジャケット貸出など）を必ず読み取り、大文字表記（複数ある場合は半角スペース区切り、例: "C1 JK" や "T" や "BY"）で subText に入れること。書かれていない場合は "" とすること。
7. その魚種の枠に合計人数が書かれていれば writtenTotal に入れること。
出力形式:{"targets":[{"fish":"カワハギ","writtenTotal":42,"rows":[[{"name":"井部","count":6,"subText":"C1 JK","hasDot":false,"rod":2,"kara":false}]]},{"fish":"アジ","writtenTotal":15,"rows":[[{"name":"佐藤","count":3,"subText":"T","hasDot":false,"rod":0,"kara":false}]]}]}`;

    const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: f.type || "image/jpeg", data: b64 } }] }],
        generationConfig: { response_mime_type: "application/json" }
      })
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error?.message || `APIエラー (${resp.status})`);
    const rawText = (data.candidates?.[0]?.content?.parts?.[0]?.text || "").replace(/```json/gi, "").replace(/```/g, "").trim();
    const parsed = JSON.parse(rawText);

    const newFishData = {}, newFishList = [];
    const targets = Array.isArray(parsed.targets) && parsed.targets.length > 0
      ? parsed.targets
      : [{ fish: "不明", writtenTotal: parsed.writtenTotal || null, rows: parsed.rows || [] }];

    targets.forEach(t => {
      const fishName = normalizeFishLabel(t.fish);
      const flatGuests = [];
      if (Array.isArray(t.rows)) {
        t.rows.forEach((rowArr, rIdx) => {
          if (!Array.isArray(rowArr)) return;
          rowArr.forEach((g, cIdx) => {
            if (!g || !g.name) return;
            const n = [];
            if (g.hasDot) n.push("前日場所取");
            if (Number(g.rod) > 0) n.push(`竿${g.rod}`);
            if (g.kara) n.push("カラ");
            flatGuests.push({
              id: makeUniqueId("ocr"),
              name: String(g.name || "").trim(),
              subText: String(g.subText || "").trim().toUpperCase(),
              count: Math.min(15, Math.max(1, parseInt(g.count, 10) || 1)),
              note: n.join(" / "),
              cancelled: false,
              row: rIdx,
              col: cIdx
            });
          });
        });
      }
      if (flatGuests.length === 0) return;

      if (!newFishData[fishName]) {
        const slot = createEmptyFishSlot(fishName);
        slot.ocrWrittenTotal = t.writtenTotal || null;
        slot.guests = flatGuests;
        newFishData[fishName] = slot;
        newFishList.push(fishName);
      } else {
        const existing = newFishData[fishName];
        const rowOffset = existing.guests.length > 0 ? Math.max(...existing.guests.map(x => x.row)) + 1 : 0;
        flatGuests.forEach(fg => existing.guests.push({ ...fg, row: fg.row + rowOffset }));
      }
    });

    if (newFishList.length === 0) throw new Error("予約データが見つかりませんでした。画像を確認してください。");

    state.fishData = newFishData; state.fishList = newFishList; state.activeFish = newFishList[0];
    state.ocrLoaded = true; lastOcrImageDataUrl = previewUrl; state.ocrImage = previewUrl;
    state.selId = null; state.selShopBlockId = null; state.activeShopDraftBlockId = null;
    draftBoats = []; undoStack = []; redoStack = [];

    save();
    closeModal("ocrModal");
    render();

    const totalGroups = newFishList.reduce((s, f) => s + newFishData[f].guests.length, 0);
    const totalPeople = newFishList.reduce((s, f) => s + newFishData[f].guests.reduce((a, g) => a + Number(g.count), 0), 0);
    toast(`読み取り完了！（${newFishList.join("・")} ／ 計${totalGroups}組・${totalPeople}名）`);
  } catch (e) {
    if (msg) msg.innerHTML = `<span style="color:#ef4444; font-weight:800;">エラー: ${e.message}</span>`;
  } finally {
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
    try { el.scrollTop = 0; } catch (e) {}
    if (typeof el.querySelectorAll === "function") {
      el.querySelectorAll("*").forEach(child => {
        if (child && child.scrollTop > 0) {
          try { child.scrollTop = 0; } catch (e) {}
        }
      });
    }
  });
  try { window.scrollTo(0, 0); } catch (e) {}
}

function openModal(id) {
  if (id === "setupModal") {
    refreshActiveModelDisplay();
    const jsonStr = buildExport32JsonString();
    document.getElementById("expArea").value = jsonStr || "本日の配船に32号船がありません";
  }
  if (id === "guestListModal") renderGuestListModal();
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
    updateBottomGuestBarDisplay();
    forceScrollAllToTop(null);
    requestAnimationFrame(() => forceScrollAllToTop(null));
    setTimeout(() => forceScrollAllToTop(null), 60);
  }
}

function copyExp() { const a = document.getElementById("expArea"); a.select(); navigator.clipboard.writeText(a.value); toast("コピーしました"); }
function saveExp() { localStorage.setItem(SHARED_32, document.getElementById("expArea").value); toast("共有領域に保存しました"); }

init();
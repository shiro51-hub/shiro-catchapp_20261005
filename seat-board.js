/**
 * seat-board.js
 * 山下丸 座席管理ボード ロジック
 */

(() => {
  // --- 状態管理 ---
  const state = {
    privacyMode: false, // true: お客様表示（〇 / ×）
    luggageMode: false, // true: 荷物配置モードON
    luggageTargetCount: 1, // 現在の指定人数（初期値1）
    pendingLuggageGroup: null, // { groupId, targetCount, selectedSeatIds: [] }
    selectedReservationId: null, // 手動で席に確定するために選択中の予約ID

    // 座席データ（左舷 1〜8、右舷 1〜8 の例）
    // seat.occupant: null | { type: 'luggage', groupId: string, groupSize: number } | { type: 'guest', reservationId: string, name: string, partySize: number, isAutoAssigned: boolean }
    seats: [
      ...Array.from({ length: 8 }, (_, i) => ({
        id: `L-${i + 1}`,
        side: 'port',
        number: i + 1,
        occupant: null
      })),
      ...Array.from({ length: 8 }, (_, i) => ({
        id: `R-${i + 1}`,
        side: 'starboard',
        number: i + 1,
        occupant: null
      }))
    ],

    // 予約リスト（サンプル初期データ：運用時はOCR・予約データと連携）
    reservations: [
      { id: 'res-1', name: '佐藤', partySize: 4, codes: 'C1 JK2', assignedSeatIds: [] },
      { id: 'res-2', name: '田中', partySize: 1, codes: 'T', assignedSeatIds: [] },
      { id: 'res-3', name: '鈴木', partySize: 3, codes: 'C1', assignedSeatIds: [] },
      { id: 'res-4', name: '高橋', partySize: 2, codes: 'BY2', assignedSeatIds: [] }
    ]
  };

  // --- DOM要素参照 ---
  const el = {
    btnLuggageMode: document.getElementById('btn-luggage-mode'),
    inputLuggageCount: document.getElementById('luggage-count-input'),
    bannerSelection: document.getElementById('luggage-selection-banner'),
    textSelection: document.getElementById('luggage-selection-text'),
    btnCancelGroup: document.getElementById('btn-cancel-luggage-group'),
    portContainer: document.getElementById('port-seats-container'),
    starboardContainer: document.getElementById('starboard-seats-container'),
    reservationContainer: document.getElementById('reservation-list-container'),
    seatSummaryText: document.getElementById('seat-summary-text'),
    btnAutoAssign: document.getElementById('btn-auto-assign'),
    btnPrivacyToggle: document.getElementById('btn-privacy-toggle'),
    activeGuestIndicator: document.getElementById('active-guest-indicator'),
    activeGuestLabel: document.getElementById('active-guest-label'),
    btnClearActiveGuest: document.getElementById('btn-clear-active-guest'),
    recalcModal: document.getElementById('recalc-modal'),
    recalcModalMessage: document.getElementById('recalc-modal-message'),
    btnRecalcConfirm: document.getElementById('btn-recalc-confirm'),
    btnRecalcSkip: document.getElementById('btn-recalc-skip')
  };

  // --- ユーティリティ ---
  function generateId(prefix = 'id') {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function getSeatById(seatId) {
    return state.seats.find((s) => s.id === seatId) || null;
  }

  function getSanitizedLuggageCount() {
    const raw = parseInt(el.inputLuggageCount.value, 10);
    if (Number.isNaN(raw) || raw < 1) return 1;
    return Math.min(raw, 30);
  }

  function resetLuggageInputToDefault() {
    state.luggageTargetCount = 1;
    el.inputLuggageCount.value = '1';
    state.pendingLuggageGroup = null;
  }

  // --- 複数名荷物のキャンセル・リセット ---
  function cancelPendingLuggageGroup(keepLuggageMode = false) {
    if (state.pendingLuggageGroup) {
      // 途中まで仮選択していた席をクリア
      state.pendingLuggageGroup.selectedSeatIds.forEach((seatId) => {
        const seat = getSeatById(seatId);
        if (
          seat &&
          seat.occupant &&
          seat.occupant.type === 'luggage' &&
          seat.occupant.groupId === state.pendingLuggageGroup.groupId
        ) {
          seat.occupant = null;
        }
      });
    }
    resetLuggageInputToDefault();
    if (!keepLuggageMode) {
      state.luggageMode = false;
    }
    render();
  }

  // --- 荷物グループの残り人数を再計算（1席解除 または 1名確定時） ---
  function recalculateLuggageGroupSize(groupId, previousGroupSize) {
    const remainingSeats = state.seats.filter(
      (s) => s.occupant && s.occupant.type === 'luggage' && s.occupant.groupId === groupId
    );
    const newSize = remainingSeats.length;

    remainingSeats.forEach((s) => {
      s.occupant.groupSize = newSize;
    });

    // 人数が減った場合、自動配置との整合性をチェック
    if (previousGroupSize > newSize) {
      checkAutoAssignConsistency(previousGroupSize, newSize);
    }
  }

  // --- 自動配置との整合性チェック＆再配置確認ダイアログ ---
  function checkAutoAssignConsistency(oldLuggageSize, newLuggageSize) {
    const hasAutoAssignedSeats = state.seats.some(
      (s) => s.occupant && s.occupant.type === 'guest' && s.occupant.isAutoAssigned
    );
    if (!hasAutoAssignedSeats) return;

    // 元の荷物人数（例: 4人分）に相当する未確定予約がすでにない、または自動配置の前提が変わった場合
    const hasMatchingUnassignedParty = state.reservations.some(
      (r) => r.assignedSeatIds.length === 0 && r.partySize === oldLuggageSize
    );

    if (!hasMatchingUnassignedParty) {
      const msg =
        newLuggageSize > 0
          ? `荷物の人数が変わったため（${oldLuggageSize}人分 → ${newLuggageSize}人分）、現在の自動配置と合わなくなる可能性があります。確定済みの席は残したまま、再度自動配置を行いますか？`
          : `${oldLuggageSize}人分の荷物が解除されたため、現在の自動配置と合わなくなる可能性があります。確定済みの席は残したまま、再度自動配置を行いますか？`;

      el.recalcModalMessage.textContent = msg;
      el.recalcModal.classList.remove('hidden');
    }
  }

  // --- 席タップ時の処理 ---
  function handleSeatClick(seatId) {
    const seat = getSeatById(seatId);
    if (!seat) return;

    // 1. 複数人分の荷物を1つずつ選択中の場合
    if (state.pendingLuggageGroup) {
      const pending = state.pendingLuggageGroup;

      // すでに今回選択中の席を再タップした場合は選択取り消し
      const existingIdx = pending.selectedSeatIds.indexOf(seatId);
      if (existingIdx !== -1) {
        pending.selectedSeatIds.splice(existingIdx, 1);
        seat.occupant = null;
        render();
        return;
      }

      // 空席以外は選べない
      if (seat.occupant !== null) {
        return;
      }

      // 1席追加
      pending.selectedSeatIds.push(seatId);
      seat.occupant = {
        type: 'luggage',
        groupId: pending.groupId,
        groupSize: pending.targetCount
      };

      // 指定人数分（例: 4席）を選び終えたら確定し、初期状態の1人分へ自動で戻す
      if (pending.selectedSeatIds.length >= pending.targetCount) {
        state.pendingLuggageGroup = null;
        resetLuggageInputToDefault();
        state.luggageMode = false;
      }

      render();
      return;
    }

    // 2. 予約リストからお客様を選択して席へ確定する操作中の場合
    if (state.selectedReservationId) {
      const reservation = state.reservations.find((r) => r.id === state.selectedReservationId);
      if (!reservation) {
        state.selectedReservationId = null;
        render();
        return;
      }

      // 確定済みの別のお客様の席には上書きしない
      if (seat.occupant && seat.occupant.type === 'guest' && !seat.occupant.isAutoAssigned) {
        return;
      }

      // もし自動配置の仮席だった場合は元の予約の割当を解除
      if (seat.occupant && seat.occupant.type === 'guest' && seat.occupant.isAutoAssigned) {
        unassignReservationSeats(seat.occupant.reservationId);
      }

      // もし荷物が置かれていた席に1名様を確定した場合 → 残り荷物の人数を自動減算
      let affectedLuggageGroupId = null;
      let previousLuggageGroupSize = 0;
      if (seat.occupant && seat.occupant.type === 'luggage') {
        affectedLuggageGroupId = seat.occupant.groupId;
        previousLuggageGroupSize = seat.occupant.groupSize;
      }

      // お客様を本席として確定（手動確定: isAutoAssigned = false）
      seat.occupant = {
        type: 'guest',
        reservationId: reservation.id,
        name: reservation.name,
        partySize: reservation.partySize,
        isAutoAssigned: false
      };

      if (!reservation.assignedSeatIds.includes(seat.id)) {
        reservation.assignedSeatIds.push(seat.id);
      }

      // 予約人数分すべて確定し終えたら選択状態を解除
      if (reservation.assignedSeatIds.length >= reservation.partySize) {
        state.selectedReservationId = null;
      }

      // 荷物席に確定していた場合は残り人数を更新（4人分 → 3人分など）
      if (affectedLuggageGroupId) {
        recalculateLuggageGroupSize(affectedLuggageGroupId, previousLuggageGroupSize);
      }

      render();
      return;
    }

    // 3. 通常の荷物モード（1人分）がONの場合
    if (state.luggageMode) {
      if (seat.occupant === null) {
        // 空席なら1人分の荷物を配置
        seat.occupant = {
          type: 'luggage',
          groupId: generateId('lug'),
          groupSize: 1
        };
      } else if (seat.occupant.type === 'luggage') {
        // 確定済みの荷物席をタップしたら1席だけ解除し、残りの人数を自動更新（4人分→3人分）
        const { groupId, groupSize } = seat.occupant;
        seat.occupant = null;
        if (groupSize > 1) {
          recalculateLuggageGroupSize(groupId, groupSize);
        }
      }
      render();
      return;
    }

    // 4. 通常表示モードで確定済み席をタップした場合の解除（トグル）
    if (seat.occupant && seat.occupant.type === 'guest') {
      const targetResId = seat.occupant.reservationId;
      const res = state.reservations.find((r) => r.id === targetResId);
      seat.occupant = null;
      if (res) {
        res.assignedSeatIds = res.assignedSeatIds.filter((id) => id !== seat.id);
      }
      render();
    }
  }

  // --- 予約の席割当を解除 ---
  function unassignReservationSeats(reservationId) {
    const res = state.reservations.find((r) => r.id === reservationId);
    if (res) {
      res.assignedSeatIds = [];
    }
    state.seats.forEach((s) => {
      if (s.occupant && s.occupant.type === 'guest' && s.occupant.reservationId === reservationId) {
        s.occupant = null;
      }
    });
  }

  // --- 複数枠 自動配置ロジック（確定済みの席・荷物を維持して未確定予約を配置） ---
  function runAutoAssign() {
    // 1. 既存の「自動配置（仮）」のみクリアし、手動確定済みの席と荷物は維持する
    state.seats.forEach((seat) => {
      if (seat.occupant && seat.occupant.type === 'guest' && seat.occupant.isAutoAssigned) {
        const res = state.reservations.find((r) => r.id === seat.occupant.reservationId);
        if (res) {
          res.assignedSeatIds = res.assignedSeatIds.filter((id) => id !== seat.id);
        }
        seat.occupant = null;
      }
    });

    // 2. 人数指定済み荷物のグループ一覧を把握（すでに席を押さえている枠として扱う）
    const luggageGroupSizes = new Map();
    state.seats.forEach((seat) => {
      if (seat.occupant && seat.occupant.type === 'luggage' && seat.occupant.groupSize > 1) {
        luggageGroupSizes.set(seat.occupant.groupId, seat.occupant.groupSize);
      }
    });
    const reservedLuggageCounts = Array.from(luggageGroupSizes.values());

    // 3. 未配置の予約を人数が多い順（複数枠優先）にソート
    const unassignedReservations = state.reservations
      .filter((r) => r.assignedSeatIds.length < r.partySize)
      .sort((a, b) => b.partySize - a.partySize);

    for (const res of unassignedReservations) {
      const needed = res.partySize - res.assignedSeatIds.length;
      if (needed <= 0) continue;

      // すでに同人数分の荷物グループで場所が押さえられている場合は、二重で別枠を自動配置しない
      const matchingLuggageIdx = reservedLuggageCounts.indexOf(needed);
      if (matchingLuggageIdx !== -1) {
        reservedLuggageCounts.splice(matchingLuggageIdx, 1);
        continue;
      }

      // 左舷・右舷それぞれの連続空席を探して配置
      const block = findContiguousEmptySeats(needed);
      if (block.length === needed) {
        block.forEach((seat) => {
          seat.occupant = {
            type: 'guest',
            reservationId: res.id,
            name: res.name,
            partySize: res.partySize,
            isAutoAssigned: true
          };
          res.assignedSeatIds.push(seat.id);
        });
      }
    }

    render();
  }

  function findContiguousEmptySeats(count) {
    const sides = ['port', 'starboard'];
    for (const side of sides) {
      const sideSeats = state.seats
        .filter((s) => s.side === side)
        .sort((a, b) => a.number - b.number);

      let streak = [];
      for (const seat of sideSeats) {
        if (seat.occupant === null) {
          streak.push(seat);
          if (streak.length === count) {
            return streak;
          }
        } else {
          streak = [];
        }
      }
    }
    return [];
  }

  // --- 描画処理 ---
  function render() {
    renderToolbar();
    renderSeats();
    renderReservations();
  }

  function renderToolbar() {
    // 荷物ボタンのアクティブ表示
    if (state.luggageMode || state.pendingLuggageGroup) {
      el.btnLuggageMode.classList.remove('bg-amber-600', 'text-slate-950');
      el.btnLuggageMode.classList.add('bg-amber-400', 'text-slate-950', 'ring-2', 'ring-white');
    } else {
      el.btnLuggageMode.classList.add('bg-amber-600', 'text-slate-950');
      el.btnLuggageMode.classList.remove('bg-amber-400', 'ring-2', 'ring-white');
    }

    // 複数人分の荷物選択ガイド帯
    if (state.pendingLuggageGroup) {
      const { targetCount, selectedSeatIds } = state.pendingLuggageGroup;
      el.bannerSelection.classList.remove('hidden');
      el.textSelection.textContent = `どの席を ${targetCount} つ選びますか？（${selectedSeatIds.length} / ${targetCount} 席 選択中）`;
    } else {
      el.bannerSelection.classList.add('hidden');
    }

    // 予約割り当て中インジケーター
    if (state.selectedReservationId) {
      const res = state.reservations.find((r) => r.id === state.selectedReservationId);
      if (res) {
        el.activeGuestIndicator.classList.remove('hidden');
        el.activeGuestIndicator.classList.add('inline-flex');
        el.activeGuestLabel.textContent = `席をタップして確定: ${res.name}様（${res.assignedSeatIds.length}/${res.partySize}名）`;
      }
    } else {
      el.activeGuestIndicator.classList.add('hidden');
      el.activeGuestIndicator.classList.remove('inline-flex');
    }

    // お客様表示トグルボタン
    el.btnPrivacyToggle.textContent = state.privacyMode ? '船長表示に戻す' : 'お客様表示 (〇/×)';
  }

  function renderSeats() {
    const portSeats = state.seats.filter((s) => s.side === 'port').sort((a, b) => a.number - b.number);
    const starboardSeats = state.seats.filter((s) => s.side === 'starboard').sort((a, b) => a.number - b.number);

    el.portContainer.innerHTML = portSeats.map((seat) => createSeatCardHtml(seat)).join('');
    el.starboardContainer.innerHTML = starboardSeats.map((seat) => createSeatCardHtml(seat)).join('');

    const occupiedCount = state.seats.filter((s) => s.occupant !== null).length;
    el.seatSummaryText.textContent = `使用中 ${occupiedCount} / 全 ${state.seats.length} 席`;
  }

  function createSeatCardHtml(seat) {
    const isPendingSelected =
      state.pendingLuggageGroup && state.pendingLuggageGroup.selectedSeatIds.includes(seat.id);

    // お客様向けプライバシー表示モード（〇 / ×）
    if (state.privacyMode) {
      const isEmpty = seat.occupant === null;
      return `
        <div class="p-3 rounded-xl border ${
          isEmpty ? 'bg-slate-800/80 border-emerald-500/50' : 'bg-slate-900 border-slate-700'
        } flex items-center justify-between">
          <span class="font-bold text-slate-400 text-base">${seat.number}番</span>
          <span class="text-2xl font-black ${isEmpty ? 'text-emerald-400' : 'text-rose-400'}">
            ${isEmpty ? '〇' : '×'}
          </span>
        </div>
      `;
    }

    // 船長管理モード
    let cardClass = 'bg-slate-800/70 border-slate-700 hover:border-slate-500';
    let badgeHtml = '<span class="text-slate-500 text-sm font-semibold">空席</span>';

    if (seat.occupant) {
      if (seat.occupant.type === 'luggage') {
        const sizeLabel =
          seat.occupant.groupSize > 1 ? `■ 荷物 (${seat.occupant.groupSize}人分)` : '■ 荷物';
        cardClass = isPendingSelected
          ? 'bg-amber-500/30 border-amber-300 ring-2 ring-amber-400'
          : 'bg-amber-950/70 border-amber-500/80';
        badgeHtml = `<span class="text-amber-300 font-extrabold text-sm">${sizeLabel}</span>`;
      } else if (seat.occupant.type === 'guest') {
        if (seat.occupant.isAutoAssigned) {
          cardClass = 'bg-sky-950/70 border-sky-500/80';
          badgeHtml = `
            <span class="text-sky-200 font-bold text-sm">
              ${seat.occupant.name}様 <span class="text-xs px-1.5 py-0.5 rounded bg-sky-800 text-sky-200 ml-1">仮(${seat.occupant.partySize}名)</span>
            </span>
          `;
        } else {
          cardClass = 'bg-emerald-950/70 border-emerald-500/80';
          badgeHtml = `
            <span class="text-emerald-200 font-extrabold text-sm">
              ${seat.occupant.name}様 <span class="text-xs px-1.5 py-0.5 rounded bg-emerald-800 text-emerald-100 ml-1">確定</span>
            </span>
          `;
        }
      }
    }

    return `
      <button type="button" data-seat-id="${seat.id}"
        class="seat-card w-full p-3.5 rounded-xl border-2 ${cardClass} flex items-center justify-between text-left transition-all active:scale-[0.99]">
        <span class="font-extrabold text-slate-200 text-base">${seat.number}</span>
        <div>${badgeHtml}</div>
      </button>
    `;
  }

  function renderReservations() {
    el.reservationContainer.innerHTML = state.reservations
      .map((res) => {
        const isSelected = state.selectedReservationId === res.id;
        const isComplete = res.assignedSeatIds.length >= res.partySize;

        let statusBadge = `<span class="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">未確定 (${res.assignedSeatIds.length}/${res.partySize})</span>`;
        if (isComplete) {
          statusBadge = `<span class="text-xs px-2 py-0.5 rounded bg-emerald-900 text-emerald-200 font-bold">配置済</span>`;
        }

        return `
          <button type="button" data-reservation-id="${res.id}"
            class="reservation-item w-full p-3 rounded-xl border-2 text-left transition-all ${
              isSelected
                ? 'bg-emerald-950/80 border-emerald-400 ring-2 ring-emerald-400/50'
                : 'bg-slate-800/60 border-slate-700 hover:border-slate-500'
            }">
            <div class="flex items-center justify-between mb-1">
              <span class="font-extrabold text-base text-slate-100">${res.name}様（${res.partySize}名）</span>
              ${statusBadge}
            </div>
            <div class="text-xs text-slate-400 font-semibold">${res.codes || ''}</div>
          </button>
        `;
      })
      .join('');
  }

  // --- イベントリスナー登録 ---
  function bindEvents() {
    // 「■ 荷物」ボタン押下時
    el.btnLuggageMode.addEventListener('click', () => {
      // お客様割り当て選択中なら解除
      state.selectedReservationId = null;

      // すでに複数人分の席を選択中にもう一度「■ 荷物」を押した場合は途中キャンセルして1人分へ戻る
      if (state.pendingLuggageGroup) {
        cancelPendingLuggageGroup(false);
        return;
      }

      const count = getSanitizedLuggageCount();
      state.luggageTargetCount = count;
      el.inputLuggageCount.value = String(count);

      if (count >= 2) {
        // 2人分以上なら「どの席を〇つ選びますか？」の選択モードへ移行
        state.luggageMode = true;
        state.pendingLuggageGroup = {
          groupId: generateId('lug'),
          targetCount: count,
          selectedSeatIds: []
        };
      } else {
        // 1人分の場合は通常の荷物モードON/OFFを切り替え
        state.luggageMode = !state.luggageMode;
      }

      render();
    });

    // 人数入力欄の変更時（途中選択中に1へ戻された場合はリセット）
    el.inputLuggageCount.addEventListener('input', () => {
      const val = parseInt(el.inputLuggageCount.value, 10);
      if (state.pendingLuggageGroup && val === 1) {
        cancelPendingLuggageGroup(true);
      }
    });

    el.inputLuggageCount.addEventListener('blur', () => {
      const sanitized = getSanitizedLuggageCount();
      el.inputLuggageCount.value = String(sanitized);
      state.luggageTargetCount = sanitized;
    });

    // 複数人分荷物選択の「やめる（1人分に戻す）」ボタン
    el.btnCancelGroup.addEventListener('click', () => {
      cancelPendingLuggageGroup(false);
    });

    // 座席タップ（イベント委譲）
    const handleBoardClick = (e) => {
      const seatBtn = e.target.closest('.seat-card');
      if (!seatBtn) return;
      handleSeatClick(seatBtn.dataset.seatId);
    };
    el.portContainer.addEventListener('click', handleBoardClick);
    el.starboardContainer.addEventListener('click', handleBoardClick);

    // 予約リストタップ（イベント委譲）
    el.reservationContainer.addEventListener('click', (e) => {
      const resBtn = e.target.closest('.reservation-item');
      if (!resBtn) return;

      // 荷物選択中なら解除
      if (state.pendingLuggageGroup) {
        cancelPendingLuggageGroup(false);
      }
      state.luggageMode = false;

      const resId = resBtn.dataset.reservationId;
      state.selectedReservationId = state.selectedReservationId === resId ? null : resId;
      render();
    });

    // お客様割り当て解除ボタン
    el.btnClearActiveGuest.addEventListener('click', () => {
      state.selectedReservationId = null;
      render();
    });

    // 複数枠 自動配置ボタン
    el.btnAutoAssign.addEventListener('click', () => {
      if (state.pendingLuggageGroup) {
        cancelPendingLuggageGroup(false);
      }
      state.luggageMode = false;
      state.selectedReservationId = null;
      runAutoAssign();
    });

    // お客様表示（〇/×）切替
    el.btnPrivacyToggle.addEventListener('click', () => {
      state.privacyMode = !state.privacyMode;
      render();
    });

    // 再配置確認モーダル：やり直す
    el.btnRecalcConfirm.addEventListener('click', () => {
      el.recalcModal.classList.add('hidden');
      runAutoAssign();
    });

    // 再配置確認モーダル：そのままにする
    el.btnRecalcSkip.addEventListener('click', () => {
      el.recalcModal.classList.add('hidden');
    });
  }

  // 初期化
  bindEvents();
  render();
})();
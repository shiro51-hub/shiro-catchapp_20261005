// ==========================================
// counter.js : 座席入力・カウンター操作・潮時アラートバー
// ==========================================

const ResetButton = ({ onReset, counterMode, setCounterMode }) => {
    const [confirming, setConfirming] = React.useState(false);

    const RefreshIcon = typeof IconRefresh !== 'undefined' ? IconRefresh : () => <span>🔄</span>;
    const SwipeIcon = typeof IconSwipe !== 'undefined' ? IconSwipe : () => <span>↔️</span>;
    const KeyboardIcon = typeof IconKeyboard !== 'undefined' ? IconKeyboard : () => <span>🔢</span>;

    return (
        <div className="mt-4 pt-1">
            {confirming && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 animate-[fadeIn_0.2s_ease-out]">
                    <div className="w-full max-w-sm p-6 bg-sky-50 dark:bg-slate-800 border-2 border-sky-200 dark:border-sky-900 rounded-2xl flex flex-col justify-center space-y-5 shadow-2xl">
                        <span className="text-sm sm:text-base font-black text-sky-700 dark:text-sky-400 text-center leading-relaxed">
                            釣果(数)をリセットしますか？<br/>
                            <span className="text-xs text-gray-500 dark:text-slate-400 font-normal">※お名前とサイズは残ります</span>
                        </span>
                        <div className="flex space-x-3">
                            <button onClick={() => { onReset(); setConfirming(false); }} className="flex-1 bg-sky-500 dark:bg-sky-600 text-white py-3 rounded-xl font-black text-base shadow-md active:bg-sky-600">はい</button>
                            <button onClick={() => setConfirming(false)} className="flex-1 bg-white dark:bg-slate-700 border-2 border-gray-300 dark:border-slate-600 text-gray-700 dark:text-slate-200 py-3 rounded-xl font-black text-base shadow-sm active:bg-gray-100 dark:active:bg-slate-600">いいえ</button>
                        </div>
                    </div>
                </div>
            )}
            <div className="flex space-x-2 items-stretch h-11">
                <div className="w-2/3 border border-gray-300 dark:border-slate-700 bg-gray-100 dark:bg-slate-900/60 rounded-lg flex relative overflow-hidden p-0.5 select-none shadow-inner">
                    <div 
                        className="absolute top-0.5 bottom-0.5 w-[calc(33.33%-2px)] rounded-md transition-all duration-300 shadow-sm bg-sky-500 dark:bg-slate-700"
                        style={{ left: counterMode === 'tap' ? '2px' : counterMode === 'slide' ? 'calc(33.33% + 1px)' : 'calc(66.66%)' }}
                    />
                    <button onClick={() => setCounterMode('tap')} className={`flex-1 flex items-center justify-center font-black text-[11px] sm:text-xs z-10 transition-colors duration-200 ${counterMode === 'tap' ? 'text-white' : 'text-gray-400 dark:text-slate-500'}`}>タップ</button>
                    <button onClick={() => setCounterMode('slide')} className={`flex-1 flex items-center justify-center font-black text-[11px] sm:text-xs z-10 transition-colors duration-200 ${counterMode === 'slide' ? 'text-white' : 'text-gray-400 dark:text-slate-500'}`}><SwipeIcon className="w-3.5 h-3.5 mr-0.5 sm:mr-1" />スライド</button>
                    <button onClick={() => setCounterMode('keypad')} className={`flex-1 flex items-center justify-center font-black text-[11px] sm:text-xs z-10 transition-colors duration-200 ${counterMode === 'keypad' ? 'text-white' : 'text-gray-400 dark:text-slate-500'}`}><KeyboardIcon className="w-3.5 h-3.5 mr-0.5 sm:mr-1" />テンキー</button>
                </div>
                <button onClick={() => { setCounterMode('keypad'); setConfirming(true); }} className="w-1/3 border border-gray-300 dark:border-slate-600 text-gray-500 dark:text-slate-400 bg-white dark:bg-slate-800 rounded-lg flex flex-col items-center justify-center active:bg-gray-50 dark:active:bg-slate-700 transition-colors shadow-sm px-0.5 pt-0.5">
                    <span className="text-sky-500 mb-0.5"><RefreshIcon className="w-4 h-4" /></span> 
                    <span className="text-[11px] sm:text-xs font-black leading-none tracking-tighter">釣果リセット</span>
                </button>
            </div>
        </div>
    );
};

const SeatInput = ({ side, seat, index, onSeatChange, onCountDelta, viewMode, onToggleVisibility }) => {
    const isPort = side === 'port';
    const isSingle = viewMode !== 'both';
    if (seat.isVisible === false) {
        return (
            <div className={`flex items-center justify-center mb-1.5 bg-[#f7f5f0]/60 dark:bg-slate-800/50 p-1.5 rounded-lg border border-dashed border-stone-300/80 dark:border-slate-500 cursor-pointer ${isSingle ? 'h-16' : 'h-12'}`} onClick={() => onToggleVisibility(side, index)}>
                <span className="text-stone-400 dark:text-slate-500 font-black text-xs">＋ {seat.id}番を表示</span>
            </div>
        );
    }
    const countBoxBg = isPort 
        ? 'bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border-red-200 dark:border-slate-800' 
        : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-slate-800';

    return (
        /* 座席の一番外枠：日中モードは優しいサンドハンマーベージュ（bg-[#f7f5f0] border-stone-300/80） */
        <div className="flex flex-col mb-1.5 bg-[#f7f5f0] dark:bg-slate-800 p-2 rounded-lg shadow-sm border border-stone-300/80 dark:border-slate-500">
            <div className="flex items-center space-x-1.5">
                <span className={`w-6 text-center font-black shrink-0 text-base cursor-pointer ${isPort ? 'text-red-500' : 'text-emerald-500'}`} onClick={() => onToggleVisibility(side, index)}>{seat.id}</span>
                {/* 名前入力枠：白背景で文字入力の視認性をしっかりキープ */}
                <input 
                    type="text" 
                    className="flex-1 min-w-0 border border-stone-200 dark:border-slate-800 rounded px-2 py-1 text-sm bg-white dark:bg-slate-900 font-bold focus:bg-white dark:focus:bg-slate-950 text-gray-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-sky-400" 
                    value={seat.name} 
                    onChange={(e) => onSeatChange(side, index, 'name', e.target.value)} 
                    onKeyDown={typeof handleEnterKey !== 'undefined' ? handleEnterKey : undefined} 
                    placeholder="名前" 
                />
                {/* 釣果枠 */}
                <div className={`w-12 h-8 shrink-0 flex items-center justify-center rounded border font-black text-lg ${countBoxBg}`}>
                    {seat.count || '0'}
                </div>
            </div>
            <div className="relative flex items-center ml-7 mt-1">
                <span className="text-[10px] text-stone-400 dark:text-gray-400 mr-1">📝</span>
                {/* メモ入力枠 */}
                <input 
                    type="text" 
                    className="flex-1 min-w-0 border border-stone-200 dark:border-slate-800 rounded px-1.5 py-0.5 text-xs bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-sky-400" 
                    value={seat.memo || ''} 
                    onChange={(e) => onSeatChange(side, index, 'memo', e.target.value)} 
                    placeholder="MEMO" 
                />
            </div>
        </div>
    );
};

// タップ式カウンターカード（左舷は左下、右舷は右下にマイナスを逃がして中央を広くする版）
const CounterCardTap = ({ side, seat, index, onCountDelta, onClear, totalSeats }) => {
    const [flashType, setFlashType] = React.useState(null);
    const minH = (totalSeats > 0 && totalSeats <= 6) ? `max(7.5rem, calc((100dvh - 240px) / ${totalSeats}))` : '6.5rem';
    if (seat.isVisible === false) return <div className="rounded-lg border-2 border-dashed border-gray-200 dark:border-slate-500 bg-gray-50 dark:bg-slate-800/30 flex-1 flex items-center justify-center" style={{ minHeight: minH }}><span className="text-gray-300 font-black text-xl">{seat.id}</span></div>;
    
    const isPort = side === 'port'; // 左舷判定

    const normalCardBg = isPort 
        ? 'bg-red-50 dark:bg-red-900/10 border-red-100 dark:border-slate-500 text-red-700 dark:text-red-300' 
        : 'bg-emerald-50 dark:bg-emerald-900/10 border-emerald-100 dark:border-slate-500 text-emerald-700 dark:text-emerald-300';

    const nameColor = isPort
        ? 'text-red-300/80 dark:text-red-300/50'
        : 'text-emerald-400/80 dark:text-emerald-400/50';

    // ＋1 カウント
    const handleCardTap = () => {
        onCountDelta(side, index, 1);
        setFlashType('plus');
        setTimeout(() => setFlashType(null), 150);
        if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(25);
    };

    // −1 カウント（長押しタイマーなし・即時反応）
    const handleMinusTap = (e) => {
        e.stopPropagation(); // ＋1の発火を防ぐ
        onCountDelta(side, index, -1);
        setFlashType('minus');
        setTimeout(() => setFlashType(null), 150);
        if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(25);
    };

    const flashClass = flashType === 'plus'
        ? 'bg-emerald-500 text-white scale-[0.98]'
        : flashType === 'minus'
        ? 'bg-red-500 text-white scale-[0.98]'
        : normalCardBg;

    // 左舷なら左下、右舷なら右下に配置するクラスの切り替え
    const minusBtnPositionClass = isPort
        ? 'bottom-0 left-0 border-r border-t rounded-tr-lg'
        : 'bottom-0 right-0 border-l border-t rounded-tl-lg';

    return (
        <div className={`relative rounded-lg shadow-sm border overflow-hidden flex-1 flex flex-col tap-none select-none transition-all duration-150 ${flashClass}`} style={{ minHeight: minH }}>
            
            {/* メインエリア：左右中央がまるごと広々とした ＋1 タップ領域 */}
            <div className="flex-1 flex flex-col items-center justify-center cursor-pointer pt-2" onClick={handleCardTap}>
                <div className="absolute top-2 left-2 right-2 flex items-baseline space-x-1.5">
                    <span className="text-2xl font-black shrink-0">{seat.id}</span>
                    <span className={`text-lg font-bold truncate ${flashType ? 'text-white/90' : nameColor}`}>{seat.name || '-'} {seat.memo && `(${seat.memo})`}</span>
                </div>
                <div className={`text-4xl sm:text-5xl font-black mt-3 transition-transform duration-100 ${flashType ? 'scale-110 text-white' : `scale-100 ${isPort ? 'dark:text-red-400/80' : 'dark:text-emerald-400'}`}`}>
                    {seat.count === '' ? '0' : seat.count}
                </div>
            </div>

            {/* 左舷は「左下隅」、右舷は「右下隅」にマイナスボタンを配置（ダークモード時のみ落ち着いたスレートグレー） */}
            <button 
                type="button"
                className={`absolute w-9 h-9 flex items-center justify-center bg-white/80 dark:bg-slate-700 border-gray-200 dark:border-slate-600 font-black text-lg text-gray-800 dark:text-slate-300 active:bg-gray-200 dark:active:bg-slate-600 active:scale-90 transition-all select-none ${minusBtnPositionClass}`} 
                onClick={handleMinusTap}
                title="1減らす"
            >
                −
            </button>
        </div>
    );
};

// スライド式カウンターカード（上下スクロール両立版）
const CounterCardSlide = ({ side, seat, index, onCountDelta, totalSeats }) => {
    const [startX, setStartX] = React.useState(0);
    const [startY, setStartY] = React.useState(0);
    const [curX, setCurX] = React.useState(0);
    const [isDragging, setIsDragging] = React.useState(false);
    const [isScrolling, setIsScrolling] = React.useState(false); // 縦スクロール中フラグ
    const [flashType, setFlashType] = React.useState(null);
    const minH = (totalSeats > 0 && totalSeats <= 6) ? `max(7.5rem, calc((100dvh - 240px) / ${totalSeats}))` : '6.5rem';
    if (seat.isVisible === false) return <div className="rounded-lg border-2 border-dashed border-gray-200 dark:border-slate-500 bg-gray-50 dark:bg-slate-800/30 flex-1 flex items-center justify-center" style={{ minHeight: minH }}><span className="text-gray-300 dark:text-slate-600 font-black text-xl">{seat.id}</span></div>;
    
    const isPort = side === 'port';
    const handleStart = (cx, cy) => {
        setStartX(cx);
        setStartY(cy || 0);
        setIsDragging(true);
        setIsScrolling(false);
    };

    const handleMove = (cx, cy) => {
        if (!isDragging || isScrolling) return;

        // 縦方向の移動が大きい場合はスクロールとみなして横スライドを破棄
        if (cy !== undefined) {
            const diffY = Math.abs(cy - startY);
            const diffX = Math.abs(cx - startX);
            if (diffY > 10 && diffY > diffX) {
                setIsScrolling(true);
                setCurX(0);
                return;
            }
        }

        setCurX(Math.max(-120, Math.min(120, cx - startX)));
    };

    const handleEnd = () => {
        if (!isDragging) return;
        setIsDragging(false);

        if (!isScrolling) {
            if (curX > 70) {
                onCountDelta(side, index, 1);
                if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(25);
                setFlashType('plus');
                setTimeout(() => setFlashType(null), 150);
            } else if (curX < -70) {
                onCountDelta(side, index, -1);
                if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(25);
                setFlashType('minus');
                setTimeout(() => setFlashType(null), 150);
            }
        }
        setCurX(0);
        setIsScrolling(false);
    };

    const cardBg = isPort 
        ? 'bg-red-50 dark:bg-[#1a0f12] text-red-700 dark:text-red-300 border-red-200 dark:border-slate-500' 
        : 'bg-emerald-50 dark:bg-[#0d1c16] text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-slate-500';

    const nameColor = isPort
        ? 'text-red-300/80 dark:text-red-300/50'
        : 'text-emerald-400/80 dark:text-emerald-400/50';

    const flashClass = flashType === 'plus'
        ? 'bg-emerald-500 text-white scale-[0.98]'
        : flashType === 'minus'
        ? 'bg-red-500 text-white scale-[0.98]'
        : cardBg;

    return (
        /* touch-pan-y に変更し、縦スクロールを完全に許可 */
        <div className="relative rounded-lg shadow-sm border border-gray-200 dark:border-slate-500 overflow-hidden flex-1 flex flex-col tap-none select-none touch-pan-y bg-gray-200 dark:bg-slate-950" style={{ minHeight: minH }}
            onTouchStart={(e) => handleStart(e.touches[0].clientX, e.touches[0].clientY)} 
            onTouchMove={(e) => handleMove(e.touches[0].clientX, e.touches[0].clientY)} 
            onTouchEnd={handleEnd}
            onMouseDown={(e) => handleStart(e.clientX, e.clientY)} 
            onMouseMove={(e) => handleMove(e.clientX, e.clientY)} 
            onMouseUp={handleEnd} 
            onMouseLeave={() => isDragging && handleEnd()}
        >
            {/* スライド下地レール：35px〜は淡い色のみ、70px到達で濃色化＋初めて「＋1 / −1」を表示 */}
            <div className={`absolute inset-0 flex items-center justify-between px-6 font-black transition-colors duration-100 ${
                // プラス側（右スライド）
                curX >= 70
                    ? 'bg-emerald-300 text-emerald-950 dark:bg-emerald-800 dark:text-emerald-100 text-xl' // 確定：濃緑 ＋ 濃い文字色
                    : curX > 35
                    ? 'bg-emerald-100/70 text-transparent dark:bg-emerald-950/50' // 助走：淡緑のみ（文字は透明）

                // マイナス側（左スライド）
                : curX <= -70
                    ? 'bg-rose-300 text-rose-950 dark:bg-rose-800 dark:text-rose-100 text-xl' // 確定：濃赤 ＋ 濃い文字色
                    : curX < -35
                    ? 'bg-rose-100/70 text-transparent dark:bg-rose-950/50' // 助走：淡赤のみ（文字は透明）

                : 'bg-transparent text-transparent'
            }`}>
                <span>{curX >= 70 ? '＋ 1' : ''}</span>
                <span>{curX <= -70 ? '− 1' : ''}</span>
            </div>

            <div 
                className={`absolute inset-0 z-10 flex flex-col items-center justify-center border rounded-lg shadow-sm ${
                    isDragging && !isScrolling ? 'transition-none' : 'transition-all duration-150'
                } ${flashClass}`} 
                style={{ transform: `translateX(${curX}px)` }}
            >
                <div className="absolute top-2 left-2 right-2 flex items-baseline space-x-1.5">
                    <span className="text-2xl font-black shrink-0">{seat.id}</span>
                    <span className={`text-lg font-bold truncate ${flashType ? 'text-white/90' : nameColor}`}>
                        {seat.name || '-'} {seat.memo && `(${seat.memo})`}
                    </span>
                </div>
                <div className={`text-4xl sm:text-5xl font-black mt-3 transition-transform duration-100 ${flashType ? 'scale-110 text-white' : `scale-100 ${isPort ? 'dark:text-red-400/80' : 'dark:text-emerald-400'}`}`}>
                    {seat.count || '0'}
                </div>
            </div>
        </div>
    );
};
// テンキー式カウンターカード（外枠を dark:border-slate-500 に統一）
const CounterKeypadCard = ({ side, seat, index, onSeatChange, totalSeats }) => {
    const minH = (totalSeats > 0 && totalSeats <= 6) ? `max(7.5rem, calc((100dvh - 240px) / ${totalSeats}))` : '6.5rem';
    if (seat.isVisible === false) return <div className="rounded-lg border-2 border-dashed border-gray-200 dark:border-slate-500 bg-gray-50 dark:bg-slate-800/30 flex-1 flex items-center justify-center" style={{ minHeight: minH }}><span className="text-gray-300 font-black text-xl">{seat.id}</span></div>;
    const isPort = side === 'port';
    const cardBg = isPort 
        ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-100 dark:border-slate-500' 
        : 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-emerald-100 dark:border-slate-500';

    const nameColor = isPort
        ? 'text-red-300/80 dark:text-red-300/50'
        : 'text-emerald-400/80 dark:text-emerald-400/50';

    return (
        <div className={`relative rounded-lg shadow-sm border overflow-hidden flex-1 flex flex-col ${cardBg}`} style={{ minHeight: minH }}>
            <div className="absolute top-2 left-2 right-2 flex items-baseline space-x-1.5 z-10">
                <span className="text-2xl font-black shrink-0">{seat.id}</span>
                <span className={`text-lg font-bold truncate ${nameColor}`}>{seat.name || '-'} {seat.memo && `(${seat.memo})`}</span>
            </div>
            <input type="number" pattern="[0-9]*" inputMode="numeric" className={`w-full h-full text-center text-4xl font-black bg-transparent focus:outline-none pt-5 ${isPort ? 'text-red-700 dark:text-red-400/80' : 'text-emerald-700 dark:text-emerald-400'}`} value={seat.count} onChange={(e) => onSeatChange(side, index, 'count', e.target.value)} />
        </div>
    );
};
// 毎日の月齢（0.0〜29.5日）に合わせて満月ベースを自動で欠けさせるコンポーネント
const DynamicMoon = ({ age, size = 46 }) => {
    const a = Math.max(0, Math.min(29.53, Number(age) || 0));
    const phase = a / 29.53; // 0.0 〜 1.0

    let pathD = "";
    if (phase === 0 || phase >= 0.98) {
        pathD = "M 50 4 A 46 46 0 1 1 50 96 A 46 46 0 1 1 50 4 Z";
    } else if (phase < 0.5) {
        const rX = 46 * Math.abs(1 - 4 * phase);
        const sweep = phase < 0.25 ? 0 : 1;
        pathD = `M 50 4 A 46 46 0 0 1 50 96 A ${rX} 46 0 0 ${sweep} 50 4 Z`;
    } else {
        const rX = 46 * Math.abs(1 - 4 * (phase - 0.5));
        const sweep = phase < 0.75 ? 1 : 0;
        pathD = `M 50 4 A ${rX} 46 0 0 ${sweep} 50 96 A 46 46 0 0 1 50 4 Z`;
    }

    const isNew = phase < 0.03 || phase > 0.97;

    return (
        <svg width={size} height={size} viewBox="0 0 100 100" className="inline-block align-middle select-none drop-shadow-[0_1px_3px_rgba(245,158,11,0.3)] shrink-0">
            <defs>
                <mask id="moon-light-mask">
                    <rect x="0" y="0" width="100" height="100" fill="#000" />
                    <path d={pathD} fill="#fff" />
                </mask>
                <radialGradient id="moon-glow" cx="50%" cy="50%" r="50%" fx="40%" fy="40%">
                    <stop offset="0%" stopColor="#fffcee" />
                    <stop offset="35%" stopColor="#fdf1a9" />
                    <stop offset="70%" stopColor="#f7cd55" />
                    <stop offset="92%" stopColor="#e2a129" />
                    <stop offset="100%" stopColor="#c57c15" />
                </radialGradient>
                <filter id="moon-texture" x="0%" y="0%" width="100%" height="100%">
                    <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="3" result="noise" />
                    <feDiffuseLighting in="noise" lightingColor="#f7cd55" surfaceScale="2" result="light">
                        <feDistantLight azimuth="45" elevation="60" />
                    </feDiffuseLighting>
                    <feBlend mode="multiply" in="SourceGraphic" in2="light" />
                </filter>
            </defs>

            {/* 暗い影の部分 */}
            <circle cx="50" cy="50" r="46" fill="#1e293b" stroke="#334155" strokeWidth="1" opacity="0.4" />

            {/* 光っている部分（満月ベースを月齢で切り抜き） */}
            {!isNew && (
                <g mask="url(#moon-light-mask)">
                    <circle cx="50" cy="50" r="46" fill="url(#moon-glow)" />
                    <path d="M 32 30 Q 25 38 28 48 Q 32 55 42 50 Q 52 42 45 32 Z" fill="#b07d1a" opacity="0.22" />
                    <path d="M 52 24 Q 65 26 62 38 Q 55 45 48 38 Z" fill="#b07d1a" opacity="0.25" />
                    <path d="M 38 52 Q 28 62 36 72 Q 52 75 48 60 Z" fill="#b07d1a" opacity="0.22" />
                    <path d="M 55 50 Q 68 55 62 68 Q 48 72 52 58 Z" fill="#b07d1a" opacity="0.20" />
                    <path d="M 35 18 Q 42 16 48 22 Q 40 28 35 22 Z" fill="#b07d1a" opacity="0.18" />
                    <circle cx="50" cy="78" r="3.5" fill="#fffef0" opacity="0.85" />
                    <circle cx="50" cy="78" r="1.2" fill="#d9941a" opacity="0.6" />
                    <circle cx="34" cy="45" r="2.5" fill="#fffdf0" opacity="0.6" />
                    <circle cx="65" cy="42" r="2.2" fill="#fffdf0" opacity="0.6" />
                    <circle cx="42" cy="28" r="1.8" fill="#fffdf0" opacity="0.5" />
                    <circle cx="58" cy="65" r="2.0" fill="#fffdf0" opacity="0.6" />
                    <circle cx="50" cy="50" r="46" fill="#fff" opacity="0.05" filter="url(#moon-texture)" />
                    <circle cx="50" cy="50" r="46" stroke="#fff9d0" strokeWidth="1.5" fill="none" opacity="0.6" />
                </g>
            )}

            {isNew && (
                <circle cx="50" cy="50" r="46" stroke="#fef08a" strokeWidth="1" strokeDasharray="3,3" fill="none" opacity="0.3" />
            )}
        </svg>
    );
};

const TideAlertBanner = ({ date, tideState, moonAge, highTide1, highTide2, lowTide1, lowTide2 }) => {
    const [now, setNow] = React.useState(new Date());
    React.useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 10000);
        return () => clearInterval(timer);
    }, []);

    const events = [];
    if (highTide1) events.push({ type: '満潮', timeStr: highTide1, isHigh: true });
    if (highTide2) events.push({ type: '満潮', timeStr: highTide2, isHigh: true });
    if (lowTide1) events.push({ type: '干潮', timeStr: lowTide1, isHigh: false });
    if (lowTide2) events.push({ type: '干潮', timeStr: lowTide2, isHigh: false });

    if (events.length === 0) return null;

    const parseMinutes = (tStr) => {
        const [h, m] = tStr.split(':').map(Number);
        return (h || 0) * 60 + (m || 0);
    };

    const sortedEvents = events.map(e => ({ ...e, minutes: parseMinutes(e.timeStr) }))
                              .sort((a, b) => a.minutes - b.minutes);

    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const futureEvents = sortedEvents.filter(e => e.minutes > nowMinutes);
    const pastEvents = sortedEvents.filter(e => e.minutes <= nowMinutes);

    const nextEvent = futureEvents[0] || null;
    const prevEvent = pastEvents[pastEvents.length - 1] || null;

    let currentFlow = '';
    let flowIcon = '';
    if (nextEvent) {
        if (nextEvent.isHigh) {
            currentFlow = '上げ潮';
            flowIcon = '↗';
        } else {
            currentFlow = '下げ潮';
            flowIcon = '↘';
        }
    } else if (prevEvent) {
        if (prevEvent.isHigh) {
            currentFlow = '下げ潮傾向';
            flowIcon = '↘';
        } else {
            currentFlow = '上げ潮傾向';
            flowIcon = '↗';
        }
    }

    let remainingText = '';
    let diffMins = 0;
    if (nextEvent) {
        diffMins = nextEvent.minutes - nowMinutes;
        const hours = Math.floor(diffMins / 60);
        const mins = diffMins % 60;
        if (hours > 0) {
            remainingText = `${hours}時間${mins}分`;
        } else {
            remainingText = `${mins}分`;
        }
    }

    const isNearNextSlack = nextEvent && diffMins <= 30;
    const isNearPrevSlack = prevEvent && (nowMinutes - prevEvent.minutes) <= 30;
    const isSlackWater = isNearNextSlack || isNearPrevSlack;

    const lunarInfo = (typeof window.getJapaneseLunarInfo === 'function')
        ? window.getJapaneseLunarInfo(date || (typeof getTodayString === 'function' ? getTodayString() : ''))
        : null;

    // 月齢のアイコン・和名・ピーク強調判定（和名とイラストの切り替え境界を統一）
    const getMoonDisplayInfo = (ageVal) => {
        const a = parseFloat(ageVal);
        if (isNaN(a)) return null;

        if (a < 0.8 || a >= 28.8) return { icon: '🌑', name: '新月', isPeak: true };
        if (a < 6.7) return { icon: '🌒', name: '三日月', isPeak: false };
        if (a < 8.2) return { icon: '🌓', name: '上弦', isPeak: true };
        if (a < 14.1) return { icon: '🌔', name: '十三夜', isPeak: false };
        if (a < 15.6) return { icon: '🌕', name: '満月', isPeak: true };
        if (a < 21.5) return { icon: '🌖', name: '寝待月', isPeak: false };
        if (a < 23.0) return { icon: '🌗', name: '下弦', isPeak: true };
        return { icon: '🌘', name: '有明月', isPeak: false };
    };

    const moonInfo = (moonAge && String(moonAge).trim() !== '') ? getMoonDisplayInfo(moonAge) : null;

    return (
        <div className={`rounded-xl px-2.5 py-1.5 border shadow-sm transition-all duration-300 flex items-center justify-between shrink-0 ${
            isSlackWater 
                ? 'bg-gradient-to-r from-sky-100 via-cyan-100 to-sky-50 dark:from-sky-950/70 dark:via-cyan-950/60 dark:to-slate-800 border-cyan-400 dark:border-cyan-500' 
                : 'bg-sky-100/70 dark:bg-slate-800/90 border-sky-200 dark:border-sky-700 shadow-2xs'
        }`}>
            {/* 左側：3段構成（1段目：潮回り＆水色矢印＋黄色潮流 / 2段目：テーマ青統一の満干潮＆残り時間 / 3段目：鍵括弧揃えのグレー旧暦＆若潮） */}
            <div className="flex-1 flex flex-col gap-0.5 min-w-0 pr-1.5">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 flex-wrap">
                        {tideState && (
                            <span className="bg-sky-500 text-white font-black text-xs sm:text-sm px-2 py-0.5 rounded shadow-sm leading-none">
                                {tideState}
                            </span>
                        )}
                        <span className="text-base font-black text-slate-700 dark:text-slate-200 flex items-center leading-tight">
                            <span className="text-lg font-black mr-0.5 text-cyan-600 dark:text-cyan-400">{flowIcon}</span>
                            {currentFlow}
                        </span>
                    </div>

                    {isSlackWater && (
                        <span className="flex items-center text-xs sm:text-sm font-black bg-cyan-500 text-white px-2 py-0.5 rounded-full shadow animate-pulse leading-none">
                            ⚡ 潮止まり注意
                        </span>
                    )}
                </div>

                <div className="flex items-baseline flex-wrap gap-x-2 pt-0.5">
                    {nextEvent ? (
                        <>
                            <div className="flex items-baseline shrink-0">
                                <span className="text-xl sm:text-2xl font-black tracking-tight text-sky-700 dark:text-sky-300 leading-none">
                                    【{nextEvent.type} {nextEvent.timeStr}】
                                </span>
                                <span className="text-xs sm:text-sm font-bold text-sky-700 dark:text-sky-300 ml-0.5">
                                    まで
                                </span>
                            </div>
                            <span className="text-xl sm:text-2xl font-black tracking-tighter text-sky-700 dark:text-sky-300 leading-none shrink-0">
                                {remainingText}
                            </span>
                        </>
                    ) : (
                        <div className="text-sm sm:text-base font-bold text-sky-700 dark:text-sky-300 leading-tight">
                            本日の満干潮スケジュール完了
                        </div>
                    )}
                </div>

                {lunarInfo && (
                    <div className="text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-400 text-left pl-2.5 leading-tight pt-1 truncate">
                        {lunarInfo.text}
                    </div>
                )}
            </div>

            {/* 一番右端：マスいっぱいの大きな月イラスト ＋ 一番下スレスレの和名・月齢1行表示 */}
            {moonInfo && (
                <div className="flex flex-col items-center justify-between self-stretch shrink-0 min-w-[68px] pl-2 ml-1 border-l border-sky-300/60 dark:border-slate-700/80 select-none">
                    {/* 上部：マスいっぱいの二回り大きい月イラスト */}
                    <div className="flex-1 flex items-center justify-center py-0.5">
                        <DynamicMoon age={moonAge} size={46} />
                    </div>

                    {/* 最下部スレスレ：和名 ＋ 月齢（1行まとめ） */}
                    <div className="flex items-center justify-center gap-1 pt-0.5 leading-none">
                        {moonInfo.isPeak ? (
                            <span className="text-[10px] font-black leading-none px-1 py-0.5 rounded bg-amber-200/90 text-amber-900 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 shadow-2xs whitespace-nowrap">
                                {moonInfo.name}
                            </span>
                        ) : (
                            <span className="text-[10px] font-bold leading-none text-sky-800 dark:text-sky-200 whitespace-nowrap">
                                {moonInfo.name}
                            </span>
                        )}
                        <span className="text-[11px] font-black text-sky-800 dark:text-sky-200 tracking-tight leading-none">
                            {moonAge}
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
};
window.ResetButton = ResetButton;
window.SeatInput = SeatInput;
window.CounterCardTap = CounterCardTap;
window.CounterCardSlide = CounterCardSlide;
window.CounterKeypadCard = CounterKeypadCard;
window.TideAlertBanner = TideAlertBanner;
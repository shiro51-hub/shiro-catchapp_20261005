// ==========================================
// app.js : メイン司令塔・画面遷移・全体レンダリング（上段3ボタン並び順・ナイトモードブルー統一・2行高さ統一版）
// ==========================================

// 画像キャプチャ用のライブラリを動的に読み込む機能

const loadHtml2Canvas = () => {
    return new Promise((resolve, reject) => {
        if (window.html2canvas) {
            resolve(window.html2canvas);
            return;
        }
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
        script.onload = () => resolve(window.html2canvas);
        script.onerror = () => reject(new Error('画像の生成に必要なツールの読み込みに失敗しました'));
        document.head.appendChild(script);
    });
};

const IconCamera = ({ className = "w-4 h-4 mr-1 shrink-0" }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
);

// 検索ワードを安全に分割し、一致した部分のみ色付けする軽量パーツ（「〇〇さん」入力対応版）
const HighlightText = ({ text = '', query = '' }) => {
    if (!query || !query.trim() || !text) return <>{text}</>;

    let raw = query.trim();
    if (raw.endsWith('さん') && raw.length > 2) {
        raw = raw.slice(0, -2).trim();
    }
    if (!raw) return <>{text}</>;

    const safeQuery = raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${safeQuery})`, 'gi');
    const parts = String(text).split(regex);

    return (
        <>
            {parts.map((part, i) =>
                regex.test(part) ? (
                    <mark
                        key={i}
                        className="bg-yellow-300 text-slate-900 dark:bg-amber-400 dark:text-slate-950 font-black px-1 py-0.5 rounded shadow-xs"
                    >
                        {part}
                    </mark>
                ) : (
                    part
                )
            )}
        </>
    );
};

// 船番号・船名の表示ラベル整形ヘルパー（数字なら「〇〇号船」、文字ならそのまま「智丸」など）
const formatBoatDisplayLabel = (boatVal, fallbackIdx = 0) => {
    const cleaned = String(boatVal || '').trim();
    if (!cleaned) return `別船${fallbackIdx + 1}`;
    if (/^\d+$/.test(cleaned)) return `${cleaned}号船`;
    return cleaned;
};

// メモテキストから別船データを抽出する共通パーサー（【31号船】【智丸】【別船1】すべて対応・最大4隻分）
const parseOtherBoatsFromMemo = (text) => {
    const emptySlot = () => ({ boatNo: '', min: '', max: '', top: '' });
    if (!text) return [emptySlot(), emptySlot(), emptySlot(), emptySlot()];

    const lines = text.split('\n');
    const extracted = [];

    lines.forEach(line => {
        const m = line.match(/^【([^】]+?)】\s*釣果:\s*(\d*)\s*〜\s*(\d*)[^\n]*?(?:竿頭:\s*([^\n]*?)(?:さん|様)?)?$/);
        if (m) {
            let rawHead = (m[1] || '').trim();
            if (rawHead === 'ポイント履歴') return;

            let boatLabel = '';
            if (/^別船\d+$/.test(rawHead)) {
                boatLabel = '';
            } else if (/^\d+号船$/.test(rawHead)) {
                boatLabel = rawHead.replace(/号船$/, '');
            } else {
                boatLabel = rawHead;
            }

            const minVal = m[2] || '';
            const maxVal = m[3] || '';
            const topVal = (m[4] || '').trim();
            if (boatLabel || minVal || maxVal || topVal) {
                extracted.push({ boatNo: boatLabel, min: minVal, max: maxVal, top: topVal });
            }
        }
    });

    while (extracted.length < 4) {
        extracted.push(emptySlot());
    }
    return extracted.slice(0, 4);
};

// 共通ヘルパー：自船（32号船）＋別船（最大4隻）の合算釣果（最小〜最大）と全体竿頭を算出する
const computeCombinedCatchStats = (record) => {
    const visibleCounts = [...(record.port || []), ...(record.starboard || [])]
        .filter(s => s && s.isVisible !== false && s.count !== '' && !isNaN(parseInt(s.count, 10)))
        .map(s => parseInt(s.count, 10));

    const ownMin = visibleCounts.length > 0
        ? Math.min(...visibleCounts)
        : ((record.min === '' || record.min === undefined || record.min === null) ? 0 : parseInt(record.min, 10));
    const ownMax = visibleCounts.length > 0
        ? Math.max(...visibleCounts)
        : ((record.max === '' || record.max === undefined || record.max === null) ? 0 : parseInt(record.max, 10));
    const ownTopName = (record.topAnglerName || '').trim();

    let overallMin = ownMin;
    let overallMax = ownMax;
    let overallTopNameForAi = ownTopName;
    let overallTopNameWithBoat = ownTopName ? `${ownTopName}（32号船）` : (ownMax > 0 ? '32号船' : '');
    let hasOtherBoats = false;
    const allCounts = [...visibleCounts];

    const boats = parseOtherBoatsFromMemo(record.detailedMemo || '');
    boats.forEach((b, idx) => {
        const bMin = b.min !== '' ? parseInt(b.min, 10) : NaN;
        const bMax = b.max !== '' ? parseInt(b.max, 10) : NaN;
        const bName = (b.top || '').trim();
        const boatTag = formatBoatDisplayLabel(b.boatNo, idx);
        const displayWithBoat = bName ? `${bName}（${boatTag}）` : boatTag;

        if (!isNaN(bMin) || !isNaN(bMax)) {
            hasOtherBoats = true;
        }
        if (!isNaN(bMin)) {
            overallMin = Math.min(overallMin, bMin);
        }
        if (!isNaN(bMax)) {
            allCounts.push(bMax);
            if (bMax > overallMax) {
                overallMax = bMax;
                overallTopNameForAi = bName || boatTag;
                overallTopNameWithBoat = displayWithBoat;
            } else if (bMax === overallMax && bMax > 0) {
                if (bName) {
                    if (!overallTopNameForAi) {
                        overallTopNameForAi = bName;
                    } else if (!overallTopNameForAi.includes(bName)) {
                        overallTopNameForAi = `${overallTopNameForAi}・${bName}`;
                    }
                }
                if (!overallTopNameWithBoat) {
                    overallTopNameWithBoat = displayWithBoat;
                } else if (!overallTopNameWithBoat.includes(displayWithBoat)) {
                    overallTopNameWithBoat = `${overallTopNameWithBoat}・${displayWithBoat}`;
                }
            }
        }
    });

    return {
        ownMin,
        ownMax,
        ownTopName,
        overallMin,
        overallMax,
        overallTopName: overallTopNameForAi,
        overallTopNameWithBoat,
        hasOtherBoats,
        allCounts
    };
};

// 船長メモの2行目サマリーテキスト生成ヘルパー（別船・写真・文字数）
const getMemoSubLabel = (memoText) => {
    if (!memoText || !memoText.trim()) return '';
    const boats = parseOtherBoatsFromMemo(memoText);
    const hasBoats = boats.some(b => b.boatNo !== '' || b.min !== '' || b.max !== '' || b.top !== '');
    const photoMatches = memoText.match(/https:\/\/lh3\.googleusercontent\.com\/d\/[a-zA-Z0-9_-]+/g) || [];
    const photoCount = photoMatches.length;

    const tags = [];
    if (hasBoats) tags.push('別船あり');
    if (photoCount > 0) tags.push(`写真${photoCount}枚`);
    if (tags.length > 0) return tags.join('・');
    return `${memoText.trim().length}文字`;
};

// AIカルテの2行目サマリーテキスト生成ヘルパー（釣況難易度の短縮表示）
const getAnalysisSubLabel = (analysisResult) => {
    if (!analysisResult) return '';
    const raw = String(analysisResult.difficulty || '').trim();
    if (!raw) return 'カルテ表示';
    const firstChunk = raw.split(/[。、\n（(：:]/)[0].trim();
    if (!firstChunk) return 'カルテ表示';
    return firstChunk.length > 9 ? `${firstChunk.slice(0, 8)}…` : firstChunk;
};

// デジタル釣果ボードモーダル
function ShareImageModal({ record, onClose, setToastMessage }) {
    const [isAnonymous, setIsAnonymous] = React.useState(false);
    const [isGenerating, setIsGenerating] = React.useState(false);
    const [cardTheme, setCardTheme] = React.useState('dark');
    const cardRef = React.useRef(null);

    React.useEffect(() => {
        loadHtml2Canvas();
    }, []);

    if (!record) return null;

    const stats = getTopAnglerDetails(record.port || [], record.starboard || []);
    const unit = getUnit(record.targetFish);
    const pSeats = (record.port || []).filter(s => s && s.isVisible !== false);
    const sSeats = (record.starboard || []).filter(s => s && s.isVisible !== false);

    const maxSeatCount = Math.max(pSeats.length, sSeats.length);
    const isCrowded = maxSeatCount >= 8;

    const isDark = cardTheme === 'dark';
    const bgClass = isDark ? 'bg-slate-900 border-slate-950' : 'bg-gradient-to-br from-sky-600 to-blue-800 border-blue-950';
    const textClass = isDark ? 'text-slate-100' : 'text-white';
    const canvasBg = isDark ? '#0f172a' : '#0369a1';

    const topCount = stats.topNames ? stats.topNames.length : (record.topAnglerName ? 1 : 0);

    const handleDownload = async () => {
        setIsGenerating(true);
        setToastMessage('ボードを作成しています...');
        try {
            const html2canvas = await loadHtml2Canvas();
            const canvas = await html2canvas(cardRef.current, {
                scale: 3,
                backgroundColor: canvasBg,
                useCORS: true,
                logging: false,
                scrollY: 0,
                scrollX: 0
            });
            const imgData = canvas.toDataURL('image/png');
            
            const link = document.createElement('a');
            const safeDate = (record.date || '').replace(/-/g, '');
            const safeTarget = record.targetFish || '釣果';
            link.download = '山下丸_' + safeDate + '_' + safeTarget + '.png';
            link.href = imgData;
            link.click();
            
            setToastMessage('釣果ボードを保存しました！\n写真アプリからSNSに投稿できます。');
        } catch (e) {
            console.error(e);
            setToastMessage('画像の作成に失敗しました。電波の良い場所でお試しください。');
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm animate-[fadeIn_0.15s_ease-out]">
            <div className="flex-1 w-full overflow-y-auto pb-[240px] pt-6 px-3 flex justify-center items-start no-scrollbar">
                <div 
                    ref={cardRef} 
                    className={`${bgClass} ${textClass} relative flex flex-col border-2 border-slate-700 dark:border-slate-600 shadow-2xl rounded-xl overflow-hidden transition-all duration-300`} 
                    style={{ width: '100%', maxWidth: '420px', minWidth: '330px', boxSizing: 'border-box' }}
                >
                    <div className="p-4 pb-5 flex flex-col gap-3 relative z-10">
                        <div className={`flex justify-between items-center border-b pb-2.5 ${isDark ? 'border-slate-700/80' : 'border-blue-400/40'}`}>
                            <div className="flex flex-col items-center">
                                <img 
                                    src="./text_logo.png" 
                                    onError={(e) => { e.target.style.display='none'; }} 
                                    className="h-8 sm:h-9 object-contain" 
                                    alt="yamashitamaru" 
                                />
                                <div className={`text-xs sm:text-sm font-bold tracking-wider -mt-0.5 text-center ${isDark ? 'text-sky-300' : 'text-sky-100'}`} style={{ lineHeight: 1.4, paddingBottom: '2px' }}>
                                    {(record.date || '').replace(/-/g, '.')} {getDayOfWeek(record.date)}
                                </div>
                            </div>
                            <div className="text-right pb-1">
                                <span className="text-xl sm:text-2xl font-black tracking-tight text-white inline-block" style={{ lineHeight: 1.5, paddingBottom: '3px' }}>
                                    {record.targetFish || ''}
                                </span>
                            </div>
                        </div>

                        <div className={`rounded-lg px-3.5 pt-2.5 pb-3.5 border shadow-sm flex flex-col gap-2.5 ${isDark ? 'bg-slate-800/85 border-slate-600/80' : 'bg-black/20 border-white/20'}`}>
                            {topCount <= 2 ? (
                                <div className="flex justify-between items-end gap-2">
                                    <div className="flex flex-col items-start shrink-0">
                                        <span className={`text-[11px] sm:text-xs font-bold tracking-wider ${isDark ? 'text-slate-400' : 'text-sky-200'}`}>
                                            釣果
                                        </span>
                                        <div className="flex items-baseline gap-1 mt-0.5" style={{ lineHeight: 1.4 }}>
                                            <span className="text-2xl sm:text-3xl font-black text-white drop-shadow-sm inline-block" style={{ paddingBottom: '2px' }}>
                                                {stats.min}<span className="text-lg sm:text-xl mx-0.5 opacity-75">〜</span>{stats.max}
                                            </span>
                                            <span className="text-xs sm:text-sm font-bold text-slate-200">{unit}</span>
                                        </div>
                                    </div>

                                    <div className="flex flex-col items-end text-right flex-1 min-w-0 pl-2">
                                        <span className={`text-[11px] sm:text-xs font-bold tracking-wider flex items-center ${isDark ? 'text-slate-400' : 'text-sky-200'}`}>
                                            <span className="mr-0.5 text-xs">👑</span>竿頭
                                        </span>
                                        <div className="mt-0.5 w-full flex justify-end items-baseline">
                                            {isAnonymous ? (
                                                <span className="text-lg sm:text-xl font-black text-white inline-block" style={{ lineHeight: 1.5, paddingBottom: '3px' }}>非公開</span>
                                            ) : topCount === 0 ? (
                                                <span className={`text-lg font-black ${isDark ? 'text-slate-500' : 'text-white/60'}`}>-</span>
                                            ) : (
                                                <div className="flex items-baseline justify-end max-w-full">
                                                    <span 
                                                        className={`${topCount === 1 ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'} font-black text-white truncate drop-shadow-sm inline-block`} 
                                                        style={{ lineHeight: 1.5, paddingBottom: '4px' }}
                                                    >
                                                        {stats.topNames.join('・')}
                                                    </span>
                                                    <span className={`text-[11px] sm:text-xs font-bold ml-1 shrink-0 ${isDark ? 'text-slate-300' : 'text-sky-200'}`} style={{ paddingBottom: '4px' }}>
                                                        さん
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex flex-col gap-2">
                                    <div className="flex justify-between items-baseline">
                                        <span className={`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-sky-200'}`}>釣果</span>
                                        <div className="flex items-baseline gap-1" style={{ lineHeight: 1.4 }}>
                                            <span className="text-2xl sm:text-3xl font-black text-white drop-shadow-sm inline-block" style={{ paddingBottom: '2px' }}>
                                                {stats.min}<span className="text-lg sm:text-xl mx-0.5 opacity-75">〜</span>{stats.max}
                                            </span>
                                            <span className="text-xs sm:text-sm font-bold text-slate-200">{unit}</span>
                                        </div>
                                    </div>
                                    <div className="flex flex-col pt-0.5">
                                        <span className={`text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-sky-200'} mb-1`}>
                                            👑 竿頭 ({topCount}名)
                                        </span>
                                        <div className="flex flex-wrap items-baseline gap-1">
                                            {isAnonymous ? (
                                                <span className="text-sm font-black text-white inline-block" style={{ lineHeight: 1.5, paddingBottom: '3px' }}>非公開</span>
                                            ) : (
                                                <div className="flex flex-wrap items-baseline gap-x-1">
                                                    <span className="text-sm sm:text-base font-black text-white drop-shadow-sm inline-block" style={{ lineHeight: 1.5, paddingBottom: '4px' }}>
                                                        {stats.topNames.join('・')}
                                                    </span>
                                                    <span className={`text-[11px] sm:text-xs font-bold ml-0.5 shrink-0 ${isDark ? 'text-slate-300' : 'text-sky-200'}`} style={{ paddingBottom: '4px' }}>
                                                        さん
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="grid grid-cols-2 pt-2.5 border-t border-white/10 text-center font-bold text-sm sm:text-base items-center" style={{ minHeight: '34px' }}>
                                <div className={`truncate pr-2 border-r border-white/10 ${isDark ? 'text-slate-300' : 'text-white'}`} style={{ paddingBottom: '2px' }}>
                                    <span className="text-xs opacity-75 mr-1 font-normal">型:</span>
                                    <span className="font-black text-white text-base sm:text-lg inline-block">{(record.sizeMin || record.sizeMax) ? `${record.sizeMin || '?'}〜${record.sizeMax || '?'}` : '-'}</span>
                                    <span className="text-xs opacity-75 ml-1 font-normal">cm</span>
                                </div>
                                <div className={`truncate pl-2 ${isDark ? 'text-slate-300' : 'text-sky-100'}`} style={{ paddingBottom: '2px' }}>
                                    <span className="text-xs opacity-75 mr-1 font-normal">一人平均:</span>
                                    <span className="font-black text-white text-base sm:text-lg inline-block">{record.avg || 0}</span>
                                    <span className="text-xs opacity-75 ml-1 font-normal">{unit}</span>
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-2 w-full">
                            <div className={`flex-1 rounded-lg ${isCrowded ? 'p-1.5' : 'p-2.5'} border backdrop-blur-sm ${isDark ? 'bg-slate-800/60 border-slate-600/80' : 'bg-black/15 border-white/20'}`}>
                                <div className={`font-black tracking-widest border-b pb-1 mb-2 text-center text-xs ${isDark ? 'text-red-400 border-red-900/50' : 'text-pink-300 border-pink-300/30'}`} style={{ lineHeight: 1.5, paddingBottom: '3px' }}>左舷</div>
                                <div className={isCrowded ? 'space-y-1.5' : 'space-y-2'}>
                                    {pSeats.map((s, i) => {
                                        const c = parseInt(s.count) || 0;
                                        const isTop = c === stats.max && c > 0;
                                        const isAvg = c >= stats.avg && c > 0 && !isTop;
                                        
                                        let textColor = isDark ? 'text-slate-400' : 'text-sky-100';
                                        if (isTop) textColor = isDark ? 'text-amber-400 font-black' : 'text-yellow-300 font-black';
                                        else if (isAvg) textColor = 'text-white font-bold';

                                        return (
                                            <div key={`p-${i}`} className={`flex justify-between items-center ${isCrowded ? 'text-xs' : 'text-sm'} border-b last:border-0 ${textColor} ${isDark ? 'border-slate-700/30' : 'border-white/10'}`} style={{ minHeight: '32px', paddingBottom: '6px', paddingTop: '3px' }}>
                                                <div className="truncate pr-1 flex-1 flex items-baseline">
                                                    <span className="opacity-50 mr-1 text-[11px] shrink-0">{s.id}.</span>
                                                    <span className="truncate inline-block" style={{ lineHeight: 1.7, paddingBottom: '4px' }}>
                                                        {isAnonymous ? `座席${s.id}` : (s.name || '-')}
                                                    </span>
                                                </div>
                                                <div className="font-black flex items-center justify-end shrink-0 min-w-[32px] gap-1">
                                                    {isTop && <span className="text-xs mr-0.5">👑</span>}
                                                    <span className="inline-block" style={{ lineHeight: 1.5, paddingBottom: '2px' }}>{c}</span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                            <div className={`flex-1 rounded-lg ${isCrowded ? 'p-1.5' : 'p-2.5'} border backdrop-blur-sm ${isDark ? 'bg-slate-800/60 border-slate-600/80' : 'bg-black/15 border-white/20'}`}>
                                <div className={`font-black tracking-widest border-b pb-1 mb-2 text-center text-xs ${isDark ? 'text-emerald-400 border-emerald-900/50' : 'text-emerald-300 border-emerald-300/30'}`} style={{ lineHeight: 1.5, paddingBottom: '3px' }}>右舷</div>
                                <div className={isCrowded ? 'space-y-1.5' : 'space-y-2'}>
                                    {sSeats.map((s, i) => {
                                        const c = parseInt(s.count) || 0;
                                        const isTop = c === stats.max && c > 0;
                                        const isAvg = c >= stats.avg && c > 0 && !isTop;

                                        let textColor = isDark ? 'text-slate-400' : 'text-sky-100';
                                        if (isTop) textColor = isDark ? 'text-amber-400 font-black' : 'text-yellow-300 font-black';
                                        else if (isAvg) textColor = 'text-white font-bold';

                                        return (
                                            <div key={`s-${i}`} className={`flex justify-between items-center ${isCrowded ? 'text-xs' : 'text-sm'} border-b last:border-0 ${textColor} ${isDark ? 'border-slate-700/30' : 'border-white/10'}`} style={{ minHeight: '32px', paddingBottom: '6px', paddingTop: '3px' }}>
                                                <div className="truncate pr-1 flex-1 flex items-baseline">
                                                    <span className="opacity-50 mr-1 text-[11px] shrink-0">{s.id}.</span>
                                                    <span className="truncate inline-block" style={{ lineHeight: 1.7, paddingBottom: '4px' }}>
                                                        {isAnonymous ? `座席${s.id}` : (s.name || '-')}
                                                    </span>
                                                </div>
                                                <div className="font-black flex items-center justify-end shrink-0 min-w-[32px] gap-1">
                                                    {isTop && <span className="text-xs mr-0.5">👑</span>}
                                                    <span className="inline-block" style={{ lineHeight: 1.5, paddingBottom: '2px' }}>{c}</span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="w-full max-w-md bg-white dark:bg-slate-800 rounded-t-2xl p-3.5 flex flex-col gap-2 absolute bottom-0 z-10 shadow-[0_-10px_20px_rgba(0,0,0,0.3)]">
                <div className="flex justify-between items-center mb-0.5">
                    <span className="font-black text-gray-800 dark:text-slate-100 text-base">釣果ボードを作成</span>
                    <button onClick={onClose} className="w-7 h-7 bg-gray-200 dark:bg-slate-700 rounded-full flex items-center justify-center text-gray-600 dark:text-slate-300 font-bold hover:bg-gray-300 text-xs">✕</button>
                </div>
                
                <div className="flex gap-2 p-1 bg-gray-100 dark:bg-slate-700/50 rounded-xl">
                    <button 
                        onClick={() => setCardTheme('dark')} 
                        className={`flex-1 py-1.5 text-xs font-black rounded-lg transition-all ${cardTheme === 'dark' ? 'bg-slate-800 shadow text-amber-400' : 'text-gray-500 dark:text-slate-400 active:bg-gray-200'}`}
                    >
                        🌙 ナイト
                    </button>
                    <button 
                        onClick={() => setCardTheme('light')} 
                        className={`flex-1 py-1.5 text-xs font-black rounded-lg transition-all ${cardTheme === 'light' ? 'bg-sky-600 shadow text-white' : 'text-gray-500 dark:text-slate-400 active:bg-gray-200'}`}
                    >
                        🌊 マリン
                    </button>
                </div>

                <label className="flex items-center justify-between p-2 px-3 bg-gray-100 dark:bg-slate-700/50 rounded-xl cursor-pointer active:scale-[0.98] transition-transform">
                    <span className="text-xs font-bold text-gray-700 dark:text-slate-200">
                        お名前を隠す（匿名化）
                    </span>
                    <input type="checkbox" className="w-4 h-4 text-sky-500 rounded border-gray-300" checked={isAnonymous} onChange={(e) => setIsAnonymous(e.target.checked)} />
                </label>

                <button 
                    onClick={handleDownload}
                    disabled={isGenerating}
                    className="w-full bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 active:from-sky-600 active:to-blue-700 text-white font-black py-3 rounded-xl text-xs sm:text-sm shadow-lg active:scale-95 transition-all flex justify-center items-center gap-1.5 mt-0.5"
                >
                    {isGenerating ? (
                        <><span className="animate-spin text-base leading-none mb-0.5">↻</span> キャプチャ中...</>
                    ) : (
                        <><IconCamera className="w-4 h-4" /> この画像をスマホに保存</>
                    )}
                </button>
            </div>
        </div>
    );
}

// 船長メモモーダル（31・27・25・智丸 4隻入力対応 ＆ 記録あり左寄せ・開閉ボタン拡大版）
function MemoModalWithTags({ showMemoModal, setShowMemoModal, tempMemo, setTempMemo, onAutoSave, targetFish }) {
    if (!showMemoModal) return null;

    const textareaRef = React.useRef(null);
    const fileInputRef = React.useRef(null);
    const [history, setHistory] = React.useState([tempMemo || '']);
    const [isUploading, setIsUploading] = React.useState(false);
    const [uploadProgress, setUploadProgress] = React.useState('');
    const [uploadError, setUploadError] = React.useState('');
    const [previewImageUrl, setPreviewImageUrl] = React.useState(null);
    const [isOtherBoatsOpen, setIsOtherBoatsOpen] = React.useState(false);

    const catchUnit = typeof getUnit === 'function' ? getUnit(targetFish) : '匹';

    const parsePointLog = (text) => {
        if (!text) return '';
        const m = text.match(/【ポイント履歴】\s*([^\n]+)/);
        return m ? m[1].trim() : '';
    };

    const [boatsList, setBoatsList] = React.useState(() => parseOtherBoatsFromMemo(tempMemo));
    const [showBoat3, setShowBoat3] = React.useState(() => {
        const parsed = parseOtherBoatsFromMemo(tempMemo);
        const b3 = parsed[2] || {};
        const b4 = parsed[3] || {};
        return (b3.boatNo !== '' || b3.min !== '' || b3.max !== '' || b3.top !== '') ||
               (b4.boatNo !== '' || b4.min !== '' || b4.max !== '' || b4.top !== '');
    });
    const [showBoat4, setShowBoat4] = React.useState(() => {
        const parsed = parseOtherBoatsFromMemo(tempMemo);
        const b4 = parsed[3] || {};
        return b4.boatNo !== '' || b4.min !== '' || b4.max !== '' || b4.top !== '';
    });
    const [pointLogText, setPointLogText] = React.useState(() => parsePointLog(tempMemo));
    const [isPointLogOpen, setIsPointLogOpen] = React.useState(false);

    const updateTextAndSave = (nextText, recordHistory = true) => {
        setTempMemo(nextText);
        if (recordHistory) {
            setHistory(prev => {
                const next = [...prev, nextText];
                return next.slice(-20);
            });
        }
        if (typeof onAutoSave === 'function') {
            onAutoSave(nextText);
        }
    };

    const syncSpecialFieldsToMemo = (newBoatsList, newPointLog) => {
        let baseText = (tempMemo || '')
            .split('\n')
            .filter(line => {
                if (/^【[^】]+?】\s*釣果:/.test(line)) return false;
                if (/^【ポイント履歴】/.test(line)) return false;
                return true;
            })
            .join('\n')
            .trim();

        let headerLines = [];
        newBoatsList.forEach((b, idx) => {
            if (b.boatNo !== '' || b.min !== '' || b.max !== '' || b.top !== '') {
                const label = `【${formatBoatDisplayLabel(b.boatNo, idx)}】`;
                headerLines.push(`${label} 釣果: ${b.min}〜${b.max} 竿頭: ${b.top}`);
            }
        });

        if (newPointLog && newPointLog.trim() !== '') {
            headerLines.push(`【ポイント履歴】 ${newPointLog.trim()}`);
        }

        let newMemo = baseText;
        if (headerLines.length > 0) {
            newMemo = baseText ? `${baseText}\n\n${headerLines.join('\n')}` : headerLines.join('\n');
        }

        updateTextAndSave(newMemo, false);
    };

    const handleBoatFieldChange = (idx, field, val) => {
        let cleanedVal = val;
        if (field === 'boatNo') {
            cleanedVal = String(val).replace(/[【】]/g, '').slice(0, 6);
        } else if (field === 'min' || field === 'max') {
            cleanedVal = String(val).replace(/[^0-9]/g, '').slice(0, 3);
        }
        const nextList = boatsList.map((item, i) => (i === idx ? { ...item, [field]: cleanedVal } : item));
        setBoatsList(nextList);
        syncSpecialFieldsToMemo(nextList, pointLogText);
    };

    const handlePointLogChange = (val) => {
        setPointLogText(val);
        syncSpecialFieldsToMemo(boatsList, val);
    };

    const extractImageUrls = (text) => {
        if (!text) return [];
        const regex = /https:\/\/lh3\.googleusercontent\.com\/d\/[a-zA-Z0-9_-]+/g;
        return text.match(regex) || [];
    };

    const imageUrls = extractImageUrls(tempMemo);

    const resizeImage = (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = (e) => {
                const img = new Image();
                img.src = e.target.result;
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const maxDim = 1200;
                    let width = img.width;
                    let height = img.height;

                    if (width > height && width > maxDim) {
                        height = Math.round((height * maxDim) / width);
                        width = maxDim;
                    } else if (height > maxDim) {
                        width = Math.round((width * maxDim) / height);
                        height = maxDim;
                    }

                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);
                    resolve(canvas.toDataURL('image/jpeg', 0.8));
                };
                img.onerror = reject;
            };
            reader.onerror = reject;
        });
    };

    const handleFileChange = async (e) => {
        const fileList = e.target.files;
        if (!fileList || fileList.length === 0) return;

        const files = Array.from(fileList);
        const fallbackGasUrl = typeof DEFAULT_GAS_BACKUP_URL !== 'undefined' ? DEFAULT_GAS_BACKUP_URL : 'https://script.google.com/macros/s/AKfycbxcGJnU-tnqqQVrVS0PiLSDpeQttW9kkKjQ1VBoQZx7VDva35-Yw9Hh2qf5hWvQUXe6/exec';
        const endpoint = localStorage.getItem('fishing_gas_backup_url') || localStorage.getItem('fishing_gas_url') || fallbackGasUrl;
        if (!endpoint || !endpoint.trim()) {
            setUploadError('受取URLが未設定です。設定画面の「システム」でGASのURLを登録してください。');
            return;
        }

        setIsUploading(true);
        setUploadError('');

        let currentText = tempMemo || '';
        let successCount = 0;
        let failCount = 0;

        for (let i = 0; i < files.length; i++) {
            setUploadProgress(`${i + 1}/${files.length}枚`);
            const file = files[i];

            try {
                const base64Data = await resizeImage(file);
                const payload = {
                    action: 'uploadImage',
                    fileName: `memo_${Date.now()}_${i + 1}.jpg`,
                    contentType: 'image/jpeg',
                    base64: base64Data
                };

                const response = await fetch(endpoint.trim(), {
                    method: 'POST',
                    body: JSON.stringify(payload)
                });

                const resJson = await response.json();
                if (resJson.status === 'success' && resJson.url) {
                    currentText = currentText.trim()
                        ? `${currentText.trim()}\n📷 写真: ${resJson.url}`
                        : `📷 写真: ${resJson.url}`;
                    updateTextAndSave(currentText);
                    successCount++;
                } else {
                    failCount++;
                }
            } catch (err) {
                console.error(err);
                failCount++;
            }
        }

        setIsUploading(false);
        setUploadProgress('');
        if (fileInputRef.current) fileInputRef.current.value = '';

        if (failCount > 0) {
            setUploadError(`${successCount}枚保存完了（${failCount}枚は通信エラー等で失敗しました）`);
        } else if (typeof navigator !== 'undefined' && navigator.vibrate) {
            navigator.vibrate(30);
        }
    };

    const handleRemoveImage = (targetUrl) => {
        if (!window.confirm('この写真をメモから解除しますか？\n（Googleドライブ内の写真本体は削除されません）')) return;
        const lines = (tempMemo || '').split('\n');
        const filteredLines = lines.filter(line => !line.includes(targetUrl));
        updateTextAndSave(filteredLines.join('\n').trim());
    };

    const handleClose = () => {
        if (typeof onAutoSave === 'function') {
            onAutoSave(tempMemo);
        }
        setShowMemoModal(false);
    };

    const hasOtherBoatData = boatsList.some(b => b.boatNo !== '' || b.min !== '' || b.max !== '' || b.top !== '');
    const visibleIndices = showBoat4 ? [0, 1, 2, 3] : showBoat3 ? [0, 1, 2] : [0, 1];

    return (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 backdrop-blur-sm p-2 sm:p-4 animate-[fadeIn_0.15s_ease-out]">
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-700 w-full max-w-lg flex flex-col h-[90dvh] max-h-[760px] overflow-hidden">
                <div className="p-3 border-b border-gray-100 dark:border-slate-700 flex justify-between items-center bg-gray-50/80 dark:bg-slate-900/50 shrink-0">
                    <div className="flex items-center gap-2">
                        <span className="text-xl leading-none">📝</span>
                        <h3 className="font-black text-gray-800 dark:text-slate-100 text-base sm:text-lg tracking-wide">船長メモ・別船釣況</h3>
                    </div>
                    <button 
                        type="button"
                        onClick={handleClose}
                        className="w-8 h-8 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 rounded-full flex items-center justify-center text-slate-800 dark:text-slate-100 font-black text-base sm:text-lg active:scale-90 transition-transform shadow-xs"
                        aria-label="保存して閉じる"
                    >
                        ✕
                    </button>
                </div>

                <input
                    type="file"
                    accept="image/*"
                    multiple
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                />

                <div className="p-2.5 mx-3 mt-2 rounded-xl border border-sky-200 dark:border-slate-700 bg-sky-50/40 dark:bg-slate-900/40 shrink-0">
                    {imageUrls.length === 0 ? (
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                <span>📷</span>
                                <span>添付写真なし</span>
                            </span>
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={isUploading}
                                className={`py-1.5 px-3 rounded-lg text-xs font-black shadow-2xs flex items-center gap-1.5 transition-all select-none active:scale-95 ${
                                    isUploading
                                        ? 'bg-gray-300 text-gray-500 cursor-wait'
                                        : 'bg-sky-600 hover:bg-sky-700 text-white'
                                }`}
                            >
                                <span>{isUploading ? '⏳' : '＋'}</span>
                                <span>{isUploading ? `送信中 (${uploadProgress})...` : '写真を追加'}</span>
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-1.5">
                            <div className="flex justify-between items-center px-0.5">
                                <span className="text-[11px] font-bold text-sky-800 dark:text-sky-300">
                                    📷 添付写真（{imageUrls.length}枚）
                                </span>
                                <span className="text-[10px] text-slate-400 dark:text-slate-500">
                                    タップで拡大 / ✕で解除
                                </span>
                            </div>
                            <div className="flex gap-2 overflow-x-auto pb-1 items-center no-scrollbar">
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={isUploading}
                                    className="w-14 h-14 shrink-0 rounded-lg border-2 border-dashed border-sky-300 dark:border-slate-600 hover:bg-sky-100/60 dark:hover:bg-slate-800 flex flex-col items-center justify-center gap-0.5 text-sky-700 dark:text-sky-300 active:scale-95 transition-all"
                                >
                                    <span className="text-base leading-none">{isUploading ? '⏳' : '＋'}</span>
                                    <span className="text-[9px] font-black">{isUploading ? '読込' : '追加'}</span>
                                </button>

                                {imageUrls.map((url, idx) => (
                                    <div key={idx} className="relative w-14 h-14 shrink-0 rounded-lg overflow-hidden border border-slate-300 dark:border-slate-600 shadow-2xs bg-black group">
                                        <img 
                                            src={url} 
                                            alt={`memo_photo_${idx}`} 
                                            onClick={() => setPreviewImageUrl(url)}
                                            className="w-full h-full object-cover cursor-pointer hover:opacity-90 active:opacity-80 transition-opacity"
                                        />
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleRemoveImage(url);
                                            }}
                                            title="この写真を解除"
                                            className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 hover:bg-black/90 text-white flex items-center justify-center text-[9px] font-black shadow-sm active:scale-90 transition-all select-none"
                                        >
                                            ✕
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {uploadError && (
                    <div className="mx-3 mt-2 p-2 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-700 shrink-0">
                        ⚠️ {uploadError}
                    </div>
                )}

                {/* 1. 別船の釣果アコーディオン（タイトル横に記録あり配置・右端開閉ボタン拡大・最大4隻対応） */}
                <div className="mx-3 mt-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50/90 dark:bg-slate-900/70 shrink-0 overflow-hidden">
                    <button
                        type="button"
                        onClick={() => setIsOtherBoatsOpen(prev => !prev)}
                        className="w-full pl-3 pr-2 py-2 flex justify-between items-center text-sm sm:text-base font-black text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors select-none"
                    >
                        <div className="flex items-center gap-2.5 min-w-0">
                            <div className="flex items-center gap-1.5 shrink-0">
                                <span className="text-base">🚢</span>
                                <span className="whitespace-nowrap">別船の釣果</span>
                            </div>
                            {hasOtherBoatData && (
                                <span className="text-emerald-700 dark:text-emerald-400 text-xs sm:text-sm font-black whitespace-nowrap">
                                    ✓ 記録あり
                                </span>
                            )}
                        </div>

                        <span className="px-3.5 py-2 rounded-xl bg-slate-200/80 dark:bg-slate-800 border border-slate-300/80 dark:border-slate-600 text-slate-700 dark:text-slate-200 text-sm sm:text-base font-black whitespace-nowrap shrink-0 ml-2 shadow-2xs active:scale-95 transition-transform">
                            {isOtherBoatsOpen ? '▲ 閉じる' : '▼ 入力'}
                        </span>
                    </button>

                    {isOtherBoatsOpen && (
                        <form autoComplete="off" onSubmit={(e) => e.preventDefault()} className="p-2.5 sm:p-3 border-t border-slate-200 dark:border-slate-700 space-y-2 bg-white dark:bg-slate-800 animate-[fadeIn_0.15s_ease-out]">
                            <datalist id="companion-boat-numbers">
                                <option value="31" />
                                <option value="27" />
                                <option value="25" />
                                <option value="智丸" />
                            </datalist>

                            {visibleIndices.map(idx => {
                                const b = boatsList[idx];
                                const isNumericBoat = b.boatNo !== '' && /^\d+$/.test(b.boatNo.trim());
                                return (
                                    <div key={`boat-row-${idx}`} className="flex items-center gap-1.5 text-xs">
                                        <div className="flex items-center gap-0.5 shrink-0">
                                            <input
                                                type="text"
                                                list="companion-boat-numbers"
                                                autoComplete="new-password"
                                                name={`companion_boat_no_${idx}_${Date.now()}`}
                                                placeholder="船"
                                                value={b.boatNo}
                                                onChange={(e) => handleBoatFieldChange(idx, 'boatNo', e.target.value)}
                                                className="w-12 px-1 py-1 text-center font-black border border-slate-300 dark:border-slate-600 rounded-lg bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-sky-400"
                                            />
                                            {isNumericBoat && (
                                                <span className="font-black text-slate-700 dark:text-slate-200 shrink-0">号船</span>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-0.5 shrink-0">
                                            <input
                                                type="text"
                                                inputMode="numeric"
                                                autoComplete="new-password"
                                                name={`companion_min_${idx}_${Date.now()}`}
                                                placeholder="スソ"
                                                value={b.min}
                                                onChange={(e) => handleBoatFieldChange(idx, 'min', e.target.value)}
                                                className="w-10 px-1 py-1 text-center font-black border border-slate-300 dark:border-slate-600 rounded-lg bg-gray-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-sky-400"
                                            />
                                            <span className="text-slate-400 font-bold">〜</span>
                                            <input
                                                type="text"
                                                inputMode="numeric"
                                                autoComplete="new-password"
                                                name={`companion_max_${idx}_${Date.now()}`}
                                                placeholder="トップ"
                                                value={b.max}
                                                onChange={(e) => handleBoatFieldChange(idx, 'max', e.target.value)}
                                                className="w-11 px-1 py-1 text-center font-black border border-slate-300 dark:border-slate-600 rounded-lg bg-gray-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-sky-400"
                                            />
                                            <span className="text-slate-600 dark:text-slate-300 font-black shrink-0">{catchUnit}</span>
                                        </div>

                                        <div className="flex items-center gap-1 flex-1 min-w-0">
                                            <span className="text-slate-400 font-bold shrink-0">竿頭:</span>
                                            <input
                                                type="text"
                                                autoComplete="new-password"
                                                autoCorrect="off"
                                                spellCheck={false}
                                                name={`companion_top_angler_${idx}_${Date.now()}`}
                                                placeholder="名前"
                                                value={b.top}
                                                onChange={(e) => handleBoatFieldChange(idx, 'top', e.target.value)}
                                                className="w-full min-w-0 px-2 py-1 font-bold border border-slate-300 dark:border-slate-600 rounded-lg bg-gray-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-sky-400"
                                            />
                                        </div>
                                    </div>
                                );
                            })}

                            {!showBoat3 && (
                                <button
                                    type="button"
                                    onClick={() => setShowBoat3(true)}
                                    className="w-full py-1.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-600 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900/50 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300 text-xs font-black flex items-center justify-center gap-1 active:scale-95 transition-all select-none"
                                >
                                    <span>＋ 3隻目を追加（4隻出船時）</span>
                                </button>
                            )}

                            {showBoat3 && !showBoat4 && (
                                <button
                                    type="button"
                                    onClick={() => setShowBoat4(true)}
                                    className="w-full py-1.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-600 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900/50 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300 text-xs font-black flex items-center justify-center gap-1 active:scale-95 transition-all select-none"
                                >
                                    <span>＋ 4隻目を追加（5隻出船時）</span>
                                </button>
                            )}

                            <div className="text-[11px] font-bold text-slate-400 dark:text-slate-500">
                                ※入力した別船の釣果は履歴の合算表示およびAI日報・分析に自動反映されます。
                            </div>
                        </form>
                    )}
                </div>

                {/* 2. 実釣ポイントアコーディオン */}
                <div className="mx-3 mt-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50/90 dark:bg-slate-900/70 shrink-0 overflow-hidden">
                    <button
                        type="button"
                        onClick={() => setIsPointLogOpen(prev => !prev)}
                        className="w-full pl-3 pr-2 py-2 flex justify-between items-center text-sm sm:text-base font-black text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors select-none"
                    >
                        <div className="flex items-center gap-2.5 min-w-0">
                            <div className="flex items-center gap-1.5 shrink-0">
                                <span className="text-base">📍</span>
                                <span className="whitespace-nowrap">実釣ポイント</span>
                            </div>
                            {pointLogText && pointLogText.trim() !== '' && (
                                <span className="text-emerald-700 dark:text-emerald-400 text-xs sm:text-sm font-black whitespace-nowrap">
                                    ✓ 記録あり
                                </span>
                            )}
                        </div>

                        <span className="px-3.5 py-2 rounded-xl bg-slate-200/80 dark:bg-slate-800 border border-slate-300/80 dark:border-slate-600 text-slate-700 dark:text-slate-200 text-sm sm:text-base font-black whitespace-nowrap shrink-0 ml-2 shadow-2xs active:scale-95 transition-transform">
                            {isPointLogOpen ? '▲ 閉じる' : '▼ 入力'}
                        </span>
                    </button>

                    {isPointLogOpen && (
                        <div className="p-3 border-t border-slate-200 dark:border-slate-700 space-y-2 bg-white dark:bg-slate-800 animate-[fadeIn_0.15s_ease-out]">
                            <input
                                type="text"
                                autoComplete="off"
                                placeholder="例：久里浜40m ➔ アシカ島25m ➔ 鴨居沖根周り など"
                                value={pointLogText}
                                onChange={(e) => handlePointLogChange(e.target.value)}
                                className="w-full px-3.5 py-2.5 text-sm sm:text-base font-bold border border-slate-300 dark:border-slate-600 rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400"
                            />
                            <div className="text-[11px] font-bold text-slate-400 dark:text-slate-500">
                                🔒 ここに入力したポイント履歴はAI（日報・カルテ）に送信されず、文章には絶対に出ません（自分だけの航海記録として保存されます）。
                            </div>
                        </div>
                    )}
                </div>
                
                <div className="p-3 flex-1 flex flex-col min-h-0 bg-white dark:bg-slate-800">
                    <textarea
                        ref={textareaRef}
                        className="w-full flex-1 p-3.5 border-2 border-gray-200 dark:border-slate-700 rounded-xl bg-gray-50 dark:bg-slate-900 text-gray-800 dark:text-slate-100 font-bold text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-sky-400 resize-none leading-relaxed"
                        placeholder="メモを入力してください（入力内容は自動保存されます）..."
                        value={tempMemo}
                        onChange={(e) => updateTextAndSave(e.target.value)}
                        autoFocus
                    />
                    
                    <div className="flex justify-between items-center text-xs text-slate-400 dark:text-slate-500 mt-2 px-1 shrink-0 font-bold select-none">
                        <span>🎙️ 音声入力はキーボードのマイクをご利用ください</span>
                        <span className="bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded text-[11px] text-slate-600 dark:text-slate-300">
                            {tempMemo ? tempMemo.length : 0} 文字
                        </span>
                    </div>
                </div>

                {previewImageUrl && (
                    <div 
                        className="fixed inset-0 z-[140] bg-black/90 flex flex-col justify-center items-center p-4 animate-[fadeIn_0.15s_ease-out]"
                        onClick={() => setPreviewImageUrl(null)}
                    >
                        <button 
                            type="button"
                            onClick={() => setPreviewImageUrl(null)}
                            className="absolute top-5 right-5 w-10 h-10 bg-white/20 text-white rounded-full flex items-center justify-center text-lg font-black"
                        >
                            ✕
                        </button>
                        <img 
                            src={previewImageUrl} 
                            alt="preview" 
                            className="max-w-full max-h-[80vh] object-contain rounded-xl shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        />
                    </div>
                )}
            </div>
        </div>
    );
}

// ==========================================
// アプリ本体
// ==========================================
function App() {
    const [activeTab, setActiveTab] = React.useState(() => {
        const today = typeof getTodayString === 'function' ? getTodayString() : new Date().toISOString().split('T')[0];
        const lastActiveDate = localStorage.getItem('fishing_last_active_date');
        
        if (lastActiveDate !== today) {
            localStorage.setItem('fishing_last_active_date', today);
            localStorage.setItem('fishing_last_tab', 'input');
            return 'input';
        }
        
        return localStorage.getItem('fishing_last_tab') || 'input';
    });

    const [counterMode, setCounterMode] = React.useState(() => localStorage.getItem('fishing_counter_mode') || 'tap');
    const [isEditingSeats, setIsEditingSeats] = React.useState(false);
    
    React.useEffect(() => {
        localStorage.setItem('fishing_last_tab', activeTab);
    }, [activeTab]);

    React.useEffect(() => {
        localStorage.setItem('fishing_counter_mode', counterMode);
    }, [counterMode]);

    const [inputSide, setInputSide] = React.useState('both');
    const [isSettingsOpen, setIsSettingsOpen] = React.useState(false);
    const [theme, setTheme] = React.useState(() => {
        const saved = localStorage.getItem('theme');
        return saved === 'dark' ? 'dark' : 'light';
    });

    const handleSetTheme = React.useCallback((nextTheme) => {
        const root = document.documentElement;
        if (nextTheme === 'dark') {
            root.classList.add('dark');
        } else {
            root.classList.remove('dark');
        }
        localStorage.setItem('theme', nextTheme);
        setTheme(nextTheme);
    }, []);

    React.useEffect(() => {
        const root = document.documentElement;
        const saved = localStorage.getItem('theme');
        if (saved === 'dark') {
            root.classList.add('dark');
        } else {
            root.classList.remove('dark');
        }
    }, []);

    const [userApiKey, setUserApiKey] = React.useState(() => localStorage.getItem('fishing_api_key') || '');
    const [selectedAiModel, setSelectedAiModel] = React.useState(() => {
        const saved = localStorage.getItem('fishing_ai_model');
        if (saved) return saved;
        const list = window.getAiModelList ? window.getAiModelList() : [];
        return list.length > 0 ? list[0].value : '';
    });
       const [toastMessage, setToastMessage] = React.useState('');
    const [gasBackupUrl, setGasBackupUrl] = React.useState(() => localStorage.getItem('fishing_gas_backup_url') || (typeof DEFAULT_GAS_BACKUP_URL !== 'undefined' ? DEFAULT_GAS_BACKUP_URL : 'https://script.google.com/macros/s/AKfycbxcGJnU-tnqqQVrVS0PiLSDpeQttW9kkKjQ1VBoQZx7VDva35-Yw9Hh2qf5hWvQUXe6/exec'));
    const [cloudSavingId, setCloudSavingId] = React.useState(null);

    const getAllStoredRecords = () => {
        try {
            const saved = localStorage.getItem('fishing_records');
            return saved ? JSON.parse(saved) : [];
        } catch (e) {
            return [];
        }
    };

    const handleSaveRecordToCloud = async (record) => {
        const targetUrl = (gasBackupUrl || '').trim();
        if (!targetUrl) {
            setToastMessage('Googleドライブの受取URLが設定されていません。\n右上の「設定」➔「システム」でURLを登録してください。');
            return;
        }

        const allRecords = getAllStoredRecords();
        if (!Array.isArray(allRecords) || allRecords.length === 0) {
            setToastMessage('保存対象のデータが空のため、Googleドライブへの上書きを中止しました。');
            return;
        }

        setCloudSavingId(record.id);
        setToastMessage(`Googleドライブへ【${record.date}】の記録を保存中...`);

        try {
            const exportPayload = {
                app: "yamashitamaru",
                version: "2.0",
                exportedAt: new Date().toISOString(),
                records: allRecords
            };

            await fetch(targetUrl, {
                method: 'POST',
                mode: 'no-cors',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(exportPayload)
            });

            const now = new Date();
            const timeStr = `${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

            const updatedAll = allRecords.map(item => item.id === record.id ? { ...item, cloudSavedAt: timeStr } : item);
            localStorage.setItem('fishing_records', JSON.stringify(updatedAll));

            setRecords(prev => prev.map(item => item.id === record.id ? { ...item, cloudSavedAt: timeStr } : item));

            setToastMessage('Googleドライブに最新データを上書き保存しました！');
        } catch (err) {
            console.error(err);
            setToastMessage(`保存に失敗しました: ${err.message}`);
        } finally {
            setCloudSavingId(null);
        }
    };

   // AI日報・AIカルテ完了時の裏側自動クラウド保存（AI日報作成・AIカルテ分析完了時のみ実行）
    const autoBackupToCloudSilently = async (targetRecordId, latestRecordsList) => {
        const fallbackGasUrl = typeof DEFAULT_GAS_BACKUP_URL !== 'undefined' ? DEFAULT_GAS_BACKUP_URL : 'https://script.google.com/macros/s/AKfycbxcGJnU-tnqqQVrVS0PiLSDpeQttW9kkKjQ1VBoQZx7VDva35-Yw9Hh2qf5hWvQUXe6/exec';
        const targetUrl = (gasBackupUrl || fallbackGasUrl).trim();
        if (!targetUrl || !Array.isArray(latestRecordsList) || latestRecordsList.length === 0) return;

        const targetRec = latestRecordsList.find(item => String(item.id) === String(targetRecordId));
        if (!targetRec) return;
        const hasSeatNames = [...(targetRec.port || []), ...(targetRec.starboard || [])].some(s => s && ((s.name || '').trim() !== '' || (parseInt(s.count, 10) || 0) > 0));
        const hasMeaningfulContent = hasSeatNames || (targetRec.total || 0) > 0 || (targetRec.targetFish || '').trim() !== '' || (targetRec.detailedMemo || '').trim() !== '';
        if (!hasMeaningfulContent) {
            console.warn('空データ上書き防止ガードにより自動クラウド保存をスキップしました');
            return;
        }

        try {
            const now = new Date();
            const timeStr = `${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

            const updatedList = latestRecordsList.map(item =>
                String(item.id) === String(targetRecordId) ? { ...item, cloudSavedAt: timeStr } : item
            );

            // 先に画面とローカルストレージを「保存済」状態に更新
            localStorage.setItem('fishing_records', JSON.stringify(updatedList));
            localStorage.setItem('fishing_last_gas_sync_time', timeStr);
            localStorage.setItem('fishing_is_gas_saved', 'true');
            setRecords(prev => prev.map(item => String(item.id) === String(targetRecordId) ? { ...item, cloudSavedAt: timeStr } : item));

            const exportPayload = {
                app: "yamashitamaru",
                version: "2.0",
                exportedAt: now.toISOString(),
                records: updatedList
            };

            await fetch(targetUrl, {
                method: 'POST',
                mode: 'no-cors',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(exportPayload)
            });
        } catch (err) {
            console.warn('自動クラウド保存スキップ（オフライン等）:', err);
        }
    };

    const [isBottomNavVisible, setIsBottomNavVisible] = React.useState(true);

    const [date, setDate] = React.useState(getTodayString());
    const [targetFish, setTargetFish] = React.useState('');
    const [sizeMin, setSizeMin] = React.useState('');
    const [sizeMax, setSizeMax] = React.useState('');
    const [point, setPoint] = React.useState('');
    const [waterTemp, setWaterTemp] = React.useState('');
    const [waterDepth, setWaterDepth] = React.useState('');
    const [tide, setTide] = React.useState('');
    const [tideState, setTideState] = React.useState('');
    const [moonAge, setMoonAge] = React.useState(() => localStorage.getItem('fishing_moon_age') || '');
    const [highTide1, setHighTide1] = React.useState('');
    const [highTide2, setHighTide2] = React.useState('');
    const [lowTide1, setLowTide1] = React.useState('');
    const [lowTide2, setLowTide2] = React.useState('');
    const [weather1, setWeather1] = React.useState('');
    const [weather2, setWeather2] = React.useState('');
    const [windDir1, setWindDir1] = React.useState('');
    const [windDir2, setWindDir2] = React.useState('');
    const [windSpeed1, setWindSpeed1] = React.useState('');
    const [windSpeed2, setWindSpeed2] = React.useState('');
    const [waveHeight1, setWaveHeight1] = React.useState('');
    const [waveHeight2, setWaveHeight2] = React.useState('');
    const [detailedMemo, setDetailedMemo] = React.useState('');

    React.useEffect(() => {
        localStorage.setItem('fishing_moon_age', moonAge || '');
    }, [moonAge]);
  
    React.useEffect(() => {
        const checkDateChange = () => {
            const todayStr = getTodayString();
            const lastDate = localStorage.getItem('fishing_last_active_date');
            if (lastDate && lastDate !== todayStr) {
                localStorage.setItem('fishing_last_active_date', todayStr);
                setDate(todayStr);
            }
        };
        document.addEventListener('visibilitychange', checkDateChange);
        const timer = setInterval(checkDateChange, 60000);
        return () => {
            document.removeEventListener('visibilitychange', checkDateChange);
            clearInterval(timer);
        };
    }, []);

    const [records, setRecords] = React.useState([]);
    const [portSeatCount, setPortSeatCount] = React.useState(() => localStorage.getItem('port_seat_count') || '');
    const [starboardSeatCount, setStarboardSeatCount] = React.useState(() => localStorage.getItem('starboard_seat_count') || '');

    const getInitialSeats = (countStr) => {
        const count = countStr === '' ? 0 : parseInt(countStr, 10);
        return Array(count).fill(null).map((_, i) => ({ id: i + 1, name: '', count: '', memo: '', isVisible: true }));
    };

    const [portSeats, setPortSeats] = React.useState(() => getInitialSeats(portSeatCount));
    const [starboardSeats, setStarboardSeats] = React.useState(() => getInitialSeats(starboardSeatCount));

    const [historyPeriod, setHistoryPeriod] = React.useState('3m');
    const [selectedPeriods, setSelectedPeriods] = React.useState(['3m']);
    const [isPeriodModalOpen, setIsPeriodModalOpen] = React.useState(false);
    const [searchQuery, setSearchQuery] = React.useState('');
    const [sortOrder, setSortOrder] = React.useState('date_desc');
    const [expandedRecordId, setExpandedRecordId] = React.useState(null);

    const [shareTargetRecord, setShareTargetRecord] = React.useState(null);
    const [shareFormatMode, setShareFormatMode] = React.useState('simple');
    const [isEditingShareText, setIsEditingShareText] = React.useState(false);
    const [editedShareText, setEditedShareText] = React.useState('');

    const [recordToDelete, setRecordToDelete] = React.useState(null);
    const [shareImageRecord, setShareImageRecord] = React.useState(null);

    const [showMemoModal, setShowMemoModal] = React.useState(false);
    const [activeMemoRecordId, setActiveMemoRecordId] = React.useState(null);
    const [tempMemo, setTempMemo] = React.useState('');
    const [memoTargetFish, setMemoTargetFish] = React.useState('');

    const [generatingAiId, setGeneratingAiId] = React.useState(null);
    const [showAiModal, setShowAiModal] = React.useState(false);
    const [aiGeneratedPatterns, setAiGeneratedPatterns] = React.useState([]);
    const [aiGeneratedText, setAiGeneratedText] = React.useState('');
    const [showAiInputModal, setShowAiInputModal] = React.useState(false);
    const [targetRecordForAi, setTargetRecordForAi] = React.useState(null);
    const [aiCurrentStep, setAiCurrentStep] = React.useState(0);
    const [aiInputData, setAiInputData] = React.useState({
        condition: '', scenery: '', tide: '', activity: '', episode: '', size: '', topAngler: '', patterns: [1]
    });

    const [showAnalysisModal, setShowAnalysisModal] = React.useState(false);
    const [analyzingRecordId, setAnalyzingRecordId] = React.useState(null);
    const [currentAnalysis, setCurrentAnalysis] = React.useState(null);

    const touchStartX = React.useRef(0);
    const touchStartY = React.useRef(0);
    const tabList = ['input', 'counter', 'history'];

    const handleSwipeStart = (e) => {
        if (!e.touches || e.touches.length === 0) return;
        touchStartX.current = e.touches[0].clientX;
        touchStartY.current = e.touches[0].clientY;
    };

    const handleSwipeEnd = (e) => {
        if (!e.changedTouches || e.changedTouches.length === 0) return;
        const diffX = e.changedTouches[0].clientX - touchStartX.current;
        const diffY = e.changedTouches[0].clientY - touchStartY.current;

        if (Math.abs(diffX) > 40 && Math.abs(diffX) > Math.abs(diffY) * 1.5) {
            const currentIdx = tabList.indexOf(activeTab);
            let nextIdx = currentIdx;

            if (diffX < 0) {
                nextIdx = (currentIdx + 1) % tabList.length;
            } else {
                nextIdx = (currentIdx - 1 + tabList.length) % tabList.length;
            }

            const nextTab = tabList[nextIdx];
            setActiveTab(nextTab);
            localStorage.setItem('fishing_last_tab', nextTab);
            if (typeof navigator !== 'undefined' && navigator.vibrate) {
                navigator.vibrate(15);
            }
        }
    };

    const wizardSteps = [
        { id: 'condition', title: '📊 今日の釣況', desc: '今日の船全体の食い気・上がり具合を選択してください。', isSelect: true, options: ['🌟 絶好調', '☀️ 好調', '☁️ 普通', '🌊 食い渋り', '☔ 厳しい'] },
        { id: 'scenery', title: '🌅 海の情景', desc: '今日の海はどんな雰囲気でしたか？', placeholder: '例：ベタ凪の釣り日和でした、冷たい北風が吹く中でのスタートでした など' },
        { id: 'tide', title: '🌊 潮の流れ', desc: '潮の流れの速さや変化はどうでしたか？', placeholder: '例：一日中速くて釣りづらかった、二枚潮だった など' },
        { id: 'activity', title: '🎣 魚の活性・補足', desc: '魚の食い気や、全体的な状況はどうでしたか？', placeholder: '例：朝から入れ食い状態、後半は食い渋り、皆さんお土産十分 など' },
        { id: 'episode', title: '✨ 印象的なエピソード', desc: 'バラシや外道など、特記する出来事はありましたか？', placeholder: '例：大型のバラシが多かった、外道で立派なマダイが交じった など' },
        { id: 'size', title: '📏 サイズ感', desc: '釣れた魚の平均的な大きさはどうでしたか？', placeholder: '例：良型揃い、中型主体に小ぶりが交じる など ※数字は入れない' },
        { id: 'topAngler', title: '👑 竿頭の釣り方・好成績の要因', desc: 'トップの人の工夫やコメントを教えてください。', placeholder: '例：誘いをマメに入れていた、「底付近でアタリが集中した」との事 など' },
        { id: 'patterns', title: '📝 生成パターンの選択', desc: '作成したい文章のパターンを選択してください（複数選択可）。', isMultiSelect: true, options: [
            { id: 1, label: '【標準】王道の日報（400字程度）' },
            { id: 2, label: '【標準・詳報】じっくり読ませる日報（500字程度）' },
            { id: 3, label: '【公式HP向け】信頼感のある丁寧な文章' },
            { id: 4, label: '【情景重視】海の雰囲気・臨場感' },
            { id: 5, label: '【好調・熱血】大漁と活気を伝える文章' },
            { id: 6, label: '【技術・攻略】竿頭の工夫・ヒットパターン' },
            { id: 7, label: '【時合い集中】ワンチャンスの連発劇' },
            { id: 8, label: '【渋い日・要約短文】簡潔なまとめ版（300字程度）' },
            { id: 9, label: '【渋い日・潮/海況分析】次回への期待' },
            { id: 10, label: '【渋い日・テクニカル攻略】工夫と拾い釣り' },
            { id: 11, label: '【渋い日・1尾の価値＆ゲスト魚】' },
            { id: 12, label: '【渋い日・船長の意気込み＆感謝】' }
        ]}
    ];

    const loadRecordsForPeriod = React.useCallback((periods) => {
        const all = getAllStoredRecords();
        if (periods.includes('all')) {
            setRecords(all);
            return;
        }

        const now = new Date();
        const parseDate = (dStr) => new Date((dStr || '').replace(/-/g, '/'));

        const matched = all.filter(r => {
            return periods.some(p => {
                if (p === '3m') {
                    const rDate = parseDate(r.date);
                    const cutoff = new Date(now);
                    cutoff.setDate(cutoff.getDate() - 90);
                    return rDate >= cutoff;
                }
                if (p.startsWith('month_')) {
                    const m = p.replace('month_', '');
                    return r.date && r.date.startsWith(m);
                }
                if (p.startsWith('year_')) {
                    const y = p.replace('year_', '');
                    return r.date && r.date.startsWith(y);
                }
                return false;
            });
        });

        setRecords(matched);
    }, []);

    React.useEffect(() => {
        loadRecordsForPeriod(selectedPeriods);
    }, [selectedPeriods, loadRecordsForPeriod]);

    React.useEffect(() => {
        const all = getAllStoredRecords();
        const todayRec = all.find(r => r.date === date);
        if (todayRec) {
            setPortSeats(todayRec.port || []);
            setStarboardSeats(todayRec.starboard || []);
            setPortSeatCount((todayRec.port || []).length || '');
            setStarboardSeatCount((todayRec.starboard || []).length || '');
            setTargetFish(todayRec.targetFish || '');
            setSizeMin(todayRec.sizeMin || '');
            setSizeMax(todayRec.sizeMax || '');
            setPoint(todayRec.point || '');
            setWaterTemp(todayRec.waterTemp || '');
            setWaterDepth(todayRec.waterDepth || '');
            setTide(todayRec.tide || '');
            setTideState(todayRec.tideState || '');
            setMoonAge(todayRec.moonAge || localStorage.getItem('fishing_moon_age') || '');
            setHighTide1(todayRec.highTide1 || '');
            setHighTide2(todayRec.highTide2 || '');
            setLowTide1(todayRec.lowTide1 || '');
            setLowTide2(todayRec.lowTide2 || '');
            setWeather1(todayRec.weather1 || todayRec.weather || '');
            setWeather2(todayRec.weather2 || '');
            setWindDir1(todayRec.windDir1 || todayRec.windDir || '');
            setWindDir2(todayRec.windDir2 || '');
            setWindSpeed1(todayRec.windSpeed1 || todayRec.windSpeed || '');
            setWindSpeed2(todayRec.windSpeed2 || '');
            setWaveHeight1(todayRec.waveHeight1 || todayRec.waveHeight || '');
            setWaveHeight2(todayRec.waveHeight2 || '');
            setDetailedMemo(todayRec.detailedMemo || '');
        } else {
            setPortSeatCount('');
            setStarboardSeatCount('');
            setPortSeats([]);
            setStarboardSeats([]);
            setTargetFish(''); setSizeMin(''); setSizeMax('');
            setPoint(''); setWaterTemp(''); setWaterDepth(''); setTide('');
            setTideState(''); setMoonAge(''); setHighTide1(''); setHighTide2(''); setLowTide1(''); setLowTide2('');
            setWeather1(''); setWeather2(''); setWindDir1(''); setWindDir2('');
            setWindSpeed1(''); setWindSpeed2(''); setWaveHeight1(''); setWaveHeight2('');
            setDetailedMemo('');
        }
    }, [date]);

    React.useEffect(() => {
        const pTotal = portSeats.reduce((sum, s) => sum + (s.isVisible !== false ? (parseInt(s.count) || 0) : 0), 0);
        const sTotal = starboardSeats.reduce((sum, s) => sum + (s.isVisible !== false ? (parseInt(s.count) || 0) : 0), 0);
        const stats = getTopAnglerDetails(portSeats, starboardSeats);

        const recData = {
            id: Date.now(),
            date, targetFish, total: pTotal + sTotal,
            anglers: stats.anglers, avg: stats.avg, min: stats.min, max: stats.max, topAnglerName: stats.topNamesString,
            portTotal: pTotal, starboardTotal: sTotal,
            port: portSeats, starboard: starboardSeats, sizeMin, sizeMax,
            point, waterTemp, waterDepth, tide, tideState, moonAge,
            highTide1, highTide2, lowTide1, lowTide2,
            weather1, weather2, windDir1, windDir2, windSpeed1, windSpeed2, waveHeight1, waveHeight2,
            detailedMemo
        };

        const all = getAllStoredRecords();
        const existingIdx = all.findIndex(r => r.date === date);
        let updatedAll = [...all];

        if (existingIdx >= 0) {
            recData.id = updatedAll[existingIdx].id;
            recData.cloudSavedAt = updatedAll[existingIdx].cloudSavedAt;
            recData.aiGeneratedPatterns = updatedAll[existingIdx].aiGeneratedPatterns;
            recData.aiGeneratedText = updatedAll[existingIdx].aiGeneratedText;
            recData.aiAnalysisResult = updatedAll[existingIdx].aiAnalysisResult;
            recData.aiInput_condition = updatedAll[existingIdx].aiInput_condition;
            recData.aiInput_scenery = updatedAll[existingIdx].aiInput_scenery;
            recData.aiInput_tide = updatedAll[existingIdx].aiInput_tide;
            recData.aiInput_activity = updatedAll[existingIdx].aiInput_activity;
            recData.aiInput_episode = updatedAll[existingIdx].aiInput_episode;
            recData.aiInput_size = updatedAll[existingIdx].aiInput_size;
            recData.aiInput_topAngler = updatedAll[existingIdx].aiInput_topAngler;
            recData.aiInput_patterns = updatedAll[existingIdx].aiInput_patterns;
            updatedAll[existingIdx] = recData;
        } else {
            const hasData = (pTotal + sTotal > 0) || targetFish || point || waterTemp || waterDepth || tide || tideState || weather1 || windDir1 || sizeMin || sizeMax;
            if (hasData) {
                updatedAll.push(recData);
                updatedAll.sort((a, b) => new Date(b.date) - new Date(a.date));
            }
        }

        localStorage.setItem('fishing_records', JSON.stringify(updatedAll));

        const hasData = (pTotal + sTotal > 0) || targetFish || point || waterTemp || waterDepth || tide || tideState || weather1 || windDir1 || sizeMin || sizeMax;
        setRecords(prev => {
            const idx = prev.findIndex(r => r.date === date);
            if (idx >= 0) {
                const next = [...prev];
                next[idx] = recData;
                return next;
            } else if (hasData) {
                const next = [recData, ...prev];
                next.sort((a, b) => new Date(b.date) - new Date(a.date));
                return next;
            }
            return prev;
        });
    }, [
        date, targetFish, sizeMin, sizeMax, point, waterTemp, waterDepth, tide, tideState,
        highTide1, highTide2, lowTide1, lowTide2, weather1, weather2, windDir1, windDir2,
        windSpeed1, windSpeed2, waveHeight1, waveHeight2, detailedMemo, portSeats, starboardSeats
    ]);
         
    const handleCountDelta = (side, index, delta) => {
        const isP = side === 'port';
        const seats = isP ? [...portSeats] : [...starboardSeats];
        if (!seats[index]) return;
        const nextVal = Math.max(0, Math.min(999, (parseInt(seats[index].count) || 0) + delta));
        seats[index] = { ...seats[index], count: String(nextVal) };
        if (isP) setPortSeats(seats);
        else setStarboardSeats(seats);
    };

    const handleSeatChange = (side, index, field, value) => {
        const isP = side === 'port';
        const seats = isP ? [...portSeats] : [...starboardSeats];
        if (!seats[index]) return;
        seats[index] = { ...seats[index], [field]: value };
        if (isP) setPortSeats(seats);
        else setStarboardSeats(seats);
    };

    const handleSeatCountChange = (side, newCount) => {
        const count = newCount === '' ? '' : Math.max(0, Math.min(15, parseInt(newCount, 10)));
        const actual = count === '' ? 0 : count;
        if (side === 'port') {
            setPortSeatCount(count);
            localStorage.setItem('port_seat_count', count);
            const newSeats = Array(actual).fill(null).map((_, i) => portSeats[i] || { id: i + 1, name: '', count: '', memo: '', isVisible: true });
            setPortSeats(newSeats);
        } else {
            setStarboardSeatCount(count);
            localStorage.setItem('starboard_seat_count', count);
            const newSeats = Array(actual).fill(null).map((_, i) => starboardSeats[i] || { id: i + 1, name: '', count: '', memo: '', isVisible: true });
            setStarboardSeats(newSeats);
        }
    };

    const handleToggleVisibility = (side, index) => {
        const isP = side === 'port';
        const seats = isP ? [...portSeats] : [...starboardSeats];
        if (!seats[index]) return;
        seats[index] = { ...seats[index], isVisible: !seats[index].isVisible };
        if (isP) setPortSeats(seats);
        else setStarboardSeats(seats);
    };

    const handleSizeChange = (type, val) => {
        let processed = String(val);
        if (processed.length > 4) processed = processed.slice(0, 4);
        if (parseInt(processed, 10) < 0) processed = '0';
        if (type === 'min') setSizeMin(processed);
        else setSizeMax(processed);
    };

    const resetOnlyCounts = () => {
        setPortSeats(portSeats.map(s => ({ ...s, count: '' })));
        setStarboardSeats(starboardSeats.map(s => ({ ...s, count: '' })));
        setToastMessage('釣果数をリセットしました（サイズ・お名前は保持）');
    };

    const handleDeleteRecord = (recordId) => {
        const all = getAllStoredRecords();
        const target = all.find(r => r.id === recordId);
        
        if (target && target.date === date) {
            setPortSeatCount('');
            setStarboardSeatCount('');
            localStorage.removeItem('port_seat_count');
            localStorage.removeItem('starboard_seat_count');
            setPortSeats([]);
            setStarboardSeats([]);
            setTargetFish(''); setSizeMin(''); setSizeMax('');
            setPoint(''); setWaterTemp(''); setWaterDepth(''); setTide('');
            setTideState(''); setHighTide1(''); setHighTide2(''); setLowTide1(''); setLowTide2('');
            setWeather1(''); setWeather2(''); setWindDir1(''); setWindDir2('');
            setWindSpeed1(''); setWindSpeed2(''); setWaveHeight1(''); setWaveHeight2('');
            setDetailedMemo('');
        }

        const updatedAll = all.filter(r => r.id !== recordId);
        localStorage.setItem('fishing_records', JSON.stringify(updatedAll));

        setRecords(prev => prev.filter(r => r.id !== recordId));
        setToastMessage('釣果記録を削除しました（画面表示もリセットされました）');
    };

    const openMemoModal = (record = null) => {
        if (record) {
            setActiveMemoRecordId(record.id);
            setTempMemo(record.detailedMemo || '');
            setMemoTargetFish(record.targetFish || '');
        } else {
            setActiveMemoRecordId(null);
            setTempMemo(detailedMemo || '');
            setMemoTargetFish(targetFish || '');
        }
        setShowMemoModal(true);
    };

    const handleAutoSaveMemo = (newText) => {
        const textToSave = typeof newText === 'string' ? newText : tempMemo;
        if (activeMemoRecordId) {
            setRecords(prev => {
                const next = prev.map(r => r.id === activeMemoRecordId ? { ...r, detailedMemo: textToSave } : r);
                localStorage.setItem('fishing_records', JSON.stringify(next));
                return next;
            });
            const target = records.find(r => r.id === activeMemoRecordId);
            if (target && target.date === date) {
                setDetailedMemo(textToSave);
            }
        } else {
            setDetailedMemo(textToSave);
        }
    };

    const updateAiInputForRecord = (recordId, field, value) => {
        setRecords(prevRecords => {
            const newRecords = prevRecords.map(r => 
                r.id === recordId ? { ...r, [`aiInput_${field}`]: value } : r
            );
            localStorage.setItem('fishing_records', JSON.stringify(newRecords));
            return newRecords;
        });
    };

    const getPatternPrompt = (id) => {
        const prompts = {
            1: "■■■ 1.【標準】王道の日報（400字程度） ■■■\n全体のバランスが取れた標準的で読みやすいレポート",
            2: "■■■ 2.【標準・詳報】じっくり読ませる日報（500字程度） ■■■\n状況や展開、海の様子をより詳しく伝える読み応えのある文章",
            3: "■■■ 3.【公式HP向け】信頼感のある丁寧な文章 ■■■\n客観的で整った、公式ホームページやお知らせ向けの文章",
            4: "■■■ 4.【情景重視】海の雰囲気・臨場感 ■■■\n天気・波・朝の気配など、現場の空気感を情緒豊かに伝える文章",
            5: "■■■ 5.【好調・熱血】大漁と活気を伝える文章 ■■■\n入れ食いや好成績の喜び、船上の活気をストレートに伝える熱いトーン",
            6: "■■■ 6.【技術・攻略】竿頭の工夫・ヒットパターン ■■■\n誘い方、タナ、仕掛けの工夫など、釣り人目線で役立つ解説文章",
            7: "■■■ 7.【時合い集中】ワンチャンスの連発劇 ■■■\n1日の中でパタパタッと食い立った時合いやドラマに焦点を当てた文章",
            8: "■■■ 8.【渋い日・要約短文】簡潔なまとめ版（300字程度） ■■■\n厳しい日の状況をサクッと簡潔に報告するショート文章",
            9: "■■■ 9.【渋い日・潮/海況分析】次回への期待 ■■■\nなぜ渋かったかを冷静に分析し、次回の好転への期待を伝える文章",
            10: "■■■ 10.【渋い日・テクニカル攻略】工夫と拾い釣り ■■■\n渋い中でも工夫して顔を見た「腕の見せ所・テクニカルな面白さ」を伝える文章",
            11: "■■■ 11.【渋い日・1尾の価値＆ゲスト魚】 ■■■\n数は出なくても良型や美味しい外道、価値ある1尾を称える文章",
            12: "■■■ 12.【渋い日・船長の意気込み＆感謝】 ■■■\n最後まで頑張ってくれたお客様への感謝と、次回のリベンジを誓う男らしい文章"
        };
        return prompts[id];
    };

    const handleAiGenerate = async (record, conditionInfo, sceneryInfo, tideInfo, activityInfo, episodeInfo, sizeInfo, topAnglerInfo, selectedPatterns, customKey) => {
        setGeneratingAiId(record.id);
        const activeApiKey = (customKey || userApiKey || '').replace(/[\s\r\n ]/g, '');
        if (!activeApiKey) {
            setToastMessage('APIキーが入力されていません。設定画面の「基本設定」または「システム」からGeminiのAPIキーを入力してください。');
            setGeneratingAiId(null);
            return;
        }
        if (!selectedPatterns || selectedPatterns.length === 0) {
            setToastMessage('作成するパターンが選択されていません。');
            setGeneratingAiId(null);
            return;
        }

        const formatPrompt = selectedPatterns.map(id => getPatternPrompt(id)).join("\n\n");
        const systemPrompt = `※あなたはベテラン釣り船「山下丸」の船長です。海の男らしく、媚びないけれどお客様への温かみがある性格として、以下の釣行記録を作成してください。
■ 絶対厳守のルール
・文体：「です・ます調」で統一する。簡潔な「〜です」「〜でした」という表現にする（「〜ですね」「〜ですよ」などの甘い語尾、丁寧すぎる表現禁止、「だぜ」「だな」などの友達や後輩にしゃべるような表現は禁止）。
・個別船の言及・比較の禁止：
  複数隻が出船している場合でも「当船では」「別船では」「32号船では」「31号船では」「智丸では」といった船ごとの比較・号船番号・船名・内訳描写は一切不要です。
  また、「山下丸全体で」「全隻を通じて」といった大げさな前置き表現も使用禁止とします。単に「本日のトップは〇枚」「竿頭は〇〇さん」と簡潔に記載してください。
・敬称のルール：竿頭などお客様のお名前を紹介する際は、かしこまりすぎた「様」ではなく、必ず「さん」付けに統一すること（例: 〇〇さん）。
・釣果表記のルール（最重要）：釣果を紹介する際は、「〇〜〇尾」「〇〜〇匹」といった範囲（スソからトップまで）の表記や「平均〇尾」は一切使用禁止とします。必ず本日の「トップ（上限釣果）」の数字のみを記載してください。
・竿頭および二番手釣果の紹介ルール：
  紹介するのは「竿頭」のお名前（敬称は「さん」）と釣果数です（例: 竿頭は〇〇さんで〇枚）。
  さらに、「二番手釣果（〇枚）」についても「続いて二番手〇枚…」「次頭〇枚…」と文章の流れの中で自然に触れてください（二番手のお名前やどの船かには触れず、数字のみ記載）。
・全員安打・オデコなし表現の厳格な禁止：
  最低釣果が「0」のお客様がいる場合、「全員顔を見ることができた」「全員安打」「皆様お土産確保」といった、全員が釣れたと誤認させる表現は一切使用禁止とします（船長メモに書かれていても無効とし、絶対に文章に出さないこと）。「ポイントによってアタリの出方に差が出たものの」「拾い釣りながら…」といった全体の状況に合わせた表現にしてください。全員が釣れている（0がいない）場合は「皆様無事に顔を見ることができ…」等の表現を用いて構いません。
・風の表現（具体的な風速数値は禁止）：
  「風速〇m」「〇〜〇mの風」といった数値は文章中に絶対に出さないこと。提供された「風の様子」に基づき、ナギ、そよそよ、やや強めなどの感覚的な言葉のみで描写してください。
・天候の表現（機械的な天気推移表現の禁止）：
  晴れや曇りがメインの日は、「晴れから曇り」「曇りから晴れ」といった天気予報のような機械的な推移表現は使用しないこと。風や波のデータと組み合わせて、「穏やかな釣り日和でした」「気持ちの良い陽気の中」「雲の多い空模様でしたが」といった船長らしい自然な言葉で描写してください。ただし、雨や雪が降った場合は「あいにくの雨模様」「冷たい雨が降る中」など天候の変化を明確に伝えてください。
・数値・単位の表記（半角算用数字と摂氏）：釣果の枚数・匹数や海水温などの数値は、漢数字（「五枚」「十六度」など）は使用せず、すべて半角の算用数字（「5枚」「16℃」など）で表記すること。また、海水温度は「度」ではなく必ず「〇〇℃」（摂氏記号）を用いて表記すること。
・水温の非表示（特別指示がない限り禁止）：文章中に「海水温〇〇℃」「水温〇〇℃」といった水温の数値や記述は原則として一切記載しないでください。ただし、【船長からの追加情報】や詳細メモの中で船長自身が特別に水温についてコメントしている場合に限り、その内容に触れても構いません。
・表現：「混じる」は「交じる」に、「潮周り」は「潮回り」に統一。
・速度：潮や流れは「速い」を使用（「早い」は不可）。
・日付：「今日は」「本日は」を使用（「この日は」「当日は」は使用不可）。
・禁止：絵文字、太文字、装飾記号（★、◆など）は一切使用しない。
・段落と改行の禁止：途中で絶対に改行を行わず、すべての文章を隙間なく繋げて、ひと続きの1つの段落として出力してください。
＃ハルシネーション防止の対策
・捏造の禁止：提供された【釣果データ】および【船長からの追加情報】にある事実のみを使用してください。書いていない出来事、釣れていない魚種などを勝手に想像して創作（捏造）することは絶対に禁止です。
・推測の禁止：情報が不足している項目について、無理に推測で文章を膨らませないでください。情報がない場合はその話題には触れず、ある事実だけを使って簡潔に構成してください。
・誇張の禁止：釣果やサイズについて、データ以上の大げさな表現はしないでください。
・トーンの合わせ方：指定された「船全体の調子（絶好調/好調/普通/食い渋り/厳しい）」に100%合わせて文章のテンションを調整してください。
■ 記載内容のルール
1. 冒頭： 必ず「〇〇沖へと出船しました。」から開始し、次に「海上では…」と天候や海況（風・波・潮色）を伝える。海況を伝える際は情景が目に浮かぶような表現を1文交え、潮回り、潮色を簡潔に一連の流れで記載してください。特に指示がない限り"水深〇〇mでした"は不要です。また、海水温度（水温）についても特に船長からの指示がない限り記載しないでください。
2. 状況（主軸）：時系列の展開や船上の出来事を主軸に、潮の流れの強さや変化、魚の活性、時間帯ごとの変化をリアルに具体的に厚く描写する。
3. 竿頭・二番手：本日のトップ釣果と竿頭のお名前（敬称は「さん」）、そして二番手の釣果数（数字のみ）を紹介する。「山下丸全体」等の前置きは不要。スソの数字や全体幅（〇〜〇）は出さない。
4. サイズ：数字（〇cm）は絶対に出さず、「良型」「中型主体」などの言葉のみで表現する。
5. 分析：竿頭の釣り方や好釣果の要因、決め手、コツ、工夫した点などを分析して書く。
6. 締め：釣れた人・釣れなかった人双方に配慮し、「またのご乗船お待ちしております」と前向きに締める。
■ 出力フォーマット
必ず以下の■■■タイトル■■■という区切り文字で区切って、それぞれ明確に切り口やトーンを変えた指定パターンの文章を出力してください。余計な挨拶やコードブロック記号は含めないでください。${formatPrompt}`;

        const unit = getUnit(record.targetFish);
        const combined = computeCombinedCatchStats(record);
        const overallMax = combined.overallMax;
        const overallTopName = combined.overallTopName;
        const overallMin = combined.overallMin;
        const allCounts = combined.allCounts;

        const secondCounts = allCounts.filter(c => c < overallMax);
        const secondMax = secondCounts.length > 0 ? Math.max(...secondCounts) : null;
        const secondMaxStr = secondMax !== null ? `${secondMax} ${unit}` : 'なし';

        const convertWindToText = (dir, spd) => {
            if (!dir && !spd) return '-';
            const d = dir || '';
            if (!spd) return d ? `${d}の風` : '-';
            const nums = String(spd).match(/\d+/g);
            if (!nums || nums.length === 0) return `${d}の風（${spd}）`;
            const maxVal = Math.max(...nums.map(Number));

            let desc = '穏やか';
            if (maxVal <= 2) desc = 'ナギ';
            else if (maxVal <= 5) desc = 'そよそよと心地よい風';
            else if (maxVal <= 8) desc = 'やや強め';
            else if (maxVal <= 11) desc = '強め';
            else desc = '強風';

            return d ? `${d}の風が${desc}` : `風が${desc}`;
        };

        const windDesc1 = convertWindToText(record.windDir1, record.windSpeed1);
        const windDesc2 = convertWindToText(record.windDir2, record.windSpeed2);

        let zeroWarningText = "";
        if (overallMin === 0) {
            zeroWarningText = "\n※【厳重警告】釣果0名のお客様がいらっしゃいます。船長メモ等に「全員顔を見れた」「全員安打」等の記述があっても絶対に採用・出力しないでください。「ポイントによってアタリの出方に差が出た」「拾い釣りとなった」等の表現に差し替えてください。";
        }

        let inputData = `日付: ${record.date} (${getDayOfWeek(record.date)})\n釣り物: ${record.targetFish}\nトップ釣果: ${overallMax} ${unit}\n竿頭: ${overallTopName || 'なし'} (${overallMax} ${unit})\n二番手釣果: ${secondMaxStr}\nポイント: ${record.point || ''}\n潮色: ${record.tide || ''} / 潮回り: ${record.tideState || ''}\n天候・風波: 前半[${record.weather1 || ''}, 風:${windDesc1}, ${record.waveHeight1 || ''}] / 後半[${record.weather2 || ''}, 風:${windDesc2}, ${record.waveHeight2 || ''}]`;

        let extraInfo = "";
        if (record.detailedMemo && record.detailedMemo.trim() !== '') {
            const sanitizedMemo = record.detailedMemo
                .replace(/【ポイント履歴】[^\n]*\n?/g, '')
                .trim();
            if (sanitizedMemo) {
                extraInfo += `\n・詳細メモ・釣行メモ（船長記録）: ${sanitizedMemo}`;
            }
        }
        if (conditionInfo) extraInfo += `\n・船全体の調子（釣況）の評価: ${conditionInfo}`;
        if (sceneryInfo) extraInfo += `\n・海の情景: ${sceneryInfo}`;
        if (tideInfo) extraInfo += `\n・潮の流れの様子: ${tideInfo}`;
        if (activityInfo) extraInfo += `\n・全体的な釣果の評価・魚の活性: ${activityInfo}`;
        if (episodeInfo) extraInfo += `\n・印象的なエピソード: ${episodeInfo}`;
        if (sizeInfo) extraInfo += `\n・サイズ感: ${sizeInfo}`;
        if (topAnglerInfo) extraInfo += `\n・竿頭の釣り方・好成績の要因・コメント: ${topAnglerInfo}`;
        if (zeroWarningText) extraInfo += zeroWarningText;

        const userQuery = `以下の釣果データと船長からの追加情報をもとに、指示されたルールの通り（時系列の出来事を主軸に描写・大げさな全体表現は使わずシンプルにトップと二番手を紹介・オデコがいる場合は全員安打禁止）に指定パターンの文章を作成してください。\n\n【釣果データ】\n${inputData}\n\n【船長からの追加情報】${extraInfo ? extraInfo : '\n(特になし)'}`;

        try {
            const text = await window.callAiText({
                prompt: `${systemPrompt}\n\n${userQuery}`,
                selectedModel: selectedAiModel,
                isJson: false,
                apiKey: activeApiKey,
                onStatusUpdate: (msg) => setToastMessage(msg)
            });

            if (text) {
                setToastMessage('');
                const parts = text.split(/■■■/);
                const patterns = [];
                for (let i = 1; i < parts.length; i += 2) {
                    const title = parts[i]?.trim();
                    const content = parts[i+1]?.trim();
                    if (title && content) patterns.push({ title, content });
                }
                const newPatterns = patterns.length > 0 ? patterns : [];
                const newText = patterns.length === 0 ? text : '';

                setAiGeneratedPatterns(newPatterns);
                setAiGeneratedText(newText);
                const allStored = getAllStoredRecords();
                const updatedAll = allStored.map(r => r.id === record.id ? { ...r, aiGeneratedPatterns: newPatterns, aiGeneratedText: newText } : r);
                localStorage.setItem('fishing_records', JSON.stringify(updatedAll));
                setRecords(prev => prev.map(r => r.id === record.id ? { ...r, aiGeneratedPatterns: newPatterns, aiGeneratedText: newText } : r));
                setShowAiModal(true);
                autoBackupToCloudSilently(record.id, updatedAll);
            }
        } catch (e) {
            console.error("AI Generation Error:", e);
            const msg = (e && e.message) ? e.message : String(e);
            const lowerMsg = msg.toLowerCase();
            let userFriendlyMsg = '';

            if (lowerMsg.includes('429') || lowerMsg.includes('quota') || lowerMsg.includes('resource_exhausted')) {
                userFriendlyMsg = '【AIアクセス制限（429）】\n短時間にアクセスが集中しました。\n数秒待ってから再度お試しください。';
            } else if (lowerMsg.includes('500') || lowerMsg.includes('503') || lowerMsg.includes('service unavailable') || lowerMsg.includes('overloaded')) {
                userFriendlyMsg = '【サーバー混雑（503）】\nAIサーバーが一時的に混み合っています。\nしばらく待ってからお試しください。';
            } else if (lowerMsg.includes('api_key') || lowerMsg.includes('invalid') || lowerMsg.includes('403') || lowerMsg.includes('permission')) {
                userFriendlyMsg = `【APIキー・認証エラー】\nキーが無効か、Tier 1プロジェクトとの紐づけを確認してください。\n詳細: ${msg}`;
            } else {
                userFriendlyMsg = `【日報生成エラー】\n詳細: ${msg}`;
            }

            setToastMessage(userFriendlyMsg);
        } finally {
            setGeneratingAiId(null);
        }
    };

    const handleCopyPattern = (text) => {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try {
            document.execCommand('copy');
            setToastMessage('コピーしました！');
        } catch (err) {}
        document.body.removeChild(ta);
    };

    // ==========================================
    // 簡易版（スタッフ報告用・別船合算トータル・縦並び）テキスト生成
    // ==========================================
    const generateSimpleShareText = (record) => {
        if (!record) return '';
        const unit = getUnit(record.targetFish);
        const combined = computeCombinedCatchStats(record);

        const sizeStr = (record.sizeMin || record.sizeMax)
            ? `${record.sizeMin || '?'}〜${record.sizeMax || '?'}cm`
            : '-';

        let lines = [];
        lines.push(`日付：${(record.date || '').replace(/-/g, '/')}${getDayOfWeek(record.date)}`);
        lines.push(`釣り物：${record.targetFish || '未設定'}`);
        lines.push(`ポイント：${record.point || '-'}`);
        lines.push(`水深：${record.waterDepth ? `${record.waterDepth}m` : '-'}`);
        lines.push(`水温：${record.waterTemp ? `${record.waterTemp}℃` : '-'}`);
        lines.push(`潮色：${record.tide || '-'}`);
        lines.push(`釣果：${combined.overallMin}〜${combined.overallMax}${unit}${combined.hasOtherBoats ? '（合算釣果）' : ''}`);
        lines.push(`型：${sizeStr}`);
        lines.push(`竿頭：${combined.overallTopName ? `${combined.overallTopName}様` : '-'}`);

        return lines.join('\n');
    };

    // ==========================================
    // 詳細版（全データ・座席別釣果）テキスト生成
    // ==========================================
    const generateShareText = (record) => {
        if (!record) return '';
        const unit = getUnit(record.targetFish);
        let text = `【山下丸 釣果記録】\n`;
        text += `日付: ${(record.date || '').replace(/-/g, '/')}${getDayOfWeek(record.date)}\n`;
        if (record.targetFish) text += `釣り物: ${record.targetFish}\n`;
        text += `釣果: ${record.min}〜${record.max} ${unit}\n`;
        if (record.sizeMin || record.sizeMax) {
            text += `型: ${record.sizeMin || '?'}〜${record.sizeMax || '?'} cm\n`;
        }
        if (record.topAnglerName) {
            text += `竿頭: ${record.topAnglerName} さん\n`;
        }
        if (record.point || record.waterTemp || record.waterDepth || record.tide || record.tideState) {
            text += `【海の状況】\n`;
            if (record.point) text += ` ポイント: ${record.point}\n`;
            if (record.waterDepth) text += ` 水深: ${record.waterDepth}m\n`;
            if (record.waterTemp) text += ` 水温: ${record.waterTemp}℃\n`;
            if (record.tide) text += ` 潮色: ${record.tide}\n`;
            if (record.tideState) text += ` 潮回り: ${record.tideState}\n`;
        }
        text += `総合計: ${record.total || 0} ${unit} (${record.anglers || 0}名)\n`;
        text += `一人平均: ${record.avg || 0} ${unit}\n\n`;

        const pSeats = (record.port || []).filter(s => s && s.isVisible !== false);
        if (pSeats.length > 0) {
            text += `■左舷 (${record.portTotal || 0}${unit})\n`;
            pSeats.forEach(s => {
                const nameStr = (s.name && s.name.trim() !== '') ? s.name.trim() : '-';
                const memoStr = s.memo ? ` (${s.memo})` : '';
                const countVal = (s.count !== '' && s.count !== undefined && s.count !== null) ? s.count : 0;
                text += `${s.id}. ${nameStr}${memoStr}: ${countVal}${unit}\n`;
            });
            text += `\n`;
        }

        const sSeats = (record.starboard || []).filter(s => s && s.isVisible !== false);
        if (sSeats.length > 0) {
            text += `■右舷 (${record.starboardTotal || 0}${unit})\n`;
            sSeats.forEach(s => {
                const nameStr = (s.name && s.name.trim() !== '') ? s.name.trim() : '-';
                const memoStr = s.memo ? ` (${s.memo})` : '';
                const countVal = (s.count !== '' && s.count !== undefined && s.count !== null) ? s.count : 0;
                text += `${s.id}. ${nameStr}${memoStr}: ${countVal}${unit}\n`;
            });
        }
        return text.trim();
    };

    const getActiveShareText = (record, mode) => {
        return mode === 'simple' ? generateSimpleShareText(record) : generateShareText(record);
    };

    const getFinalShareText = (record, mode) => {
        if (isEditingShareText) return editedShareText;
        return getActiveShareText(record, mode);
    };

    const shareToLine = (record, mode = 'detail') => {
        const text = getFinalShareText(record, mode);
        window.open(`https://line.me/R/msg/text/?${encodeURIComponent(text)}`, '_blank');
        setShareTargetRecord(null);
        setIsEditingShareText(false);
    };

    const shareToEmail = (record, mode = 'detail') => {
        const text = getFinalShareText(record, mode);
        const subject = `【山下丸 釣果記録】${(record.date || '').replace(/-/g, '/')}`;
        window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
        setShareTargetRecord(null);
        setIsEditingShareText(false);
    };

    const handleCopyShareText = (record, mode = 'detail') => {
        const text = getFinalShareText(record, mode);
        handleCopyPattern(text);
    };

    // ==========================================
    // AI多角分析処理
    // ==========================================
    const handleRunAiAnalysis = async (record) => {
        const activeApiKey = (userApiKey || '').replace(/[\s\r\n ]/g, '');
        if (!activeApiKey) {
            setToastMessage('APIキーが未入力です。「基本設定」または「システム」でGemini APIキーを設定してください。');
            return;
        }
        setAnalyzingRecordId(record.id);
        setToastMessage(`AI (${selectedAiModel || 'Gemini'}) が釣況・釣り座を多角分析中...`);

        const unit = getUnit(record.targetFish);
        const pSeats = (record.port || []).filter(s => s && s.isVisible !== false);
        const sSeats = (record.starboard || []).filter(s => s && s.isVisible !== false);

        const portAnglers = pSeats.length;
        const starboardAnglers = sSeats.length;
        const portTotal = record.portTotal || 0;
        const starboardTotal = record.starboardTotal || 0;
        const portAvg = portAnglers > 0 ? (portTotal / portAnglers).toFixed(1) : '0.0';
        const starboardAvg = starboardAnglers > 0 ? (starboardTotal / starboardAnglers).toFixed(1) : '0.0';

        const combined = computeCombinedCatchStats(record);
        const overallMax = combined.overallMax;
        const overallTopName = combined.overallTopName;
        const overallMin = combined.overallMin;
        const allCounts = combined.allCounts;

        const secondCounts = allCounts.filter(c => c < overallMax);
        const secondMax = secondCounts.length > 0 ? Math.max(...secondCounts) : null;
        const secondMaxStr = secondMax !== null ? `${secondMax} ${unit}` : 'なし';

        const convertWindToText = (dir, spd) => {
            if (!dir && !spd) return '-';
            const d = dir || '';
            if (!spd) return d ? `${d}の風` : '-';
            const nums = String(spd).match(/\d+/g);
            if (!nums || nums.length === 0) return `${d}の風（${spd}）`;
            const maxVal = Math.max(...nums.map(Number));

            let desc = '穏やか';
            if (maxVal <= 2) desc = 'ナギ';
            else if (maxVal <= 5) desc = 'そよそよと心地よい風';
            else if (maxVal <= 8) desc = 'やや強め';
            else if (maxVal <= 11) desc = '強め';
            else desc = '強風';

            return d ? `${d}の風が${desc}` : `風が${desc}`;
        };

        const windDesc1 = convertWindToText(record.windDir1, record.windSpeed1);
        const windDesc2 = convertWindToText(record.windDir2, record.windSpeed2);

        const promptLines = [
            "あなたはベテラン遊漁船「山下丸」の船長兼データアナリストです。以下の釣果・海況・座席メモデータを精査し、客観的カルテおよび公式HP/日報用のトータル文章を作成してください。",
            "【本日の釣行データ】",
            "- トップ釣果: " + overallMax + " " + unit,
            "- 竿頭: " + (overallTopName || 'なし') + " (" + overallMax + " " + unit + ")",
            "- 二番手釣果: " + secondMaxStr,
            "- 最低釣果（スソ）: " + overallMin + " " + unit + (overallMin === 0 ? "（※0尾のお客様あり）" : ""),
            "- ポイント: " + (record.point || '久里浜沖周辺'),
            "- 潮色: " + (record.tide || '-') + " / 潮回り: " + (record.tideState || '-'),
            "- 天候・風波: 前半[" + (record.weather1 || '-') + ", 風:" + windDesc1 + ", 波:" + (record.waveHeight1 || '-') + "] / 後半[" + (record.weather2 || '-') + ", 風:" + windDesc2 + ", 波:" + (record.waveHeight2 || '-') + "]",
            "- 船長メモ/詳細メモ: " + ((record.detailedMemo || '').replace(/【ポイント履歴】[^\n]*\n?/g, '').trim() || 'なし'),
            "- 左舷状況: 乗船 " + portAnglers + "名 / 合計 " + portTotal + unit + " / 1人平均 " + portAvg + unit + "  座席詳細: " + pSeats.map(s => s.id + "番(" + (s.name || '-') + "):" + (s.count || 0) + unit + " [" + (s.memo || '') + "]").join(', '),
            "- 右舷状況: 乗船 " + starboardAnglers + "名 / 合計 " + starboardTotal + unit + " / 1人平均 " + starboardAvg + unit + "  座席詳細: " + sSeats.map(s => s.id + "番(" + (s.name || '-') + "):" + (s.count || 0) + unit + " [" + (s.memo || '') + "]").join(', '),
            "【指示事項】",
            "【最重要：入力メモの自動校正＆用語・漢字統一ルール】",
            "・提供されたメモや座席メモは現場での入力のため、誤字・脱字・音声入力誤変換が含まれる場合があります。正しく自然な釣行用語・日本語に校正してください。",
            "  - 潮や流れの速度：「早い」➔ 必ず「速い」に修正（例: 潮が早い ➔ 潮が速い）。",
            "  - 魚の混交表現：「混じる」「まじる」➔ 必ず「交じる」に統一。",
            "  - 潮の周期：「潮周り」➔ 必ず「潮回り」に統一。",
            "  - 時合の表記：「時合い」「地合い」➔「時合い」に統一。",
            "1. totalSummaryReport（トータル状況日報）: 本日のポイント、釣況、メモを総括し、公式HPや日報にそのまま掲載できる400字程度の完成された文章を作成してください。",
            "    【文章の構成と臨場感描写（時系列スタイル）】",
            "    ・冒頭は「〇〇沖へと出船しました」「〇〇沖からスタートしました」と簡潔に始め、天候・風・波などの海況は冒頭の1〜2文でサラッと伝える。",
            "    ・文章の主軸（大半）は【時系列の展開や船上の出来事】に充ててください。朝の立ち上がりはどうだったか、魚の活性やアタリの出方、時間帯ごとの変化、メモにある船上の様子などを具体的に厚く生き生きと描写してください。",
            "    ・終盤でトップ釣果（数のみ）と竿頭のお名前（敬称はさん）、および二番手釣果（数字のみ）を紹介し、前向きに締めくくる。",
            "    【段落と改行に関するルール（余白の完全禁止）】",
            "    ・空行（空白行）を挟んだ段落分けや、不自然な空白・余白を作ることは厳禁とします。",
            "    ・文末で次の文へ送るための通常の改行（単一改行）は構いませんが、行と行の間に隙間（空行）を作らずにひと続きの文章として出力してください。",
            "    【風の表現（具体的な風速数値は禁止）】",
            "    ・「風速〇m」「〇〜〇mの風」といった数値は文章中に絶対に出さないこと。提供された風の様子に基づき感覚的な言葉のみで描写すること。",
            "    【天候の表現（機械的な天気推移表現の禁止）】",
            "    ・晴れや曇りがメインの日は、「晴れから曇り」「曇りから晴れ」といった天気予報のような機械的な推移表現は禁止とし、風や波と合わせて「穏やかな釣り日和でした」「気持ちの良い陽気の中」「雲の多い空模様でしたが」等の船長らしい自然な言葉で描写すること。雨や雪が降った場合のみ「あいにくの雨模様」「冷たい雨が降る中」など明確に伝えること。",
            "    【釣果とオデコに関する厳守ルール】",
            (overallMin === 0
                ? "    ・【重要注意：0尾の人がいます】最低釣果が0尾（オデコ）のお客様がいらっしゃいます。船長メモ等に「全員顔を見れた」「全員安打」「全員お土産」等の記述があっても絶対に採用・出力しないでください。「ポイントや筋によってアタリの出方に差が出た」「拾い釣りとなった」等のマイルドな表現に置き換えてください。"
                : "    ・全員が釣れている（0尾がいない）場合は、船長メモにある通り「全員顔を見ることができた」等の表現を自然に用いて構いません。"),
            "    ・「山下丸全体で」「全隻の中で」といった大げさな前置き表現は使わず、シンプルに「本日のトップは〇枚」「竿頭は〇〇さん」「二番手〇枚」と報告すること。",
            "    ・釣果表記は「トップの数」のみを記載し、「〇〜〇」といった範囲表示や「平均釣果」、スソの「0」という数字自体は文章に出さないでください。",
            "    ・竿頭の紹介と敬称：竿頭のお名前を紹介する際は「様」ではなく必ず「さん」付けで統一してください。",
            "    ・日付・時制の表現：「当日」「この日」は禁止、必ず「本日」「今日」を用いる。",
            "    ・海水温度（水温）および水深は文章中に記載しないでください。",
            "    ・サイズについて「〇cm」といった具体的な寸法数値は一切出さない（「良型」「中型主体」等の表現のみ）。",
            "    ・文体は「です・ます調」で統一し、読みやすく温かみのある船長目線でまとめてください。",
            "2. seatBiasAnalysis（座席バイアス分析）: 左右舷の比較において、単純な合計数だけでなく「乗船人数」と「1人あたりの平均釣果」を基準にして考察してください。",
            "必ず以下のJSON形式のみで出力してください（Markdownコードブロックや余計な文字は一切不要）。",
            '{"difficulty":"難易度評価","totalSummaryReport":"トータル状況日報","seatBiasAnalysis":"座席分析","environmentCorrelation":"海況相関","topAnglerFactors":"竿頭勝因","captainAdvice":"船長カルテ"}'
        ];

        const prompt = promptLines.join('\n');

        try {
            const text = await window.callAiText({
                prompt: prompt,
                selectedModel: selectedAiModel,
                isJson: true,
                apiKey: activeApiKey,
                onStatusUpdate: (msg) => setToastMessage(msg)
            });

            let cleanJson = text.trim();
            if (cleanJson.startsWith('```json')) cleanJson = cleanJson.replace(/^```json/, '');
            if (cleanJson.startsWith('```')) cleanJson = cleanJson.replace(/^```/, '');
            if (cleanJson.endsWith('```')) cleanJson = cleanJson.replace(/```$/, '');
            
            const start = cleanJson.indexOf('{');
            const end = cleanJson.lastIndexOf('}');
            if (start !== -1 && end !== -1) {
                cleanJson = cleanJson.substring(start, end + 1);
            }

            const analysisData = JSON.parse(cleanJson);

            if (analysisData && analysisData.totalSummaryReport) {
                analysisData.totalSummaryReport = analysisData.totalSummaryReport
                    .replace(/\r\n/g, '\n')
                    .replace(/\n\s*\n+/g, '\n')
                    .replace(/^[ \t]+/gm, '')
                    .trim();
            }

            setToastMessage('');

            setCurrentAnalysis({ record, data: analysisData });
            const allStored = getAllStoredRecords();
            const updatedAll = allStored.map(r => r.id === record.id ? { ...r, aiAnalysisResult: analysisData } : r);
            localStorage.setItem('fishing_records', JSON.stringify(updatedAll));
            setRecords(prev => prev.map(r => r.id === record.id ? { ...r, aiAnalysisResult: analysisData } : r));
            setShowAnalysisModal(true);
            autoBackupToCloudSilently(record.id, updatedAll);
        } catch (e) {
            console.error("AI Analysis Error:", e);
            const msg = (e && e.message) ? e.message : String(e);
            const lowerMsg = msg.toLowerCase();
            let userFriendlyMsg = '';

            if (lowerMsg.includes('429') || lowerMsg.includes('quota') || lowerMsg.includes('resource_exhausted')) {
                userFriendlyMsg = '【AIアクセス制限（429）】\n短時間にアクセスが集中しました。\n数秒待ってから再度お試しください。';
            } else if (lowerMsg.includes('500') || lowerMsg.includes('503') || lowerMsg.includes('service unavailable') || lowerMsg.includes('overloaded')) {
                userFriendlyMsg = '【サーバー混雑（503）】\nAIサーバーが一時的に混み合っています。\nしばらく待ってからお試しください。';
            } else if (lowerMsg.includes('api_key') || lowerMsg.includes('invalid') || lowerMsg.includes('403') || lowerMsg.includes('permission')) {
                userFriendlyMsg = `【APIキー・認証エラー】\nキーが無効か、Tier 1プロジェクトの権限を確認してください。\n詳細: ${msg}`;
            } else if (lowerMsg.includes('failed to fetch') || lowerMsg.includes('network') || lowerMsg.includes('timeout')) {
                userFriendlyMsg = `【通信・ネットワークエラー】\n電波が途切れたか不安定です。\n詳細: ${msg}`;
            } else {
                userFriendlyMsg = `【分析エラー】\n詳細: ${msg}`;
            }

            setToastMessage(userFriendlyMsg);
        } finally {
            setAnalyzingRecordId(null);
        }
    };

    const copyAnalysisText = () => {
        if (!currentAnalysis?.data) return;
        const d = currentAnalysis.data;
        const r = currentAnalysis.record;
        let text = `【山下丸 釣況AI多角分析カルテ】\n日付: ${r.date} (${r.targetFish || ''})\n\n■ 釣況難易度\n${d.difficulty}\n\n`;
        if (d.totalSummaryReport) {
            text += `■ トータル状況日報（総括）\n${d.totalSummaryReport}\n\n`;
        }
        text += `■ 釣り座・座席バイアス分析\n${d.seatBiasAnalysis}\n\n■ 海況・潮時相関\n${d.environmentCorrelation}\n\n■ 竿頭の勝因考察\n${d.topAnglerFactors}\n\n■ 次回攻略への提言・船長カルテ\n${d.captainAdvice}`;
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try {
            document.execCommand('copy');
            setToastMessage('分析レポートをコピーしました！');
        } catch (e) {}
        document.body.removeChild(ta);
    };

    const past12MonthsList = React.useMemo(() => {
        const list = [];
        const now = new Date();
        for (let i = 0; i < 12; i++) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            list.push({ val: `${y}-${m}`, label: `${y}年${m}月` });
        }
        return list;
    }, []);

    const past10YearsList = React.useMemo(() => {
        const list = [];
        const currentYear = new Date().getFullYear();
        for (let i = 0; i < 10; i++) {
            const y = currentYear - i;
            list.push({ val: String(y), label: `${y}年` });
        }
        return list;
    }, []);

    const filteredRecords = React.useMemo(() => {
        if (!searchQuery) {
            return [...records].sort((a, b) => {
                if (sortOrder === 'top_desc') return (b.max || 0) - (a.max || 0);
                if (sortOrder === 'top_asc') return (a.max || 0) - (b.max || 0);
                return new Date(b.date) - new Date(a.date);
            });
        }

        const rawQ = searchQuery.trim();
        const cleanQ = rawQ.endsWith('さん') && rawQ.length > 2 ? rawQ.slice(0, -2).trim() : rawQ;
        const q = cleanQ.toLowerCase();

        return records.filter(r => {
            const seatNames = [
                ...(r.port || []).map(s => (s.name || '').trim()),
                ...(r.starboard || []).map(s => (s.name || '').trim())
            ].filter(Boolean);

            const topNames = (r.topAnglerName || '')
                .split(/[・,\s]+/)
                .map(n => n.trim())
                .filter(Boolean);

            const allNames = [...seatNames, ...topNames];

            const isNameMatched = allNames.some(name => {
                const lowerName = name.toLowerCase();
                if (lowerName === q) return true;
                const parts = lowerName.split(/[\s ]+/);
                if (parts[0] === q) return true;
                if (q.length >= 2 && lowerName.startsWith(q)) return true;
                return false;
            });

            if (isNameMatched) return true;

            const portMemos = (r.port || []).map(s => s.memo || '').join(' ');
            const starboardMemos = (r.starboard || []).map(s => s.memo || '').join(' ');

            const targetText = [
                r.date, (r.date || '').replace(/-/g, '/'), r.targetFish, r.point,
                r.weather1, r.weather2,
                r.detailedMemo, portMemos, starboardMemos
            ].join(' ').toLowerCase();

            return targetText.includes(q);
        }).sort((a, b) => {
            if (sortOrder === 'top_desc') return (b.max || 0) - (a.max || 0);
            if (sortOrder === 'top_asc') return (a.max || 0) - (b.max || 0);
            return new Date(b.date) - new Date(a.date);
        });
    }, [records, searchQuery, sortOrder]);

    return (
        <div className="max-w-md mx-auto min-h-[100dvh] flex flex-col relative overflow-hidden bg-gray-100 dark:bg-slate-900">
            {toastMessage && (
                <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/60 p-4 animate-[fadeIn_0.15s_ease-out]" onClick={() => setToastMessage('')}>
                    <div 
                        className="relative bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 text-white p-5 rounded-2xl shadow-2xl border-2 border-blue-400/80 max-w-xs sm:max-w-sm w-full text-center flex flex-col items-center space-y-4 backdrop-blur-md" 
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button 
                            onClick={() => setToastMessage('')} 
                            className="absolute top-2.5 right-2.5 w-7 h-7 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-blue-200 font-bold text-sm"
                            aria-label="閉じる"
                        >
                            ✕
                        </button>
                        <div className="text-sm sm:text-base font-bold leading-relaxed whitespace-pre-wrap break-words break-all pt-2 px-1 text-slate-100 max-h-[60vh] overflow-y-auto no-scrollbar">
                            {toastMessage}
                        </div>
                        <button 
                            onClick={() => setToastMessage('')} 
                            className="w-full bg-sky-500 hover:bg-sky-400 active:bg-sky-600 text-white font-black py-2.5 rounded-xl shadow-md transition-all text-sm"
                        >
                            OK
                        </button>
                    </div>
                </div>
            )}

            {/* 共有選択ポップアップモーダル（簡易版 / 詳細版 切り替え ＆ プレビュー・直接編集対応） */}
            {shareTargetRecord && (
                <div 
                    className="fixed inset-0 z-[140] flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 animate-[fadeIn_0.15s_ease-out]" 
                    onClick={() => {
                        setShareTargetRecord(null);
                        setIsEditingShareText(false);
                    }}
                >
                    <div 
                        className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border-2 border-sky-400 dark:border-slate-600 w-full max-w-sm flex flex-col max-h-[88dvh] overflow-hidden" 
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-4 py-3 border-b border-gray-200 dark:border-slate-700 flex justify-between items-center bg-sky-50 dark:bg-slate-900/70 shrink-0">
                            <div className="flex items-center gap-1.5">
                                <span className="text-lg">📤</span>
                                <h3 className="font-black text-slate-800 dark:text-slate-100 text-base">
                                    共有形式の選択
                                </h3>
                            </div>
                            <button 
                                type="button"
                                onClick={() => {
                                    setShareTargetRecord(null);
                                    setIsEditingShareText(false);
                                }} 
                                className="w-8 h-8 rounded-xl bg-slate-200 hover:bg-rose-500 hover:text-white dark:bg-slate-700 dark:hover:bg-rose-600 text-slate-800 dark:text-white font-black text-sm flex items-center justify-center active:scale-90 transition-all select-none"
                                aria-label="閉じる"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="p-3 bg-gray-50 dark:bg-slate-900/40 border-b border-gray-200 dark:border-slate-700 shrink-0">
                            <div className="grid grid-cols-2 gap-1.5 p-1 bg-gray-200/80 dark:bg-slate-950 rounded-xl">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShareFormatMode('simple');
                                        setIsEditingShareText(false);
                                    }}
                                    className={`py-2.5 px-2 rounded-lg text-xs sm:text-sm font-black transition-all flex flex-col items-center justify-center leading-tight select-none ${
                                        shareFormatMode === 'simple'
                                            ? 'bg-sky-600 text-white shadow-sm'
                                            : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200'
                                    }`}
                                >
                                    <span>⚡ 簡易版</span>
                                    <span className={`text-[10px] font-bold mt-0.5 ${shareFormatMode === 'simple' ? 'text-sky-100' : 'opacity-70'}`}>
                                        スタッフ報告用
                                    </span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShareFormatMode('detail');
                                        setIsEditingShareText(false);
                                    }}
                                    className={`py-2.5 px-2 rounded-lg text-xs sm:text-sm font-black transition-all flex flex-col items-center justify-center leading-tight select-none ${
                                        shareFormatMode === 'detail'
                                            ? 'bg-sky-600 text-white shadow-sm'
                                            : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200'
                                    }`}
                                >
                                    <span>📋 詳細版</span>
                                    <span className={`text-[10px] font-bold mt-0.5 ${shareFormatMode === 'detail' ? 'text-sky-100' : 'opacity-70'}`}>
                                        全座席・詳細記録
                                    </span>
                                </button>
                            </div>
                        </div>

                        <div className="p-3 flex-1 overflow-y-auto no-scrollbar bg-white dark:bg-slate-800 flex flex-col">
                            <div className="flex justify-between items-center mb-1.5 gap-2 shrink-0">
                                <span className="text-xs font-black text-slate-500 dark:text-slate-400">
                                    送信内容プレビュー
                                </span>
                                <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => handleCopyShareText(shareTargetRecord, shareFormatMode)}
                                        className="px-2.5 py-1 rounded-lg text-xs font-black bg-sky-100 hover:bg-sky-200 dark:bg-sky-950/80 dark:hover:bg-sky-900 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-700 flex items-center gap-1 active:scale-95 transition-all select-none shadow-2xs"
                                    >
                                        <span>📋</span>
                                        <span>コピー</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (isEditingShareText) {
                                                setIsEditingShareText(false);
                                            } else {
                                                setEditedShareText(getActiveShareText(shareTargetRecord, shareFormatMode));
                                                setIsEditingShareText(true);
                                            }
                                        }}
                                        className={`px-2.5 py-1 rounded-lg text-xs font-black border flex items-center gap-1 active:scale-95 transition-all select-none shadow-2xs ${
                                            isEditingShareText
                                                ? 'bg-amber-500 text-white border-amber-600'
                                                : 'bg-amber-50 hover:bg-amber-100 dark:bg-slate-700 dark:hover:bg-slate-600 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-slate-500'
                                        }`}
                                    >
                                        <span>{isEditingShareText ? '↺' : '✏️'}</span>
                                        <span>{isEditingShareText ? '元に戻す' : '編集'}</span>
                                    </button>
                                </div>
                            </div>

                            {isEditingShareText ? (
                                <textarea
                                    value={editedShareText}
                                    onChange={(e) => setEditedShareText(e.target.value)}
                                    rows={9}
                                    className="w-full flex-1 min-h-[190px] p-3 rounded-xl bg-amber-50/40 dark:bg-slate-900 border-2 border-amber-400 dark:border-amber-600 text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 font-sans leading-relaxed focus:outline-none resize-none"
                                    autoFocus
                                />
                            ) : (
                                <pre className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 whitespace-pre-wrap font-sans leading-relaxed select-all">
                                    {getActiveShareText(shareTargetRecord, shareFormatMode)}
                                </pre>
                            )}
                        </div>

                        <div className="p-3 bg-gray-50 dark:bg-slate-900/70 border-t border-gray-200 dark:border-slate-700 shrink-0">
                            <div className="grid grid-cols-2 gap-2">
                                <button 
                                    type="button"
                                    onClick={() => shareToLine(shareTargetRecord, shareFormatMode)} 
                                    className="bg-[#06C755] hover:bg-[#05b34c] text-white py-3 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all select-none"
                                >
                                    <IconLine /> LINEで送る
                                </button>
                                <button 
                                    type="button"
                                    onClick={() => shareToEmail(shareTargetRecord, shareFormatMode)} 
                                    className="bg-sky-600 hover:bg-sky-700 text-white py-3 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all select-none"
                                >
                                    <IconMail /> メールで送る
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {recordToDelete && (
                <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-[fadeIn_0.15s_ease-out]" onClick={() => setRecordToDelete(null)}>
                    <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-2xl border-2 border-red-300 dark:border-red-800 w-full max-w-xs text-center space-y-4" onClick={(e) => e.stopPropagation()}>
                        <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 mx-auto flex items-center justify-center shadow-inner">
                            <IconTrash className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className="text-base font-black text-gray-800 dark:text-slate-100">記録を削除しますか？</h3>
                            <p className="text-xs font-bold text-gray-500 dark:text-slate-400 mt-1 leading-relaxed">
                                {recordToDelete.date} {getDayOfWeek(recordToDelete.date)}<br/>
                                {recordToDelete.targetFish ? `【${recordToDelete.targetFish}】` : ''}の釣果記録を削除します。<br/>
                                <span className="text-red-500 text-[11px]">※この操作は元に戻せません</span>
                            </p>
                        </div>
                        <div className="flex gap-2 pt-1">
                            <button
                                onClick={() => {
                                    handleDeleteRecord(recordToDelete.id);
                                    setRecordToDelete(null);
                                }}
                                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-black py-2.5 rounded-xl text-xs shadow active:scale-95 transition-all"
                            >
                                削除する
                            </button>
                            <button
                                onClick={() => setRecordToDelete(null)}
                                className="flex-1 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-700 dark:text-slate-200 font-black py-2.5 rounded-xl text-xs border border-gray-200 dark:border-slate-600 transition-all"
                            >
                                キャンセル
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <SettingsPanel
                isSettingsOpen={isSettingsOpen}
                setIsSettingsOpen={setIsSettingsOpen}
                portCount={portSeatCount}
                starboardCount={starboardSeatCount}
                onCountChange={handleSeatCountChange}
                portSeats={portSeats}
                starboardSeats={starboardSeats}
                setPortSeats={setPortSeats}
                setStarboardSeats={setStarboardSeats}
                point={point}
                setPoint={setPoint}
                waterTemp={waterTemp}
                setWaterTemp={setWaterTemp}
                waterDepth={waterDepth}
                setWaterDepth={setWaterDepth}
                tide={tide}
                setTide={setTide}
                tideState={tideState}
                setTideState={setTideState}
                moonAge={moonAge}
                setMoonAge={setMoonAge}
                highTide1={highTide1}
                setHighTide1={setHighTide1}
                highTide2={highTide2}
                setHighTide2={setHighTide2}
                lowTide1={lowTide1}
                setLowTide1={setLowTide1}
                lowTide2={lowTide2}
                setLowTide2={setLowTide2}
                weather1={weather1}
                setWeather1={setWeather1}
                weather2={weather2}
                setWeather2={setWeather2}
                windDir1={windDir1}
                setWindDir1={setWindDir1}
                windDir2={windDir2}
                setWindDir2={setWindDir2}
                windSpeed1={windSpeed1}
                setWindSpeed1={setWindSpeed1}
                windSpeed2={windSpeed2}
                setWindSpeed2={setWindSpeed2}
                waveHeight1={waveHeight1}
                setWaveHeight1={setWaveHeight1}
                waveHeight2={waveHeight2}
                setWaveHeight2={setWaveHeight2}
                theme={theme}
                setTheme={handleSetTheme}
                targetFish={targetFish}
                setTargetFish={setTargetFish}
                date={date}
                setToastMessage={setToastMessage}
                onFactoryReset={() => { setRecords([]); localStorage.clear(); setToastMessage('初期化完了'); }}
                records={records}
                setRecords={setRecords}
                userApiKey={userApiKey}
                setUserApiKey={setUserApiKey}
                selectedAiModel={selectedAiModel}
                setSelectedAiModel={setSelectedAiModel}
                aiModelList={window.AI_MODEL_LIST || []}
                gasBackupUrl={gasBackupUrl}
                setGasBackupUrl={setGasBackupUrl}
            />

            <AiInputWizardModal
                showAiInputModal={showAiInputModal}
                setShowAiInputModal={setShowAiInputModal}
                aiCurrentStep={aiCurrentStep}
                setAiCurrentStep={setAiCurrentStep}
                wizardSteps={wizardSteps}
                aiInputData={aiInputData}
                setAiInputData={setAiInputData}
                targetRecordForAi={targetRecordForAi}
                updateAiInputForRecord={updateAiInputForRecord}
                userApiKey={userApiKey}
                setUserApiKey={setUserApiKey}
                handleAiGenerate={handleAiGenerate}
            />

            <AiResultModal
                showAiModal={showAiModal}
                setShowAiModal={setShowAiModal}
                aiGeneratedPatterns={aiGeneratedPatterns}
                aiGeneratedText={aiGeneratedText}
                handleCopyPattern={handleCopyPattern}
                onRecreate={() => {
                    setShowAiModal(false);
                    if (targetRecordForAi) {
                        setAiInputData({
                            condition: targetRecordForAi.aiInput_condition || '',
                            scenery: targetRecordForAi.aiInput_scenery || '',
                            tide: targetRecordForAi.aiInput_tide || '',
                            activity: targetRecordForAi.aiInput_activity || '',
                            episode: targetRecordForAi.aiInput_episode || '',
                            size: targetRecordForAi.aiInput_size || '',
                            topAngler: targetRecordForAi.aiInput_topAngler || '',
                            patterns: targetRecordForAi.aiInput_patterns || [1]
                        });
                        setAiCurrentStep(0);
                        setShowAiInputModal(true);
                    }
                }}
            />

            <AiAnalysisModal
                showAnalysisModal={showAnalysisModal}
                setShowAnalysisModal={setShowAnalysisModal}
                currentAnalysis={currentAnalysis}
                handleRunAiAnalysis={handleRunAiAnalysis}
                copyAnalysisText={copyAnalysisText}
                handleCopyPattern={handleCopyPattern}
                isAnalyzing={analyzingRecordId === (currentAnalysis?.record?.id)}
            />

            <ShareImageModal
                record={shareImageRecord}
                onClose={() => setShareImageRecord(null)}
                setToastMessage={setToastMessage}
            />

            <MemoModalWithTags
                showMemoModal={showMemoModal}
                setShowMemoModal={setShowMemoModal}
                tempMemo={tempMemo}
                setTempMemo={setTempMemo}
                onAutoSave={handleAutoSaveMemo}
                targetFish={memoTargetFish}
            />

            {/* ヘッダー */}
            <div 
                onTouchStart={handleSwipeStart}
                onTouchEnd={handleSwipeEnd}
                className="sticky top-0 z-20 shadow-md bg-gradient-to-r from-blue-900 via-blue-600 to-blue-900 dark:from-slate-950 dark:via-blue-950 dark:to-slate-950 text-white px-3 py-2 flex justify-between items-center border-b border-transparent dark:border-slate-800/80 transition-colors select-none"
            >
                <div className="w-8 shrink-0"></div>
                <div className="flex flex-col items-center justify-center flex-1 max-w-[320px] -translate-x-3.5 sm:-translate-x-5">
                    <img 
                        src="./text_logo.png" 
                        alt="山下丸" 
                        className="h-12 sm:h-14 w-auto max-w-[270px] object-contain object-center drop-shadow-md transition-all"
                        onError={(e) => {
                            e.target.style.display = 'none';
                            const fallback = document.getElementById('header-text-fallback');
                            if (fallback) fallback.style.display = 'block';
                        }}
                    />
                    <span 
                        id="header-text-fallback" 
                        style={{ display: 'none', fontFamily: "'Yuji Boku', serif", fontSize: "2.2em", fontWeight: "900", letterSpacing: "0.25em" }}
                    >
                        山下丸
                    </span>
                    <span className="font-sans font-extrabold text-sm sm:text-base tracking-tight text-sky-300 drop-shadow-sm mt-0.5 uppercase">
                        {activeTab === 'history' ? 'SeaNote Archive' : activeTab === 'counter' ? 'Count Fish' : 'CatchLog Pro'}
                    </span>
                </div>
                <button 
                    type="button"
                    onClick={() => setIsSettingsOpen(true)} 
                    className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/10 active:bg-white/20 active:scale-95 transition-all shrink-0 select-none"
                    title="設定を開く"
                    aria-label="設定"
                >
                    <IconSettings className="w-7 h-7 text-white/95 drop-shadow-xs" />
                </button>
            </div>

            {/* メインスクロールエリア */}
            <div id="main-scroll-container" className="flex-1 flex flex-col overflow-y-auto p-3 sm:p-4 pb-36 no-scrollbar bg-sky-50 dark:bg-slate-900">
                {activeTab === 'input' && (
                    <div className="space-y-3 animate-[fadeIn_0.2s_ease-out]">
                        <div className="bg-blue-100 dark:bg-slate-800 rounded-xl p-3.5 shadow-sm border border-blue-200 dark:border-slate-700 flex flex-col gap-2.5">
                            <div className="flex justify-between items-center">
                                <input 
                                    type="date" 
                                    className="border border-stone-300 dark:border-slate-500 rounded-lg px-3 py-1.5 text-lg sm:text-xl font-black bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-100 shadow-2xs" 
                                    value={date} 
                                    onChange={(e) => setDate(e.target.value)} 
                                />
                                <span className="text-base sm:text-lg font-black text-sky-700 dark:text-sky-400">
                                    {targetFish || '釣り物未設定'}
                                </span>
                            </div>

                            {(point || waterDepth || waterTemp || tide || tideState || weather1 || windDir1 || windSpeed1) && (
                                <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 text-sm sm:text-base font-bold text-stone-800 dark:text-slate-200 pt-2 border-t border-stone-200 dark:border-slate-800 leading-normal">
                                    {point && <span className="font-black text-slate-800 dark:text-slate-100">{point}</span>}
                                    {waterDepth && <span>{waterDepth}m</span>}
                                    {waterTemp && <span>{waterTemp}℃</span>}
                                    {tide && <span>{tide}</span>}
                                    {tideState && <span>{tideState}</span>}
                                    {weather1 && <span>{weather1}{weather2 && weather1 !== weather2 ? `→${weather2}` : ''}</span>}
                                    {(() => {
                                        const f1 = (windDir1 || windSpeed1) ? `${windDir1 || ''}${windSpeed1 ? `(${windSpeed1})` : ''}` : '';
                                        const f2 = (windDir2 || windSpeed2) ? `${windDir2 || ''}${windSpeed2 ? `(${windSpeed2})` : ''}` : '';
                                        if (!f1 && !f2) return null;
                                        if (f1 && f2 && f1 !== f2) return <span>{f1}→{f2}</span>;
                                        return <span>{f1 || f2}</span>;
                                    })()}
                                </div>
                            )}
                        </div>

                        <div className="space-y-2 mb-2 select-none">
                            <div className="flex items-center justify-between gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setInputSide(inputSide === 'port' ? 'both' : 'port')}
                                    className={`flex-1 py-2 px-2.5 rounded-lg text-sm font-black border transition-all flex items-center justify-center gap-1 active:scale-95 ${
                                        inputSide === 'port'
                                            ? 'bg-red-500 text-white border-red-600 shadow-sm ring-2 ring-red-300 dark:ring-red-950 dark:border-red-700'
                                            : inputSide === 'both'
                                            ? 'bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 border-red-200 dark:border-red-950/60 hover:bg-red-100'
                                            : 'bg-gray-100 dark:bg-slate-800/80 text-gray-400 dark:text-slate-500 border-gray-200 dark:border-slate-800 opacity-60'
                                    }`}
                                >
                                    <span>左舷</span>
                                    {inputSide === 'port' && <span className="text-[11px] font-bold bg-white/20 px-1 rounded">のみ</span>}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setInputSide('both')}
                                    className={`px-4 py-2 rounded-lg text-sm font-black border transition-all active:scale-95 shrink-0 ${
                                        inputSide === 'both'
                                            ? 'bg-sky-100/70 dark:bg-slate-800 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-700 shadow-2xs'
                                            : 'bg-transparent text-gray-400 dark:text-slate-500 border-transparent hover:text-gray-600'
                                    }`}
                                >
                                    両舷
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setInputSide(inputSide === 'starboard' ? 'both' : 'starboard')}
                                    className={`flex-1 py-2 px-2.5 rounded-lg text-sm font-black border transition-all flex items-center justify-center gap-1 active:scale-95 ${
                                        inputSide === 'starboard'
                                            ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm ring-2 ring-emerald-300 dark:ring-emerald-950 dark:border-emerald-700'
                                            : inputSide === 'both'
                                            ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-950/60 hover:bg-emerald-100'
                                            : 'bg-gray-100 dark:bg-slate-800/80 text-gray-400 dark:text-slate-500 border-gray-200 dark:border-slate-800 opacity-60'
                                    }`}
                                >
                                    <span>右舷</span>
                                    {inputSide === 'starboard' && <span className="text-[11px] font-bold bg-white/20 px-1 rounded">のみ</span>}
                                </button>
                            </div>

                            {(portSeats.length > 0 || starboardSeats.length > 0) && (
                                isEditingSeats ? (
                                    <div className="flex items-center justify-between px-3 py-2 rounded-xl border bg-amber-50 dark:bg-slate-800 border-amber-300 dark:border-slate-700 shadow-xs animate-[fadeIn_0.15s_ease-out]">
                                        <span className="text-sm font-black text-amber-900 dark:text-amber-300 flex items-center gap-1">
                                            <span>⚠️ 座席の編集中</span>
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setIsEditingSeats(false)}
                                            className="px-4 py-1.5 rounded-lg text-sm font-black bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white border border-amber-700 shadow-xs active:scale-95 transition-all flex items-center gap-1.5"
                                        >
                                            <span className="text-base leading-none">✓</span>
                                            <span>完了</span>
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex justify-end">
                                        <button
                                            type="button"
                                            onClick={() => setIsEditingSeats(true)}
                                            className="px-3.5 py-1.5 rounded-xl text-sm font-black bg-white hover:bg-gray-50 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-800 dark:text-slate-100 border border-gray-300 dark:border-slate-600 shadow-2xs active:scale-95 transition-all flex items-center gap-1.5"
                                        >
                                            <span className="text-sky-600 dark:text-sky-400 text-base leading-none">⚓</span>
                                            <span>座席を編集</span>
                                        </button>
                                    </div>
                                )
                            )}
                        </div>

                        {portSeats.length === 0 && starboardSeats.length === 0 ? (
                            <div className="my-6 p-6 bg-white dark:bg-slate-800 rounded-2xl border-2 border-dashed border-sky-300 dark:border-slate-600 shadow-sm text-center flex flex-col items-center justify-center space-y-4 animate-[fadeIn_0.2s_ease-out]">
                                <div className="w-16 h-16 rounded-full bg-sky-100 dark:bg-sky-950/60 flex items-center justify-center text-3xl shadow-inner">
                                    ⚙️
                                </div>
                                <div className="space-y-1">
                                    <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                                        本日の準備を始めましょう
                                    </h3>
                                    <p className="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400">
                                        左右舷の席数や釣り物がまだ設定されていません
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setIsSettingsOpen(true)}
                                    className="w-full max-w-xs py-3.5 px-4 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 active:from-sky-600 active:to-blue-700 text-white font-black text-sm sm:text-base rounded-xl shadow-md active:scale-95 transition-all flex items-center justify-center gap-2 select-none"
                                >
                                    <span>👉</span>
                                    <span>本日の基本設定を入力する</span>
                                </button>
                                <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500">
                                    ※右上の ⚙️ アイコンからも設定できます
                                </span>
                            </div>
                        ) : (
                            <div className={inputSide === 'both' ? "grid grid-cols-2 gap-2" : "space-y-2"}>
                                {(inputSide === 'both' || inputSide === 'port') && (
                                    <div className="space-y-2">
                                        {portSeats.map((s, i) => (
                                            <div key={`p-wrapper-${i}`} className="space-y-1">
                                                {isEditingSeats && (
                                                    <div className="flex justify-between items-center px-2 py-1.5 bg-gray-100 dark:bg-slate-800/90 rounded-lg border border-gray-300 dark:border-slate-700 animate-[fadeIn_0.15s_ease-out]">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                if (portSeats.length >= 15) {
                                                                    setToastMessage('左舷の最大席数（15席）に達しています');
                                                                    return;
                                                                }
                                                                const newSeats = [...portSeats];
                                                                newSeats.splice(i, 0, { id: i + 1, name: '', count: '', memo: '', isVisible: true });
                                                                const renumbered = newSeats.map((seat, idx) => ({ ...seat, id: idx + 1 }));
                                                                setPortSeats(renumbered);
                                                                setPortSeatCount(String(renumbered.length));
                                                                localStorage.setItem('port_seat_count', String(renumbered.length));
                                                                setToastMessage(`左舷 ${i + 1}番に追加しました（後ろの席はズレました）`);
                                                            }}
                                                            className="text-xs sm:text-sm font-black text-gray-700 hover:text-black dark:text-slate-200 dark:hover:text-white flex items-center gap-1 active:scale-95"
                                                        >
                                                            <span>＋</span>
                                                            <span>{i + 1}番に追加</span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                const targetName = s.name ? `「${s.name}さん」の席` : `${i + 1}番席`;
                                                                if (!window.confirm(`左舷 ${targetName} を削除しますか？\n（後ろの席が前に詰まります）`)) return;
                                                                const newSeats = [...portSeats];
                                                                newSeats.splice(i, 1);
                                                                const renumbered = newSeats.map((seat, idx) => ({ ...seat, id: idx + 1 }));
                                                                setPortSeats(renumbered);
                                                                setPortSeatCount(String(renumbered.length));
                                                                localStorage.setItem('port_seat_count', String(renumbered.length));
                                                                setToastMessage(`左舷 ${i + 1}番を削除しました（後ろの席が詰まりました）`);
                                                            }}
                                                            className="text-xs sm:text-sm font-black text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 flex items-center gap-1 active:scale-95"
                                                        >
                                                            <span>✕</span>
                                                            <span>{i + 1}番を削除</span>
                                                        </button>
                                                    </div>
                                                )}
                                                <SeatInput side="port" seat={s} index={i} onSeatChange={handleSeatChange} onCountDelta={handleCountDelta} viewMode={inputSide} onToggleVisibility={handleToggleVisibility} />
                                            </div>
                                        ))}

                                        {isEditingSeats && portSeats.length < 15 && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const nextNum = portSeats.length + 1;
                                                    const newSeats = [...portSeats, { id: nextNum, name: '', count: '', memo: '', isVisible: true }];
                                                    setPortSeats(newSeats);
                                                    setPortSeatCount(String(newSeats.length));
                                                    localStorage.setItem('port_seat_count', String(newSeats.length));
                                                    setToastMessage(`左舷大ドモに ${nextNum}番席を追加しました`);
                                                }}
                                                className="w-full py-2 border border-dashed border-gray-300 dark:border-slate-700 rounded-xl text-xs sm:text-sm font-black text-gray-700 dark:text-slate-300 bg-gray-50/80 hover:bg-gray-100 dark:bg-slate-800/50 dark:hover:bg-slate-800 flex items-center justify-center gap-1 active:scale-95 transition-all"
                                            >
                                                <span>＋ 大ドモに追加</span>
                                            </button>
                                        )}
                                    </div>
                                )}

                                {(inputSide === 'both' || inputSide === 'starboard') && (
                                    <div className="space-y-2">
                                        {starboardSeats.map((s, i) => (
                                            <div key={`s-wrapper-${i}`} className="space-y-1">
                                                {isEditingSeats && (
                                                    <div className="flex justify-between items-center px-2 py-1.5 bg-gray-100 dark:bg-slate-800/90 rounded-lg border border-gray-300 dark:border-slate-700 animate-[fadeIn_0.15s_ease-out]">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                if (starboardSeats.length >= 15) {
                                                                    setToastMessage('右舷の最大席数（15席）に達しています');
                                                                    return;
                                                                }
                                                                const newSeats = [...starboardSeats];
                                                                newSeats.splice(i, 0, { id: i + 1, name: '', count: '', memo: '', isVisible: true });
                                                                const renumbered = newSeats.map((seat, idx) => ({ ...seat, id: idx + 1 }));
                                                                setStarboardSeats(renumbered);
                                                                setStarboardSeatCount(String(renumbered.length));
                                                                localStorage.setItem('starboard_seat_count', String(renumbered.length));
                                                                setToastMessage(`右舷 ${i + 1}番に追加しました（後ろの席はズレました）`);
                                                            }}
                                                            className="text-xs sm:text-sm font-black text-gray-700 hover:text-black dark:text-slate-200 dark:hover:text-white flex items-center gap-1 active:scale-95"
                                                        >
                                                            <span>＋</span>
                                                            <span>{i + 1}番に追加</span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                const targetName = s.name ? `「${s.name}さん」の席` : `${i + 1}番席`;
                                                                if (!window.confirm(`右舷 ${targetName} を削除しますか？\n（後ろの席が前に詰まります）`)) return;
                                                                const newSeats = [...starboardSeats];
                                                                newSeats.splice(i, 1);
                                                                const renumbered = newSeats.map((seat, idx) => ({ ...seat, id: idx + 1 }));
                                                                setStarboardSeats(renumbered);
                                                                setStarboardSeatCount(String(renumbered.length));
                                                                localStorage.setItem('starboard_seat_count', String(renumbered.length));
                                                                setToastMessage(`右舷 ${i + 1}番を削除しました（後ろの席が詰まりました）`);
                                                            }}
                                                            className="text-xs sm:text-sm font-black text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 flex items-center gap-1 active:scale-95"
                                                        >
                                                            <span>✕</span>
                                                            <span>{i + 1}番を削除</span>
                                                        </button>
                                                    </div>
                                                )}
                                                <SeatInput side="starboard" seat={s} index={i} onSeatChange={handleSeatChange} onCountDelta={handleCountDelta} viewMode={inputSide} onToggleVisibility={handleToggleVisibility} />
                                            </div>
                                        ))}

                                        {isEditingSeats && starboardSeats.length < 15 && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const nextNum = starboardSeats.length + 1;
                                                    const newSeats = [...starboardSeats, { id: nextNum, name: '', count: '', memo: '', isVisible: true }];
                                                    setStarboardSeats(newSeats);
                                                    setStarboardSeatCount(String(newSeats.length));
                                                    localStorage.setItem('starboard_seat_count', String(newSeats.length));
                                                    setToastMessage(`右舷大ドモに ${nextNum}番席を追加しました`);
                                                }}
                                                className="w-full py-2 border border-dashed border-gray-300 dark:border-slate-700 rounded-xl text-xs sm:text-sm font-black text-gray-700 dark:text-slate-300 bg-gray-50/80 hover:bg-gray-100 dark:bg-slate-800/50 dark:hover:bg-slate-800 flex items-center justify-center gap-1 active:scale-95 transition-all"
                                            >
                                                <span>＋ 大ドモに追加</span>
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                        <div className="h-16 shrink-0 pointer-events-none"></div>
                    </div>
                )}

                {activeTab === 'counter' && (
                    <div className="flex flex-col flex-1 space-y-3 animate-[fadeIn_0.2s_ease-out]">
                        {(() => {
                            const stats = getTopAnglerDetails(portSeats, starboardSeats);
                            const unit = getUnit(targetFish);

                            const allSeats = [...(portSeats || []), ...(starboardSeats || [])];
                            const totalCount = allSeats.reduce((sum, s) => sum + (s.isVisible !== false ? (parseInt(s.count, 10) || 0) : 0), 0);

                            const scoreText = stats.anglers > 0 ? `${stats.min}〜${stats.max}` : '-';

                            const topCount = stats.topNames.length;
                            const topCombinedName = stats.topNames.join('・');
                            let nameSizeClass = 'text-lg sm:text-xl';

                            if (topCount === 0) {
                                nameSizeClass = 'text-xl text-gray-400';
                            } else if (topCount === 1) {
                                if (topCombinedName.length <= 4) {
                                    nameSizeClass = 'text-2xl sm:text-3xl';
                                } else if (topCombinedName.length <= 7) {
                                    nameSizeClass = 'text-xl sm:text-2xl';
                                } else {
                                    nameSizeClass = 'text-base sm:text-lg';
                                }
                            } else if (topCount === 2) {
                                nameSizeClass = topCombinedName.length > 8 ? 'text-sm' : 'text-base sm:text-lg';
                            } else {
                                nameSizeClass = 'text-xs sm:text-sm';
                            }

                            return (
                                <div className="bg-blue-100 dark:bg-slate-800 rounded-xl p-3 shadow-sm border border-blue-200 dark:border-slate-700 flex justify-between items-stretch min-h-[80px] shrink-0">
                                    <div className="w-1/2 flex flex-col items-center justify-center border-r border-blue-200 dark:border-slate-700 px-2 min-w-0">
                                        <span className="text-xs font-bold text-blue-600 dark:text-sky-400 uppercase tracking-wider mb-0.5">
                                            現在の釣果
                                        </span>
                                        <div className="flex items-baseline justify-center gap-1.5 w-full truncate">
                                            <span className="text-3xl sm:text-4xl font-black text-blue-900 dark:text-slate-100 tracking-tight leading-none">
                                                {scoreText}
                                            </span>
                                            <span className="text-base sm:text-lg font-black text-blue-900 dark:text-slate-100 shrink-0">
                                                {unit}
                                            </span>
                                            {totalCount > 0 && (
                                                <span className="text-base sm:text-lg font-black text-blue-900 dark:text-slate-100 shrink-0 ml-0.5">
                                                    ({totalCount})
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="w-1/2 flex flex-col items-center justify-center px-2 min-w-0">
                                        <span className="text-xs font-bold text-blue-600 dark:text-sky-400 uppercase tracking-wider flex items-center mb-0.5">
                                            <IconTrophy className="w-4 h-4 mr-1 text-amber-500 shrink-0" /> 竿頭
                                        </span>
                                        <div className="w-full flex items-center justify-center text-center px-1">
                                            {topCount > 0 ? (
                                                <span className={`${nameSizeClass} font-black text-blue-900 dark:text-slate-100 leading-tight truncate`}>
                                                    {topCombinedName}
                                                </span>
                                            ) : (
                                                <span className="text-2xl font-black text-gray-400">-</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })()}

                        <TideAlertBanner
                            date={date}
                            tideState={tideState}
                            moonAge={moonAge}
                            highTide1={highTide1}
                            highTide2={highTide2}
                            lowTide1={lowTide1}
                            lowTide2={lowTide2}
                        />

                        {portSeats.length === 0 && starboardSeats.length === 0 ? (
                            <div className="my-4 p-6 bg-white dark:bg-slate-800 rounded-2xl border-2 border-dashed border-sky-300 dark:border-slate-600 shadow-sm text-center flex flex-col items-center justify-center space-y-4 animate-[fadeIn_0.2s_ease-out] flex-1">
                                <div className="w-16 h-16 rounded-full bg-sky-100 dark:bg-sky-950/60 flex items-center justify-center text-3xl shadow-inner">
                                    🎣
                                </div>
                                <div className="space-y-1">
                                    <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                                        カウンター待機中
                                    </h3>
                                    <p className="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400 leading-relaxed">
                                        釣り座の席数が設定されていないため<br />カウンターを表示できません
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setIsSettingsOpen(true)}
                                    className="w-full max-w-xs py-3.5 px-4 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 active:from-sky-600 active:to-blue-700 text-white font-black text-sm sm:text-base rounded-xl shadow-md active:scale-95 transition-all flex items-center justify-center gap-2 select-none"
                                >
                                    <span>⚙️</span>
                                    <span>席数を設定して開始する</span>
                                </button>
                                <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500">
                                    ※「座席表」または右上の ⚙️ から席数を登録できます
                                </span>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-2 flex-1">
                                {counterMode === 'slide' ? (
                                    <>
                                        <div className="flex flex-col gap-1.5">{portSeats.map((s, i) => <CounterCardSlide key={`cp-${i}`} side="port" seat={s} index={i} onCountDelta={handleCountDelta} totalSeats={portSeats.length} />)}</div>
                                        <div className="flex flex-col gap-1.5">{starboardSeats.map((s, i) => <CounterCardSlide key={`cs-${i}`} side="starboard" seat={s} index={i} onCountDelta={handleCountDelta} totalSeats={starboardSeats.length} />)}</div>
                                    </>
                                ) : counterMode === 'tap' ? (
                                    <>
                                        <div className="flex flex-col gap-1.5">{portSeats.map((s, i) => <CounterCardTap key={`ctp-${i}`} side="port" seat={s} index={i} onCountDelta={handleCountDelta} onClear={(s, idx) => handleSeatChange(s, idx, 'count', '')} totalSeats={portSeats.length} />)}</div>
                                        <div className="flex flex-col gap-1.5">{starboardSeats.map((s, i) => <CounterCardTap key={`cts-${i}`} side="starboard" seat={s} index={i} onCountDelta={handleCountDelta} onClear={(s, idx) => handleSeatChange(s, idx, 'count', '')} totalSeats={starboardSeats.length} />)}</div>
                                    </>
                                ) : (
                                    <>
                                        <div className="flex flex-col gap-1.5">{portSeats.map((s, i) => <CounterKeypadCard key={`kp-${i}`} side="port" seat={s} index={i} onSeatChange={handleSeatChange} totalSeats={portSeats.length} />)}</div>
                                        <div className="flex flex-col gap-1.5">{starboardSeats.map((s, i) => <CounterKeypadCard key={`ks-${i}`} side="starboard" seat={s} index={i} onSeatChange={handleSeatChange} totalSeats={starboardSeats.length} />)}</div>
                                    </>
                                )}
                            </div>
                        )}

                        <div className="flex space-x-2 items-stretch shrink-0">
                            <div className="w-2/3 min-w-0 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 px-2.5 py-1.5 flex flex-col justify-between">
                                <div className="text-[11px] font-black text-gray-500 dark:text-slate-400 mb-0.5 flex items-center">
                                    <IconRuler className="w-3.5 h-3.5 mr-1 text-sky-500 dark:text-sky-400 shrink-0" /> 
                                    <span>魚のサイズ (cm)</span>
                                </div>
                                <div className="flex items-center space-x-1.5">
                                    <div className="flex-1 flex items-center border border-gray-300 dark:border-slate-600 rounded-lg bg-gray-50 dark:bg-slate-900 focus-within:border-sky-400 dark:focus-within:border-sky-500 overflow-hidden min-w-0">
                                        <span className="pl-1 text-[10px] text-gray-400 font-bold shrink-0">小</span>
                                        <input 
                                            type="number" 
                                            className="w-full py-1 bg-transparent text-center font-black text-sm sm:text-base text-gray-800 dark:text-slate-100 focus:outline-none min-w-0" 
                                            placeholder="-" 
                                            value={sizeMin} 
                                            onChange={(e) => handleSizeChange('min', e.target.value)} 
                                        />
                                    </div>
                                    <span className="text-gray-400 font-bold text-xs shrink-0">〜</span>
                                    <div className="flex-1 flex items-center border border-gray-300 dark:border-slate-600 rounded-lg bg-gray-50 dark:bg-slate-900 focus-within:border-sky-400 dark:focus-within:border-sky-500 overflow-hidden min-w-0">
                                        <span className="pl-1 text-[10px] text-gray-400 font-bold shrink-0">大</span>
                                        <input 
                                            type="number" 
                                            className="w-full py-1 bg-transparent text-center font-black text-sm sm:text-base text-gray-800 dark:text-slate-100 focus:outline-none min-w-0" 
                                            placeholder="-" 
                                            value={sizeMax} 
                                            onChange={(e) => handleSizeChange('max', e.target.value)} 
                                        />
                                    </div>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => openMemoModal(null)}
                                className={`w-1/3 rounded-xl shadow-sm border px-1 py-1.5 flex flex-col items-center justify-center text-center active:scale-95 transition-all select-none shrink-0 ${
                                    detailedMemo && detailedMemo.trim() !== ''
                                        ? 'bg-amber-50 dark:bg-slate-800 border-amber-300 dark:border-amber-600 text-amber-900 dark:text-amber-300'
                                        : 'bg-sky-50 dark:bg-slate-800 border-sky-200 dark:border-slate-700 text-sky-800 dark:text-sky-300'
                                }`}
                            >
                                <div className="flex items-center justify-center gap-1">
                                    <span className="text-lg sm:text-xl leading-none">📝</span>
                                    <span className="text-xs sm:text-sm font-black tracking-tight whitespace-nowrap">船長メモ</span>
                                </div>
                                <span className="text-[10px] font-bold opacity-75 mt-0.5 leading-none whitespace-nowrap">
                                    {detailedMemo && detailedMemo.trim() !== '' ? `${detailedMemo.length}文字` : 'タップ記録'}
                                </span>
                            </button>
                        </div>

                        <ResetButton onReset={resetOnlyCounts} counterMode={counterMode} setCounterMode={setCounterMode} />

                        <div className="h-16 shrink-0 pointer-events-none"></div>
                    </div>
                )}

                {activeTab === 'history' && (
                    <div className="space-y-4 animate-[fadeIn_0.2s_ease-out]">
                        <div className="space-y-2">
                            <div className="flex items-center gap-2">
                                <div className="relative flex-1 min-w-0">
                                    <input 
                                        type="search" 
                                        placeholder="日付・魚種・名前・メモで検索" 
                                        className="w-full border-2 border-sky-400 dark:border-slate-500 rounded-xl pl-9 pr-2.5 py-2.5 text-sm sm:text-base font-bold bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:focus:ring-sky-400 placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:text-[11px] sm:placeholder:text-xs" 
                                        value={searchQuery} 
                                        onChange={(e) => setSearchQuery(e.target.value)} 
                                    />
                                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-sky-600 dark:text-sky-400 text-base pointer-events-none font-bold">🔍</span>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setIsPeriodModalOpen(true)}
                                    className="shrink-0 bg-white dark:bg-slate-800 text-sky-900 dark:text-sky-200 text-sm font-black py-2.5 px-3 rounded-xl border-2 border-sky-400 dark:border-slate-500 shadow-xs flex items-center gap-1 active:scale-95 transition-all"
                                >
                                    <span>📅</span>
                                    <span>
                                        {selectedPeriods.includes('all') 
                                            ? '全期間' 
                                            : selectedPeriods.length === 1 && selectedPeriods[0] === '3m'
                                            ? '過去3ヶ月'
                                            : `${selectedPeriods.length}件選択中`}
                                    </span>
                                    <span className="text-xs text-sky-600 dark:text-sky-400">▼</span>
                                </button>
                            </div>

                            {isPeriodModalOpen && (
                                <div className="fixed inset-0 z-[160] flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 animate-[fadeIn_0.15s_ease-out]" onClick={() => setIsPeriodModalOpen(false)}>
                                    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border-2 border-sky-400 dark:border-slate-600 w-full max-w-sm max-h-[85vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
                                        <div className="p-3.5 border-b border-gray-100 dark:border-slate-700 flex justify-between items-center bg-sky-50/80 dark:bg-slate-900/60 shrink-0">
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-lg">📅</span>
                                                <h3 className="font-black text-slate-800 dark:text-slate-100 text-base">表示期間の指定（複数選択可）</h3>
                                            </div>
                                            <button 
                                                onClick={() => setIsPeriodModalOpen(false)}
                                                className="w-7 h-7 bg-slate-200 dark:bg-slate-700 rounded-full flex items-center justify-center text-slate-700 dark:text-slate-200 font-bold text-xs"
                                            >
                                                ✕
                                            </button>
                                        </div>

                                        <div className="p-2.5 bg-gray-50 dark:bg-slate-900/40 border-b border-gray-100 dark:border-slate-700 flex gap-1.5 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedPeriods(['3m'])}
                                                className={`flex-1 py-1.5 rounded-lg text-xs font-black border transition-all ${
                                                    selectedPeriods.length === 1 && selectedPeriods[0] === '3m'
                                                        ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                                                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600'
                                                }`}
                                            >
                                                過去3ヶ月
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setSelectedPeriods(['all'])}
                                                className={`flex-1 py-1.5 rounded-lg text-xs font-black border transition-all ${
                                                    selectedPeriods.includes('all')
                                                        ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                                                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600'
                                                }`}
                                            >
                                                全期間
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setSelectedPeriods([])}
                                                className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-600 dark:text-rose-400 bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-900"
                                            >
                                                クリア
                                            </button>
                                        </div>

                                        <div className="p-3 overflow-y-auto space-y-4 no-scrollbar">
                                            <div>
                                                <span className="text-xs font-black text-slate-500 dark:text-slate-400 mb-2 block">
                                                    🌙 月で指定（過去12ヶ月）
                                                </span>
                                                <div className="grid grid-cols-3 gap-1.5">
                                                    {past12MonthsList.map(item => {
                                                        const pKey = `month_${item.val}`;
                                                        const isSelected = selectedPeriods.includes(pKey);
                                                        return (
                                                            <button
                                                                key={pKey}
                                                                type="button"
                                                                onClick={() => {
                                                                    setSelectedPeriods(prev => {
                                                                        const filtered = prev.filter(p => p !== 'all' && p !== '3m');
                                                                        if (isSelected) {
                                                                            const next = filtered.filter(p => p !== pKey);
                                                                            return next.length === 0 ? ['3m'] : next;
                                                                        } else {
                                                                            return [...filtered, pKey];
                                                                        }
                                                                    });
                                                                }}
                                                                className={`py-2 px-1 rounded-xl text-xs font-black border transition-all ${
                                                                    isSelected
                                                                        ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                                                                        : 'bg-gray-50 dark:bg-slate-700/60 text-slate-800 dark:text-slate-200 border-gray-200 dark:border-slate-600'
                                                                }`}
                                                            >
                                                                {item.label}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>

                                            <div>
                                                <span className="text-xs font-black text-slate-500 dark:text-slate-400 mb-2 block">
                                                    ⚓ 年で指定（過去10年）
                                                </span>
                                                <div className="grid grid-cols-3 gap-1.5">
                                                    {past10YearsList.map(item => {
                                                        const pKey = `year_${item.val}`;
                                                        const isSelected = selectedPeriods.includes(pKey);
                                                        return (
                                                            <button
                                                                key={pKey}
                                                                type="button"
                                                                onClick={() => {
                                                                    setSelectedPeriods(prev => {
                                                                        const filtered = prev.filter(p => p !== 'all' && p !== '3m');
                                                                        if (isSelected) {
                                                                            const next = filtered.filter(p => p !== pKey);
                                                                            return next.length === 0 ? ['3m'] : next;
                                                                        } else {
                                                                            return [...filtered, pKey];
                                                                        }
                                                                    });
                                                                }}
                                                                className={`py-2 px-1 rounded-xl text-xs font-black border transition-all ${
                                                                    isSelected
                                                                        ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                                                                        : 'bg-gray-50 dark:bg-slate-700/60 text-slate-800 dark:text-slate-200 border-gray-200 dark:border-slate-600'
                                                                }`}
                                                            >
                                                                {item.label}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="p-3 bg-gray-50 dark:bg-slate-900/60 border-t border-gray-100 dark:border-slate-700 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => setIsPeriodModalOpen(false)}
                                                className="w-full py-3 bg-gradient-to-r from-sky-500 to-blue-600 text-white font-black text-sm rounded-xl shadow-md active:scale-95 transition-all"
                                            >
                                                この条件で表示する
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="flex bg-gray-200 dark:bg-slate-800 p-1 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-black shadow-inner">
                                <button 
                                    onClick={() => setSortOrder('date_desc')} 
                                    className={`flex-1 py-1.5 rounded-lg transition-all ${sortOrder === 'date_desc' ? 'bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-400 shadow-sm' : 'text-gray-500 dark:text-slate-400 active:bg-gray-100'}`}
                                >
                                    日付順
                                </button>
                                <button 
                                    onClick={() => setSortOrder('top_desc')} 
                                    className={`flex-1 py-1.5 rounded-lg transition-all ${sortOrder === 'top_desc' ? 'bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-400 shadow-sm' : 'text-gray-500 dark:text-slate-400 active:bg-gray-100'}`}
                                >
                                    釣果が多い順
                                </button>
                                <button 
                                    onClick={() => setSortOrder('top_asc')} 
                                    className={`flex-1 py-1.5 rounded-lg transition-all ${sortOrder === 'top_asc' ? 'bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-400 shadow-sm' : 'text-gray-500 dark:text-slate-400 active:bg-gray-100'}`}
                                >
                                    釣果が少ない順
                                </button>
                            </div>
                        </div>

                        {filteredRecords.map(r => {
                            const isExpanded = expandedRecordId === r.id;
                            const unit = getUnit(r.targetFish);
                            const combined = computeCombinedCatchStats(r);
                            const hasReportDone = (r.aiGeneratedPatterns?.length > 0) || Boolean(r.aiGeneratedText);
                            const reportPatternCount = r.aiGeneratedPatterns?.length > 0 ? r.aiGeneratedPatterns.length : (r.aiGeneratedText ? 1 : 0);
                            const hasAnalysisDone = Boolean(r.aiAnalysisResult);
                            const analysisSubText = getAnalysisSubLabel(r.aiAnalysisResult);
                            const hasMemoDone = Boolean(r.detailedMemo && r.detailedMemo.trim() !== '');
                            const memoSubText = getMemoSubLabel(r.detailedMemo);

                            return (
                                <div key={r.id} className="bg-sky-100/70 dark:bg-slate-800 rounded-xl shadow-md border-2 border-sky-400 dark:border-slate-500 overflow-hidden transition-all">
                                    <div 
                                        className="p-4 cursor-pointer active:bg-gray-50 dark:active:bg-slate-700/50 select-none" 
                                        onClick={() => setExpandedRecordId(isExpanded ? null : r.id)}
                                    >
                                        <div className="flex justify-between items-center mb-2.5">
                                            <div className="flex items-center flex-wrap gap-2 min-w-0 pr-2">
                                                <span className="font-black text-xl sm:text-2xl tracking-tight text-gray-900 dark:text-white whitespace-nowrap">
                                               <HighlightText text={r.date} query={searchQuery} /> {getDayOfWeek(r.date)}
                                           </span>
                                           {r.targetFish ? (
                                               <span className="text-sm sm:text-base bg-sky-200/70 dark:bg-sky-900/60 text-sky-950 dark:text-sky-100 px-3 py-1 rounded-lg font-black select-none border border-sky-400 dark:border-sky-600 shadow-2xs whitespace-nowrap">
                                                   <HighlightText text={r.targetFish} query={searchQuery} />
                                               </span>
                                           ) : (
                                               <span className="text-sm bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-200 px-2.5 py-0.5 rounded-lg font-black border border-gray-300 dark:border-slate-600 whitespace-nowrap">
                                                   釣果
                                               </span>
                                           )}
                                            </div>

                                            <div className="shrink-0 -mr-1 -mt-1">
                                                <span 
                                                    className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center transition-all select-none shadow-xs border-2 ${
                                                        isExpanded 
                                                            ? 'bg-sky-500 text-white border-sky-600 dark:bg-sky-600 dark:border-sky-400 shadow-sky-500/30' 
                                                            : 'bg-sky-50/90 hover:bg-sky-100 text-sky-900 border-sky-300 dark:bg-sky-950/80 dark:hover:bg-sky-900/90 dark:text-sky-200 dark:border-sky-500/80 active:scale-95'
                                                    }`}
                                                    title={isExpanded ? '座席詳細を閉じる' : '座席詳細を開く'}
                                                >
                                                    {isExpanded ? (
                                                        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 15l7-7 7 7" />
                                                        </svg>
                                                    ) : (
                                                        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" />
                                                        </svg>
                                                    )}
                                                </span>
                                            </div>
                                        </div>

                                        {(r.point || r.waterDepth || r.waterTemp || r.tide || r.tideState || r.weather1 || r.windDir1 || r.windSpeed1) && (
                                            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200">
                                                {r.point && (
                                                    <span className="font-black text-slate-800 dark:text-slate-100">
                                                        <HighlightText text={r.point} query={searchQuery} />
                                                    </span>
                                                )}
                                                {r.waterDepth && <span>{r.waterDepth}m</span>}
                                                {r.waterTemp && <span>{r.waterTemp}℃</span>}
                                                {r.tide && <span>{r.tide}</span>}
                                                {r.tideState && <span>{r.tideState}</span>}
                                                {r.weather1 && <span><HighlightText text={r.weather1} query={searchQuery} />{r.weather2 && r.weather1 !== r.weather2 ? <>→<HighlightText text={r.weather2} query={searchQuery} /></> : ''}</span>}
                                                {(() => {
                                                    const wd1 = r.windDir1 || r.windDir || '';
                                                    const ws1 = r.windSpeed1 || r.windSpeed || '';
                                                    const wd2 = r.windDir2 || '';
                                                    const ws2 = r.windSpeed2 || '';
                                                    const f1 = (wd1 || ws1) ? `${wd1}${ws1 ? `(${ws1})` : ''}` : '';
                                                    const f2 = (wd2 || ws2) ? `${wd2}${ws2 ? `(${ws2})` : ''}` : '';
                                                    if (!f1 && !f2) return null;
                                                    if (f1 && f2 && f1 !== f2) return <span>{f1}→{f2}</span>;
                                                    return <span>{f1 || f2}</span>;
                                                })()}
                                            </div>
                                        )}

                                        <div className="bg-sky-50 dark:bg-slate-900/60 border border-sky-100 dark:border-slate-800 rounded-xl p-3 space-y-2">
                                            {/* 自船の釣果・型・竿頭 */}
                                            <div className="flex flex-wrap justify-between items-center gap-x-3 gap-y-1.5">
                                                <div className="flex items-center flex-wrap gap-x-3.5 gap-y-1">
                                                    <div className="flex items-baseline text-slate-800 dark:text-slate-100">
                                                        <span className="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400 mr-1.5">釣果:</span>
                                                        <span className="text-lg sm:text-xl font-black">{r.min}〜{r.max}</span>
                                                        <span className="text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300 ml-0.5">{unit}</span>
                                                    </div>
                                                    {(r.sizeMin || r.sizeMax) && (
                                                        <div className="flex items-baseline text-slate-800 dark:text-slate-100">
                                                            <span className="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400 mr-1.5">型:</span>
                                                            <span className="text-lg sm:text-xl font-black">{r.sizeMin || '?'}〜{r.sizeMax || '?'}</span>
                                                            <span className="text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300 ml-0.5">cm</span>
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex items-baseline text-slate-800 dark:text-slate-100 shrink-0">
                                                    <IconTrophy className="w-4 h-4 mr-0.5 text-amber-500 self-center" />
                                                    <span className="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400 mr-1.5">竿頭:</span>
                                                    <span className="text-base sm:text-lg font-black">
                                                        {r.topAnglerName ? (
                                                            <HighlightText text={r.topAnglerName} query={searchQuery} />
                                                        ) : '-'}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* 別船の入力がある日だけ自動表示される合算釣果・竿頭（自船32号船・他船号船名つき） */}
                                            {combined.hasOtherBoats && (
                                                <div className="pt-2 border-t border-sky-200/80 dark:border-slate-700/80 flex flex-wrap justify-between items-baseline gap-x-3 gap-y-1">
                                                    <div className="flex items-baseline text-sky-900 dark:text-sky-200 shrink-0">
                                                        <span className="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400 mr-1.5">
                                                            合算釣果:
                                                        </span>
                                                        <span className="text-base sm:text-lg font-black">
                                                            {combined.overallMin}〜{combined.overallMax}
                                                        </span>
                                                        <span className="text-xs font-bold ml-0.5">{unit}</span>
                                                    </div>
                                                    <div className="flex items-baseline text-sky-900 dark:text-sky-200">
                                                        <IconTrophy className="w-4 h-4 mr-0.5 text-amber-500 self-center shrink-0" />
                                                        <span className="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400 mr-1.5 shrink-0">
                                                            竿頭:
                                                        </span>
                                                        <span className="text-sm sm:text-base font-black break-all">
                                                            {combined.overallTopNameWithBoat ? (
                                                                <HighlightText text={combined.overallTopNameWithBoat} query={searchQuery} />
                                                            ) : '-'}
                                                        </span>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {isExpanded && (
                                        <div className="p-3 bg-gray-50 dark:bg-slate-900/50 border-t border-gray-100 dark:border-slate-700 animate-[fadeIn_0.15s_ease-out] space-y-3">
                                            <div className="grid grid-cols-2 gap-2 text-sm">
                                                <div className="bg-white dark:bg-slate-800 p-2.5 rounded-lg border border-red-100 dark:border-red-950/40">
                                                    <div className="font-black text-red-500 border-b border-red-100 dark:border-red-900 pb-1 mb-2 flex justify-between items-center text-sm">
                                                        <span>左舷</span>
                                                        <span className="text-xs font-bold text-gray-600 dark:text-slate-400">{r.portTotal || 0}{unit}</span>
                                                    </div>
                                                    <div className="space-y-1.5">
                                                        {(r.port || []).filter(s => s && s.isVisible !== false).map((s, idx) => {
                                                            const countVal = parseInt(s.count) || 0;
                                                            const isTop = countVal === (r.max || 0) && countVal > 0;
                                                            return (
                                                                <div key={`p-detail-${idx}`} className={`flex justify-between items-baseline py-0.5 border-b border-gray-50 dark:border-slate-700/50 last:border-0 ${isTop ? 'font-black text-red-600 dark:text-red-400' : 'text-gray-700 dark:text-slate-300'}`}>
                                                                    <span className="truncate pr-1 text-sm">
                                                                        <span className="font-bold mr-1 text-gray-400">{s.id}.</span>
                                                                        <span>
                                                                            <HighlightText text={s.name || '-'} query={searchQuery} />
                                                                        </span>
                                                                        {s.memo && (
                                                                            <span className="text-xs text-gray-400 dark:text-slate-500 ml-1">
                                                                                (<HighlightText text={s.memo} query={searchQuery} />)
                                                                            </span>
                                                                        )}
                                                                    </span>
                                                                    <span className="shrink-0 font-black flex items-center text-sm">
                                                                        {isTop && <span className="text-xs mr-0.5">👑</span>}
                                                                        {s.count || '0'}
                                                                    </span>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>

                                                <div className="bg-white dark:bg-slate-800 p-2.5 rounded-lg border border-emerald-100 dark:border-emerald-950/40">
                                                    <div className="font-black text-emerald-600 dark:text-emerald-400 border-b border-emerald-100 dark:border-emerald-900 pb-1 mb-2 flex justify-between items-center text-sm">
                                                        <span>右舷</span>
                                                        <span className="text-xs font-bold text-gray-600 dark:text-slate-400">{r.starboardTotal || 0}{unit}</span>
                                                    </div>
                                                    <div className="space-y-1.5">
                                                        {(r.starboard || []).filter(s => s && s.isVisible !== false).map((s, idx) => {
                                                            const countVal = parseInt(s.count) || 0;
                                                            const isTop = countVal === (r.max || 0) && countVal > 0;
                                                            return (
                                                                <div key={`s-detail-${idx}`} className={`flex justify-between items-baseline py-0.5 border-b border-gray-50 dark:border-slate-700/50 last:border-0 ${isTop ? 'font-black text-red-600 dark:text-red-400' : 'text-gray-700 dark:text-slate-300'}`}>
                                                                    <span className="truncate pr-1 text-sm">
                                                                        <span className="font-bold mr-1 text-gray-400">{s.id}.</span>
                                                                        <span>
                                                                            <HighlightText text={s.name || '-'} query={searchQuery} />
                                                                        </span>
                                                                        {s.memo && (
                                                                            <span className="text-xs text-gray-400 dark:text-slate-500 ml-1">
                                                                                (<HighlightText text={s.memo} query={searchQuery} />)
                                                                            </span>
                                                                        )}
                                                                    </span>
                                                                    <span className="shrink-0 font-black flex items-center text-sm">
                                                                        {isTop && <span className="text-xs mr-0.5">👑</span>}
                                                                        {s.count || '0'}
                                                                    </span>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex justify-between text-sm font-bold text-gray-600 dark:text-slate-400 pt-1.5 px-1 border-t border-gray-200 dark:border-slate-700">
                                                <span>総計: <span className="font-black text-gray-800 dark:text-slate-100">{r.total || 0}</span> {unit} ({r.anglers || 0}名)</span>
                                                <span>平均: <span className="font-black text-gray-800 dark:text-slate-100">{r.avg || 0}</span> {unit}</span>
                                            </div>

                                            <div className="pt-2 border-t border-gray-200 dark:border-slate-700">
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setShareImageRecord(r);
                                                    }}
                                                    className="w-full py-2.5 px-3 rounded-xl border border-sky-300 dark:border-slate-600 bg-white hover:bg-sky-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-sky-800 dark:text-sky-300 text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 shadow-2xs active:scale-95 transition-all"
                                                >
                                                    <span className="text-base leading-none">📸</span>
                                                    <span>釣果ボードを作成</span>
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {(() => {
                                        if (!r.detailedMemo || !r.detailedMemo.trim()) return null;
                                        const rawQ = (searchQuery || '').trim();
                                        if (!rawQ) return null;

                                        const cleanQ = rawQ.endsWith('さん') && rawQ.length > 2 ? rawQ.slice(0, -2).trim() : rawQ;
                                        const q = cleanQ.toLowerCase();

                                        const lowerMemo = r.detailedMemo.toLowerCase();
                                        const matchIdx = lowerMemo.indexOf(q);

                                        if (matchIdx === -1) return null;

                                        const start = Math.max(0, matchIdx - 20);
                                        const end = Math.min(r.detailedMemo.length, matchIdx + q.length + 30);
                                        const displayText = (start > 0 ? '…' : '') + r.detailedMemo.substring(start, end) + (end < r.detailedMemo.length ? '…' : '');

                                        return (
                                            <div 
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    openMemoModal(r);
                                                }}
                                                title="タップしてメモを開く"
                                                className="px-3.5 py-2.5 border-t text-xs font-bold flex items-center justify-between gap-2 leading-relaxed cursor-pointer select-none transition-all active:scale-[0.99] bg-amber-100/80 hover:bg-amber-200/80 dark:bg-amber-950/50 dark:hover:bg-amber-900/60 border-amber-300 dark:border-amber-700/80 text-amber-950 dark:text-amber-200 shadow-2xs"
                                            >
                                                <div className="flex items-start gap-1.5 flex-1 min-w-0">
                                                    <span className="shrink-0 font-black flex items-center gap-0.5 text-amber-700 dark:text-amber-400">
                                                        <span>📝</span>
                                                        <span>ヒットメモ:</span>
                                                    </span>
                                                    <div className="line-clamp-2 break-all flex-1">
                                                        <HighlightText text={displayText} query={searchQuery} />
                                                    </div>
                                                </div>
                                                <span className="shrink-0 text-[11px] font-black px-2 py-1 rounded-lg border border-amber-400 dark:border-amber-700 bg-amber-200/80 dark:bg-amber-900/70 text-amber-900 dark:text-amber-200 shadow-2xs">
                                                    開く ➔
                                                </span>
                                            </div>
                                        );
                                    })()}

                                    {/* 下部6ボタン（上段：左=日報作成 / 中央=AIカルテ / 右=船長メモ、ナイトモードはブルー下地・枠線＋ベージュ/アンバー文字） */}
                                    <div className="p-3 border-t border-slate-100 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-900/40 flex flex-col gap-2">
                                        <div className="grid grid-cols-3 gap-2 w-full">
                                            {/* 1. 左：日報作成 ／ 日報済 */}
                                            {generatingAiId === r.id ? (
                                                <div className="min-h-[48px] py-1.5 px-1 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-1 bg-amber-50 dark:bg-blue-950/70 border border-amber-300 dark:border-cyan-400/80 text-amber-800 dark:text-amber-200 select-none">
                                                    <span>作成中</span>
                                                    <span className="inline-block animate-spin text-sm leading-none ml-0.5 text-amber-600 dark:text-amber-400">↻</span>
                                                </div>
                                            ) : hasReportDone ? (
                                                <button
                                                    type="button"
                                                    title="タップで日報表示"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setTargetRecordForAi(r);
                                                        setAiGeneratedPatterns(r.aiGeneratedPatterns || []);
                                                        setAiGeneratedText(r.aiGeneratedText || '');
                                                        setShowAiModal(true);
                                                    }}
                                                    className="min-h-[48px] py-1.5 px-1 rounded-xl text-xs sm:text-sm font-black flex flex-col items-center justify-center bg-amber-100/80 hover:bg-amber-200/80 dark:bg-blue-950/90 dark:hover:bg-blue-900/90 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-cyan-400/80 shadow-2xs active:scale-95 transition-all select-none animate-[fadeIn_0.15s_ease-out]"
                                                >
                                                    <div className="flex items-center gap-1 leading-tight">
                                                        <IconStar className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 shrink-0" />
                                                        <span>日報済</span>
                                                    </div>
                                                    <span className="text-[10px] font-bold text-amber-700 dark:text-cyan-300 opacity-95 leading-none mt-0.5 scale-95 whitespace-nowrap">
                                                        {reportPatternCount}パターン
                                                    </span>
                                                </button>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setTargetRecordForAi(r);
                                                        setAiInputData({
                                                            condition: r.aiInput_condition || '',
                                                            scenery: r.aiInput_scenery || '',
                                                            tide: r.aiInput_tide || '',
                                                            activity: r.aiInput_activity || '',
                                                            episode: r.aiInput_episode || '',
                                                            size: r.aiInput_size || '',
                                                            topAngler: r.aiInput_topAngler || '',
                                                            patterns: r.aiInput_patterns || [1]
                                                        });
                                                        setAiCurrentStep(0);
                                                        setShowAiInputModal(true);
                                                    }}
                                                    className="min-h-[48px] py-1.5 px-1 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-1 bg-white hover:bg-sky-50 dark:bg-slate-800 dark:hover:bg-slate-750 text-sky-700 dark:text-sky-300 border border-slate-200 dark:border-slate-700 shadow-2xs active:scale-95 transition-all select-none"
                                                >
                                                    <span>📄</span>
                                                    <span>日報作成</span>
                                                </button>
                                            )}

                                            {/* 2. 中央：AIカルテ ／ 分析済 */}
                                            <button
                                                type="button"
                                                disabled={analyzingRecordId === r.id}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (analyzingRecordId === r.id) return;
                                                    if (hasAnalysisDone) {
                                                        setCurrentAnalysis({ record: r, data: r.aiAnalysisResult });
                                                        setShowAnalysisModal(true);
                                                    } else {
                                                        handleRunAiAnalysis(r);
                                                    }
                                                }}
                                                className={`min-h-[48px] py-1.5 px-1 rounded-xl text-xs sm:text-sm font-black flex flex-col items-center justify-center border shadow-2xs transition-all select-none ${
                                                    analyzingRecordId === r.id
                                                        ? 'bg-amber-50 dark:bg-blue-950/70 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-cyan-400/80 cursor-wait'
                                                        : hasAnalysisDone
                                                        ? 'bg-amber-100/80 hover:bg-amber-200/80 dark:bg-blue-950/90 dark:hover:bg-blue-900/90 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-cyan-400/80 active:scale-95'
                                                        : 'bg-white hover:bg-emerald-50 dark:bg-slate-800 dark:hover:bg-slate-750 text-emerald-700 dark:text-emerald-400 border-slate-200 dark:border-slate-700 active:scale-95'
                                                }`}
                                            >
                                                {analyzingRecordId === r.id ? (
                                                    <div className="flex items-center gap-1">
                                                        <span>分析中</span>
                                                        <span className="inline-block animate-spin text-sm leading-none ml-0.5 text-amber-600 dark:text-amber-400">↻</span>
                                                    </div>
                                                ) : hasAnalysisDone ? (
                                                    <>
                                                        <div className="flex items-center gap-1 leading-tight">
                                                            <span>📊</span>
                                                            <span>分析済</span>
                                                        </div>
                                                        <span className="text-[10px] font-bold text-amber-700 dark:text-cyan-300 opacity-95 leading-none mt-0.5 scale-95 max-w-full truncate px-0.5">
                                                            {analysisSubText}
                                                        </span>
                                                    </>
                                                ) : (
                                                    <div className="flex items-center gap-1">
                                                        <span>📊</span>
                                                        <span>AIカルテ</span>
                                                    </div>
                                                )}
                                            </button>

                                            {/* 3. 右：船長メモ ／ メモ済 */}
                                            <button
                                                type="button"
                                                onClick={(e) => { e.stopPropagation(); openMemoModal(r); }}
                                                className={`min-h-[48px] py-1.5 px-1 rounded-xl text-xs sm:text-sm font-black flex flex-col items-center justify-center border shadow-2xs active:scale-95 transition-all select-none ${
                                                    hasMemoDone
                                                        ? 'bg-amber-100/80 hover:bg-amber-200/80 dark:bg-blue-950/90 dark:hover:bg-blue-900/90 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-cyan-400/80'
                                                        : 'bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                                                }`}
                                            >
                                                {hasMemoDone ? (
                                                    <>
                                                        <div className="flex items-center gap-1 leading-tight">
                                                            <span>📝</span>
                                                            <span>メモ済</span>
                                                            <span className="text-amber-600 dark:text-amber-400 font-black text-xs leading-none">✓</span>
                                                        </div>
                                                        <span className="text-[10px] font-bold text-amber-700 dark:text-cyan-300 opacity-95 leading-none mt-0.5 scale-95 max-w-full truncate px-0.5">
                                                            {memoSubText}
                                                        </span>
                                                    </>
                                                ) : (
                                                    <div className="flex items-center gap-1">
                                                        <span>📝</span>
                                                        <span>船長メモ</span>
                                                    </div>
                                                )}
                                            </button>
                                        </div>

                                        <div className="grid grid-cols-3 gap-2 w-full pt-1.5 border-t border-slate-200/60 dark:border-slate-800">
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setShareFormatMode('simple');
                                                    setIsEditingShareText(false);
                                                    setShareTargetRecord(r);
                                                }}
                                                className="min-h-[48px] py-1.5 px-1 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-1 bg-white hover:bg-blue-50 dark:bg-slate-800 dark:hover:bg-slate-750 text-blue-700 dark:text-blue-300 border border-slate-200 dark:border-slate-700 shadow-2xs active:scale-95 transition-all select-none"
                                            >
                                                <IconShare className="w-3.5 h-3.5 shrink-0" />
                                                <span>共有</span>
                                            </button>

                                            <button
                                                type="button"
                                                disabled={cloudSavingId === r.id}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleSaveRecordToCloud(r);
                                                }}
                                                className={`min-h-[48px] py-1.5 px-1 rounded-xl text-xs sm:text-sm font-black flex flex-col items-center justify-center border shadow-2xs active:scale-95 transition-all select-none ${
                                                    cloudSavingId === r.id
                                                        ? 'bg-sky-100 text-sky-800 border-sky-300 dark:bg-sky-950/60 dark:text-sky-300 cursor-wait'
                                                        : r.cloudSavedAt
                                                        ? 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                                                        : 'bg-white hover:bg-sky-50 dark:bg-slate-800 dark:hover:bg-slate-750 text-sky-700 dark:text-sky-300 border-slate-200 dark:border-slate-700'
                                                }`}
                                                title="Googleドライブへ最新データを上書き保存"
                                            >
                                                {cloudSavingId === r.id ? (
                                                    <div className="flex items-center gap-1">
                                                        <span className="inline-block animate-spin text-sm leading-none text-sky-600 dark:text-sky-400">↻</span>
                                                        <span>保存中</span>
                                                    </div>
                                                ) : r.cloudSavedAt ? (
                                                    <>
                                                        <div className="flex items-center gap-1 leading-tight">
                                                            <span className="text-emerald-600 dark:text-emerald-400 font-black">✓</span>
                                                            <span>保存済</span>
                                                        </div>
                                                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 opacity-90 leading-none mt-0.5 scale-90">
                                                            {r.cloudSavedAt}
                                                        </span>
                                                    </>
                                                ) : (
                                                    <div className="flex items-center gap-1">
                                                        <span>☁️</span>
                                                        <span>クラウド保存</span>
                                                    </div>
                                                )}
                                            </button>

                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setRecordToDelete(r);
                                                }}
                                                className="min-h-[48px] py-1.5 px-1 rounded-xl text-xs sm:text-sm font-black text-slate-700 dark:text-slate-200 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 shadow-2xs transition-all flex items-center justify-center gap-1 select-none active:scale-95"
                                                title="この日の記録を削除"
                                            >
                                                <IconTrash className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300 shrink-0" />
                                                <span>削除</span>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                        <div className="h-16 shrink-0 pointer-events-none"></div>
                    </div>
                )}
            </div>

           {/* 下部ナビゲーションバー */}
            <div 
                onTouchStart={handleSwipeStart}
                onTouchEnd={handleSwipeEnd}
                className={`fixed bottom-0 inset-x-0 mx-auto w-full max-w-md bg-sky-200 dark:bg-slate-950 border-t-2 border-sky-300 dark:border-slate-500 z-50 flex h-16 items-start justify-around gap-1.5 px-2 pb-1.5 transition-transform duration-300 ease-out select-none shadow-lg ${
                    isBottomNavVisible ? 'translate-y-0' : 'translate-y-full pointer-events-none'
                }`}
            >
                <button
                    className={`flex-1 basis-0 min-w-0 flex flex-col items-center justify-center h-14 py-1 rounded-b-xl transition-all relative ${
                        activeTab === 'input' 
                            ? 'bg-white dark:bg-blue-950 text-sky-700 dark:text-white border-b-2 border-x-2 border-b-sky-600 dark:border-b-slate-400 border-x-sky-300 dark:border-x-slate-400 -mt-[2px] z-10 shadow-md' 
                            : 'bg-sky-100/85 hover:bg-sky-100 dark:bg-slate-900/90 hover:dark:bg-slate-800/80 text-sky-800 dark:text-slate-300 border-b border-x border-sky-200/60 dark:border-slate-600 mt-0.5 active:scale-[0.98]'
                    }`}
                    onClick={() => setActiveTab('input')}
                >
                    <div className="h-5 mb-0.5 flex items-center justify-center shrink-0">
                        <IconAnchor className={`w-5 h-5 transition-colors ${
                            activeTab === 'input' 
                                ? 'text-sky-600 dark:text-sky-300' 
                                : 'text-sky-700/80 dark:text-slate-400'
                        }`} />
                    </div>
                    <span className={`text-sm tracking-tight whitespace-nowrap ${
                        activeTab === 'input' 
                            ? 'font-black text-slate-900 dark:text-white' 
                            : 'font-bold text-slate-700 dark:text-slate-300'
                    }`}>
                        座席表
                    </span>
                </button>

                <button
                    className={`flex-1 basis-0 min-w-0 flex flex-col items-center justify-center h-14 py-1 rounded-b-xl transition-all relative ${
                        activeTab === 'counter' 
                            ? 'bg-white dark:bg-blue-950 text-sky-700 dark:text-white border-b-2 border-x-2 border-b-sky-600 dark:border-b-slate-400 border-x-sky-300 dark:border-x-slate-400 -mt-[2px] z-10 shadow-md' 
                            : 'bg-sky-100/85 hover:bg-sky-100 dark:bg-slate-900/90 hover:dark:bg-slate-800/80 text-sky-800 dark:text-slate-300 border-b border-x border-sky-200/60 dark:border-slate-600 mt-0.5 active:scale-[0.98]'
                    }`}
                    onClick={() => {
                        if (activeTab === 'counter') setCounterMode(prev => prev === 'tap' ? 'slide' : prev === 'slide' ? 'keypad' : 'tap');
                        else setActiveTab('counter');
                    }}
                >
                    <div className="h-5 mb-0.5 flex items-center justify-center shrink-0">
                        <span className={`text-[10px] font-black leading-none px-2 py-0.5 rounded-full flex items-center justify-center shadow-2xs transition-all tracking-widest ${
                            activeTab === 'counter'
                                ? 'bg-sky-500 dark:bg-sky-600 text-white shadow-sky-500/20'
                                : 'bg-sky-100 dark:bg-slate-800 text-sky-700 dark:text-slate-300 border border-sky-300/60 dark:border-slate-600'
                        }`}>
                            {counterMode === 'tap' ? 'TAP' : counterMode === 'slide' ? 'SLIDE' : 'KEYPAD'}
                        </span>
                    </div>
                    <span className={`text-sm tracking-tight whitespace-nowrap ${
                        activeTab === 'counter' 
                            ? 'font-black text-slate-900 dark:text-white' 
                            : 'font-bold text-slate-700 dark:text-slate-300'
                    }`}>
                        カウンター
                    </span>
                </button>

                <button
                    className={`flex-1 basis-0 min-w-0 flex flex-col items-center justify-center h-14 py-1 rounded-b-xl transition-all relative ${
                        activeTab === 'history' 
                            ? 'bg-white dark:bg-blue-950 text-sky-700 dark:text-white border-b-2 border-x-2 border-b-sky-600 dark:border-b-slate-400 border-x-sky-300 dark:border-x-slate-400 -mt-[2px] z-10 shadow-md' 
                            : 'bg-sky-100/85 hover:bg-sky-100 dark:bg-slate-900/90 hover:dark:bg-slate-800/80 text-sky-800 dark:text-slate-300 border-b border-x border-sky-200/60 dark:border-slate-600 mt-0.5 active:scale-[0.98]'
                    }`}
                    onClick={() => setActiveTab('history')}
                >
                    <div className="h-5 mb-0.5 flex items-center justify-center shrink-0">
                        <IconCalendar className={`w-5 h-5 transition-colors ${
                            activeTab === 'history' 
                                ? 'text-amber-500 dark:text-amber-400' 
                                : 'text-amber-600/80 dark:text-amber-400/75'
                        }`} />
                    </div>
                    <span className={`text-sm tracking-tight whitespace-nowrap ${
                        activeTab === 'history' 
                            ? 'font-black text-slate-900 dark:text-white' 
                            : 'font-bold text-slate-700 dark:text-slate-300'
                    }`}>
                        釣果・履歴
                    </span>
                </button>

                <button
                    type="button"
                    onClick={() => setIsBottomNavVisible(false)}
                    className="w-9 h-12 mt-1 flex items-center justify-center rounded-xl bg-sky-100/85 hover:bg-sky-100 dark:bg-slate-900/90 dark:hover:bg-slate-800 border border-sky-300/60 dark:border-slate-500 text-sky-900 dark:text-slate-200 active:scale-90 transition-all shrink-0"
                    title="ナビバーを隠す"
                >
                    <span className="text-lg leading-none font-black">⌵</span>
                </button>
            </div>

            {!isBottomNavVisible && (
                <div
                    onTouchStart={handleSwipeStart}
                    onTouchEnd={handleSwipeEnd}
                    className="fixed bottom-0 inset-x-0 mx-auto w-full max-w-md h-6 z-40 bg-transparent"
                    title="左右スワイプでタブ切り替え"
                />
            )}

            {!isBottomNavVisible && (
                <button
                    type="button"
                    onClick={() => setIsBottomNavVisible(true)}
                    className="fixed bottom-3 right-3 z-40 bg-sky-200 hover:bg-sky-300 text-sky-900 dark:bg-blue-950 dark:hover:bg-blue-900 dark:text-white rounded-full w-11 h-11 flex flex-col items-center justify-center shadow-lg shadow-black/50 backdrop-blur-xs border-2 border-sky-400/80 dark:border-slate-400 active:scale-95 transition-all animate-[fadeIn_0.2s_ease-out]"
                    title="ナビバーを表示する"
                >
                    <span className="text-base font-black leading-none -mt-0.5">⌃</span>
                    <span className="text-[8px] font-black leading-none scale-90">MENU</span>
                </button>
            )}
        </div>
    );
}

ReactDOM.render(<App />, document.getElementById('root'));
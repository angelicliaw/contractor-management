/* 現場端：施工人員（手機）的安全訓練、測驗與進場證；保安（平板）的進場查核。
 * 兩邊與物業端「進場管制」共用資料：放行與拒絕會寫入即時在場、進出紀錄、異常紀錄與進場紀錄報表。 */
const FIELD_DAY = '2026-12-12', FIELD_WEEK = '（六）', hm = () => now().slice(11);

/* ===== 施工人員 ===== */
const UNITS = [['大樓施工規範', '06:32'], ['危害告知與防範措施', '08:15'], ['緊急應變與逃生路線', '05:32'], ['高架與電氣作業注意事項', '07:20']];
/** 題庫：[題型, 題目, 選項, 正確答案, 對應單元] */
const QUIZ = [
  ['單選題', '一般施工作業的平日可施工時段為下列何者？', ['08:00–17:00', '06:00–22:00', '全天皆可施工', '由承攬商自行決定'], 0, 1],
  ['單選題', '搬運材料進出大樓時，應使用哪一部電梯？', ['任一部客梯', '事先預約的貨梯', '主管專用電梯', '最近的一部電梯'], 1, 1],
  ['單選題', '於電梯機房進行電氣作業前，應先完成下列哪一項？', ['斷電、上鎖、掛牌，並確認無電壓', '通知住戶後即可開始作業', '戴上絕緣手套即可帶電作業', '請保全人員代為操作開關'], 0, 2],
  ['是非題', '發現現場有未告知的危害時，應先停止作業並回報工地主任。', ['是', '否'], 0, 2],
  ['單選題', '發現火警時，第一個動作應該是？', ['先收拾工具再離開', '搭電梯儘速下樓', '大聲示警並通報 B1 警衛室', '拍照上傳群組'], 2, 3],
  ['單選題', '本大樓的緊急集合點位於何處？', ['B1 停車場', '1F 北側廣場', '頂樓平台', '貨梯前走道'], 1, 3],
  ['是非題', '疏散時可以搭乘電梯，速度比較快。', ['是', '否'], 1, 3],
  ['單選題', '於 2 公尺以上高處作業時，下列何者正確？', ['有護欄就不需安全帶', '動作快就不需防護', '安全帶全程勾掛於安全母索或牢固處', '只需戴安全帽'], 2, 4],
  ['單選題', '使用移動式施工架前，應先確認什麼？', ['輪腳鎖定、護欄與斜撐完整', '顏色與現場一致', '架上可以多站幾個人', '材料可以堆放在架上'], 0, 4],
  ['是非題', '施工架移動時，人員應先下來，不可停留在架上。', ['是', '否'], 0, 4],
];
const WORKER = { name: '李大明', co: '崇友電梯', job: '電梯技師', order: 'CW-2026-0125', unit: '統一超商', place: 'A棟 1F 電梯機房' };
/** started：打開過訓練頁後，保安端才依實際進度判斷；尚未開始示範前視為已完成（與 Figma 相同） */
const W = { started: false, done: 2, view: null, play: 0, i: 0, answers: [], tries: 3, passed: false, score: 0, at: '' };
const trained = () => !W.started || W.passed;
const appBar = (title, right = '', back) => `<header class="f-bar">${back ? '<button type="button" class="icon-btn" data-back aria-label="返回"><svg class="icon c-text-primary"><use href="#i-arrow-left-line"/></svg></button>' : ''}<h1>${title}</h1><span>${right}</span></header>`;
const bottomBar = (...bs) => `<footer class="f-foot">${bs.map(([t, f, kind = 'filled']) => `<button type="button" class="btn btn--${kind} btn--${kind === 'filled' ? 'superior' : 'subordinate'} btn--lg" data-f="${f}">${t}</button>`).join('')}</footer>`;
const use = (id, c = '') => `<svg class="icon ${c}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const fRows = rows => rows.map(([k, v]) => `<div class="f-row"><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
const meter = n => `<div class="f-meter" role="progressbar" aria-valuenow="${Math.round(n)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${n}%"></i></div>`;
let playing = null;
const stopVideo = () => { clearInterval(playing); playing = null; };
/** QR 圖樣：依人員與每分鐘的時間產生，僅供示範 */
function qrSvg(seed) {
  const n = 25, r = rng(seed), on = (x, y) => { for (const [a, b] of [[0, 0], [n - 7, 0], [0, n - 7]]) { const i = x - a, j = y - b; if (i >= -1 && i <= 7 && j >= -1 && j <= 7) return i >= 0 && i <= 6 && j >= 0 && j <= 6 && (i === 0 || i === 6 || j === 0 || j === 6 || (i > 1 && i < 5 && j > 1 && j < 5)); } return null; };
  let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const f = on(x, y), v = r() < .48; if (f ?? v) d += `M${x} ${y}h1v1h-1z`; } return `<svg class="f-qr" viewBox="0 0 ${n} ${n}" role="img" aria-label="進場 QR Code（示範）" shape-rendering="crispEdges"><path d="${d}" fill="currentColor"/></svg>`;
}
const FIELD = {
  'w-login'(el) {
    el.innerHTML = `<section class="auth"><div class="brand brand--lg"><img src="assets/logo.png" alt="" width="20" height="20"><span>承攬商與施工管理平台</span></div><p class="f-hint">施工人員請用手機號碼進入。從簡訊連結開啟時，會自動帶入號碼與驗證碼。</p>
      ${Field.input('手機號碼', '0933-555-128', { req: true })}${Field.input('簡訊驗證碼', '482913', { req: true })}<button type="button" class="link" data-f="resend">重新傳送驗證碼</button><button type="button" class="w-full btn btn--filled btn--superior btn--lg" data-f="enter">進入</button></section>`; demoRoles($('.auth', el));
  },
  'w-training'(el) {
    if (!W.started) { W.started = true; dropRow('entry-live', WORKER.name); dropRow('entry-log', WORKER.name); } stopVideo(); const cur = W.view ?? Math.min(W.done, 3), [name, time] = UNITS[cur], all = W.done >= 4;
    el.innerHTML = `${appBar('安全教育訓練', `${W.done} / 4`)}<div class="f-body"><section class="f-card gap-12"><small>${WORKER.order}｜${WORKER.unit} ${WORKER.place}</small><h2>進場前安全教育訓練</h2><small class="c-text-secondary">完成期限 2026-12-11 17:00</small>${meter(W.done * 25)}<small>已完成 ${W.done} / 4 單元</small></section>
      <button type="button" class="f-video" data-f="play" style="background-image:url(assets/training.jpg)" aria-label="播放第 ${cur + 1} 單元">${use('play-circle-02')}<span>第 ${cur + 1} 單元｜${name}　<b>${time}</b></span><i></i></button>
      <section class="f-card f-units">${UNITS.map(([t, d], i) => { const ok = i < W.done, on = i === cur && !ok; return `<button type="button" data-f="unit" data-i="${i}"${i > W.done ? ' disabled' : ''} class="${on ? 'is-on' : ok ? 'is-ok' : ''}">${use(on ? 'play-circle-02' : 'checkmark-circle-03', 'icon-20')}<span>${i + 1}. ${t}</span><small>${ok ? '已完成' : d}</small></button>`; }).join('')}</section><button type="button" class="f-exit" data-f="exit">登出</button></div>
      ${bottomBar(all ? W.passed ? ['查看測驗結果', 'to-result'] : ['開始測驗', 'quiz'] : cur < W.done ? ['回到目前單元', 'cur-unit'] : [W.done === 3 ? '看完本單元，開始測驗' : '看完本單元，下一步', 'next-unit'])}`;
  },
  'w-quiz'(el) {
    if (W.done < 4) return go('w-training'); const [kind, q, opts] = QUIZ[W.i], a = W.answers[W.i];
    el.innerHTML = `${appBar('安全測驗', `${W.i + 1} / 10`, true)}<div class="f-body"><div class="col gap-8"><small>第 ${W.i + 1} 題，共 10 題｜及格 80 分</small>${meter((W.i + 1) * 10)}</div><section class="f-card gap-16"><small class="c-text-theme">${kind}</small><h2>${q}</h2>${opts.map((t, i) => `<button type="button" role="radio" aria-checked="${a === i}" class="f-opt" data-f="pick" data-i="${i}"><i></i>${kind === '是非題' ? '' : 'ABCD'[i] + '. '}${t}</button>`).join('')}</section><small>剩餘作答次數 ${W.tries} 次；未通過需重新觀看答錯題目的對應單元</small></div>${bottomBar(...(W.i ? [['上一題', 'prev-q', 'outlined']] : []), [W.i === 9 ? '送出測驗' : '下一題', 'next-q'])}`;
  },
  'w-result'(el) {
    if (!W.at) return go('w-training'); const ok = W.passed, wrong = [...new Set(QUIZ.filter((q, i) => W.answers[i] !== q[3]).map(q => q[4]))];
    el.innerHTML = `${appBar('測驗結果', '', true)}<div class="f-body f-body--center"><div class="f-badge${ok ? '' : ' is-bad'}">${use(ok ? 'checkmark-circle-03' : 'cross-circle')}</div><h2>${ok ? '測驗通過' : '測驗未通過'}</h2><p>得分 ${W.score} 分（及格 80 分）</p><section class="f-card gap-10"><dl>${fRows(ok ? [['姓名', WORKER.name], ['所屬承攬商', WORKER.co], ['完成時間', W.at], ['訓練有效期', '至 2027-12-10（1 年）'], ['適用施工單', WORKER.order]] : [['姓名', WORKER.name], ['作答時間', W.at], ['需重看單元', wrong.map(n => `第 ${n} 單元`).join('、')], ['剩餘次數', `${W.tries} 次`]])}</dl></section>
      <p class="f-note${ok ? '' : ' is-bad'}">${ok ? '有效期內再次進入本大樓施工，免重複受訓；到期前 30 天會以簡訊提醒。' : W.tries ? '請重新觀看答錯題目的對應單元，再作答一次。' : '已達作答次數上限，請聯絡承攬商負責人重新開放。'}</p></div>${bottomBar(ok ? ['查看我的進場 QR Code', 'to-pass'] : W.tries ? ['重新觀看', 'retry'] : ['重新開放（示範）', 'reset'])}`;
  },
  'w-pass'(el) {
    if (!W.passed) return go('w-training'); const seed = () => `${WORKER.name}${Math.floor(Date.now() / 6e4)}`;
    el.innerHTML = `${appBar('我的進場證', '', true)}<div class="f-body"><section class="f-card f-pass"><div class="row gap-12 ai-c w-full"><span class="f-avatar">${WORKER.name[0]}</span><div><h2>${WORKER.name}</h2><small>${WORKER.co}｜${WORKER.job}</small></div></div><div class="f-qr-box">${qrSvg(seed())}</div><small>QR Code 每 60 秒自動更新，請勿截圖使用</small></section>
      <section class="f-card gap-8"><h3>今日可進場</h3><dl>${fRows([['時段', `12-12${FIELD_WEEK}08:00–17:00`], ['地點', WORKER.place], ['施工單', `${WORKER.order}｜${WORKER.unit}`]])}</dl></section>
      <section class="f-card gap-10"><h3>資格狀態</h3>${[['勞保', '至 2027-06-30', '有效'], ['安全教育訓練', '至 2027-12-10', '有效'], ['電氣證照', '至 2027-01-05', '即將到期'], ['危害告知單', '已繳回 12-11', '有效']].map(([a, b, s]) => `<div class="f-qual"><span>${a}</span><small>${b}</small>${tagHtml(s)}</div>`).join('')}</section><button type="button" class="f-exit" data-f="exit">登出</button></div>`;
    const t = setInterval(() => { if (!el.isConnected) return clearInterval(t); if (Date.now() % 6e4 < 1000) $('.f-qr-box', el).innerHTML = qrSvg(seed()); }, 1000);
  },

  /* ===== 保安 ===== */
  'g-scan'(el) { scanPage(el, 'people', false); }, 'g-id'(el) { scanPage(el, 'people', true); }, 'g-plate'(el) { scanPage(el, 'cars', false); }, 'g-plate-input'(el) { scanPage(el, 'cars', true); },
  'g-result'(el) {
    const id = current.rec, r = checkEntry(id); if (!r) return go('g-scan'); const { x, items, why, car } = r, bad = !!why, t = G.scanAt ?? hm(), rec = G.saved === id;
    el.innerHTML = `${guardBar()}<div class="f-split"><section class="g-card"><div class="g-banner${bad ? ' is-bad' : ''}">${use(bad ? 'close-circle-fill' : 'check-circle-fill')}<strong>${bad ? '不可進場' : '可進場'}</strong><span>${x.day ?? FIELD_DAY} ${t} ${car ? '辨識' : '掃描'}${bad ? '' : `｜${car ? '今日' : ''}第 ${1 + G[car ? 'cars' : 'people'].list.filter(l => l[1] === id && l[3]).length - (rec ? 1 : 0)} 次進場`}</span></div><div class="g-who"><h2>${esc(id)}</h2><p>${esc(x.full)}｜${esc(x.job)}</p><p>${x.order ? `施工單 ${x.order}｜${esc(x.place)}` : '查無對應施工單'}</p></div><ul>${items.map(([a, b, ok = true]) => `<li class="${ok ? '' : 'is-bad'}">${use(ok ? 'check-circle-fill' : 'close-circle-fill', 'icon-20')}<div><strong>${a}</strong><span>${esc(b)}</span></div></li>`).join('')}</ul></section>
      <section class="g-side">${bad ? `<h3>不可進場原因</h3><div class="g-reason"><strong>${why[0]}</strong><p>${why[1]}</p></div><h3>處理方式</h3><ol>${why[2].map(s => `<li>${s}</li>`).join('')}</ol>` : `<h3>${car ? '車輛資訊' : '今日作業'}</h3><dl>${x.info.map(([k, v]) => `<div class="f-row"><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><p class="g-tip">${x.note}</p>`}<span class="flex-1"></span>
      ${rec ? '' : `<button type="button" class="btn btn--pill btn--filled btn--${bad ? 'danger' : 'superior'}" data-f="${bad ? 'deny' : 'allow'}">${bad ? '記錄拒絕進場' : '確認放行，記錄進場'}</button>`}${bad ? '<button type="button" class="btn btn--pill btn--outlined btn--subordinate" data-f="notify">通知承攬商負責人</button>' : ''}${bad && !rec ? '<button type="button" class="link" data-f="to-scan">返回掃描</button>' : '<button type="button" class="btn btn--pill btn--outlined btn--subordinate" data-f="to-scan">返回掃描</button>'}</section></div>`;
  },
};
for (const id of Object.keys(FIELD)) VINIT[id] = el => { el.classList.add('f-page'); FIELD[id](el); };
const redraw = () => { const b = $('.f-body', current.el)?.scrollTop; FIELD[current.id](current.el); if (b) $('.f-body', current.el).scrollTop = b; };

const GUARD_POSTS = ['A棟 大廳崗哨', 'B棟 大廳崗哨', 'B1 警衛室'], GUARD_STAFF = ['王志強', '李保全', '林士傑', '蘇怡婷'];
const G = { who: '王志強', post: 'A棟 大廳崗哨', scanAt: null, saved: null,
  people: { plan: 24, in: 18, no: 2, list: [['08:12', '陳建宏', '宏達機電｜電工', 1], ['08:09', '張志遠', '崇友電梯｜助手', 0], ['08:05', '林育成', '永豐營造｜木工', 1], ['08:02', '黃柏翰', '永豐營造｜領班', 1], ['07:58', '吳宗憲', '中興消防｜技術員', 1]] },
  cars: { plan: 6, in: 4, no: 1, list: [['08:15', 'ABC-1234', '永豐營造｜小貨車', 1], ['08:11', 'XYZ-9988', '未列於名冊', 0], ['08:03', 'BDF-5678', '永豐營造｜吊卡車', 1]] } };
const ELEV = { full: '崇友電梯股份有限公司', co: '崇友電梯', order: 'CW-2026-0125', place: 'A棟 1F 電梯機房', period: '2026-12-12 ～ 12-13｜08:00–17:00', haz: '2026-12-11 繳回（陳志明）', lead: '周崇友 0933-222-111' };
/** 查核對象。last4 為身分證末四碼 */
const G_PEOPLE = {
  '李大明': { ...ELEV, last4: '5678', job: '電梯技師', ins: '2027-06-30', cert: '電氣證照 至 2027-01-05（即將到期）', spot: 'A棟 1F 機房', special: '高架作業', info: [['作業內容', '電梯機房設備維修保養'], ['特殊作業', '高架作業（許可 HP-2026-0042 已核發）'], ['同單今日進場', '3 / 6 人'], ['負責人', ELEV.lead]], note: '電氣證照將於 2027-01-05 到期，已自動通知承攬商負責人。' },
  '張志遠': { ...ELEV, last4: '2204', job: '助手', ins: '2027-03-31', cert: '—（助手免證照）', untrained: true },
  '蔡明哲': { full: '全興拆除有限公司', co: '全興拆除', last4: '9017', job: '拆除工', order: 'CW-2026-0118', place: 'A棟 15F', period: '2026-11-20 ～ 12-20｜08:00–17:00', haz: '2026-11-19 繳回', ins: '2027-04-30', cert: '施工架組配 至 2028-03-31', day: '2026-12-15', train: '2027-11-18', spot: 'A棟 15F', special: '高架作業', lead: '張全興 0922-456-789', info: [['作業內容', '15F 辦公室隔間拆除'], ['特殊作業', '高架作業'], ['同單今日進場', '1 / 5 人'], ['負責人', '張全興 0922-456-789']], note: '本施工單已復工，請提醒人員依復工條件作業。' },
};
const G_CARS = {
  'ABC-1234': { full: '永豐營造股份有限公司', co: '永豐營造', job: '小貨車', order: 'CW-2026-0128', place: 'B棟 3F-301', period: '2026-12-01 ～ 12-31｜08:00–17:00', checked: '2026-08-20', driver: '陳志明（08:02 進場）', lead: '陳志明 0912-345-678', info: [['車種', '小貨車（總重 3.5 噸）'], ['停放區域', 'B1 卸貨區（限停 2 小時）'], ['同單今日車輛', '1 / 2 輛'], ['負責人', '陳志明 0912-345-678']], note: '車輛入場後請引導至 B1 卸貨區，逾時將通知負責人移車。' },
  'BCD-5678': { full: '永豐營造股份有限公司', co: '永豐營造', job: '吊卡車', order: 'CW-2026-0128', place: 'B棟 3F-301', period: '2026-12-01 ～ 12-31｜08:00–17:00', checked: '2025-12-29', driver: '李明哲（07:55 進場）', lead: '陳志明 0912-345-678', info: [['車種', '吊卡車（總重 8.5 噸）'], ['停放區域', 'B1 卸貨區（限停 2 小時）'], ['同單今日車輛', '2 / 2 輛'], ['負責人', '陳志明 0912-345-678']], note: '吊掛作業前，請確認作業許可已張貼於現場。' },
  'XYZ-9988': { full: '無對應承攬商', job: '廂型車' },
};
const UNKNOWN_CAR = { full: '無對應承攬商', job: '車種未登錄' };
/** 資格檢核：依目前的施工單、名冊與訓練狀態判斷 */
function checkEntry(id) {
  const car = /\d{4}$/.test(id ?? ''), x = car ? G_CARS[id] ?? UNKNOWN_CAR : G_PEOPLE[id]; if (!x) return null; const o = x.order && order(x.order), stop = o?.status === '停工' && STOPS.find(s => s.order === o.id && s.status !== '已復工');
  const stopItem = stop && ['施工單狀態正常', `停工中（${stop.id}，待核准復工）`, false], stopWhy = stop && ['施工單停工中', `施工單 ${o.id} 因「${stop.reason.replace(/（.*/, '')}」於 ${stop.time.slice(0, 5)} 停工，停工期間該單所有人員與車輛皆不可進場。`, ['請承攬商負責人於系統提出復工申請', '物業核准復工後，門禁權限自動恢復', '拒絕紀錄會同步至進場紀錄報表']];
  if (car) {
    if (!x.order) return { x, car, items: [['施工期間內', '—'], ['保險有效', '—'], ['列於施工申請名冊', '未列於任何今日有效施工單的車輛名冊', false], ['定期檢驗合格', '—'], ['駕駛已進場', '—']], why: ['未列於施工申請名冊', `車牌 ${id} 不在今日任何有效施工單的車輛名冊中，系統只允許施工申請名冊內的車輛進場。`, ['請駕駛聯繫承攬商負責人確認施工單', '由申請人於施工申請紀錄補件新增車輛，核准後再行查核', '拒絕紀錄會同步至進場紀錄報表']] };
    const v = V_VEHICLES.find(y => y.name === id), old = v && v.end < fmtDash(new Date()), off = v?.state === '停用';
    return { x, car, items: [['施工期間內', x.period], ['保險有效', '強制險、第三人責任險 有效至 2027-05-31'], ['列於施工申請名冊', off ? '車輛已停用' : `${x.order} 車輛名冊`, !off], ['定期檢驗合格', v ? `檢驗有效至 ${v.end}` : `最近檢驗 ${x.checked}`, !old], ...(stopItem ? [stopItem] : [['駕駛已進場', x.driver]])], why: stopWhy || (off ? ['車輛已停用', `車牌 ${id} 已由承攬商停用，無法進場。`, ['請承攬商負責人確認車輛狀態', '改用名冊內其他車輛', '拒絕紀錄會同步至進場紀錄報表']] : old ? ['檢驗報告已過期', `車牌 ${id} 的合格檢驗報告已於 ${v.end} 到期，更新前不可進場。`, ['請承攬商至「車輛名冊」更新檢驗報告', '更新後重新辨識車牌', '拒絕紀錄會同步至進場紀錄報表']] : null) };
  }
  const n = id === WORKER.name ? W.done : 0, ok = id === WORKER.name ? trained() : !x.untrained, train = ['安全教育訓練', ok ? `有效至 ${x.train ?? '2027-12-10'}` : n >= 4 ? '單元已看完，測驗未通過' : `未完成（${n} / 4 單元）`, ok];
  const tail = [['勞保有效', `有效至 ${x.ins}`], ['證照有效', x.cert]]; return { x, items: [['施工期間內', x.period], ['危害告知單已繳回', x.haz], ...(stopItem ? [stopItem, tail[0], train] : [train, ...tail])], why: stopWhy || (ok ? null : ['安全教育訓練未完成', `此人員尚未完成本施工單的進場前安全教育訓練（${n >= 4 ? '測驗未通過' : `${n} / 4 單元`}），完成並通過測驗後才能進場。`, ['請人員以手機完成線上訓練與測驗（約 25 分鐘）', '通過後重新出示 QR Code 掃描', '拒絕紀錄會同步至進場紀錄報表']]) };
}
const guardBar = () => `<header class="g-bar"><h1>進場查核｜${G.post}</h1><span>${FIELD_DAY}${FIELD_WEEK}</span><button type="button" data-f="shift">保全 ${G.who}</button></header>`;
function scanPage(el, kind, input) {
  const car = kind === 'cars', s = G[kind], seg = `<div class="segmented"><button type="button" class="segmented__item${car ? '' : ' is-active'}" data-f="mode" data-to="g-scan">人員 QR Code</button><button type="button" class="segmented__item${car ? ' is-active' : ''}" data-f="mode" data-to="g-plate">車牌</button></div>`; G.saved = null; G.scanAt = null;
  el.innerHTML = `${guardBar()}<div class="f-split f-split--scan">${input ? `<section class="g-input">${seg}<h2>${car ? '手動輸入車牌' : '以身分證末四碼查詢'}</h2><div class="g-form">${Field.input(car ? '車牌號碼' : '身分證字號末四碼', car ? 'ABC-1234' : '5678', { req: true })}<button type="button" class="btn btn--filled btn--superior btn--lg w-full" data-f="query">查詢</button><button type="button" class="link" data-f="mode" data-to="${car ? 'g-plate' : 'g-scan'}">返回掃描</button></div></section>`
    : `<section class="g-camera${car ? ' g-camera--car' : ''}" style="background-image:linear-gradient(rgb(0 0 0/20%),rgb(0 0 0/20%)),url(assets/${car ? 'scan-plate' : 'scan-person'}.jpg)">${seg}<button type="button" class="g-frame" data-f="scan" aria-label="${car ? '辨識車牌' : '掃描 QR Code'}（示範：選擇對象）"><i></i></button><p>${car ? '請將車牌對準框內，系統將自動辨識並比對施工申請名冊' : '請施工人員出示「我的進場證」QR Code'}</p><button type="button" class="btn btn--filled btn--superior btn--lg" data-f="mode" data-to="${car ? 'g-plate-input' : 'g-id'}">${car ? '手動輸入車牌' : '改用身分證末四碼查詢'}</button><small>示範：點掃描框，選擇要${car ? '辨識的車輛' : '掃描的人員'}</small></section>`}
    <aside class="g-list"><div class="g-stats"><div><small>今日預計${car ? '車輛' : ''}</small><b>${s.plan}</b></div><div><small>已進場</small><b class="c-status-success">${s.in}</b></div><div><small>拒絕</small><b class="c-status-error">${s.no}</b></div></div><h3>最近${car ? '車輛' : ''}查核</h3><div class="g-recent">${s.list.map(([t, n, d, ok]) => `<button type="button" data-f="recent" data-id="${esc(n)}"><time>${t}</time><span><strong>${esc(n)}</strong><small>${esc(d)}</small></span><em class="${ok ? '' : 'is-bad'}">${ok ? '可進場' : '不可進場'}</em></button>`).join('')}</div></aside></div>`;
}
/** 放行／拒絕：更新崗哨統計，並寫入物業端的進場管制與報表 */
function recordEntry(ok) {
  const id = current.rec, { x, why, car } = checkEntry(id), s = G[car ? 'cars' : 'people'], t = G.scanAt, kind = car ? '車輛' : '人員', co = x.co ?? '—', od = x.order ?? '—', again = s.list.some(l => l[1] === id && !!l[3] === ok);
  if (!again) s[ok ? 'in' : 'no']++; s.list.unshift([t, id, x.co ? `${x.co}｜${x.job}` : '未列於名冊', ok ? 1 : 0]); G.saved = id;
  if (ok) { dropRow('entry-live', id); addRow('entry-live', { '姓名／車牌': id, '類型': kind, '承攬商': co, '職務／車種': x.job, '作業位置': car ? 'B1 卸貨區' : x.spot ?? x.place, '進場時間': t, '施工單': od, '特殊作業': x.special ?? '—' }, id); addRow('entry-log', { '姓名／車牌': id, '類型': kind, '承攬商': co, '施工單': od, '進場時間': t, '離場時間': '—', '在場時數（時）': '0.0', '查核崗哨': car ? 'B1 車道' : G.post }, id); }
  else { dropRow('entry-live', id); addRow('entry-exceptions', { '姓名／車牌': id, '類型': kind, '承攬商': co, '施工單': od, '查核時間': t, '不可進場原因': why[0], '查核人員': G.who }, id); }
  addRow('report-entry', { '時間': `${FIELD_DAY.slice(5)} ${t}`, '施工單': od, '承攬商': co, '姓名': id, '職工別': x.job, '進／離場': '進場', '結果': { tag: ok ? '允許' : '拒絕' }, '拒絕原因': ok ? '—' : why[0], '查驗人員': `${G.who}（${G.post}）` }, id);
}
/** 值班人員與崗哨：登入後、交班時選擇 */
function openShift(first) {
  const d = showDialog({ title: first ? '開始值勤' : '交班', body: Field.select('崗哨', G.post, GUARD_POSTS, { req: true }) + Field.select('值班人員', first ? '' : G.who, GUARD_STAFF, { req: true }), actions: [...(first ? [] : [{ text: '取消', kind: 'outlined' }]), { text: first ? '開始值勤' : '確認交班', run: x => { if (!validate(x)) return false; const [p, w] = $$('.select', x).map(selectValue); G.post = p; G.who = w; toast(first ? `${w} 已開始值勤` : `已交班給 ${w}`); go('g-scan'); } }] });
  if (first) { $('[data-close]', d).remove(); $$('.select__value', d)[1].dataset.placeholder = '請選擇值班人員'; }
}
const pickEntry = id => { G.scanAt = hm(); go(`g-result--${id}`); };
const FIELD_ACT = {
  enter() { const [p, c] = $$('.auth input', current.el), bad = [[p, !/^09\d{2}-?\d{3}-?\d{3}$/.test(p.value.trim()) && '請輸入正確的手機號碼'], [c, !/^\d{6}$/.test(c.value.trim()) && '請輸入 6 碼驗證碼']].filter(([i, m]) => { const f = i.closest('.field'); f.classList.toggle('is-invalid', !!m); if (m) f.dataset.error = m; return m; }); if (bad.length) return bad[0][0].focus(); setRole('worker'); go(W.passed ? 'w-pass' : 'w-training'); },
  resend() { toast('驗證碼已重新傳送'); }, exit() { go('login'); },
  play(b) { if (playing) { stopVideo(); b.classList.remove('is-playing'); return; } const bar = $('i', b); let v = W.play = 0; b.classList.add('is-playing'); playing = setInterval(() => { if (!b.isConnected) return stopVideo(); v = Math.min(100, v + 3); bar.style.width = v + '%'; if (v === 100) { stopVideo(); b.classList.remove('is-playing'); toast('本單元已播放完畢'); } }, 80); },
  unit(b) { W.view = +b.dataset.i; redraw(); if (W.view >= W.done) W.view = null; },
  'next-unit'() { W.view = null; W.done++; if (W.done === 4) { Object.assign(W, { i: 0, answers: [] }); return go('w-quiz'); } redraw(); $('.f-body', current.el).scrollTop = 0; },
  'cur-unit'() { redraw(); },
  quiz() { Object.assign(W, { i: 0, answers: [] }); go('w-quiz'); }, 'to-result'() { go('w-result'); }, 'to-pass'() { go('w-pass'); },
  pick(b) { W.answers[W.i] = +b.dataset.i; redraw(); }, 'prev-q'() { W.i--; redraw(); },
  'next-q'() { if (W.answers[W.i] === undefined) return toast('請先選擇答案', 'info'); if (W.i < 9) { W.i++; return redraw(); } W.score = QUIZ.filter((q, i) => W.answers[i] === q[3]).length * 10; W.passed = W.score >= 80; W.at = `2026-12-10 ${hm()}`; if (!W.passed) W.tries--; go('w-result'); },
  retry() { const first = Math.min(...QUIZ.filter((q, i) => W.answers[i] !== q[3]).map(q => q[4])); W.done = first - 1; W.view = null; W.at = ''; go('w-training'); }, reset() { Object.assign(W, { tries: 3, done: 0, view: null, at: '' }); go('w-training'); },
  mode(b) { go(b.dataset.to); }, shift(b) { menu(b, ['交班', '登出'], null, v => v === '交班' ? openShift() : go('login')); }, 'to-scan'() { go(/\d{4}$/.test(current.rec) ? 'g-plate' : 'g-scan'); },
  scan(b) { const car = current.id === 'g-plate', L = Object.keys(car ? G_CARS : G_PEOPLE), label = n => car ? `${n}（${G_CARS[n].co ?? '未列名冊'}）` : `${n}（${G_PEOPLE[n].co}）`; menu(b, L.map(label), null, v => pickEntry(v.replace(/（.*/, ''))); },
  recent(b) { const id = b.dataset.id; if (G_PEOPLE[id] || /\d{4}$/.test(id) && (G_CARS[id] || !/BDF/.test(id))) return pickEntry(id); const [t, n, d, ok] = [...G.people.list, ...G.cars.list].find(l => l[1] === id); showDialog({ title: `查核紀錄｜${n}`, body: Field.dl([[/\d{4}$/.test(n) ? '車牌' : '姓名', n], ['承攬商｜職務', d], ['查核時間', `${FIELD_DAY} ${t}`], ['結果', { tag: ok ? '允許' : '拒絕' }]]) }); },
  query() { const f = $('.g-form .field', current.el), v = $('input', f).value.trim().toUpperCase(), car = current.id === 'g-plate-input', id = car ? v : Object.keys(G_PEOPLE).find(n => G_PEOPLE[n].last4 === v), msg = car ? !/^[A-Z0-9]{2,4}-\d{4}$/.test(v) && '車牌格式不正確，例如 ABC-1234' : !/^\d{4}$/.test(v) ? '請輸入 4 碼數字' : !id && '查無符合的人員，請確認末四碼或改用 QR Code'; f.classList.toggle('is-invalid', !!msg); if (msg) { f.dataset.error = msg; return $('input', f).focus(); } pickEntry(id); },
  allow() { recordEntry(true); toast('已放行並記錄進場'); go(/\d{4}$/.test(current.rec) ? 'g-plate' : 'g-scan'); }, deny() { recordEntry(false); toast('已記錄拒絕進場，並以簡訊通知承攬商負責人'); redraw(); },
  notify() { const x = checkEntry(current.rec).x; toast(x.lead ? `已以簡訊通知 ${x.lead.split(' ')[0]}` : '查無對應承攬商，請駕駛自行聯繫', x.lead ? 'success' : 'info'); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) FIELD_ACT[b.dataset.f](b); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.g-form input')) FIELD_ACT.query(); });

/* ===== 登入頁最下方的示範身分 ===== */
const DEMO = [['desktop', '電腦', ['property', 'vendor', 'tenant']], ['phone', '手機', ['property', 'vendor', 'tenant', 'worker']], ['tablet', '平板', ['guard']]];
function demoRoles(host) {
  $('.demo-roles', host)?.remove(); const box = make('div', { className: 'demo-roles' }, make('p', {}, '示範身分'));
  DEMO.filter(([k]) => k !== 'desktop' || innerWidth > 720).forEach(([k, label, list]) => box.append(make('p', {}, make('span', {}, label), ...list.map(r => { const b = make('button', { type: 'button', className: 'demo-role__item' }, ROLES[r].label); b.dataset.role = r; b.dataset.device = k; b.classList.toggle('is-active', demoPick === `${k}.${r}`); return b; })))); host.append(box);
}
let demoPick = '';

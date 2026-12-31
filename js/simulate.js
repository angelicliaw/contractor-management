/* 假資料模擬：把 data.js 補齊成完整的示範資料庫，並把列表延伸到 Figma 標示的總筆數。
 * 所有內容都由單號推算，重新整理後結果一致。 */
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
function rng(seed) { let a = hash(seed); return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (r, list) => list[Math.floor(r() * list.length)];
const md = d => `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const short = n => n.replace(/(股份有限公司|有限公司)$/, '');

const NAMES = ['陳志明', '林小華', '王建國', '張志遠', '李明哲', '黃柏翰', '吳宗憲', '蔡明哲', '許文彬', '劉俊傑', '鄭凱文', '周家豪', '謝承恩', '洪偉倫', '郭品宏', '邱建中', '曾國維', '廖永祥', '賴俊宏', '徐志豪', '蘇柏元', '葉家銘', '江承翰', '何志偉', '羅文傑', '高振宇', '潘冠廷', '簡志成', '朱育賢', '鍾明宏'];
const HOSTS = { '富邦人壽': ['王小明', 'B棟 3F-301'], '誠品生活': ['吳旻潔', 'A棟 12F'], '統一超商': ['鄭雅文', 'A棟 1F-105'], '中華電信': ['蔡志豪', 'A棟 15F'], '國泰世華': ['郭明鑑', 'B棟 5F'], '新光人壽': ['許心怡', 'A棟 3F'], '玉山銀行': ['黃雅玲', 'B棟 3F-301'], '台灣大哥大': ['李佳穎', 'B棟 6F'], '宏碁科技': ['張書豪', 'A棟 8F'], '物業管理中心': ['林益凡', 'B棟 B1'] };
const VENDORS = [['永豐營造', '陳志明'], ['全興拆除', '張全興'], ['大安機電', '李大安'], ['大安室內設計', '王大安'], ['崇友電梯', '周崇友'], ['宏達機電', '王宏達'], ['中興消防', '陳中興'], ['冠宇消防', '張建國'], ['順發搬家', '何志偉'], ['士林電機', '黃俊宏'], ['潔亮清潔', '蘇美惠']];
const WORKS = { '室內裝修': '辦公室室內裝修', '設備安裝': '會議室設備安裝', '設備維修保養': '空調設備保養', '拆除': '隔間拆除', '搬遷': '辦公家具搬遷', '消防工程': '消防管線更新' };
const TRADES = ['工地主任', '電焊技術工', '木工', '電工', '水電工', '拆除技術工', '消防技術員', '電梯技師', '一般工', '搬運工'];
const GUARDS = ['劉建宏（B1 警衛室）', '蘇怡婷（A棟 1F）', '王志強（A棟 1F）', '李保全（B1 警衛室）'];
const STATUS_COLOR = { '草稿': 'inactive', '待租戶確認': 'cyan', '租戶退回': 'error', '即將到期': 'warning', '審核中': 'progress', '待補件': 'warning', '已退件': 'error', '進場準備中': 'cyan', '施工中': 'theme', '停工': 'error', '待驗收': 'progress', '驗收中': 'purple', '待結算': 'warning', '待結案': 'progress', '已結案': 'success',
  '待確認': 'progress', '待改善': 'warning', '逾期未改善': 'error', '停工中': 'error', '待審核復工': 'warning', '已復工': 'success', '待巡查': 'warning', '已完成': 'success', '逾期': 'error', '待排定': 'warning', '待排定驗收': 'warning', '已排定': 'progress', '退回改善': 'error', '通過': 'success', '符合': 'success', '不符合': 'error', '已結算': 'success',
  '正常': 'success', '停權': 'error', '資格不符': 'warning', '停用': 'inactive', '啟用': 'success', '待審核': 'warning', '已核准': 'success', '已退回': 'error', '有效': 'success', '全部有效': 'success', '涵蓋施工期間': 'success', '即將到期': 'warning', '已過期': 'error', '輕微': 'progress', '一般': 'warning', '重大': 'error', '允許': 'success', '拒絕': 'error', '可入場': 'success', '不可入場': 'error', '未完成': 'error', '待物業確認': 'warning', '不通過': 'error', '承攬商管理': 'progress', '施工單': 'cyan', '違規與停工': 'warning', '匯出下載': 'purple' };
const tagHtml = t => `<span class="tag tag--${STATUS_COLOR[t] ?? 'inactive'}">${esc(t)}</span>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/* ===== 補齊施工單：CW-2026-0001 ～ 0145 ===== */
const byId = (list, id) => id == null ? undefined : list.find(x => x.id === id || x.code === id || x.order === id);
const order = id => byId(ORDERS, id);
function completeOrder(o) {
  const r = rng(o.id), n = +o.id.slice(-4);
  o.unit ??= pick(r, Object.keys(HOSTS)); o.place ??= HOSTS[o.unit]?.[1] ?? 'A棟 5F';
  o.type ??= /拆/.test(o.name) ? '拆除' : /空調|貨梯|維修/.test(o.name) ? '設備維修保養' : pick(r, Object.keys(WORKS));
  o.name ??= `${o.place.split(' ')[1] ?? ''} ${WORKS[o.type] ?? o.type}`.trim();
  if (!o.contractor) [o.contractor] = o.type === '拆除' ? VENDORS[1] : o.type === '搬遷' ? VENDORS[8] : o.type === '室內裝修' ? pick(r, [VENDORS[0], VENDORS[3]]) : pick(r, VENDORS.slice(2, 8));
  if (!o.period && o.status !== '草稿') { const s = new Date(2026, 0, 4 + Math.round(n * 2.55)), e = addDays(s, 2 + Math.floor(r() * 18)); o.period = [fmtDash(s), fmtDash(e)]; }
  o.status ??= n >= 118 ? pick(r, ['施工中', '進場準備中']) : '已結案';
  o.special ??= pick(r, ['', '', '動火', '高架', '電氣作業', '吊掛']); if (o.special === '—') o.special = '';
  o.hours ??= '08:00–17:00'; o.self = o.unit === '物業管理中心'; o.deposit = o.self ? 0 : { '室內裝修': 30000, '拆除': 50000, '搬遷': 20000 }[o.type] ?? 20000;
  o.people ??= 2 + Math.floor(r() * 8);
  return o;
}
for (let n = 1; n <= 145; n++) { const id = `CW-2026-${String(n).padStart(4, '0')}`; if (!order(id)) ORDERS.push({ id }); }
ORDERS.forEach(completeOrder); ORDERS.sort((a, b) => b.id.localeCompare(a.id));
order('CW-2026-0128').deposit = 50000;
const contractorOf = name => CONTRACTORS.find(c => c.short === short(name) || short(name).startsWith(c.short) || c.short.startsWith(name));
const contactOf = name => contractorOf(name)?.contact ?? VENDORS.find(v => v[0] === short(name))?.[1] ?? pick(rng(name), NAMES);
const hostOf = unit => HOSTS[short(unit)]?.[0] ?? TENANTS.find(t => t.short.startsWith(unit))?.contact ?? pick(rng(unit), NAMES);
/** 承攬商累計記點：不足的部分補上歷史違規，讓明細加總等於記點 */
CONTRACTORS.forEach(c => {
  let left = c.points - VIOLATIONS.filter(v => c.short.startsWith(v.contractor)).reduce((s, v) => s + +v.points, 0), i = 1; const r = rng(c.name);
  while (left > 0) { const p = left >= 4 ? 4 : left > 2 ? 2 : left; left -= p; const t = new Date(2026, 3 + i, 6 + Math.floor(r() * 18)), od = ORDERS.find(o => c.short.startsWith(o.contractor)) ?? ORDERS[40 + i]; VIOLATIONS.push({ id: `VI-${pad2(t.getMonth() + 1)}${pad2(t.getDate())}-${pad2(10 + i)}`, time: `${md(t)} 10:${pad2(10 + i * 7)}`, order: od.id, contractor: c.short, type: p === 4 ? '開口未設護欄' : '未戴安全帽', level: p === 4 ? '重大' : '一般', points: String(p), due: '—', status: '已結案', past: true }); i++; }
});

/* ===== 列表延伸 ===== */
const TOTAL = { home: 12, reviews: 128, 'entry-live': 48, 'entry-log': 326, 'report-entry': 1284, 'report-audit': 132, 'report-log': 486 };
const ACTION_ICON = { '修改重送': 'license-draft', '回報改善': 'pen-01', '逾期回報': 'pen-01', '申請復工': 'play-circle-02', '完工申報': 'task-done-01', '重新申報': 'task-done-01', '結算明細': 'license-draft', '編輯': 'pen-01',  '審核': 'checkmark-circle-03', '驗收': 'task-done-01', '確認': 'checkmark-circle-03', '排定驗收': 'calendar-add-01', '結算': 'checkmark-circle-03', '補件': 'license-draft', '繼續編輯': 'pen-01', '展延工期': 'calendar-add-01', '開始巡查': 'play-circle-02' };
const actionHtml = t => `<button type="button" class="btn btn--text ${t === '逾期回報' ? 'btn--danger' : 'btn--superior'} btn--sm" data-action="${t}"><svg class="icon icon-16" aria-hidden="true"><use href="#i-${ACTION_ICON[t] ?? 'checkmark-circle-03'}"/></svg>${t}</button>`;
/** 複製第一列當樣板，cells：字串、{tag}、{action}；undefined 保留樣板內容 */
function makeRow(st, cells, id) {
  const tr = st.template.cloneNode(true);
  [...tr.cells].forEach((td, i) => { const c = cells[i]; if (c === undefined) { if (st.heads[i] === '動作') td.innerHTML = ''; return; } if (c?.tag) td.innerHTML = tagHtml(c.tag); else if (c?.action) td.innerHTML = actionHtml(c.action); else td.textContent = c || (/動作/.test(st.heads[i]) ? '' : '—'); });
  tr.dataset.id = id ?? cells.find(c => typeof c === 'string' && c) ?? ''; const ck = $('.check', tr); if (ck) ck.checked = false; delete tr.dataset.off;
  return tr;
}
const byHead = (st, map) => st.heads.map(h => map[h]);
function orderCells(st, page, o) {
  const p = o.period?.map(x => x.slice(5)) ?? [];
  return byHead(st, { '施工單': o.id, '施工單編號': o.id, '申請單位': o.unit, '發包單位': page === 'report-audit' && o.self ? '物業自行發包' : o.unit, '承攬商': o.contractor, '位置': o.place, '施工位置': o.place, '施工類型': o.type, '工程名稱': o.name, '特殊作業': o.special || '—', '在場人數': `${o.status === '進場準備中' ? 0 : o.people} 人`, '狀態': { tag: o.status },
    '施工期間': !p.length ? '—' : page === 'reviews' ? p.map(x => x.replace('-', '/')).join('–') : page === 'contractor-works' ? `${o.period[0]} ~ ${p[1]}` : p.join(' ～ '), '動作': { '審核中': { action: '審核' } }[page === 'reviews' && o.status] ?? '', '結案日期': o.status === '已結案' ? fmtDash(addDays(parseDay(o.period[1]), 6)) : '—', '檔案大小': `${40 + hash(o.id) % 180} MB` });
}
const vehicle = r => `${pick(r, ['ABC', 'BDF', 'KLM', 'RCA', 'BKT', 'AXE'])}-${1000 + Math.floor(r() * 8999)}`;
const EXTENDERS = {
  home: (st, n) => ORDERS.filter(o => /施工中|進場準備中/.test(o.status) && !st.has(o.id)).slice(0, n).map(o => makeRow(st, orderCells(st, 'home', o))),
  reviews: (st, n) => ORDERS.filter(o => +o.id.slice(-4) <= 141 && !/草稿|租戶退回/.test(o.status) && !st.has(o.id)).slice(0, n).map(o => makeRow(st, orderCells(st, 'reviews', o))),
  'report-audit': (st, n) => ORDERS.filter(o => !/草稿|審核中|待補件|待租戶確認|已退件/.test(o.status) && !st.has(o.id)).slice(0, n).map(o => makeRow(st, orderCells(st, 'report-audit', o))),
  'entry-live': (st, n) => Array.from({ length: n }, (_, i) => { const r = rng('live' + i), o = pick(r, ORDERS.filter(x => x.status === '施工中')); return makeRow(st, byHead(st, { '姓名／車牌': NAMES[(i * 7) % 30] , '類型': '人員', '承攬商': o.contractor, '職務／車種': pick(r, TRADES), '作業位置': o.place, '進場時間': `0${7 + Math.floor(r() * 2)}:${pad2(Math.floor(r() * 60))}`, '施工單': o.id, '特殊作業': i ? '—' : '動火作業' })); }),
  'entry-log': (st, n) => Array.from({ length: n }, (_, i) => { const r = rng('log' + i), o = pick(r, ORDERS.filter(x => x.status === '施工中')), car = r() < .12, a = 7.5 + r() * 2, h = 1 + r() * 8, t = x => `${pad2(Math.floor(x))}:${pad2(Math.floor(x % 1 * 60))}`; return makeRow(st, byHead(st, { '姓名／車牌': car ? vehicle(r) : pick(r, NAMES), '類型': car ? '車輛' : '人員', '承攬商': o.contractor, '施工單': o.id, '進場時間': t(a), '離場時間': t(a + h), '在場時數（時）': h.toFixed(1), '查核崗哨': car ? 'B1 車道' : pick(r, ['A棟 大廳崗哨', 'B棟 大廳崗哨', 'B1 警衛室']) })); }),
  'report-entry': (st, n) => {
    const why = [['危害告知訓練過期', 14], ['未登錄於人員名冊', 8], ['證件與名冊不符', 6], ['非核准施工時段', 5], ['未配戴安全裝備', 2]].flatMap(([t, c]) => Array(c).fill(t)), live = ORDERS.filter(x => x.status === '施工中');
    return Array.from({ length: n }, (_, i) => { const r = rng('rep' + i), o = pick(r, live), bad = i % 36 === 5 ? why[Math.floor(i / 36)] : null, out = !bad && r() < .42, day = 16 - Math.floor(i / 80), hr = out ? 12 + Math.floor(r() * 6) : 7 + Math.floor(r() * 3); return makeRow(st, byHead(st, { '時間': `12-${pad2(Math.max(1, day))} ${pad2(hr)}:${pad2(Math.floor(r() * 60))}`, '施工單': o.id, '承攬商': o.contractor, '姓名': pick(r, NAMES), '職工別': pick(r, TRADES), '進／離場': out ? '離場' : '進場', '結果': { tag: bad ? '拒絕' : '允許' }, '拒絕原因': bad ?? '—', '查驗人員': pick(r, GUARDS) })); });
  },
  'report-log': (st, n) => Array.from({ length: n }, (_, i) => {
    const r = rng('op' + i), o = pick(r, ORDERS), t = new Date(2026, 11, 13, 15 - i * 2.1), [who, role] = pick(r, [['林益凡', '物業承辦'], ['張經理', '物業主管'], ['李安全', '安衛人員'], ['王安衛', '安衛人員'], ['系統', '自動']]);
    const [kind, what] = pick(r, [['施工單', '核准施工申請'], ['施工單', '退回補件：保險證明已過期'], ['施工單', '排定驗收'], ['承攬商管理', '確認文件更新生效'], ['承攬商管理', '核准註冊'], ['違規與停工', '開立違規，記 1 點'], ['違規與停工', '確認改善完成'], ['匯出下載', '匯出進場紀錄報表'], ['匯出下載', '下載稽核資料包']]);
    return makeRow(st, byHead(st, { '時間': `${md(t)} ${pad2(t.getHours())}:${pad2(t.getMinutes())}`, '操作人': who, '角色': role, '類型': { tag: kind }, '操作內容': what, '對象': kind === '承攬商管理' ? pick(r, CONTRACTORS).name : `${o.contractor}｜${o.id}` })); }),
};
/** 目前操作中新增的列（跨頁共用） */
const ADDED = {};
function extendRows(page, st) {
  const ids = new Set(st.rows.map(r => r.dataset.id)); st.has = id => ids.has(id);
  const need = (TOTAL[page] ?? 0) - st.rows.length; if (need > 0 && EXTENDERS[page]) st.rows.push(...EXTENDERS[page](st, need));
  if (DROPPED[page]) st.rows = st.rows.filter(r => !DROPPED[page].has(r.dataset.id));
  (ADDED[page] ?? []).forEach(a => st.rows.unshift(makeRow(st, byHead(st, a.cells), a.id)));
}
/** 移除一列（例如人員重新進場時取代舊紀錄）；頁面未開啟過則在開啟時套用 */
const DROPPED = {};
function dropRow(page, id) { (DROPPED[page] ??= new Set()).add(id); if (ADDED[page]) ADDED[page] = ADDED[page].filter(a => a.id !== id); const el = cache.get(page), st = el && tables.get(el); if (st) { st.rows = st.rows.filter(r => r.dataset.id !== id); drawTable(st); } }
/** 新增一列到列表最上方；頁面已開啟過就立即更新 */
function addRow(page, cells, id) {
  (ADDED[page] ??= []).push({ cells, id });
  const el = cache.get(page), st = el && tables.get(el); if (st) { st.rows.unshift(makeRow(st, byHead(st, cells), id)); drawTable(st); }
}

/* ===== 紀錄（詳情頁時間軸最上方） ===== */
const LOGS = {};
const now = () => { const d = new Date(); return `${fmtDash(d)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
const ME = '林益凡（物業承辦）';
const log = (id, title, desc, who = ME) => { if (id) { (LOGS[id] ??= []).unshift({ title, time: now(), who, desc }); vendorSync(id, title, desc, who); tenantSync(id, title, desc, who); } };

/* ===== 設定彈窗：各項目的設定值 ===== */
const SETTINGS = {
  'm-work-type': { key: '施工類型', values: {
    '機電工程': { '類型名稱': '機電工程', '必備文件': ['施工計畫書', '風險評估表', '電氣配線圖', '保險證明'], '保證金': '20,000', '審核期限': '3' }, '拆除工程': { '類型名稱': '拆除工程', '必備文件': ['施工計畫書', '風險評估表', '廢棄物清運計畫', '保險證明'], '保證金': '50,000', '審核期限': '5' },
    '消防工程': { '類型名稱': '消防工程', '必備文件': ['施工計畫書', '消防設備師簽證', '保險證明'], '保證金': '30,000', '審核期限': '5' }, '電梯工程': { '類型名稱': '電梯工程', '必備文件': ['施工計畫書', '昇降設備檢查合格證', '保險證明'], '保證金': '20,000', '審核期限': '3' },
    '空調工程': { '類型名稱': '空調工程', '必備文件': ['施工計畫書', '風險評估表', '保險證明'], '保證金': '20,000', '審核期限': '3' }, '弱電工程': { '類型名稱': '弱電工程', '必備文件': ['施工計畫書', '保險證明'], '保證金': '10,000', '審核期限': '2', '*': [false] } } },
  'm-special-work': { key: '特殊作業', values: {
    '動火作業': { '特殊作業': '動火作業', '許可單範本': '動火作業許可申請單 v3.2', '審核期限': '1', '巡查檢查表': '動火作業巡查表（6 項）', '*': [true, true, true], checks: ['作業前清除 5 公尺內可燃物', '備妥 ABC 乾粉滅火器 2 具', '設置監火人員並全程在場', '確認灑水頭與偵煙器已防護', '作業後持續巡查 30 分鐘', '作業區張貼動火許可證', '電焊機接地與漏電斷路器正常', '通知中控室暫停該區偵煙回路'] },
    '高架作業': { '許可單範本': '高架作業許可申請單 v2.1', '審核期限': '1', '巡查檢查表': '高架作業巡查表（5 項）', '*': [true, false, true], checks: ['施工架已由作業主管檢查合格', '作業人員佩掛安全帶並勾掛安全母索', '開口及邊緣設置護欄', '下方管制區已圍籬', '確認風速未達 10 公尺／秒'] }, '局限空間作業': { '許可單範本': '局限空間作業許可申請單 v2.0', '審核期限': '2', '巡查檢查表': '局限空間作業巡查表（8 項）', '*': [true, true, true], checks: ['入場前測定氧氣及有害氣體濃度', '持續機械通風', '外部監視人員在場', '備妥救援三腳架與呼吸防護具', '人員進出登記'] },
    '吊掛作業': { '許可單範本': '吊掛作業許可申請單 v1.4', '審核期限': '1', '巡查檢查表': '吊掛作業巡查表（5 項）', '*': [true, false, true], checks: ['起重機合格證於有效期內', '操作人員與吊掛手具備證照', '吊掛半徑內淨空並設管制', '吊具、鋼索無斷絲變形', '指定專人指揮'] }, '停送電作業': { '許可單範本': '停送電申請單 v1.2', '審核期限': '3', '巡查檢查表': '停送電作業巡查表（4 項）', '*': [true, false, true], checks: ['停電範圍已公告', '上鎖掛牌（LOTO）完成', '驗電確認無電壓', '復電前人員清點'] } } },
  'm-building-rules': { key: '作業類別', values: { '噪音作業（鑽孔、敲除）': { '平日時段（週一至週五）': '09:00–12:00、14:00–17:00', '假日': '不開放' }, '材料進出／貨梯使用': { '平日時段（週一至週五）': '07:30–09:00、17:00–19:30', '假日': '不開放' }, '假日或夜間作業': { '平日時段（週一至週五）': '另案申請', '假日': '另案申請（須物業核准）' } } },
  'm-training': { key: '教材單元', values: { '2. 危害告知與防範措施': { '單元名稱': '危害告知與防範措施', '適用對象': '全部人員', file: '02_危害告知.mp4｜08:25' }, '3. 緊急應變與逃生路線': { '單元名稱': '緊急應變與逃生路線', '適用對象': '全部人員', file: '03_緊急應變.mp4｜05:40' }, '4. 高架與電氣作業注意事項': { '單元名稱': '高架與電氣作業注意事項', '適用對象': '指定特殊作業人員', file: '04_高架與電氣.mp4｜07:55' } } },
  'm-certificates': { key: '證照／文件', values: { '營造業職安衛業務主管': { '適用職工別': '工地主任', '到期處理': '禁止進場（進場查驗擋下）' }, '甲種職安衛業務主管': { '適用職工別': '安衛人員', '到期處理': '禁止進場（進場查驗擋下）' }, '電焊技術士': { '適用職工別': '電焊技術工', '到期處理': '禁止進場（進場查驗擋下）' }, '堆高機操作': { '適用職工別': '一般工', '到期處理': '僅提醒' }, '高空工作車操作': { '適用職工別': '一般工', '到期處理': '禁止進場（進場查驗擋下）' }, '危害告知訓練': { '適用職工別': '全部施工人員', '效期計算方式': '依發證日起算 N 年', '有效年限': '1' }, '營利事業登記': { '效期計算方式': '無期限', '到期處理': '僅提醒' }, '室內裝修業登記證': { '適用承攬商': '室內裝修' }, '營造業登記證': { '適用承攬商': '營造工程' } } },
};

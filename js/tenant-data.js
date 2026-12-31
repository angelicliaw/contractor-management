/* 租戶端示範資料：帳號為富邦人壽 王小明。依專案文件〈示範資料對照〉與 Figma 租戶畫面整理。 */
const T_UNIT = '富邦人壽', T_ME = '王小明（富邦人壽）';
/** 本單位發包的施工單（列表順序）。submitted：[建立, 送出]；due：租戶確認期限；apply／check：完工申報、驗收時間 */
const T_ORDERS = [
  { id: 'CW-2026-0136', place: 'B棟 3F-302', type: '空調更新', contractor: '宏達機電', status: '待租戶確認', period: ['2027-01-08', '2027-01-10'], special: '高架', people: 5, submitted: ['2026-12-15 16:20', '2026-12-16 09:40'], due: '2026-12-19 10:00', name: '3F-302 空調更新' },
  { id: 'CW-2026-0134', place: 'B棟 3F-301', type: '室內裝修', contractor: '永豐營造', status: '待租戶確認', period: ['2027-01-05', '2027-01-20'], special: '動火、高架', people: 8, submitted: ['2026-12-14 17:30', '2026-12-15 10:05'], due: '2026-12-18 17:00' },
  { id: 'CW-2026-0130', place: 'B棟 3F-302', type: '設備安裝', contractor: '永豐營造', status: '待補件', period: ['2026-12-20', '2026-12-22'] },
  { id: 'CW-2026-0128', place: 'B棟 3F-301', type: '室內裝修', contractor: '永豐營造', status: '施工中', period: ['2026-12-01', '2026-12-31'], deposit: 30000 },
  { id: 'CW-2026-0137', place: 'B棟 3F-301', type: '設備維修保養', contractor: '大安機電', status: '審核中', period: ['2026-12-18', '2026-12-19'], special: '電氣作業', people: 4, submitted: ['2026-12-14 15:10', '2026-12-14 16:45'], confirmed: '2026-12-15 10:20', name: '3F-301 配電盤保養' },
  { id: 'CW-2026-0135', place: 'B棟 3F-302', type: '拆除', contractor: '全興拆除', status: '租戶退回', period: ['2026-12-10', '2026-12-12'], special: '', people: 6, submitted: ['2026-12-02 14:30', '2026-12-03 09:20'], confirmed: '2026-12-04 11:15', back: '拆除範圍與租約復原圖不符，請確認隔間位置後重新送出', name: '3F-302 隔間拆除' },
  { id: 'CW-2026-0115', place: 'B棟 3F-302', type: '拆除', contractor: '全興拆除', status: '已結案', period: ['2026-11-18', '2026-11-21'], apply: '11-21 17:00', check: '11-22 10:30' },
  { id: 'CW-2026-0109', place: 'B棟 3F-302', type: '弱電配線', contractor: '宏達機電', status: '已結案', period: ['2026-11-25', '2026-11-27'], apply: '11-27 17:30', check: '11-28 10:00' },
  { id: 'CW-2026-0098', place: 'B棟 3F-301', type: '室內裝修', contractor: '永豐營造', status: '已結案', period: ['2026-10-02', '2026-10-20'], apply: '10-20 16:00', check: '10-21 14:00' },
  { id: 'CW-2026-0092', place: 'B棟 3F-301', type: '空調更新', contractor: '立新空調', status: '已結案', period: ['2026-09-15', '2026-09-17'], special: '高架', people: 4, apply: '09-17 16:50', check: '09-18 10:00', name: '3F-301 空調更新' },
  { id: 'CW-2026-0087', place: 'B棟 3F-302', type: '設備安裝', contractor: '崇友電梯', status: '已結案', period: ['2026-09-10', '2026-09-11'], apply: '09-11 17:00', check: '09-12 10:00' },
  { id: 'CW-2026-0076', place: 'B棟 3F-301', type: '室內裝修', contractor: '永豐營造', status: '已結案', period: ['2026-08-01', '2026-08-20'], special: '動火', people: 9, apply: '08-20 16:30', check: '08-21 10:00', name: '3F-301 會議室裝修' },
  { id: 'CW-2026-0066', place: 'B棟 3F-302', type: '設備維修保養', contractor: '立新空調', status: '已結案', period: ['2026-07-06', '2026-07-07'], special: '', people: 3, apply: '07-07 15:30', check: '07-08 11:00', name: '3F-302 空調保養' },
];
/** 租戶端顯示時優先採用的欄位；承攬商重新送出後改用最新內容 */
const T_VIEW = {};
T_ORDERS.forEach(t => {
  const o = ORDERS.find(x => x.id === t.id), { id, status, name, ...view } = t; T_VIEW[id] = { unit: T_UNIT, ...view };
  if (!o) return ORDERS.push({ ...t, unit: T_UNIT }); o.period ??= t.period; for (const k of ['submitted', 'due', 'confirmed', 'special', 'people']) if (t[k] !== undefined) o[k] ??= t[k];
});
// 三端共用同一張單：發包單位與位置以〈示範資料對照〉為準
Object.assign(ORDERS.find(o => o.id === 'CW-2026-0134'), { unit: T_UNIT }); Object.assign(ORDERS.find(o => o.id === 'CW-2026-0130'), { unit: T_UNIT, place: 'B棟 3F-302' });

/** 已結案的歷史違規（進行中的取自共用資料） */
const T_NOTICES = [
  { id: 'VI-1121-03', order: 'CW-2026-0109', type: '未戴安全帽', level: '輕微', points: '0', due: '11-22 17:00', time: '2026-11-21 14:10', done: '2026-11-21 16:30', by: '王安衛（物業安衛）', note: '已補發安全帽並於工具箱會議重申規定' },
  { id: 'VI-1105-01', order: 'CW-2026-0109', type: '材料占用逃生通道', level: '輕微', points: '0', due: '11-06 17:00', time: '2026-11-05 10:40', done: '2026-11-05 15:20', by: '李安全（物業安衛）', note: '材料已移至指定暫存區，並劃設淨空線' },
  { id: 'VI-1010-02', order: 'CW-2026-0098', type: '動火作業未備滅火器', level: '一般', points: '1', due: '10-11 17:00', time: '2026-10-10 09:50', done: '2026-10-10 17:05', by: '李安全（物業安衛）', note: '動火區已配置 2 具 ABC 乾粉滅火器並指派監火人員' },
  { id: 'VI-0905-01', order: 'CW-2026-0087', type: '作業後未清潔', level: '輕微', points: '0', due: '09-06 17:00', time: '2026-09-05 18:20', done: '2026-09-06 10:15', by: '王安衛（物業安衛）', note: '已完成機房地坪清潔並清運包材' },
];
/** 合作承攬商（列表順序）；狀態、記點、資格文件取自物業端的承攬商資料 */
const T_VENDORS = ['C01', 'C06', { code: 'C90', name: '宏達機電股份有限公司', short: '宏達機電', status: '正常', service: '機電工程', points: 0, docs: '即將到期', contact: '王宏達', docEnd: '2027-01-20' }, 'C03', 'C02', 'C05'];

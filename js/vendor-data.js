/* 承攬商端示範資料：帳號為永豐營造 陳志明。依專案文件〈示範資料對照〉與 Figma 申請端畫面整理。 */
const V_SHORT = '永豐營造', V_ME = '陳志明（永豐營造）';
/** 本公司的施工單（列表順序） */
const V_ORDERS = [
  { id: 'CW-2026-0134', unit: '富邦人壽', place: 'B棟 3F-301', type: '室內裝修', status: '待租戶確認', period: ['2027-01-05', '2027-01-20'] },
  { id: 'CW-2026-0133', unit: '統一超商', place: 'A棟 1F-105', type: '設備安裝', status: '租戶退回', period: ['2027-01-02', '2027-01-03'], special: '電氣作業' },
  { id: 'CW-2026-0132', unit: '誠品生活', place: 'A棟 12F', type: '室內裝修', status: '審核中', period: ['2026-12-15', '2026-12-31'], special: '動火' },
  { id: 'CW-2026-0130', unit: '富邦人壽', place: 'B棟 3F-302', type: '設備安裝', status: '待補件', period: ['2026-12-20', '2026-12-22'], special: '高架作業' },
  { id: 'CW-2026-0128', unit: '富邦人壽', place: 'B棟 3F-301', type: '室內裝修', status: '施工中', period: ['2026-12-01', '2026-12-31'] },
  { id: 'CW-2026-0126', unit: '統一超商', place: 'A棟 1F 機房', type: '設備維修保養', status: '待驗收', period: ['2026-12-12', '2026-12-13'], special: '電氣作業' },
  { id: 'CW-2026-0123', unit: '物業管理中心', place: 'B棟 B1', type: '設備維修保養', status: '停工', period: ['2026-12-05', '2026-12-18'], special: '動火' },
  { id: 'CW-2026-0113', unit: '中華電信', place: 'A棟 15F', type: '拆除', status: '退回改善', period: ['2026-11-20', '2026-12-10'], special: '' },
  { id: 'CW-2026-0107', unit: '物業管理中心', place: 'A棟 15F', type: '設備維修保養', status: '停工', period: ['2026-11-20', '2026-12-20'], special: '高架' },
  { id: 'CW-2026-0106', unit: '新光人壽', place: 'B棟 5F', type: '室內裝修', status: '驗收中', period: ['2026-11-15', '2026-12-05'], special: '動火' },
  { id: 'CW-2026-0104', unit: '台新銀行', place: 'B棟 6F', type: '搬遷', status: '已結案', period: ['2026-11-10', '2026-11-12'], special: '吊掛' },
  { id: 'CW-2026-0141', unit: '富邦人壽', place: 'B棟 3F-302', type: '室內裝修', status: '草稿' },
];
/** 兩端畫面寫法不同的欄位，承攬商端以此為準 */
const V_VIEW = {};
V_ORDERS.forEach(v => { const o = ORDERS.find(x => x.id === v.id); V_VIEW[v.id] = { unit: v.unit, place: v.place }; if (!o) ORDERS.push({ ...v, contractor: V_SHORT }); });

/** 違規與停工通知 */
const V_NOTICES = [
  { id: 'VI-1215-01', kind: '違規', order: 'CW-2026-0128', type: '高處作業未佩掛安全帶', level: '一般', points: '2', due: '12-16 17:00', status: '待改善', time: '2026-12-15 09:20', at: '2026-12-15 09:35', by: '李安全（物業安衛）', place: 'B棟 3F-301 東側窗邊' },
  { id: 'ST-1215-02', kind: '停工', order: 'CW-2026-0107', type: '開口未設護欄（VI-1214-02）', level: '重大', points: '4', due: '—', status: '停工中', time: '2026-12-14 14:20', at: '2026-12-14 14:20', by: '李安全（物業安衛）', place: 'A棟 15F' },
  { id: 'VI-1213-05', kind: '違規', order: 'CW-2026-0123', type: '動火作業未備滅火器', level: '重大', points: '5', due: '—', status: '待確認', time: '2026-12-13 11:30', at: '2026-12-13 11:40', by: '王安衛（物業安衛）', place: 'B棟 B1 機房', report: { time: '2026-12-14 10:05', note: '已於動火區配置 2 具滅火器，並指派火警監視人員' } },
  { id: 'VI-1211-04', kind: '違規', order: 'CW-2026-0113', type: '未戴安全帽', level: '一般', points: '4', due: '12-11 17:00', status: '逾期未改善', time: '2026-12-10 10:20', at: '2026-12-10 10:30', by: '王安衛（物業安衛）', place: 'A棟 15F' },
  { id: 'VI-1212-06', kind: '違規', order: 'CW-2026-0126', type: '材料占用逃生通道', level: '輕微', points: '0', due: '12-13 17:00', status: '已結案', time: '2026-12-12 13:10', at: '2026-12-12 13:20', by: '李安全（物業安衛）', place: 'A棟 1F 機房', report: { time: '2026-12-12 16:30', note: '已將材料移至指定暫存區，並劃設淨空線' } },
];

/** 完工與結案 */
const V_CLOSINGS = [
  { order: 'CW-2026-0128' }, { order: 'CW-2026-0113', apply: '12-10 16:30', check: '12-15 14:00' }, { order: 'CW-2026-0126', apply: '12-13 15:00', check: '12-16 10:00' },
  { order: 'CW-2026-0106', apply: '12-12 11:20', check: '12-13 10:00' }, { order: 'CW-2026-0104', apply: '11-12 17:00', check: '12-11 15:30', refund: 'NT$20,000' },
];

/** 名冊 */
const V_PEOPLE = [
  { code: 'P01', name: '張志明', trade: '工地主任', no: 'A123456789', ins: '2027-01-31', cert: '營造業職安衛業務主管', certEnd: '2028-05-31', state: '可入場', phone: '0912-660-118', birth: '1980-03-15' },
  { code: 'P02', name: '李明哲', trade: '電焊技術工', no: 'F223456789', ins: '2027-01-31', cert: '電焊技術士（乙級）', certEnd: '2027-08-31', state: '可入場', phone: '0912-345-678', birth: '1988-05-12' },
  { code: 'P03', name: '王建國', trade: '拆除技術工', no: 'H120987654', ins: '2026-12-31', state: '即將到期', phone: '0935-221-908', birth: '1979-08-21' },
  { code: 'P04', name: '陳志豪', trade: '一般工', no: 'B128760012', ins: '2027-01-31', train: '未完成', state: '不可入場', phone: '0928-110-347', birth: '1995-11-02' },
  { code: 'P05', name: '林俊傑', trade: '挖掘機操作員', no: 'E124560078', ins: '2027-01-31', cert: '挖掘機操作', certEnd: '2027-01-15', state: '即將到期', phone: '0933-870-265', birth: '1984-07-09' },
  { code: 'P06', name: '黃美玲', trade: '安衛人員', no: 'A227810456', ins: '2027-01-31', cert: '甲種職安衛業務主管', certEnd: '2028-09-30', state: '可入場', phone: '0921-405-773', birth: '1986-12-24' },
];
const V_VEHICLES = [
  { code: 'V01', name: 'ABC-1234', kind: '小貨車', model: '三菱 Canter', ton: '3.5', end: '2027-05-31', state: '可入場' },
  { code: 'V02', name: 'BCD-5678', kind: '吊卡車', model: '日野 300（附吊臂）', ton: '8.5', end: '2026-12-28', state: '即將到期' },
  { code: 'V03', name: 'KLM-2233', kind: '廂型車', model: '福特 Transit', ton: '3.1', end: '2027-08-15', state: '可入場' },
  { code: 'V04', name: 'RAA-7788', kind: '曳引車', model: '五十鈴 Giga', ton: '35', end: '2026-11-30', state: '已過期' },
];
const V_MACHINES = [
  { code: 'M01', name: 'GEN-0231', kind: '發電機', model: '本田 EU70is', year: '2022', end: '2027-03-31', state: '可入場' },
  { code: 'M02', name: 'EXC-0105', kind: '挖掘機', model: '小松 PC30', year: '2019', end: '2027-01-15', state: '即將到期' },
  { code: 'M03', name: 'LFT-0312', kind: '高空作業車', model: 'Genie GS-1932', year: '2021', end: '2027-06-30', state: '可入場' },
  { code: 'M04', name: 'WLD-0088', kind: '電焊機', model: '林肯 Power MIG 256', year: '2018', end: '2026-12-01', state: '已過期' },
];
const V_LISTS = { 'v-people': V_PEOPLE, 'v-vehicles': V_VEHICLES, 'v-machines': V_MACHINES };
/** 可發包的租戶（承租位置與本公司可施工地點重疊） */
const V_TENANTS = {
  '富邦人壽保險股份有限公司｜B棟 3F-301、302': ['富邦人壽', '王小明', '0912-345-678', ['B棟 3F-301', 'B棟 3F-302']],
  '新光人壽保險股份有限公司｜B棟 5F': ['新光人壽', '許心怡', '0922-618-330', ['B棟 5F']],
  '台新國際商業銀行股份有限公司｜B棟 6F': ['台新銀行', '蔡佳穎', '0933-207-516', ['B棟 6F']],
  '統一超商股份有限公司｜A棟 1F-105': ['統一超商', '王雅婷', '0928-551-407', ['A棟 1F-105']],
};

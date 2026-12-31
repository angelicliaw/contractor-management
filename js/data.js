/* 示範資料：彙整自 Figma 各列表畫面。串接 API 時，以後端資料取代這個檔案即可。 */

/** 施工單 */
const ORDERS = [
  {"id": "CW-2026-0145", "unit": "物業管理中心", "status": "草稿", "type": "屋頂防水工程", "place": "A棟 RF", "contractor": "富勝防水", "name": "屋頂防水工程"},
  {"id": "CW-2026-0144", "unit": "物業管理中心", "status": "審核中", "type": "公共照明更新", "place": "A棟 1F 大廳", "period": ["2026-12-20", "2026-12-22"], "contractor": "士林電機", "name": "公共照明更新"},
  {"id": "CW-2026-0143", "unit": "物業管理中心", "status": "待補件", "type": "空調主機保養", "place": "B棟 RF", "period": ["2026-12-18", "2026-12-19"], "contractor": "冠宇空調", "name": "空調主機保養"},
  {"id": "CW-2026-0142", "unit": "物業管理中心", "status": "進場準備中", "type": "停車場地坪整修", "place": "B棟 B2", "period": ["2026-12-16", "2026-12-20"], "contractor": "宏達營造", "name": "停車場地坪整修"},
  {"id": "CW-2026-0134", "unit": "玉山銀行", "status": "待租戶確認", "type": "室內裝修", "place": "B棟 3F-301", "period": ["2027-01-05", "2027-01-20"], "contractor": "永豐營造"},
  {"id": "CW-2026-0131", "unit": "誠品生活", "status": "審核中", "type": "室內裝修", "place": "A棟 12F", "period": ["2026-12-15", "2026-12-31"], "contractor": "宏達機電", "special": "電氣作業"},
  {"id": "CW-2026-0130", "unit": "宏碁科技", "status": "待補件", "type": "設備安裝", "place": "A棟 8F", "period": ["2026-12-20", "2026-12-22"], "contractor": "永豐營造", "special": "高架"},
  {"id": "CW-2026-0129", "unit": "新光人壽", "type": "設備安裝", "place": "A棟 3F", "period": ["2026-12-17", "2026-12-19"], "status": "審核中", "contractor": "大安機電"},
  {"id": "CW-2026-0128", "unit": "富邦人壽", "status": "施工中", "type": "室內裝修", "place": "B棟 3F", "period": ["2026-12-01", "2026-12-31"], "contractor": "永豐營造", "special": "動火、高架", "name": "3F-301 辦公室室內裝修"},
  {"id": "CW-2026-0127", "unit": "國泰世華", "type": "室內裝修", "place": "B棟 5F", "period": ["2026-12-16", "2026-12-30"], "status": "審核中", "contractor": "大安室內設計"},
  {"id": "CW-2026-0125", "unit": "統一超商", "status": "進場準備中", "type": "設備維修保養", "place": "A棟 1F", "period": ["2026-12-12", "2026-12-13"], "contractor": "崇友電梯", "special": "電氣作業"},
  {"id": "CW-2026-0124", "unit": "物業管理中心", "status": "施工中", "type": "消防設備檢修", "place": "B棟 B1", "period": ["2026-12-10", "2026-12-20"], "contractor": "中興消防", "name": "消防設備檢修", "special": "局限空間"},
  {"id": "CW-2026-0122", "unit": "物業管理中心", "status": "停工", "type": "設備維修保養", "place": "B棟 B1", "period": ["2026-12-05", "2026-12-18"], "contractor": "大安機電", "special": "局限空間", "name": "設備維修保養"},
  {"id": "CW-2026-0121", "place": "B棟 6F", "contractor": "順發搬家"},
  {"id": "CW-2026-0120", "place": "A棟 7F", "contractor": "士林電機"},
  {"id": "CW-2026-0119", "unit": "中華電信", "status": "待驗收", "type": "拆除", "place": "A棟 15F", "period": ["2026-11-20", "2026-12-10"], "contractor": "全興拆除", "name": "15F 舊裝拆除工程"},
  {"id": "CW-2026-0118", "unit": "中華電信", "name": "15F 辦公室隔間拆除", "status": "停工", "place": "A棟 15F", "contractor": "全興拆除", "period": ["2026-12-01", "2026-12-20"]},
  {"id": "CW-2026-0117", "unit": "物業管理中心", "status": "待驗收", "type": "外牆清洗", "place": "A棟 外牆", "period": ["2026-12-01", "2026-12-12"], "contractor": "潔亮清潔", "name": "外牆清洗"},
  {"id": "CW-2026-0116", "unit": "國泰世華", "status": "驗收中", "type": "室內裝修", "place": "B棟 5F", "period": ["2026-11-15", "2026-12-05"], "contractor": "大安室內設計", "special": "動火"},
  {"id": "CW-2026-0115", "unit": "富邦人壽", "name": "3F-302 舊裝拆除", "status": "已結案", "place": "B棟 3F-302", "contractor": "全興拆除"},
  {"id": "CW-2026-0114", "unit": "物業管理中心", "status": "已結案", "type": "電梯年度保養", "place": "A棟 電梯", "period": ["2026-11-25", "2026-11-28"], "contractor": "崇友電梯", "name": "電梯年度保養"},
  {"id": "CW-2026-0112", "unit": "台灣大哥大", "status": "已結案", "type": "搬遷", "place": "B棟 6F", "period": ["2026-11-10", "2026-11-12"], "contractor": "順發搬家", "special": "吊掛"},
  {"id": "CW-2026-0111", "unit": "物業管理中心", "status": "已結案", "type": "設備維修保養", "place": "A棟 RF", "period": ["2026-11-08", "2026-11-08"], "contractor": "冠宇消防", "special": "消防暫停", "name": "消防系統更新"},
  {"id": "CW-2026-0110", "place": "B棟 3F-307", "contractor": "宏達機電"},
  {"id": "CW-2026-0109", "unit": "富邦人壽", "name": "3F-301 空調管線遷移", "status": "已結案", "place": "B棟 3F-301", "contractor": "宏達機電"},
  {"id": "CW-2026-0108", "unit": "物業管理中心", "status": "已退件", "type": "給水管線更新", "place": "B棟 3F 管道間", "contractor": "宏達機電", "name": "給水管線更新"},
  {"id": "CW-2026-0105", "unit": "玉山銀行", "status": "已結案", "place": "B棟 3F-301", "contractor": "立新空調", "period": ["2026-10-20", "2026-10-25"]},
  {"id": "CW-2026-0098", "unit": "富邦人壽", "name": "3F 茶水間裝修", "status": "已結案", "place": "B棟 3F", "contractor": "永豐營造"},
  {"id": "CW-2026-0094", "unit": "新光人壽", "name": "3F 隔間拆除", "status": "已結案", "place": "A棟 3F", "contractor": "全興拆除", "period": ["2026-10-05", "2026-10-18"]},
  {"id": "CW-2026-0087", "unit": "物業管理中心", "name": "B棟 貨梯控制系統更新", "status": "已結案", "place": "B棟 貨梯", "contractor": "崇友電梯"},
  {"id": "CW-2026-0071", "unit": "誠品生活", "name": "12F 天花板拆除", "status": "已結案", "place": "A棟 12F", "contractor": "全興拆除", "period": ["2026-08-10", "2026-08-22"]},
  {"id": "CW-2026-0052", "unit": "統一超商", "name": "1F 店面拆除", "status": "已結案", "place": "A棟 1F-105", "contractor": "全興拆除", "period": ["2026-06-01", "2026-06-07"]},
  {"id": "CW-2026-0033", "unit": "物業管理中心", "name": "8F 地坪拆除", "status": "已結案", "place": "A棟 8F", "contractor": "全興拆除", "period": ["2026-04-12", "2026-04-20"]},
];

/** 違規 */
const VIOLATIONS = [
  {"id": "VI-1215-01", "time": "12-15 09:20", "order": "CW-2026-0128", "contractor": "永豐營造", "type": "高處作業未佩掛安全帶", "level": "一般", "points": "2", "due": "12-16", "status": "待確認"},
  {"id": "VI-1214-02", "time": "12-14 14:10", "order": "CW-2026-0118", "contractor": "全興拆除", "type": "開口未設護欄", "level": "重大", "points": "4", "due": "—", "status": "待改善"},
  {"id": "VI-1213-01", "time": "12-13 11:30", "order": "CW-2026-0122", "contractor": "大安機電", "type": "動火作業未備滅火器", "level": "重大", "points": "5", "due": "—", "status": "待確認"},
  {"id": "VI-1212-03", "time": "12-12 16:00", "order": "CW-2026-0125", "contractor": "崇友電梯", "type": "材料占用逃生通道", "level": "輕微", "points": "0", "due": "12-13", "status": "已結案"},
  {"id": "VI-1210-02", "time": "12-10 10:20", "order": "CW-2026-0119", "contractor": "全興拆除", "type": "未戴安全帽", "level": "輕微", "points": "1", "due": "12-11", "status": "逾期未改善"},
  {"id": "VI-1208-01", "time": "12-08 15:45", "order": "CW-2026-0116", "contractor": "大安室內設計", "type": "施工噪音超出許可時段", "level": "一般", "points": "1", "due": "12-09", "status": "已結案"},
  {"id": "VI-1120-01", "time": "11-20 10:20", "order": "CW-2026-0118", "contractor": "全興拆除", "type": "高處作業未佩掛安全帶", "level": "一般", "points": "2", "due": "—", "status": "已結案"},
  {"id": "VI-1018-03", "time": "10-18 10:20", "order": "CW-2026-0094", "contractor": "全興拆除", "type": "動火作業未備滅火器", "level": "重大", "points": "4", "due": "—", "status": "已結案"},
  {"id": "VI-0815-02", "time": "08-15 10:20", "order": "CW-2026-0071", "contractor": "全興拆除", "type": "未戴安全帽", "level": "一般", "points": "1", "due": "—", "status": "已結案"},
  {"id": "VI-0603-01", "time": "06-03 10:20", "order": "CW-2026-0052", "contractor": "全興拆除", "type": "材料占用逃生通道", "level": "輕微", "points": "0", "due": "—", "status": "已結案"},
  {"id": "VI-0415-01", "time": "04-15 10:20", "order": "CW-2026-0033", "contractor": "全興拆除", "type": "作業後未清潔", "level": "輕微", "points": "0", "due": "—", "status": "已結案"},
];

/** 停工單 */
const STOPS = [
  {"id": "ST-1214-01", "order": "CW-2026-0118", "contractor": "全興拆除", "place": "A棟 15F", "reason": "開口未設護欄（VI-1214-02）", "time": "12-14 14:20", "by": "李安全", "status": "停工中"},
  {"id": "ST-1213-01", "order": "CW-2026-0122", "contractor": "大安機電", "place": "B棟 B1 機房", "reason": "動火作業未備滅火器（VI-1213-01）", "time": "12-13 11:40", "by": "王安衛", "status": "待審核復工"},
  {"id": "ST-1201-02", "order": "CW-2026-0110", "contractor": "宏達機電", "place": "B棟 3F-307", "reason": "未申請許可擅自動火", "time": "12-01 09:15", "by": "李安全", "status": "已復工"},
];

/** 巡查紀錄 */
const INSPECTIONS = [
  {"id": "IR-1215-01", "time": "12-15 09:20", "order": "CW-2026-0128", "place": "B棟 3F-301", "type": "特殊作業：動火", "by": "李安全", "score": "9 / 10 項", "result": "不符合", "violation": "VI-1215-01"},
  {"id": "IR-1215-02", "time": "12-15 10:05", "order": "CW-2026-0125", "place": "A棟 1F 機房", "type": "特殊作業：高架", "by": "李安全", "score": "8 / 8 項", "result": "符合", "violation": "—"},
  {"id": "IR-1214-03", "time": "12-14 09:40", "order": "CW-2026-0128", "place": "B棟 3F-301", "type": "特殊作業：動火", "by": "李安全", "score": "10 / 10 項", "result": "符合", "violation": "—"},
  {"id": "IR-1214-05", "time": "12-14 14:10", "order": "CW-2026-0118", "place": "A棟 15F", "type": "特殊作業：高架", "by": "王安衛", "score": "6 / 8 項", "result": "不符合", "violation": "VI-1214-02"},
  {"id": "IR-1213-02", "time": "12-13 11:30", "order": "CW-2026-0122", "place": "B棟 B1 機房", "type": "例行巡查", "by": "王安衛", "score": "7 / 8 項", "result": "不符合", "violation": "VI-1213-01"},
  {"id": "IR-1213-04", "time": "12-13 15:00", "order": "CW-2026-0121", "place": "B棟 6F", "type": "臨時巡查", "by": "林益凡", "score": "5 / 5 項", "result": "符合", "violation": "—"},
];

/** 巡查任務 */
const TASKS = [
  {"id": "IN-1215-01", "date": "12-15", "order": "CW-2026-0128", "place": "B棟 3F-301", "type": "特殊作業：動火", "source": "系統排程", "by": "李安全", "status": "已完成"},
  {"id": "IN-1215-02", "date": "12-15", "order": "CW-2026-0125", "place": "A棟 1F 機房", "type": "特殊作業：高架", "source": "系統排程", "by": "李安全", "status": "已完成"},
  {"id": "IN-1215-03", "date": "12-15", "order": "CW-2026-0124", "place": "B棟 B1", "type": "特殊作業：局限空間", "source": "系統排程", "by": "李安全", "status": "待巡查"},
  {"id": "IN-1215-04", "date": "12-15", "order": "CW-2026-0131", "place": "A棟 12F", "type": "例行巡查", "source": "系統排程", "by": "王安衛", "status": "待巡查"},
  {"id": "IN-1215-05", "date": "12-15", "order": "CW-2026-0118", "place": "A棟 15F", "type": "特殊作業：高架", "source": "系統排程", "by": "王安衛", "status": "待巡查"},
  {"id": "IN-1215-06", "date": "12-15", "order": "CW-2026-0121", "place": "B棟 6F", "type": "臨時巡查", "source": "手動新增", "by": "林益凡", "status": "待巡查"},
  {"id": "IN-1214-07", "date": "12-14", "order": "CW-2026-0120", "place": "A棟 7F", "type": "例行巡查", "source": "系統排程", "by": "王安衛", "status": "逾期"},
  {"id": "IN-1214-03", "date": "12-14", "order": "CW-2026-0128", "place": "B棟 3F-301", "type": "特殊作業：動火", "source": "系統排程", "by": "李安全", "status": "已完成"},
];

/** 完工申報 */
const COMPLETIONS = [
  {"order": "CW-2026-0119", "time": "12-10 16:30", "check": "12-15 14:00", "by": "林益凡", "status": "驗收中"},
  {"order": "CW-2026-0128", "time": "12-14 17:10", "check": "—", "by": "—", "status": "待排定"},
  {"order": "CW-2026-0125", "time": "12-13 15:00", "check": "12-16 10:00", "by": "李安全", "status": "待驗收"},
  {"order": "CW-2026-0116", "time": "12-12 11:20", "check": "12-13 10:00", "by": "林益凡", "status": "退回改善"},
];

/** 驗收紀錄 */
const ACCEPTANCES = [
  {"id": "AC-1213-01", "order": "CW-2026-0116", "contractor": "大安室內設計", "place": "B棟 5F", "time": "12-13 10:00", "by": "林益凡", "with_": "陳美玲", "score": "6 / 8 項", "result": "退回改善"},
  {"id": "AC-1211-02", "order": "CW-2026-0112", "contractor": "順發搬家", "place": "B棟 6F", "time": "12-11 15:30", "by": "李安全", "with_": "何志偉", "score": "8 / 8 項", "result": "通過"},
  {"id": "AC-1209-01", "order": "CW-2026-0111", "contractor": "冠宇消防", "place": "A棟 RF", "time": "12-09 09:30", "by": "李安全", "with_": "張建國", "score": "8 / 8 項", "result": "通過"},
  {"id": "AC-1205-03", "order": "CW-2026-0105", "contractor": "立新空調", "place": "B棟 3F-301", "time": "12-05 14:00", "by": "林益凡", "with_": "王俊傑", "score": "8 / 8 項", "result": "通過"},
];

/** 保證金 */
const DEPOSITS = [
  {"order": "CW-2026-0128", "contractor": "永豐營造", "amount": "NT$50,000", "fine": "−NT$2,000", "damage": "−NT$3,500", "refund": "NT$44,500", "by": "—", "status": "待結算"},
  {"order": "CW-2026-0112", "contractor": "順發搬家", "amount": "NT$20,000", "fine": "NT$0", "damage": "NT$0", "refund": "NT$20,000", "by": "張經理", "status": "已結算"},
  {"order": "CW-2026-0111", "contractor": "冠宇消防", "amount": "NT$30,000", "fine": "−NT$1,000", "damage": "NT$0", "refund": "NT$29,000", "by": "張經理", "status": "已結算"},
];

/** 已結案 */
const CLOSINGS = [
  {"order": "CW-2026-0112", "time": "12-12 10:20", "refund": "NT$20,000", "status": "已結案"},
  {"order": "CW-2026-0111", "time": "12-10 16:00", "refund": "NT$29,000", "status": "已結案"},
  {"order": "CW-2026-0105", "time": "12-06 11:30", "refund": "NT$15,000", "status": "已結案"},
];

/** 承攬商 */
const CONTRACTORS = [
  {"code": "C01", "name": "永豐營造股份有限公司", "short": "永豐營造", "status": "正常", "service": "營造工程", "place": "A棟 3F–5F、B棟 全區", "works": "2", "points": 2, "docs": "有效", "contact": "陳志明"},
  {"code": "C02", "name": "全興拆除有限公司", "short": "全興拆除", "status": "正常", "service": "拆除工程", "place": "A棟 全區", "works": "1", "points": 11, "docs": "有效", "contact": "張全興"},
  {"code": "C03", "name": "大安機電工程有限公司", "short": "大安機電工程", "status": "正常", "service": "機電工程", "place": "B棟 B1–B2", "works": "1", "points": 5, "docs": "即將到期", "contact": "李大安"},
  {"code": "C04", "name": "大安室內設計有限公司", "short": "大安室內設計", "status": "資格不符", "service": "室內裝修", "place": "A棟 15F", "works": "0", "points": 2, "docs": "已過期", "contact": "王大安"},
  {"code": "C05", "name": "崇友電梯股份有限公司", "short": "崇友電梯", "status": "正常", "service": "電梯保養", "place": "A棟、B棟 機房", "works": "1", "points": 0, "docs": "有效", "contact": "周崇友"},
  {"code": "C06", "name": "立新空調有限公司", "short": "立新空調", "status": "停權", "service": "空調工程", "place": "B棟 全區", "works": "0", "points": 13, "docs": "有效", "contact": "林立新"},
];

/** 租戶 */
const TENANTS = [
  {"code": "T01", "name": "富邦人壽保險股份有限公司", "short": "富邦人壽保險", "status": "正常", "place": "B棟 3F-301、302", "works": "2", "partners": "3", "contact": "王小明", "phone": "02-2345-1101", "date": "2025-03-01"},
  {"code": "T02", "name": "誠品生活股份有限公司", "short": "誠品生活", "status": "正常", "place": "A棟 12F", "works": "1", "partners": "2", "contact": "吳旻潔", "phone": "02-2345-1201", "date": "2025-06-15"},
  {"code": "T03", "name": "統一超商股份有限公司", "short": "統一超商", "status": "正常", "place": "A棟 1F-105", "works": "1", "partners": "1", "contact": "鄭雅文", "phone": "02-2345-1105", "date": "2025-01-10"},
  {"code": "T04", "name": "中華電信股份有限公司", "short": "中華電信", "status": "正常", "place": "A棟 15F", "works": "1", "partners": "2", "contact": "蔡志豪", "phone": "02-2345-1501", "date": "2024-11-20"},
  {"code": "T05", "name": "新光人壽保險股份有限公司", "short": "新光人壽保險", "status": "正常", "place": "A棟 3F", "works": "0", "partners": "1", "contact": "許心怡", "phone": "02-2345-1301", "date": "2026-02-05"},
  {"code": "T06", "name": "台新國際商業銀行", "short": "台新國際商業銀行", "status": "停用", "place": "A棟 9F", "works": "0", "partners": "0", "contact": "李佩君", "phone": "02-2345-1901", "date": "2024-08-01"},
];

/** 註冊申請 */
const REGISTRATIONS = [
  {"code": "R01", "name": "藍星營造有限公司", "kind": "承攬商", "tax": "12345678", "service": "室內裝修", "contact": "王曉明", "mobile": "0912-345-678", "time": "2026-12-15 10:20", "status": "待審核"},
  {"code": "R02", "name": "國泰世華商業銀行", "kind": "租戶", "tax": "03374805", "service": "A棟 8F-801", "contact": "郭明鑑", "mobile": "0922-118-456", "time": "2026-12-14 16:05", "status": "待審核"},
  {"code": "R03", "name": "中興消防工程有限公司", "kind": "承攬商", "tax": "24567890", "service": "消防設備", "contact": "陳中興", "mobile": "0933-221-789", "time": "2026-12-14 09:40", "status": "待審核"},
  {"code": "R04", "name": "宏達機電股份有限公司", "kind": "承攬商", "tax": "45678901", "service": "機電工程", "contact": "王宏達", "mobile": "0945-678-901", "time": "2026-12-10 11:15", "status": "已核准"},
  {"code": "R05", "name": "誠品生活股份有限公司", "kind": "租戶", "tax": "53184011", "service": "A棟 12F", "contact": "吳旻潔", "mobile": "0956-332-101", "time": "2026-12-08 14:30", "status": "已核准"},
  {"code": "R06", "name": "大方室內裝修工程行", "kind": "承攬商", "tax": "67890123", "service": "室內裝修", "contact": "林大方", "mobile": "0967-890-123", "time": "2026-12-05 09:00", "status": "已退回"},
];


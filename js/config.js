/* 設定檔：導覽、連結對照、選單內容、流程結果。改流程或選項時只需要改這支。 */

/** 側邊欄（依 Figma .承攬施工＿Nav）。phone：手機也提供的項目（Figma 標示 RWD 的畫面） */
const NAV = [
  { key: 'home', label: '首頁', icon: 'home-07', to: 'home', phone: true },
  { key: 'g-apply', label: '申請與審核', icon: 'file-edit', phone: true, children: [
    { key: 'applications', label: '施工申請', to: 'applications' },
    { key: 'reviews', label: '施工審核與排程', to: 'reviews' },
    { key: 'forms', label: '表單專區', to: 'forms' },
  ] },
  { key: 'entry', label: '進場管制', icon: 'qr-code', to: 'entry-live' },
  { key: 'g-work', label: '施工與結案', icon: 'view', children: [
    { key: 'supervise', label: '施工監督', to: 'inspections' },
    { key: 'closing', label: '完工與結案', to: 'acceptance' },
  ] },
  { key: 'contractors', label: '承攬商管理', icon: 'user-group', to: 'registrations' },
  { key: 'reports', label: '報表與稽核', icon: 'chart', to: 'report-overview' },
];

/** 承攬商端側邊欄（依 Figma .申請端＿Nav） */
const V_NAV = [
  { key: 'v-home', label: '首頁', icon: 'home-07', to: 'v-home' },
  { key: 'v-applications', label: '施工申請', icon: 'file-edit', to: 'v-applications' },
  { key: 'v-notices', label: '施工監督', icon: 'view', to: 'v-notices' },
  { key: 'v-closing', label: '完工與結案', icon: 'task-done-01', to: 'v-closing' },
  { key: 'v-forms', label: '表單專區', icon: 'license-draft', to: 'v-forms' },
  { key: 'v-roster', label: '公司與名冊', icon: 'user-group', to: 'v-company' },
];
/** 租戶端側邊欄（依 Figma .租戶＿Nav） */
const T_NAV = [
  { key: 't-home', label: '首頁', icon: 'home-07', to: 't-home' },
  { key: 't-applications', label: '施工申請', icon: 'file-edit', to: 't-applications' },
  { key: 't-notices', label: '施工監督', icon: 'view', to: 't-notices' },
  { key: 't-closing', label: '完工與結案', icon: 'task-done-01', to: 't-closing' },
  { key: 't-contractors', label: '我的承攬商', icon: 'user-group', to: 't-contractors' },
  { key: 't-company', label: '公司資料', icon: 'building-03', to: 't-company' },
];
/** 示範身分。頁面代號以 v- 開頭的屬於承攬商端，t- 開頭的屬於租戶端 */
const ROLES = {
  property: { noRegister: true, label: '物業端', home: 'home', nav: NAV, name: '林益凡', title: '物業承辦｜A棟、B棟', mail: 'yifan.lin@property.com.tw', demoPassword: 'Demo-property' },
  vendor: { label: '承攬商端', home: 'v-home', nav: V_NAV, name: '陳志明', title: '永豐營造股份有限公司', mail: 'chen@yongfeng.com.tw', demoPassword: 'Demo-vendor' },
  tenant: { label: '租戶端', home: 't-home', nav: T_NAV, name: '王小明', title: '富邦人壽保險股份有限公司', mail: 'wang@fubon.com', demoPassword: 'Demo-tenant' },
  worker: { label: '施工人員', home: 'w-training', nav: [], name: '李大明', device: 'phone' },
  guard: { noRegister: true, label: '保安', home: 'g-scan', nav: [], name: '保安崗哨', mail: 'gate-a@property.com.tw', demoPassword: 'Demo-guard', device: 'tablet' },
};

/** 頁面 → 所屬選單。vnav：兩端共用的頁面在承攬商端所屬的選單 */
const PAGES = {
  'home': { nav: 'home' },
  'applications': { nav: 'applications' },
  'application-new': { nav: 'applications' },
  'application-record': { nav: 'applications' },
  'reviews': { nav: 'reviews' },
  'calendar': { nav: 'reviews' },
  'review-detail': { nav: 'reviews' },
  'forms': { nav: 'forms' },
  'entry-live': { nav: 'entry' },
  'entry-log': { nav: 'entry' },
  'entry-exceptions': { nav: 'entry' },
  'inspections': { nav: 'supervise' },
  'inspection-records': { nav: 'supervise' },
  'inspection-detail': { nav: 'supervise' },
  'violations': { nav: 'supervise' },
  'violation-detail': { nav: 'supervise' },
  'stop-work': { nav: 'supervise' },
  'stop-detail': { nav: 'supervise' },
  'acceptance': { nav: 'closing' },
  'completion-detail': { nav: 'closing' },
  'acceptance-records': { nav: 'closing' },
  'acceptance-detail': { nav: 'closing' },
  'deposits': { nav: 'closing' },
  'deposit-detail': { nav: 'closing' },
  'closed': { nav: 'closing' },
  'close-detail': { nav: 'closing' },
  'registrations': { nav: 'contractors' },
  'registration-detail': { nav: 'contractors' },
  'registration-tenant': { nav: 'contractors' },
  'contractors': { nav: 'contractors' },
  'contractor-info': { nav: 'contractors' },
  'contractor-roster': { nav: 'contractors' },
  'contractor-works': { nav: 'contractors' },
  'contractor-violations': { nav: 'contractors' },
  'contractor-suspended': { nav: 'contractors' },
  'tenants': { nav: 'contractors' },
  'report-overview': { nav: 'reports' },
  'report-entry': { nav: 'reports' },
  'report-safety': { nav: 'reports' },
  'report-audit': { nav: 'reports' },
  'report-log': { nav: 'reports' },
  'supplement': { nav: 'applications', vnav: 'v-applications' },
  'person-new': { nav: 'applications', vnav: 'v-roster' }, 'vehicle-new': { nav: 'applications', vnav: 'v-roster' }, 'machine-new': { nav: 'applications', vnav: 'v-roster' },
  'tenant-detail': { nav: 'contractors' },
  'v-home': { nav: 'v-home' }, 'v-applications': { nav: 'v-applications' }, 'v-application-new': { nav: 'v-applications' },
  'v-record': { nav: 'v-applications' }, 'v-record-supplement': { nav: 'v-applications' }, 'v-record-rejected': { nav: 'v-applications' }, 'v-record-returned': { nav: 'v-applications' },
  'v-notices': { nav: 'v-notices' }, 'v-improve': { nav: 'v-notices' }, 'v-improve-overdue': { nav: 'v-notices' }, 'v-resume': { nav: 'v-notices' },
  'v-closing': { nav: 'v-closing' }, 'v-completion': { nav: 'v-closing' }, 'v-recompletion': { nav: 'v-closing' }, 'v-deposit': { nav: 'v-closing' }, 'v-forms': { nav: 'v-forms' },
  'v-company': { nav: 'v-roster' }, 'v-people': { nav: 'v-roster' }, 'v-vehicles': { nav: 'v-roster' }, 'v-machines': { nav: 'v-roster' },
  'v-person-edit': { nav: 'v-roster' }, 'v-vehicle-edit': { nav: 'v-roster' }, 'v-machine-edit': { nav: 'v-roster' },
  't-home': { nav: 't-home' }, 't-applications': { nav: 't-applications' }, 't-confirm': { nav: 't-applications' }, 't-record': { nav: 't-applications' }, 't-notices': { nav: 't-notices' }, 't-notice': { nav: 't-notices' },
  't-closing': { nav: 't-closing' }, 't-close': { nav: 't-closing' }, 't-contractors': { nav: 't-contractors' }, 't-contractor': { nav: 't-contractors' }, 't-company': { nav: 't-company' },
  'w-login': { auth: true, fresh: true }, 'w-training': { bare: true, fresh: true }, 'w-quiz': { bare: true, fresh: true }, 'w-result': { bare: true, fresh: true }, 'w-pass': { bare: true, fresh: true },
  'g-scan': { bare: true, fresh: true }, 'g-id': { bare: true, fresh: true }, 'g-plate': { bare: true, fresh: true }, 'g-plate-input': { bare: true, fresh: true }, 'g-result': { bare: true, fresh: true },
  'register-fix': { auth: true }, 'register': { auth: true }, 'register-tenant': { auth: true }, 'register-done': { auth: true },
  'login': { auth: true }, 'forgot': { auth: true }, 'forgot-sent': { auth: true }, 'reset-password': { auth: true },
};

/** 按鈕文字 → 目的地（m- 開頭為彈窗）。先找「頁面.文字」，再找「文字」。 */
const ACTIONS = {
  '施工類型設定': 'm-work-type', '申請與審核規則': 'm-review-rules', '指定主施工者': 'm-main-contractor',
  '特殊作業設定': 'm-special-work', '大樓施工規範': 'm-building-rules', '上傳表單': 'm-form-upload',
  '安全訓練設定': 'm-training', '緊急應變點名': 'm-rollcall', '新增巡查任務': 'm-inspection-new',
  '違規設定': 'm-violation-rules', '新增違規': 'm-violation-new', '開立停工單': 'm-stop-new', '升級為停工': 'm-stop-new',
  '確認改善': 'm-violation-confirm', '確認改善完成': 'm-violation-confirm', '退回改善': 'm-violation-return', '退回重新改善': 'm-violation-return',
  '核准復工': 'm-resume', '排定驗收': 'm-schedule', '退回申報': 'm-completion-return', '證照設定': 'm-certificates',
  '更改驗收時間': 'm-schedule',
  '停權': 'm-suspend', '恢復承攬資格': 'm-restore', '編輯可施工地點': 'm-locations', '邀請新承攬商註冊': 'm-invite', '邀請承攬商註冊': 'm-invite',
  '新增施工申請': 'application-new', '審核復工': 'stop-detail', '結算': 'deposit-detail', '回到首頁': 'home',
  '登入': 'home', '註冊': 'register', '返回登入': 'login', '寄送重設連結': 'forgot-sent',
  'violations.確認': 'm-violation-confirm',
  'registrations.審核': 'registration-detail', 'registrations.核准': 'm-reg-approve', 'registrations.退回': 'm-reg-return',
  'registration-detail.核准': 'm-reg-approve', 'registration-detail.退回': 'm-reg-return',
  'registration-tenant.核准': 'm-reg-approve-tenant', 'registration-tenant.退回': 'm-reg-return',
  'contractors.確認': 'm-doc-update', 'contractors.退回': 'm-doc-update', 'contractors.前往處理': 'contractor-info',
};

/** 彈窗按下主要按鈕後：提示文字、列表狀態更新、移除的待辦卡片、前往頁面 */
const RESULTS = {
  'm-work-type': { toast: '儲存變更' },
  'm-review-rules': { toast: '儲存變更' },
  'm-special-work': { toast: '儲存變更' },
  'm-building-rules': { toast: '已儲存並發布' },
  'm-training': { toast: '儲存變更' },
  'm-question': { toast: '已新增題目' },
  'm-violation-rules': { toast: '儲存變更' },
  'm-certificates': { toast: '儲存變更' },
  'm-rollcall': { toast: '已結束點名' },
  'm-main-contractor': { toast: '已指定主施工者，並通知相關單位' },
  'm-form-upload': { toast: '表單已上傳' },
  'm-inspection-new': { toast: '已建立巡查任務' },
  'm-stop-new': { toast: '已開立停工單，門禁權限已暫停' },
  'm-violation-new': { toast: '已新增違規紀錄' },
  'm-invite': { toast: '已寄送註冊邀請' },
  'm-locations': { toast: '已更新可施工地點' },
  'm-violation-confirm': { toast: '已確認改善並結案', lists: ['violations'], status: ['已結案', 'success'], card: /改善/ },
  'm-violation-return': { toast: '已退回，承攬商將收到通知', lists: ['violations'], status: ['待改善', 'warning'], card: /改善/ },
  'm-resume': { toast: '已核准復工', lists: ['stop-work'], status: ['已復工', 'success'], card: /復工/ },
  'm-schedule': { toast: '驗收排定成功', lists: ['acceptance'], status: ['待驗收', 'progress'], card: /排定/ },
  'm-completion-return': { toast: '已退回申報，承攬商將收到通知', lists: ['acceptance'], status: ['退回改善', 'error'], card: /排定/, goto: 'acceptance' },
  'm-reg-approve': { toast: '註冊已核准，承攬商將收到通知信', lists: ['registrations'], status: ['已核准', 'success'], card: /./, goto: 'registrations' },
  'm-reg-approve-tenant': { toast: '已核准，租戶將收到通知信', lists: ['registrations'], status: ['已核准', 'success'], card: /./, goto: 'registrations' },
  'm-reg-return': { toast: '註冊已退回，承攬商將收到通知信', lists: ['registrations'], status: ['已退回', 'error'], card: /./, goto: 'registrations' },
  'm-suspend': { toast: '已停權，承攬商將收到通知信', lists: ['contractors'], status: ['停權', 'error'], goto: 'contractor-suspended' },
  'm-restore': { toast: '已恢復承攬資格，承攬商將收到通知信', lists: ['contractors'], status: ['正常', 'success'], goto: 'contractor-info' },
  'm-doc-update': { toast: '文件更新已生效', card: /文件更新/ },
  'm-extend': { toast: '展延工期申請送出' },
  'm-v-disable': { toast: '已停用人員' },
  'm-v-notice': {},
  'm-t-confirm': { toast: '已確認委託，已轉送物業審核' },
  'm-t-return': { toast: '已退回委託，承攬商將收到通知' },
  'supplement.送出補件': { toast: '補件已送出，重新進入審核', lists: ['applications', 'reviews', 'v-applications', 'v-home'], status: ['審核中', 'progress'], card: /補件/, goto: 'applications' },
  /* 頁面上的主要按鈕 */
  'review.核准': { toast: '已核准施工申請', lists: ['reviews', 'applications'], status: ['進場準備中', 'cyan'], card: /審核|核准/, goto: 'reviews' },
  'review.退回補件': { toast: '已退回補件，承攬商將收到通知', lists: ['reviews', 'applications'], status: ['待補件', 'warning'], card: /審核|核准/, goto: 'reviews' },
  'review.退回': { toast: '已退回施工申請', lists: ['reviews', 'applications'], status: ['已退件', 'error'], card: /審核|核准/, goto: 'reviews' },
  'deposit-detail.儲存草稿': { toast: '已儲存草稿' },
  'deposit-detail.送出結算': { toast: '結算已送出審核', lists: ['deposits'], status: ['已結算', 'success'], card: /結算/, goto: 'deposits' },
  'close-detail.結案': { toast: '已結案，門禁權限已撤銷', lists: ['closed', 'reviews', 'applications'], status: ['已結案', 'success'], goto: 'closed' },
  'stop-detail.退回': { toast: '已退回復工申請，承攬商將收到通知', lists: ['stop-work'], status: ['停工中', 'error'], card: /復工/, goto: 'stop-work' },
  'stop-work.退回': { toast: '已退回復工申請，承攬商將收到通知', lists: ['stop-work'], status: ['停工中', 'error'], card: /復工/ },
  'forgot-sent.重新寄送': { toast: '已重新寄送' },
  'reset-password.更新密碼': { toast: '密碼已更新，請重新登入', goto: 'login' },
};

/** 檔名關鍵字 → 文件預覽（沒有對應的檔案由 docs.js 產生通用版面） */
const DOCS = [
  [/公共意外責任險|責任保險/, 'doc-insurance'],
  [/施工規範/, 'doc-rules'], [/施工計畫書/, 'doc-plan'], [/風險評估表/, 'doc-risk'],
  [/保險/, 'doc-insurance'], [/承攬合約/, 'doc-contract'], [/室內裝修許可證/, 'doc-permit'],
];

const PLACES = ['A棟 全區', 'A棟 1F', 'A棟 3F', 'A棟 4F', 'A棟 5F', 'A棟 8F-801', 'A棟 12F', 'A棟 15F', 'B棟 全區', 'B棟 B1', 'B棟 3F', 'B棟 3F-301', 'B棟 3F-302', 'B棟 5F'];
const PARTS = { '動火作業': ['電焊', '氣焊切割', '瀝青熱熔'], '高架作業': ['施工架組立', '高空作業車作業', '天花板安裝'], '局限空間作業': ['管道間作業', '水箱清洗'], '吊掛作業': ['設備吊裝', '鋼構吊掛'], '電氣作業': ['配電盤更換', '管線配置', '照明更換'], '一般作業': ['油漆', '木作', '清潔'] };
const PEOPLE = ['張經理（物業主管）', '林益凡（物業承辦）', '李安全（物業端安衛）'];

/** 下拉選單內容：來源為專案文件〈規格｜設定彈窗下拉選單內容〉。key 可為「頁面.欄位」或「欄位」。
 *  add：選單最下方的「＋ 新增」；disabled：停用（灰字，仍可選取編輯） */
const OPTIONS = {
  'm-work-type.施工類型': { items: ['室內裝修', '機電工程', '拆除工程', '消防工程', '電梯工程', '空調工程', '弱電工程'], disabled: ['弱電工程'], add: '新增施工類型' },
  '必備文件': ['施工計畫書', '風險評估表', '保險證明', '承攬合約', '室內裝修許可證', '電氣配線圖', '廢棄物清運計畫', '消防設備師簽證', '昇降設備檢查合格證'],
  '逾期處理': ['自動退回承攬商並通知', '通知物業承辦，由物業決定'],
  '審核人指定方式': ['依棟別指定（A棟：張經理、B棟：林益凡）', '依施工類型指定', '固定審核人'],
  '特殊作業': { items: ['動火作業', '高架作業', '局限空間作業', '吊掛作業', '停送電作業'], add: '新增特殊作業' },
  '許可單範本': ['動火作業許可申請單 v3.2', '高架作業許可申請單 v2.1', '局限空間作業許可申請單 v2.0', '吊掛作業許可申請單 v1.4', '停送電申請單 v1.2'],
  '巡查檢查表': ['動火作業巡查表（6 項）', '高架作業巡查表（5 項）', '局限空間作業巡查表（8 項）', '吊掛作業巡查表（5 項）', '停送電作業巡查表（4 項）', '一般施工巡查表（10 項）'],
  '作業類別': { items: ['一般作業', '噪音作業（鑽孔、敲除）', '材料進出／貨梯使用', '假日或夜間作業'], add: '新增作業類別' },
  '假日': ['不開放', '開放（同平日時段）', '另案申請（須物業核准）'],
  'm-violation-rules.違規類型': { groups: {
    '輕微': ['未配戴識別證', '作業後未清潔', '材料暫放占用走道', '施工廢棄物未依規定清運'],
    '一般': ['未戴安全帽', '未張貼作業許可', '滅火器數量不足', '噪音超出許可時段', '未設置施工圍籬或警示標誌'],
    '重大': ['高處作業未掛安全帶', '開口未設護欄', '未經許可動火', '局限空間未測氣體', '帶電作業無防護'] }, add: '新增違規類型' },
  '違規類型': ['高處作業未佩掛安全帶', '未戴安全帽', '開口未設護欄', '未經許可動火', '滅火器數量不足', '材料暫放占用走道'],
  '等級': ['輕微（管理缺失，不影響人員安全）', '一般（有潛在危害，但無立即危險）', '重大（有立即發生危險之虞）'],
  '處置': ['書面警告', '限期改善', '立即停工'],
  '教材單元': { items: ['1. 大樓施工規範', '2. 危害告知與防範措施', '3. 緊急應變與逃生路線', '4. 高架與電氣作業注意事項'], add: '新增單元' },
  '適用對象': ['全部人員', '指定特殊作業人員', '指定職工別'],
  '分類': ['大樓規範', '危害告知', '緊急應變', '高架與電氣'],
  '題型': ['單選題', '是非題'],
  '正確答案': ['A', 'B', 'C', 'D'],
  '對應單元': ['1. 大樓施工規範', '2. 危害告知與防範措施', '3. 緊急應變與逃生路線', '4. 高架與電氣作業注意事項'],
  '證照／文件': { groups: {
    '人員證照': ['營造業職安衛業務主管', '甲種職安衛業務主管', '挖掘機操作', '電焊技術士', '堆高機操作', '高空工作車操作'],
    '人員訓練': ['危害告知訓練'],
    '公司文件': ['公共意外責任險保險證明', '職業安全衛生管理計畫', '室內裝修業登記證', '營造業登記證', '營利事業登記'] }, add: '新增證照或文件' },
  'm-certificates.類別': ['人員證照', '人員訓練', '公司文件'],
  'm-form-upload.類別': ['安全衛生', '作業許可', '機電作業', '範本', '其他'],
  '適用職工別': ['工地主任', '安衛人員', '電焊技術工', '拆除技術工', '挖掘機操作員', '一般工', '全部施工人員'],
  '適用承攬商': ['全部承攬商', '營造工程', '拆除工程', '機電工程', '室內裝修', '電梯保養', '空調工程'],
  '效期計算方式': ['依文件到期日（上傳時填寫）', '依發證日起算 N 年', '無期限'],
  '到期處理': ['僅提醒', '禁止進場（進場查驗擋下）'],
  '到期處理.公司文件': ['僅提醒', '自動暫停承攬資格'],
  '通知方式': ['簡訊＋站內通知', '簡訊', '站內通知', 'Email'],
  '通知對象': ['承攬商業務聯絡人、物業承辦', '承攬商業務聯絡人', '承攬商工地主任', '施工人員本人', '物業承辦'],
  '審核人': PEOPLE, '巡查人員': [...PEOPLE, '王安衛（物業端安衛）'], '驗收人員': PEOPLE,
  '施工類型': ['設備汰換', '室內裝修', '機電工程', '拆除工程', '消防工程', '電梯工程', '空調工程'],
  '施工性質': ['一次性', '週期性', '定期入場'],
  '停用原因': ['離職', '調離專案', '違反安全規定', '證照失效', '其他'],
  '發包單位（租戶）': Object.keys(V_TENANTS),
  '上包（再承攬時填寫）': ['藍星營造有限公司', '宏達營造股份有限公司', '士林電機有限公司'],
  '作業性質': ['動火作業', '高架作業', '局限空間作業', '吊掛作業', '電氣作業', '一般作業'],
  '承攬商': ['士林電機股份有限公司', '永豐營造股份有限公司', '大安機電工程有限公司', '崇友電梯股份有限公司'],
  '服務項目': ['營造工程', '拆除工程', '機電工程', '室內裝修', '電梯保養', '空調工程'],
  '巡查類型': ['臨時巡查', '例行巡查', '特殊作業'],
  '主施工者': ['宏達機電（CW-2026-0131）', '永豐營造（CW-2026-0132）'],
  '確認人': ['王小明（富邦人壽）', '林佳慧（富邦人壽）'],
  'm-t-return.退回原因': ['施工時段需調整', '施工位置或範圍有誤', '非本單位發包', '施工內容需修改', '其他'],
  'm-reg-return.退回原因': ['文件效期與填寫不符', '資格文件不齊全', '文件不清晰', '其他'],
  'm-completion-return.退回原因': ['竣工文件不齊全', '施工項目未完成', '現場未清潔復原', '其他'],
  '停權原因': ['累計記點達停權門檻', '重大違規', '發生職業災害', '其他'],
  '施工負責人': ['黃俊宏', '陳志明', '王建國', '張志遠'], '安全衛生管理人': ['李小芬', '林小華', '周佩君'], '上包（再承攬時填寫）': ['士林電機有限公司', '永豐營造股份有限公司', '宏達機電股份有限公司'],
  '檢查表': ['一般施工安全檢查表（8 項）', '動火作業巡查表（10 項）', '高架作業巡查表（8 項）', '局限空間作業巡查表（8 項）'], '驗收檢查表': ['室內裝修完工驗收表（8 項）', '機電工程完工驗收表（8 項）', '拆除工程完工驗收表（8 項）'],
  '停權期間': ['1 個月', '3 個月', '6 個月', '永久'], '職工別': ['工地主任', '安衛人員', '電焊技術工', '拆除技術工', '挖掘機操作員', '一般工'], '國籍': ['本國籍', '越南', '印尼', '泰國', '菲律賓'],
  '車輛類型': ['小貨車', '吊卡車', '廂型車', '大貨車'], '機具種類': ['挖掘機', '移動式起重機', '高空作業車', '發電機', '堆高機'], '希望施工的廠區（供物業審核參考）': ['A棟', 'B棟'],
  '全部樓層': ['全部樓層', 'B1', '1F', '3F', '5F', '6F', '8F', '10F', '12F', '15F', 'RF'],
  '施工位置（可多選）': PLACES, '可施工廠區／地點': PLACES, '確認承租位置': PLACES,
};
/** 列表篩選下拉：第一項為「全部」，其餘由表格內容產生（column 為對應欄名） */
const FILTER_COLUMNS = {
  '全部建物': { column: /位置|地點|大樓/, items: ['A棟', 'B棟'] }, '全部棟別': { column: /位置|地點|查驗人員/, items: ['A棟', 'B棟'] },
  '全部狀態': { column: /^狀態$/ }, '全部承攬商': { column: /^承攬商$/ }, '全部操作人': { column: /操作人/ },
  '全部服務項目': { column: /服務項目/ }, '全部帳號類型': { column: /類型/ }, '全部職工別': { column: /職工別/ }, '全部車輛類型': { column: /車輛類型/ }, '全部機具種類': { column: /機具種類/ }, '全部發包類型': { items: ['租戶發包', '物業自行發包'] },
};
/** 違規等級連動：預設處置與記點 */
const LEVEL_RULES = { '輕微': ['書面警告', 0, 0, 0], '一般': ['限期改善', 1, 2, 1], '重大': ['立即停工', 3, 5, 3] };

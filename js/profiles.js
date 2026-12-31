/* 公司、租戶與人員的完整資料：詳情頁與文件預覽共用，確保同一家公司在各處的內容一致。皆為虛構的示範資料。 */
const COMPANIES = {
  '永豐營造': { name: '永豐營造股份有限公司', tax: '22099131', owner: '陳永豐', addr: '新北市板橋區文化路一段 *** 號 6 樓', tel: '02-2771-5566', mail: 'service@yongfeng.com.tw', cap: '30,000,000', since: '民國 92 年 5 月 16 日', lic: '乙等綜合營造業', pro: '林志遠' },
  '全興拆除': { name: '全興拆除有限公司', tax: '53187420', owner: '張全興', addr: '新北市三重區重新路四段 *** 號', tel: '02-2789-3344', mail: 'service@chuanhsing.com.tw', cap: '8,000,000', since: '民國 98 年 3 月 9 日', lic: '拆除工程專業營造業', pro: '郭品宏' },
  '大安機電': { name: '大安機電工程有限公司', tax: '80264517', owner: '李大安', addr: '臺北市大安區和平東路二段 *** 號', tel: '02-2703-6618', mail: 'service@daanme.com.tw', cap: '12,000,000', since: '民國 95 年 8 月 21 日', lic: '甲級電器承裝業', pro: '劉俊傑' },
  '大安室內設計': { name: '大安室內設計有限公司', tax: '54390876', owner: '王大安', addr: '臺北市大安區信義路四段 *** 號 3 樓', tel: '02-2755-1290', mail: 'service@daandesign.com.tw', cap: '5,000,000', since: '民國 101 年 11 月 2 日', lic: '建築物室內裝修業', pro: '陳怡君' },
  '崇友電梯': { name: '崇友電梯股份有限公司', tax: '11943562', owner: '周崇友', addr: '新北市新店區寶橋路 *** 號', tel: '02-2918-7730', mail: 'service@chungyou.com.tw', cap: '50,000,000', since: '民國 78 年 1 月 18 日', lic: '升降機裝修專業廠商', pro: '簡志成' },
  '立新空調': { name: '立新空調有限公司', tax: '28415093', owner: '林立新', addr: '桃園市桃園區中正路 *** 號', tel: '03-337-2286', mail: 'service@lihsin-hvac.com.tw', cap: '6,000,000', since: '民國 99 年 6 月 30 日', lic: '甲級冷凍空調工程業', pro: '廖永祥' },
  '宏達機電': { name: '宏達機電股份有限公司', tax: '70528839', owner: '王宏達', addr: '新北市中和區中山路二段 *** 號', tel: '02-2246-9105', mail: 'service@hungda-me.com.tw', cap: '10,000,000', since: '民國 97 年 4 月 11 日', lic: '乙級電器承裝業', pro: '洪偉倫' },
  '中興消防': { name: '中興消防工程有限公司', tax: '24567890', owner: '陳中興', addr: '新北市新莊區思源路 *** 號', tel: '02-2992-4471', mail: 'service@chf119.com.tw', cap: '15,000,000', since: '民國 90 年 9 月 4 日', lic: '消防安全設備裝置業', pro: '許文彬' },
  '士林電機': { name: '士林電機工程有限公司', tax: '12690473', owner: '黃俊宏', addr: '臺北市士林區承德路四段 *** 號', tel: '02-2881-3360', mail: 'service@slme.com.tw', cap: '20,000,000', since: '民國 86 年 2 月 27 日', lic: '甲級電器承裝業', pro: '鄭凱文' },
};
const TENANT_FULL = { '富邦人壽': '富邦人壽股份有限公司', '誠品生活': '誠品生活股份有限公司', '統一超商': '統一超商股份有限公司', '中華電信': '中華電信股份有限公司', '國泰世華': '國泰世華商業銀行股份有限公司', '新光人壽': '新光人壽股份有限公司', '玉山銀行': '玉山商業銀行股份有限公司', '台灣大哥大': '台灣大哥大股份有限公司', '宏碁科技': '宏碁科技股份有限公司', '台新銀行': '台新國際商業銀行股份有限公司', '物業管理中心': '鼎峰商業大樓管理委員會' };
/** 統一編號：依檢查規則產生 */
function taxId(seed) { const w = [1, 2, 1, 2, 1, 2, 4, 1], base = String(1000000 + hash(seed) % 8999999); for (let k = 0; k < 10; k++) { const s = [...base + k].reduce((n, c, i) => { const p = c * w[i]; return n + Math.floor(p / 10) + p % 10; }, 0); if (s % 5 === 0) return base + k; } return base + '0'; }
/** 依名稱（全名或簡稱）取得公司資料；沒有登錄的公司由名稱推算 */
function company(name) {
  const s = short(String(name ?? '')), k = Object.keys(COMPANIES).find(k => s.startsWith(k) || k.startsWith(s) && s.length > 2); if (k) return { ...COMPANIES[k], tax: CONTRACTORS.find(c => c.name === COMPANIES[k].name)?.tax ?? COMPANIES[k].tax };
  const h = hash(s), full = /公司$/.test(name) ? name : `${s}有限公司`, x = REGISTRATIONS.find(r => r.name === name) ?? CONTRACTORS.find(c => c.name === name);
  return COMPANIES[s] = { name: full, tax: x?.tax ?? taxId(s), owner: x?.contact ?? NAMES[h % 30], addr: `${['臺北市內湖區瑞光路', '新北市土城區中央路二段', '桃園市蘆竹區南崁路', '臺北市中山區松江路'][h % 4]} *** 號`, tel: `02-2${200 + h % 700}-${1000 + h % 8999}`, mail: `service@${'abcdefghjkmnprstuvwxyz'[h % 22]}${'aeiou'[h % 5]}n${'ghjkst'[h % 6]}-eng.com.tw`, cap: `${5 + h % 20},000,000`, since: `民國 ${88 + h % 20} 年 ${1 + h % 12} 月 ${1 + h % 27} 日`, lic: '建築物室內裝修業', pro: NAMES[(h + 7) % 30] };
}
const hostFull = u => TENANT_FULL[u] ?? u;
const maskTax = t => t.slice(0, 4) + '****';
/** 人員資料：身分證字號、投保薪資等由姓名推算 */
function personOf(name) {
  const v = V_PEOPLE.find(p => p.name === name), h = hash(name ?? '');
  return { name, no: v ? v.no : `${'ABFHKN'[h % 6]}${1 + h % 2}${10000000 + h % 89999999}`, birth: v?.birth ?? `19${72 + h % 26}-${pad2(1 + h % 12)}-${pad2(1 + h % 27)}`, trade: v?.trade ?? TRADES[h % TRADES.length], wage: ['29,500', '31,800', '34,800', '38,200', '42,000', '45,800'][h % 6], since: `20${19 + h % 7}-${pad2(1 + (h >>> 3) % 12)}-01` };
}
const maskNo = n => n.slice(0, 4) + '***' + n.slice(-3);
const roc = d => { const x = parseDay(d); return x ? `${x.getFullYear() - 1911} 年 ${pad2(x.getMonth() + 1)} 月 ${pad2(x.getDate())} 日` : '—'; };
const zhDay = d => { const x = parseDay(d); return x ? `${x.getFullYear()} 年 ${pad2(x.getMonth() + 1)} 月 ${pad2(x.getDate())} 日` : '—'; };

/** 違規說明：依類型描述現場狀況 */
const VIOLATION_NOTES = {
  '動火作業未備滅火器': '管線支架焊接時，作業點 3 公尺內未擺放滅火器，監火人員亦未到位，已要求立即停止動火。', '未戴安全帽': '2 名搬運人員於拆除區內未戴安全帽，經口頭勸導後配戴。', '開口未設護欄': '拆除後樓板開口約 120 × 90 公分，未設護欄及警示，已拉設警示帶並停止該區作業。', '高處作業未佩掛安全帶': '1 名作業人員於 2.5 公尺高處作業未佩掛安全帶，已當場要求停止作業。',
  '材料占用逃生通道': '矽酸鈣板與輕鋼架暫放於安全梯口，通道淨寬剩約 60 公分。', '材料暫放占用走道': '油漆桶與工具箱堆放於公共走道，影響通行。', '噪音超出許可時段': '12:25 仍進行壁體鑽孔，接獲同樓層租戶反映。', '未張貼作業許可': '高架作業許可單未張貼於現場，工地主任表示遺留於車上。', '施工廢棄物未依規定清運': '拆除廢料 6 袋置於大樓垃圾間，未依規定由合格業者清運。', '未配戴識別證': '1 名人員入場後未配戴識別證，經核對名冊確認身分後補發。',
};
const violationNote = t => VIOLATION_NOTES[t.replace(/（.*/, '')] ?? VIOLATION_NOTES[Object.keys(VIOLATION_NOTES).find(k => t.includes(k.slice(0, 5)))] ?? `巡查時發現${t}，已拍照存證並當場要求停止相關作業。`;

/** 使用示範檔案時的檔名 */
function sampleFile(f) {
  const l = f ? labelOf(f).replace(/（.*/, '') : '', el = current.el, val = k => { const x = fieldOf(el, k); return x ? $('.select', x) ? selectValue($('.select', x)) : $('input', x)?.value.trim() ?? '' : ''; };
  const co = short(role === 'vendor' ? V_SHORT : val('承攬商') || val('公司全稱') || '永豐營造'), who = val('姓名') || contactOf(co), work = f?.closest('.work-item') && selectValue($('[data-select="工作項目"]', f.closest('.work-item'))), plate = val('車牌號碼') || val('設備編號'), day = fmtDash(new Date()).replaceAll('-', '');
  const map = [[/許可單範本/, `${$('[data-new-name] input')?.value.trim() || '特殊作業'}許可申請單_v1.0.pdf`], [/作業說明/, `${work || '施工'}作業說明書.pdf`], [/作業負責人證照/, `施工架組配作業主管_${who}.jpg`], [/特殊作業證照/, `電焊技術士證_${who}.jpg`], [/點檢/, `工具設備自主檢點表_${day}.pdf`], [/施工計畫/, '施工計畫書_v1.pdf'], [/風險/, '風險評估表.pdf'], [/保險證明|責任保險|意外險|責任險/, '公共意外責任險保單_2027.pdf'], [/保險單/, `車輛保險單_${plate || 'ABC-1234'}.pdf`], [/合約/, `承攬合約_${co}.pdf`], [/許可證/, '室內裝修許可證.pdf'], [/竣工圖/, `${($$('dd', el).map(d => d.textContent.match(/[AB]棟 \S+/)?.[0]).find(Boolean) ?? 'B棟 3F-301').replace(' ', '')}_竣工圖.pdf`], [/保固/, `${co}_保固書_1年.pdf`], [/投保|勞健保|勞保/, val('姓名') ? `勞保投保證明_${who}.pdf` : '勞保投保證明_202612.pdf'], [/主管教育訓練/, `營造業職安衛業務主管_${who}.pdf`], [/訓練/, `一般安衛教育訓練紀錄_${who}.pdf`], [/檢驗/, `車輛檢驗報告_${plate || 'ABC-1234'}.pdf`], [/行車執照|行照/, `行照_${plate || 'ABC-1234'}.jpg`], [/合格證/, `機具檢查合格證_${plate || 'EXC-0105'}.pdf`], [/登記證明|營業執照/, '公司登記證明.pdf'], [/專業許可/, '室內裝修業登記證.pdf'], [/同意書/, '安全衛生同意書_簽署版.pdf'], [/租賃/, '租賃契約_首頁與簽章頁.pdf'], [/改善/, `改善前後對照_${day}.pdf`], [/檢測|測試/, '完工檢測報告.pdf'], [/身分證/, `身分證正反面_${who}.jpg`], [/照片|大頭照/, `大頭照_${who}.jpg`]];
  return map.find(([re]) => re.test(l))?.[1] ?? `${l || '附件'}_${co}.pdf`;
}

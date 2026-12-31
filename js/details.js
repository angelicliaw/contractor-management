/* 詳情頁：沿用 Figma 版面，依網址中的單號（#頁面--單號）帶入資料。 */
const SAMPLE = { 'application-record': 'CW-2026-0124', 'review-detail': 'CW-2026-0131', 'inspection-detail': 'IR-1215-01', 'violation-detail': 'VI-1215-01', 'stop-detail': 'ST-1213-01', 'completion-detail': 'CW-2026-0128', 'acceptance-detail': 'AC-1215-01', 'deposit-detail': 'CW-2026-0128', 'close-detail': 'CW-2026-0128', 'registration-detail': 'R01', 'registration-tenant': 'R02', 'contractor-info': 'C02', 'contractor-roster': 'C02', 'contractor-works': 'C02', 'contractor-violations': 'C02', 'contractor-suspended': 'C02', 'supplement': 'CW-2026-0130', 'tenant-detail': 'T01' };

/* ---- 填值工具 ---- */
const section = (el, title) => $$('h2', el).find(h => h.textContent === title)?.parentElement;
function fill(root, map) { if (root) $$('.dl:not(.dl--compact) .dl__row', root).forEach(r => { const k = $('dt', r).textContent; if (!(k in map)) return; const v = map[k]; if (v === null) return r.remove(); $('dd', r).innerHTML = v?.tag ? tagHtml(v.tag) : esc(v); }); }
const heading = (el, text, status) => { $('h1', el).textContent = text; const t = $('h1', el).parentElement.querySelector('.tag'); if (t && status) t.outerHTML = tagHtml(status); };
const tl = items => items.map(i => `<li><h3>${esc(i.title)}</h3><time>${esc(i.time)}</time><dl class="dl dl--compact"><div class="dl__row"><dt>處理人員</dt><dd>${esc(i.who)}</dd></div><div class="dl__row"><dt>說明</dt><dd>${esc(i.desc)}</dd></div></dl></li>`).join('');
const at = (d, t) => `${typeof d === 'string' ? d : fmtDash(d)} ${t}`;
const y26 = t => /^\d\d-/.test(t) ? '2026-' + t : t;
/** 取代標題下方（或區塊內第一個）表格的內容 */
function bodyRows(root, rows, title) { const h = title && $$('h2', root).find(x => x.textContent === title), b = h ? $('tbody', h.nextElementSibling) : $('table tbody', root); if (b) b.innerHTML = rows.map(r => `<tr>${r.map(c => `<td>${c?.tag ? tagHtml(c.tag) : c?.view ? VIEW_BTN(c.view) : esc(c)}</td>`).join('')}</tr>`).join(''); }
const VIEW_BTN = name => `<button type="button" class="icon-btn icon-btn--sm" data-doc="${esc(name)}" aria-label="檢視"><svg class="icon icon-18 c-text-quaternary" aria-hidden="true"><use href="#i-view"/></svg></button>`;
const who = { host: o => o.self ? ME : `${hostOf(o.unit)}（${o.unit}）`, vendor: o => `${contactOf(o.contractor)}（${o.contractor}）` };

/** 施工單的處理歷程，依目前狀態往回推 */
function orderTimeline(o) {
  const s = parseDay(o.period?.[0]) ?? new Date(2026, 11, 14), e = parseDay(o.period?.[1]) ?? s, back = n => fmtDash(addDays(s, -n)), out = [];
  const add = (title, time, w, desc) => out.push({ title, time, who: w, desc });
  const sub = o.submitted;
  add('草稿', sub?.[0] ?? at(back(9), '16:40'), o.self ? ME : who.vendor(o), '建立施工申請');
  if (o.status === '草稿') return out;
  if (!o.self) { add('待租戶確認', sub?.[1] ?? at(back(8), '09:12'), who.vendor(o), '送出施工申請'); if (o.status === '待租戶確認') return out; if (o.status === '租戶退回') { add('租戶退回', o.confirmed ?? at(back(6), '16:40'), who.host(o), o.back ? `退回委託：${o.back}` : '退回委託，請調整後重新送出'); return out; } }
  add('審核中', o.confirmed ?? at(back(7), '11:30'), who.host(o), o.self ? '送出施工申請' : '租戶確認委託，轉送物業審核');
  if (o.status === '審核中') return out;
  if (o.status === '待補件') { add('待補件', at(back(6), '14:20'), '張經理（物業主管）', '保險證明已過期，退回補件'); return out; }
  if (o.status === '已退件') { add('已退件', at(back(6), '15:05'), '張經理（物業主管）', '施工範圍涉及公共管道間，請重新規劃後申請'); return out; }
  add('已核准', at(back(4), '11:00'), '張經理（物業主管）', `審核通過，施工期間 ${o.period.map(x => x.slice(5)).join(' ～ ')}`);
  add('進場準備中', at(back(2), '15:20'), '李安全（物業端安衛）', `危害告知單已繳回${o.special ? `、${o.special.split('、')[0].replace(/作業$/, '')}作業許可單已上傳` : ''}`);
  if (o.status === '進場準備中') return out;
  add('施工中', at(o.period[0], '08:10'), '系統', `首日進場查核完成，${o.people} 人進場`);
  if (o.status === '施工中') return out;
  if (o.status === '停工') { const st = STOPS.find(x => x.order === o.id); add('停工', st ? y26(st.time) : at(addDays(s, 3), '14:20'), st ? `${st.by}（物業安衛）` : '李安全（物業安衛）', st?.reason ?? '現場安全措施不足'); return out; }
  const q = COMPLETIONS.find(x => x.order === o.id); add('待驗收', q ? y26(q.time) : at(o.period[1], '17:10'), who.vendor(o), '提交完工申報');
  if (/待驗收|驗收中/.test(o.status)) return out;
  if (o.status === '退回改善') { add('退回改善', '2026-12-15 14:36', `林益凡／${contactOf(o.contractor)}`, '驗收 7 / 8 項合格，缺失需改善後重新申報'); return out; }
  add('驗收通過', at(addDays(e, 2), '10:45'), `林益凡／${contactOf(o.contractor)}`, '雙方簽名完成驗收');
  if (o.deposit) add('已結算', at(addDays(e, 4), '15:20'), '張經理（物業主管）', '核准保證金結算');
  add('已結案', at(addDays(e, 6), '16:00'), ME, '門禁權限已撤銷，施工單結案');
  return out;
}
/** 操作紀錄加上推算的歷程；已有實際紀錄的階段、以及尚未發生的時間不重複列出 */
const history = (id, items) => { const L = LOGS[id] ?? [], t = now(); return [...L, ...items.filter(i => !L.length || !L.some(l => l.title === i.title) && i.time <= t).reverse()]; };
const specialText = o => o.special ? o.special : '無';
const periodText = o => o.period ? `${o.period[0]} ～ ${o.period[1].slice(5)}｜${o.hours}` : '—';

/** 依狀態決定頁首按鈕是否顯示 */
const SHOW = {
  'violation-detail': { '升級為停工': /待確認|待改善|逾期/, '退回重新改善': /待確認/, '確認改善完成': /待確認/ }, 'stop-detail': { '退回': /待審核復工/, '核准復工': /待審核復工/ },
  'completion-detail': { '退回申報': /待排定|已排定|待驗收/, '排定驗收': /待排定|已排定|待驗收|退回改善/ }, 'deposit-detail': { '儲存草稿': /待結算/, '送出結算': /待結算/ }, 'close-detail': { '結案': /待結案/ }, 'review-detail': { '送出': /審核中/ },
  'registration-detail': { '核准': /待審核/, '退回': /待審核/ }, 'registration-tenant': { '核准': /待審核/, '退回': /待審核/ },
};
function guard(page, el, status) { for (const [t, re] of Object.entries(SHOW[page] ?? {})) $$(`.card-head [data-action="${t}"]`, el).forEach(b => b.hidden = !re.test(status)); }

const DETAIL = {
  'application-record'(id, el) {
    const o = order(id), sample = id === SAMPLE['application-record'] && !LOGS[id];
    $('h1', el).textContent = '施工申請紀錄';
    if (!sample) {
      fill(section(el, '申請資訊'), { '施工單編號': o.id, '狀態': { tag: o.status }, '申請單位': `${o.unit}｜${o.place}`, '發包情境': o.self ? '物業自行發包' : '租戶發包', '施工類型': o.type, '施工位置': o.place, '施工期間': periodText(o), '承攬商': o.contractor, '特殊作業': specialText(o), '保證金': o.deposit ? `NT$ ${o.deposit.toLocaleString()}${/草稿|待租戶|審核中|待補件/.test(o.status) ? '（待繳）' : '（已繳）'}` : '免收（物業自行發包）', '申請時間': orderTimeline(o)[0].time });
      $('.timeline', el).innerHTML = tl(history(id, orderTimeline(o)));
    }
    const next = { '草稿': '繼續編輯', '審核中': '審核', '待補件': '補件', '施工中': '展延工期', '待驗收': '驗收' }[o.status];
    if (next) $('h1', el).parentElement.after(Object.assign(make('button', { type: 'button', className: 'btn btn--outlined btn--superior' }, next), { onclick: () => orderAction(next, id) }));
  },
  'review-detail'(id, el) {
    const o = order(id); guard('review-detail', el, o.status); $$('[data-return-fields]', el).forEach(f => f.closest('section, .col:not([data-return-fields])').hidden = o.status !== '審核中');
    if (id === SAMPLE['review-detail'] && !LOGS[id]) return;
    fill(section(el, '申請資訊'), { '施工單編號': o.id, '狀態': { tag: o.status }, '發包單位': `${o.unit}｜${o.place}`, '發包情境': o.self ? '物業自行發包' : '租戶發包', '租戶確認': o.self ? null : `${who.host(o)}${o.confirmed ?? orderTimeline(o)[2]?.time ?? ''}`, '施工類型': o.type, '施工位置': o.place, '施工期間': periodText(o), '承攬商': `${o.contractor}（申請人）`, '特殊作業': specialText(o), '保證金': o.deposit ? `NT$ ${o.deposit.toLocaleString()}（待繳）` : '免收（物業自行發包）', '申請時間': orderTimeline(o)[1]?.time ?? '—' });
    const end = o.period?.[1] ?? '2026-12-31', r = rng(id), ins = fmtDash(addDays(parseDay(end), 60 + Math.floor(r() * 240)));
    bodyRows(section(el, '資格與人員效期'), [['承攬商資格文件', `${o.contractor}（5 份）`, `最近到期 ${ins}`, { tag: '有效' }], ['作業負責人證照', `${o.special ? o.special.split('、')[0].replace(/作業$/, '') + '作業主管' : '工地主任'} ${contactOf(o.contractor)}`, '2028-06-30', { tag: '涵蓋施工期間' }], ['入場人員', `${o.people} 人（勞保、訓練、證照）`, `均晚於 ${end}`, { tag: '有效' }]], '資格與人員效期');
    $('.timeline', el).innerHTML = tl(history(id, orderTimeline(o)));
  },
  'supplement'(id, el) {
    const o = order(id), due = fmtDash(addDays(parseDay(o.period?.[0]) ?? new Date(), -2)); heading(el, `補件｜${o.id}`);
    if (id === SAMPLE.supplement) return;
    const t = orderTimeline(o); fill(section(el, '退回補件說明'), { '退回時間': t.at(-1).time, '補件期限': `${due}（逾期未補件將自動退件）` });
    fill(section(el, '申請資訊'), { '申請單位': `${o.unit}｜${o.place}`, '發包情境': o.self ? '物業自行發包' : '租戶發包', '施工類型': o.type, '施工位置': o.place, '施工期間': periodText(o), '承攬商': o.contractor, '特殊作業': specialText(o) });
    $$('.file__name', el).forEach(f => f.textContent = f.textContent.replace('永豐營造', o.contractor).replace('B棟3F', o.place.replace(' ', '')));
    $('.timeline', el).innerHTML = tl(history(id, t));
  },
  'inspection-detail'(id, el) {
    const x = INSPECTIONS.find(i => i.id === id), o = order(x.order), sample = id === SAMPLE['inspection-detail']; heading(el, `巡查紀錄｜${id}`); if (sample) return;
    const [ok, all] = x.score.match(/\d+/g).map(Number), list = CHECKS[/動火/.test(x.type) ? '動火' : /高架/.test(x.type) ? '高架' : /局限/.test(x.type) ? '局限' : '一般'].slice(0, all), spot = x.place;
    fill(section(el, '巡查資訊'), { '施工單': `${o.id}｜${o.contractor}`, '施工單狀態': { tag: o.status }, '巡查類型': `${x.type}（${x.source ?? '系統排程'}）`, '位置': x.place, '巡查人員': `${x.by}（物業安衛）`, '巡查時間': y26(x.time), '檢查結果': `${ok} / ${all} 項符合`, '衍生違規': x.violation === '—' ? '無' : `${x.violation} ${VIOLATIONS.find(v => v.id === x.violation)?.type ?? ''}` });
    checkItems(section(el, '檢查項目'), list, all - ok, x.note ?? VIOLATIONS.find(v => v.id === x.violation)?.type); pins(el, spot, all - ok > 0); signs(el, y26(x.time));
  },
  'acceptance-detail'(id, el) {
    const x = ACCEPTANCES.find(i => i.id === id), o = x && order(x.order); heading(el, `驗收紀錄｜${id}`); if (!x || id === SAMPLE['acceptance-detail']) return;
    const [ok, all] = x.score.match(/\d+/g).map(Number);
    fill(section(el, '驗收資訊'), { '施工單': `${o.id}｜${o.contractor}｜${x.place}`, '施工單狀態': { tag: x.result === '通過' ? o.status : '退回改善' }, '驗收類型': `完工驗收（${o.type}完工驗收表）`, '驗收人員': `${x.by}（物業承辦）`, '承攬商會同': `${x.with_}（${o.contractor}）`, '驗收時間': y26(x.time), '結果': `${ok} / ${all} 項合格｜${x.result}`, '改善期限': x.result === '通過' ? null : `${fmtDash(addDays(parseDay(y26(x.time)), 3))} 17:00（改善後重新申報）` });
    checkItems(section(el, '驗收項目'), CHECKS['驗收'].slice(0, all), all - ok, x.note ?? '公共走道牆面刮傷，需由承攬商修復。'); pins(el, x.place, all - ok > 0); signs(el, y26(x.time));
  },
  'violation-detail'(id, el) {
    const v = byId(VIOLATIONS, id), o = order(v.order); heading(el, `違規紀錄｜${id}`, v.status); guard('violation-detail', el, v.status);
    if (id === SAMPLE['violation-detail'] && !LOGS[id]) return;
    const src = INSPECTIONS.find(i => i.violation === id), due = v.due === '—' ? '立即改善' : `${y26(v.due)} 17:00`, act = v.level === '重大' ? '立即停工' : v.level === '輕微' ? '書面警告' : '限期改善', hasReport = /待確認|已結案/.test(v.status), t0 = y26(v.time);
    fill(section(el, '違規內容'), { '施工單': `${o.id}｜${o.contractor}｜${o.place}`, '來源巡查': src ? `${src.id}（${src.type}）` : '現場查核', '違規類型': v.type, '違規等級': `${v.level}｜記 ${v.points} 點`, '發生時間': `${t0}｜${v.place ?? o.place}`, '違規說明': v.note ?? violationNote(v.type), '處置': `${act}｜期限 ${due}`, '開立人': v.by ?? '李安全（物業安衛）' });
    const rep = section(el, '改善回報（承攬商）'), t1 = at(addDays(parseDay(t0), 1), '15:30');
    if (hasReport) fill(rep, { '回報人': `${contactOf(o.contractor)}（${o.contractor}）`, '回報時間': t1, '改善說明': `已完成「${v.type}」改善，並對作業人員重新教育（附簽到表）` }); else rep.innerHTML = '<h2 class="section-title">改善回報（承攬商）</h2><p class="c-text-tertiary">承攬商尚未回報改善。</p>';
    const items = [{ title: '待改善', time: t0, who: '李安全（物業安衛）', desc: `開立違規，${act}` }]; if (hasReport) items.push({ title: '待確認', time: t1, who: who.vendor(o), desc: '提交改善回報' }); if (v.status === '已結案' && !LOGS[id]) items.push({ title: '已結案', time: at(addDays(parseDay(t0), 2), '10:10'), who: '李安全（物業安衛）', desc: '複查確認改善完成' }); if (/逾期/.test(v.status)) items.push({ title: '逾期未改善', time: at(addDays(parseDay(t0), 2), '00:00'), who: '系統', desc: '超過改善期限，已通知承攬商負責人' });
    $('.timeline', el).innerHTML = tl(history(id, items));
  },
  'stop-detail'(id, el) {
    const s = byId(STOPS, id), o = order(s.order); heading(el, `停工單｜${id}`, s.status); guard('stop-detail', el, s.status);
    if (id === SAMPLE['stop-detail'] && !LOGS[id]) return;
    const v = VIOLATIONS.find(x => s.reason.includes(x.id)), t0 = y26(s.time), rep = section(el, '復工申請（承攬商）'), t1 = at(addDays(parseDay(t0), 1), '16:20');
    fill(section(el, '停工資訊'), { '施工單': `${o.id}｜${o.contractor}｜${s.place}`, '關聯違規': v ? `${v.id} ${v.type}（${v.level}｜記 ${v.points} 點）` : '—', '停工原因': s.reason.replace(/（VI.*/, ''), '停工範圍': s.scope ?? '全部作業', '停工時間': t0, '門禁': s.status === '已復工' ? '已恢復進場權限' : `已暫停 ${o.people} 人之進場權限`, '開立人': `${s.by}（物業安衛）` });
    const done = /待審核|已復工/.test(s.status) || LOGS[id];
    if (done) fill(rep, { '申請人': `${contactOf(o.contractor)}（${o.contractor}）`, '申請時間': t1, '改善說明': '缺失已改善完成，並完成全員再教育' }); else rep.innerHTML = '<h2 class="section-title">復工申請（承攬商）</h2><p class="c-text-tertiary">承攬商尚未提出復工申請。</p>';
    const items = [{ title: '停工中', time: t0, who: `${s.by}（物業安衛）`, desc: '開立停工單，暫停門禁權限' }]; if (done) items.push({ title: '待審核復工', time: t1, who: who.vendor(o), desc: '提交復工申請' }); if (s.status === '已復工' && !LOGS[id]) items.push({ title: '已復工', time: at(addDays(parseDay(t0), 2), '09:00'), who: '張經理（物業主管）', desc: '核准復工，恢復進場權限' });
    $('.timeline', el).innerHTML = tl(history(id, items));
  },
  'completion-detail'(id, el) {
    const o = order(id), q = COMPLETIONS.find(x => x.order === id) ?? { time: `${o.period[1].slice(5)} 17:10`, status: '待排定' }, st = q.status === '待排定' ? '待排定驗收' : q.status; heading(el, `完工申報｜${id}`, st); guard('completion-detail', el, q.status);
    const head = $('.card-head .row', el); if (/驗收中|待驗收|已排定/.test(q.status)) head.append(Object.assign(make('button', { type: 'button', className: 'btn btn--filled btn--superior' }, '開始驗收'), { onclick: () => startAcceptance(id) }));
    if (/已排定|待驗收/.test(q.status)) { const b = $('[data-action="排定驗收"]', head); b.className = 'btn btn--outlined btn--subordinate'; b.textContent = '更改驗收時間'; }
    if (id === SAMPLE['completion-detail'] && !LOGS[id]) return;
    const t = y26(q.time);
    fill(section(el, '申報內容'), { '施工單': `${o.id}｜${o.unit}｜${o.place}`, '承攬商': o.contractor, '申報人': `${contactOf(o.contractor)}（現場負責人）`, '申報時間': t, '實際完工日': t.slice(0, 10), '完成項目': `${o.name}全部完成`, '申報前檢查': VIOLATIONS.some(v => v.order === id && v.status !== '已結案') ? '有未結案違規' : '無未結案違規｜無停工紀錄' });
    fill(section(el, '竣工照片與文件'), { '竣工圖': `${o.place.replace(' ', '')}_竣工圖.pdf`, '保固書': `${o.contractor}_保固書_1年.pdf`, '檢測報告': '完工檢測報告.pdf' });
    const items = [{ title: '施工中', time: at(o.period[0], '08:05'), who: '系統', desc: '首日進場查核完成' }, { title: '待排定驗收', time: t, who: who.vendor(o), desc: '提交完工申報' }]; if (q.check && q.check !== '—' && !LOGS[id]) items.push({ title: '已排定驗收', time: t, who: ME, desc: `驗收時間 ${y26(q.check)}，驗收人員 ${q.by}` });
    $('.timeline', el).innerHTML = tl(history(id, items));
  },
  'deposit-detail'(id, el) {
    const o = order(id), d = byId(DEPOSITS, id) ?? { amount: 'NT$20,000', fine: 'NT$0', damage: 'NT$0', refund: 'NT$20,000', status: '待結算' }; heading(el, `保證金結算｜${id}`, d.status); guard('deposit-detail', el, d.status);
    if (id === SAMPLE['deposit-detail'] && !LOGS[id]) return; if (id !== SAMPLE['deposit-detail']) {
      const v = VIOLATIONS.find(x => x.order === id), e = parseDay(o.period[1]);
      fill(section(el, '結算明細'), { '收取保證金': `${d.amount}（${fmtDash(addDays(parseDay(o.period[0]), -3))} 匯入）`, '違規扣款': d.fine === 'NT$0' ? 'NT$0' : `${d.fine}（${v ? v.id : '違規記點'}）`, '損壞賠償': d.damage, '其他費用': 'NT$0', '應退金額': d.refund });
      fill(section(el, '退款資訊與損壞照片'), { '退款帳戶': `${o.contractor}｜台北富邦 012-****-${1000 + hash(o.contractor) % 9000}`, '預計退款日': fmtDash(addDays(e, 10)) }); $$('.photo', el).forEach(p => p.parentElement.hidden = d.damage === 'NT$0');
      $('.timeline', el).innerHTML = tl(history(id, [{ title: '驗收通過', time: at(addDays(e, 2), '10:45'), who: `林益凡／${contactOf(o.contractor)}`, desc: '雙方簽名完成驗收' }, { title: '待結算', time: at(addDays(e, 2), '11:10'), who: '系統', desc: '驗收通過，進入保證金結算' }, ...(d.status === '已結算' && !LOGS[id] ? [{ title: '已結算', time: at(addDays(e, 4), '15:20'), who: '張經理（物業主管）', desc: '核准保證金結算' }] : [])]));
    } else $('.timeline', el).insertAdjacentHTML('afterbegin', tl(LOGS[id]));
  },
  'close-detail'(id, el) {
    const o = order(id), k = byId(CLOSINGS, id) ?? { status: '待結案', refund: byId(DEPOSITS, id)?.refund ?? 'NT$44,500' }; heading(el, `結案｜${id}`, k.status); guard('close-detail', el, k.status);
    if (id === SAMPLE['close-detail']) { if (LOGS[id]) $('.timeline', el).insertAdjacentHTML('afterbegin', tl(LOGS[id].filter(x => /結案/.test(x.title)))); return; }
    const e = parseDay(o.period[1]), vs = VIOLATIONS.filter(v => v.order === id);
    fill(section(el, '結案前檢查'), { '完工驗收': '✓ 通過（雙方已簽名）', '違規紀錄': vs.length ? `✓ ${vs.length} 筆，皆已結案` : '✓ 無違規', '保證金結算': `✓ 已結算，退還 ${k.refund}`, '門禁權限': k.status === '已結案' ? `已撤銷 ${o.people} 名人員之進場權限` : `結案後自動撤銷 ${o.people} 名人員之進場權限` });
    fill(section(el, '施工單摘要'), { '申請單位': `${o.unit}｜${o.place}`, '承攬商': o.contractor, '施工期間': `${o.period[0]} ～ ${o.period[1].slice(5)}`, '違規記點': `${vs.reduce((s, v) => s + +v.points, 0)} 點` });
    $('.timeline', el).innerHTML = tl(history(id, [{ title: '施工中', time: at(o.period[0], '08:05'), who: '系統', desc: '首日進場查核完成' }, { title: '驗收通過', time: at(addDays(e, 2), '10:45'), who: `林益凡／${contactOf(o.contractor)}`, desc: '雙方簽名完成驗收' }, { title: '已結算', time: at(addDays(e, 4), '15:20'), who: '張經理（物業主管）', desc: '核准保證金結算' }, ...(k.time && !LOGS[id] ? [{ title: '已結案', time: y26(k.time), who: ME, desc: '施工單結案' }] : [])]));
  },
  'registration-detail'(id, el) { registration(id, el, 'registration-detail'); },
  'registration-tenant'(id, el) { registration(id, el, 'registration-tenant'); },
  'contractor-info': (id, el) => contractorPage(id, el, 'info'), 'contractor-suspended': (id, el) => contractorPage(id, el, 'info'), 'contractor-roster': (id, el) => contractorPage(id, el, 'roster'), 'contractor-works': (id, el) => contractorPage(id, el, 'works'), 'contractor-violations': (id, el) => contractorPage(id, el, 'violations'),
  'tenant-detail'(id, el) {
    const t = byId(TENANTS, id), list = ORDERS.filter(o => t.short.startsWith(o.unit)).slice(0, 8), vendors = [...new Set(list.map(o => o.contractor))].slice(0, +t.partners || 3), off = t.status === '停用';
    const dl = rows => `<div class="col py-8 pl-20 bg-surface-background r-8"><dl class="dl">${rows.map(([k, v]) => `<div class="dl__row dl__row--lined"><dt>${k}</dt><dd>${v?.tag ? tagHtml(v.tag) : esc(v)}</dd></div>`).join('')}</dl></div>`;
    const card = (h, b) => `<section class="col gap-16 p-24 bg-surface-primary r-12"><h2 class="section-title">${h}</h2>${b}</section>`;
    el.innerHTML = `<div class="content"><header class="card-head card-head--fixed col p-24 bb bc-border-tertiary"><div class="row gap-8 ai-c" style="min-height:68px"><button type="button" class="icon-btn" data-back aria-label="返回"><svg class="icon"><use href="#i-arrow-left-line"/></svg></button><div class="row gap-12 ai-c flex-1"><h1 class="text-24 fw-700 lh-32">${esc(t.name)}</h1>${tagHtml(t.status)}</div><button type="button" class="btn ${off ? 'btn--outlined btn--superior' : 'btn--text btn--danger'}" data-tenant-toggle>${off ? '啟用帳號' : '停用帳號'}</button><button type="button" class="btn btn--outlined btn--subordinate" data-tenant-edit>編輯承租位置</button></div></header><section class="card-body col bg-surface-primary">
      <section class="col gap-16 p-24"><h2 class="section-title">租戶資料</h2>${dl([['租戶名稱', t.name], ['統一編號', t.tax ?? String(10000000 + hash(t.name) % 89999999)], ['聯絡人', t.contact], ['聯絡電話', t.phone], ['聯絡人信箱', `contact@${t.code.toLowerCase()}.example.com`], ['核准日期', `${t.date}（核准人：張經理）`]])}</section></section>
      ${card('承租位置與租約', dl([['承租位置', t.place], ['租約期間', `${t.date} ～ ${+t.date.slice(0, 4) + 3}${t.date.slice(4)}`], ['進行中工程', `${t.works} 件`], ['帳號狀態', { tag: t.status }]]))}
      ${card('施工申請', list.length ? `<div class="table-scroll"><table class="table" style="min-width:900px"><thead><tr>${['施工單', '工程名稱', '承攬商', '施工位置', '施工期間', '狀態'].map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${list.map(o => `<tr data-order="${o.id}"><td>${o.id}</td><td>${esc(o.name)}</td><td>${esc(o.contractor)}</td><td>${esc(o.place)}</td><td>${o.period ? `${o.period[0]} ~ ${o.period[1].slice(5)}` : '—'}</td><td>${tagHtml(o.status)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="c-text-tertiary">目前沒有施工申請。</p>')}
      ${card('合作承攬商', vendors.length ? dl(vendors.map(v => [v, `${contactOf(v)}｜${list.filter(o => o.contractor === v).length} 件工程`])) : '<p class="c-text-tertiary">尚無合作承攬商。</p>')}</div>`;
  },
};
/** 檢查不符合時的現場描述 */
const CHECK_NOTES = { '高處作業人員確實佩掛安全帶': '窗邊 1 名人員於 2.5 公尺高處作業，安全帶未勾掛安全母索，已當場制止。', '備有滅火器 2 具以上': '現場僅見 1 具 10 型乾粉滅火器，且壓力指針低於綠色區間。', '火警監視人員在場': '監火人員離開現場約 10 分鐘，返回後已重新告知職責。', '開口與邊緣設置護欄': '管道間開口 60 × 80 公分未加蓋，僅以三角錐警示。', '施工區域圍籬與警示標示': '走道側圍籬缺 1 片，未張貼施工告示。', '人員配戴安全帽與防護具': '2 名搬運人員未戴安全帽。', '逃生通道淨空': '矽酸鈣板 12 片暫放於安全梯口，占用寬度約 70 公分。', '臨時用電設置漏電斷路器': '延長線直接插接牆插，未經漏電斷路器。', '材料堆放未占用通道': '電線捲與工具箱堆放於走道，淨寬不足 120 公分。', '天花板與牆面復原': '東側會議室天花板 1 片板材邊角破損，牆面批土未打磨。', '公共區域無損壞': '貨梯內壁有 1 處約 15 公分刮痕。', '廢棄物已清運': '卸貨區仍留有 3 袋裝修廢料。' };
const CHECKS = {
  '動火': ['動火許可證張貼於作業現場', '作業區 10 公尺內可燃物已移除或覆蓋', '備有滅火器 2 具以上', '火警監視人員在場', '高處作業人員確實佩掛安全帶', '電焊機接地與漏電斷路器正常', '施工區域圍籬與警示標示', '人員配戴安全帽與防護具', '逃生通道淨空', '作業結束後 30 分鐘火源監看'],
  '高架': ['高架作業許可證張貼於現場', '施工架檢查合格標示', '開口與邊緣設置護欄', '安全母索與安全帶確實使用', '人員配戴安全帽與防護具', '下方管制區圍籬', '工具防墜措施', '逃生通道淨空'],
  '局限': ['局限空間作業許可證張貼', '入場前氣體濃度測定', '持續通風設備運轉', '外部監視人員在場', '救援設備備妥', '人員進出登記確實', '照明充足', '逃生通道淨空'],
  '一般': ['人員配戴識別證', '人員配戴安全帽與防護具', '施工區域圍籬與警示標示', '材料堆放未占用通道', '臨時用電設置漏電斷路器', '消防設備未被遮蔽', '施工時段符合規定', '廢棄物每日清運'],
  '驗收': ['施工區域清潔完成', '天花板與牆面復原', '消防設備恢復', '機電設備恢復運作', '公共區域無損壞', '廢棄物已清運', '竣工文件齊全', '門禁卡與鑰匙已繳回'],
};
/** 重繪檢查項目，bad 為不符合項數 */
function checkItems(sec, list, bad, note) {
  if (!sec) return; const start = Math.max(0, Math.min(4, list.length - bad));
  sec.innerHTML = $('h2', sec).outerHTML + list.map((t, i) => { const ng = i >= start && i < start + bad; return `<div class="item col gap-8 pb-12 bb" style="border-color:#ededf2"><div class="row gap-8 ai-c"><p class="text-12 fw-600 lh-16 flex-1">${esc(t)}</p>${tagHtml(ng ? '不符合' : '符合')}</div>${ng ? `<p class="text-12 lh-16 c-text-secondary">${esc(note ?? CHECK_NOTES[t] ?? '現場未落實，已請工地主任於當日改善並回報。')}</p><div class="row gap-8"><span class="photo"></span><span class="photo"></span></div>` : ''}</div>`; }).join('');
}
function pins(el, place, bad) { const f = place.split(' ')[1]?.split('-')[0] ?? ''; $$('.pin span', el).forEach((s, i) => s.textContent = [`${place}`, `${f} 施工區`, `${f} 東走廊`, `${f} 樓梯間`, `${f} 電梯廳`][i] ?? s.textContent); $$('.pin', el)[0]?.classList.toggle('pin--bad', bad); const s = $('.select__value', el); if (s) s.textContent = `${place.split(' ')[0]} ${f}`; }
function signs(el, t) { $$('span, p', el).filter(s => /簽署$|｜12-15 14:3/.test(s.textContent)).forEach(s => s.textContent = s.textContent.replace(/(2026-)?12-15 \d\d:\d\d/, t)); }

function registration(id, el, page) {
  const x = byId(REGISTRATIONS, id), sample = id === SAMPLE[page]; heading(el, `註冊審核｜${x.name}`, x.status); guard(page, el, x.status);
  const map = { '帳號類型': x.kind, '公司全稱': x.name, '統一編號': x.tax, '發票抬頭': x.name, '公司負責人': x.kind === '租戶' ? x.contact : company(x.name).owner, '服務項目': x.service, '申請承租位置': x.service, '業務聯絡人': x.contact, '聯絡人': x.contact, '聯絡人手機': x.mobile, '帳戶電子信箱': company(x.name).mail, '聯絡人信箱': company(x.name).mail.replace('service', 'contact'), '公司電話': `02-2${100 + hash(x.name) % 899}-${1000 + hash(x.tax) % 8999}`, '申請時間': x.time };
  if (!sample) { fill(section(el, '公司基本資料'), map); fill(section(el, '承租文件'), { '租賃契約': `租賃契約_${x.service.replace(' ', '')}.pdf` }); }
  const items = [{ title: '待審核', time: x.time, who: `${x.contact}（${short(x.name)}）`, desc: '送出註冊申請' }]; if (x.status !== '待審核' && !LOGS[id]) items.push({ title: x.status, time: at(addDays(parseDay(x.time), 1), '10:30'), who: '張經理（物業主管）', desc: x.status === '已核准' ? '資格文件齊全，核准註冊' : '責任保險已過期，請更新後重新送出' });
  if (!sample || LOGS[id]) $('.timeline', el).innerHTML = tl(history(id, items));
}

/* ===== 承攬商詳情 ===== */
function contractorPage(id, el, tab) {
  const c = byId(CONTRACTORS, id), sample = id === 'C02', r = rng(c.name), base = c.status === '停權' ? 'contractor-suspended' : 'contractor-info'; heading(el, c.name, c.status);
  const mine = ORDERS.filter(o => c.short.startsWith(o.contractor)), live = mine.filter(o => /施工中|停工|進場|驗收/.test(o.status)), vs = VIOLATIONS.filter(v => c.short.startsWith(v.contractor));
  $$('.tabs .tab', el).forEach(a => { const k = a.getAttribute('href').slice(1).split('--')[0]; a.href = `#${/info/.test(k) ? base : k}--${id}`; });
  const al = $('.alert', el);
  if (al && !sample) { if (c.status === '停權') { al.className = 'alert alert--error'; al.innerHTML = `<svg class="icon c-status-error"><use href="#i-close-circle-fill"/></svg><div><strong>已停權${c.until ? `（${c.until}）` : ''}</strong><span>停權期間無法送出新的施工申請，租戶也無法選擇此承攬商；可提前手動恢復。</span></div>`; } else if (c.status === '資格不符') al.innerHTML = `<svg class="icon c-status-warning"><use href="#i-error"/></svg><div><strong>資格文件已過期</strong><span>責任保險已於 2026-11-30 到期，系統自動暫停承攬資格，更新並確認後恢復。</span></div>`; else if (c.docs === '即將到期') al.innerHTML = `<svg class="icon c-status-warning"><use href="#i-error"/></svg><div><strong>資格文件即將到期</strong><span>公共意外責任險將於 2026-12-31 到期，已通知承攬商更新。</span></div>`; else if (c.points < 10) al.remove(); else $('span', al).textContent = `12 個月內累計 ${c.points} 點，已達 10 點暫停受理門檻，暫停受理新的施工申請。`; }
  if (tab === 'info') {
    fill(section(el, '承攬資格'), { '可施工地點': c.place, ...(sample ? {} : { '承攬狀態': c.status, '資格文件': c.docs === '有效' ? '全部有效' : c.docs, '累計記點': `${c.points} 點（12 個月內，暫停受理門檻 10 點）`, '進行中工程': live.length ? `${live.length} 件（${live[0].id}${live[0].status === '停工' ? '，停工中' : ''}）` : '無', '核准日期': `${c.date ?? '2025-0' + (1 + hash(c.name) % 9) + '-1' + hash(c.short) % 9}（核准人：張經理）` }) });
    if (!sample) fill(section(el, '公司基本資料'), { '帳戶電子信箱': company(c.name).mail, '公司全稱': c.name, '統一編號': company(c.name).tax, '發票抬頭': c.name, '公司負責人': company(c.name).owner, '公司電話': `02-2${100 + hash(c.name) % 899}-${1000 + hash(c.short) % 8999}`, '服務項目': c.service, '業務聯絡人': c.contact, '聯絡人手機': `09${10 + hash(c.contact) % 89}-${100 + hash(c.name) % 899}-${100 + hash(c.short) % 899}`, '聯絡人信箱': company(c.name).mail.replace('service', 'contact') });
    if (!sample) $$('tbody tr', section(el, '資格文件')).forEach((tr, i) => { if (i === 2) { tr.cells[2].textContent = c.docs === '已過期' ? '2026-11-30' : c.docs === '即將到期' ? '2026-12-31' : '2027-08-31'; tr.cells[3].innerHTML = tagHtml(c.docs); } });
    const t = $('.timeline', el); if (!sample) t.innerHTML = tl(history(id, [{ title: '核准註冊', time: at(c.date ?? '2025-04-10', '09:30'), who: '張經理（物業主管）', desc: `核准可施工地點 ${c.place}` }, ...(c.status === '停權' && !LOGS[id] ? [{ title: '停權', time: '2026-12-14 16:40', who: ME, desc: `12 個月累計 ${c.points} 點` }] : []), ...(c.status === '資格不符' ? [{ title: '自動暫停承攬資格', time: '2026-12-16 09:00', who: '系統', desc: '責任保險已過期' }] : [])])); else if (LOGS[id]) t.insertAdjacentHTML('afterbegin', tl(LOGS[id]));
  }
  if (tab === 'roster') rosterTable(el, c, '人員');
  if (tab === 'works' && !sample) { const st = tables.get(el); st.rows = mine.slice(0, 24).map(o => makeRow(st, orderCells(st, 'contractor-works', o))); st.page = 1; drawTable(st); }
  if (tab === 'violations' && !sample) {
    fill(section(el, '記點摘要'), { '累計記點': `${c.points} 點（近 12 個月）`, '暫停受理門檻': `10 點（${c.points >= 10 ? '已達' : '未達'}）｜停權 15 點`, '違規次數': `${vs.length} 次（重大 ${vs.filter(v => v.level === '重大').length}、一般 ${vs.filter(v => v.level === '一般').length}、輕微 ${vs.filter(v => v.level === '輕微').length}）`, '停工次數': `${STOPS.filter(s => c.short.startsWith(s.contractor)).length} 次` });
    const st = tables.get(el); st.rows = vs.map(v => makeRow(st, byHead(st, { '違規編號': v.id, '發生時間': y26(v.time).slice(0, 10), '施工單': v.order, '違規類型': v.type, '等級': { tag: v.level }, '記點': v.points, '狀態': { tag: v.status } }))); st.empty = '違規紀錄'; drawTable(st);
  }
}
/** 名冊：人員／車輛／機具三種表格 */
const ROSTER = {};
function rosterData(c) {
  if (ROSTER[c.code]) return ROSTER[c.code]; const r = rng('roster' + c.code), n = c.code === 'C02' ? 0 : 5 + Math.floor(r() * 5), cars = 2, machines = 1;
  return ROSTER[c.code] = {
    '人員': Array.from({ length: n }, (_, i) => { const bad = r() < .1; return [i ? NAMES[(hash(c.name) + i * 3) % 30] : c.contact, i ? pick(r, TRADES.slice(1)) : '工地主任', `${pick(r, [...'ABFHKN'])}${1 + (i % 2)}${1000 + Math.floor(r() * 8999)}****`, '2027-01-31', { tag: bad ? '未完成' : '已完成' }, pick(r, ['—', '電焊技術士（2028-06-30 到期）', '高空工作車操作（2027-09-30 到期）']), { tag: bad ? '不可入場' : '可入場' }]; }),
    '車輛': Array.from({ length: cars }, (_, i) => [vehicle(r), ['小貨車', '吊卡車'][i], ['三菱 Canter', 'HINO 300'][i], `2027-0${3 + i}-31`, `2027-0${5 + i}-31`, NAMES[(hash(c.short) + i) % 30], { tag: '可入場' }]),
    '機具': Array.from({ length: machines }, () => [`EX-${100 + hash(c.short) % 899}`, '挖掘機', '小松 PC30', '2027-01-15', '2027-04-30', NAMES[hash(c.code) % 30], { tag: '可入場' }]),
  };
}
const ROSTER_HEAD = { '車輛': ['車牌號碼', '車輛類型', '廠牌型號', '保險有效至', '檢驗有效至', '駕駛', '入場資格'], '機具': ['設備編號', '機具種類', '廠牌型號', '合格證有效至', '保險有效至', '操作人員', '入場資格'] };
function rosterTable(el, c, kind) {
  const st = tables.get(el), d = rosterData(c); st.people ??= { rows: st.rows, heads: st.heads };
  const own = kind === '人員' && c.code === 'C02', heads = kind === '人員' ? st.people.heads : [...ROSTER_HEAD[kind], '檢視'];
  $$('thead th', st.table).forEach((h, i) => { if (i < heads.length - 1) h.textContent = heads[i]; }); st.heads = heads; st.kind = kind; st.page = 1; st.filters = {};
  st.rows = own ? st.people.rows : d[kind].map(x => makeRow(st, [...x, undefined])); st.empty = kind; $$('.toolbar .select', el).forEach(b => { b.hidden = kind !== '人員'; setSelect(b, b.dataset.select); });
  const n = { '人員': c.code === 'C02' ? 6 : d['人員'].length, '車輛': d['車輛'].length, '機具': d['機具'].length }; $$('.segmented__item', el).forEach(b => { const k = b.textContent.slice(0, 2); b.textContent = `${k} ${n[k]}`; }); drawTable(st);
}

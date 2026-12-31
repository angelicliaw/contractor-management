/* 承攬商端：詳情與表單頁、流程動作、與物業端的狀態同步 */
const isMine = id => id in V_VIEW, vOrder = id => { const o = order(id); return o && { ...o, ...V_VIEW[id] }; };
const vNotice = id => V_NOTICES.find(x => x.id === id), vClosing = id => V_CLOSINGS.find(x => x.order === id);
const unitText = o => o.unit === '物業管理中心' ? '物業自行發包' : o.unit;
const dash = p => p ? `${p[0].slice(5)} ～ ${p[1].slice(5)}` : '—';
Object.assign(SAMPLE, { 'v-record': 'CW-2026-0128', 'v-record-supplement': 'CW-2026-0130', 'v-record-rejected': 'CW-2026-0130', 'v-record-returned': 'CW-2026-0133', 'v-improve': 'VI-1215-01', 'v-improve-overdue': 'VI-1211-04', 'v-resume': 'ST-1215-02', 'v-completion': 'CW-2026-0128', 'v-recompletion': 'CW-2026-0113', 'v-deposit': 'CW-2026-0104', 'v-person-edit': 'P03', 'v-vehicle-edit': 'V01', 'v-machine-edit': 'M02' });

/** 同一張單依狀態使用不同版面 */
function vendorVariant(id, rec) {
  if (id.startsWith('v-record')) { const s = order(rec)?.status; return s === '待補件' ? 'v-record-supplement' : s === '已退件' ? 'v-record-rejected' : s === '租戶退回' ? 'v-record-returned' : 'v-record'; }
  if (id.startsWith('v-improve')) return vNotice(rec)?.status === '逾期未改善' ? 'v-improve-overdue' : 'v-improve';
  if (/^v-(re)?completion$/.test(id)) return order(rec)?.status === '退回改善' ? 'v-recompletion' : 'v-completion';
  return id;
}
const headButton = (el, text, fn, kind = 'btn--outlined') => $('.card-head .row', el).append(make('button', { type: 'button', className: `btn ${kind} btn--superior`, onclick: fn }, text));
/** 已送出的表單改為唯讀內容 */
function readonlyForm(el, titleRe, title, rows, photos) {
  $$('.card-head .btn', el).forEach(b => b.remove()); $('.card-head .alert', el)?.remove();
  const s = $$('h2', el).find(h => titleRe.test(h.textContent))?.parentElement; if (!s) return;
  s.innerHTML = `<h2 class="section-title">${title}</h2>${Field.dl(rows)}${photos ? '<div class="row gap-8"><span class="photo"></span><span class="photo"></span></div>' : ''}`;
}
const orderInfo = o => ({ '施工單': o.id, '施工單編號': o.id, '狀態': { tag: o.status }, '申請單位': `${o.unit}｜${o.place}`, '發包單位': `${o.unit}｜${o.place}`, '發包情境': o.self ? '物業自行發包' : '租戶發包', '施工類型': o.type, '施工位置': o.place, '施工期間': periodText(o), '承攬商': `${V_SHORT}（本公司）`, '特殊作業': specialText(o), '保證金': o.deposit ? `NT$ ${o.deposit.toLocaleString()}${/草稿|待租戶|審核中|待補件|退回$/.test(o.status) ? '（核准後繳納）' : '（已繳）'}` : '免收（物業自行發包）', '申請時間': orderTimeline(o)[0].time });

Object.assign(DETAIL, {
  'v-record'(id, el) {
    const o = vOrder(id), sample = id === SAMPLE['v-record'] && !LOGS[id];
    if (!sample) { fill(section(el, '申請資訊'), orderInfo(o)); $('.timeline', el).innerHTML = tl(history(id, orderTimeline(o))); }
    const next = { '草稿': ['繼續編輯'], '施工中': ['展延工期', '完工申報'], '退回改善': ['重新申報'], '已結案': ['結算明細'], '停工': V_NOTICES.some(x => x.order === id && x.status === '停工中') ? ['申請復工'] : [] }[o.status] ?? [];
    next.forEach((t, i) => headButton(el, t, () => vendorGo(t, id), i === next.length - 1 && t !== '結算明細' ? 'btn--filled' : 'btn--outlined'));
  },
  'v-record-supplement'(id, el) {
    const o = vOrder(id), L = LOGS[id]?.find(x => x.title === '待補件'); heading(el, id, o.status); headButton(el, '補件', () => vendorGo('補件', id), 'btn--filled');
    if (id === SAMPLE['v-record-supplement'] && !L) return;
    fill(section(el, '退回補件說明'), { '審核人': L?.who ?? '張經理（物業主管）', '退回時間': L?.time ?? '—', '缺漏項目': '保險證明', '退回說明': L?.desc ?? '保險證明已過期，請重新上傳', '補件期限': `${fmtDash(addDays(new Date(), 5))}（逾期未補件將自動退件）` });
    fill(section(el, '申請資訊'), orderInfo(o)); $('.timeline', el).innerHTML = tl(history(id, orderTimeline({ ...o, status: L ? '審核中' : o.status })));
  },
  'v-record-rejected'(id, el) {
    const o = vOrder(id), L = LOGS[id]?.find(x => x.title === '已退件'); heading(el, id, '已退件'); const b = $('[data-action="複製為新申請"]', el); if (b) { delete b.dataset.action; b.onclick = () => vendorGo('複製為新申請', id); }
    if (!L) return;
    fill(section(el, '退件說明'), { '審核人': L.who, '退件時間': L.time, '退件原因': L.desc }); fill(section(el, '申請資訊'), orderInfo(o)); $('.timeline', el).innerHTML = tl(history(id, orderTimeline({ ...o, status: '審核中' })));
  },
  'v-record-returned'(id, el) {
    heading(el, id, '租戶退回'); headButton(el, '修改重送', () => vendorGo('修改重送', id), 'btn--filled');
    if (id === SAMPLE['v-record-returned'] && !LOGS[id]) return; const o = vOrder(id), L = LOGS[id]?.find(x => x.title === '租戶退回');
    if (L) fill(section(el, '租戶退回說明'), { '退回人': L.who, '退回時間': L.time, '退回原因': L.desc, '退回說明': L.note ?? L.desc }); fill(section(el, '申請資訊'), orderInfo(o)); $('.timeline', el).innerHTML = tl(history(id, orderTimeline(o)));
  },
  'v-improve'(id, el) { improve(id, el); }, 'v-improve-overdue'(id, el) { improve(id, el); },
  'v-resume'(id, el) {
    const x = vNotice(id), o = vOrder(x.order); heading(el, `申請復工｜${id}`); const items = [{ title: '停工中', time: x.at, who: x.by, desc: '開立停工單，暫停門禁權限' }];
    if (id !== SAMPLE['v-resume'] || x.report) { fill(section(el, '停工資訊'), { '停工原因': `${x.type.replace(/（.*/, '')}（${x.type.match(/VI-[\d-]+/)?.[0] ?? '現場查核'} ${x.level}｜記 ${x.points} 點）`, '停工範圍': '全部作業', '停工時間': x.time, '開立人': x.by, '門禁': x.status === '已復工' ? '已恢復本施工單人員與車輛進場' : '本施工單人員與車輛暫停進場' }); fill(section(el, '施工單資訊'), orderInfo(o)); $('.timeline', el).innerHTML = tl(history(id, items)); }
    if (x.status !== '停工中') readonlyForm(el, /復工申請/, '復工申請', [['狀態', { tag: x.status }], ['申請人', V_ME], ['申請時間', x.report?.time ?? '—'], ['改善說明', x.report?.note ?? '—'], ['改善證明文件', x.report?.file ?? '改善證明.pdf']], true);
  },
  'v-completion'(id, el) { completion(id, el, false); }, 'v-recompletion'(id, el) { completion(id, el, true); },
  'v-deposit'(id, el) {
    const o = vOrder(id), k = vClosing(id), e = parseDay(o.period[1]), v = V_NOTICES.filter(x => x.order === id && x.kind === '違規' && +x.points); heading(el, `保證金結算｜${id}`); const refund = k?.refund ?? 'NT$44,500', full = `NT$${o.deposit.toLocaleString()}`;
    if (refund !== 'NT$44,500') fill(section(el, '結算明細'), { '收取保證金': full, '違規扣款': v.length ? `−NT$${(v.reduce((s, x) => s + +x.points, 0) * 1000).toLocaleString()}（${v.map(x => x.id).join('、')}）` : 'NT$0', '損壞賠償': 'NT$0', '其他費用': 'NT$0', '應退金額': refund });
    const d = LOGS[id]?.find(x => x.title === '已結算')?.time ?? at(id === 'CW-2026-0104' ? '2026-12-12' : addDays(e, 4), '15:20');
    fill(section(el, '退款資訊'), { '預計退款日': fmtDash(addDays(parseDay(d), 4)), '結算審核': `張經理（物業主管）${d.slice(0, 10)}` });
    $('.timeline', el).innerHTML = tl([{ title: '已結算', time: d, who: '張經理（物業主管）', desc: '核准保證金結算' }, { title: '驗收通過', time: k?.check && k.check !== '—' ? y26(k.check) : at(addDays(e, 2), '10:45'), who: `林益凡／陳志明`, desc: '雙方簽名完成驗收' }]);
  },
  'v-person-edit'(id, el) {
    const p = V_PEOPLE.find(x => x.code === id); heading(el, `編輯人員｜${p.name}`); setBy(el, { '職工別': p.trade, '姓名': p.name, '身分證字號／護照號碼': p.no, '出生日期': p.birth, '手機': p.phone });
    const a = $('.alert', el), tip = p.ins <= '2026-12-31' ? ['勞保即將到期', `勞保／職災保險將於 ${p.ins} 到期，請上傳最新投保證明並更新有效期限。`] : p.train === '未完成' ? ['安全訓練未完成', '完成安全教育訓練並上傳紀錄後，才能加入施工申請。'] : p.certEnd && p.certEnd <= '2027-01-31' ? ['證照即將到期', `${p.cert}證照將於 ${p.certEnd} 到期，請更新證照文件。`] : null;
    if (tip) { $('strong', a).textContent = tip[0]; $('span', a).textContent = tip[1]; } else a.remove();
    const ins = section(el, '勞保與職災保險'); setBy(ins, { '有效期限': p.ins }); if (id === 'P03') return;
    $$('.file__name', el).forEach(f => f.textContent = f.textContent.replace('王建國', p.name)); setBy(el, { '聯絡地址': p.address ?? '新北市板橋區文化路一段 100 號', '緊急聯絡人': p.sos ?? '—', '緊急聯絡人手機': p.sosPhone ?? '—', '血型': p.blood ?? 'O' });
    if (p.train === '未完成') { const f = fieldOf(el, '一般安全衛生教育訓練紀錄'); $('.file', f)?.replaceWith(uploadButton()); const pr = f.nextElementSibling; if (pr) $$('.range', pr).forEach(r => setRange(r, '')); $$('input', pr).forEach(i => i.value = ''); }
    if (p.cert) { const f = fieldOf(el, '特殊作業證照（選填）'); $('.file', f)?.replaceWith(fileRow(`${p.cert}_${p.name}.pdf`)); const r = $$('.range', f.nextElementSibling); if (r.length) { setRange(r[0], fmtDot(addDays(parseDay(p.certEnd), -1095))); setRange(r.at(-1), p.certEnd.replaceAll('-', '.')); } }
  },
  'v-vehicle-edit'(id, el) { const x = V_VEHICLES.find(v => v.code === id); heading(el, `編輯車輛｜${x.name}`); setBy(el, { '車牌號碼': x.name, '車輛類型': x.kind, '廠牌型號': x.model, '車輛總重（噸）': x.ton }); equip(el, x, 'ABC-1234'); },
  'v-machine-edit'(id, el) { const x = V_MACHINES.find(v => v.code === id); heading(el, `編輯重型機具｜${x.name}`); setBy(el, { '設備編號': x.name, '機具種類': x.kind, '廠牌型號': x.model, '出廠年份': x.year }); equip(el, x, 'EXC-0105'); },
});
/** 依欄位名稱填值 */
function setBy(root, map) { for (const [l, v] of Object.entries(map)) { const f = root && fieldOf(root, l); if (!f) continue; const s = $('.select', f), r = $('.range', f), i = $('.control input, .control textarea', f); if (s) setSelect(s, v); else if (r) setRange(r, v ? v.replaceAll('-', '.') : '', r.dataset.end); else if (i) i.value = v; } }
function equip(el, x, old) {
  $$('.file__name', el).forEach(f => f.textContent = f.textContent.replace(old, x.name)); const s = section(el, '檢验文件') ?? section(el, '檢驗文件'), r = $$('.range', s).slice(0, 2), e = parseDay(x.end); setRange(r[0], fmtDot(addDays(e, -365))); setRange(r[1], fmtDot(e));
  if (x.state !== '可入場') { const a = make('div', { className: `alert alert--stack alert--${x.state === '已過期' ? 'error' : 'warning'}` }); a.innerHTML = `<svg class="icon icon-20 c-status-${x.state === '已過期' ? 'error' : 'warning'}"><use href="#i-error"/></svg><div><strong>${x.state === '已過期' ? '檢驗報告已過期' : '檢驗即將到期'}</strong><span>${x.state === '已過期' ? `已於 ${x.end} 到期，更新前無法加入施工申請。` : `將於 ${x.end} 到期，請上傳最新檢驗報告。`}</span></div>`; $('h2', s).after(a); }
}
function improve(id, el) {
  const x = vNotice(id), o = vOrder(x.order), late = x.status === '逾期未改善', sample = [SAMPLE['v-improve'], SAMPLE['v-improve-overdue']].includes(id) && !LOGS[id]; heading(el, `改善回報｜${id}`);
  if (!sample) {
    fill(section(el, '違規內容'), { '違規類型': x.type, '違規等級': `${x.level}｜記 ${x.points} 點`, '發生時間': `${x.time}｜${x.place}`, '違規說明': violationNote(x.type), '改善期限': x.due === '—' ? '立即改善' : y26(x.due), '原改善期限': y26(x.due) }); fill(section(el, '施工單資訊'), orderInfo(o));
    const items = [{ title: '待改善', time: x.at, who: x.by, desc: x.due === '—' ? '開立違規，立即停止作業並改善' : `開立違規，限期 ${x.due} 前改善` }]; if (id === 'VI-1211-04') items.push({ title: '逾期未改善', time: '2026-12-12 00:00', who: '系統', desc: '逾期升級為一般並加記點數' });
    if (x.report && !LOGS[id]) items.push({ title: '待確認', time: x.report.time, who: V_ME, desc: '提交改善回報' }); if (x.status === '已結案' && !LOGS[id]) items.push({ title: '已結案', time: '2026-12-12 17:20', who: '李安全（物業安衛）', desc: '複查確認改善完成' });
    $('.timeline', el).innerHTML = tl(history(id, items));
  }
  if (!late && x.status !== '待改善') readonlyForm(el, /改善回報/, '改善回報', [['狀態', { tag: x.status }], ['回報人', V_ME], ['回報時間', x.report?.time ?? '—'], ['改善說明', x.report?.note ?? '—']], true);
}
function completion(id, el, again) {
  const o = vOrder(id), k = vClosing(id), sample = id === SAMPLE[again ? 'v-recompletion' : 'v-completion'] && !LOGS[id]; heading(el, `${again ? '重新申報' : '完工申報'}｜${id}`); const open = V_NOTICES.filter(x => x.order === id && !/已結案|已復工/.test(x.status)), vio = open.filter(x => x.kind === '違規');
  if (!sample) fill(section(el, '申報前檢查'), { '違規紀錄': vio.length ? `✕ ${vio.length} 筆未結案（${vio.map(x => x.id).join('、')}）` : '✓ 無未結案違規', '停工': open.length > vio.length ? '✕ 停工中' : '✓ 無停工', '施工期間': periodText(o) });
  if (!sample) {
    fill(section(el, '施工單資訊'), orderInfo(o)); const note = fieldOf(el, '完成項目說明') ?? fieldOf(el, '改善說明'), t = again && $('textarea', note); if (note && !again) $('textarea', note).value = `${o.name}全部完成。`;
    const L = LOGS[id]?.find(x => /退回/.test(x.title)), a = $('.card-head .alert', el); if (again && a && L) { $('strong', a).textContent = L.title === '退回申報' ? '申報已退回' : '驗收退回改善'; $('span', a).textContent = `${L.desc}。請改善後重新申報。`; if (t) t.value = ''; }
    const items = [{ title: '施工中', time: at(o.period[0], '08:05'), who: '系統', desc: '首日進場查核完成' }]; if (k?.apply && !LOGS[id]) items.push({ title: '待驗收', time: y26(k.apply), who: V_ME, desc: '提交完工申報' }); if (k?.check && /待驗收|驗收中/.test(o.status) && !LOGS[id]) items.push({ title: '已排定驗收', time: y26(k.apply), who: '林益凡（物業承辦）', desc: `驗收時間 ${y26(k.check)}` });
    $('.timeline', el).innerHTML = tl(history(id, items));
  }
  $$('.range[data-range=date]', el).forEach(r => { if (!sample) setRange(r, fmtDot(new Date())); });
  if (!/施工中|退回改善/.test(o.status)) readonlyForm(el, /^(完工申報|改善後重新申報)$/, '申報內容', [['狀態', { tag: o.status }], ['申報人', V_ME], ['申報時間', k?.apply ? y26(k.apply) : '—'], ['驗收時間', k?.check && k.check !== '—' ? y26(k.check) : '待物業排定'], ['完成項目說明', k?.note ?? `${o.name}全部完成`], ['清潔復原自評', '施工區域已清潔、公共區域已復原、廢棄物已清運'], ['竣工圖', `${o.place.replace(/ /g, '')}_竣工圖.pdf`], ['保固書', `${V_SHORT}_保固書_1年.pdf`]], true);
}

/* ===== 列表頁 ===== */
const VINIT = {
  'v-home'(el) { lateRed(el); }, 'v-notices'(el) { lateRed(el); },
  'v-applications'(el) { // 位置、期間、發包單位統一以示範資料為準，並補上停工與已結案的案件
    const st = tables.get(el), row = o => ({ '施工單編號': o.id, '施工類型': o.type, '狀態': { tag: o.status }, '動作': vAction('v-applications', o.status), '位置': o.place, '施工期間': dash(o.period), '發包單位': unitText(o) });
    st.rows = V_ORDERS.map(v => makeRow(st, byHead(st, row({ ...vOrder(v.id), status: v.status })), v.id)).concat(st.rows.filter(r => !isMine(r.dataset.id))); (ADDED['v-applications'] ?? []).forEach(a => st.rows.unshift(makeRow(st, byHead(st, a.cells), a.id))); drawTable(st);
    $$('.task', el).filter(t => /0141/.test(t.textContent)).forEach(t => $('.task__meta', t).textContent = '施工申請｜B棟 3F-302');
  },
  'v-application-new'(el) {
    if (!draft) return; const s = $('[data-select="發包單位（租戶）"]', el); if (!(selectValue(s) in V_TENANTS)) setSelect(s, Object.keys(V_TENANTS)[0]); pickTenant(el, selectValue(s), true);
    const f = fieldOf(el, '每日結束時間'); $('.field__help', f)?.remove(); fail(f, '超出可施工時段 08:00–17:00', '每日結束時間錯誤');
  },
  'v-forms'(el) { tables.get(el).rows.forEach(r => $$('button', r).forEach(b => b.setAttribute('aria-label', '下載'))); },
  'register-done'(el) { const b = $$('.btn', el).at(-1); b?.after(make('button', { type: 'button', className: 'btn btn--text btn--superior', onclick: () => go('register-fix') }, '示範：註冊被退回時的畫面')); },
};
const lateRed = el => $$('[data-action="逾期回報"]', el).forEach(b => { b.classList.add(b.matches('.task__action') ? 'task__action--danger' : 'btn--danger'); $('.icon', b).classList.add('c-status-error'); });
function pickTenant(el, name, keep) {
  const [unit, who_, phone, places] = V_TENANTS[name]; setBy(el, { '租戶聯絡人': who_, '聯絡電話': phone }); OPTIONS['v-application-new.施工位置（可多選）'] = OPTIONS['v-application-new.施工位置'] = places;
  const p = $$('p', el).find(x => /^可選範圍/.test(x.textContent)); if (p) p.textContent = `可選範圍：${unit}承租位置（${places.join('、')}）與本公司可施工地點的重疊區域。`;
  if (!keep) { const box = $('.control--chips', el); $$('.chip', box).forEach(c => c.remove()); addChip(box, places[0]); }
}
const V_ACTION = { 'v-applications': { '租戶退回': '修改重送', '待補件': '補件', '施工中': '展延工期', '草稿': '繼續編輯' }, 'v-notices': { '待改善': '回報改善', '停工中': '申請復工', '逾期未改善': '逾期回報' }, 'v-closing': { '施工中': '完工申報', '退回改善': '重新申報', '已結案': '結算明細', '待結案': '結算明細' } };
const vAction = (p, s) => V_ACTION[p]?.[s] ? { action: V_ACTION[p][s] } : '';

/* ===== 動作 ===== */
/** 依動作前往對應頁面 */
function vendorGo(text, id) {
  context = id;
  switch (text) {
    case '修改重送': case '繼續編輯': draft = id; return go('v-application-new');
    case '複製為新申請': draft = id; draftCopy = true; return go('v-application-new');
    case '補件': return go(`supplement--${id}`);
    case '展延工期': return openDialog('m-extend');
    case '回報改善': case '逾期回報': return go(`v-improve--${id}`);
    case '申請復工': return go(`v-resume--${(vNotice(id) ?? V_NOTICES.find(x => x.order === id && x.kind === '停工')).id}`);
    case '完工申報': return go(`v-completion--${id}`); case '重新申報': return go(`v-recompletion--${id}`); case '結算明細': return go(`v-deposit--${id}`);
  }
}
let draftCopy = false;
const rosterOf = page => V_LISTS[page] && [V_LISTS[page], { 'v-people': 'v-person-edit', 'v-vehicles': 'v-vehicle-edit', 'v-machines': 'v-machine-edit' }[page]];
/** 處理承攬商端的按鈕；有處理時回傳 true */
function vendorAct(text, page, src, ids) {
  const done = fn => { fn(); return true; }, ros = rosterOf(page);
  if (ros && src && /^(編輯|更新資料)$/.test(text)) return done(() => { fromTodo = src.matches('.task'); const name = src.matches('.task') ? $('.task__title', src).textContent : src.dataset.id; go(`${ros[1]}--${ros[0].find(x => x.name === name).code}`); });
  if (/^新增(人員|車輛|機具)$/.test(text)) return done(() => go({ '新增人員': 'person-new', '新增車輛': 'vehicle-new', '新增機具': 'machine-new' }[text]));
  if (text === '新增施工申請') return done(() => { cache.delete('v-application-new'); go('v-application-new'); });
  if (src && /^(修改重送|繼續編輯|補件|展延工期|回報改善|逾期回報|申請復工|完工申報|重新申報|結算明細)$/.test(text)) return done(() => vendorGo(text, ids[0]));
  if (/^停用(人員|車輛|機具)$/.test(text)) return done(() => openDialog('m-v-disable'));
  if (text === '儲存' && /-edit$/.test(page)) return done(() => saveEdit(page));
  if (text === '儲存變更') return done(() => saveCompany());
  if (text === '送出改善回報') return done(() => submitNotice('待確認', '改善說明', '提交改善回報', '改善回報已送出，等候物業確認'));
  if (text === '送出復工申請') return done(() => submitNotice('待審核復工', '改善說明', '提交復工申請', '復工申請已送出，等候物業審核'));
  if (/^送出(完工|重新)申報$/.test(text)) return done(submitCompletion);
  return false;
}
const setLists = (id, lists, status, card) => overrides.push({ id, lists, status: [status, STATUS_COLOR[status] ?? 'inactive'], card, side: 'vendor' });
/** 施工單狀態同步到承攬商端各列表 */
function setMine(id, status, card) { order(id).status = status; setLists(id, ['v-home', 'v-applications', 'v-closing'], status, card); }
function submitNotice(status, field, title, msg) {
  const el = current.el, x = vNotice(current.rec); if (!validate(el, true)) return; const note = $('textarea', fieldOf(el, field)).value.trim(), o = vOrder(x.order), t = now().slice(5);
  x.status = status; x.report = { note, time: now(), file: $('.file__name', el)?.textContent }; log(x.id, status, `${title}：${note}`, V_ME); setLists(x.id, ['v-notices'], status, /./);
  if (x.kind === '違規') { const v = VIOLATIONS.find(y => y.id === x.id); if (v) { v.status = status; setLists(x.id, ['violations'], status); } else { VIOLATIONS.unshift({ id: x.id, time: x.time.slice(5), order: o.id, contractor: V_SHORT, type: x.type, level: x.level, points: x.points, due: x.due.slice(0, 5), status, place: x.place, by: x.by }); addRow('violations', { '違規編號': x.id, '發生時間': x.time.slice(5), '施工單': o.id, '承攬商': V_SHORT, '違規類型': x.type, '等級': { tag: x.level }, '記點': x.points, '改善期限': x.due.slice(0, 5), '狀態': { tag: status }, '動作': { action: '確認' } }, x.id); }
    if (x.id !== 'VI-1215-01' || x.again) addTask(['violations'], x.id, `${x.type} · ${o.place}`, `${x.id}｜${V_SHORT}`, `回報時間 ${now()}`, [['退回改善', 'cross-circle', 1], ['確認改善', 'checkmark-circle-03']]); }
  else { const s = STOPS.find(y => y.id === x.id); if (s) { s.status = status; setLists(x.id, ['stop-work'], status); } else { STOPS.unshift({ id: x.id, order: o.id, contractor: V_SHORT, place: o.place, reason: x.type, time: x.time.slice(5), by: x.by.replace(/（.*/, ''), status }); addRow('stop-work', { '停工單號': x.id, '施工單': o.id, '承攬商': V_SHORT, '位置': o.place, '停工原因': x.type, '停工時間': x.time.slice(5), '開立人': x.by.replace(/（.*/, ''), '狀態': { tag: status }, '動作': { action: '審核' } }, x.id); }
    addTask(['stop-work'], x.id, `${x.type.replace(/（.*/, '')} · ${o.place}`, `${x.id}｜${V_SHORT}`, `申請時間 ${now()}`, [['退回', 'cross-circle', 1], ['核准復工', 'checkmark-circle-03']]); }
  overrides.push({ id: x.id, card: /回報|復工|停工|違規|改善/, side: 'vendor' }); toast(msg); go(origin('v-notices'));
}
function submitCompletion() {
  const el = current.el, id = current.rec, o = vOrder(id);
  if (!validate(el, true)) return;
  const t = now().slice(5); let k = vClosing(id); if (!k) V_CLOSINGS.unshift(k = { order: id }); k.apply = t; k.check = '—'; k.note = $('textarea', el).value.trim(); log(id, '待排定驗收', '提交完工申報', V_ME); setMine(id, '待驗收', /申報|完成|退回/); setCell('v-closing', id, '申報時間', t); setCell('v-closing', id, '驗收時間', '—');
  const q = COMPLETIONS.find(x => x.order === id); if (q) { Object.assign(q, { time: t, check: '—', by: '—', status: '待排定' }); } else { COMPLETIONS.unshift({ order: id, time: t, check: '—', by: '—', status: '待排定' }); }
  const known = cache.get('acceptance') ? tables.get(cache.get('acceptance')).rows.some(r => r.dataset.id === id) : id === 'CW-2026-0128' || (ADDED.acceptance ?? []).some(a => a.id === id);
  if (known) { setLists(id, ['acceptance'], '待排定'); setCell('acceptance', id, '申報時間', t); } else addRow('acceptance', { '施工單': id, '申請單位': o.unit, '承攬商': V_SHORT, '位置': o.place, '申報時間': t, '驗收時間': '—', '驗收人員': '—', '狀態': { tag: '待排定' }, '動作': { action: '排定驗收' } }, id);
  toast('完工申報已送出，等候物業排定驗收'); go(origin('v-closing'));
}
/** 名冊待辦：找出即將到期或已過期、需要更新的有效期限欄位（安全訓練為必填上傳，由必填檢查處理） */
let fromTodo = false;
function renewals(list, x, el) {
  const soon = fmtDash(addDays(new Date(), 30)), due = (f, end) => f && end && end <= soon ? [{ f, end }] : [];
  if (list !== 'v-people') return due(fieldOf(el, '有效期限'), x.end);
  const cert = $$('.range', fieldOf(el, '特殊作業證照（選填）').nextElementSibling).at(-1); return [...due(fieldOf(section(el, '勞保與職災保險'), '有效期限'), x.ins), ...due(cert?.closest('.field'), x.certEnd)];
}
const EDIT_LIST = { 'v-person-edit': 'v-people', 'v-vehicle-edit': 'v-vehicles', 'v-machine-edit': 'v-machines' };
/** 從待辦進來時，需更新的期限改過才能儲存 */
for (const [page, list] of Object.entries(EDIT_LIST)) VINIT[page] = el => { if (fromTodo) renewals(list, V_LISTS[list].find(p => p.code === current.rec), el).forEach(({ f, end }) => f.dataset.renew = end); fromTodo = false; };
/** 編輯名冊：依到期日重新計算狀態 */
const stateOf = (end, bad = '已過期') => end < fmtDash(new Date()) ? bad : end <= fmtDash(addDays(new Date(), 30)) ? '即將到期' : '可入場';
function saveEdit(page) {
  const el = current.el; if (!validate(el, true)) return; const list = EDIT_LIST[page], x = V_LISTS[list].find(p => p.code === current.rec), old = x.name, waiting = renewals(list, x, el).filter(({ f, end }) => $('.range', f).dataset.start.replaceAll('.', '-') <= end), get = l => { const f = fieldOf(el, l), s = f && $('.select', f), r = f && $('.range', f); return s ? selectValue(s) : r ? r.dataset.start.replaceAll('.', '-') : f ? $('input', f).value.trim() : ''; };
  if (list === 'v-people') {
    Object.assign(x, { name: get('姓名'), trade: get('職工別'), no: get('身分證字號／護照號碼'), phone: get('手機'), birth: get('出生日期'), address: get('聯絡地址'), sos: get('緊急聯絡人'), sosPhone: get('緊急聯絡人手機'), blood: get('血型') }); x.ins = $('.range', fieldOf(section(el, '勞保與職災保險'), '有效期限')).dataset.start.replaceAll('.', '-');
    const tr = fieldOf(el, '一般安全衛生教育訓練紀錄'); x.train = $('.file__name', tr) ? '已完成' : '未完成'; const c = fieldOf(el, '特殊作業證照（選填）'), cr = $$('.range', c.nextElementSibling).at(-1); if ($('.file__name', c)) { x.cert ??= '特殊作業證照'; x.certEnd = cr?.dataset.start.replaceAll('.', '-') || x.certEnd; } else { delete x.cert; delete x.certEnd; }
    x.state = x.train === '未完成' || x.ins < fmtDash(new Date()) ? '不可入場' : [x.ins, x.certEnd].filter(Boolean).map(d => stateOf(d, '不可入場')).sort((a, b) => ['不可入場', '即將到期', '可入場'].indexOf(a) - ['不可入場', '即將到期', '可入場'].indexOf(b))[0];
  } else { Object.assign(x, list === 'v-vehicles' ? { name: get('車牌號碼'), kind: get('車輛類型'), model: get('廠牌型號'), ton: get('車輛總重（噸）') } : { name: get('設備編號'), kind: get('機具種類'), model: get('廠牌型號'), year: get('出廠年份') }); x.end = get('有效期限'); x.state = stateOf(x.end); }
  refreshRow(list, x, old); const done = !waiting.length && x.train !== '未完成';
  if (done) overrides.push({ id: old, card: /./ }); else if (x.name !== old) $$('.task__title', cache.get(list)).filter(t => t.textContent === old).forEach(t => t.textContent = x.name);
  toast(waiting.length ? '已儲存變更，有效期限仍待更新' : '已儲存變更'); go(list);
}
const maskId = n => n.slice(0, 6) + '****';
const rosterCells = (list, x) => list === 'v-people' ? { '姓名': x.name, '職工別': x.trade, '身分證字號': maskId(x.no), '勞保有效至': x.ins, '安全訓練': { tag: x.train ?? '已完成' }, '特殊作業證照': x.cert ? `${x.cert}（${x.certEnd} 到期）` : '—', '入場資格': { tag: x.state }, '動作': { action: '編輯' } } : { '車牌': x.name, '車輛類型': x.kind, '設備編號': x.name, '機具種類': x.kind, '廠牌型號': x.model + (list === 'v-vehicles' ? ` ${x.ton} 噸` : ''), '檢驗有效至': x.end, '狀態': { tag: x.state }, '動作': { action: '編輯' } };
function refreshRow(list, x, old) { x.dirty = true; const pg = cache.get(list), st = pg && tables.get(pg); if (!st) return; const i = st.rows.findIndex(r => r.dataset.id === old); if (i < 0) return; st.rows[i] = makeRow(st, byHead(st, rosterCells(list, x)), x.name); drawTable(st); }
for (const list of Object.keys(V_LISTS)) VINIT[list] = el => { const st = tables.get(el); st.rows = V_LISTS[list].map(x => { const r = x.dirty || x.added ? makeRow(st, byHead(st, rosterCells(list, x)), x.name) : st.rows.find(r => r.dataset.id === x.name) ?? makeRow(st, byHead(st, rosterCells(list, x)), x.name); return r; }); drawTable(st); };
function disableRoster(why) { const [list, page] = Object.entries({ 'v-people': 'v-person-edit', 'v-vehicles': 'v-vehicle-edit', 'v-machines': 'v-machine-edit' }).find(([, p]) => p === current.id), x = V_LISTS[list].find(p => p.code === current.rec); x.state = '停用'; x.why = why; refreshRow(list, x, x.name); overrides.push({ id: x.name, card: /./ }); return { goto: list, toast: `已停用${{ 'v-people': '人員', 'v-vehicles': '車輛', 'v-machines': '機具' }[list]}` }; }
/** 新增人員／車輛／機具後加入名冊 */
function addRoster(page, get) {
  const list = { 'person-new': 'v-people', 'vehicle-new': 'v-vehicles', 'machine-new': 'v-machines' }[page], L = V_LISTS[list], code = list[2].toUpperCase() + pad2(L.length + 1), end = $$('.range', current.el).map(r => r.dataset.start).filter(d => d > fmtDot(new Date())).sort()[0]?.replaceAll('.', '-') ?? '2027-12-31';
  const x = list === 'v-people' ? { code, name: get('姓名'), trade: get('職工別'), no: get('身分證字號／護照號碼'), ins: end, state: stateOf(end, '不可入場'), phone: get('手機'), birth: '1988-05-12' } : list === 'v-vehicles' ? { code, name: get('車牌號碼'), kind: get('車輛類型'), model: get('廠牌型號'), ton: get('車輛總重（噸）') || '3.5', end, state: stateOf(end) } : { code, name: get('設備編號'), kind: get('機具種類'), model: get('廠牌型號'), year: get('出廠年份') || '2024', end, state: stateOf(end) };
  if (L.some(y => y.name === x.name)) x.name += list === 'v-people' ? '（2）' : '-2'; x.added = true; L.push(x); const pg = cache.get(list), st = pg && tables.get(pg); if (st) { st.rows.unshift(makeRow(st, byHead(st, rosterCells(list, x)), x.name)); drawTable(st); } return [list, x.name];
}
function saveCompany() {
  const el = current.el; if (!validate(el, true)) return; const files = $$('.file[data-new]', el), names = files.map(f => labelOf(f.closest('.field')));
  files.forEach(f => { delete f.dataset.new; f.append(make('span', { className: 'tag tag--warning' }, '待物業確認')); }); toast(files.length ? `已儲存，${names.join('、')}待物業確認後生效` : '已儲存變更');
}

/* ===== 物業端處理後，回寫承攬商端 ===== */
function vendorSync(id, title, desc, who_) {
  if (who_ === V_ME) return; const n = vNotice(id);
  if (n) {
    const s = { '已結案': '已結案', '退回重新改善': '待改善', '已復工': '已復工', '停工中': '停工中' }[title]; if (!s) return; n.status = s; setLists(id, ['v-notices'], s); if (s === '已復工') setMine(n.order, '施工中');
    if (/待改善|停工中/.test(s)) { n.again = true; addTask(['v-notices', 'v-home'], id, `${n.kind}｜${vOrder(n.order).place}`, `${id}｜${n.type.replace(/（.*/, '')}`, desc, [[s === '待改善' ? '回報改善' : '申請復工', s === '待改善' ? 'pen-01' : 'play-circle-02']]); } return;
  }
  if (!isMine(id)) return; const k = vClosing(id), v = vOrder(id), s = { '審核中': '審核中', '已核准': '進場準備中', '待補件': '待補件', '已退件': '已退件', '退回申報': '退回改善', '驗收退回改善': '退回改善', '驗收通過': '待結算', '已結算': '待結案', '已結案': '已結案', '租戶退回': '租戶退回' }[title];
  if (title === '已排定驗收' && k) { k.check = desc.match(/\d\d-\d\d \d\d:\d\d/)?.[0] ?? '—'; setTimeout(() => setCell('v-closing', id, '驗收時間', k.check)); }
  if (title === '已結算' && k) { k.refund = desc.match(/NT\$[\d,]+/)?.[0]; setTimeout(() => setCell('v-closing', id, '應退金額', k.refund)); }
  if (!s) return; setTimeout(() => setMine(id, s));
  if (s === '待補件') addTask(['v-home', 'v-applications'], id, `施工申請｜${v.place}`, `${id}｜文件待補件`, `退回時間 ${now()}`, [['補件', 'license-draft']]);
  if (s === '退回改善') addTask(['v-home', 'v-closing'], id, `完工與結案｜${v.place}`, `${id}｜${title === '退回申報' ? '申報已退回' : '驗收退回改善'}`, desc, [['重新申報', 'task-done-01']]);
  if (s === '租戶退回') addTask(['v-home', 'v-applications'], id, `施工申請｜${v.place}`, `${id}｜${v.unit}退回委託`, `退回時間 ${now()}`, [['修改重送', 'license-draft']]);
}
/** 新增待辦卡片（頁面開啟時插入） */
const CARDS = [];
function addTask(pages, id, meta, title, time, actions) { overrides.forEach(o => { if (o.id === id) o.card = null; }); CARDS.push({ pages, id, meta, title, time, actions }); }
function drawTasks(page, el) {
  const done = el.cards ??= new Set(), list = $('.task-list', el); if (!list) return;
  CARDS.forEach(c => { if (done.has(c) || !c.pages.includes(page)) return; done.add(c); $$('.task', list).filter(t => cardId(t).includes(c.id)).forEach(t => t.remove()); const a = make('article', { className: 'task' }); a.innerHTML = `<div class="task__body"><span class="task__meta">${esc(c.meta)}</span><strong class="task__title">${esc(c.title)}</strong><span class="task__time">${esc(c.time)}</span></div><div class="task__actions">${c.actions.map(([t, ic, bad]) => `<button type="button" class="task__action${bad ? ' task__action--danger' : ''}" data-action="${t}"><svg class="icon icon-16 c-${bad ? 'status-error' : 'text-theme'}" aria-hidden="true"><use href="#i-${ic}"/></svg>${t}</button>`).join('')}</div>`; list.prepend(a); });
}
/** 點選列表列 */
function vendorView(tr, page) {
  const id = tr.dataset.id; if (page === 'v-forms') return openDoc(id + '.pdf'); if (V_LISTS[page]) return openPerson(tr);
  if (page === 'v-notices') return go(`${id.startsWith('ST') ? 'v-resume' : 'v-improve'}--${id}`);
  if (page === 'v-closing') return go(`${/結案/.test(order(id).status) ? 'v-deposit' : 'v-completion'}--${id}`);
  return go(`v-record--${id}`);
}
/** 點選待辦卡片本體 */
function vendorCard(card, page) {
  const ids = cardId(card), ros = rosterOf(page), x = ros && ros[0].find(p => ids.includes(p.name)); if (x) return go(`${ros[1]}--${x.code}`); const id = ids[0];
  return go(/^VI/.test(id) ? `v-improve--${id}` : /^ST/.test(id) ? `v-resume--${id}` : /申報|改善/.test($('.task__actions', card).textContent) ? `v-completion--${id}` : `v-record--${id}`);
}
/** 頁首行事曆：本公司近期行程 */
function vendorSchedule(b) {
  const el = make('div', { className: 'panel-pop schedule' }), list = (role === 'tenant' ? T_IDS.map(tOrder) : V_ORDERS.map(v => vOrder(v.id))).filter(o => o.period && !/結案|退件|草稿|退回$/.test(o.status)).sort((a, c) => a.period[0].localeCompare(c.period[0]));
  el.innerHTML = `<div class="col bg-surface-popup r-12 shadow-pop b-all" style="border-color:#e3e8f0;width:360px;max-width:92vw"><div class="px-20 py-12 fw-600">施工行程</div><hr>${list.map(o => `<button type="button" class="schedule__item" data-id="${o.id}"><span><strong>${o.id}</strong>${tagHtml(o.status)}</span><small>${dash(o.period)}｜${esc(o.place)}｜${esc(role === 'tenant' ? o.contractor : unitText(o))}</small></button>`).join('')}</div>`;
  $$('.schedule__item', el).forEach(i => i.onclick = () => { closePopover(); go(target(i.dataset.id)); }); popover(b, el, { align: 'right' });
}

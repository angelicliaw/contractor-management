/* 租戶端：確認／退回委託、檢視施工監督與完工結案、我的承攬商、公司資料。
 * 列表每次顯示時都由共用資料重新產生，因此物業端、承攬商端處理後會直接反映。 */
const T_IDS = T_ORDERS.map(o => o.id);
const isTenant = id => T_IDS.includes(id), tOrder = id => { const o = order(id); return o && { ...o, ...T_VIEW[id] }; };
/** 依目前身分取得施工單 */
const viewOrder = id => role === 'vendor' ? vOrder(id) ?? order(id) : role === 'tenant' ? tOrder(id) : order(id);
const tVendors = () => T_VENDORS.map(v => typeof v === 'string' ? byId(CONTRACTORS, v) : v), tVendor = code => tVendors().find(v => v.code === code);
const tWorks = v => T_IDS.map(tOrder).filter(o => short(v.name).startsWith(o.contractor) && o.status !== '租戶退回');
const T_ACTIVE = /^(審核中|進場準備中|施工中|停工|待驗收|驗收中|退回改善)$/;
const tDue = o => o.due ?? '—';
/** 違規與停工：承攬商通知、物業端紀錄與歷史紀錄合併 */
function tNotices() {
  const mine = V_NOTICES.filter(n => isTenant(n.order)), ids = new Set(mine.map(n => n.id)), y = t => y26(t);
  const vio = VIOLATIONS.filter(v => isTenant(v.order) && !v.past && !ids.has(v.id)).map(v => ({ ...v, kind: '違規', time: y(v.time), by: '李安全（物業安衛）' }));
  const stop = STOPS.filter(s => isTenant(s.order) && !ids.has(s.id)).map(s => ({ ...s, kind: '停工', type: s.reason, level: '', points: '', due: '—', time: y(s.time) }));
  return [...stop, ...vio, ...mine, ...T_NOTICES.map(n => ({ ...n, kind: '違規', status: '已結案' }))].sort((a, b) => b.time.localeCompare(a.time));
}
const tNotice = id => tNotices().find(n => n.id === id);
const tClosing = o => { const k = vClosing(o.id), q = COMPLETIONS.find(x => x.order === o.id); const live = k?.apply || LOGS[o.id]; return { apply: k?.apply ?? (live && q?.time) ?? o.apply ?? '—', check: (k?.check && k.check !== '—' ? k.check : live && q?.check && q.check !== '—' ? q.check : o.check) ?? '—' }; };
/** 同一張單依狀態使用確認頁或紀錄頁 */
const tenantVariant = (id, rec) => /^t-(confirm|record)$/.test(id) ? order(rec)?.status === '待租戶確認' ? 't-confirm' : 't-record' : id;
const T_SEGMENT = { 't-contractors.施工中': (tr, st) => parseInt(cellText(tr, st.heads.indexOf('進行中'))) > 0 };

Object.assign(SAMPLE, { 't-confirm': 'CW-2026-0134', 't-record': 'CW-2026-0128', 't-contractor': 'C01', 't-notice': 'VI-1215-01', 't-close': 'CW-2026-0128' });

/* ===== 列表 ===== */
/** 以共用資料重繪列表；標籤顏色沿用該頁 Figma 稿 */
function tRows(el, rows) {
  const st = tables.get(el); st.colors ??= Object.fromEntries(st.rows.flatMap(r => $$('.tag', r)).map(t => [t.textContent.trim(), t.className]));
  st.rows = rows.map(([id, cells]) => { const tr = makeRow(st, byHead(st, cells), id); $$('.tag', tr).forEach(t => { const c = st.colors[t.textContent.trim()]; if (c) t.className = c; }); return tr; }); drawTable(st);
}
/** 待確認委託的待辦卡片 */
function tCards(el, withReturn) {
  const list = $('.task-list', el), wait = T_IDS.map(tOrder).filter(o => o.status === '待租戶確認').sort((a, b) => a.id.localeCompare(b.id));
  const btn = (t, ic, bad) => `<button type="button" class="task__action${bad ? ' task__action--danger' : ''}" data-action="${t}"><svg class="icon icon-16 c-${bad ? 'status-error' : 'text-theme'}" aria-hidden="true"><use href="#i-${ic}"/></svg>${t}</button>`;
  list.innerHTML = wait.map(o => `<article class="task"><div class="task__body"><span class="task__meta">施工申請｜${esc(o.place)}</span><strong class="task__title">${o.id}｜${esc(o.contractor)} ${esc(o.type)}</strong><span class="task__time">確認期限 ${esc(tDue(o))}</span></div><div class="task__actions">${withReturn ? btn('退回', 'cross-circle', 1) : ''}${btn('確認', withReturn ? 'checkmark-circle-03' : 'license-draft')}</div></article>`).join('');
  const box = todoBox(list); box.hidden = box.previousElementSibling.hidden = !wait.length; if (box.nextElementSibling?.tagName === 'HR') box.nextElementSibling.hidden = !wait.length;
}
const slash = p => p ? p.map(x => x.slice(5).replace('-', '/')).join('–') : '—';
const T_LISTS = {
  't-home'(el) { tCards(el); tRows(el, T_IDS.map(tOrder).map(o => [o.id, { '施工單': o.id, '施工類型': o.type, '位置': o.place, '施工期間': slash(o.period), '承攬商': o.contractor, '狀態': { tag: o.status } }])); },
  't-applications'(el) { tCards(el, true); tRows(el, T_IDS.map(tOrder).map(o => [o.id, { '施工單編號': o.id, '施工類型': o.type, '狀態': { tag: o.status }, '動作': o.status === '待租戶確認' ? { action: '確認' } : '', '位置': o.place, '施工期間': dash(o.period), '承攬商': o.contractor }])); },
  't-notices'(el) { tRows(el, tNotices().map(n => [n.id, { '單號': n.id, '類型': n.kind, '施工單': n.order, '內容': `${n.type.replace(/（.*/, '')}（${order(n.order).contractor}）`, '等級／記點': n.level ? `${n.level}｜${n.points} 點` : '—', '改善期限': n.due, '狀態': { tag: n.status } }])); },
  't-closing'(el) { tRows(el, T_IDS.map(tOrder).filter(o => /施工中|停工|驗收|退回改善|結算|結案/.test(o.status)).map(o => { const c = tClosing(o); return [o.id, { '施工單': o.id, '位置': o.place, '施工期間': slash(o.period), '申報時間': c.apply, '驗收時間': c.check, '承攬商': o.contractor, '狀態': { tag: o.status } }]; })); },
  't-contractors'(el) { tRows(el, tVendors().map(v => { const w = tWorks(v); return [v.code, { '承攬商': v.name, '服務項目': v.service, '合作工程': `${w.length} 件`, '進行中': `${w.filter(o => T_ACTIVE.test(o.status)).length} 件`, '資格文件': { tag: v.docs }, '累計記點': `${v.points} 點`, '承攬狀態': { tag: v.status } }]; })); },
  't-company'(el) { const t = TENANTS.find(x => x.name.startsWith(T_UNIT)); setBy(el, { '承租位置': `${t.place}（由物業核准設定）`, '帳戶狀態': t.status }); },
};
for (const id of Object.keys(T_LISTS)) VINIT[id] = el => { el.progress = () => T_LISTS[id](el); };

/* ===== 詳情 ===== */
const tInfo = o => ({ '施工單編號': o.id, '狀態': { tag: o.status }, '發包單位': `${T_UNIT}（本單位）｜${o.place}`, '發包情境': '租戶發包', '確認期限': `${tDue(o)}（逾期自動退回承攬商）`, '施工類型': o.type, '施工位置': o.place, '施工期間': periodText(o), '承攬商': o.status === '待租戶確認' ? `${o.contractor}（申請人）` : o.contractor, '入場人員': `${o.people} 人（含工地主任、安衛人員各 1 人）`, '特殊作業': specialText(o), '保證金': `NT$ ${o.deposit.toLocaleString()}${/待租戶|審核中|待補件|租戶退回/.test(o.status) ? '（待繳）' : o.status === '已結案' ? '（已退還）' : '（已繳）'}`, '申請時間': orderTimeline(o)[1]?.time ?? orderTimeline(o)[0].time });
const tCard = (h, b, first) => first ? `<section class="card-body col bg-surface-primary"><section class="col gap-16 p-24"><h2 class="section-title">${h}</h2>${b}</section></section>` : `<section class="col gap-16 p-24 bg-surface-primary r-12"><h2 class="section-title">${h}</h2>${b}</section>`;
const tPage = (title, status, cards) => `<div class="content content--narrow"><header class="card-head card-head--fixed col p-24 bb bc-border-tertiary"><div class="row gap-12 ai-c" style="min-height:68px"><button type="button" class="icon-btn" data-back aria-label="返回"><svg class="icon c-text-primary" aria-hidden="true"><use href="#i-arrow-left-line"/></svg></button><div class="row gap-12 ai-c flex-1"><h1 class="text-24 fw-700 lh-32 c-text-primary">${esc(title)}</h1>${tagHtml(status)}</div></div></header>${cards.join('')}</div>`;
const tRowsOf = map => Object.entries(map).filter(([, v]) => v !== null);
const tFile = n => `<div class="file"><svg class="icon icon-18 c-text-primary"><use href="#i-attach_file"/></svg><span class="file__name">${esc(n)}</span></div>`;

Object.assign(DETAIL, {
  't-confirm'(id, el) {
    const o = tOrder(id); $$('button', el).filter(b => /大樓施工規範/.test(b.textContent)).forEach(b => { delete b.dataset.action; b.dataset.doc = '大樓施工規範_v3.2.pdf'; });
    if (id !== SAMPLE['t-confirm'] || LOGS[id]) { heading(el, `確認委託｜${id}`); fill(section(el, '申請資訊'), tInfo(o)); $('.timeline', el).innerHTML = tl(history(id, orderTimeline(o))); }
    $$('.row', section(el, '申請文件')).filter(r => /\.pdf/.test(r.firstElementChild?.textContent ?? '')).forEach(r => { const n = r.firstElementChild.textContent; if (/室內裝修許可證/.test(n) && o.type !== '室內裝修') return r.remove(); r.replaceChildren(icon('attach_file', 'icon-18 c-text-primary'), make('button', { type: 'button', className: 'file__name' }, n)); });
  },
  't-record'(id, el) {
    const o = tOrder(id); if (id === SAMPLE['t-record'] && !LOGS[id]) return;
    const c = tClosing(o), items = orderTimeline(o), n = items.findIndex(i => i.title === '待驗收');
    fill(section(el, '申請資訊'), tInfo(o)); $('.timeline', el).innerHTML = tl(history(id, n > 0 && c.apply !== '—' ? [...items.slice(0, n), ...tCloseTimeline(o, c).slice(1)] : items));
    const L = LOGS[id]?.find(x => x.title === '租戶退回'); if (o.status === '租戶退回') section(el, '申請資訊').querySelector('h2').after(Object.assign(make('div', { className: 'alert alert--warning' }), { innerHTML: `<svg class="icon icon-20 c-status-warning"><use href="#i-error"/></svg><div><strong>已退回承攬商</strong><span>${esc(L?.note ?? o.back ?? '')}。承攬商修改後會重新送出，屆時再請您確認。</span></div>` }));
  },
  't-notice'(id, el) {
    const n = tNotice(id), o = tOrder(n.order), stop = n.kind === '停工', c = o.contractor, open = !/已結案|已復工/.test(n.status), rep = n.report ?? (n.note ? { time: n.done, note: n.note } : null);
    const items = stop ? [{ title: '停工中', time: n.time, who: n.by.includes('（') ? n.by : `${n.by}（物業安衛）`, desc: '開立停工單，暫停門禁權限' }] : [{ title: '待改善', time: n.at ?? n.time, who: n.by, desc: n.due === '—' ? '開立違規，立即停止作業並改善' : `開立違規，限期 ${n.due} 前改善` }]; if (n.done) items.push({ title: '已結案', time: n.done, who: n.by, desc: '複查確認改善完成' });
    el.innerHTML = tPage(`${stop ? '停工紀錄' : '違規紀錄'}｜${id}`, n.status, [
      tCard(stop ? '停工資訊' : '違規內容', `${open ? `<div class="alert alert--info"><svg class="icon icon-20"><use href="#i-information-fill"/></svg><div><strong>僅供檢視</strong><span>${stop ? '改善與申請復工' : '改善回報'}由承攬商處理，物業確認後會更新狀態。</span></div></div>` : ''}${Field.dl(tRowsOf({ [stop ? '停工原因' : '違規類型']: n.type, '違規等級': n.level ? `${n.level}｜記 ${n.points} 點` : null, '發生時間': `${n.time}｜${n.place ?? o.place}`, [stop ? '影響' : '違規說明']: stop ? '本施工單人員與車輛暫停進場，待物業核准復工' : violationNote(n.type), '改善期限': stop ? null : n.due === '—' ? '立即改善' : y26(n.due) }))}<div class="row gap-8"><span class="photo"></span><span class="photo"></span></div>`, true),
      ...(rep ? [tCard(stop ? '復工申請' : '改善回報', Field.dl([['回報人', `${contactOf(c)}（${c}）`], ['回報時間', rep.time], ['改善說明', rep.note]]))] : []),
      tCard('施工單資訊', Field.dl([['施工單編號', o.id], ['承攬商', c], ['施工類型', o.type], ['施工位置', o.place], ['施工期間', periodText(o)]])), tCard('處理紀錄', `<ol class="timeline">${tl(history(id, items))}</ol>`)]);
  },
  't-close'(id, el) {
    const o = tOrder(id), c = tClosing(o), past = /結算|結案/.test(o.status), L = LOGS[id]?.find(x => /驗收退回改善|退回申報/.test(x.title)), y = t => t === '—' ? '—' : y26(t);
    el.innerHTML = tPage(`完工與結案｜${id}`, o.status, [
      tCard('驗收結果', Field.dl(tRowsOf({ '申報時間': c.apply === '—' ? '承攬商尚未申報完工' : y(c.apply), '驗收時間': c.check === '—' ? (c.apply === '—' ? '—' : '待物業排定') : y(c.check), '驗收人員': past ? `林益凡（物業承辦）／${contactOf(o.contractor)}（${o.contractor}）` : null, '驗收結果': past ? { tag: '通過' } : o.status === '退回改善' ? L?.desc ?? '有缺失，改善後重新申報' : '—', '保證金': `NT$ ${o.deposit.toLocaleString()}（${o.status === '已結案' ? '已退還承攬商' : past ? '結算中' : '已繳，驗收後結算'}）`, '門禁權限': o.status === '已結案' ? '已撤銷' : '有效' })), true),
      tCard('施工單資訊', Field.dl([['施工單編號', o.id], ['承攬商', o.contractor], ['施工類型', o.type], ['施工位置', o.place], ['施工期間', periodText(o)]])),
      ...(c.apply !== '—' ? [tCard('竣工文件', `<div class="col gap-8">${[`${o.place.replace(/ /g, '')}_竣工圖.pdf`, `${o.contractor}_保固書_1年.pdf`, '完工檢測報告.pdf'].map(tFile).join('')}</div>`)] : []),
      tCard('處理紀錄', `<ol class="timeline">${tl(history(id, tCloseTimeline(o, c)))}</ol>`)]);
  },
  't-contractor'(code, el) {
    const v = tVendor(code), w = tWorks(v), co = company(v.name), act_ = w.filter(o => T_ACTIVE.test(o.status)).length, vio = tNotices().filter(n => short(v.name).startsWith(order(n.order).contractor)), stops = vio.filter(n => n.kind === '停工'), bad = vio.filter(n => n.kind === '違規'), dl = rows => Field.dl(rows).replace(/^<div[^>]*><dl class="dl">|<\/dl><\/div>$/g, '');
    const put = (t, rows) => { $('.dl', section(el, t)).innerHTML = dl(rows); };
    heading(el, v.name, v.status);
    put('承攬資格', [['承攬狀態', v.status === '停權' ? '停權（不可承接新工程）' : v.status], ['資格文件', { '有效': '全部有效（勞健保有效至 2027-01-31）', '即將到期': `公共意外責任險將於 ${v.docEnd ?? '2026-12-31'} 到期`, '已過期': '公共意外責任險已過期，暫停承攬資格' }[v.docs] ?? v.docs], ['累計記點', `${v.points} 點（近 12 個月）`], ['合作工程', `${w.length} 件${act_ ? `（進行中 ${act_} 件）` : ''}`]]);
    if (code !== SAMPLE['t-contractor']) put('公司資料', [['統一編號', co.tax], ['公司負責人', co.owner], ['服務項目', v.service], ['業務聯絡人', v.contact], ['聯絡人手機', `09${12 + hash(v.contact) % 76}-${100 + hash(v.name) % 899}-${100 + hash(v.contact + 1) % 899}`], ['聯絡人信箱', co.mail]]);
    put('在本單位的施工紀錄', w.map(o => [o.id, `${o.type}｜${o.place}｜${o.status}`]));
    put('違規與記點', [...bad.map(n => [n.id, `${n.type}｜${n.level} ${n.points} 點｜${n.status}（${n.order}）`]), ['本單位工程', bad.length ? `共 ${bad.length} 次違規` : '無違規'], ['停工紀錄', stops.length ? stops.map(s => `${s.id}（${s.status}）`).join('、') : '無']]);
    const r = rng(v.name), crew = code === 'C01' ? V_PEOPLE.map(p => [p.name, `${p.trade}｜安全訓練${p.train ?? '已完成'}`]) : [[v.contact, '工地主任｜安全訓練已完成'], ...[...new Set(Array.from({ length: 6 }, () => pick(r, NAMES)))].filter(n => n !== v.contact).slice(0, 4).map((n, i) => [n, `${pick(r, TRADES.slice(1))}｜安全訓練${i === 3 ? '未完成' : '已完成'}`])];
    put('名冊（僅顯示姓名、職工別、訓練狀態）', crew);
    $$('dt', el).forEach(d => { const id = d.textContent, to = /^(CW|VI|ST)-/.test(id) && target(id); if (to) d.innerHTML = `<a class="ref" href="#${to}">${id}</a>`; });
  },
});
function tCloseTimeline(o, c) {
  const at_ = t => y26(t), items = [{ title: '施工中', time: at(o.period[0], '08:05'), who: '系統', desc: '首日進場查核完成' }]; if (c.apply !== '—') items.push({ title: '待驗收', time: at_(c.apply), who: `${contactOf(o.contractor)}（${o.contractor}）`, desc: '提交完工申報' });
  if (/結算|結案/.test(o.status)) items.push({ title: '驗收通過', time: at_(c.check), who: `林益凡／${contactOf(o.contractor)}`, desc: '雙方簽名完成驗收' }); if (o.status === '已結案') { const e = parseDay(at_(c.check).slice(0, 10)); items.push({ title: '已結算', time: at(addDays(e, 2), '15:20'), who: '張經理（物業主管）', desc: '核准保證金結算' }, { title: '已結案', time: at(addDays(e, 5), '16:00'), who: '林益凡（物業承辦）', desc: '門禁權限已撤銷，施工單結案' }); } return items;
}

/* ===== 動作 ===== */
/** 處理租戶端的按鈕；有處理時回傳 true */
function tenantAct(text, page, src, ids) {
  const id = ids.find(i => /^CW/.test(i ?? '')) ?? current.rec;
  if (text === '確認') { go(`t-confirm--${id}`); return true; }
  if (text === '確認委託') { context = id; openDialog('m-t-confirm'); return true; }
  if (text === '退回') { context = id; openDialog('m-t-return'); return true; }
  if (text === '儲存變更') { const el = current.el; if (validate(el)) { const g = l => $('input', fieldOf(el, l)).value.trim(), t = TENANTS.find(x => x.name.startsWith(T_UNIT)); t.contact = g('聯絡人'); setCell('tenants', t.name, '聯絡人', t.contact); } saveCompany(); return true; }
  return false;
}
/** 確認、退回委託彈窗：Figma 示範單帶入稿上的內容，其他單留白 */
function tenantPrefill(id, d) {
  $('h2', d).textContent = `${id === 'm-t-confirm' ? '確認委託' : '退回委託'}｜${context}`; const sample = context === SAMPLE['t-confirm'] && !LOGS[context];
  if (id === 'm-t-return') { const b = $('.dialog__head [data-action="退回"]', d); b.classList.replace('btn--superior', 'btn--danger'); if (!sample) { setSelect($('.select', d), ''); $('.select__value', d).dataset.placeholder = '請選擇退回原因'; } }
  const i = $$('.control input', d).at(-1); if (!sample) { i.value = ''; i.placeholder = id === 'm-t-confirm' ? '例如：1/12 員工大會當天請暫停高噪音作業' : '請說明需要調整的內容'; }
}
/** 確認／退回委託：更新施工單，並通知承攬商端與物業端 */
function tenantCommit(ok, get) {
  const id = context, o = order(id), v = tOrder(id);
  if (ok) {
    const note = get('備註（選填）'); o.status = '審核中'; o.confirmed = now(); log(id, '審核中', `租戶確認委託，轉送物業審核${note ? `。備註：${note}` : ''}`, T_ME); reviewRow(id, '審核中', v);
    const period = `${v.period[0]} ～ ${v.period[1].slice(5)}`; addTask(['reviews'], id, `${v.type} · ${v.place}`, `${id}｜${T_UNIT}`, `${period}｜${o.hours}`, [['退回', 'cross-circle', 1], ['核准', 'checkmark-circle-03']]); addTask(['home'], id, `施工審核與排程｜${v.place}`, `${id}｜${T_UNIT} 待審核`, period, [['審核', 'checkmark-circle-03']]);
  } else { const why = get('退回原因'), note = get('說明'); o.status = '租戶退回'; o.confirmed = now(); log(id, '租戶退回', `退回委託：${why}`, T_ME); LOGS[id][0].note = note; reviewRow(id, '租戶退回', v); }
}
/** 物業端施工審核列表：已有該列就更新狀態，沒有就新增 */
function reviewRow(id, status, v) {
  const pg = cache.get('reviews'), st = pg && tables.get(pg), has = st ? st.rows.some(r => r.dataset.id === id) : +id.slice(-4) <= 141 || (ADDED.reviews ?? []).some(a => a.id === id);
  if (has) setRowStatus('reviews', id, status); else if (status !== '租戶退回') addRow('reviews', { '施工單編號': id, '申請單位': T_UNIT, '狀態': { tag: status }, '動作': { action: '審核' }, '施工類型': v.type, '位置': v.place, '施工期間': slash(v.period), '承攬商': v.contractor, '特殊作業': v.special || '—' }, id);
}
/** 承攬商送出（或重新送出）給本單位的申請 */
function tenantSync(id, title, desc, who_) {
  const o = order(id); if (who_ !== V_ME || o?.unit !== T_UNIT || o.status !== '待租戶確認') return;
  const v = vOrder(id); T_VIEW[id] = { unit: T_UNIT, place: v.place, type: o.type, contractor: V_SHORT, period: o.period }; let d = new Date(), n = 3; while (n) { d = addDays(d, 1); if (d.getDay() % 6) n--; } o.due = `${fmtDash(d)} 17:00`; o.submitted = [o.submitted?.[0] ?? now(), now()]; delete o.confirmed; if (!isTenant(id)) T_IDS.unshift(id);
}
/** 點選列表列、待辦卡片 */
function tenantView(id) {
  if (current.id === 't-notices') return go(`t-notice--${id}`); if (current.id === 't-closing') return go(`t-close--${id}`); if (current.id === 't-contractors') return go(`t-contractor--${id}`); return go(`${tenantVariant('t-record', id)}--${id}`);
}
const tenantTarget = id => isTenant(id) ? `${tenantVariant('t-record', id)}--${id}` : tNotice(id) ? `t-notice--${id}` : null;
const tenantNote = t => /0134/.test(t) ? `${tenantVariant('t-confirm', 'CW-2026-0134')}--CW-2026-0134` : /0136/.test(t) ? `${tenantVariant('t-confirm', 'CW-2026-0136')}--CW-2026-0136` : /VI-/.test(t) ? 't-notice--VI-1215-01' : /大安機電/.test(t) ? 't-contractor--C03' : 't-close--CW-2026-0115';
// 物業端審核列表的發包單位、位置，與〈示範資料對照〉一致
[['CW-2026-0134', 'B棟 3F-301'], ['CW-2026-0130', 'B棟 3F-302']].forEach(([id, place]) => { CELLS.push({ page: 'reviews', id, head: '申請單位', text: T_UNIT }, { page: 'reviews', id, head: '位置', text: place }); });

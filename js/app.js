/* 路由、流程動作與頁面互動。網址格式：#頁面 或 #頁面--單號 */
const main = $('#main'), app = $('#app'), auth = $('#auth'), bare = $('#bare');
const cache = new Map();          // 已開啟的列表頁（保留篩選與輸入內容）
const overrides = [];             // 流程結果：{ id, lists, status, card }
const history_ = [];
let current = null;               // { id, rec, el }
let context = null;               // 目前操作的資料（單號、公司名稱）

/** 取得頁面片段。單檔版會先把片段放進 window.FRAGMENTS */
async function fragment(id) {
  if (window.FRAGMENTS) return window.FRAGMENTS[id];
  const r = await fetch(`pages/${id}.html`); if (!r.ok) throw new Error(`讀不到 pages/${id}.html`);
  return r.text();
}

/* ===== 身分（示範） ===== */
let role = 'property', loginRole = 'property';
try { role = loginRole = ROLES[sessionStorage.role] ? sessionStorage.role : 'property'; } catch { /* 無法使用瀏覽器儲存時，預設物業端 */ }
/** 頁面所屬身分 */
const roleOf = h => h.startsWith('v-') ? 'vendor' : h.startsWith('t-') ? 'tenant' : h.startsWith('w-') ? 'worker' : h.startsWith('g-') ? 'guard' : 'property';
function setRole(r) { role = r; $('.brand', app).href = '#' + ROLES[r].home; $('#btn-notify').classList.toggle('has-dot', (readNotes[r]?.size ?? 3) < 3); try { sessionStorage.role = r; } catch { /* 同上 */ } $('#btn-account > span:not(.account__avatar)').textContent = ROLES[r].name; }
const isApplication = id => /^(v-)?application-new$/.test(id);

/* ===== 導覽 ===== */
function drawNav(active) {
  const item = n => { const a = make('a', { className: 'nav__item' + (n.key === active ? ' is-active' : ''), href: '#' + n.to }); if (n.icon) a.append(icon(n.icon)); a.append(make('span', {}, n.label)); if (n.key === active) a.setAttribute('aria-current', 'page'); a.dataset.key = n.key; return a; };
  $('#nav').replaceChildren(...ROLES[role].nav.filter(n => !phone.matches || role !== 'property' || n.phone).flatMap(n => {
    if (!n.children) return [item(n)];
    const sub = make('div', { className: 'nav__sub', hidden: !!n.closed }, ...n.children.map(item)), b = make('button', { type: 'button', className: 'nav__item nav__group' }, icon(n.icon), make('span', {}, n.label), icon('keyboard_arrow_down'));
    b.setAttribute('aria-expanded', String(!n.closed)); b.onclick = () => { n.closed = !n.closed; sub.hidden = n.closed; b.setAttribute('aria-expanded', String(!n.closed)); }; return [b, sub];
  }), ...(phone.matches ? [navFoot()] : []));
}
/** 列表或首頁（不含詳情、表單與登入頁） */
const isListPage = h => { const id = h.split('--')[0]; return PAGES[id] && !PAGES[id].auth && !DETAIL[id] && !/-new$/.test(id); };
/** 流程完成後回到原本點選的列表或首頁 */
const origin = fallback => history_.findLast(h => isListPage(h) && roleOf(h) === role) ?? fallback;
const go = hash => { if (location.hash === '#' + hash) route(); else location.hash = hash; };

/** 通用狀態頁（Figma：404、403、500、連線中斷） */
const STATES = {
  '404': ['找不到這個頁面', '網址可能有誤，或頁面已被移除', [['回到首頁', () => go(ROLES[role].home)]]],
  '403': ['沒有權限查看此頁面', '此頁面僅開放給物業端承辦人員，如需權限請聯繫系統管理員', [['回到首頁', () => go(ROLES[role].home)]]],
  '500': ['系統發生錯誤', '請稍後再試；若持續發生，請聯繫系統管理員', [['回到首頁', () => go(ROLES[role].home), 'outlined'], ['重新整理', () => retry()]]],
  'offline': ['網路連線中斷', '請檢查網路連線後重新整理頁面', [['重新整理', () => retry()]]],
};
let retryHash = 'home';
const retry = () => navigator.onLine === false ? toast('仍未連上網路', 'info') : go(retryHash);
function showState(key) { const el = make('div', { className: 'page' }, make('div', { className: 'content' }, resultView(...STATES[key]))); current = { id: 'state-' + key, el }; app.classList.remove('has-appbar'); auth.hidden = bare.hidden = true; app.hidden = false; main.replaceChildren(el); drawNav(''); }

async function route() {
  let [id, rec] = decodeURIComponent(location.hash.slice(1) || 'login').split('--'); const at0 = location.hash;
  closePopover(); closeDialog(true); closeViewer(); endGuide(); closeSheets();
  if (id.startsWith('state-') && STATES[id.slice(6)]) return showState(id.slice(6));
  retryHash = [id, rec].filter(Boolean).join('--');
  const conf = PAGES[id]; if (!conf) return showState('404'); if (!conf.auth && !conf.vnav) setRole(roleOf(id));
  const detail = DETAIL[id] && (rec ??= SAMPLE[id]);
  if (detail && !exists(id, rec)) return showState('404');
  if (/^contractor-(info|suspended)$/.test(id)) { const want = byId(CONTRACTORS, rec).status === '停權' ? 'contractor-suspended' : 'contractor-info'; if (want !== id) return go(`${want}--${rec}`); }
  if (detail && id.startsWith('v-')) { const want = vendorVariant(id, rec); if (want !== id) return go(`${want}--${rec}`); }
  if (detail && id.startsWith('t-')) { const want = tenantVariant(id, rec); if (want !== id) return go(`${want}--${rec}`); }
  if (isApplication(id) && draft) savedForms.has(draft) && !draftCopy ? (cache.set(id, savedForms.get(draft)), draft = null) : cache.delete(id);
  let el = !detail && !conf.fresh && cache.get(id);
  try {
    if (!el) { el = make('div', { className: 'page' }); if (!/^(tenant-detail|t-notice|t-close|[wg]-.*)$/.test(id)) el.innerHTML = await fragment(id); if (!detail) cache.set(id, el); if (at0 !== location.hash) return; current = { id, rec, el }; initPage(id, el, rec); }
  } catch (e) { console.error(e); return showState(navigator.onLine === false ? 'offline' : '500'); }
  if (history_.at(-1) !== retryHash) history_.push(retryHash);
  current = { id, rec, el }; el.dataset.page = id; auth.hidden = !conf.auth; bare.hidden = !conf.bare; app.hidden = !!(conf.auth || conf.bare); (conf.auth ? auth : conf.bare ? bare : main).replaceChildren(el);
  if (conf.bare) { if (!device && innerWidth > 1072) setDevice(ROLES[role].device); }
  else if (!conf.auth) { drawNav(role === 'vendor' ? conf.vnav ?? conf.nav : conf.nav); main.scrollTop = 0; if (view.w <= 1080) app.classList.remove('is-collapsed'); } else { scrollTo(0, 0); auth.scrollTop = 0; }
  if (!id.startsWith('t-')) el.progress?.(); context = detail ? recordName(id, rec) : null; applyOverrides(id, el); paintPhotos(el); if (reviewPreset && id === 'review-detail') applyReviewPreset(el); if (draft && isApplication(id)) applyDraft(el); placeActions(); syncHead(); if (id === 'login') fillDemo();
}
const exists = (id, rec) => rec === SAMPLE[id] || (id.startsWith('t-') ? id === 't-notice' ? !!tNotice(rec) : id === 't-contractor' ? !!tVendor(rec) : isTenant(rec) : ({ 'v-improve': V_NOTICES, 'v-improve-overdue': V_NOTICES, 'v-resume': V_NOTICES, 'v-person-edit': V_PEOPLE, 'v-vehicle-edit': V_VEHICLES, 'v-machine-edit': V_MACHINES, 'inspection-detail': INSPECTIONS, 'violation-detail': VIOLATIONS, 'stop-detail': STOPS, 'acceptance-detail': ACCEPTANCES, 'registration-detail': REGISTRATIONS, 'registration-tenant': REGISTRATIONS, 'tenant-detail': TENANTS }[id] ?? (id.startsWith('contractor') ? CONTRACTORS : ORDERS)).some(x => x.id === rec || x.code === rec));
const recordName = (id, rec) => (/^(contractor|registration|tenant)/.test(id) ? byId(id.startsWith('contractor') ? CONTRACTORS : id.startsWith('tenant') ? TENANTS : REGISTRATIONS, rec)?.name : rec);

/** 密碼欄位的顯示／隱藏切換 */
function passwordToggle(input) {
  const b = make('button', { type: 'button', className: 'control__eye' }), draw = () => { const on = input.type === 'text'; b.replaceChildren(icon(on ? 'view' : 'view-off-slash', 'icon-20')); b.setAttribute('aria-label', on ? '隱藏密碼' : '顯示密碼'); b.setAttribute('aria-pressed', on); };
  b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); input.type = input.type === 'text' ? 'password' : 'text'; draw(); }); draw(); input.after(b);
}
/** 表單版型的表頭：標題左側一律有返回鍵 */
function backButton(el) {
  const row = $('.card-head--fixed > .row', el); if (!row || $('[data-back]', el)) return;
  const b = make('button', { type: 'button', className: 'icon-btn' }, icon('arrow-left-line', 'c-text-primary')); b.dataset.back = ''; b.setAttribute('aria-label', '返回'); row.prepend(b);
}
/** 登入頁帶入目前示範身分的假帳號與密碼；物業端、保安的帳號由管理者建立，不顯示「註冊」 */
function fillDemo() { const el = current.el, [m, p] = $$('.auth input:not([type=checkbox])', el), R = ROLES[loginRole]; if (demoPick && R.demoPassword) { m.value = R.mail; p.value = R.demoPassword; } [m, p].forEach(x => x.closest('.field').classList.remove('is-invalid')); const reg = $$('.btn', el).find(b => b.textContent.trim() === '註冊'); if (reg) reg.hidden = !!(demoPick && R.noRegister); demoRoles($('.auth', el)); }
function initPage(id, el, rec) {
  backButton(el);
  const t = $('.table-card', el); if (t && $('.table', t)) initTable(t, el, id);
  $$('.pagination:empty', el).forEach(p => { if (!p.closest('.table-card')) p.remove(); });
  $$('.toolbar .range', el).forEach(b => b.initial = [b.dataset.start, b.dataset.end]);
  if (id === 'forms') tables.get(el).rows.forEach(tr => { if (/停用/.test(tr.textContent)) tr.dataset.off = ''; });
  if (id === 'calendar') initGantt(el);
  if (id === 'reviews') tables.get(el).rows.forEach(tr => $$('[data-action="驗收"]', tr).forEach(b => b.remove())); // 審核頁只有審核動作
  if (id === 'home') $$('.stat', el).forEach((s, i) => { s.dataset.go = ['reviews', 'entry-live', 'inspections', 'violations'][i]; s.tabIndex = 0; s.setAttribute('role', 'link'); });
  if (id === 'report-overview') filterReport(el, id);
  $$('input[type=password]', el).forEach(passwordToggle);
  DETAIL[id]?.(rec, el); VINIT[id]?.(el); if (isApplication(id)) { if (!draft) blankForm(el); watchProgress(el); }
  $$('.roster-list', el).slice(0, 1).forEach(l => l.parentElement.classList.add('roster-group')); linkRules(el); if (tables.get(el)) applyCells(id); linkIds(el); countRoster(el);
}
/** 詳情內文中的單號、檔名可直接點選 */
function linkIds(el) {
  $$('.dl:not(.dl--compact) dd', el).forEach(dd => { if (dd.children.length) return; dd.innerHTML = esc(dd.textContent).replace(/(CW-\d{4}-\d{4}|(?:VI|IR|ST|AC)-\d{4}-\d{2})/g, m => target(m) && !location.hash.endsWith(m) ? `<a class="ref" href="#${target(m)}">${m}</a>` : m).replace(/[^\s、｜>;]+\.pdf|滅火器配置照片/g, m => `<button type="button" class="ref" data-doc="${m}">${m}</button>`); });
}
function target(id) { if (role === 'tenant') return tenantTarget(id); if (role === 'vendor') return isMine(id) ? `v-record--${id}` : !vNotice(id) ? null : `${id.startsWith('ST') ? 'v-resume' : 'v-improve'}--${id}`; const [k, l] = { CW: ['application-record', ORDERS], VI: ['violation-detail', VIOLATIONS], IR: ['inspection-detail', INSPECTIONS], ST: ['stop-detail', STOPS], AC: ['acceptance-detail', ACCEPTANCES] }[id.slice(0, 2)]; return l.some(x => x.id === id) ? `${k}--${id}` : null; }

/** 《大樓施工規範》可直接點開預覽 */
function linkRules(el) { $$('.choice span, p, span', el).forEach(s => { if (s.children.length || !/《(大樓施工規範|裝修及施工管理規範)》/.test(s.textContent)) return; s.innerHTML = esc(s.textContent).replace(/《[^》]*規範》/, m => `<button type="button" class="ref ref--link" data-doc="大樓施工規範_v3.2.pdf">${m}</button>`); }); }
/** 新增施工申請：空白表單，只保留系統帶入的欄位 */
const savedForms = new Map();  // 使用者暫存的草稿（保留填寫內容）
function blankForm(el) {
  $$('.work-item', el).slice(1).forEach(w => w.remove());
  $$('.field', el).forEach(f => {
    const i = $('.control input, .control textarea', f), s = $('.select', f), r = $('.range', f), l = labelOf(f).replace(/（.*/, ''); f.classList.remove('is-invalid');
    if (i && !i.readOnly && !i.closest('.control--disabled')) { i.value = ''; i.placeholder = /時間$/.test(l) ? (/開始/.test(l) ? '例如 08:00' : '例如 17:00') : `請輸入${l}`; }
    if (s && !s.disabled) { setSelect(s, ''); $('.select__value', s).dataset.placeholder = `請選擇${l}`; } if (r) setRange(r, '', r.dataset.end !== undefined ? '' : undefined);
    $$('.chip', f).forEach(c => c.remove()); $$('.photo:not(.photo--add)', f).forEach(p => p.remove());
    if (f.matches('.files')) { $$('.file', f).forEach(x => x.remove()); f.append(uploadButton()); } $$('.choice input[type=checkbox]', f).forEach(c => c.checked = false);
  });
  $$('.roster', el).forEach(r => { r.classList.remove('is-open'); const c = $('.check', r); if (c) c.checked = false; });
  if (role === 'vendor') { setBy(el, { '租戶聯絡人': '', '聯絡電話': '' }); const p = $$('p', el).find(x => /^可選範圍/.test(x.textContent)); if (p) p.textContent = '選擇發包單位後，會列出可選的施工位置。'; delete OPTIONS['v-application-new.施工位置（可多選）']; }
  else setBy(el, { '聯絡人': '林益凡（物業承辦）', '聯絡電話': '02-2720-6688 #112' });
}

/* ===== 流程結果 ===== */
function finish(key, form) {
  const r = RESULTS[key]; if (!r) return; const extra = commit(key, form) ?? {};
  if (context && (r.lists || r.card)) overrides.push({ id: context, ...r });
  const msg = extra.toast ?? r.toast; if (msg) toast(msg); let to = extra.goto ?? r.goto; if (to === 'applications' && role === 'vendor') to = 'v-applications';
  const here = isListPage(current.id); if (!extra.goto && !STAY.has(key) && !here) to = origin(to); else if (here && !extra.goto) to = null;
  if (to && to !== current.id) go(to); else if (DETAIL[current.id] && !extra.stay) route(); else applyOverrides(current.id, current.el);
}
/** 完成後留在原詳情頁的動作 */
const STAY = new Set(['m-locations', 'm-extend', 'm-question', 'm-invite', 'deposit-detail.儲存草稿']);
/** 把流程結果寫回示範資料庫 */
function commit(key, f) {
  const id = context, o = order(id), get = l => { const x = f && fieldOf(f, l); if (!x) return ''; const s = $('.select', x), r = $('.range', x), i = $('.control input, .control textarea', x), c = $('.choice input:checked', x); return s ? selectValue(s) : r ? r.dataset.start : i ? i.value.trim() : c?.value ?? ''; };
  switch (key) {
    case 'm-violation-confirm': byId(VIOLATIONS, id).status = '已結案'; return void log(id, '已結案', get('複查說明') || '現場複查，改善完成');
    case 'm-violation-return': byId(VIOLATIONS, id).status = '待改善'; return void log(id, '退回重新改善', get('退回原因') || '改善未完成，請重新改善');
    case 'm-resume': case 'stop-detail.退回': case 'stop-work.退回': { const ok = key === 'm-resume', s = STOPS.find(x => x.id === id || x.order === id); context = s.id; s.status = ok ? '已復工' : '停工中'; order(s.order).status = ok ? '施工中' : '停工'; if (ok) overrides.push({ id: s.order, lists: ['applications', 'reviews', 'home'], status: ['施工中', 'theme'], card: /復工/ }); else overrides.push({ id: s.order, card: /復工/ }); return void log(s.id, ok ? '已復工' : '停工中', ok ? '核准復工，恢復進場權限' : '退回復工申請，請補充改善資料'); }
    case 'm-schedule': { const oid = get('施工單').match(/CW-\d{4}-\d{4}/)?.[0] ?? id, t = $$('.range', f)[1]?.dataset.start ?? '09:00', d = $('.range', f).dataset.start.slice(5).replace('.', '-'); context = oid; let q = COMPLETIONS.find(x => x.order === oid); if (!q) COMPLETIONS.push(q = { order: oid, time: now().slice(5) }); Object.assign(q, { status: '待驗收', check: `${d} ${t}`, by: get('驗收人員').replace(/（.*/, '') }); setTimeout(() => { setCell('acceptance', oid, '驗收時間', q.check); setCell('acceptance', oid, '驗收人員', q.by); }); return void log(oid, '已排定驗收', `驗收時間 ${q.check}，驗收人員 ${q.by}`); }
    case 'm-completion-return': { const q = COMPLETIONS.find(x => x.order === id); if (q) q.status = '退回改善'; return void log(id, '退回申報', get('退回原因')); }
    case 'review.核准': case 'review.退回補件': case 'review.退回': case 'supplement.送出補件': o.status = { 'review.核准': '進場準備中', 'review.退回補件': '待補件', 'review.退回': '已退件' }[key] ?? '審核中'; return void log(id, { '審核中': '補件重送' }[o.status] ?? { 'review.核准': '已核准' }[key] ?? o.status, { 'review.核准': '審核通過，請承攬商完成進場準備', 'review.退回補件': '文件不齊，退回補件', 'review.退回': '不符施工規範，退回申請' }[key] ?? '已重新上傳文件，送出補件');
    case 'deposit-detail.送出結算': { const d = byId(DEPOSITS, id); d.status = '已結算'; d.by = '林益凡'; o.status = '待結案'; if (!byId(CLOSINGS, id)) { CLOSINGS.unshift({ order: id, refund: d.refund, status: '待結案' }); addRow('closed', { '施工單': id, '申請單位': o.unit, '承攬商': o.contractor, '位置': o.place, '施工期間': o.period.map(x => x.slice(5)).join(' ～ '), '結案時間': '—', '退還金額': d.refund, '狀態': { tag: '待結案' } }, id); } return void log(id, '已結算', `核准保證金結算，應退 ${d.refund}`); }
    case 'close-detail.結案': { let k = byId(CLOSINGS, id); if (!k) { CLOSINGS.unshift(k = { order: id, refund: byId(DEPOSITS, id)?.refund ?? '—' }); addRow('closed', { '施工單': id, '申請單位': o.unit, '承攬商': o.contractor, '位置': o.place, '施工期間': o.period.map(x => x.slice(5)).join(' ～ '), '結案時間': now().slice(5), '退還金額': k.refund, '狀態': { tag: '已結案' } }, id); } k.status = o.status = '已結案'; k.time = now().slice(5); setTimeout(() => setCell('closed', id, '結案時間', k.time)); return void log(id, '已結案', '施工單結案，門禁權限已撤銷'); }
    case 'm-reg-approve': case 'm-reg-approve-tenant': { const x = REGISTRATIONS.find(r => r.name === id); x.status = '已核准'; log(x.code, '已核准', get('審核備註') || '資格文件齊全，核准註冊'); const place = $$('.chip', f).map(c => c.firstChild.textContent).join('、') || x.service, day = fmtDash(new Date());
      if (x.kind === '承攬商' && !CONTRACTORS.some(c => c.name === x.name)) { const c = { code: 'C' + pad2(CONTRACTORS.length + 1), name: x.name, short: short(x.name), status: '正常', service: x.service, place, works: '0', points: 0, docs: '有效', contact: x.contact, tax: x.tax, date: day }; CONTRACTORS.push(c); addRow('contractors', { '公司名稱': c.name, '狀態': { tag: '正常' }, '服務項目': c.service, '可施工地點': place, '進行中工程': '0', '累計記點': '0', '資格文件': { tag: '有效' }, '業務聯絡人': c.contact }, c.name); }
      if (x.kind === '租戶' && !TENANTS.some(t => t.name === x.name)) { const t = { code: 'T' + pad2(TENANTS.length + 1), name: x.name, short: short(x.name), status: '正常', place, works: '0', partners: '0', contact: x.contact, phone: x.mobile, date: day, tax: x.tax }; TENANTS.push(t); addRow('tenants', { '租戶名稱': t.name, '狀態': { tag: '正常' }, '承租位置': place, '進行中工程': '0', '合作承攬商': '0', '聯絡人': t.contact, '聯絡電話': t.phone, '核准日期': day }, t.name); } return { toast: `${x.kind === '租戶' ? '已核准，租戶' : '註冊已核准，承攬商'}將收到通知信` }; }
    case 'm-reg-return': { const x = REGISTRATIONS.find(r => r.name === id); x.status = '已退回'; return void log(x.code, '已退回', get('退回原因')); }
    case 'm-suspend': { const c = CONTRACTORS.find(x => x.name === id); c.status = '停權'; c.until = get('停權期間').match(/（(.*)）/)?.[1] ?? get('停權期間'); log(c.code, '停權', `${get('停權原因')}，${get('停權期間')}`); return { goto: `contractor-suspended--${c.code}` }; }
    case 'm-restore': { const c = CONTRACTORS.find(x => x.name === id); c.status = '正常'; delete c.until; log(c.code, '恢復承攬資格', get('恢復原因') || get('恢復說明') || '提前恢復承攬資格'); return { goto: `contractor-info--${c.code}` }; }
    case 'm-locations': { const c = CONTRACTORS.find(x => x.name === id); c.place = $$('.chip', f).map(x => x.firstChild.textContent).join('、'); setCell('contractors', c.name, '可施工地點', c.place); return void log(c.code, '更新可施工地點', c.place); }
    case 'm-doc-update': { const c = CONTRACTORS.find(x => x.name === id) ?? CONTRACTORS[2]; c.docs = '有效'; if (c.status === '資格不符') c.status = '正常'; const st = cache.get('contractors') && tables.get(cache.get('contractors')), r = st?.rows.find(x => x.dataset.id === c.name); if (r) r.cells[st.heads.indexOf('資格文件')].innerHTML = tagHtml('有效'); return void log(c.code, '文件更新生效', '公共意外責任險，新效期至 2027-12-31'); }
    case 'm-extend': { const [a, b] = [$('.range', f).dataset.start, $('.range', f).dataset.end].map(x => x.replaceAll('.', '-')); return void log(id, '展延申請審核中', `申請展延 ${a} ～ ${b.slice(5)}：${get('展延原因')}`); }
    case 'm-v-disable': return disableRoster(get('停用原因'));
    case 'm-main-contractor': { ganttData?.filter(x => /共同作業/.test(x.text)).forEach(x => x.main = get('主施工者')); $('.conflict', current.el)?.remove(); return; }
    case 'm-form-upload': { const n = get('表單名稱'); addRow('forms', { '表單名稱': n, '類別': get('類別'), '版本': get('版本'), '更新日期': fmtDash(new Date()), '上傳者': '林益凡', '狀態': { tag: '啟用' } }, n); return; }
    case 'm-inspection-new': { const oid = get('施工單').slice(0, 12), x = order(oid), n = nextNo(TASKS, 'IN'), t = { id: n, date: $('.range', f).dataset.start.slice(5).replace('.', '-'), order: oid, place: x.place, type: get('巡查類型'), source: '手動新增', by: get('巡查人員').replace(/（.*/, ''), status: '待巡查' }; TASKS.unshift(t); addRow('inspections', { '任務編號': n, '日期': t.date, '施工單': oid, '位置': t.place, '巡查類型': t.type, '來源': t.source, '巡查人員': t.by, '狀態': { tag: '待巡查' } }, n); return { toast: `已建立巡查任務 ${n}` }; }
    case 'm-stop-new': { const vid = get('關聯違規').slice(0, 10), v = byId(VIOLATIONS, vid), x = order(v?.order) ?? order(get('施工單').slice(0, 12)), n = nextNo(STOPS, 'ST'), t = now().slice(5), why = `${v?.type ?? '現場安全措施不足'}（${vid}）`; STOPS.unshift({ id: n, order: x.id, contractor: x.contractor, place: x.place, reason: why, time: t, by: '林益凡', status: '停工中', scope: get('停工範圍') }); x.status = '停工'; if (v) log(vid, '升級為停工', `已開立停工單 ${n}`); overrides.push({ id: x.id, lists: ['home', 'reviews', 'applications'], status: ['停工', 'error'] }); addRow('stop-work', { '停工單號': n, '施工單': x.id, '承攬商': x.contractor, '位置': x.place, '停工原因': why, '停工時間': t, '開立人': '林益凡', '狀態': { tag: '停工中' }, '動作': '' }, n); return { toast: `已開立停工單 ${n}，門禁權限已暫停` }; }
    case 'm-violation-new': { const x = order(get('施工單').slice(0, 12)), n = nextNo(VIOLATIONS, 'VI'), radios = $$('.choice input[type=radio]:checked', f).map(i => i.value); addViolation({ id: n, time: get('發生時間').slice(5), order: x.id, contractor: x.contractor, type: get('違規類型'), level: radios[0], points: get('記點（依違規類型帶出）').replace(/\D/g, '') || '0', due: get('改善期限').slice(5, 10), status: '待改善', place: get('發生位置'), note: get('違規說明'), by: ME }); return { toast: `已新增違規紀錄 ${n}` }; }
    case 'm-question': { questions++; const g = get('分類'); quizCount[g] = (quizCount[g] ?? 0) + 1; const d = dialogs.find(x => x.id === 'm-training')?.d; if (d) showQuiz(d); return { stay: true, toast: `已新增題目，題庫共 ${questions} 題` }; }
    case 'm-t-confirm': return tenantCommit(true, get); case 'm-t-return': return tenantCommit(false, get);
    case 'm-invite': { const n = get('承攬商名稱'); if (!OPTIONS['承攬商'].includes(n)) OPTIONS['承攬商'].push(n); return { stay: true, toast: `已寄送註冊邀請至 ${get('聯絡人信箱')}` }; }
    case 'm-building-rules': return { toast: `已發布 ${get('新版本')}，${get('生效日')} 生效` };
  }
}
let questions = 32; const quizCount = { '大樓規範': 12, '危害告知': 8, '緊急應變': 6, '高架與電氣': 6 };
function showQuiz(d) { $$('span, p', d).forEach(s => { if (/^題庫共/.test(s.textContent)) s.textContent = `題庫共 ${questions} 題`; if (/^大樓規範 \d/.test(s.textContent)) s.textContent = Object.entries(quizCount).map(x => x.join(' ')).join('｜'); }); }
function applyOverrides(id, el) {
  if (id.startsWith('t-')) return el.progress?.(); // 租戶端列表直接由共用資料重繪
  const st = tables.get(el); let changed = false; drawTasks(id, el);
  for (const o of overrides) {
    if (st && o.lists?.includes(id)) st.rows.filter(tr => tr.dataset.id === o.id || (id === 'home' && tr.dataset.id === o.id)).forEach(tr => {
      const i = st.heads.findIndex(h => /^(狀態|結果|審核狀態)$/.test(h)), tag = $('.tag', tr.cells[i] ?? tr); if (!tag || tr.dataset.applied === o.status[0]) return;
      tag.textContent = o.status[0]; tag.className = 'tag tag--' + o.status[1]; const a = st.heads.indexOf('動作'); if (a >= 0) tr.cells[a].innerHTML = nextAction(id, o.status[0]); changed = true;
    });
    if (o.card && (!o.side || o.side === (id.startsWith('v-') ? 'vendor' : 'property'))) $$('.task', el).filter(c => cardId(c).includes(o.id) && o.card.test(c.textContent)).forEach(c => c.remove());
  }
  const list = $('.task-list', el), none = list && !$('.task', list); if (list) { const box = todoBox(list); box.hidden = none; if (box.previousElementSibling) box.previousElementSibling.hidden = none; if (box.nextElementSibling?.tagName === 'HR') box.nextElementSibling.hidden = none; }
  if (changed) drawTable(st);
}
/** 狀態改變後，列上的下一步動作 */
function nextAction(page, s) { if (V_ACTION[page]) return V_ACTION[page][s] ? actionHtml(V_ACTION[page][s]) : ''; const a = { violations: { '待確認': '確認' }, applications: { '待補件': '補件', '施工中': '展延工期', '草稿': '繼續編輯' }, reviews: { '審核中': '審核' }, acceptance: { '待排定': '排定驗收', '待驗收': '驗收' }, 'stop-work': { '待審核復工': '審核' } }[page]?.[s]; return a ? actionHtml(a) : ''; }
const cardId = c => { const t = c.textContent; return [t.match(/(VI|ST|IR|AC)-\d{4}-\d{2}/)?.[0], t.match(/CW-\d{4}-\d{4}/)?.[0], $('.task__title', c).textContent].filter(Boolean); };

/* ===== 彈窗 ===== */
const dialogs = [];
function mountDialog(d, id) {
  const o = make('div', { className: 'overlay' }, d); keepCode($('.dialog__head h2', o)); root.append(o); dialogs.push({ o, d, id, back: document.activeElement }); o.addEventListener('pointerdown', e => { if (e.target === o && id !== 'm-v-notice') closeDialog(); }); d.tabIndex = -1; d.focus({ preventScroll: true });
}
async function openDialog(id) {
  closePopover(); const d = make('div', { className: 'dialog' }); d.innerHTML = await fragment(id); d.dataset.id = id;
  d.style.setProperty('--w', (DIALOG_WIDTH[id] ?? 480) + 'px'); d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
  const h = $('h2', d), p = h.textContent.split('｜'); if (p[1] && context && /^m-(reg|suspend|restore|doc)/.test(id)) h.textContent = `${p[0]}｜${context}`;
  if (id === 'm-v-notice') $('[data-close]', d).remove(); if (/^m-t-/.test(id)) tenantPrefill(id, d);
  prefill(id, d); d.setAttribute('aria-label', h.textContent); paintPhotos(d); mountDialog(d, id);
}
const DIALOG_WIDTH = { 'm-work-type': 640, 'm-review-rules': 640, 'm-special-work': 640, 'm-building-rules': 640, 'm-training': 640, 'm-question': 560, 'm-rollcall': 640, 'm-violation-rules': 640, 'm-certificates': 640, 'm-violation-new': 640 };
/** 依目前單號帶入彈窗預設值，並還原已儲存的設定 */
function prefill(id, d) {
  const o = order(context), v = VIOLATIONS.find(x => x.id === context), set = (l, x) => { const f = fieldOf(d, l); if (!f) return; const s = $('.select', f), i = $('.control input, .control textarea', f), r = $('.range', f); if (s) setSelect(s, x); else if (i) i.value = x; else if (r) setRange(r, x, r.dataset.end); }, today = fmtDot(new Date());
  $$('.range[data-range=date]', d).forEach(r => { if (r.dataset.start === '2026.01.01') setRange(r, today, r.dataset.end); });
  const conf = SETTINGS[id]; if (conf) { d.initial = readForm(d); const s = savedSettings[settingKey(id, d.initial[conf.key])]; if (s) writeForm(d, s); }
  if (id === 'm-training') showQuiz(d);
  if (id === 'm-schedule' && o) { set('施工單', orderLabel(o)); set('承攬商會同人員', `${contactOf(o.contractor)}（現場負責人）`); }
  if (id === 'm-inspection-new') { const x = ORDERS.find(x => x.status === '施工中'); set('施工單', orderLabel(o ?? order('CW-2026-0121') ?? x)); }
  if (id === 'm-violation-new') { set('發生時間', now()); set('改善期限', `${fmtDash(addDays(new Date(), 1))} 17:00`); }
  if (id === 'm-stop-new' && v) { set('施工單', orderLabel(order(v.order))); set('關聯違規', `${v.id} ${v.type}`); }
  if (id === 'm-violation-confirm') set('複查說明', `${now().slice(5)} 現場複查，改善完成`);
  if (id === 'm-violation-return') set('重新改善期限', `${fmtDash(addDays(new Date(), 1))} 17:00`);
  if (id === 'm-extend' && o) { const e = parseDay(o.period?.[1]) ?? new Date(), p = $$('span, p', d).find(x => /^原施工期間/.test(x.textContent)); if (p) p.textContent = `${o.id}｜原施工期間：${o.period[0]} ～ ${o.period[1]}。`; setRange($('.range', d), fmtDot(addDays(e, 1)), fmtDot(addDays(e, 15))); set('展延原因', '因建材供應延遲，需展延工期完成收尾工程。'); }
  if (id === 'm-suspend') { const c = CONTRACTORS.find(x => x.name === context), e = new Date(); e.setMonth(e.getMonth() + 3); if (c) { set('停權期間', `3 個月（${fmtDash(new Date())} ～ ${fmtDash(e)}）`); set('停權說明', `12 個月內累計 ${c.points} 點`); } }
  if (id === 'm-locations' || id === 'm-reg-approve' || id === 'm-reg-approve-tenant') { const c = CONTRACTORS.find(x => x.name === context), r = REGISTRATIONS.find(x => x.name === context), box = $('.control--chips', d); const list = id === 'm-locations' ? c?.place.split('、') : r?.kind === '租戶' ? [r.service] : null; if (list && box) { $$('.chip', box).forEach(x => x.remove()); list.forEach(t => addChip(box, t)); } const m = fieldOf(d, '審核備註'); if (m && r && r.code !== 'R01') $('input', m).value = `資格文件齊全，核准註冊`; }
  if (id === 'm-v-disable') { const n = ($('h1', current.el)?.textContent ?? '人員｜').split('｜'), k = /車輛/.test(n[0]) ? '車輛' : /機具/.test(n[0]) ? '機具' : '人員'; h_(d, `停用${k}｜${n[1]}`); if (k !== '人員') { $('.alert span', d).textContent = `此${k}不能再加入新的施工申請；已核准施工單的進場資格隔天起失效。`; set('停用原因', '調離專案'); } set('說明', `${fmtDash(new Date())} ${k === '人員' ? '離職' : '停用'}`); }
  if (id === 'm-form-upload') { set('表單名稱', ''); set('版本', 'v1.0'); }
}
const h_ = (d, t) => { $('h2', d).textContent = t; };
function closeDialog(all) { do { const x = dialogs.pop(); if (!x) return; x.o.remove(); x.back?.isConnected && x.back.focus({ preventScroll: true }); } while (all === true); }

/** 必填與規則檢查。錯誤樣式依 Figma「欄位錯誤」 */
function fail(f, msg, why) { f.dataset.error = msg; f.dataset.why = why; f.classList.add('is-invalid'); }
/** 選填文件沒有上傳時，下方的日期不必填 */
const optionalDoc = f => { const p = f.closest('.pair, .row')?.previousElementSibling; return p?.matches('.files') && !$('.req', p) && !$('.file__name', p); };
const labelOf = f => $('.field__label', f)?.textContent.replace('*', '').trim() ?? '';
/** 單一欄位的檢查結果：[欄位訊息, 摘要文字]；沒有問題時回傳 null */
function problem(f, root) {
  if (f.closest('[hidden]') || f.offsetParent === null) return null;
  if (f.matches('.roster-group')) return $('.check:checked', f) ? null : ['請至少勾選 1 位入場施工人員', '入場施工人員未選'];
  const l = labelOf(f), i = $('.control input, .control textarea', f), s = $('.select', f), c = $('.control--chips', f), r = $('.range', f), up = $('[data-upload]', f), ch = $$('.choice input', f), req = $('.req', f), name = l.replace(/（.*/, '');
  if (ch.length && /我已閱讀並同意/.test(f.textContent) && !ch[0].checked) return ['請先閱讀並勾選同意', '大樓施工規範未勾選同意'];
  if (ch.length && /已確認此工程為本單位發包/.test(f.textContent) && !ch[0].checked) return ['請勾選確認後再送出', '未勾選確認'];
  const empty = i ? !i.value.trim() : s ? !selectValue(s) : c ? !$('.chip', c) : r ? !r.dataset.start : up ? true : ch.length ? !ch.some(x => x.checked) : false;
  if (req && empty && !(r && optionalDoc(f))) return [`請${i ? '輸入' : up ? '上傳' : '選擇'}${name}`, `${name}未${up ? '上傳' : i ? '填' : '選'}`];
  if (empty) return null; const v = i?.value.trim() ?? r?.dataset.start?.replaceAll('.', '-'), today = fmtDash(new Date());
  if (/信箱/.test(l) && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) return ['信箱格式不正確', '信箱格式錯誤'];
  if (/^身分證字號/.test(l) && !/^[A-Z][12]\d{8}$/.test(v) && !/^[A-Z0-9]{8,9}$/.test(v)) return ['身分證字號格式不正確（1 碼英文 + 9 碼數字）', '身分證字號格式錯誤'];
  if (l === '統一編號' && !/^\d{8}$/.test(v)) return ['統一編號須為 8 碼數字', '統一編號格式錯誤'];
  if (/^每日(開始|結束)時間$/.test(l) && !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) return ['請輸入 24 小時制時間，例如 08:00', `${l}格式錯誤`];
  if (l === '每日結束時間') { const s0 = $('input', fieldOf(root, '每日開始時間')).value; if (s0 && v <= s0) return ['結束時間需晚於開始時間', '每日結束時間錯誤']; if (v > '17:00') return ['超出可施工時段 08:00–17:00', '每日結束時間超出可施工時段']; }
  if (r && /有效期限|證照有效/.test(l) && !/保險/.test(l) && v < today) return [`已於 ${v} 到期，請上傳有效文件`, `${name}已過期`];
  if (f.dataset.renew && v <= f.dataset.renew) return [`目前為 ${f.dataset.renew}，請更新為新的${name}`, `${name}尚未更新`];
  if (/保險迄日/.test(l)) { const end = $('.range[data-end]', root)?.dataset.end?.replaceAll('.', '-'); if (end && v < end) return [`保險期間需涵蓋施工期間（至 ${end}）`, '保險期間未涵蓋施工期間']; }
  return null;
}
/** 必填與規則檢查。有問題時直接帶到第一個欄位；summary＝整頁表單，會啟動逐項引導 */
function validate(root, summary) {
  endGuide(); const bad = [];
  $$('.field, .roster-group', root).forEach(f => { f.classList.remove('is-invalid'); const p = problem(f, root); if (p) { fail(f, ...p); bad.push(f); } });
  if (bad.length) summary ? startGuide(root) : gotoField(bad[0]);
  return !bad.length;
}

/* ===== 逐項引導：帶到第一個未完成的欄位，完成後自動到下一個 ===== */
let guide = null; // { root, at, bar }
const invalids = root => $$('.field.is-invalid, .roster-group.is-invalid', root).filter(f => f.offsetParent);
function gotoField(f) {
  const t = f.matches('.roster-group') ? $('.check:not(:disabled)', f) : $('.control input:not([readonly]), .control textarea, button.control, .chip-add, [data-action="上傳"], .choice input', f) ?? f;
  f.scrollIntoView({ block: 'center', behavior: 'smooth' }); t.focus({ preventScroll: true }); f.classList.remove('is-target'); void f.offsetWidth; f.classList.add('is-target');
}
function startGuide(root) {
  const bar = make('div', { className: 'guide-bar', role: 'status' }), txt = make('span'), next = make('button', { type: 'button', className: 'btn btn--text btn--superior btn--sm', onclick: () => step(true) }, '下一項');
  bar.append(icon('close-circle-fill', 'icon-20 c-status-error'), txt, next); root.append(bar);
  const ob = new MutationObserver(() => { clearTimeout(guide?.timer); if (guide) guide.timer = setTimeout(() => recheck(true), 60); });
  guide = { root, bar, txt, next, ob }; ob.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-start', 'data-end', 'hidden'], characterData: true }); step(false);
}
function endGuide() { if (!guide) return; guide.ob.disconnect(); clearTimeout(guide.timer); guide.bar.remove(); guide = null; }
function drawGuide() { const left = invalids(guide.root); if (!left.length) { const root = guide.root; endGuide(); const b = $$('.btn--filled[data-action]', current.el).find(x => x.closest('.card-head, .action-bar')); toast(b ? `欄位都填好了，可以按「${b.textContent.trim()}」` : '欄位都填好了'); return; } guide.txt.textContent = `還有 ${left.length} 項：${(guide.at?.isConnected && left.includes(guide.at) ? guide.at : left[0]).dataset.why}`; guide.next.hidden = left.length < 2; }
/** 前往下一項：skip＝略過目前這項 */
function step(skip) { const left = invalids(guide.root); if (!left.length) return drawGuide(); const i = left.indexOf(guide.at); guide.at = skip && i >= 0 ? left[(i + 1) % left.length] : left[0]; gotoField(guide.at); drawGuide(); }
/** 欄位內容改變後重新檢查；advance＝完成後自動前往下一項 */
function recheck(advance) {
  if (!guide) return; const was = guide.at; invalids(guide.root).forEach(f => { const p = problem(f, guide.root); if (!p) { f.classList.remove('is-invalid', 'is-target'); } else if (f.dataset.error !== p[0]) fail(f, ...p); });
  if (!was?.classList.contains('is-invalid') && advance && !openPop) setTimeout(() => guide && !openPop && step(false), 200); else if (guide) drawGuide();
}
/** 依必填欄位計算填寫進度 */
function formProgress(el) {
  const p = $('.card-head .progress', el); if (!p) return; const all = $$('.field, .roster-group', el).filter(f => f.offsetParent && ($('.req', f) || f.matches('.roster-group') || /我已閱讀並同意/.test(f.textContent)) && !optionalDoc(f)), ok = all.filter(f => !problem(f, el)).length, v = all.length ? Math.round(ok / all.length * 100) : 0;
  p.value = v; if (p.nextElementSibling) p.nextElementSibling.textContent = `${v}%`;
}
function watchProgress(el) { let t; const run = () => { clearTimeout(t); t = setTimeout(() => el.isConnected && formProgress(el), 80); }; new MutationObserver(run).observe($('.content', el), { subtree: true, childList: true, attributes: true, attributeFilter: ['data-start', 'checked', 'class'] }); el.addEventListener('input', run); el.addEventListener('change', run); el.progress = run; }
function dialogAction(text) {
  const { d, id } = dialogs.at(-1);
  if (text === '取消' || text === '我已瞭解並同意') return closeDialog();
  if (text === '匯出名單') { const rows = $$('.table tr', d).map(r => [...r.cells].map(c => c.textContent.trim())), f = `緊急應變點名_${fmtDash(new Date())}.csv`; return void saveFile(f, csv(rows)); }
  if (id === 'm-doc-update' && text === '退回重填') return openReturnDoc();
  if (id === 'm-rollcall') return popconfirm($('[data-action="結束點名"]', d), '尚有人員未回報，確定結束點名？', () => { closeDialog(); toast('已結束點名，紀錄已保存'); });
  const filled = validate(d); if (id === 'm-special-work' && !checkRows(d).length) { $('.check-empty', d).classList.add('is-invalid'); if (filled) $('.check-empty', d).scrollIntoView({ block: 'center', behavior: 'smooth' }); return; } if (!filled) return;
  if (id === 'm-violation-rules' && !checkPoints($('input', fieldOf(d, '預設記點')), d)) return;
  saveSetting(id, d); closeDialog(); finish(id, d);
}
/** 退回文件更新：欄位形式與「確認文件更新」相同，下方多退回資訊 */
const DOC_UPDATE = { doc: '公共意外責任險', file: '公共意外責任險保單_2027.pdf', old: '2026-12-31', next: '2027-12-31' };
function openReturnDoc() {
  const c = CONTRACTORS.find(x => x.name === context) ?? CONTRACTORS[2], u = DOC_UPDATE, ro = { readonly: true }; context = c.name;
  const body = Field.input('文件', u.doc, ro)
    + `<div class="field files"><span class="field__label">新上傳文件</span><div class="file"><svg class="icon icon-18 c-text-primary"><use href="#i-attach_file"/></svg><span class="file__name">${u.file}</span><button type="button" class="icon-btn icon-btn--sm" data-file-download aria-label="下載"><svg class="icon icon-18 c-link-filled"><use href="#i-download"/></svg></button></div></div>`
    + Field.input('原有效期限', u.old, ro) + Field.input('新有效期限（承攬商填寫）', u.next, ro) + Field.select('審核人', '張經理（物業主管）', PEOPLE, { req: true })
    + Field.select('退回原因', '填寫的效期與文件不符', ['填寫的效期與文件不符', '文件不清晰', '承保範圍或金額不足', '被保險人名稱不符', '上傳錯誤文件'], { req: true }) + Field.area('退回說明', '請依保單記載的保險期間填寫有效期限，並重新上傳完整保單。', { req: true });
  showDialog({ title: `退回重填｜${c.name}`, body, actions: [{ text: '取消', kind: 'outlined' }, { text: '確定退回', kind: 'danger', run: d => {
    if (!validate(d)) return false;
    log(c.code, '退回文件更新', `${u.doc}：${selectValue($('[data-select="退回原因"]', d))}`); closeDialog(true); overrides.push({ id: context, card: /文件更新/ }); toast('已退回，承攬商將收到通知'); applyOverrides(current.id, current.el); return false; } }] });
}

/* ===== 動作 ===== */
/** 取得按鈕所屬資料，設定 context */
function contextFrom(el) {
  const row = el.closest('tbody tr'), card = el.closest('.task');
  if (row && row.closest('.table-card')) { context = row.dataset.id; return row; }
  if (card) { const ids = cardId(card); context = ids[0]; return card; }
  return null;
}
const runAction = text => act(make('button'), text);
/** 施工單的下一步 */
function orderAction(text, id) {
  context = id;
  if (text === '補件') return go(`supplement--${id}`);
  if (text === '繼續編輯') { draft = id; return go('application-new'); }
  if (text === '展延工期') return openDialog('m-extend');
  if (text === '審核') return go(`review-detail--${id}`);
  if (text === '驗收') { if (!COMPLETIONS.some(q => q.order === id)) { const o = order(id); COMPLETIONS.push({ order: id, time: `${o.period[1].slice(5)} 17:10`, check: '—', by: '—', status: '待排定' }); } return go(`completion-detail--${id}`); }
}
let draft = null;
function applyDraft(el) {
  const v = role === 'vendor', o = v ? vOrder(draft) : order(draft), copy = draftCopy; draftCopy = false; $('h1', el).textContent = copy ? '新增施工申請' : `${o.status === '租戶退回' ? '修改重送' : '編輯施工申請'}｜${o.id}`; el.draft = copy ? null : o.id; draft = null;
  const set = (l, v) => { const f = fieldOf(el, l), i = f && $('input', f), s = f && $('.select', f); if (i) i.value = v; else if (s) setSelect(s, v); }; set('工程名稱', o.name); if (v) { const t = Object.keys(V_TENANTS).find(k => V_TENANTS[k][0] === o.unit); if (t) { setSelect($('[data-select="發包單位（租戶）"]', el), t); pickTenant(el, t); } set('施工類型', o.type); const rg = $('.range[data-end]', el); if (o.period) setRange(rg, ...o.period.map(x => x.replaceAll('-', '.'))); return; } const c = contractorOf(o.contractor); set('承攬商', c?.name ?? `${o.contractor}有限公司`); const b = $('.control--chips', el); $$('.chip', b).forEach(x => x.remove()); addChip(b, o.place);
}
function submitApplication(asDraft) {
  const el = current.el, val = l => { const f = fieldOf(el, l), s = $('.select', f), i = $('input', f); return s ? selectValue(s) : i?.value.trim() ?? ''; };
  if (!asDraft && !validate(el, true)) return; const rg = $('.range[data-end]', el), id = el.draft ?? `CW-2026-${String(Math.max(...ORDERS.map(o => +o.id.slice(-4))) + 1).padStart(4, '0')}`, status = asDraft ? '草稿' : '審核中';
  if (role === 'vendor') return submitVendor(asDraft, id, val, rg);
  let o = order(id); if (!o) ORDERS.unshift(o = { id }); Object.assign(o, { unit: '物業管理中心', name: val('工程名稱') || '未命名工程', type: val('工程名稱') || val('施工類型'), contractor: short(val('承攬商')), place: $$('.chip', el).map(c => c.firstChild.textContent).join('、') || 'A棟', period: rg.dataset.start ? [rg.dataset.start, rg.dataset.end].map(x => x.replaceAll('.', '-')) : undefined, status, special: $$('[data-select="作業性質"]', el).map(s => selectValue(s).replace('作業', '')).filter(x => x && x !== '一般').join('、'), hours: `${val('每日開始時間')}–${val('每日結束時間')}` }); completeOrder(o);
  if (el.draft) overrides.push({ id, lists: ['applications', 'reviews'], status: [status, STATUS_COLOR[status]], card: asDraft ? null : /草稿/ }); else { addRow('applications', { '施工單編號': id, '施工類型': o.name, '狀態': { tag: status }, '動作': asDraft ? { action: '繼續編輯' } : '', '位置': o.place, '施工期間': o.period ? o.period.map(x => x.slice(5)).join(' ～ ') : '—', '承攬商': o.contractor }, id); }
  if (!asDraft && !(el.draft && LOGS[id])) addRow('reviews', { '施工單編號': id, '申請單位': o.unit, '狀態': { tag: status }, '動作': { action: '審核' }, '施工類型': o.type, '位置': o.place, '施工期間': o.period.map(x => x.slice(5).replace('-', '/')).join('–'), '承攬商': o.contractor, '特殊作業': o.special || '—' }, id);
  log(id, status, asDraft ? '暫存施工申請' : '送出施工申請'); cache.delete('application-new'); if (asDraft) { keepDraft(el, id); toast(`已暫存為草稿 ${id}`); return go(origin('applications')); } savedForms.delete(id); toast(`施工申請成功送出，單號 ${id}`); go(origin('applications'));
}
/** 保留填寫內容，之後點「繼續編輯」時還原 */
function keepDraft(el, id) { el.draft = id; $('h1', el).textContent = `編輯施工申請｜${id}`; savedForms.set(id, el); }
/** 承攬商端送出施工申請：先由租戶確認委託 */
function submitVendor(asDraft, id, val, rg) {
  const el = current.el, status = asDraft ? '草稿' : '待租戶確認', unit = V_TENANTS[val('發包單位（租戶）')]?.[0] ?? '—', place = $$('.chip', el).map(c => c.firstChild.textContent).join('、') || '—', fresh = !order(id) || !isMine(id);
  let o = order(id); if (!o) ORDERS.unshift(o = { id }); Object.assign(o, { unit, place, name: val('工程名稱') || '未命名工程', type: val('施工類型'), contractor: V_SHORT, period: rg.dataset.start ? [rg.dataset.start, rg.dataset.end].map(x => x.replaceAll('.', '-')) : undefined, status, special: $$('[data-select="作業性質"]', el).map(s => selectValue(s).replace('作業', '')).filter(x => x && x !== '一般').join('、'), hours: `${val('每日開始時間')}–${val('每日結束時間')}` }); completeOrder(o); V_VIEW[id] = { unit, place };
  if (fresh) { V_ORDERS.unshift({ id, unit, place, type: o.type, status, period: o.period }); addRow('v-applications', { '施工單編號': id, '施工類型': o.type, '狀態': { tag: status }, '動作': asDraft ? { action: '繼續編輯' } : '', '位置': place, '施工期間': dash(o.period), '發包單位': unit }, id); if (!asDraft) addRow('v-home', { '施工單': id, '施工類型': o.type, '位置': place, '施工期間': dash(o.period).replace(' ～ ', '–').replaceAll('-', '/'), '發包單位': unit, '狀態': { tag: status } }, id); }
  else { setMine(id, status, asDraft ? null : /草稿|退回|修改/); for (const [h, v] of [['位置', place], ['施工類型', o.type], ['施工期間', dash(o.period)], ['發包單位', unit]]) setCell('v-applications', id, h, v); }
  log(id, status, asDraft ? '暫存施工申請' : '送出施工申請，等候租戶確認委託', V_ME); cache.delete('v-application-new'); if (asDraft) { keepDraft(el, id); toast(`已暫存為草稿 ${id}`); return go(origin('v-applications')); } savedForms.delete(id); toast(`施工申請成功送出，單號 ${id}`); go(origin('v-applications'));
}
function act(btn, forced) {
  const text = forced ?? btn.dataset.action; if (text === '上傳') return upload(btn); if (btn.closest('.dialog')) return dialogAction(text);
  const page = current.id, src = contextFrom(btn), ids = src?.matches('.task') ? cardId(src) : [context];
  if (/^匯出/.test(text)) return openExport(page.endsWith('detail') ? $('h1', current.el).textContent : null);
  if (src === null && forced === undefined && !btn.isConnected) return;
  if (role === 'vendor' && !PAGES[page]?.auth && vendorAct(text, page, src, ids)) return;
  if (role === 'tenant' && !PAGES[page]?.auth && tenantAct(text, page, src, ids)) return;
  if (page === 'login' && text === '登入') {
    const [m, p] = $$('.auth input:not([type=checkbox])'), bad = [[m, !m.value.trim() ? '請輸入帳戶電子信箱' : !/^[^@\s]+@[^@\s]+$/.test(m.value.trim()) && '帳戶電子信箱格式不正確'], [p, !p.value && '請輸入密碼']].filter(([i, msg]) => { i.closest('.field').classList.toggle('is-invalid', !!msg); if (msg) i.closest('.field').dataset.error = msg; return msg; });
    if (bad.length) return bad[0][0].focus();
    loginRole = Object.keys(ROLES).find(k => ROLES[k].mail === m.value.trim()) ?? loginRole; if (loginRole === 'guard') return openShift(true); setRole(loginRole); go(ROLES[loginRole].home); if (loginRole === 'vendor') setTimeout(() => openDialog('m-v-notice'), 250); return;
  }
  if (page === 'forgot' && text === '寄送重設連結') { const m = $('.auth input').value; if (!/^[^@\s]+@[^@\s]+$/.test(m)) return toast('請輸入註冊時的電子信箱', 'info'); return go('forgot-sent'); }
  if (page === 'reset-password' && text === '更新密碼') { const [a, b] = $$('.auth input'); if (a.value.length < 8 || a.value !== b.value) return toast(a.value.length < 8 ? '密碼至少 8 個字元' : '兩次密碼不一致', 'info'); }
  if (/^register/.test(page) && /^(送出註冊|重新送出)$/.test(text)) return submitRegister();
  if (isApplication(page)) { if (text === '送出申請') return submitApplication(false); if (text === '暫存') return submitApplication(true); if (text === '新增作業項目') return addWorkItem(btn); if (text === '前往名冊新增') { const t = btn.closest('.col.gap-16, section').querySelector('h2').textContent; return go(/車輛/.test(t) ? 'vehicle-new' : /機具/.test(t) ? 'machine-new' : 'person-new'); } }
  if (/^(person|vehicle|machine)-new$/.test(page)) return text === '取消' ? go(backTo()) : saveRoster(page);
  if (page === 'review-detail' && text === '送出') { const v = $('.choice input[type=radio]:checked', current.el)?.value, p = $('[data-return-fields]', current.el).parentElement; return validate(p) && finish('review.' + v); }
  if (page === 'supplement' && text === '送出補件') return validate(current.el, true) && finish('supplement.送出補件');
  if (text === '新增施工申請') { cache.delete('application-new'); return go('application-new'); }
  if (/^(home|violations)$/.test(page) && src && /確認|退回改善/.test(text)) { const v = ids.find(i => /^VI/.test(i)) ?? context; return go(`violation-detail--${v}`); }
  if (page === 'home' && src) { if (text === '審核') return go(`review-detail--${context}`); if (text === '補件') return go(`supplement--${context}`); if (text === '結算') return go(`deposit-detail--${context}`); if (text === '審核復工') return go(`stop-detail--${context}`); }
  if (page === 'applications' && /補件|繼續編輯|展延工期/.test(text) && src) return orderAction(text, context);
  if (page === 'reviews' && src) { if (src.matches('.task')) reviewPreset = text === '退回' ? '退回' : '核准'; return go(`review-detail--${context}`); }
  if (page === 'acceptance' && text === '驗收') return go(`completion-detail--${context}`);
  if (page === 'deposits' && text === '結算') return go(`deposit-detail--${context}`);
  if (page === 'stop-work' && src) { if (text === '審核') return go(`stop-detail--${context}`); context = STOPS.find(s => ids.includes(s.id) || ids.includes(s.order))?.id ?? context; if (text === '退回') return popconfirm(btn, '確定退回復工申請？承攬商需補充改善資料後重新申請。', () => finish('stop-work.退回')); }
  if (page === 'stop-detail' && text === '退回') return popconfirm(btn, '確定退回復工申請？承攬商需補充改善資料後重新申請。', () => finish('stop-detail.退回'));
  if (page === 'contractors' && src?.matches('.task')) { const c = CONTRACTORS.find(x => ids.includes(x.name)); context = c.name; if (text === '前往處理') return go(`contractor-info--${c.code}`); if (text === '退回') return openReturnDoc(); }
  if (page === 'registrations' && src) { const r = REGISTRATIONS.find(x => ids.includes(x.name)), ten = r.kind === '租戶'; context = r.name; return go(`${ten ? 'registration-tenant' : 'registration-detail'}--${r.code}`); }
  if (page === 'close-detail' && text === '結案') return popconfirm(btn, '確定結案？結案後會撤銷所有門禁權限。', () => finish('close-detail.結案'));
  if (RESULTS[`${page}.${text}`]) return finish(`${page}.${text}`);
  const to = ACTIONS[`${page}.${text}`] ?? ACTIONS[text]; if (!to) return console.warn('未設定的動作', page, text); to.startsWith('m-') ? openDialog(to) : go(to);
}
let reviewPreset = null;
function applyReviewPreset(el) { const r = $$('.choice input[type=radio]', el).find(x => x.value === reviewPreset); if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); } reviewPreset = null; }
function submitRegister() {
  const el = current.el; if (!validate(el, true)) return; const val = l => { const f = fieldOf(el, l); return f ? $('input', f)?.value ?? $$('.chip', f).map(c => c.firstChild.textContent).join('、') : ''; }, ten = current.id === 'register-tenant', name = val('公司全稱') || val('公司名稱'), code = 'R' + pad2(REGISTRATIONS.length + 1), pw = $$('input[type=password]', el); if (pw.length > 1 && pw[0].value !== pw[1].value) return toast('兩次輸入的密碼不一致', 'info');
  if (!REGISTRATIONS.some(r => r.name === name && r.status === '待審核')) { const r = { code, name, kind: ten ? '租戶' : '承攬商', tax: val('統一編號'), service: ten ? $$('.chip', el).map(c => c.firstChild.textContent).join('、') || 'A棟' : val('服務項目／專利技術'), contact: val('業務聯絡人') || val('聯絡人'), mobile: val('聯絡人手機'), time: now(), status: '待審核' }; REGISTRATIONS.unshift(r); addRow('registrations', { '公司名稱': name, '帳號類型': { tag: r.kind }, '統一編號': r.tax, '服務項目／承租位置': r.service, '業務聯絡人': r.contact, '聯絡人手機': r.mobile, '申請時間': r.time.slice(5), '狀態': { tag: '待審核' }, '動作': { action: '審核' } }, name); }
  go('register-done');
}
/** 新增名冊資料前所在的頁面 */
const backTo = () => { const p = history_.findLast(h => !/^(person|vehicle|machine)-new$/.test(h)); return /^v-(people|vehicles|machines)$|application-new$/.test(p) ? p : role === 'vendor' ? 'v-people' : 'application-new'; };
/** 新增人員／車輛／機具：加入施工申請的入場名單 */
function saveRoster(page) {
  const el = current.el; if (!validate(el, true)) return; const val = l => { const f = fieldOf(el, l), s = f && $('.select', f); return s ? selectValue(s) : f ? $('input', f)?.value ?? '' : ''; }, k = { 'person-new': 0, 'vehicle-new': 1, 'machine-new': 2 }[page];
  const name = [val('姓名'), val('車牌號碼'), val('機具種類')][k], sub = [`${val('職工別')} · ${short(val('所屬公司'))}`, `${val('車輛類型')} · ${val('廠牌型號')}`, `${val('設備編號')} · ${val('廠牌型號')}`][k];
  const back = backTo(); if (role === 'vendor') { const [, nm] = addRoster(page, val); if (!isApplication(back)) { cache.delete(page); toast(`已新增 ${nm}，並加入名冊`); return go(back); } }
  const host = cache.get(back), list = host && $$('.roster-list', host)[k];
  if (list) { const r = list.lastElementChild.cloneNode(true); $('strong', r).textContent = name; $('.roster__info span', r).textContent = sub; $$('.qual .tag', r).forEach(t => t.outerHTML = tagHtml('有效')); const c = $('.check', r); c.disabled = false; c.checked = true; c.id += 'n' + list.children.length; list.append(r); countRoster(host); }
  cache.delete(page); toast(`已新增 ${name}，並加入入場名單`); go(back); if (list) setTimeout(() => list.lastElementChild.scrollIntoView({ block: 'center' }), 80);
}
let copySeq = 0;
function addWorkItem() {
  endGuide(); const items = $$('.work-item', current.el), c = items.at(-1).cloneNode(true); copySeq++;
  $$('[id]', c).forEach(i => { const n = `${i.id}-c${copySeq}`; $(`[for="${i.id}"]`, c)?.setAttribute('for', n); i.id = n; }); $$('.select', c).forEach(s => setSelect(s, '')); $$('input', c).forEach(i => i.value = ''); $$('.range', c).forEach(r => setRange(r, '')); $$('.is-invalid', c).forEach(f => f.classList.remove('is-invalid')); $$('.files', c).forEach(f => { $$('.file', f).forEach(x => x.remove()); f.append(uploadButton()); });
  items.at(-1).after(c); renumber(); c.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
const renumber = () => $$('.work-item', current.el).forEach((w, i) => { $('span, p', w).textContent = '作業項目 ' + (i + 1); });
function upload(btn) {
  const box = btn.closest('[data-upload]') ?? btn, f = box.closest('.field');
  if (box.dataset.upload === 'image') return askFile(btn, 'image/*', '示範', (n, file) => { const p = make('span', { className: 'photo' }); box.before(p); if (file) { p.dataset.src = URL.createObjectURL(file); p.style.backgroundImage = `url(${p.dataset.src})`; } else { p.dataset.src = sceneSvg('demo' + box.parentElement.children.length); p.style.backgroundImage = `url("${p.dataset.src}")`; } });
  askFile(btn, '', sampleFile(f), n => { f?.classList.remove('is-invalid'); const row = fileRow(n); if (/^[vt]-company$/.test(current.id)) row.dataset.new = ''; box.replaceWith(row); });
}
function countRoster(root) {
  $$('.roster-list', root).forEach(l => { const p = l.parentElement.querySelector('.row.jc-sb > span, .row.jc-sb > p'); if (!p) return; const m = p.textContent.match(/^已選 \d+ (\S)(.*)$/); if (m) p.textContent = `已選 ${$$('.check:checked', l).length} ${m[1]}${m[2]}`; });
}
function openRosterRow(r) {
  if (!$('.roster__detail', r)) {
    const name = $('strong', r).textContent, sub = $('.roster__info span', r).textContent, g = rng(name), k = $$('.roster-list', current.el).indexOf(r.parentElement);
    const rows = [[['身分證／居留證號', `${pick(g, [...'ABFHN'])}${1 + hash(name) % 2}${100 + hash(name) % 899}***${100 + hash(sub) % 899}`], ['國籍', /泰國/.test(sub) ? '泰國' : '本國籍']], [['保險有效期限', '2027-08-31'], ['檢驗有效期限', '2027-05-31']], [['合格證有效期限', '2027-01-15'], ['保險有效期限', '2027-04-30']]][k] ?? [], files = [['身分證正面', '身分證反面', '勞保證明', '證照'], ['行車執照', '檢驗報告', '保險單'], ['合格證', '保險單', '設備照片']][k] ?? [];
    const d = make('div', { className: 'roster__detail' }); d.innerHTML = rows.map(([a, b]) => `<div class="dl__row"><dt>${a}</dt><dd>${b}</dd></div>`).join('') + `<div class="row gap-16">${files.map(t => `<button type="button" class="link" data-attachment><svg class="icon icon-14"><use href="#i-link-04"/></svg>${t}</button>`).join('')}</div>`; r.append(d);
  }
  r.classList.toggle('is-open');
}
function viewRow(tr) {
  const id = tr.dataset.id, p = current.id; contextFrom(tr); if (role === 'vendor') return vendorView(tr, p); if (role === 'tenant') return tenantView(id);
  switch (p) {
    case 'inspections': return openTask(TASKS.find(t => t.id === id));
    case 'inspection-records': return go(`inspection-detail--${id}`); case 'violations': case 'contractor-violations': return go(`violation-detail--${id}`); case 'stop-work': return go(`stop-detail--${id}`); case 'acceptance': return go(`completion-detail--${id}`); case 'acceptance-records': return go(`acceptance-detail--${id}`); case 'deposits': return go(`deposit-detail--${id}`); case 'closed': return go(`close-detail--${id}`);
    case 'registrations': { const r = REGISTRATIONS.find(x => x.name === id); return go(`${r.kind === '租戶' ? 'registration-tenant' : 'registration-detail'}--${r.code}`); }
    case 'contractors': case 'report-safety': return go(`contractor-info--${CONTRACTORS.find(c => c.name === id).code}`); case 'tenants': return go(`tenant-detail--${TENANTS.find(t => t.name === id).code}`);
    case 'contractor-roster': return openPerson(tr); case 'forms': return openDoc(id + '.pdf'); case 'report-audit': return openPackage(tr); case 'report-log': return openLogEntry(tr); case 'entry-live': case 'entry-log': case 'entry-exceptions': case 'report-entry': return openEntry(tr);
    default: if (order(id)) go(`application-record--${id}`);
  }
}

/* ===== 事件（委派） ===== */
document.addEventListener('click', e => {
  const q = s => e.target.closest(s); let b;
  if (q('.calendar, .popconfirm, .info-card, .menu')) return;
  if (b = q('[data-close]')) return closeDialog();
  if (b = q('.card-head .tabs a')) { e.preventDefault(); return location.replace(b.getAttribute('href')); }
  if (b = q('[data-back]')) { if (PAGES[current.id]?.auth) return go('login'); history_.pop(); while (/^contractor-/.test(current.id) && /^contractor-/.test(history_.at(-1)) && history_.at(-1).endsWith(`--${current.rec}`)) history_.pop(); const prev = history_.pop(); return go(prev && !PAGES[prev.split('--')[0]]?.auth ? prev : ROLES[role].home); }
  if (b = q('[data-doc]')) return openDoc(b.dataset.doc);
  if (b = q('[data-role]')) { // 示範身分：切換裝置外框，並帶入假帳號與密碼
    loginRole = b.dataset.role; demoPick = `${b.dataset.device}.${loginRole}`; setDevice(b.dataset.device); if (loginRole === 'worker') return current.id === 'w-login' ? demoRoles($('.auth', current.el)) : go('w-login'); if (current.id !== 'login') return go('login');
    fillDemo(); return;
  }
  if (b = q('.segmented__item')) {
    $$('.segmented__item', b.parentElement).forEach(x => { x.classList.toggle('is-active', x === b); x.setAttribute('aria-selected', String(x === b)); }); if (b.dataset.checkItem) return;
    if (current.id === 'contractor-roster') return rosterTable(current.el, byId(CONTRACTORS, current.rec), b.textContent.slice(0, 2));
    const st = tables.get(current.el); if (st) applySegment(st, b.textContent);
    if (/^report/.test(current.id)) { const r = $('.toolbar .range', current.el), y = 2026, span = { '本月': ['12.01', '12.16'], '本季': ['10.01', '12.31'], '今年': ['01.01', '12.31'] }[b.textContent]; if (r && span) setRange(r, `${y}.${span[0]}`, `${y}.${span[1]}`); filterReport(current.el, current.id); if (b.textContent === '自訂' && r) openRange(r, () => filterReport(current.el, current.id)); } return;
  }
  if (b = q('.select:not(.pagination .select)')) { const d = b.closest('.dialog'); return openSelect(b, d?.dataset.id ?? current.id, d ?? current.el); }
  if (b = q('.range')) { const page = current.el, d = b.closest('.dialog'); if (openPop?.anchor === b) return closePopover(); return openRange(b, () => { if (d) return; if (b.closest('.toolbar')) { const st = tables.get(page); if (/^report/.test(current.id)) filterReport(page, current.id); if (st) { st.filters.range = b.dataset.start ? [b.dataset.start, b.dataset.end] : null; st.page = 1; drawTable(st); } } else if (current.id === 'calendar') { ganttStart = parseDay(b.dataset.start) ?? new Date(2026, 11, 8); drawGantt(page); } else autoExpiry(b); }); }
  if (b = q('.chip-add')) { if (current.id === 'v-application-new' && !b.closest('.dialog') && !selectValue($('[data-select="發包單位（租戶）"]', current.el))) return toast('請先選擇發包單位', 'info'); return openChips(b); }
  if (b = q('.chip__x')) return b.parentElement.remove();
  if (b = q('.th-sort')) return sortTable(b, current.el);
  if (b = q('[data-row-download]')) { const tr = b.closest('tr'); return current.id === 'report-audit' ? openPackage(tr) : openDoc(tr.dataset.id + '.pdf'); }
  if (b = q('[data-row-disable], [data-row-enable]')) return toggleForm(b);
  if (b = q('[data-row-delete]')) { const tr = b.closest('tr'), st = tables.get(current.el), n = cellText(tr, 0); return popconfirm(b, `確定刪除「${n}」？刪除後無法復原。`, () => { st.rows = st.rows.filter(r => r !== tr); drawTable(st); toast(`已刪除「${n}」`); }); }
  if (b = q('[data-row-view]')) { const tr = b.closest('tr'); if (b.closest('.table-card')) return viewRow(tr); return openDoc(tr.cells[1].textContent); }
  if (b = q('[data-remove-item]')) { const w = b.closest('.work-item, .file') ?? b.closest('.row'); if (w.matches('.work-item')) { if ($$('.work-item', current.el).length < 2) return toast('至少需要 1 個作業項目', 'info'); return popconfirm(b, '確定刪除此作業項目？', () => { w.remove(); renumber(); }); } return w.remove(); }
  if (b = q('[data-file-remove]')) { const f = b.closest('.file'); return f.replaceWith(uploadButton()); }
  if (b = q('[data-file-download]')) return openDoc($('.file__name', b.parentElement).textContent);
  if (b = q('.file__name')) return openDoc(b.textContent);
  if (b = q('[data-attachment]')) return openDoc(`${b.textContent.trim()}_${$('strong', b.closest('.roster')).textContent}.pdf`);
  if (b = q('.photo--add')) return upload(b);
  if (b = q('.photo')) return openPhoto(b);
  if (b = q('.roster__toggle, .roster__info')) return openRosterRow(b.closest('.roster'));
  if (b = q('[data-export]')) return openExport();
  if (b = q('[data-cal]')) { ganttStart = addDays(ganttStart, +b.dataset.cal * 7); return drawGantt(current.el); }
  if (b = q('.bar')) return openBar(b);
  if (b = q('.pin')) return openPin(b);
  if (b = q('[data-tenant-toggle]')) { const t = byId(TENANTS, current.rec), off = t.status === '停用', run = () => { t.status = off ? '正常' : '停用'; overrides.push({ id: t.name, lists: ['tenants'], status: [t.status, STATUS_COLOR[t.status]] }); toast(off ? '帳號已啟用' : '帳號已停用'); route(); }; return off ? run() : popconfirm(b, `確定停用「${t.name}」？停用後該租戶無法登入與確認委託。`, run); }
  if (q('[data-tenant-edit]')) { const t = byId(TENANTS, current.rec); const d = showDialog({ title: '編輯承租位置', body: `<div class="field">${Field.label('確認承租位置', true)}<div class="control control--chips" data-multi="確認承租位置"><button type="button" class="chip-add" aria-label="新增">＋</button></div></div>`, actions: [{ text: '取消', kind: 'outlined' }, { text: '儲存', run: d => { if (!validate(d)) return false; t.place = $$('.chip', d).map(c => c.firstChild.textContent).join('、'); setCell('tenants', t.name, '承租位置', t.place); toast('已更新承租位置'); closeDialog(); route(); return false; } }] }); t.place.split('、').forEach(p => addChip($('.control--chips', d), p)); return; }
  if (b = q('[data-action]')) return act(b);
  if (b = q('a, button, input, textarea, label')) { if (b.textContent.trim() !== '忘記密碼？') return; }
  if (b = q('span, p')) {
    const t = b.textContent.trim(), row = b.parentElement;
    if (t === '＋ 新增題目') return openDialog('m-question'); if (t === '前往下載') return go(role === 'vendor' ? 'v-forms' : 'forms'); if (t === '檢視' && q('.dialog')) return openDoc('大樓施工規範.pdf'); if (t === '更換影片') return askFile(b, 'video/*', '01_大樓施工規範_v2.mp4｜06:32', n => row.firstElementChild.textContent = n);
    if (q('.dialog') && t === '＋ 新增項目') return addCheck(b); if (q('.dialog') && t === '刪除') { const d = q('.dialog'); checkBox(d); row.remove(); return recount(d); } if (/^⋯ 其餘 \d+ 項$/.test(t)) return expandChecks(b);
    if (t === '全部標為已讀') return;
  }
  if (b = q('[data-go]')) return go(b.dataset.go);
  if (chartInfo(e)) return;
  if (b = q('.kpis > .kpi')) { if (!$('.row', b)) return openKpi(b); }
  if (b = q('.task__body')) { if (role === 'vendor') return vendorCard(b.parentElement, current.id); if (role === 'tenant') return tenantView(cardId(b.parentElement)[0]); const c = b.parentElement, a = $$('.task__action', c).at(-1); contextFrom(a); const v = cardId(c); const x = VIOLATIONS.find(y => v.includes(y.id)); if (x) return go(`violation-detail--${x.id}`); const s = STOPS.find(y => v.includes(y.id) || (/復工|動火作業未備/.test(c.textContent) && v.includes(y.order))); if (s) return go(`stop-detail--${s.id}`); const r = REGISTRATIONS.find(y => v.includes(y.name)); if (r && current.id === 'registrations') return go(`${r.kind === '租戶' ? 'registration-tenant' : 'registration-detail'}--${r.code}`); const k = CONTRACTORS.find(y => v.includes(y.name)); if (k) return go(`contractor-info--${k.code}`); const o = order(v.find(y => /^CW/.test(y))); return o && go(`application-record--${o.id}`); }
  if (b = q('tr[data-order]')) return go(`application-record--${b.dataset.order}`);
  if (b = q('.table-card tbody tr')) { if (!q('.td-check') && !$('[data-row-view]', b)) return viewRow(b); } // 有眼睛的列表只由眼睛開啟；沒有眼睛的（例如表單、稽核資料包）點整列開啟
});
/** 發證日期改變時自動推算到期日 */
function autoExpiry(b) { const f = b.closest('.field'), n = f.nextElementSibling ?? f.parentElement.nextElementSibling, l = n && $('.field__label', n)?.textContent; if (/系統計算/.test(l ?? '')) { const d = parseDay(b.dataset.start), r = $('.range', n), i = $('input', n), v = d ? fmtDot(new Date(d.getFullYear() + 3, d.getMonth(), d.getDate())) : ''; if (r) setRange(r, v); else if (i) i.value = v.replaceAll('.', '-'); } }
const recount = d => { const rows = checkRows(d).filter(r => !r.hidden); rows.forEach((r, i) => $$('span, p', r)[0].textContent = i + 1); const h = $$('span, p, h2', d).find(x => /^作業前檢點項目/.test(x.textContent)), more = +($$('span, p', d).find(x => /^⋯ 其餘/.test(x.textContent))?.textContent.match(/\d+/)?.[0] ?? 0); if (h) { h.textContent = `作業前檢點項目（${rows.length + more} 項）`; emptyChecks(d, !rows.length); } };
/** 沒有檢點項目時的提示列 */
const emptyChecks = (d, on) => { const box = checkBox(d); $('.check-empty', d)?.remove(); if (on && box) box.append(make('p', { className: 'check-empty' }, '尚無檢點項目，請點選「＋ 新增項目」建立')); };
function addCheck(b, text) { const d = b.closest('.dialog'), add = t => { const last = checkRows(d).at(-1), r = checkRow(d, t); last ? last.after(r) : checkBox(d).prepend(r); recount(d); }; if (text) return add(text); showDialog({ title: '新增檢點項目', body: Field.input('檢點項目', '', { req: true }), actions: [{ text: '取消', kind: 'outlined' }, { text: '新增', run: x => { if (!validate(x)) return false; add($('input', x).value.trim()); } }] }); }
function expandChecks(b) { const d = b.closest('.dialog'), ext = ['作業區張貼動火許可證', '電焊機接地與漏電斷路器正常', '通知中控室暫停該區偵煙回路']; const row = b.closest('.row') ?? b; b.remove(); ext.forEach(t => addCheck({ closest: () => d }, t)); if (row !== b && !row.textContent.trim()) row.remove(); }
document.addEventListener('change', e => {
  const t = e.target; if (guide?.root.contains(t)) { const text = t.matches('.control input, .control textarea'); setTimeout(() => { const a = document.activeElement, moved = text && a !== t && guide?.root.contains(a); if (guide) recheck(!moved); }, 30); }
  if (t.matches('[data-check-all], .toolbar .choice input')) { const st = tables.get(current.el); $$('[data-check-row]', st.body).forEach(c => c.checked = t.checked); return syncChecks(st); }
  if (t.matches('[data-check-row]')) return syncChecks(tables.get(current.el));
  if (t.matches('.roster .check')) return countRoster(current.el);
  if (t.type === 'radio' && current.id === 'review-detail') { $('[data-return-fields]', current.el).hidden = t.value === '核准'; return; }
  if (t.type === 'radio' && /^register/.test(current.id) && /承攬商|租戶/.test(t.value)) return go(t.value === '租戶' ? 'register-tenant' : 'register');
  if (t.type === 'radio' && t.closest('.dialog')?.dataset.id === 'm-violation-new' && LEVEL_RULES[t.value]) { const d = t.closest('.dialog'), r = LEVEL_RULES[t.value]; $('input', fieldOf(d, '記點（依違規類型帶出）')).value = `${r[3]} 點`; const x = $$('.choice input[type=radio]', d).find(i => i.value === r[0]); if (x) x.checked = true; }
  if (t.type === 'radio' && isApplication(current.id) && t.value === '承攬') { const f = fieldOf(current.el, '上包（再承攬時填寫）'); if (f) f.style.visibility = 'hidden'; } else if (t.value === '再承攬') { const f = fieldOf(current.el, '上包（再承攬時填寫）'); if (f) f.style.visibility = ''; }
});
document.addEventListener('input', e => { if (guide) recheck(false); else e.target.closest('.field.is-invalid')?.classList.remove('is-invalid'); const d = e.target.closest('.dialog'); if (d?.dataset.id === 'm-violation-rules' && e.target.closest('.field') === fieldOf(d, '預設記點')) checkPoints(e.target, d); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if ($('#viewer')) closeViewer(); else if (dialogs.length && dialogs.at(-1).id !== 'm-v-notice') closeDialog(); }
  if (e.key === 'Tab' && dialogs.length && !openPop) { const f = $$('button, input, textarea, a[href]', dialogs.at(-1).d).filter(x => !x.disabled && x.offsetParent); if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); } }
  if (e.key === 'Enter' && guide && e.target.matches('.control input')) { e.preventDefault(); e.target.blur(); }
  if (e.key === 'Enter' && e.target.matches('.auth input:not([type=checkbox])')) $('.auth .btn--filled')?.click();
  if (/^(Enter| )$/.test(e.key) && e.target.matches('.photo, .stat')) { e.preventDefault(); e.target.click(); }
});
function toggleForm(b) {
  const tr = b.closest('tr'), off = 'off' in tr.dataset, n = cellText(tr, 0), tag = $('.tag', tr);
  const run = () => { off ? delete tr.dataset.off : tr.dataset.off = ''; tag.textContent = off ? '啟用' : '停用'; tag.className = 'tag tag--' + (off ? 'success' : 'inactive'); b.setAttribute('aria-label', off ? '停用' : '啟用'); $('use', b).setAttribute('href', off ? '#i-block-2' : '#i-task-done-01'); toast(off ? `已啟用「${n}」` : `已停用「${n}」`); };
  off ? run() : popconfirm(b, `確定停用「${n}」？停用後申請端將無法下載此表單。`, run);
}

/* ===== 申請單版型：桌面固定表頭、手機固定底部按鈕列 ===== */
/** 手機寬度時，表頭改成 App-Bar，按鈕移到底部按鈕列；回到桌面寬度時移回（見 mobile.js） */
function placeActions() { if (current?.el) { mobileLayout(current.el, current.id); $$('.task-list', current.el).forEach(todoCarousel); } }
function syncHead() {
  const h = $('.card-head--fixed', current?.el); if (!h?.isConnected) return; const box = current.el.closest('.main') ?? (device ? auth : document.documentElement), top = box === main ? main.getBoundingClientRect().top : view.y;
  h.classList.toggle('is-stuck', box.scrollTop > 0 && h.getBoundingClientRect().top <= top + 1 + ($(':scope > .page-tabs', current.el)?.offsetHeight ?? 0)); box.style.scrollPaddingTop = phone.matches ? '' : `${h.offsetHeight + 16}px`;
}
main.addEventListener('scroll', syncHead, { passive: true }); auth.addEventListener('scroll', syncHead, { passive: true }); addEventListener('scroll', syncHead, { passive: true }); addEventListener('resize', syncHead);

/* ===== 頁首 ===== */
$('#nav-toggle').onclick = () => app.classList.toggle('is-collapsed');
const readNotes = { property: new Set(), vendor: new Set(), tenant: new Set() };
$('#btn-notify').onclick = async e => {
  const b = e.currentTarget, el = make('div', { className: 'panel-pop' }), vendor = role === 'vendor'; el.innerHTML = await fragment({ vendor: 'v-notifications', tenant: 't-notifications' }[role] ?? 'notifications'); if (vendor) $$('p, span', el).forEach(x => { if (!x.children.length) x.textContent = x.textContent.replace('CW-2026-0119', 'CW-2026-0113'); }); const items = $$('.item', el);
  const read = readNotes[role], to = t => role === 'tenant' ? tenantNote(t) : vendor ? (/0133/.test(t) ? 'v-record--CW-2026-0133' : /VI-/.test(t) ? 'v-improve--VI-1215-01' : /0130/.test(t) ? 'v-record--CW-2026-0130' : /王建國/.test(t) ? 'v-person-edit--P03' : 'v-recompletion--CW-2026-0113') : /ST-/.test(t) ? 'stop-detail--ST-1213-01' : /VI-/.test(t) ? 'violation-detail--VI-1215-01' : /0131/.test(t) ? 'review-detail--CW-2026-0131' : /全興/.test(t) ? 'contractor-info--C02' : 'contractor-info--C03';
  const mark = i => { i.style.background = 'none'; const d = $('.dot', i); if (d) d.style.visibility = 'hidden'; }, sync = () => b.classList.toggle('has-dot', read.size < 3);
  items.forEach((i, n) => { i.dataset.note = ''; if (read.has(n)) mark(i); i.onclick = () => { if (n < 3) read.add(n); sync(); closePopover(); go(to(i.textContent)); }; });
  const all = $$('span, p', el).find(x => x.textContent === '全部標為已讀'); if (all) { all.style.cursor = 'pointer'; all.onclick = () => { items.forEach(mark); [0, 1, 2].forEach(n => read.add(n)); sync(); }; } popover(b, el, { align: 'right' });
};
$('#btn-account').onclick = async e => {
  const b = e.currentTarget, el = make('div', { className: 'panel-pop' }); el.innerHTML = await fragment('account'); el.firstElementChild.style.width = '238px'; const R = ROLES[role]; [R.name, R.title, R.mail].forEach((t, i) => { $$('span, p', el)[i].textContent = t; });
  $$('hr', el).slice(1).forEach(x => x.remove());
  $$('span, p', el).filter(x => x.textContent === '登出').forEach(x => { const r = x.parentElement; r.style.cursor = 'pointer'; r.tabIndex = 0; r.onclick = () => { closePopover(); go('login'); }; r.onkeydown = k => k.key === 'Enter' && r.onclick(); }); popover(b, el, { align: 'right' });
};
addEventListener('offline', () => showState('offline')); addEventListener('online', () => { if (current?.id === 'state-offline') { toast('已恢復連線'); go(retryHash); } });

$('a[href="#calendar"]').addEventListener('click', e => { if (role !== 'property') { e.preventDefault(); vendorSchedule(e.currentTarget); } });

/* ===== 啟動 ===== */
(async () => {
  try { $('#icons').innerHTML = window.FRAGMENTS ? window.FRAGMENTS.icons : await (await fetch('assets/icons.svg')).text(); } catch { return showState('offline'); }
  addEventListener('hashchange', route); await route();
})();

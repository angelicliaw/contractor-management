/* 由程式產生的彈窗：Figma 沒有獨立畫面的互動，沿用既有元件樣式補上 */
let fieldSeq = 0;
const fid = () => `dyn-${++fieldSeq}`;
const dtWidth = names => { const n = Math.max(0, ...names.map(k => /^[\x20-\x7e]+$/.test(k) ? k.length / 2 : k.length)); return n > 6 ? ` style="--dt:${n * 14 + 16}px"` : ''; };
const Field = {
  label: (l, req) => `<span class="field__label">${req ? '<i class="req">*</i>' : ''}${esc(l)}</span>`,
  input: (l, v = '', { req, readonly, unit } = {}) => { const i = fid(); return `<label class="field" for="${i}">${Field.label(l, req)}<span class="control${readonly ? ' control--plain' : ''}"><input id="${i}" type="text" value="${esc(v)}"${readonly ? ' readonly' : ''}>${unit ? `<span class="control__unit">${unit}</span>` : ''}</span></label>`; },
  area: (l, v = '', { req } = {}) => { const i = fid(); return `<label class="field" for="${i}">${Field.label(l, req)}<span class="control control--area"><textarea id="${i}">${esc(v)}</textarea></span></label>`; },
  select: (l, v, options, { req } = {}) => { OPTIONS[l] ??= options; return `<div class="field">${Field.label(l, req)}<button type="button" class="control select" data-select="${esc(l)}" aria-haspopup="listbox"><span class="select__value">${esc(v)}</span><svg class="icon icon-20 c-text-quaternary"><use href="#i-keyboard_arrow_down"/></svg></button></div>`; },
  date: (l, v = '', { req } = {}) => `<div class="field">${Field.label(l, req)}<button type="button" class="control range range--single" data-range="date" data-start="${v}"><span>${v || '年／月／日'}</span><svg class="icon icon-20 c-text-quaternary"><use href="#i-calendar_today"/></svg></button></div>`,
  radios: (l, items, on, req) => { const n = fid(); return `<fieldset class="field choices"><legend class="field__label">${req ? '<i class="req">*</i>' : ''}${esc(l)}</legend><div class="choices__row">${items.map(t => `<label class="choice"><input type="radio" id="${fid()}" name="${n}" value="${esc(t)}"${t === on ? ' checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div></fieldset>`; },
  checks: (l, items, off = []) => `<fieldset class="field choices"><legend class="field__label">${esc(l)}</legend><div class="choices__row">${items.map(t => `<label class="choice"><input type="checkbox" id="${fid()}" value="${esc(t)}"${off.includes(t) ? '' : ' checked'}><span>${esc(t)}</span></label>`).join('')}</div></fieldset>`,
  /** 欄位名稱的寬度依最長的名稱調整；同一彈窗有多個清單時傳入 names，讓各清單對齊 */
  dl: (rows, names = rows.map(r => r[0])) => `<div class="col py-8 pl-20 bg-surface-background r-8"><dl class="dl"${dtWidth(names)}>${rows.map(([k, v]) => `<div class="dl__row dl__row--lined"><dt>${esc(k)}</dt><dd>${v?.tag ? tagHtml(v.tag) : esc(v)}</dd></div>`).join('')}</dl></div>`,
  title: t => `<h3 class="section-title">${esc(t)}</h3>`,
};
/** actions：[{ text, kind: 'filled'|'outlined'|'danger', run(d) }]；run 回傳 false 時不關閉。檢視用的彈窗左上角已有關閉鍵，不另放「關閉」按鈕 */
function showDialog({ title, width = 480, body, actions = [], id = 'dynamic' }) {
  closePopover();
  const d = make('div', { className: 'dialog' }); d.dataset.id = id; d.style.setProperty('--w', width + 'px'); d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', title);
  const x = make('button', { type: 'button', className: 'icon-btn' }, icon('close-line', 'c-text-tertiary')); x.dataset.close = ''; x.setAttribute('aria-label', '關閉');
  const bs = actions.map(a => make('button', { type: 'button', className: `btn ${{ filled: 'btn--filled btn--superior', danger: 'btn--filled btn--danger', outlined: 'btn--outlined btn--subordinate' }[a.kind ?? 'filled']}`, onclick: () => { if (a.run?.(d) !== false) closeDialog(); } }, a.text));
  const b = make('div', { className: 'dialog__body' }); if (typeof body === 'string') b.innerHTML = body; else b.append(body);
  d.append(make('header', { className: 'dialog__head' }, x, make('h2', {}, title), ...bs), b); mountDialog(d, id); return d;
}

/* ===== 檔案輸出：線上版走 Claude 的下載功能，單檔版用瀏覽器下載 ===== */
async function saveFile(filename, text, type = 'text/csv') {
  const data = new Blob([type === 'text/csv' ? '\ufeff' + text : text], { type: type + ';charset=utf-8' });
  try {
    const dl = window.claude?.use && await window.claude.use('downloads');
    if (dl) { await dl.save({ filename, data }); return toast(`已下載 ${filename}`); }
    if (window.claude?.use) return toast('這個檢視環境不支援下載，請改用單檔版', 'info');
    const a = make('a', { href: URL.createObjectURL(data), download: filename }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast(`已下載 ${filename}`);
  } catch { toast('已取消下載', 'info'); }
}
const csv = rows => rows.map(r => r.map(c => /[",\n]/.test(c) ? `"${String(c).replaceAll('"', '""')}"` : c).join(',')).join('\r\n');
/** 模擬產生進度，完成後出現下載按鈕 */
function runProgress(d, name, onSave) {
  $('.dialog__body', d).innerHTML = `<div class="col gap-12"><p>正在產生「${esc(name)}」…</p><progress class="progress w-full" max="100" value="0"></progress></div>`; $$('.dialog__head .btn', d).forEach(b => b.hidden = true);
  let v = 0; const t = setInterval(() => { if (!d.isConnected) return clearInterval(t); v += 20; $('progress', d).value = v; if (v < 100) return; clearInterval(t);
    $('.dialog__body', d).innerHTML = `<div class="done"><svg class="icon c-status-success"><use href="#i-check-circle-fill"/></svg><strong>檔案已產生</strong><div class="file"><svg class="icon icon-18"><use href="#i-attach_file"/></svg><span class="file__name">${esc(name)}</span></div></div>`;
    $('.dialog__head', d).append(make('button', { type: 'button', className: 'btn btn--filled btn--superior', onclick: () => { onSave(); closeDialog(); } }, '下載')); }, 160);
}
function openExport(title) {
  const st = tables.get(current.el), kpi = $$('.kpis > .kpi', current.el).filter(k => !$('.row', k)).map(k => [...k.children].map(c => c.textContent.trim()));
  const heads = st ? st.heads.map((h, i) => [h, i]).filter(([h]) => h && !/檢視|動作|下載/.test(h)) : [], name = title ?? $('.tab.is-active', current.el)?.textContent ?? $$('h1, h2', current.el).filter(h => h.textContent !== '待辦事項').at(0)?.textContent ?? '報表';
  const picked = st ? st.rows.filter(r => $('.check', r)?.checked) : [], filtered = st ? visibleRows(st) : [];
  const scopes = st ? [`目前篩選結果（${filtered.length} 筆）`, `全部資料（${st.rows.length} 筆）`, ...(picked.length ? [`已勾選（${picked.length} 筆）`] : [])] : ['目前畫面'];
  const file = f => `${name.replace(/[｜／\s]/g, '_')}_${fmtDash(new Date())}.${f}`;
  showDialog({ title: `匯出｜${name}`, body: Field.radios('檔案格式', ['CSV（Excel 可開啟）', 'HTML 報表'], 'CSV（Excel 可開啟）', true) + Field.radios('匯出範圍', scopes, scopes.at(-1).startsWith('已勾選') ? scopes.at(-1) : scopes[0], true) + (heads.length ? Field.checks('匯出欄位', heads.map(h => h[0])) : ''),
    actions: [{ text: '取消', kind: 'outlined' }, { text: '匯出', run: d => {
      const [fmt, scope] = $$('input[type=radio]:checked', d).map(i => i.value), on = $$('input[type=checkbox]', d).map((c, i) => c.checked && heads[i]).filter(Boolean); if (heads.length && !on.length) { toast('請至少選擇 1 個欄位', 'info'); return false; }
      const rows = scope.startsWith('已') ? picked : scope.startsWith('全') ? st.rows : filtered;
      const data = st ? [on.map(h => h[0]), ...rows.map(r => on.map(h => cellText(r, h[1])))] : kpi.length ? [['指標', '數值', '說明'], ...kpi] : [['項目', '內容'], ...$$('.dl__row', current.el).map(r => [$('dt', r).textContent, $('dd', r).textContent])];
      const isCsv = fmt.startsWith('CSV'), f = file(isCsv ? 'csv' : 'html');
      runProgress(d, f, () => saveFile(f, isCsv ? csv(data) : `<!DOCTYPE html><meta charset="utf-8"><title>${esc(name)}</title><style>body{font:14px sans-serif}td,th{border:1px solid #ccc;padding:6px 10px}table{border-collapse:collapse}</style><h1>${esc(name)}</h1><table>${data.map((r, i) => `<tr>${r.map(c => i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</table>`, isCsv ? 'text/csv' : 'text/html')); return false; } }] });
}

/* ===== 檢查表：巡查與驗收共用 ===== */
function openChecklist({ title, meta, items, note, submit, onDone }) {
  const body = Field.dl(meta) + Field.title('檢查項目') + `<div class="col">${items.map((t, i) => `<div class="check-row"><p>${i + 1}. ${esc(t)}</p><div class="segmented">${['符合', '不符合'].map((v, k) => `<button type="button" class="segmented__item${k ? '' : ' is-active'}" data-check-item="${i}">${v}</button>`).join('')}</div></div>`).join('')}</div>` + Field.area(note) + `<div class="field"><span class="field__label">現場照片</span><div class="row gap-8 uploads"><button type="button" class="photo photo--add" data-upload="image" aria-label="新增照片">＋</button></div></div>` + `<div class="field"><span class="field__label"><i class="req">*</i>簽名</span><canvas class="sign-pad" width="580" height="110" aria-label="簽名區"></canvas><small class="field__help">在框內拖曳簽名，或直接 <button type="button" class="link" data-auto-sign>帶入示範簽名</button></small></div>`;
  const d = showDialog({ title, width: 640, body, actions: [{ text: '取消', kind: 'outlined' }, { text: submit, run: d => {
    if (!d.signed) { toast('請先簽名', 'info'); $('.sign-pad', d).scrollIntoView({ block: 'center' }); return false; }
    const bad = $$('.check-row', d).filter(r => $('.is-active', r).textContent === '不符合').length, text = $('textarea', d).value.trim(); if (bad && !text) { toast('有不符合項目，請填寫說明', 'info'); $('textarea', d).focus(); return false; }
    closeDialog(); onDone({ ok: items.length - bad, all: items.length, bad, note: text }); return false; } }] });
  const cv = $('.sign-pad', d), g = cv.getContext('2d'); let on = false; g.lineWidth = 2.5; g.lineCap = 'round'; g.strokeStyle = '#26334d';
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.onpointerdown = e => { on = true; cv.setPointerCapture(e.pointerId); g.beginPath(); g.moveTo(...pos(e)); }; cv.onpointermove = e => { if (on) { g.lineTo(...pos(e)); g.stroke(); d.signed = true; } }; cv.onpointerup = () => on = false;
  $('[data-auto-sign]', d).onclick = () => { g.clearRect(0, 0, 580, 110); g.font = '56px Zeyada, cursive'; g.fillStyle = '#26334d'; g.fillText('Yifan Lin', 190, 74); d.signed = true; };
}
const CHECK_KEY = t => /動火/.test(t) ? '動火' : /高架|吊掛/.test(t) ? '高架' : /局限/.test(t) ? '局限' : '一般';
const nextNo = (list, prefix) => { const d = new Date(), k = `${prefix}-${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-`; return k + pad2(list.filter(x => x.id.startsWith(k)).length + 1); };
function startInspection(t) {
  const o = order(t.order), k = CHECK_KEY(t.type);
  openChecklist({ title: `執行巡查｜${t.id}`, meta: [['施工單', `${o.id}｜${o.contractor}`], ['位置', t.place], ['巡查類型', t.type]], items: CHECKS[k], note: '缺失說明', submit: '完成巡查', onDone: res => {
    const id = nextNo(INSPECTIONS, 'IR'), time = now().slice(5); let vid = '—';
    if (res.bad) { vid = nextNo(VIOLATIONS, 'VI'); addViolation({ id: vid, time, order: o.id, contractor: o.contractor, type: CHECKS[k].at(-1) && '現場安全措施不符合', level: '一般', points: '1', due: fmtDash(addDays(new Date(), 1)).slice(5), status: '待改善', note: res.note, by: ME }); }
    INSPECTIONS.unshift({ id, time, order: o.id, place: t.place, type: t.type, by: '林益凡', score: `${res.ok} / ${res.all} 項`, result: res.bad ? '不符合' : '符合', violation: vid, note: res.note, source: t.source });
    addRow('inspection-records', { '紀錄編號': id, '巡查時間': time, '施工單': o.id, '位置': t.place, '巡查類型': t.type, '巡查人員': '林益凡', '符合項目': `${res.ok} / ${res.all} 項`, '結果': { tag: res.bad ? '不符合' : '符合' }, '衍生違規': vid }, id);
    t.status = '已完成'; t.record = id; setRowStatus('inspections', t.id, '已完成'); toast(res.bad ? `巡查完成，已開立違規 ${vid}` : '巡查完成，全部符合'); go(`inspection-detail--${id}`); } });
}
function startAcceptance(oid) {
  const o = order(oid), q = COMPLETIONS.find(x => x.order === oid);
  openChecklist({ title: `現場驗收｜${oid}`, meta: [['施工單', `${o.id}｜${o.unit}｜${o.place}`], ['承攬商', o.contractor], ['承攬商會同', contactOf(o.contractor)]], items: CHECKS['驗收'], note: '驗收說明', submit: '送出驗收結果', onDone: res => {
    const id = nextNo(ACCEPTANCES, 'AC'), pass = !res.bad, time = now().slice(5), result = pass ? '通過' : '退回改善';
    ACCEPTANCES.unshift({ id, order: oid, contractor: o.contractor, place: o.place, time, by: '林益凡', with_: contactOf(o.contractor), score: `${res.ok} / ${res.all} 項`, result, note: res.note });
    addRow('acceptance-records', { '驗收編號': id, '施工單': oid, '承攬商': o.contractor, '位置': o.place, '驗收時間': time, '驗收人員': '林益凡', '承攬商會同': contactOf(o.contractor), '合格項目': `${res.ok} / ${res.all} 項`, '結果': { tag: result } }, id);
    if (q) q.status = pass ? '通過' : '退回改善'; setRowStatus('acceptance', oid, pass ? '通過' : '退回改善'); log(oid, pass ? '驗收通過' : '驗收退回改善', pass ? `雙方簽名完成驗收（${id}）` : res.note);
    if (pass && !byId(DEPOSITS, oid)) { const m = `NT$${(o.deposit || 20000).toLocaleString()}`; DEPOSITS.unshift({ order: oid, contractor: o.contractor, amount: m, fine: 'NT$0', damage: 'NT$0', refund: m, by: '—', status: '待結算' }); addRow('deposits', { '施工單': oid, '承攬商': o.contractor, '收取保證金': m, '違規扣款': 'NT$0', '損壞賠償': 'NT$0', '應退金額': m, '結算人員': '—', '狀態': { tag: '待結算' }, '動作': { action: '結算' } }, oid); }
    o.status = pass ? '待結算' : '施工中'; toast(pass ? '驗收通過，已進入保證金結算' : '已退回改善，承攬商將收到通知'); go(origin('acceptance')); } });
}
function addViolation(v) {
  VIOLATIONS.unshift(v); const c = contractorOf(v.contractor); if (c) c.points += +v.points;
  addRow('violations', { '違規編號': v.id, '發生時間': v.time, '施工單': v.order, '承攬商': v.contractor, '違規類型': v.type, '等級': { tag: v.level }, '記點': v.points, '改善期限': v.due, '狀態': { tag: v.status } }, v.id);
}

/* ===== 沒有詳情頁的列表 ===== */
function openTask(t) {
  const o = order(t.order), done = t.status === '已完成';
  showDialog({ title: `巡查任務｜${t.id}`, width: 560, body: Field.dl([['施工單', `${o.id}｜${o.contractor}`], ['位置', t.place], ['巡查類型', t.type], ['來源', t.source], ['巡查人員', t.by], ['排定日期', y26(t.date)], ['檢查表', `${CHECK_KEY(t.type)}作業巡查表（${CHECKS[CHECK_KEY(t.type)].length} 項）`], ['狀態', { tag: t.status }]]),
    actions: [{ text: '改派人員', kind: 'outlined', run: () => { showDialog({ title: '改派巡查人員', body: Field.select('巡查人員', t.by.includes('（') ? t.by : PEOPLE[2], PEOPLE, { req: true }), actions: [{ text: '取消', kind: 'outlined' }, { text: '確定', run: d => { t.by = selectValue($('.select', d)).replace(/（.*/, ''); setCell('inspections', t.id, '巡查人員', t.by); toast(`已改派給 ${t.by}`); closeDialog(true); } }] }); return false; } }, done ? { text: '查看巡查紀錄', run: () => go(`inspection-detail--${t.record ?? recordOf(t)}`) } : { text: '開始巡查', run: () => { setTimeout(() => startInspection(t)); } }] });
}
/** 已完成任務對應的巡查紀錄；Figma 沒有列出的補上一筆 */
function recordOf(t) {
  const id = t.id.replace('IN', 'IR'); if (!INSPECTIONS.some(i => i.id === id)) { const n = CHECKS[CHECK_KEY(t.type)].length; INSPECTIONS.push({ id, time: `${t.date} 09:40`, order: t.order, place: t.place, type: t.type, by: t.by, score: `${n} / ${n} 項`, result: '符合', violation: '—' }); } return id;
}
/** 進場相關列表：顯示紀錄與資格檢核 */
function openEntry(tr) {
  const st = tables.get(current.el), row = st.heads.map((h, i) => [h, tr.cells[i]]).filter(([h, c]) => h && !/檢視|動作/.test(h) && c), get = h => cellText(tr, st.heads.indexOf(h)), reason = get('不可進場原因') || get('拒絕原因') || '—', car = get('類型') === '車輛' || /^[A-Z]{3}-/.test(get('姓名／車牌')), oid = get('施工單'), name = get('姓名／車牌') || get('姓名');
  const checks = car ? [['施工單於施工期間內', /名冊|申請/], ['車輛列於施工申請名冊', /名冊/], ['保險於有效期內', /保險/], ['檢驗於有效期內', /檢驗/]] : [['施工單於施工期間內', /時段|停工/], ['人員列於施工名冊', /名冊|證件/], ['勞保與證照有效', /勞保|證照/], ['安全教育訓練有效', /訓練/], ['未列入禁止進場名單', /禁止|黑名單/]];
  const labels = [...row, ...checks].map(x => x[0]);
  showDialog({ title: `${car ? '車輛' : '人員'}進場紀錄｜${name}`, width: 560, body: Field.dl(row.map(([h, c]) => [h, c.querySelector('.tag') ? { tag: c.textContent.trim() } : c.textContent.trim()]), labels) + Field.title('資格檢核') + Field.dl(checks.map(([t, re]) => [t, { tag: reason !== '—' && re.test(reason) ? '不通過' : '通過' }]), labels),
    actions: [...(order(oid) ? [{ text: '查看施工單', run: () => go(`application-record--${oid}`) }] : [])] });
}
function openPerson(tr) {
  const st = tables.get(current.el), mine = role === 'vendor', kind = mine ? { 'v-vehicles': '車輛', 'v-machines': '機具' }[current.id] ?? '人員' : st.kind ?? '人員', name = cellText(tr, 0), c = byId(CONTRACTORS, mine ? 'C01' : current.rec ?? 'C02');
  showDialog({ title: `${kind}資料｜${name}`, width: 560, body: Field.dl([['所屬公司', c.name], ...st.heads.map((h, i) => [h, tr.cells[i]]).filter(([h]) => h && !/檢視|動作/.test(h)).map(([h, x]) => [h, $('.tag', x) ? { tag: x.textContent.trim() } : x.textContent.trim()])]) + Field.title('附件') + `<div class="col gap-8">${(kind === '人員' ? ['勞保投保證明', '一般安衛訓練紀錄', '證照影本'] : ['保險單', '檢驗合格證', '行照']).map(t => `<div class="file"><svg class="icon icon-18"><use href="#i-attach_file"/></svg><span class="file__name">${t}_${esc(name)}.pdf</span></div>`).join('')}</div>`, actions: mine ? [{ text: '編輯', run: () => { const [l, pg] = rosterOf(current.id); go(`${pg}--${l.find(x => x.name === name).code}`); } }] : undefined });
}
function openPackage(tr) {
  const id = tr.dataset.id, o = order(id), r = rng(id), parts = [['申請文件與簽署', 5], ['審核紀錄', 3], ['危害告知與訓練', 2], ['作業許可', o.special ? 2 : 0], ['進場紀錄', o.people * 6], ['巡查紀錄', 1 + Math.floor(r() * 5)], ['違規與停工', VIOLATIONS.filter(v => v.order === id).length], ['驗收紀錄', /結案|驗收/.test(o.status) ? 1 : 0], ['保證金結算', o.status === '已結案' && o.deposit ? 1 : 0]], f = `稽核資料包_${id}.csv`;
  showDialog({ title: `稽核資料包｜${id}`, width: 560, body: Field.dl([['工程名稱', o.name], ['承攬商', o.contractor], ['檔案大小', cellText(tr, tables.get(current.el).heads.indexOf('檔案大小'))]]) + Field.title('包含內容') + Field.dl(parts.map(([k, n]) => [k, n ? `${n} 份` : '無'])), actions: [{ text: '產生並下載', run: d => { runProgress(d, f, () => saveFile(f, csv([['類別', '份數'], ...parts.map(p => [p[0], String(p[1])])]))); return false; } }] });
}
function openLogEntry(tr) {
  const st = tables.get(current.el), g = h => cellText(tr, st.heads.indexOf(h)), id = g('對象').match(/CW-\d{4}-\d{4}/)?.[0], c = CONTRACTORS.find(x => g('對象').includes(x.name));
  showDialog({ title: '操作紀錄', width: 560, body: Field.dl([...st.heads.filter(h => h && h !== '檢視').map(h => [h, h === '類型' ? { tag: g(h) } : g(h)]), ['來源', g('操作人') === '系統' ? '系統排程' : '網頁後台'], ['紀錄編號', 'OP-' + (hash(tr.textContent) % 1e6).toString().padStart(6, '0')]]), actions: [...(id && order(id) ? [{ text: '查看施工單', run: () => go(`application-record--${id}`) }] : c ? [{ text: '查看承攬商', run: () => go(`contractor-info--${c.code}`) }] : [])] });
}

/* ===== 照片、平面圖、行事曆、指標 ===== */
/** 示範照片：以簡單圖形代表現場 */
function sceneSvg(seed) {
  const h = hash(seed), c = ['#cfd8e3', '#d9d4c7', '#c9dcd9'][h % 3], w = ['#8fa3b8', '#a89b80', '#7fa39d'][h % 3];
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><rect width="160" height="120" fill="${c}"/><rect y="88" width="160" height="32" fill="${w}"/>${h % 2 ? '<path d="M18 88V26h70v62M18 46h70M18 66h70M52 26v62" stroke="#f0a030" stroke-width="3" fill="none"/>' : '<rect x="16" y="24" width="60" height="44" fill="#eef4fa" stroke="#fff" stroke-width="3"/><path d="M46 24v44" stroke="#fff" stroke-width="3"/>'}<circle cx="${108 + h % 20}" cy="58" r="7" fill="#e8b894"/><path d="M${100 + h % 20} 56a8 8 0 0 1 16 0z" fill="#f5c518"/><rect x="${100 + h % 20}" y="66" width="16" height="24" rx="4" fill="#ff7a1a"/><path d="M8 108h40" stroke="#ffd230" stroke-width="5" stroke-dasharray="8 6"/></svg>`)}`;
}
function paintPhotos(root) { $$('.photo:not(.photo--add)', root).forEach((p, i) => { if (p.dataset.src) return; p.dataset.src = sceneSvg((current?.rec ?? current?.id ?? '') + i); p.style.backgroundImage = `url("${p.dataset.src}")`; p.setAttribute('role', 'button'); p.tabIndex = 0; p.setAttribute('aria-label', '放大照片'); }); }
function openPhoto(p) {
  const list = $$('.photo:not(.photo--add)', p.parentElement); let i = list.indexOf(p); const img = make('img', { className: 'lightbox__img', alt: '現場照片' }), cap = make('p', { className: 'ta-c c-text-tertiary' });
  const show = n => { i = (n + list.length) % list.length; img.src = list[i].dataset.src; cap.textContent = `現場照片 ${i + 1} / ${list.length}（示意圖）`; };
  showDialog({ title: '現場照片', width: 720, body: make('div', { className: 'col gap-12' }, img, cap), actions: list.length > 1 ? [{ text: '上一張', kind: 'outlined', run: () => { show(i - 1); return false; } }, { text: '下一張', kind: 'outlined', run: () => { show(i + 1); return false; } }] : [] }); show(i);
}
/** 小資訊卡 */
function infoCard(anchor, title, rows, link) {
  const el = make('div', { className: 'info-card' }); el.innerHTML = `<strong>${esc(title)}</strong><dl class="dl dl--compact">${rows.map(([k, v]) => `<div class="dl__row"><dt>${esc(k)}</dt><dd>${v?.tag ? tagHtml(v.tag) : esc(v)}</dd></div>`).join('')}</dl>`;
  if (link) el.append(make('button', { type: 'button', className: 'btn btn--text btn--superior', onclick: () => { closePopover(); link[1](); } }, link[0])); popover(anchor, el);
}
function openPin(b) {
  const bad = b.classList.contains('pin--bad'), items = $$('.item', current.el), hit = items.find(i => /不符合/.test(i.textContent)), i = $$('.pin', current.el).indexOf(b), it = bad && hit ? hit : items[i] ?? items[0];
  infoCard(b, $('span', b).textContent, [['檢查項目', $('p, span', it)?.textContent ?? ''], ['結果', { tag: bad ? '不符合' : '符合' }]], ['查看檢查項目', () => { it.scrollIntoView({ block: 'center', behavior: 'smooth' }); it.classList.add('is-flash'); setTimeout(() => it.classList.remove('is-flash'), 1600); }]);
}
/** 指標卡：近六個月趨勢 */
function openKpi(k) {
  const [l, v] = [...k.children].map(c => c.textContent.trim()), num = parseFloat(v.replace(/,/g, '')), unit = v.replace(/[\d.,\s/]/g, ''), r = rng(l), d = v.includes('.') ? 1 : 0, vals = Array.from({ length: 5 }, () => +(num * (.78 + r() * .4)).toFixed(d)).concat(num), max = Math.max(...vals) || 1;
  showDialog({ title: `${l}｜近 6 個月`, width: 560, body: `<div class="mini-bars">${vals.map((x, i) => `<div><b>${x.toLocaleString()}${unit}</b><i style="height:${Math.max(4, x / max * 150)}px"></i><span>${7 + i}月</span></div>`).join('')}</div>`, actions: [{ text: '匯出', kind: 'outlined', run: () => { const f = `${l}_近6個月.csv`; saveFile(f, csv([['月份', l], ...vals.map((x, i) => [`2026-${pad2(7 + i)}`, String(x)])])); } }] });
}

/* ===== 施工行事曆 ===== */
let ganttStart = new Date(2026, 11, 8), ganttData = null;
function initGantt(el) {
  const g = $('.gantt', el), names = $$('.gantt__row:not(.gantt__head) .gantt__name', g).map(n => n.textContent);
  ganttData = []; $$('.gantt__row:not(.gantt__head)', g).forEach((row, i) => $$('.bar', row).forEach(b => { const s = Math.round(parseFloat(b.style.left) / 140), n = Math.round((parseFloat(b.style.width) + 8) / 140); ganttData.push({ row: names[i], from: addDays(ganttStart, s), days: n, text: b.textContent, cls: b.className }); }));
  const used = new Set(ganttData.map(x => x.text.match(/CW-(\d{4})/)?.[1]));
  for (const o of ORDERS) { if (!o.period || used.has(o.id.slice(-4)) || /已退件|草稿/.test(o.status)) continue; const row = names.find(n => n === o.place.split('-')[0]) ?? names.find(n => n.split(' ')[0] === o.place.split(' ')[0] && o.place.includes(n.split(' ')[1])); if (!row) continue; const from = parseDay(o.period[0]), days = Math.round((parseDay(o.period[1]) - from) / 864e5) + 1, cls = o.status === '停工' ? 'red' : /審核|待/.test(o.status) ? 'inactive' : /進場/.test(o.status) ? 'cyan' : 'theme';
    if (ganttData.some(x => x.row === row && x.from < addDays(from, days) && from < addDays(x.from, x.days))) continue; ganttData.push({ row, from, days, text: `CW-${o.id.slice(-4)}｜${o.contractor}${/審核中|停工/.test(o.status) ? `（${o.status}）` : ''}`, cls: `bar bar--${cls}` }); }
  drawGantt(el);
}
function drawGantt(el) {
  const g = $('.gantt', el), N = 9, end = addDays(ganttStart, N); g.style.setProperty('--days', N);
  $$('.gantt__day', g).forEach((d, i) => { const x = addDays(ganttStart, i); d.textContent = `${md(x).replace('-', '/')}（${WEEK[x.getDay()]}）`; });
  $$('.gantt__row:not(.gantt__head)', g).forEach(row => { const n = $('.gantt__name', row).textContent; $('.gantt__lane', row).replaceChildren(...ganttData.filter(x => x.row === n && x.from < end && addDays(x.from, x.days) > ganttStart).map(x => { const s = Math.max(0, Math.round((x.from - ganttStart) / 864e5)), e = Math.min(N, Math.round((x.from - ganttStart) / 864e5) + x.days), b = make('button', { type: 'button', className: x.cls }, x.text); b.style.cssText = `left:${s * 140 + 4}px;width:${(e - s) * 140 - 8}px`; b.dataset.bar = x.text; b.item = x; return b; })); });
  const r = $('.range', el); if (r) setRange(r, fmtDot(ganttStart)); $('.conflict', el)?.toggleAttribute('hidden', !(ganttStart < new Date(2026, 11, 13) && end > new Date(2026, 11, 10)));
}
function openBar(b) {
  const x = b.item, no = x.text.match(/CW-(\d{4})/)?.[1], o = no && order('CW-2026-' + no), span = `${fmtDash(x.from)} ～ ${md(addDays(x.from, x.days - 1))}`;
  if (/共同作業/.test(x.text)) return infoCard(b, '共同作業', [['位置', x.row], ['期間', span], ['承攬商', x.text.split('｜')[1]], ['主施工者', x.main ?? '尚未指定']], ['指定主施工者', () => openDialog('m-main-contractor')]);
  const kind = /^(卸貨|貨梯)/.exec(x.text)?.[1];
  infoCard(b, kind ? `${kind}預約` : o.id, [['施工單', o.id], ['承攬商', o.contractor], ['位置', x.row], ['期間', span], ['狀態', { tag: o.status }]], [o.status === '審核中' ? '前往審核' : '查看施工單', () => go(`${o.status === '審核中' ? 'review-detail' : 'application-record'}--${o.id}`)]);
}

/* ===== 報表篩選 ===== */
function filterReport(el, id) {
  const kp = $$('.kpis > .kpi', el), seg = $('.segmented .is-active', el)?.textContent ?? '', sel = $$('.toolbar .select__value', el).map(s => s.textContent), rg = $('.toolbar .range', el);
  el.base ??= kp.map(k => [...k.children].map(c => c.textContent)); const key = [seg, ...sel, rg?.dataset.start, rg?.dataset.end].join('|'); el.key0 ??= key; const same = key === el.key0;
  const per = { '本季': 2.9, '今年': 10.6, '去年': .82, '自訂': .8 }[seg] ?? 1, part = sel.reduce((f, v) => f * ({ 'A棟': .55, 'B棟': .45, '租戶發包': .72, '物業自行發包': .28 }[v] ?? 1), 1), r = rng(key), f = per * part;
  const scale = t => same ? t : t.replace(/\d[\d,]*(\.\d+)?/g, m => { const n = +m.replace(/,/g, ''); return m.includes('.') ? (n * (.88 + r() * .24)).toFixed(1) : Math.round(n * f).toLocaleString(); });
  kp.forEach((k, i) => [...k.children].forEach((c, j) => { const t = el.base[i][j]; if (j === 1 && t !== undefined && !c.children.length) c.textContent = /%/.test(t) && !same ? `${Math.min(100, parseFloat(t) * (.93 + r() * .1)).toFixed(t.includes('.') ? 1 : 0)}%` : scale(t); }));
  if (id === 'report-overview') {
    el.bars ??= $$('[style*="background:#2563eb"],[style*="background:#93c5fd"]', el).filter(b => /width:40px/.test(b.getAttribute('style'))).map(b => [b, parseFloat(b.style.height)]);
    el.bars.forEach(([b, h]) => b.style.height = (same ? h : Math.max(4, h * part * (.92 + r() * .14))) + 'px');
    el.totals ??= el.bars.filter((_, i) => i % 2 === 0).map(([b]) => b.parentElement.previousElementSibling).map(t => [t, +t.textContent]); el.totals.forEach(([t, n]) => t.textContent = same ? n : Math.round(n * part));
  }
}
function chartInfo(e) {
  const bar = e.target.closest('[style*="width:40px"]'), row = e.target.closest('.kpi .row'); if (!current.id.startsWith('report')) return false;
  if (bar) { const s = bar.parentElement, m = s.nextElementSibling?.textContent, n = +s.previousElementSibling?.textContent, [a, b] = [...s.children].map(x => parseFloat(x.style.height)); infoCard(s, `${m}施工單`, [['合計', `${n} 件`], ['租戶發包', `${Math.round(n * b / (a + b))} 件`], ['物業自行發包', `${n - Math.round(n * b / (a + b))} 件`]]); return true; }
  if (row && row.closest('.kpi') && row.children.length >= 3 && !$('.legend', row)) { const t = [...row.children].map(c => c.textContent.trim()).filter(Boolean); if (t.length < 2) return false; infoCard(row, t[0], [['數量', t.at(-1)], ...(t.length > 2 ? [['平均審核', t.at(-1)]] : [])].slice(0, 1), STATUS_COLOR[t[0]] ? ['查看施工單', () => { go('reviews'); setTimeout(() => $$('.segmented__item', current.el).find(b => b.textContent === t[0])?.click(), 200); }] : null); return true; }
  return false;
}

/* 列表：分段篩選、下拉篩選、日期區間、排序、分頁、全選。資料直接讀 <tbody>，串接 API 後重繪列即可沿用。 */
const tables = new WeakMap();

function initTable(card, page, id) {
  const table = $('.table', card), body = table.tBodies[0];
  const heads = $$('thead th', table).map(h => h.textContent.trim());
  const st = { card, table, body, heads, page: 1, size: 10, rows: $$('tr', body), filters: {}, sort: null, el: page, id };
  st.template = st.rows[0].cloneNode(true); st.rows.forEach(r => r.dataset.id = [...r.cells].map(c => c.textContent.trim()).find(Boolean));
  tables.set(page, st); extendRows(id, st);
  drawTable(st);
}
/** 空狀態：依 Figma「通用狀態｜查無結果／無資料」 */
const NOUN = { 't-home': '施工單', 't-applications': '施工申請', 't-notices': '違規與停工紀錄', 't-closing': '完工與結案紀錄', 't-contractors': '承攬商', 'v-home': '施工單', 'v-applications': '施工申請', 'v-forms': '表單', 'v-notices': '違規與停工通知', 'v-closing': '完工申報', 'v-people': '人員', 'v-vehicles': '車輛', 'v-machines': '機具', applications: '施工申請', reviews: '施工申請', forms: '表單', home: '施工單', 'entry-live': '在場紀錄', 'entry-log': '進出紀錄', 'entry-exceptions': '異常紀錄', inspections: '巡查任務', 'inspection-records': '巡查紀錄', violations: '違規紀錄', 'stop-work': '停工單', acceptance: '完工申報', 'acceptance-records': '驗收紀錄', deposits: '保證金', closed: '結案紀錄', registrations: '註冊申請', contractors: '承攬商', tenants: '租戶', 'contractor-roster': '名冊資料', 'contractor-works': '施工紀錄', 'contractor-violations': '違規紀錄', 'report-entry': '進場紀錄', 'report-safety': '承攬商', 'report-audit': '稽核資料包', 'report-log': '操作紀錄' };
const CREATE = { 'v-applications': ['新增施工申請', '按右上角「新增施工申請」建立第一筆申請'], 'v-people': ['新增人員', '按右上角「新增人員」建立名冊'], 'v-vehicles': ['新增車輛', '按右上角「新增車輛」建立名冊'], 'v-machines': ['新增機具', '按右上角「新增機具」建立名冊'], applications: ['新增施工申請', '按右上角「新增施工申請」建立第一筆申請'], inspections: ['新增巡查任務', '按右上角「新增巡查任務」建立第一筆任務'], 'stop-work': ['開立停工單', '目前沒有停工中的施工單'], forms: ['上傳表單', '按右上角「上傳表單」新增第一份表單'], violations: ['新增違規', '按右上角「新增違規」建立第一筆紀錄'] };
function resultView(title, text, actions) {
  return make('div', { className: 'result' }, Object.assign(make('p', { className: 'result__face' }, '(;-;)'), { ariaHidden: 'true' }), make('div', { className: 'result__text' }, make('h2', {}, title), make('p', {}, text)), make('div', { className: 'result__actions' }, ...actions.map(([t, fn, kind]) => make('button', { type: 'button', className: `btn btn--lg btn--${kind ?? 'filled'} btn--superior`, onclick: fn }, t))));
}
function emptyState(st, on) {
  st.card.classList.toggle('is-empty', on); $(':scope > .result', st.card)?.remove(); if (!on) return;
  const id = current?.id ?? '', noun = NOUN[id] ?? '資料', none = !st.rows.length, c = CREATE[id];
  st.card.append(none ? resultView(`目前沒有${noun}`, c?.[1] ?? '有新資料時會顯示在這裡', c ? [[c[0], () => runAction(c[0])]] : []) : resultView(`找不到符合條件的${noun}`, '請調整篩選條件或關鍵字後再試一次', [['清除篩選', () => clearFilters(st)]]));
}
function clearFilters(st) {
  st.filters = {}; st.page = 1; const bar = $('.toolbar', st.el);
  $$('.segmented__item', bar).forEach((b, i) => { b.classList.toggle('is-active', !i); b.setAttribute('aria-selected', String(!i)); }); $$('.select', bar).forEach(b => setSelect(b, b.dataset.select)); $$('.range', bar).forEach(b => b.initial && setRange(b, ...b.initial));
  drawTable(st);
}
/** 更新某列的狀態或欄位；頁面未開啟過則在開啟時套用（見 app.js overrides） */
function setRowStatus(page, id, status) { overrides.push({ id, lists: [page], status: [status, STATUS_COLOR[status] ?? 'inactive'] }); const el = cache.get(page); if (el) applyOverrides(page, el); }
const CELLS = []; // 尚未開啟的頁面，開啟時再套用
function setCell(page, id, head, text) { CELLS.push({ page, id, head, text }); if (cache.get(page)) applyCells(page); }
function applyCells(page) { const st = tables.get(cache.get(page)); if (!st) return; CELLS.forEach(c => { const r = c.page === page && st.rows.find(x => x.dataset.id === c.id), i = st.heads.indexOf(c.head); if (r && i >= 0 && !$('.tag', r.cells[i])) r.cells[i].textContent = c.text; }); if (CELLS.some(c => c.page === page)) drawTable(st); }
const cellText = (tr, i) => tr.cells[i]?.textContent.trim() ?? '';
/** 取出列中的日期（2026-12-15、12-15、12/15–12/31），回傳 [開始, 結束]（YYYY.MM.DD） */
function rowDates(tr, year) {
  const t = [...tr.cells].map(c => c.textContent).filter(x => !/[A-Z]{2}-/.test(x)).join(' ');
  const d = [...t.matchAll(/(?:(20\d\d)[-.])?(\d{2})[-/](\d{2})(?!\d)/g)].filter(m => +m[2] <= 12 && +m[3] <= 31).map(m => `${m[1] ?? year}.${m[2]}.${m[3]}`);
  return d.length ? [d[0], d[1] ?? d[0]] : null;
}
function visibleRows(st) {
  const f = st.filters, dated = f.range && st.rows.some(tr => rowDates(tr, '2026')); // 列上沒有日期的表（當日進出）不套用日期篩選
  return st.rows.filter(tr => {
    if (f.seg && !f.seg(tr)) return false;
    for (const k in f.sel ?? {}) if (f.sel[k] && !f.sel[k](tr)) return false;
    if (dated) { const d = rowDates(tr, '2026'); if (!d || (d[1] < f.range[0] || d[0] > f.range[1])) return false; }
    return true;
  });
}
function drawTable(st) {
  let rows = visibleRows(st);
  if (st.sort) { const { i, dir } = st.sort; rows = [...rows].sort((a, b) => cellText(a, i).localeCompare(cellText(b, i), 'zh-Hant', { numeric: true }) * dir); }
  const pages = Math.max(1, Math.ceil(rows.length / st.size)); st.page = Math.min(st.page, pages);
  const show = rows.slice((st.page - 1) * st.size, st.page * st.size);
  st.body.replaceChildren(...show); emptyState(st, !show.length); drawCards(st, rows);
  drawPagination(st, rows.length, pages); syncChecks(st);
}
/* ---- 手機卡片列表（Figma：Mobile-List／.申請卡片），手機寬度時取代表格 ---- */
const by = (st, tr) => h => { const i = st.heads.indexOf(h); return i < 0 ? '' : cellText(tr, i); };
const orderCard = (id, g) => [`${id}｜${g('發包單位') || g('申請單位') || order(id)?.unit || g('承攬商')}`, `${g('施工類型')} · ${g('位置')}`, g('施工期間'), '狀態'];
/** 手機稿的期間含年份（示範資料：1–6 月為 2027 年） */
const withYear = f => (id, g) => { const r = f(id, g); r[2] = r[2].replace(/^(\d\d)\/(\d\d)[–-](\d\d)\/(\d\d)$/, '$1-$2 ～ $3-$4'); if (/^\d\d-/.test(r[2])) r[2] = `${+r[2].slice(0, 2) <= 6 ? 2027 : 2026}-${r[2]}`; return r; };
const noticeCard = (id, g) => [g('內容'), `${id}｜${g('施工單')}｜${g('等級／記點').replace(/\s*[·／/]\s*/, '｜')}`, null, '狀態'];
const closingCard = (id, g) => [`${id}｜${g('位置')}`, /^(—|)$/.test(g('驗收時間')) ? `施工期間 ${g('施工期間')}` : `驗收 ${g('驗收時間')}`, null, '狀態'];
const M_CARDS = {
  applications: orderCard, reviews: withYear(orderCard), 'v-applications': withYear(orderCard),
  // 精簡卡片（Form-Card）：[標題, 說明, null, 狀態欄]
  home: (id, g) => [`${id}｜${g('申請單位')}｜${g('承攬商')}`, [g('位置'), g('特殊作業').replace(/^—$/, ''), `${g('在場人數').replace(/\D/g, '') || 0} 人`].filter(Boolean).join('｜'), null, '狀態'],
  'v-home': (id, g) => [`${id}｜${g('施工類型')}`, `${g('位置')}｜${g('施工期間')}｜${g('發包單位')}`, null, '狀態'],
  forms: (id, g) => [g('表單名稱'), `${g('類別')} · ${g('版本')} · ${g('更新日期')}`, null, 'download'],
  'v-people': (id, g) => [id, `${g('職工別')} · 勞保至 ${g('勞保有效至')}`, g('特殊作業證照') === '—' ? `安全訓練${g('安全訓練')}` : g('特殊作業證照').replace(/（\d.*/, ''), '入場資格'],
  'v-vehicles': (id, g) => [id, `${g('車輛類型')} · ${g('廠牌型號')}`, `檢驗有效至 ${g('檢驗有效至')}`, '狀態'],
  'v-machines': (id, g) => [id, `${g('機具種類')} · ${g('廠牌型號')}`, `檢驗有效至 ${g('檢驗有效至')}`, '狀態'],
  'v-notices': noticeCard,
  'v-closing': closingCard,
  't-home': (id, g) => [`${id}｜${g('施工類型')}`, `${g('位置')}｜${g('施工期間')}｜${g('承攬商')}`, null, '狀態'], 't-applications': withYear((id, g) => [`${id}｜${g('承攬商')}`, `${g('施工類型')} · ${g('位置')}`, g('施工期間'), '狀態']),
  't-notices': noticeCard,
  't-closing': closingCard,
  't-contractors': (id, g) => [g('承攬商'), `${g('服務項目')} · 合作 ${g('合作工程')}${g('進行中') === '0 件' ? '' : `（進行中 ${g('進行中')}）`}`, `資格文件${g('資格文件')} · 累計 ${g('累計記點')}`, '承攬狀態'],
  'v-forms': (id, g) => [g('表單名稱'), `${g('類別')} · ${g('版本')} · ${g('更新日期')}`, null, 'download'],
};
function drawCards(st, rows) {
  const make_ = M_CARDS[st.id]; if (!make_) return; let box = $(':scope > .m-list', st.card);
  if (!box) { box = make('div', { className: 'm-list' }); st.card.classList.add('has-cards'); st.card.prepend(box); }
  mobileTools(st); st.paintTools?.();
  box.replaceChildren(...rows.map(tr => {
    const [t, s, d, label] = make_(tr.dataset.id, by(st, tr)), i = st.heads.indexOf(label), tag = i >= 0 ? $('.tag', tr.cells[i])?.outerHTML ?? '' : '', small = d === null, b = make('button', { type: 'button', className: `m-card${small ? ' m-card--sm' : ''}`, onclick: () => viewRow(tr) });
    const text = `<span><strong>${esc(t)}</strong><span>${esc(s)}</span>${small ? '' : `<small>${esc(d)}</small>`}</span>`;
    if (!small) b.innerHTML = `<span class="m-card__top">${text}<i><svg class="icon" aria-hidden="true"><use href="#i-keyboard_arrow_right"/></svg></i></span><span class="m-card__foot"><small>狀態</small>${tag}</span>`;
    else { b.innerHTML = text + tag; if (label === 'download') { b.insertAdjacentHTML('beforeend', '<span class="m-card__dl" role="button" tabindex="0" aria-label="下載"><svg class="icon"><use href="#i-download-02"/></svg></span>'); $('.m-card__dl', b).onclick = e => { const x = $('[data-action="下載"], [aria-label="下載"]', tr); if (x) { e.stopPropagation(); x.click(); } }; } }
    return b;
  }));
}
function drawPagination(st, total, pages) {
  const p = $('.pagination', st.card); if (!p) return;
  const go = n => { st.page = n; drawTable(st); };
  const arrow = (id, to, label) => { const b = make('button', { type: 'button', disabled: to < 1 || to > pages, onclick: () => go(to) }, icon(id, 'icon-20')); b.setAttribute('aria-label', label); return b; };
  // 超過 7 頁時依 Figma 顯示：目前頁附近 5 頁＋頭尾，其餘以 ··· 省略
  const from = Math.max(1, Math.min(st.page - 2, pages - 4)), near = [...Array(5)].map((_, i) => from + i), list = pages <= 7 ? [...Array(pages)].map((_, i) => i + 1) : [...new Set([1, ...near, pages])];
  const nums = list.flatMap((n, k) => { const i = n - 1, gap = k && n - list[k - 1] > 1 ? [make('span', { ariaHidden: 'true' }, '···')] : []; const b = make('button', { type: 'button', onclick: () => go(i + 1) }, String(i + 1)); if (i + 1 === st.page) b.setAttribute('aria-current', 'page'); return [...gap, b]; });
  const size = make('button', { type: 'button', className: 'control control--outlined select' }, make('span', { className: 'select__value' }, st.size + ' 條/頁'), icon('keyboard_arrow_down', 'icon-20 c-text-quaternary'));
  size.setAttribute('aria-haspopup', 'listbox');
  size.onclick = () => menu(size, ['5 條/頁', '10 條/頁', '20 條/頁'], st.size + ' 條/頁', v => { st.size = parseInt(v); st.page = 1; drawTable(st); });
  const jump = make('input', { inputMode: 'numeric' }); jump.setAttribute('aria-label', '跳頁');
  jump.onchange = () => { const n = parseInt(jump.value); if (n >= 1 && n <= pages) go(n); else jump.value = ''; };
  p.replaceChildren(make('div', { className: 'pagination__pages' }, arrow('keyboard_arrow_left', st.page - 1, '上一頁'), ...nums, arrow('keyboard_arrow_right', st.page + 1, '下一頁')),
    `共 ${total} 筆資料`, size, '跳頁', jump);
}

/* ---- 分段篩選 ---- */
const SEGMENT_RULES = {
  '可入場': tr => $$('.tag', tr).some(t => t.textContent.trim() === '可入場'), '可申報': tr => /施工中/.test(tr.textContent),
  '已排定': tr => /待驗收|已排定/.test(tr.textContent), '待排定': tr => /待排定/.test(tr.textContent),
  '特殊作業中': (tr, st) => !/^(—|無|)$/.test(cellText(tr, st.heads.indexOf('特殊作業'))),
  '本月': (tr, st) => cellText(tr, st.heads.indexOf('結案時間')).startsWith('12'), '上月': (tr, st) => cellText(tr, st.heads.indexOf('結案時間')).startsWith('11'),
  '進行中': tr => !/已結案/.test(tr.textContent), '未結案': tr => !/已結案/.test(tr.textContent),
  '允許進場': tr => /允許/.test(tr.textContent), '拒絕進場': tr => /拒絕/.test(tr.textContent),
  '人員': tr => !/[A-Z]{2,3}-\d{4}(?!-)/.test(tr.cells[0].textContent + tr.cells[1].textContent), '車輛': tr => /[A-Z]{2,3}-\d{4}(?!-)/.test(tr.cells[0].textContent + tr.cells[1].textContent),
  '全部符合': (tr, st) => cellText(tr, st.heads.indexOf('結果')) === '符合', '有缺失': (tr, st) => cellText(tr, st.heads.indexOf('結果')) === '不符合', '停權': tr => /停權/.test(tr.textContent),
};
function applySegment(st, label) {
  const key = label.replace(/（.*|\s*\d+$/g, '');
  st.filters.seg = /^(全部|近 12 個月|今年|去年|本季|自訂)$/.test(key) ? null : (T_SEGMENT[`${st.id}.${key}`] ?? SEGMENT_RULES[key]) ? tr => (T_SEGMENT[`${st.id}.${key}`] ?? SEGMENT_RULES[key])(tr, st) : tr => [...tr.cells].some(c => c.textContent.trim() === key || c.textContent.includes(key));
  st.page = 1; drawTable(st);
}

/* ---- 下拉篩選 ---- */
/** 棟別：有施工單就看施工單的位置，沒有才看列上的位置欄 */
const rowPlace = (tr, i) => viewOrder(tr.textContent.match(/CW-\d{4}-\d{4}/)?.[0])?.place ?? (i >= 0 ? cellText(tr, i) : '');
const rowService = tr => CONTRACTORS.find(c => c.name === tr.dataset.id)?.service ?? '';
function openFilterSelect(b, page) {
  const label = b.dataset.select, conf = FILTER_COLUMNS[label], st = tables.get(page), cur = selectValue(b);
  if (!conf) return menu(b, optionsFor('', label) ?? [cur], cur, v => { setSelect(b, v); if (label === '全部樓層') filterGantt(page); else if (/^[AB]棟/.test(label)) toast(`已切換至 ${v}`); });
  const i = st ? st.heads.findIndex(h => conf.column?.test(h)) : -1;
  const value = /^全部(建物|棟別)$/.test(label) ? tr => rowPlace(tr, i) : label === '全部服務項目' && i < 0 ? rowService : i >= 0 ? tr => cellText(tr, i) : tr => tr.textContent;
  const items = conf.items ?? (label === '全部服務項目' && st && i < 0 ? [...new Set(st.rows.map(rowService))].filter(Boolean) : st && i >= 0 ? [...new Set(st.rows.map(r => cellText(r, i)))].filter(Boolean) : []);
  menu(b, [label, ...items], cur, v => {
    setSelect(b, v);
    if ($('.gantt', page)) return filterGantt(page);
    if (/^report/.test(current.id)) filterReport(page, current.id);
    if (!st) return;
    (st.filters.sel ??= {})[label] = v === label ? null : tr => value(tr).includes(v);
    st.page = 1; drawTable(st);
  });
}
function filterGantt(page) {
  const v = $$('.select__value', page).map(e => e.textContent), b = v[0], f = v[1];
  $$('.gantt__row:not(.gantt__head)', page).forEach(r => { const n = $('.gantt__name', r).textContent; r.hidden = !((b === '全部建物' || n.startsWith(b)) && (f === '全部樓層' || n.split(' ').includes(f))); });
}

/* ---- 排序、勾選 ---- */
function sortTable(btn, page) {
  const st = tables.get(page), th = btn.closest('th'), i = th.cellIndex, dir = st.sort?.i === i ? -st.sort.dir : 1;
  $$('th[aria-sort]', st.table).forEach(h => h.setAttribute('aria-sort', 'none'));
  st.sort = { i, dir }; th.setAttribute('aria-sort', dir > 0 ? 'ascending' : 'descending'); drawTable(st);
}
function syncChecks(st) {
  const all = $('[data-check-all]', st.table), bar = $('.toolbar .choice input', st.card.closest('.page')); if (!all) return;
  const c = $$('[data-check-row]', st.body), n = c.filter(x => x.checked).length;
  for (const a of [all, bar]) if (a) { a.checked = n > 0 && n === c.length; a.indeterminate = n > 0 && n < c.length; }
}

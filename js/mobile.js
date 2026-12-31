/* 手機版型（720px 以下），依 Figma「Breakpoint：Mobile」：App-Bar、Mobile-Filter、Mobile-List、Action-Bar、審核面板。 */
const I_FILTER = '<svg class="icon icon-16" viewBox="0 0 16 16" aria-hidden="true"><path transform="translate(.83 .83)" fill="currentColor" fill-rule="evenodd" d="M13.33 7.17a6.17 6.17 0 1 0-12.33 0 6.17 6.17 0 0 0 12.33 0ZM14.33 7.17A7.17 7.17 0 1 1 0 7.17a7.17 7.17 0 0 1 14.33 0ZM8.5 9a.5.5 0 0 1 0 1H5.83a.5.5 0 0 1 0-1H8.5Zm.67-2.33a.5.5 0 0 1 0 1h-4a.5.5 0 0 1 0-1h4Zm.66-2.34a.5.5 0 0 1 0 1H4.5a.5.5 0 0 1 0-1h5.33Z"/></svg>';
const I_SORT = '<svg class="icon icon-16" viewBox="0 0 16 16" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.33v9.03c0 .7-.05.76-.52.35L3.3 10.55"/><path d="M10 12.67V3.64c0-.7.05-.76.52-.35l2.18 2.16"/></g></svg>';
/** 排序按鈕：[Figma 標籤, 對應欄位]；未設定的欄位在該列表沒有時略過 */
const M_SORT = {
  home: ['依進場時間', '施工單'], applications: ['依申請日期', '施工單'], reviews: ['依申請日期', '施工單'], forms: ['依更新日期', '更新日期'],
  'v-home': ['依期限', '施工期間'], 'v-applications': ['依申請日期', '施工單'], 'v-forms': ['依更新日期', '更新日期'], 'v-notices': ['依期限', '改善期限'], 'v-closing': ['依期限', '施工期間'], 'v-people': ['依到期日', '勞保有效至'], 'v-vehicles': ['依到期日', '檢驗有效至'], 'v-machines': ['依到期日', '檢驗有效至'],
  't-home': ['依期限', '施工期間'], 't-applications': ['依申請日期', '施工單'], 't-notices': ['依期限', '改善期限'], 't-closing': ['依期限', '施工期間'], 't-contractors': ['依合作工程', '合作工程'],
};
function mobileTools(st) {
  const conf = M_SORT[st.id], bar = $('.toolbar', st.el); if (!conf || !bar || $('.m-tools', st.card)) return;
  const f = make('button', { type: 'button', className: 'm-tool' }), s = make('button', { type: 'button', className: 'm-tool' }); let label = conf[0];
  const paint = () => { const n = Object.values(st.filters.sel ?? {}).filter(Boolean).length + (st.filters.seg ? 1 : 0) + (st.filters.range ? 1 : 0); f.innerHTML = `${I_FILTER}<span>篩選${n ? `（${n}）` : ''}</span>`; s.innerHTML = `${I_SORT}<span>${label}</span>`; };
  st.paintTools = paint; f.onclick = () => openFilterSheet(st);
  const col = h => st.heads.indexOf(h), opts = { [conf[0]]: [col(conf[1]) >= 0 ? col(conf[1]) : 0, /施工單|更新日期|合作工程/.test(conf[1]) ? -1 : 1], '依名稱': [0, 1], '依狀態': [st.heads.findIndex(h => /狀態|入場資格/.test(h)), 1] };
  if (/^CW|^VI|^ST/.test(st.rows[0]?.dataset.id ?? '')) { opts['依單號'] = opts['依名稱']; delete opts['依名稱']; }
  s.onclick = () => menu(s, Object.keys(opts).filter(k => opts[k][0] >= 0), label, v => { label = v; st.sort = { i: opts[v][0], dir: opts[v][1] }; $$('th[aria-sort]', st.table).forEach(h => h.setAttribute('aria-sort', 'none')); st.page = 1; drawTable(st); });
  st.card.prepend(make('div', { className: 'm-tools' }, f, s)); paint();
  const head = make('div', { className: 'm-sheet__head' }, closeX(() => closeSheets()), make('h2', {}, '篩選'), make('button', { type: 'button', className: 'btn btn--outlined btn--subordinate', onclick: () => clearFilters(st) }, '清除'), make('button', { type: 'button', className: 'btn btn--filled btn--superior', onclick: () => closeSheets() }, '完成')); bar.prepend(head);
}
const closeX = fn => { const x = make('button', { type: 'button', className: 'icon-btn', onclick: fn }, icon('close-line', 'c-text-tertiary')); x.setAttribute('aria-label', '關閉'); return x; };
function openFilterSheet(st) { st.el.classList.add('is-filtering'); }
function closeSheets() { closePopover(); current?.el.classList.remove('is-filtering', 'is-reviewing'); }
// 點面板以外的地方關閉
document.addEventListener('click', e => { const el = current?.el; if (!phone.matches || !el?.matches('.is-filtering,.is-reviewing') || e.target.closest('.toolbar, .m-review, .popover, .m-tool, .action-bar, .viewer, .overlay, .guide-bar') || !e.target.isConnected) return; e.preventDefault(); e.stopPropagation(); closeSheets(); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('.popover, .overlay, .viewer')) closeSheets(); });

/* ---- App-Bar 與底部按鈕列 ---- */
/** Figma 手機稿的底部按鈕列有「取消」，桌面表頭沒有的頁面 */
const M_CANCEL = /^(supplement|v-improve|v-improve-overdue|v-resume|v-completion|v-recompletion|v-company|t-company)$/;
function mobileLayout(el, id) {
  const head = $('.card-head--fixed', el), row = head && $(':scope > .row', head), on = phone.matches; app.classList.toggle('has-appbar', on && !!row); if (!row) return;
  row.classList.add('app-bar'); let bar = $(':scope > .action-bar', el);
  if (on && !bar) {
    const bs = [...row.children].filter(b => b.matches('.btn')); if (!bs.length) return;
    bar = make('div', { className: 'action-bar' }, ...bs); el.append(bar);
    if (M_CANCEL.test(id) && !bs.some(b => b.textContent === '取消') && bs.some(b => !b.hidden)) { const c = make('button', { type: 'button', className: 'btn btn--outlined btn--subordinate m-only' }, '取消'); c.dataset.back = ''; bar.prepend(c); }
    if (id === 'review-detail') reviewSheet(el, bar);
  } else if (!on && bar) {
    $$('.m-only', bar).forEach(x => x.remove()); const p = $('.m-review', el); if (p) { bar.append(...$$('.m-review__foot .btn', p)); $$('.m-review__part', p).forEach(x => x.remove()); p.classList.remove('m-review'); el.classList.remove('is-reviewing'); }
    row.append(...bar.children); bar.remove();
  }
}
/** 施工審核（手機）：審核表單放進底部面板，附申請摘要與文件（Figma：.審核面板） */
function reviewSheet(el, bar) {
  const send = $('.btn', bar), panel = $('[data-return-fields]', el)?.parentElement; if (!panel || panel.hidden || send.hidden) return;
  const id = current.rec, part = (cls, ...c) => make('div', { className: `m-review__part ${cls}` }, ...c), title = make('h2', {}), val = t => $$('.dl__row', el).find(r => $('dt', r).textContent === t)?.querySelector('dd').textContent ?? '—';
  const paint = () => title.textContent = `${$('.choice input[type=radio]:checked', panel)?.value ?? '審核'}｜${id}`;
  const info = part('m-review__info', make('h2', { className: 'section-title' }, '申請資訊')), dl = make('div'); dl.innerHTML = Field.dl(['發包單位', '施工類型', '施工位置', '施工期間', '承攬商', '特殊作業'].map(t => [t, val(t)])); info.append(dl);
  const docs = part('m-review__docs', make('h2', { className: 'section-title' }, '申請文件')); $$('.table tbody tr', el).map(r => r.cells[1]?.textContent.trim()).filter(t => /\.\w{3,4}$/.test(t)).forEach(n => { const b = make('button', { type: 'button', className: 'm-doc' }, n); b.dataset.doc = n; docs.append(b); });
  panel.classList.add('m-review'); panel.prepend(part('m-review__grab', make('i')), part('m-sheet__head', closeX(closeSheets), title), info, docs); panel.append(part('m-review__foot', send)); paint(); panel.addEventListener('change', paint);
  bar.append(make('button', { type: 'button', className: 'btn btn--filled btn--superior m-only', onclick: () => el.classList.add('is-reviewing') }, '審核')); el.classList.add('is-reviewing');
}
/** 選單底部：手機頁首只有通知，行事曆與登出放在選單裡 */
function navFoot() {
  const R = ROLES[role], cal = make('button', { type: 'button', className: 'nav__item', onclick: () => role === 'property' ? (app.classList.remove('is-collapsed'), go('calendar')) : vendorSchedule(cal) }, icon('calendar-03'), make('span', {}, role === 'property' ? '施工行事曆' : '施工行程'));
  return make('div', { className: 'nav__foot' }, cal, make('div', { className: 'nav__user' }, make('span', {}, make('strong', {}, R.name), make('small', {}, R.title ?? '')), make('button', { type: 'button', onclick: () => go('login') }, '登出')));
}
/** 彈窗標題裡的單號不從中間斷行 */
const keepCode = h => { if (h && !h.children.length) h.innerHTML = esc(h.textContent).replace(/[A-Z]{2}-\d{4}-\d{2,4}/g, m => `<span class="nowrap">${m}</span>`); };

/* ---- 待辦事項：手機一次看一張，左右按鈕或滑動切換（Figma：Carousel） ---- */
const todoBox = list => list.closest('.task-wrap') ?? list;
function todoCarousel(list) {
  if (!list.paint) {
    const wrap = make('div', { className: 'task-wrap' }), btn = (cls, i, label, step) => { const b = make('button', { type: 'button', className: `task-nav task-nav--${cls}`, onclick: () => move(step) }, icon(i)); b.setAttribute('aria-label', label); return b; };
    const prev = btn('prev', 'keyboard_arrow_left', '上一張', -1), next = btn('next', 'keyboard_arrow_right', '下一張', 1), cards = () => $$('.task', list), size = () => (cards()[0]?.offsetWidth ?? 0) + 12;
    const move = step => list.scrollTo({ left: (Math.round(list.scrollLeft / size()) + step) * size(), behavior: 'smooth' });
    list.replaceWith(wrap); wrap.append(list, prev, next); wrap.hidden = list.hidden; list.hidden = false;
    list.paint = () => { const i = Math.round(list.scrollLeft / size()), n = cards().length; prev.hidden = i <= 0; next.hidden = i >= n - 1; };
    list.addEventListener('scroll', list.paint, { passive: true }); new MutationObserver(() => list.paint()).observe(list, { childList: true });
  }
  list.paint();
}

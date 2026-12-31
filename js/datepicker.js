/* 日期元件：依 Figma「Style & Component｜DatePicker / Calendar」
 * 單日（Calendar/Single-Date，304px、底部「今天」）與區間（Calendar/Range-Date，632px 雙月）。
 * 觸發元素：<button class="control range" data-range="date|time" data-start data-end>；沒有 data-end 即為單日。 */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
const pad2 = n => String(n).padStart(2, '0');
const fmtDot = d => `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())}`;
const fmtDash = d => fmtDot(d).replaceAll('.', '-');
const parseDay = s => { const m = /(\d{4})[.-](\d\d)[.-](\d\d)/.exec(s ?? ''); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const isRange = b => 'end' in b.dataset;

/** 更新欄位顯示；空值時顯示提示文字 */
function setRange(b, start, end) {
  b.dataset.start = start ?? ''; if (isRange(b)) b.dataset.end = end ?? '';
  const s = b.querySelectorAll('span'), time = b.dataset.range === 'time';
  s[0].textContent = start || (isRange(b) ? (time ? '開始時間' : '開始日期') : '年／月／日');
  if (isRange(b)) s[1].textContent = end || (time ? '結束時間' : '結束日期');
  b.classList.toggle('is-empty', !start);
}

function openRange(b, onChange) { b.dataset.range === 'time' ? openTime(b, onChange) : openCalendar(b, onChange); }

function openCalendar(b, onChange) {
  const range = isRange(b); let from = parseDay(b.dataset.start), to = range ? parseDay(b.dataset.end) : null, picking = false, hover = null, mode = 'day';
  const base = (range ? to : from) ?? new Date(), today = new Date();
  let view = new Date(base.getFullYear(), base.getMonth() - (range ? 1 : 0), 1);
  const el = make('div', { className: 'calendar' + (range ? ' calendar--range' : '') });
  const nav = (id, step, label) => { const x = make('button', { type: 'button', className: 'calendar__nav', onclick: () => { view = new Date(view.getFullYear(), view.getMonth() + step, 1); draw(); } }, icon(id, 'icon-18 c-text-quaternary')); x.setAttribute('aria-label', label); return x; };
  const commit = () => { setRange(b, fmtDot(from), range ? fmtDot(to) : null); b.closest('.field')?.classList.remove('is-invalid'); closePopover(true); onChange?.(); };
  const pick = d => {
    if (!range) { from = d; return commit(); }
    if (!picking) { from = d; to = null; picking = true; return draw(); }
    [from, to] = d < from ? [d, from] : [from, d]; commit();
  };
  const title = m => {
    const y = make('button', { type: 'button', onclick: () => { mode = mode === 'year' ? 'day' : 'year'; draw(); } }, String(m.getFullYear())), n = make('button', { type: 'button', onclick: () => { mode = mode === 'month' ? 'day' : 'month'; draw(); } }, MONTHS[m.getMonth()]);
    y.setAttribute('aria-label', '選擇年份'); n.setAttribute('aria-label', '選擇月份');
    return make('div', { className: 'calendar__title' }, y, n);
  };
  const grid = m => {
    const g = make('div', { className: 'calendar__grid' }, ...WEEK.map(w => make('span', { className: 'calendar__week' }, w)));
    const first = addDays(m, -m.getDay()), days = Math.ceil((m.getDay() + new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate()) / 7) * 7;
    const end = to ?? (picking ? hover : null), [lo, hi] = from && end ? (from <= end ? [from, end] : [end, from]) : [from, from];
    for (let i = 0; i < days; i++) {
      const d = addDays(first, i), other = d.getMonth() !== m.getMonth(), t = +d;
      const c = make('button', { type: 'button', className: 'calendar__day' }, make('span', {}, String(d.getDate())));
      if (other) c.classList.add('is-other');
      else if (range && lo && hi && t > +lo && t < +hi) c.classList.add('is-middle');
      else if ((lo && t === +lo) || (hi && t === +hi)) { c.classList.add('is-active'); c.setAttribute('aria-pressed', 'true'); }
      if (!other && fmtDot(d) === fmtDot(today)) c.classList.add('is-today');
      c.setAttribute('aria-label', fmtDash(d)); c.dataset.day = fmtDash(d);
      c.onclick = () => pick(d);
      if (range) c.onmouseenter = () => { if (picking && +hover !== t) { hover = d; draw(true); } };
      g.append(c);
    }
    return g;
  };
  /** 年、月快速選擇 */
  const chooser = () => {
    const g = make('div', { className: 'calendar__choose' }), y = view.getFullYear();
    const items = mode === 'year' ? Array.from({ length: 12 }, (_, i) => [y - 5 + i, () => { view = new Date(y - 5 + i, view.getMonth(), 1); mode = 'month'; draw(); }]) : MONTHS.map((n, i) => [n, () => { view = new Date(y, i, 1); mode = 'day'; draw(); }]);
    items.forEach(([t, fn]) => { const c = make('button', { type: 'button', onclick: fn }, String(t)); if (t === y || t === MONTHS[view.getMonth()]) c.className = 'is-active'; g.append(c); });
    return g;
  };
  function draw(keep) {
    const m2 = new Date(view.getFullYear(), view.getMonth() + 1, 1);
    const head = make('div', { className: 'calendar__head' }, nav('keyboard_double_arrow_left', -12, '前一年'), nav('keyboard_arrow_left', -1, '前一月'), title(view), ...(range ? [title(m2)] : []), nav('keyboard_arrow_right', 1, '後一月'), nav('keyboard_double_arrow_right', 12, '後一年'));
    const body = make('div', { className: 'calendar__body' }, ...(mode !== 'day' ? [chooser()] : range ? [grid(view), grid(m2)] : [grid(view)]));
    el.replaceChildren(head, body);
    if (!range) el.append(make('div', { className: 'calendar__foot' }, make('button', { type: 'button', onclick: () => pick(new Date(today.getFullYear(), today.getMonth(), today.getDate())) }, '今天')));
  }
  draw(); focusField(b, () => { setRange(b, '', ''); onChange?.(); });
  popover(b, el, { gap: 4 }); $('.is-active, .is-today', el)?.focus({ preventScroll: true });
}

/** 時段：兩欄半小時清單，沿用同一組樣式 */
function openTime(b, onChange) {
  const range = isRange(b), slots = Array.from({ length: 48 }, (_, i) => `${pad2(i >> 1)}:${i % 2 ? '30' : '00'}`); let s = b.dataset.start || '08:00', e = b.dataset.end || '17:00';
  const el = make('div', { className: 'calendar calendar--time' });
  const col = (name, get, set) => { const c = make('div', { className: 'time-col' }, make('span', { className: 'calendar__week' }, name)); const list = make('div', { className: 'time-list' }); slots.forEach(t => { const x = make('button', { type: 'button', onclick: () => { set(t); $$('button', list).forEach(q => q.classList.toggle('is-active', q === x)); } }, t); if (t === get()) x.className = 'is-active'; list.append(x); }); c.append(list); return c; };
  const ok = make('button', { type: 'button', onclick: () => { if (range && e <= s) return toast('結束時間需晚於開始時間', 'info'); setRange(b, s, e); closePopover(true); onChange?.(); } }, '確定');
  el.append(make('div', { className: 'time-cols' }, col('開始', () => s, t => s = t), ...(range ? [col('結束', () => e, t => e = t)] : [])), make('div', { className: 'calendar__foot' }, ok));
  focusField(b, () => { setRange(b, '', ''); onChange?.(); });
  popover(b, el, { gap: 4 }); $$('.is-active', el).forEach(x => x.scrollIntoView({ block: 'center' }));
}

/** Focus 狀態：外框變色，日曆圖示換成清除 */
function focusField(b, onClear) {
  const ic = $(':scope > .icon:last-of-type', b), old = ic.innerHTML; ic.innerHTML = '<use href="#i-close-line"/>'; ic.classList.add('range__clear');
  ic.onclick = ev => { ev.stopPropagation(); closePopover(true); onClear(); };
  popCleanup = () => { ic.innerHTML = old; ic.classList.remove('range__clear'); ic.onclick = null; };
}
let popCleanup = null;

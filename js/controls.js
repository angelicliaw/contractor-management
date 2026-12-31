/* 共用控制項：下拉選單、日期區間、標籤多選、彈出確認、提示訊息 */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const icon = (id, cls = '') => { const t = document.createElement('template'); t.innerHTML = `<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`; return t.content.firstChild; };

function toast(text, type = 'success') {
  const t = make('div', { className: 'toast' }, icon(type === 'success' ? 'check-circle-fill' : 'error', type === 'success' ? 'c-status-success' : 'c-status-warning'), text);
  $('#toasts').append(t);
  setTimeout(() => t.remove(), 3200);
}

/* ---- 浮層定位 ---- */
let openPop = null;
function closePopover(focus) {
  if (!openPop) return;
  popCleanup?.(); popCleanup = null;
  openPop.el.remove(); openPop.anchor.classList.remove('is-open'); openPop.anchor.removeAttribute('aria-expanded');
  if (focus) openPop.anchor.focus();
  openPop = null;
}
function popover(anchor, el, { align = 'left', width, gap = 4 } = {}) {
  const same = openPop?.anchor === anchor; closePopover(); if (same) return;
  el.classList.add('popover'); root.append(el);
  const at_ = e => { const q = e.getBoundingClientRect(); return { left: q.left - view.x, right: q.right - view.x, top: q.top - view.y, bottom: q.bottom - view.y, width: q.width, height: q.height }; }, r = at_(anchor); // 座標換算成裝置外框內的位置
  if (width) el.style.width = Math.max(r.width, width) + 'px';
  const b = at_(el);
  let x = align === 'right' ? r.right - b.width : r.left, y = r.bottom + gap;
  if (y + b.height > view.h - 8 && r.top - b.height - 4 > 8) y = r.top - b.height - 4;
  el.style.left = Math.max(8, Math.min(x, view.w - b.width - 8)) + 'px'; el.style.top = Math.max(8, y) + 'px';
  if (y + b.height > view.h - 8) el.style.maxHeight = view.h - y - 8 + 'px';
  anchor.classList.add('is-open'); anchor.setAttribute('aria-expanded', 'true');
  openPop = { el, anchor };
}
document.addEventListener('pointerdown', e => { if (openPop && !openPop.el.contains(e.target) && !openPop.anchor.contains(e.target)) closePopover(); });
document.addEventListener('scroll', e => { if (openPop && !openPop.el.contains(e.target)) closePopover(); }, true);
document.addEventListener('keydown', e => {
  if (!openPop) return;
  if (e.key === 'Escape') { e.stopPropagation(); closePopover(true); }
  if (/^Arrow(Down|Up)$/.test(e.key)) {
    const it = $$('.menu__item', openPop.el); if (!it.length) return; e.preventDefault();
    const i = it.indexOf(document.activeElement); it[(i + (e.key === 'ArrowDown' ? 1 : -1) + it.length) % it.length].focus();
  }
}, true);

/* ---- 下拉選單 ---- */
function menu(anchor, spec, value, onPick) {
  if (Array.isArray(spec)) spec = { items: spec };
  const m = make('div', { className: 'menu' }); m.setAttribute('role', 'listbox');
  const add = t => {
    const b = make('button', { type: 'button', className: 'menu__item', onclick: () => { closePopover(true); onPick(t); } }, t);
    b.setAttribute('role', 'option'); b.setAttribute('aria-selected', String(t === value));
    if (spec.disabled?.includes(t)) b.append(make('small', {}, '停用'));
    m.append(b);
  };
  if (spec.groups) for (const [g, list] of Object.entries(spec.groups)) { m.append(make('div', { className: 'menu__group' }, g)); list.forEach(add); }
  else (spec.items ?? []).forEach(add);
  if (spec.add) m.append(make('button', { type: 'button', className: 'menu__item menu__item--add', onclick: () => { closePopover(true); onPick(null, spec.add); } }, '＋ ' + spec.add));
  popover(anchor, m, { width: 120 });
  ($('[aria-selected=true]', m) ?? $('.menu__item', m))?.focus({ preventScroll: true });
}
const optionsFor = (scope, label) => OPTIONS[`${scope}.${label}`] ?? OPTIONS[label];
const selectValue = b => $('.select__value', b).textContent;
function setSelect(b, v) { $('.select__value', b).textContent = v; b.classList.toggle('is-empty', !v); }
/** 依欄位名稱找出同一表單內的控制項 */
function fieldOf(root, label) {
  return $$('.field', root).find(f => $('.field__label', f)?.textContent.replace('*', '').trim() === label);
}

function openSelect(b, scope, root) {
  const label = b.dataset.select;
  if (b.classList.contains('control--outlined')) return openFilterSelect(b, root);
  const cur = selectValue(b);
  let spec = optionsFor(scope, label) ?? [cur];
  if (label === '到期處理' && root && $('[data-select="類別"] .select__value', root)?.textContent === '公司文件') spec = OPTIONS['到期處理.公司文件'];
  if (label === '正確答案' && $('[data-select="題型"] .select__value', root)?.textContent === '是非題') spec = ['是', '否'];
  if (label === '工作項目') spec = PARTS[$('[data-select="作業性質"] .select__value', b.closest('.work-item'))?.textContent] ?? spec;
  if (/^(施工單|關聯違規|來源巡查|主施工者|承攬商會同人員)$/.test(label)) spec = liveOptions(label, cur);
  if (Array.isArray(spec) && cur && !spec.includes(cur)) spec = [cur, ...spec];
  menu(b, spec, cur, (v, added) => {
    if (added) return clearForm(b, root, added);
    setSelect(b, v); b.closest('.field')?.classList.remove('is-invalid');
    if (label === '作業性質') setSelect($('[data-select="工作項目"]', b.closest('.work-item')), PARTS[v]?.[0] ?? '');
    applySetting(scope, label, v, root); linkFields(label, v, root, scope); if (label === '發包單位（租戶）') pickTenant(root, v);
  });
}
/** 由示範資料產生的選項 */
function liveOptions(label, cur) {
  if (label === '關聯違規') return VIOLATIONS.filter(v => !v.past && v.status !== '已結案').map(v => `${v.id} ${v.type}`);
  if (label === '來源巡查') return INSPECTIONS.map(i => `${i.id}（${i.time.slice(0, 5)} ${i.type.replace('特殊作業：', '')}巡查）`);
  if (label === '主施工者') return ['CW-2026-0131', 'CW-2026-0132', 'CW-2026-0128'].map(i => `${order(i).contractor}（${i}）`);
  if (label === '承攬商會同人員') return [cur, ...NAMES.slice(1, 5).map(n => `${n}（工地主任）`)];
  return ORDERS.filter(o => /施工中|進場準備中|待驗收|停工/.test(o.status)).slice(0, 14).map(orderLabel);
}
const orderLabel = o => `${o.id}｜${o.contractor}｜${o.place}`;
/* ---- 設定彈窗：每個項目各自的設定值，儲存後保留 ---- */
const settingKey = (id, name) => `${id}|${name}`;
const savedSettings = {};
function readForm(root) { const o = {}; $$('.field', root).forEach(f => { const l = $('.field__label', f)?.textContent.replace('*', '').trim(); if (!l) return; const s = $('.select', f), c = $('.control--chips', f), i = $('.control input', f), r = $('.range', f); o[l] = s ? selectValue(s) : c ? $$('.chip', c).map(x => x.firstChild.textContent) : i ? i.value : r ? r.dataset.start : undefined; }); o['*'] = $$('.switch', root).map(x => x.checked); return o; }
function writeForm(root, v, from) {
  $$('.field', root).forEach(f => { const l = $('.field__label', f)?.textContent.replace('*', '').trim(); if (!(l in v) || l === from || v[l] === undefined) return; const s = $('.select', f), c = $('.control--chips', f), i = $('.control input', f); if (s) setSelect(s, v[l]); else if (c) { $$('.chip', c).forEach(x => x.remove()); v[l].forEach(t => addChip(c, t)); } else if (i) i.value = v[l]; });
  if (v['*']) $$('.switch', root).forEach((x, i) => { if (v['*'][i] !== undefined) x.checked = v['*'][i]; });
  if (v.checks) setChecks(root, v.checks);
  if (v.file) { const p = $$('span, p', root).find(x => /\.mp4/.test(x.textContent)); if (p) p.textContent = v.file; }
}
/** 重繪作業前檢點項目 */
function setChecks(root, list) {
  const more = $$('span, p', root).find(x => /^⋯ 其餘/.test(x.textContent)), box = checkBox(root); if (!box) return;
  const made = list.map(t => checkRow(root, t)); more?.closest('.item')?.remove(); checkRows(root).forEach(r => r.remove()); box.prepend(...made); recount(root.closest('.dialog') ?? root);
}
/** 新增項目時的名稱欄位；選回既有項目時移除 */
function nameField(root, b, label, on) {
  let f = $('[data-new-name]', root); if (!on) { f?.remove(); return; } if ($$('.field', root).some(x => /名稱$/.test(labelOf(x)) && !x.dataset.newName)) return;
  if (!f) { const w = make('div'); w.innerHTML = Field.input(`${label}名稱`, '', { req: true }); f = w.firstElementChild; f.dataset.newName = '1'; b.closest('.field').after(f); } $('input', f).value = ''; $('input', f).placeholder = `請輸入${label}名稱，例如${{ '作業類別': '：貨梯吊運作業', '特殊作業': '：潛水作業', '違規類型': '：未依規定停放車輛' }[label] ?? '：自訂項目'}`; $('input', f).focus();
}
/** 檢點項目清單的外框；第一次取用時記住一列當範本，清空後仍可新增 */
function checkBox(root) { const d = root.closest('.dialog') ?? root; if (!d.checkBox) { const r = checkRows(d)[0]; if (!r) return null; d.checkBox = r.parentElement; d.checkTpl = r.cloneNode(true); } return d.checkBox; }
function checkRow(root, text) { checkBox(root); const r = (root.closest('.dialog') ?? root).checkTpl.cloneNode(true); r.hidden = false; $$('span, p', r)[1].textContent = text; return r; }
/** 新增特殊作業：許可單範本改成新建（名稱＋檔案），檢點項目從空白開始；選回既有作業時還原 */
function newPermit(root, on) {
  const sel = $('[data-select="許可單範本"]', root).closest('.field'), table = $('[data-select="巡查檢查表"] .select__value', root); $$('[data-new-permit]', root).forEach(x => x.remove()); sel.hidden = on; if (on) table.dataset.placeholder = '未選擇時依檢點項目建立'; if (!on) return;
  const w = make('div'); w.innerHTML = Field.input('許可單範本名稱', '', { req: true }) + `<div class="field files"><span class="field__label"><i class="req">*</i>許可單範本檔案</span><div class="file" data-upload="file"><button type="button" class="btn btn--outlined btn--subordinate" data-action="上傳"><svg class="icon icon-18 c-text-secondary"><use href="#i-upload"/></svg>上傳</button></div></div>`;
  const fs = [...w.children]; fs.forEach(f => f.dataset.newPermit = ''); sel.after(...fs);
  const name = $('[data-new-name] input', root), permit = $('input', fs[0]); permit.placeholder = '請輸入範本名稱，例如：潛水作業許可申請單 v1.0';
  name.addEventListener('input', () => { if (!permit.dataset.edited) { permit.value = name.value.trim() ? `${name.value.trim()}許可申請單 v1.0` : ''; if (permit.value) fs[0].classList.remove('is-invalid'); } }); permit.addEventListener('input', () => permit.dataset.edited = '1');
  setChecks(root, []); $$('.switch', root).forEach((x, i) => x.checked = i !== 1); name.focus();
}
const checkRows = root => $$('.row', root).filter(r => $$(':scope > span, :scope > p', r).at(-1)?.textContent === '刪除');
function applySetting(id, label, name, root) { const conf = SETTINGS[id]; if (!conf || conf.key !== label) return; const base = root.initial ??= readForm(root); const v = savedSettings[settingKey(id, name)] ?? (conf.values[name] ?? (name === base[label] ? base : undefined)); if (v) writeForm(root, v, label); }
/** 新的許可單範本：加入選單與表單專區，並建立對應的巡查檢查表 */
function savePermit(v) {
  const work = v['特殊作業名稱'], permit = v['許可單範本名稱']; v['許可單範本'] = permit; delete v['許可單範本名稱']; delete v['許可單範本檔案']; OPTIONS['許可單範本'].push(permit);
  if (!v['巡查檢查表']) { v['巡查檢查表'] = `${work}巡查表（${v.checks.length} 項）`; OPTIONS['巡查檢查表'].push(v['巡查檢查表']); }
  const [, title, ver] = permit.match(/^(.*?)\s*(v[\d.]+)?$/); addRow('forms', { '表單名稱': title, '類別': '作業許可', '版本': ver ?? 'v1.0', '更新日期': fmtDash(new Date()), '上傳者': '林益凡', '狀態': { tag: '啟用' } }, title);
  OPTIONS['作業性質'].push(work); PARTS[work] = [`${work.replace(/作業$/, '')}施作`];
}
function saveSetting(id, root) { const conf = SETTINGS[id]; if (!conf) return; const v = readForm(root), name = v[conf.key]; if (checkRows(root).length) v.checks = checkRows(root).map(r => $$('span, p', r)[1].textContent); if (/^新增/.test(name)) { if (id === 'm-special-work') savePermit(v); const n = v['類型名稱'] ?? v['名稱'] ?? v['單元名稱'] ?? v[`${conf.key}名稱`] ?? ''; if (n) { v[conf.key] = n; const o = optionsFor(id, conf.key); (o.items ?? Object.values(o.groups)[0]).push(n); } savedSettings[settingKey(id, n)] = v; } else savedSettings[settingKey(id, name)] = v; }
function addChip(box, v) { const x = make('button', { type: 'button', className: 'chip__x' }, icon('close-line', 'icon-16')); x.setAttribute('aria-label', '移除'); box.insertBefore(make('span', { className: 'chip' }, v, x), $('.chip-add', box)); }
/** 選「＋ 新增○○」：清空下方欄位 */
function clearForm(b, root, name) {
  setSelect(b, name);
  let after = false;
  for (const el of $$('.select, .control input, .control textarea, .chip', root)) {
    if (el === b) { after = true; continue; }
    if (!after || el.readOnly) continue;
    if (el.classList.contains('chip')) el.remove(); else if (el.classList.contains('select')) setSelect(el, ''); else el.value = '';
  }
  $$('.control input:not([readonly])', root)[0]?.focus(); nameField(root, b, b.dataset.select, true); if (root.closest('.dialog')?.dataset.id === 'm-special-work') newPermit(root, true);
}
/** 欄位連動（依規格文件） */
function linkFields(label, v, root, scope) {
  if (!root) return;
  const input = l => { const f = fieldOf(root, l); return f && $('input', f); };
  const sel = l => { const f = fieldOf(root, l); return f && $('.select', f); };
  if (SETTINGS[scope]?.key === label) { nameField(root, null, label, false); if (scope === 'm-special-work') newPermit(root, false); }
  // 特殊作業設定：許可單範本對應的特殊作業、檢點項目、巡查檢查表一起切換
  if (scope === 'm-special-work' && label === '許可單範本' && !/^新增/.test(selectValue(sel('特殊作業')))) { const own = Object.keys(savedSettings).find(k => k.startsWith('m-special-work|') && savedSettings[k]['許可單範本'] === v)?.split('|')[1], n = own ?? Object.entries(SETTINGS[scope].values).find(([, x]) => x['許可單範本'] === v)?.[0]; if (n) { setSelect(sel('特殊作業'), n); applySetting(scope, '特殊作業', n, root); setSelect(sel('許可單範本'), v); toast(`已帶入「${n}」的檢點項目與巡查檢查表`, 'info'); } }
  else if (scope === 'm-special-work' && label === '許可單範本') { const x = Object.values(SETTINGS[scope].values).find(x => x['許可單範本'] === v); if (x) writeForm(root, { '巡查檢查表': x['巡查檢查表'], checks: x.checks }); }
  // 設定彈窗：切換項目時帶入名稱
  const labelName = { '施工類型': '類型名稱', '證照／文件': '名稱', '教材單元': '單元名稱' }[label];
  if (labelName && scope !== 'application-new') { const n = input(labelName); if (n) n.value = v.replace(/^\d+\. /, ''); }
  if (scope === 'm-violation-rules' && label === '違規類型') {
    const g = Object.entries(OPTIONS['m-violation-rules.違規類型'].groups).find(([, l]) => l.includes(v))?.[0];
    const lv = OPTIONS['等級'].find(x => x.startsWith(g)); if (lv) { setSelect(sel('等級'), lv); linkFields('等級', lv, root, scope); }
  }
  if (scope === 'm-violation-rules' && label === '等級') {
    const [act, , , def] = LEVEL_RULES[v.slice(0, 2)]; setSelect(sel('處置'), act); const p = input('預設記點'); if (p) { p.value = def; checkPoints(p, root); }
  }
  if (scope === 'm-certificates' && label === '證照／文件') {
    const g = Object.entries(OPTIONS['證照／文件'].groups).find(([, l]) => l.includes(v))?.[0];
    if (g) { setSelect(sel('類別'), g); linkFields('類別', g, root, scope); }
  }
  if (scope === 'm-certificates' && label === '類別') {
    const f = fieldOf(root, '適用職工別') ?? fieldOf(root, '適用承攬商'), co = v === '公司文件', to = co ? '適用承攬商' : '適用職工別', b = $('.select', f);
    if (b.dataset.select !== to) {
      $('.field__label', f).lastChild.textContent = to; b.dataset.select = to; setSelect(b, co ? '全部承攬商' : '全部施工人員');
      setSelect(sel('到期處理'), co ? '自動暫停承攬資格' : '禁止進場（進場查驗擋下）');
    }
  }
  if (scope === 'm-certificates' && label === '效期計算方式') {
    const y = input('有效年限'), on = v.includes('N 年'); y.readOnly = !on; y.closest('.control').classList.toggle('control--disabled', !on); y.value = on ? '1' : '—'; if (on) y.focus();
  }
  if (label === '題型') {
    const tf = v === '是非題'; 'ABCD'.split('').forEach(k => $$('.field', root).filter(f => $('.field__label', f)?.textContent.replace('*', '').trim() === '選項 ' + k).forEach(f => f.hidden = tf));
    const a = sel('正確答案'); if (a) setSelect(a, tf ? '是' : 'A');
  }
}
/** 記點超出等級範圍時顯示錯誤 */
function checkPoints(input, root) {
  const lv = $('[data-select="等級"] .select__value', root)?.textContent.slice(0, 2), r = LEVEL_RULES[lv]; if (!r) return true;
  const ok = input.value !== '' && +input.value >= r[1] && +input.value <= r[2], f = input.closest('.field');
  f.classList.toggle('is-invalid', !ok); f.dataset.error = `${lv}違規為 ${r[1] === r[2] ? r[1] : r[1] + '–' + r[2]} 點`;
  return ok;
}

/* ---- 標籤多選 ---- */
function openChips(btn) {
  const box = btn.closest('.control--chips'), has = $$('.chip', box).map(c => c.firstChild.textContent);
  const left = (OPTIONS[box.dataset.multi] ?? []).filter(o => !has.includes(o));
  if (!left.length) return toast('已全部選取', 'info');
  menu(btn, left, null, v => { addChip(box, v); box.closest('.field').classList.remove('is-invalid'); });
}

/* ---- 彈出確認 ---- */
function popconfirm(anchor, text, onOk) {
  const el = make('div', { className: 'popconfirm' }, make('p', {}, icon('error', 'c-status-error'), make('span', {}, text)),
    make('footer', {}, make('button', { type: 'button', className: 'btn btn--text btn--subordinate', onclick: () => closePopover(true) }, '取消'),
      make('button', { type: 'button', className: 'btn btn--filled btn--danger', onclick: () => { closePopover(); onOk(); } }, '確定')));
  popover(anchor, el, { align: 'right' }); $('.btn--danger', el).focus();
}

/* ---- 附件 ---- */
function pickFile(accept, onFile) {
  const i = make('input', { type: 'file', accept }); i.onchange = () => i.files[0] && onFile(i.files[0]); i.click();
}
/** 上傳：可選電腦檔案，或直接帶入示範檔案 */
function askFile(btn, accept, sample, onName) {
  menu(btn, ['選擇電腦檔案…', '使用示範檔案'], null, v => v === '使用示範檔案' ? onName(sample) : pickFile(accept, f => onName(f.name, f)));
}
function fileRow(name) {
  const x = make('button', { type: 'button', className: 'icon-btn icon-btn--sm' }, icon('cross-circle', 'icon-16 c-status-error')); x.dataset.fileRemove = ''; x.setAttribute('aria-label', '移除');
  return make('div', { className: 'file' }, icon('attach_file', 'icon-18'), make('span', { className: 'file__name' }, name), x);
}
function uploadButton() {
  const b = make('button', { type: 'button', className: 'btn btn--outlined btn--subordinate' }, icon('upload'), '上傳'); b.dataset.action = '上傳';
  const d = make('div', { className: 'file' }, b); d.dataset.upload = 'file'; return d;
}

/* 裝置外框（示範用）：用電腦檢視手機、平板畫面時，把整個系統放進對應尺寸的外框。
 * 媒體查詢會改依外框寬度套用；用真的手機、平板開啟時不加外框。正式串接時可整支移除。 */
const root = $('#device');
const DEVICES = { phone: { w: 390, h: 844, label: '手機' }, tablet: { w: 1024, h: 768, label: '平板' } };
let device = null;
/** 目前畫面的尺寸與左上角位置；沒有外框時就是瀏覽器視窗 */
const view = {
  get w() { return device ? root.clientWidth : innerWidth; }, get h() { return device ? root.clientHeight : innerHeight; },
  get x() { return device ? root.getBoundingClientRect().left + root.clientLeft : 0; }, get y() { return device ? root.getBoundingClientRect().top + root.clientTop : 0; },
};
/** 與 matchMedia 相同用法，但依外框寬度判斷 */
const phone = { get matches() { return view.w <= 720; } };
const mediaRules = [];
function collectMedia() {
  const walk = rules => { for (const r of rules) { const m = r.media?.mediaText.match(/\((max|min)-width:\s*(\d+)px\)/); if (m) mediaRules.push({ r, text: r.media.mediaText, max: m[1] === 'max', n: +m[2] }); } };
  for (const s of document.styleSheets) { try { walk(s.cssRules); } catch { /* 外部字型樣式無法讀取，略過 */ } }
}
function setDevice(key) {
  const d = DEVICES[key] ?? null, real = d && innerWidth <= d.w + 48; device = d && !real ? { key, ...d } : null; try { sessionStorage.device = key ?? ''; } catch { /* 無法使用瀏覽器儲存時略過 */ }
  if (!mediaRules.length) collectMedia();
  mediaRules.forEach(({ r, text, max, n }) => r.media.mediaText = device ? ((max ? device.w <= n : device.w >= n) ? 'all' : 'not all') : text);
  document.body.classList.toggle('has-device', !!device); root.className = device ? `device device--${key}` : ''; layoutDevice(); onView();
}
function layoutDevice() {
  const s = root.style; if (!device) { s.width = s.height = ''; document.documentElement.style.removeProperty('--vh'); document.documentElement.style.removeProperty('--vw'); $('#device-bar').hidden = $('#status-bar').hidden = true; ['--vh', '--vw', '--sb'].forEach(k => s.removeProperty(k)); return; }
  const w = Math.min(device.w, innerWidth - 40), h = Math.min(device.h, innerHeight - 76); const sb = device.key === 'phone' ? 44 : 0; $('#status-bar').hidden = !sb; s.setProperty('--sb', sb + 'px'); s.width = w + 'px'; s.height = h + 'px'; root.style.setProperty('--vh', h - sb + 'px'); root.style.setProperty('--vw', w + 'px');
  $('#device-bar').hidden = false; $('#device-label').textContent = `${device.label} ${device.w} × ${device.h}`;
}
/** 畫面尺寸改變時，重排導覽、表頭與按鈕列 */
let wasPhone = null;
function onView() { if (typeof current === 'undefined' || !current) return; if (wasPhone !== phone.matches) { wasPhone = phone.matches; if (!app.hidden) drawNav($('#nav .is-active')?.dataset.key ?? ''); } app.classList.remove('is-collapsed'); placeActions(); syncHead(); }
addEventListener('resize', () => { if (device && innerWidth <= device.w + 48) return setDevice(device.key); layoutDevice(); if (wasPhone !== phone.matches) onView(); });
$('#device-exit').onclick = () => { closePopover(); go('login'); };

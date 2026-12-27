'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const LS = { page: 'mushaf.page', marks: 'mushaf.marks', mem: 'mushaf.mem', theme: 'mushaf.theme', reciter: 'mushaf.reciter', pmarks: 'mushaf.pmarks', pstyle: 'mushaf.pstyle', tj: 'mushaf.tj', tafsir: 'mushaf.tafsir', rw: 'mushaf.rw', clean: 'mushaf.clean' };

/* القراء: القائمة الموحّدة في reciters.js (مرتل / مجود / تعليمي) */
const RECITERS = window.REC.list;
const curReciter = () => RECITERS.find(r => r.id === read(LS.reciter, 'husary')) || RECITERS[0];
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const toAr = n => String(n).replace(/[0-9]/g, d => AR_DIGITS[+d]);
const anumHTML = (key, extra = '') => {
  const n = ayahOf(key);
  return `<span class="anum" data-v="${key}"${extra}><span class="anum-n">${n}</span><span class="anum-g" aria-hidden="true">${toAr(n)}</span></span>`;
};
const TOTAL = 604;

let wpSel = null;   /* الكلمة أو الآية المختارة دلوقتي */
const state = { meta: null, page: 1, data: null, cache: new Map(), verse: null, action: 'tafsir', req: 0, offsets: [], zoom: 100, pstyle: 'current', tjOn: false, rw: 'hafs', clean: false };

const mushaf = $('#mushaf'), mushafInner = $('#mushafInner'), loader = $('#loader');

/* ---------- أدوات ---------- */
const AR = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9', '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9' };
const ld = s => String(s).replace(/[٠-٩۰-۹]/g, d => AR[d]);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const normAr = s => (s || '')
  .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08E1\u0640]/g, '')
  .replace(/[\u0622\u0623\u0625\u0671\u0672\u0673]/g, '\u0627')
  .replace(/\u0649/g, '\u064A')
  .replace(/\u0629/g, '\u0647')
  .replace(/\u0624/g, '\u0648').replace(/\u0626/g, '\u064A').replace(/\u0621/g, '')
  .replace(/\s+/g, ' ').trim();
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const surahOf = key => parseInt(key.split(':')[0], 10);
const ayahOf = key => parseInt(key.split(':')[1], 10);

/* ---------- التهيئة ---------- */
async function init() {
  const t = read(LS.theme, 'light');
  setTheme(t);
  state.meta = await fetch('data/meta.json').then(r => r.json());
  let acc = 0;
  state.meta.surahs.forEach(s => { state.offsets[s.n] = acc; acc += s.ayahs; });
  bindUI();
  sizePage();
  const h = parseHash();
  state.design = h.d ? parseInt(h.d, 10) : 5;
  if (state.design) document.documentElement.dataset.design = String(state.design);
  state.pstyle = ['current','mushaf','madina','azhari','tajweed','simple','night'].includes(read(LS.pstyle,'current')) ? read(LS.pstyle,'current') : 'current';
  document.documentElement.dataset.pstyle = state.pstyle;
  state.tjOn = read(LS.tj, '0') === '1';
  document.documentElement.dataset.tj = state.tjOn ? 'on' : 'off';
  const hRw = parseHash().rw;
  state.rw = (window.RW && window.RW.get(hRw || read(LS.rw, 'hafs')).id) || 'hafs';
  document.documentElement.dataset.rw = state.rw;
  document.documentElement.dataset.ayah = (window.RW && window.RW.ayahAudioOf && window.RW.ayahAudioOf(state.rw)) ? '1' : '0';
  state.clean = false;               /* وضع «إخفاء الشرائط» اتغيّر: الدوسة على الصفحة بقت تبدأ التسميع */
  write(LS.clean, '0');
  document.documentElement.dataset.clean = state.clean ? 'on' : 'off';
  const rwChip = document.getElementById('rwName');
  if (rwChip && window.RW) rwChip.textContent = window.RW.get(state.rw).short;
  const saved = parseInt(read(window.RWP ? window.RWP.pageKey() : LS.page, 1), 10);
  await loadPage(h.p || saved || 1);
  if (document.fonts) {
    document.fonts.ready.then(() => { fit(); });
    document.fonts.load('20px Hafs', 'بِسْمِ ٱللَّهِ').then(() => fit()).catch(() => {});
  }
  paintStyleButtons();
  if (state.tjOn || state.pstyle === 'tajweed') setTajweed(true);
  if (window.WP) setTimeout(() => WP.load(curReciter().id), 1500);
  if (h.v) setTimeout(() => openAyah(h.v), 900);
  if (h.s === 'index') setTimeout(() => { renderIndex('surah'); openSheet('indexSheet'); }, 300);
  if (h.s === 'marks') setTimeout(() => { renderMarks(); openSheet('marksSheet'); }, 300);
}

function parseHash() {
  const q = new URLSearchParams(location.hash.replace(/^#/, ''));
  const p = parseInt(q.get('p') || '', 10);
  return { p: Number.isFinite(p) ? p : null, v: q.get('v') || null, s: q.get('s') || null, d: q.get('d') || null, rw: q.get('rw') || null };
}

/* ---------- تحميل الصفحة ---------- */
async function loadPage(n, force = false) {
  if (state.rw !== 'hafs' && window.RWP) return window.RWP.load(n);
  const prevPage = state.page;
  n = Math.min(TOTAL, Math.max(1, n));
  if (n === state.page && state.data && !force) return;
  state.page = n;
  const token = ++state.req;
  let d = state.cache.get(n);
  if (!d) {
    mushaf.classList.add('loading'); loader.hidden = false;
    try {
      d = await fetch(`data/pages/${String(n).padStart(3, '0')}.json`).then(r => r.json());
      state.cache.set(n, d);
    } catch (e) {
      mushaf.classList.remove('loading'); loader.hidden = true;
      return;
    }
    if (token !== state.req) return;
    mushaf.classList.remove('loading'); loader.hidden = true;
  }
  state.data = d;
  render();
  if (!force && Math.abs(n - prevPage) === 1) pageTurn(n > prevPage ? 1 : -1);
  write(LS.page, n);
  if (window.AYKhatma) { try { window.AYKhatma.page(n); } catch (e) {} }
  const pgp = document.getElementById('pgProg');
  if (pgp) pgp.style.width = (n / TOTAL * 100).toFixed(1) + '%';
  try { history.replaceState(null, '', `#p=${n}`); } catch (e) {}
  prefetch(n + 1); prefetch(n - 1);
}

function pageTurn(dir) {
  const inner = mushafInner;
  inner.style.animation = 'none';
  void inner.offsetWidth;
  inner.style.animation = (dir > 0 ? 'turnNext .19s ease-out' : 'turnPrev .19s ease-out');
}

function prefetch(n) {
  if (n < 1 || n > TOTAL || state.cache.has(n)) return;
  const run = () => fetch(`data/pages/${String(n).padStart(3, '0')}.json`).then(r => r.json()).then(d => state.cache.set(n, d)).catch(() => {});
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 1200 }); else setTimeout(run, 350);
}

/* ---------- شكل الصفحة + التجويد الملوّن ---------- */
const TJW = { pages: null, loading: null };
function loadTajweedPages() {
  if (TJW.pages) return Promise.resolve(TJW.pages);
  if (TJW.loading) return TJW.loading;
  TJW.loading = fetch('data/tajweed-pages.json').then(r => r.json())
    .then(d => { TJW.pages = d; TJW.loading = null; return d; })
    .catch(() => { TJW.loading = null; return null; });
  return TJW.loading;
}
function paintTajweed() {
  if (state.rw !== 'hafs') return; /* بيانات التجويد على حفص فقط */
  const on = document.documentElement.dataset.tj === 'on';
  const wds = mushafInner.querySelectorAll('.wd');
  if (!on) {
    wds.forEach(el => { if (el.dataset.tj) { el.textContent = el.textContent; delete el.dataset.tj; } });
    return;
  }
  if (!TJW.pages) return;
  const arr = TJW.pages[String(state.page)] || [];
  wds.forEach((el, i) => {
    if (el.dataset.tj) return;
    const sp = arr[i];
    if (!sp || !sp.length) return;
    const t = el.textContent;
    let h = '', p = 0;
    sp.forEach(([a, b, c]) => {
      const s0 = Math.max(0, Math.min(t.length, a)), e0 = Math.max(s0, Math.min(t.length, b));
      if (e0 <= p) return;
      if (s0 > p) h += esc(t.slice(p, s0));
      h += `<span class="tw-${c}">${esc(t.slice(Math.max(p, s0), e0))}</span>`;
      p = e0;
    });
    if (p < t.length) h += esc(t.slice(p));
    el.innerHTML = h;
    el.dataset.tj = '1';
  });
}
async function setTajweed(on) {
  state.tjOn = !!on;
  document.documentElement.dataset.tj = on ? 'on' : 'off';
  write(LS.tj, on ? '1' : '0');
  const b = document.getElementById('abTajweed');
  if (b) b.setAttribute('aria-pressed', on ? 'true' : 'false');
  if (on) { await loadTajweedPages(); }
  paintTajweed();
}
function paintStyleButtons() {
  document.querySelectorAll('#pstylePop [data-pstyle]').forEach(b => {
    b.classList.toggle('on', b.dataset.pstyle === state.pstyle);
  });
}
function setPStyle(v) {
  state.pstyle = ['current','mushaf','madina','azhari','tajweed','simple','night'].includes(v) ? v : 'current';
  if (state.pstyle === 'tajweed' && document.documentElement.dataset.tj !== 'on') setTajweed(true);
  document.documentElement.dataset.pstyle = state.pstyle;
  write(LS.pstyle, state.pstyle);
  paintStyleButtons();
  render();
  fit();
  paintTajweed();
  const p = document.getElementById('pstylePop');
  if (p) p.hidden = true;
}

/* ---------- رسم الصفحة ---------- */
function render() {
  const d = state.data, lines = d.L;
  const lens = lines.map(l => l.t === 'txt' ? l.w.reduce((a, t) => a + (t[1] ? t[1].length + 1 : 2), 0) : 0);
  const maxLen = Math.max(1, ...lens);
  let html = '';
  if (state.design === 2) {
    const order = [], map = new Map();
    lines.forEach(l => {
      if (l.t !== 'txt') return;
      l.w.forEach(t => {
        if (!map.has(t[0])) { map.set(t[0], []); order.push(t[0]); }
        if (!t[2]) map.get(t[0]).push(t[1]);
      });
    });
    html = order.map(k => `<div class="ln flow" data-v="${k}"><span class="anum" data-v="${k}">${ayahOf(k)}</span>&nbsp;${map.get(k).map(esc).join(' ')}</div>`).join('');
    mushafInner.innerHTML = html;
    const firstKey2 = order[0] || '1:1';
    const s2 = state.meta.surahs[surahOf(firstKey2) - 1];
    $('#tbSurah').textContent = s2 ? s2.short : '';
    $('#tbJuz').textContent = 'الجزء ' + d.j;
    $('#tbPage').textContent = d.p + ' / 604';
    const st2 = $('#tbType'); if (st2) st2.textContent = s2 ? s2.type : '';
    const sp2 = $('#tbPos'); if (sp2) sp2.textContent = 'صفحة ' + d.p + ' · الجزء ' + d.j;
    const pf2 = $('#progFill'); if (pf2) pf2.style.width = (d.p / TOTAL * 100).toFixed(2) + '%';
    const stg = $('#stage');
    if (stg) stg.scrollTop = 0;
    window.scrollTo(0, 0);
    requestAnimationFrame(() => { if (stg) stg.scrollTop = 0; window.scrollTo(0, 0); });
    return;
  }
  const wiCount = new Map();
  lines.forEach((l, i) => {
    if (l.t === 'hdr') {
      const s = state.meta.surahs[l.s - 1];
      const nm = s ? s.name : '';
      html += `<div class="hdr" data-plain="${esc(nm)}" data-font="Plex Ar" data-scale="0.56">${esc(nm)}</div>`;
    } else if (l.t === 'bsm') {
      html += `<div class="ln bism" data-plain="${esc(state.meta.bismillah)}" data-font="Amiri Quran" data-scale="1">${esc(state.meta.bismillah)}</div>`;
    } else if (l.t === 'txt') {
      const short = lens[i] < maxLen * 0.52;
      const parts = l.w.map(t => {
        if (t[2]) return anumHTML(t[0]);
        const wn = wiCount.get(t[0]) || 0;
        wiCount.set(t[0], wn + 1);
        return `<span class="wd" data-v="${t[0]}" data-wi="${wn}">${esc(t[1])}</span>`;
      });
      const plain = l.w.filter(t => !t[2]).map(t => t[1]).join(' ') + ' ' + ayahOf(l.w[l.w.length - 1][0]);
      html += `<div class="ln${short ? ' short' : ''}" data-plain="${esc(plain)}" data-font="Hafs" data-scale="1">${parts.join(' ')}</div>`;
    } else {
      html += '<div class="ln blank" data-plain="" data-font="Hafs" data-scale="1">&nbsp;</div>';
    }
  });
  mushafInner.innerHTML = html;
  mushafInner.dataset.few = lines.length < 15 ? '1' : '0';
  const firstKey = lines.find(l => l.t === 'txt')?.w[0][0] || '1:1';
  const surahNum = surahOf(firstKey);
  const s = state.meta.surahs[surahNum - 1];
  $('#tbSurah').textContent = s ? s.short : '';
  $('#tbJuz').textContent = 'الجزء ' + d.j;
  $('#tbPage').textContent = d.p + ' / 604';
  const st = $('#tbType'); if (st) st.textContent = s ? s.type : '';
  const sp = $('#tbPos'); if (sp) sp.textContent = 'صفحة ' + d.p + ' · الجزء ' + d.j;
  $('#bandSurah').textContent = s ? `سورة ${s.short}` : '';
  const bandPg = document.getElementById('bandPage');
  if (bandPg) bandPg.textContent = d.p;
  $('#bandJuz').textContent = `الجزء ${d.j}`;
  $('#pgNum').textContent = d.p;
  const pf = $('#progFill');
  if (pf) pf.style.width = (d.p / TOTAL * 100).toFixed(2) + '%';
  const pgFoot = document.getElementById('pgFoot');
  if (pgFoot) {
    const q = d.rub ? ((d.rub - 1) % 4) + 1 : null;
    pgFoot.textContent = 'الجزء ' + d.j + (d.hz ? ' · الحزب ' + d.hz : '') + (q ? ' · ' + q + '/4' : '') + ' · صفحة ' + d.p;
  }
  const tb = document.querySelector('.toolbar');
  if (tb) {
    tb.dataset.label = 'صفحة ' + d.p;
    const pill = document.getElementById('tbPill');
    if (pill) pill.textContent = tb.dataset.label;
  }
  fit();
  if (document.documentElement.dataset.tj === 'on') { loadTajweedPages().then(() => paintTajweed()); }
}

/* ---------- المقاس ---------- */
function sizePage() {
  const st = $('#stage');
  const cs = getComputedStyle(st);
  const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
  const padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
  const availW = Math.max(120, st.clientWidth - padX - 2);
  const availH = Math.max(160, st.clientHeight - padY - 2);
  let w = availW, h = availH;
  const maxW = window.innerWidth >= 900 ? 560 : availW;
  if (w > maxW) w = maxW;
  if (window.innerWidth >= 900) h = Math.min(availH, w / 0.70);
  mushaf.style.width = Math.floor(w) + 'px';
  mushaf.style.height = Math.floor(h) + 'px';
  fit();
}
let measurer = null;
function getMeasurer() {
  if (measurer && measurer.isConnected) return measurer;
  const clip = document.createElement('div');
  clip.setAttribute('aria-hidden', 'true');
  clip.style.cssText = 'position:fixed;inset:0;overflow:hidden;visibility:hidden;pointer-events:none;z-index:-1';
  measurer = document.createElement('span');
  measurer.style.cssText = 'position:absolute;top:0;left:0;width:max-content;max-width:none;white-space:pre;line-height:1;font-weight:400';
  clip.appendChild(measurer);
  document.body.appendChild(clip);
  return measurer;
}
/* استواء السطور: التوزيع نفسه بقى CSS (flex space-between في fit.css)،
   فالفراغ بيتوزع على المسافات بين الكلمات والحواف بتستوي يمين وشمال
   من غير تمديد الحروف. شغل الدالة دي بقى حاجتين بس:
   1) سطر قصير بالقياس (آخر سطر/نهاية سورة) يروح النص.
   2) سطر أعرض من الصفحة يتصغر بتمدد بسيط عشان ما يطلعش بره. */
function justifyLines(fs) {
  const inner = mushafInner;
  if (!inner) return;
  const innerW = inner.clientWidth;
  if (!innerW) return;
  const kids = Array.from(inner.children).filter(k => k.classList && k.classList.contains('ln'));
  kids.forEach(k => {
    k.classList.remove('jf-center');
    k.style.transform = '';
    k.style.wordSpacing = '';
    k.style.transformOrigin = 'right center';
  });
  /* القياس والسطور بلوك، عشان الفليكس ما يخبيش العرض الطبيعي */
  inner.classList.add('measuring');
  const range = document.createRange();
  const items = [];
  kids.forEach(k => {
    const plain = (k.dataset.plain || '').trim();
    if (!plain || k.classList.contains('bism') || k.classList.contains('flow') || k.classList.contains('qcf')) return;
    range.selectNodeContents(k);
    const natural = range.getBoundingClientRect().width;
    if (natural > 10) items.push({ k, natural });
  });
  inner.classList.remove('measuring');
  items.forEach(({ k, natural }) => {
    if (k.classList.contains('short') || natural < innerW * 0.60) {
      k.classList.add('jf-center');
      return;
    }
    if (natural > innerW) {
      const s = Math.max(0.85, innerW / natural);
      k.style.transform = 'scaleX(' + s.toFixed(4) + ')';
    }
  });
}

/* المقاس بحيث متوسط عرض السطور = عرض الصفحة (مش أوسع سطر) */
function medianLineFs(availW, kids, m, REF) {
  const widths = [];
  for (const k of kids) {
    const plain = k.dataset.plain || '';
    if (!plain) continue;
    m.style.fontFamily = k.dataset.font || 'Hafs';
    m.style.fontSize = (REF * parseFloat(k.dataset.scale || '1')) + 'px';
    m.textContent = plain;
    widths.push(m.getBoundingClientRect().width || 1);
  }
  if (!widths.length) return 40;
  widths.sort((a, b) => a - b);
  return REF * availW / Math.max(1, widths[Math.floor(widths.length / 2)]);
}

function fit() {
  if (!state.data) return;
  const inner = mushafInner;
  const kids = Array.from(inner.children).filter(k => k.dataset && k.dataset.plain !== undefined);
  if (!kids.length) return;
  const availW = Math.max(40, inner.clientWidth - 2);
  const availH = Math.max(40, inner.clientHeight - 6);
  const m = getMeasurer();
  const REF = 20;
  let fsW = 40, hFactor = 0;
  for (const k of kids) {
    const font = k.dataset.font || 'Hafs';
    const scale = parseFloat(k.dataset.scale || '1');
    hFactor += (document.documentElement.dataset.pstyle === 'mushaf' ? 0 : scale * 1.85);
    const plain = k.dataset.plain || '';
    if (!plain) continue;
    m.style.fontFamily = font;
    m.style.fontSize = (REF * scale) + 'px';
    m.textContent = plain;
    const w = m.getBoundingClientRect().width || 1;
    const cand = REF * availW / w;
    if (cand < fsW) fsW = cand;
  }
  const isMushaf = document.documentElement.dataset.pstyle === 'mushaf';
  if (isMushaf) {
    const fsMed = medianLineFs(availW, kids, m, REF);
    if (fsMed && fsMed > 0) fsW = fsMed;
  }
  const fsH = isMushaf ? availH / (15 * 1.85) : availH / (hFactor || 1);
  const zf = (state.zoom || 100) / 100;
  const landFit = window.innerHeight < window.innerWidth && window.innerHeight < 620;
  /* لو الطول هو اللي محدّد المقاس: نضيّق المسافة بين السطور شوية
     عشان الخط يكبر وياخد العرض كامل — كده التمديد المطبعي بيفضل طبيعي */
  let lh = 1.85;
  if (fsH < fsW * 0.995) {
    lh = Math.max(1.42, Math.min(1.85, availH / (15 * Math.max(1, fsW))));
  }
  inner.style.setProperty('--qlh', lh.toFixed(2));
  const fsH2 = availH / (15 * lh);
  const widthLimited = fsW * 0.995 <= fsH2 + 0.01;
  document.documentElement.dataset.justify = widthLimited ? 'on' : 'off';
  let fs = (landFit ? Math.max(14, Math.min(24, fsW * 0.995))
                    : Math.max(7, Math.min(30, fsW * 0.995, fsH2))) * zf;
  if (zf > 1) fs = Math.min(fs, fsW * 1.28);
  const apply = v => inner.style.setProperty('--qfs', v.toFixed(2) + 'px');
  apply(fs);
  const zoomed = (state.zoom || 100) > 100;
  const land = window.innerHeight < window.innerWidth && window.innerHeight < 620;
  const scrollable = zoomed || land;
  document.documentElement.dataset.zoom = zoomed ? 'on' : 'off';
  document.documentElement.dataset.scroll = land ? 'on' : 'off';
  if (scrollable) { apply(fs); return; }
  const overflow = () => kids.some(k => k.scrollWidth > inner.clientWidth + 1) ||
    kids.reduce((a, k) => a + k.offsetHeight, 0) > inner.clientHeight + 1;
  let guard = 0;
  while (overflow() && fs > 7 && guard++ < 70) { fs *= 0.985; apply(fs); }
  {
    let g2 = 0;
    while (inner.scrollHeight > inner.clientHeight + 1 && fs > 7 && g2++ < 90) { fs *= 0.985; apply(fs); }
  }
  justifyLines(fs);
}

/* ---------- لوحة الآية ---------- */
function verseTokens(key) {
  const out = [];
  const pages = [state.page - 1, state.page, state.page + 1].filter(p => state.cache.has(p)).sort((a, b) => a - b);
  pages.forEach(p => {
    state.cache.get(p).L.forEach(l => { if (l.t === 'txt') l.w.forEach(t => { if (t[0] === key) out.push(t); }); });
  });
  return out;
}
function verseData(key) {
  const pages = [state.page - 1, state.page, state.page + 1];
  const out = { t: null, m: null };
  for (const p of pages) {
    const d = state.cache.get(p);
    if (!d) continue;
    if (!out.t && d.t && d.t[key]) out.t = d.t[key];
    if (!out.m && d.m && d.m[key]) out.m = d.m[key];
  }
  return out;
}

/* ---------- التنقل بين الآيات من لوحة الآية ---------- */
const AYP = { map: null, loading: null };
function ayahPageMap() {
  if (AYP.map) return Promise.resolve(AYP.map);
  if (AYP.loading) return AYP.loading;
  AYP.loading = fetch('data/ayahpage.json').then(r => r.json())
    .then(d => { AYP.map = d; AYP.loading = null; return d; })
    .catch(() => { AYP.loading = null; return {}; });
  return AYP.loading;
}
function stepAyah(key, dir) {
  const [s, a] = key.split(':').map(Number);
  const meta = state.meta.surahs;
  let ns = s, na = a + dir;
  if (na < 1) { ns = s - 1; if (ns < 1) return null; na = meta[ns - 1].ayahs; }
  if (na > meta[s - 1].ayahs) { ns = s + 1; if (ns > 114) return null; na = 1; }
  return ns + ':' + na;
}
async function gotoAyah(key) {
  const map = await ayahPageMap();
  const pg = map[key];
  if (pg && pg !== state.page) await loadPage(pg);
  openAyah(key, undefined, true);
  const el = $$('[data-v]', mushafInner).find(e => e.dataset.v === key && e.classList.contains('wd'));
  if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
function wireAyahNav() {
  const pv = document.getElementById('ayahPrev'), nx = document.getElementById('ayahNext');
  const go = dir => { if (!state.verse) return; const k = stepAyah(state.verse, dir); if (k) gotoAyah(k); };
  if (pv) pv.addEventListener('click', () => go(-1));
  if (nx) nx.addEventListener('click', () => go(1));
  const body = document.getElementById('ayahBody');
  if (body && !body._tfWired) {
    body._tfWired = 1;
    body.addEventListener('click', ev => {
      const b = ev.target.closest('[data-tf]');
      if (!b) return;
      TF.id = b.dataset.tf; write(LS.tafsir, TF.id); renderBody();
    });
  }
}

function highlight(key) {
  $$('[data-v]', mushafInner).forEach(el => el.classList.toggle('hl', el.dataset.v === key));
}
function openAyah(key, action, retried) {
  if (!retried && !verseTokens(key).length) { gotoAyah(key); return; }
  state.verse = key;
  highlight(key);
  const toks = verseTokens(key);
  const text = toks.filter(t => !t[2]).map(t => t[1]).join(' ');
  const s = state.meta.surahs[surahOf(key) - 1];
  $('#ayahRef').textContent = `${s ? s.short : ''} · الآية ${ayahOf(key)}`;
  const ws = toks.filter(t => !t[2]);
  $('#ayahText').innerHTML = ws.map((t, i) => `<span class="aw" data-v="${key}" data-wi="${i}">${esc(t[1])}</span>`).join(' ') +
    ' ' + anumHTML(key, ' style="vertical-align:middle"');
  const stBox = document.getElementById('ayahStory');
  if (stBox) {
    stBox.innerHTML = '';
    if (window.AYStories && window.AYStories.of) {
      window.AYStories.of(key).then(st => {
        if (!stBox.isConnected || state.verse !== key) return;
        if (!st) { stBox.innerHTML = ''; return; }
        stBox.innerHTML = `<button class="st-chip" type="button">قصة: ${esc(st.t)}</button>`;
        stBox.querySelector('button').addEventListener('click', () => { closeSheet(); window.AYStories.open(st.id); });
      }).catch(() => {});
    }
  }
  setAction(action || 'tafsir');
  syncActions();
  openSheet('ayahSheet');
}
function copyVerse() {
  if (!state.verse) return;
  const toks = verseTokens(state.verse);
  const text = toks.filter(t => !t[2]).map(t => t[1]).join(' ');
  const su = state.meta.surahs[surahOf(state.verse) - 1];
  const full = text + ' [' + (su ? su.short : '') + ': ' + ayahOf(state.verse) + ']';
  const done = () => {
    const sp = $('.act[data-act="copy"] span');
    if (!sp) return;
    sp.textContent = 'تم النسخ';
    setTimeout(() => { sp.textContent = 'نسخ'; }, 1400);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(full).then(done).catch(done);
  } else {
    const ta = document.createElement('textarea');
    ta.value = full; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    ta.remove(); done();
  }
}
const TAFSIRS = [
  { id: 'muyassar', name: 'الميسّر', src: 'التفسير الميسّر، مجمع الملك فهد لطباعة المصحف الشريف' },
  { id: 'jalalayn', name: 'الجلالين', src: 'تفسير الجلالين، جلال الدين المحلي وجلال الدين السيوطي' }
];
const TF = { id: read(LS.tafsir, 'muyassar'), cache: null, loading: null };
if (!TAFSIRS.some(t => t.id === TF.id)) TF.id = 'muyassar';
function tfPick() {
  return '<div class="tf-pick">' + TAFSIRS.map(t =>
    `<button class="tf-b${TF.id === t.id ? ' on' : ''}" type="button" data-tf="${t.id}">${t.name}</button>`).join('') + '</div>';
}
function loadJalalayn() {
  if (TF.cache) return Promise.resolve(TF.cache);
  if (!TF.loading) {
    TF.loading = fetch('data/tafsir-jalalayn.json').then(r => r.json())
      .then(j => { TF.cache = j; return j; }).catch(() => { TF.loading = null; return null; });
  }
  return TF.loading;
}
function tafBody(key) {
  const src = TAFSIRS.find(t => t.id === TF.id) || TAFSIRS[0];
  if (TF.id === 'jalalayn') {
    return loadJalalayn().then(j => {
      const t = j && j[key];
      return t
        ? `<p>${esc(t).replace(/\n\n/g, '</p><p>')}</p><div class="src-line">المصدر: ${src.src}</div>`
        : '<div class="empty">مفيش نص للآية دي في تفسير الجلالين.</div>';
    });
  }
  const d = verseData(key), t = d && d.t;
  return Promise.resolve(t
    ? `<p>${esc(ld(t)).replace(/\n\n/g, '</p><p>')}</p><div class="src-line">المصدر: ${src.src}</div>`
    : '<div class="empty">لا يوجد تفسير لهذه الآية في هذا المصدر.</div>');
}
function setAction(a) {
  state.action = a;
  $$('#ayahActions .act').forEach(b => b.classList.toggle('on', b.dataset.act === a));
  renderBody();
}
function syncActions() {
  const marks = read(LS.marks, {});
  const mem = read(LS.mem, {});
  $('.act[data-act="bookmark"]').classList.toggle('on', !!marks[state.verse]);
  $('.act[data-act="memorize"]').classList.toggle('on', !!mem[state.verse]);
}
function renderBody() {
  const key = state.verse, a = state.action, body = $('#ayahBody'), player = $('#player');
  const d = verseData(key);
  player.hidden = a !== 'listen';
  if (a === 'listen' && state.rw !== 'hafs' && window.RWP) {
    body.innerHTML = window.RWP.listenHTML();
    player.hidden = true;
    window.RWP.wire();
    return;
  }
  if (a === 'listen') {
    const cur = curReciter();
    body.innerHTML = '<h4>القارئ</h4>' + window.REC.styles.map(st => {
      const items = RECITERS.filter(r => r.style === st);
      if (!items.length) return '';
      return `<div class="rec-grp"><span class="rec-gt">${st}</span><div class="reciters" id="reciters-${st}">` +
        items.map(r => `<button class="rec${r.id === cur.id ? ' on' : ''}" type="button" data-rec="${r.id}">${esc(r.name)}</button>`).join('') +
        '</div></div>';
    }).join('') + '<div class="src-line">التلاوة: everyayah.com — رواية حفص عن عاصم · توقيتات الكلمات: quran-align (CC BY 4.0)</div>' +
      '<div class="tap-hint">دوس على أي كلمة في الصفحة تسمعها لوحدها، ودوس على رقم الآية تسمعها كاملة.</div>' +
      `<div class="follow-card">
         <div class="follow-ttl">تظليل الكلمة بقارئ تاني</div>
         <div class="follow-sub">لو عايز تتابع كلمة بكلمة بصوت قارئ مختلف عن اللي مختاره.</div>
         <div class="reciters">${FOLLOW_RECS.map(r => `<button class="rec${r.id === FOL.rec ? ' on' : ''}" type="button" data-follow="${r.id}">${esc(r.name)}</button>`).join('')}</div>
         <button class="follow-play" id="followPlay" type="button">شغّل الآية بكلمة بكلمة</button>
         <div class="follow-msg" id="followMsg"></div>
       </div>`;
    $('#plName').textContent = cur.name;
    return;
  }
  if (a === 'tafsir') {
    const rwNote = state.rw !== 'hafs' ? '<div class="src-line">النص والتفسير على رواية حفص</div>' : '';
    body.innerHTML = tfPick() + rwNote + '<div class="tf-wait">بيت حمّل التفسير…</div>';
    tafBody(key).then(html => {
      if (state.verse !== key || state.action !== 'tafsir') return;
      body.innerHTML = tfPick() + html;
    });
    return;
  }
  if (a === 'words') {
    if (state.rw !== 'hafs') {
      body.innerHTML = '<div class="empty">معاني الكلمات متاحة على رواية حفص.<br>اختار «حفص» من زرار القراءة تشوفها.</div>';
      return;
    }
    const m = d.m;
    body.innerHTML = m
      ? `<h4>معاني الكلمات</h4>` + m.w.map(w => `<div class="word-row"><b>${esc(ld(w[0]))}</b><span>${esc(ld(w[1]))}</span></div>`).join('') +
        `<div class="src-line">المصدر: ${esc(m.b)}${m.a ? ' — ' + esc(m.a) : ''}</div>`
      : '<div class="empty">كل كلمات هذه الآية واضحة، لا توجد كلمات غريبة تحتاج شرحًا.<br>جرّب «التفسير» لفهم المعنى كاملًا.</div>';
    return;
  }
  if (a === 'memorize') {
    const mem = read(LS.mem, {}), has = !!mem[key];
    if (has) delete mem[key]; else mem[key] = Date.now();
    write(LS.mem, mem); syncActions();
    if (window.AYHifz) { if (has) window.AYHifz.del(key); else window.AYHifz.add(key); }
    body.innerHTML = has
      ? '<div class="empty">أُزيلت الآية من ورد الحفظ.</div>'
      : `<div class="empty">أُضيفت الآية إلى ورد الحفظ.<br>عندك الآن ${Object.keys(mem).length} آية محفوظة.</div>`;
    return;
  }
  if (a === 'bookmark') {
    const marks = read(LS.marks, {}), has = !!marks[key];
    if (has) delete marks[key]; else marks[key] = Date.now();
    write(LS.marks, marks); syncActions();
    body.innerHTML = has
      ? '<div class="empty">أُزيلت العلامة.</div>'
      : `<div class="empty">تم وضع علامة على الآية.<br>تلاقيها في «علاماتي» من الشريط العلوي.</div>`;
    return;
  }
}

/* ---------- الصوت ---------- */
const audio = $('#audio');
function playAyah() {
  const key = state.verse, s = surahOf(key), a = ayahOf(key);
  const r = curReciter();
  const src = window.REC.url(r.dir, s, a);
  if (audio.src !== src) { audio.src = src; $('#plFill').style.width = '0%'; $('#plTime').textContent = '0:00'; }
  $('#plName').textContent = r.name;
  audio.play().catch(() => {});
  if (window.WP) WP.follow(key);
}
audio.addEventListener('timeupdate', () => {
  const pct = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
  $('#plFill').style.width = pct + '%';
  const t = Math.floor(audio.currentTime || 0);
  $('#plTime').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
});
audio.addEventListener('play', () => { $('#ppIco').innerHTML = '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>'; });
audio.addEventListener('pause', () => { $('#ppIco').innerHTML = '<path d="M7 5l11 7-11 7z"/>'; });
audio.addEventListener('ended', () => { $('#plFill').style.width = '0%'; if (window.WP) WP.stop(); });

/* ---------- اللوحات ---------- */
let openName = null;
function openSheet(id) {
  if (openName && openName !== id) closeSheet();
  openName = id;
  const wb = document.getElementById('wbar');
  if (wb) wb.hidden = true;
  const el = document.getElementById(id);
  el.classList.add('open'); el.setAttribute('aria-hidden', 'false');
  const scrim = $('#scrim'); scrim.hidden = false; requestAnimationFrame(() => scrim.classList.add('on'));
}
function closeSheet() {
  if (!openName) return;
  const wb0 = document.getElementById('wbar');
  if (wb0 && wpSel) setTimeout(() => { if (wpSel && !openName) { wb0.hidden = false; if (window.__wpPlace) window.__wpPlace(); } }, 60);
  const el = document.getElementById(openName);
  el.classList.remove('open'); el.setAttribute('aria-hidden', 'true');
  const scrim = $('#scrim'); scrim.classList.remove('on'); setTimeout(() => { if (!openName) scrim.hidden = true; }, 300);
  openName = null;
}

/* ---------- الفهرس ---------- */
function renderIndex(tab) {
  const box = $('#idxBody');
  $$('#idxTabs .tab').forEach(t => t.classList.toggle('on', t.dataset.tab === tab));
  if (tab === 'surah') {
    box.innerHTML = `<input class="srch" id="srch" placeholder="ابحث باسم السورة أو رقمها…">
      <div id="surahList"></div>`;
    const list = $('#surahList');
    const draw = (q = '') => {
      const qq = q.trim();
      const refM = ld(qq).match(/^\s*(\d{1,3})\s*[:：\/-]\s*(\d{1,3})\s*$/);
      const nameM = qq.match(/^(.+?)\s+(\d{1,3})\s*$/);
      let ayahHit = '';
      const mkAyahHit = (sn, an) => {
        const su = state.meta.surahs[sn - 1];
        if (!su || an < 1 || an > su.ayahs) return '';
        return `<button class="row page-hit" data-goto="${sn}:${an}">
             <span class="num">${an}</span>
             <span class="nm">سورة ${esc(su.short)} · الآية ${an}<span class="sub">افتح الآية في المصحف</span></span>
             <span class="go">فتح</span></button>`;
      };
      if (refM) ayahHit = mkAyahHit(+refM[1], +refM[2]);
      else if (nameM && !/^\d+$/.test(ld(nameM[1]).trim())) {
        const nq0 = normAr(nameM[1].replace(/^سورة\s+/, ''));
        const su = state.meta.surahs.find(x => normAr(x.short) === nq0 || normAr(x.name) === nq0 || normAr(x.short).includes(nq0));
        if (su) ayahHit = mkAyahHit(su.n, +ld(nameM[2]));
      }
      const digits = ayahHit ? '' : ld(qq).replace(/[^0-9]/g, '');
      const pnum = digits ? parseInt(digits, 10) : NaN;
      const pageHit = (pnum >= 1 && pnum <= TOTAL)
        ? `<button class="row page-hit" data-page="${pnum}">
             <span class="num">${pnum}</span>
             <span class="nm">انتقل إلى صفحة ${pnum}<span class="sub">من 604 صفحات مصحف المدينة</span></span>
             <span class="go">فتح</span></button>`
        : '';
      const nq = normAr(qq);
      const rwD = (state.rw !== 'hafs' && window.RWP && window.RWP.store[state.rw]) ? window.RWP.store[state.rw] : null;
      const rows = state.meta.surahs.filter(s => !nq || normAr(s.short).includes(nq) || normAr(s.name).includes(nq) || String(s.n) === nq)
        .map(s => {
          const rwMeta = rwD && rwD.sm ? rwD.sm[String(s.n)] : null;
          const pg = rwMeta ? rwMeta[0] : s.page;
          const cnt = rwMeta ? rwMeta[1] : s.ayahs;
          return `<button class="row" data-page="${pg}">
          <span class="num">${s.n}</span>
          <span class="nm">${esc(s.short)}<span class="sub">${s.type} · ${cnt} آية · صفحة ${pg}</span></span>
          <span class="go">فتح</span></button>`;
        }).join('');
      list.innerHTML = ayahHit + pageHit + rows + '<div id="wordHits"></div>';
      const wh = $('#wordHits');
      if (wh && window.AYSearch && qq.length >= 2) {
        wh.innerHTML = '<div class="empty">بيدور في الآيات…</div>';
        window.AYSearch(qq).then(hits => {
          if (!hits.length) { wh.innerHTML = ''; return; }
          wh.innerHTML = '<h4 style="font-size:12px;color:#8a6a2f;margin:14px 0 4px">آيات فيها «' + esc(qq) + '» (' + hits.length + ')</h4>' +
            hits.map(h => `<button class="row" data-goto="${h.s}:${h.a}">
              <span class="num">${h.a}</span>
              <span class="nm">${esc(state.meta.surahs[h.s - 1].short)} · الآية ${h.a}<span class="sub">${esc(h.txt.slice(0, 60))}…</span></span>
              <span class="go">فتح</span></button>`).join('');
        });
      }
    };
    draw();
    $('#srch').addEventListener('input', e => draw(e.target.value));
  } else if (tab === 'juz') {
    box.innerHTML = state.meta.juz.map(j => `<button class="row" data-page="${j.page}">
        <span class="num">${j.n}</span>
        <span class="nm">الجزء ${j.n}<span class="sub">يبدأ من صفحة ${j.page}</span></span>
        <span class="go">فتح</span></button>`).join('');
  } else if (tab === 'taj') {
    box.innerHTML = '';
    tajList();
  } else if (tab === 'page') {
    let g = '';
    for (let i = 1; i <= TOTAL; i++) g += `<button class="pg-cell${i === state.page ? ' cur' : ''}" data-page="${i}">${i}</button>`;
    box.innerHTML = `<div class="pg-grid">${g}</div>`;
  } else {
    box.innerHTML = `
      <div class="help-step"><b>1</b><span>اقلِب الصفحة بالسحب يمينًا أو شمالًا، أو من الزرّين تحت.</span></div>
      <div class="help-step"><b>2</b><span>دوس على أي آية في الصفحة، تفتح لك لوحة فيها: استمع، التفسير، معاني الكلمات، احفظ، علامة.</span></div>
      <div class="help-step"><b>3</b><span>«استمع» يشغّل تلاوة الآية وحدها. «التفسير» التفسير الميسر. «معاني الكلمات» شرح الكلمات الغريبة في الآية.</span></div>
      <div class="help-step"><b>4</b><span>«احفظ» يضيف الآية إلى ورد الحفظ، و«علامة» تحفظها في علاماتي — الاتنين تفتحهم من زر العلامة في الشريط العلوي.</span></div>
      <div class="help-step"><b>5</b><span>التطبيق يفتح تلقائيًا على آخر صفحة وقفت عندها، والفهرس فيه السور والأجزاء والصفحات.</span></div>
      <div class="credit">النص القرآني: مصحف المدينة النبوية برواية حفص عن عاصم، 604 صفحات — بيانات Quran.com API برسم مجمع الملك فهد (KFGQPC).<br>
      الخط: Uthmanic Hafs من مجمع الملك فهد لطباعة المصحف الشريف، وخط الواجهة IBM Plex Sans Arabic (رخصة OFL).<br>
      التفسير: التفسير الميسر — مجمع الملك فهد لطباعة المصحف الشريف (Quranpedia.net).<br>
      معاني الكلمات: السراج في بيان غريب القرآن — د. محمد بن عبد العزيز الخضيري.<br>
      التلاوة: مشاري راشد العفاسي — Islamic Network CDN.</div>`;
  }
}

/* ---------- علاماتي ---------- */
function renderMarks() {
  const marks = read(LS.marks, {}), mem = read(LS.mem, {});
  const mk = Object.keys(marks).sort((a, b) => marks[b] - marks[a]);
  const mm = Object.keys(mem).sort((a, b) => mem[b] - mem[a]);
  const row = (k, tag) => {
    const s = state.meta.surahs[surahOf(k) - 1];
    return `<button class="row" data-verse="${k}">
      <span class="num">${ayahOf(k)}</span>
      <span class="nm">${esc(s ? s.short : '')} · الآية ${ayahOf(k)}<span class="sub">${tag}</span></span>
      <span class="go">فتح</span></button>`;
  };
  const curS = state.meta.surahs[surahOf((state.data && state.data.L.find(l => l.t === 'txt')?.w[0][0]) || '1:1') - 1];
  const cont = `<button class="cont-card" data-page="${state.page}">
      <span class="cc-k">تابع من حيث وقفت</span>
      <span class="cc-t">صفحة ${state.page}${curS ? ' · ' + esc(curS.short) : ''} · الجزء ${state.data ? state.data.j : 1}</span>
      <span class="cc-go">افتح</span>
    </button>`;
  const pm = read(LS.pmarks, {});
  const pSaved = !!pm[state.page];
  const pmKeys = Object.keys(pm).map(Number).sort((a, b) => pm[b] - pm[a]);
  const saveCard = `<button class="cont-card pm-card${pSaved ? ' on' : ''}" data-pmark="${state.page}">
      <span class="cc-k">${pSaved ? 'الصفحة دي محفوظة' : 'احفظ الصفحة دي'}</span>
      <span class="cc-t">صفحة ${state.page}${curS ? ' · ' + esc(curS.short) : ''}</span>
      <span class="cc-go">${pSaved ? 'شيل' : 'احفظ'}</span>
    </button>`;
  const pmRows = pmKeys.length
    ? pmKeys.map(n => `<button class="row" data-page="${n}"><span class="num">${n}</span><span class="nm">صفحة ${n}</span><span class="go">فتح</span></button>`).join('')
    : '<div class="empty">لسه ما حفظتش صفحات.</div>';
  $('#marksBody').innerHTML = cont + saveCard +
    `<h4 style="font-size:12px;color:var(--ink2);margin:16px 0 2px">صفحات محفوظة (${pmKeys.length})</h4>` + pmRows +
    `<h4 style="font-size:12px;color:var(--ink2);margin:14px 0 2px">العلامات (${mk.length})</h4>` +
    (mk.length ? mk.map(k => row(k, 'علامة')).join('') : '<div class="empty">لا توجد علامات بعد.</div>') +
    `<h4 style="font-size:12px;color:var(--ink2);margin:16px 0 2px">ورد الحفظ (${mm.length})</h4>` +
    (mm.length ? mm.map(k => row(k, 'في ورد الحفظ')).join('') : '<div class="empty">لسه ما ضفتش آيات للحفظ.</div>');
}

/* ---------- الأحداث ---------- */
function bindUI() {
  /* شكل الصفحة + التجويد الملوّن */
  const pBtn = $('#btnPStyle');
  if (pBtn) pBtn.addEventListener('click', e => {
    e.stopPropagation();
    const p = $('#pstylePop');
    if (p) p.hidden = !p.hidden;
    paintStyleButtons();
  });
  document.querySelectorAll('#pstylePop [data-pstyle]').forEach(b => {
    b.addEventListener('click', () => setPStyle(b.dataset.pstyle));
  });
  const tjBtn = $('#abTajweed');
  if (tjBtn) tjBtn.addEventListener('click', () => setTajweed(document.documentElement.dataset.tj !== 'on'));
  document.addEventListener('click', e => {
    const p = $('#pstylePop');
    if (p && !p.hidden && !e.target.closest('#pstylePop') && !e.target.closest('#btnPStyle')) p.hidden = true;
  });

  $('#btnPrev').addEventListener('click', () => loadPage(state.page - 1));
  $('#btnNext').addEventListener('click', () => loadPage(state.page + 1));
  const pp = document.getElementById('pillPrev'), pn = document.getElementById('pillNext');
  if (pp) pp.addEventListener('click', () => loadPage(state.page - 1));
  if (pn) pn.addEventListener('click', () => loadPage(state.page + 1));
  $('#btnSearch').addEventListener('click', () => { renderIndex('surah'); openSheet('indexSheet'); setTimeout(() => { const s = $('#srch'); if (s) s.focus(); }, 350); });
  $('#btnSurah').addEventListener('click', () => { renderIndex('surah'); openSheet('indexSheet'); });
  $('#btnPlay').addEventListener('click', () => {
    const first = state.data && state.data.L.find(l => l.t === 'txt');
    if (!first) return;
    openAyah(first.w[0][0]);
    setAction('listen');
    playAyah();
  });
  $('#btnIndex').addEventListener('click', () => { renderIndex('surah'); openSheet('indexSheet'); });
  $('#btnMarks').addEventListener('click', () => { if (window.AY && AY.openNotifs) AY.openNotifs(); else { renderMarks(); openSheet('marksSheet'); } });
  $('#btnTheme').addEventListener('click', () => { if (window.AY && AY.openSettings) AY.openSettings(); });
  $('#ayahClose').addEventListener('click', closeSheet);
  wireAyahNav();
  $('#indexClose').addEventListener('click', closeSheet);
  $('#marksClose').addEventListener('click', closeSheet);
  $('#tajClose').addEventListener('click', closeSheet);
  $('#idxBody').addEventListener('click', e => {
    if (e.target.closest('[data-back]')) { tajList(); return; }
    const ch = e.target.closest('[data-ch]');
    if (ch) { if (ch.dataset.r) tajOpen(ch.dataset.ch, ch.dataset.r); else tajRules(ch.dataset.ch); }
  });
  $('#tajBody').addEventListener('click', e => {
    const ch = e.target.closest('[data-ch]');
    if (ch) { tajOpen(ch.dataset.ch, ch.dataset.r); return; }
    const ex = e.target.closest('[data-exi]');
    if (ex) { playEx(parseInt(ex.dataset.exi, 10)); return; }
    const opt = e.target.closest('[data-opt]');
    if (opt) {
      if (TJ.quiz.picked !== null) return;
      const q = TJ.rule.quiz[TJ.quiz.i];
      TJ.quiz.picked = parseInt(opt.dataset.opt, 10);
      if (TJ.quiz.picked === q.a) TJ.quiz.score++;
      tajQuizHTML(TJ.rule);
      return;
    }
    if (e.target.closest('#tjNext')) { TJ.quiz.i++; TJ.quiz.picked = null; tajQuizHTML(TJ.rule); return; }
    if (e.target.closest('#tjAgain')) { TJ.quiz = { i: 0, score: 0, picked: null, done: false }; tajQuizHTML(TJ.rule); return; }
  });
  $('#scrim').addEventListener('click', closeSheet);

  /* شريط الكلمة/الآية المختارة */
  const wbar = document.getElementById('wbar');
  const wbarT = document.getElementById('wbarT');
  const placeBar = () => {
    if (!wbar || wbar.hidden) return;
    const ab = document.getElementById('autoBar');
    const rb = document.getElementById('recBar');
    const anchor = (ab && ab.getBoundingClientRect().height > 0) ? ab : ((rb && rb.getBoundingClientRect().height > 0) ? rb : null);
    const rect = anchor ? anchor.getBoundingClientRect() : null;
    wbar.style.bottom = Math.max(58, Math.round(window.innerHeight - (rect ? rect.bottom : window.innerHeight - 40))) + 'px';
    wbar.style.width = Math.min(window.innerWidth - 16, Math.round((anchor ? anchor.getBoundingClientRect().width : window.innerWidth) - 8)) + 'px';
  };
  const paintSel = () => {
    $$('.wd.sel, .aw.sel').forEach(el => el.classList.remove('sel'));
    if (!wpSel) { if (wbar) wbar.hidden = true; return; }
    if (wbar) { wbar.hidden = !!openName; wbar.classList.add('load'); placeBar(); }
    if (wpSel.i < 0) {
      highlight(wpSel.key);
      if (wbarT) { const su = state.meta.surahs[surahOf(wpSel.key) - 1]; wbarT.textContent = `${su ? su.short : ''} · ${ayahOf(wpSel.key)}`; }
    } else {
      highlight(wpSel.key);
      const w = verseTokens(wpSel.key).filter(t => !t[2])[wpSel.i];
      if (wbarT) wbarT.textContent = w ? w[1] : '';
      $$('[data-wi]').forEach(el => { if (el.dataset.v === wpSel.key && +el.dataset.wi === wpSel.i) el.classList.add('sel'); });
    }
  };
  const paintOn = (key, i) => {
    if (wbar) wbar.classList.remove('load');
    $$('.wd.on, .aw.on').forEach(el => el.classList.remove('on'));
    if (key === null || i === undefined || i < 0) return;
    $$('[data-wi]').forEach(el => { if (el.dataset.v === key && +el.dataset.wi === i) el.classList.add('on'); });
  };
  if (window.WP) {
    WP.onSelect = (key, i) => { wpSel = key ? { key, i: (i === undefined ? -1 : i) } : null; paintSel(); };
    WP.onProgress = (key, i) => paintOn(key, i);
    WP.onStop = () => paintOn(null, -1);
  }
  window.addEventListener('resize', placeBar);
  window.__wpPlace = placeBar;
  let toastT = 0;
  const wpToast = msg => {
    let el = document.getElementById('wpToast');
    if (!el) { el = document.createElement('div'); el.id = 'wpToast'; el.className = 'wp-toast'; document.body.appendChild(el); }
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove('on'), 4200);
  };
  const stageEl = document.getElementById('stage');
  if (stageEl) {
    stageEl.addEventListener('click', e => {
      if (e.__rcl) return;
      if (window.RCL && RCL.on()) RCL.stop();
    });
  }
  if (window.WP) {
    const _sel = WP.onSelect;
    WP.onSelect = (key, i) => { _sel(key, i); if (key && !WP.covered()) wpToast('القارئ ده مفيش توقيتات كلمة بكلمة، فبيتشغّل الآية كاملة'); };
  }
  if (wbar) {
    document.getElementById('wbarAyah').addEventListener('click', () => { if (wpSel) WP.playAyah(wpSel.key); });
    document.getElementById('wbarPanel').addEventListener('click', () => { if (wpSel) openAyah(wpSel.key); });
    document.getElementById('wbarX').addEventListener('click', () => WP.clear());
  }
  const atx = document.getElementById('ayahText');
  if (atx && !atx._wpWired) {
    atx._wpWired = 1;
    atx.addEventListener('click', ev => {
      const w = ev.target.closest('.aw');
      if (w) WP.playWord(w.dataset.v, parseInt(w.dataset.wi, 10));
    });
  }

  /* الضغط المطوّل على الكلمة يفتح لوحة الآية، والدوسة العادية تسمّع الكلمة */
  let lpTimer = 0, lpFired = false, lpStart = null, lpEl = null, lpSwallow = false;
  const lpCancel = () => {
    if (lpTimer) { clearTimeout(lpTimer); lpTimer = 0; }
    if (lpEl) { lpEl.classList.remove('press'); lpEl = null; }
  };
  mushafInner.addEventListener('pointerdown', e => {
    if (window.RCL && RCL.on()) return;
    const el = e.target.closest('.wd');
    if (!el || (e.button && e.button > 0)) return;
    lpCancel();
    lpFired = false;
    lpStart = { x: e.clientX, y: e.clientY };
    lpEl = el;
    el.classList.add('press');
    lpTimer = setTimeout(() => {
      lpTimer = 0;
      lpFired = true;
      lpSwallow = true;
      setTimeout(() => { lpSwallow = false; }, 2500);
      if (lpEl) { lpEl.classList.remove('press'); lpEl = null; }
      const key = el.dataset.v;
      if (window.WP) WP.stop();
      if (navigator.vibrate) { try { navigator.vibrate(14); } catch (err) {} }
      openAyah(key);
    }, 420);
  });
  mushafInner.addEventListener('pointermove', e => {
    if (!lpTimer || !lpStart) return;
    if (Math.abs(e.clientX - lpStart.x) > 12 || Math.abs(e.clientY - lpStart.y) > 12) lpCancel();
  });
  mushafInner.addEventListener('pointerup', lpCancel);
  mushafInner.addEventListener('pointercancel', lpCancel);
  mushafInner.addEventListener('pointerleave', lpCancel);
  mushafInner.addEventListener('contextmenu', e => { if (e.target.closest('.wd')) e.preventDefault(); });
  /* رفع الصباع بعد الضغط المطوّل م يعدّي كدوسة على الخلفية فيقفل اللوحة */
  document.addEventListener('click', e => {
    if (lpSwallow) { lpSwallow = false; e.stopPropagation(); e.preventDefault(); }
  }, true);

  mushafInner.addEventListener('click', e => {
    if (window.RCL && RCL.on()) return;
    if (lpFired) { lpFired = false; return; }
    const el = e.target.closest('[data-v]');
    if (!el) { if (wpSel) WP.clear(); return; }
    if (document.documentElement.dataset.hide === 'on' && !el.classList.contains('hl')) return;
    const key = el.dataset.v;
    if (el.classList.contains('wd') && el.dataset.wi !== undefined) {
      const i = parseInt(el.dataset.wi, 10);
      if (wpSel && wpSel.key === key && wpSel.i === i && !audio.paused) { WP.clear(); return; }
      WP.playWord(key, i);
    } else {
      if (wpSel && wpSel.key === key && wpSel.i < 0 && !audio.paused) { WP.clear(); return; }
      WP.playAyah(key);
    }
  });

  $('#ayahActions').addEventListener('click', e => {
    const b = e.target.closest('.act'); if (!b) return;
    const a = b.dataset.act;
    if (a === 'listen') {
      setAction('listen');
      const rw = state.rw;
      if (rw !== 'hafs' && window.RW && window.RW.ayahAudioOf && window.RW.ayahAudioOf(rw)) {
        const pr = (state.verse || '').split(':').map(Number);
        if (window.AYHub && window.AYHub.playAyah && pr[0]) window.AYHub.playAyah(pr[0], pr[1] || 1);
        return;
      }
      playAyah(); return;
    }
    if (a === 'copy') { copyVerse(); return; }
    setAction(a);
  });
  const mushafEl = $('#mushaf');
  if (mushafEl) mushafEl.addEventListener('click', e => {
    if (window.RCL && RCL.on()) { RCL.stop(); return; }
    if (e.target.closest('[data-v]')) return;
    if (document.documentElement.dataset.hide === 'on') return;
    if (wpSel) { WP.clear(); return; }
    if (window.RCL) { e.__rcl = 1; RCL.start(); return; }
    setClean(!state.clean);
  });
  $('#ppBtn').addEventListener('click', () => { audio.paused ? audio.play().catch(() => {}) : audio.pause(); });
  $('#ayahBody').addEventListener('click', e => {
    const b = e.target.closest('[data-rec]'); if (!b) return;
    audio.pause();
    write(LS.reciter, b.dataset.rec);
    renderBody();
    playAyah();
  });

  $('#idxTabs').addEventListener('click', e => { const t = e.target.closest('.tab'); if (t) renderIndex(t.dataset.tab); });
  $('#idxBody').addEventListener('click', async e => {
    const g = e.target.closest('[data-goto]');
    if (g) {
      const [s, a] = g.dataset.goto.split(':').map(Number);
      closeSheet();
      if (state.rw !== 'hafs' && window.RWP) {
        const pg = await window.RWP.pageOf(s, a);
        await loadPage(pg);
        setTimeout(() => { highlight(s + ':' + a); openAyah(s + ':' + a); }, 300);
        return;
      }
      const map = await (await fetch('data/ayahmap.json')).json();
      let lo = 0, hi = map.length - 1, pg = 1;
      while (lo <= hi) { const mid = (lo + hi) >> 1; const [ms, ma, mp] = map[mid]; if (ms < s || (ms === s && ma <= a)) { pg = mp; lo = mid + 1; } else hi = mid - 1; }
      await loadPage(pg);
      setTimeout(() => { highlight(s + ':' + a); openAyah(s + ':' + a); }, 250);
      return;
    }
    const b = e.target.closest('[data-page]'); if (!b) return;
    closeSheet(); loadPage(parseInt(b.dataset.page, 10));
  });
  $('#marksBody').addEventListener('click', e => {
    const bk = e.target.closest('[data-pmark]');
    if (bk) {
      const n = parseInt(bk.dataset.pmark, 10);
      const pm = read(LS.pmarks, {});
      if (pm[n]) delete pm[n]; else pm[n] = Date.now();
      write(LS.pmarks, pm);
      renderMarks();
      return;
    }
    const pg = e.target.closest('[data-page]');
    if (pg) { closeSheet(); loadPage(parseInt(pg.dataset.page, 10)); }
  });
  $('#marksBody').addEventListener('click', async e => {
    const b = e.target.closest('[data-verse]'); if (!b) return;
    const k = b.dataset.verse; closeSheet();
    await loadPage(parseInt(read(LS.page, 1), 10), true);
    const s = state.meta.surahs[surahOf(k) - 1];
    if (s && s.page !== state.page) await loadPage(s.page);
    setTimeout(() => openAyah(k), 120);
  });
  $('#btnExport').addEventListener('click', () => {
    const data = { marks: read(LS.marks, {}), memorize: read(LS.mem, {}), exported: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'mushaf-marks.json'; a.click();
  });

  window.addEventListener('resize', () => { sizePage(); });
  window.addEventListener('orientationchange', () => { setTimeout(() => { sizePage(); }, 260); });
  window.addEventListener('keydown', e => {
    const sheetOpen = document.getElementById('ayahSheet')?.getAttribute('aria-hidden') === 'false';
    if (sheetOpen) {
      if (e.key === 'ArrowLeft') { const k = state.verse && stepAyah(state.verse, 1); if (k) gotoAyah(k); return; }
      if (e.key === 'ArrowRight') { const k = state.verse && stepAyah(state.verse, -1); if (k) gotoAyah(k); return; }
    }
    if (e.key === 'ArrowLeft') loadPage(state.page + 1);
    if (e.key === 'ArrowRight') loadPage(state.page - 1);
    if (e.key === 'Escape') closeSheet();
  });
  let tx = 0, ty = 0;
  const stage = $('#stage');
  stage.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6) loadPage(state.page + (dx < 0 ? 1 : -1));
  }, { passive: true });
}

/* وضع القراءة الصافي: يخفي كل الشرائط السفلية ويخلي الصفحة تاخد الشاشة */
function setClean(on) {
  state.clean = !!on;
  write(LS.clean, state.clean ? '1' : '0');
  document.documentElement.dataset.clean = state.clean ? 'on' : 'off';
  requestAnimationFrame(() => { sizePage(); setTimeout(() => fit(), 60); });
}

function setTheme(t) {
  document.documentElement.dataset.theme = t;
  write(LS.theme, t);
  document.querySelector('meta[name="theme-color"]').setAttribute('content', t === 'dark' ? '#08110e' : '#efe8d8');
  const ic = $('#icoTheme');
  if (ic) ic.innerHTML = t === 'dark'
    ? '<circle cx="12" cy="12" r="4.2"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>'
    : '<path d="M20 14.5A8 8 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>';
}

/* جسر للوحدات التانية (القارئ، التكبير، البحث) */
window.AY = {
  state, LS, read, write, RECITERS, esc, toAr, ld, normAr, anumHTML, renderBody,
  loadPage: (n) => loadPage(n),
  highlight: (k) => highlight(k),
  surahOf, ayahOf, openSheet, closeSheet, fit: () => fit(), setTheme, setClean, sizePage,
  mushafInner: () => mushafInner,
  openAyah: (k, a) => openAyah(k, a)
};

init();

/* ---------- أحكام التجويد ---------- */
const TJ = { data: null, quiz: { i: 0, score: 0, picked: null, done: false } };
async function tajData() {
  if (TJ.data) return TJ.data;
  const r = await fetch('data/tajweed.json', { cache: 'no-store' });
  TJ.data = await r.json();
  return TJ.data;
}
function tajList() {
  const box = $('#idxBody');
  box.innerHTML = '<div class="empty">جاري التحميل…</div>';
  tajData().then(d => {
    box.innerHTML = d.chapters.map(ch => {
      const ready = ch.rules.filter(r => r.ready);
      const n = ch.rules.length;
      const sub = `${n} أحكام · ${ready.length} جاهز`;
      return `<button class="tj-chap" data-ch="${ch.id}">
        <span class="tj-num">${ld(ch.num)}</span>
        <span class="tj-ct"><b>${esc(ch.title)}</b><span>${esc(sub)}</span></span><span class="tj-badge">${ready.length === n ? 'كامل' : 'جاهز'}</span></button>`;
    }).join('') +
      '<div class="tj-note">الشرح والأمثلة من متن «تحفة الأطفال» ومتن «المقدمة الجزرية»، وكل حكم فيه تعريف وشرح مبسّط وصوت وفيديو وأمثلة وتمرين.</div>';
  });
}
function tajRules(chId) {
  const box = $('#idxBody');
  tajData().then(d => {
    const ch = d.chapters.find(c => c.id === chId);
    if (!ch) return;
    box.innerHTML = `<button class="tj-back" type="button" data-back="1">‹ كل الأبواب</button>` +
      `<div class="tj-crumb" style="margin:6px 2px 10px">الباب ${esc(ch.num)} · ${esc(ch.title)}</div>` +
      ch.rules.map(r => `<button class="tj-chap" data-ch="${ch.id}" data-r="${r.id}">
        <span class="tj-num">${esc(r.title.slice(0, 1))}</span>
        <span class="tj-ct"><b>${esc(r.title)}</b><span>${r.ready ? 'شرح وصوت وفيديو وتمرين' : 'تحت الإنشاء'}</span></span>
        <span class="tj-badge${r.ready ? '' : ' soon'}">${r.ready ? 'جاهز' : 'قريبًا'}</span></button>`).join('');
  });
}
function tajExHTML(ex, i) {
  const words = (ex.lead ? '… ' : '') + ex.words.map(w => w.hl ? `<span class="hl">${esc(w.t)}</span>` : esc(w.t)).join(' ') + (ex.trail ? ' …' : '');
  const lbl = ex.clipOnly ? 'اسمع الموضع' : 'اسمع الآية';
  return `<div class="tj-card" style="margin-bottom:8px">
    <div class="tj-ex-top"><span class="tj-ex-ref">${esc(ex.ref)}</span>
      <button class="tj-play" type="button" data-exi="${i}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l11 7-11 7z" fill="currentColor" stroke="none"/></svg>${lbl}</button></div>
    <div class="tj-ex">${words}</div>
    <div class="tj-ex-note">${esc(ex.note)}</div>
  </div>`;
}
function tajRuleHTML(ch, rule, d) {
  const ready = rule.ready;
  const head = `<div class="tj-head">
    <div class="tj-crumb">الباب ${esc(ch.num)} · ${esc(ch.title)}</div>
    <div class="tj-h1">${esc(rule.title)}</div>
    ${rule.lettersNote ? `<div class="tj-lhead">${esc(rule.lettersNote)}</div>` : ''}
    <div class="tj-letters">${(rule.letters || []).map(l => `<span class="tj-let">${esc(l)}</span>`).join('')}</div>
  </div>`;
  if (!ready) {
    return head + '<div class="tj-card"><p>هذا الحكم لسه تحت الإنشاء، هنكمله بعد ما محمد يوافق على نموذج الإظهار.</p></div>';
  }
  const body = `
    <div class="tj-sec">تعريف الحكم</div>
    <div class="tj-card"><p class="tj-def">${esc(rule.define)}</p></div>

    <div class="tj-sec">الشرح ببساطة</div>
    <div class="tj-card"><p>${esc(rule.kid)}</p><p class="tj-how">${esc(rule.how)}</p></div>

    <div class="tj-sec">الشرح الصوتي</div>
    ${rule.narr ? `<div class="tj-narr">
      <button class="np" id="tajNarrBtn" type="button" aria-label="تشغيل الشرح">
        <svg viewBox="0 0 24 24" aria-hidden="true" id="tajNarrIco"><path d="M7 5l11 7-11 7z"/></svg>
      </button>
      <div class="nmid">
        <div class="nbar"><span class="nfill" id="tajNarrFill"></span></div>
        <div class="nmeta"><span>شرح الحكم · صوت: Charon</span><span id="tajNarrTime">0:00</span></div>
      </div>
    </div>
    <audio id="tajNarr" preload="metadata" src="${rule.narr}"></audio>` : '<div class="tj-card"><p>الشرح الصوتي بيتجهّز.</p></div>'}

    <div class="tj-sec">فيديو قصير</div>
    ${rule.video ? `<video class="tj-video" id="tajVid" controls playsinline preload="metadata"
      ${rule.poster ? `poster="${rule.poster}"` : ''} src="${rule.video}"></video>` : '<div class="tj-card"><p>الفيديو بيتجهّز.</p></div>'}
    <div class="tj-note">الفيديو بيشرح الحكم في أقل من دقيقة، والأمثلة فيه بصوت الشيخ الحصري.</div>

    <div class="tj-sec">المثال من القرآن والموضع ملوّن</div>
    <div class="tj-note">تلاوة الأمثلة بصوت الشيخ محمود خليل الحصري، والموضع الملوّن هو موضع الحكم.</div>
    ${rule.examples.map((ex, i) => tajExHTML(ex, i)).join('')}

    <div class="tj-sec">من المتن</div>
    <div class="tj-card">
      <div class="tj-matn">${rule.matn.map(l => esc(l)).join('<br>')}</div>
      <div class="tj-mref">${esc(rule.matnRef)}</div>
      ${rule.matn2 ? `<div class="tj-matn" style="margin-top:8px">${rule.matn2.map(l => esc(l)).join('<br>')}</div><div class="tj-mref">${esc(rule.matn2Ref)}</div>` : ''}
    </div>

    <div class="tj-sec">شرح الشيخ في نفس الحكم</div>
    ${(rule.links || []).map(l => `<a class="tj-link" href="${l.url}" target="_blank" rel="noopener noreferrer">
        <span class="tl-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-8 8"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></span>
        <span class="tl-t"><b>${esc(l.who)}</b><span>${esc(l.what)} · ${esc(l.site)}</span></span>
      </a>`).join('')}
    <div class="tj-note">الدروس بتفتح على موقع صاحبها في تاب جديد، مش محمّلة جوه التطبيق.</div>

    <div class="tj-sec">تمرين</div>
    <div id="tjQuiz"></div>

    <div class="tj-src">المصادر: ${d.sources.map(s => `${esc(ld(s.name))} · ${esc(ld(s.author))}`).join(' · ')}.<br>
    أمثلة الآيات من نص المصحف داخل التطبيق. الشرح الصوتي بصوت Charon، وأمثلة التلاوة بصوت الشيخ الحصري.</div>`;
  return head + body;
}
function tajQuizHTML(rule) {
  const box = $('#tjQuiz'); if (!box) return;
  const q = rule.quiz[TJ.quiz.i];
  if (!q) {
    const total = rule.quiz.length;
    box.innerHTML = `<div class="tj-card"><p>خلصت تمرين الباب: ${TJ.quiz.score} من ${total} صح.</p>
      <div class="tj-qbar"><span class="tj-score">${TJ.quiz.score === total ? 'ماشاء الله، الباب تمام.' : 'راجع الحكم وجرب تاني.'}</span>
      <button class="ghost-btn" id="tjAgain" type="button">أعد التمرين</button></div></div>`;
    return;
  }
  const picked = TJ.quiz.picked;
  box.innerHTML = `<div class="tj-card">
    <div class="tj-q">${esc(q.q)}</div>
    ${q.opts.map((o, i) => {
      let cls = 'tj-opt';
      if (picked !== null) {
        if (i === q.a) cls += ' ok';
        else if (i === picked) cls += ' no';
      }
      return `<button class="${cls}" type="button" data-opt="${i}">${esc(o)}</button>`;
    }).join('')}
    ${picked !== null ? `<div class="tj-why">${esc(q.why)}</div>
      <div class="tj-qbar"><span class="tj-score">سؤال ${TJ.quiz.i + 1} من ${rule.quiz.length} · صح ${TJ.quiz.score}</span>
      <button class="ghost-btn" id="tjNext" type="button">${TJ.quiz.i + 1 < rule.quiz.length ? 'السؤال التالي' : 'النتيجة'}</button></div>` : ''}
  </div>`;
}
function tajOpen(chId, ruleId) {
  tajData().then(d => {
    const ch = d.chapters.find(c => c.id === chId);
    const rule = ch && ch.rules.find(r => r.id === ruleId);
    if (!ch || !rule) return;
    TJ.quiz = { i: 0, score: 0, picked: null, done: false };
    TJ.rule = rule;
    $('#tajBody').innerHTML = tajRuleHTML(ch, rule, d);
    tajQuizHTML(rule);
    openSheet('tajSheet');
    const narr = $('#tajNarr'), btn = $('#tajNarrBtn'), fill = $('#tajNarrFill'), time = $('#tajNarrTime');
    if (narr && btn && narr.getAttribute('src')) {
      const setIco = playing => { $('#tajNarrIco').innerHTML = playing ? '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>' : '<path d="M7 5l11 7-11 7z"/>'; };
      btn.addEventListener('click', () => {
        if (narr.paused) { audio.pause(); const v = $('#tajVid'); if (v) v.pause(); narr.play().catch(() => {}); }
        else narr.pause();
      });
      narr.addEventListener('play', () => setIco(true));
      narr.addEventListener('pause', () => setIco(false));
      narr.addEventListener('timeupdate', () => {
        const pct = narr.duration ? (narr.currentTime / narr.duration) * 100 : 0;
        fill.style.width = pct + '%';
        const t = Math.floor(narr.currentTime || 0);
        time.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
      });
    }
    const vid = $('#tajVid');
    if (vid) vid.addEventListener('play', () => { audio.pause(); if (narr) narr.pause(); });
  });
}
const TJ_RECITER = { id: 'ar.husary', name: 'محمود خليل الحصري', br: 128 };
function playEx(i) {
  const rule = TJ.rule, ex = rule && rule.examples && rule.examples[i];
  if (!ex || !ex.audio) return;
  const a0 = ex.audio.start || 0, a1 = ex.audio.end || 0;
  const narr = $('#tajNarr'); if (narr && !narr.paused) narr.pause();
  const vid = $('#tajVid'); if (vid && !vid.paused) vid.pause();
  const go = () => {
    try { audio.currentTime = a0; } catch (err) {}
    audio.play().catch(() => {});
    const stop = () => {
      if (a1 && audio.currentTime >= a1) { audio.pause(); audio.removeEventListener('timeupdate', stop); }
    };
    audio.addEventListener('timeupdate', stop);
  };
  if (audio.src !== ex.audio.src) {
    audio.src = ex.audio.src;
    audio.addEventListener('loadedmetadata', go, { once: true });
    audio.load();
  } else go();
  $('#plName').textContent = TJ_RECITER.name;
}


/* ===== متابعة الكلمة مع الصوت (تلاوة سورة كاملة بتوقيتات كل كلمة) ===== */
const FOLLOW_RECS = [
  { id: 208, name: 'الحصري' },
  { id: 197, name: 'المنشاوي' },
  { id: 129, name: 'عبد الباسط' },
  { id: 132, name: 'السديس' }
];
const FOL = { rec: 208, cache: {}, au: null, spans: [], words: [], ayah: null, raf: 0, on: false, key: '' };
function folAudio() {
  if (!FOL.au) { FOL.au = new Audio(); FOL.au.preload = 'auto'; }
  return FOL.au;
}
async function folTimings(surah) {
  const k = FOL.rec + ':' + surah;
  if (FOL.cache[k]) return FOL.cache[k];
  const r = await fetch('https://api.quranpedia.net/v2/recitations/' + FOL.rec + '/surahs/' + surah).then(x => x.json());
  const d = r && r.data ? r.data : null;
  if (!d) return null;
  FOL.cache[k] = d;
  return d;
}
function folStop(restore) {
  FOL.on = false;
  if (FOL.raf) { cancelAnimationFrame(FOL.raf); FOL.raf = 0; }
  if (FOL.au) { try { FOL.au.pause(); } catch (e) {} }
  if (restore !== false) folPaint(-1);
}
function folPaint(idx) {
  FOL.spans.forEach((sp, i) => { sp.classList.toggle('on', i === idx); sp.classList.toggle('done', idx >= 0 && i < idx); });
}
function folRenderWords(text, host) {
  const el = host || document.getElementById('ayahText');
  if (!el) return [];
  const words = text.split(/\s+/).filter(Boolean);
  el.innerHTML = words.map((w, i) => `<span class="fw" data-i="${i}">${esc(w)}</span>`).join(' ');
  return Array.from(el.querySelectorAll('.fw'));
}
async function folPlay(keyArg, host) {
  const key = keyArg || state.verse;
  if (!key) return;
  const s = surahOf(key), a = ayahOf(key);
  const msg = host ? null : document.getElementById('followMsg');
  if (FOL.on && FOL.key === key) { folStop(); if (msg) msg.textContent = ''; const b = document.getElementById('followPlay'); if (b) b.textContent = 'شغّل الآية بكلمة بكلمة'; return; }
  folStop(false);
  if (msg) msg.textContent = 'بيجيب توقيتات التلاوة…';
  const d = await folTimings(s);
  if (!d || !d.ayahs) { if (msg) msg.textContent = 'مفيش توقيتات للقارئ ده على السورة دي، جرّب قارئ تاني.'; return; }
  const ay = d.ayahs.find(x => x.key === key);
  if (!ay) { if (msg) msg.textContent = 'الآية دي مش موجودة في توقيتات القارئ ده.'; return; }
  const toks = verseTokens(key);
  const text = toks.filter(t => !t[2]).map(t => t[1]).join(' ');
  FOL.spans = folRenderWords(text, host);
  FOL.words = ay.words || [];
  FOL.key = key; FOL.ayah = ay;
  const au = folAudio();
  if (au.src !== d.url) { au.src = d.url; try { au.load(); } catch (e) {} }
  const start = (ay.start_ms || 0) / 1000;
  const end = ay.end_ms || 0;   /* بالملي ثانية، وبنقارن مع t بالملي */
  if (msg) msg.textContent = '';
  const b = document.getElementById('followPlay'); if (b) b.textContent = 'وقّف المتابعة';
  let played = false;
  const doPlay = () => {
    if (played) return;
    played = true;
    au.play().catch(err => {
      played = false;
      const m2 = document.getElementById('followMsg');
      if (m2) m2.textContent = 'المتصفح منع التشغيل (' + ((err && err.name) || 'خطأ') + ')، دوس تاني.';
    });
  };
  const kick = () => {
    try { au.currentTime = start; } catch (e) {}
    au.addEventListener('seeked', doPlay, { once: true });
    setTimeout(doPlay, 900);
  };
  if (au.readyState >= 1) kick(); else au.addEventListener('loadedmetadata', kick, { once: true });
  FOL.on = true;
  const n = FOL.words.length;
  const step = () => {
    if (!FOL.on) return;
    const t = au.currentTime * 1000;
    if (end && t >= end) { au.pause(); folStop(); const bb = document.getElementById('followPlay'); if (bb) bb.textContent = 'شغّل الآية بكلمة بكلمة'; return; }
    let idx = -1;
    for (let i = 0; i < n; i++) { const w = FOL.words[i]; if (t >= w.start_ms && t < w.end_ms) { idx = i; break; } }
    if (idx < 0 && n) { idx = t < FOL.words[0].start_ms ? -1 : n - 1; }
    /* لو عدد كلمات التوقيت = عدد كلمات الآية، الربط مباشر (مش نسبة تقريبية)
       وده اللي بيمنع لخبطة التظليل عند آخر الصفحة والآية اللي بتكمل في الصفحة اللي بعدها */
    const mapped = !n ? idx : (FOL.spans.length === n ? idx : Math.min(FOL.spans.length - 1, Math.round(idx * (FOL.spans.length - 1) / Math.max(1, n - 1))));
    folPaint(idx < 0 ? -1 : mapped);
    FOL.raf = requestAnimationFrame(step);
  };
  FOL.raf = requestAnimationFrame(step);
}
window.AYFollow = { play: (k, host) => folPlay(k, host), stop: () => folStop(), state: FOL };
document.addEventListener('click', e => {
  const rec = e.target.closest('[data-follow]');
  if (rec) { FOL.rec = parseInt(rec.dataset.follow, 10) || 208; folStop(); renderBody(); return; }
  if (e.target.closest('#followPlay')) { folPlay(); return; }
});

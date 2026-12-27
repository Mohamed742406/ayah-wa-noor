/* ===== «آية ونور»: القارئ والاستماع والبحث والتكبير ===== */
(function () {
  'use strict';
  const A = window.AY;
  if (!A) return;
  const { state, LS, read, write, esc, surahOf, ayahOf } = A;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------- القراء (القائمة الموحّدة في reciters.js) ---------- */
  const RECITERS = window.REC.list.map(r => Object.assign({}, r, { sub: r.style, ini: r.name.charAt(0) }));
  const recOf = id => RECITERS.find(r => r.id === id) || RECITERS[0];

  /* ---------- حالة القارئ ---------- */
  const RATES = [0.75, 1, 1.25, 1.5, 2, 2.5, 3];
  const DEF = { reciter: 'husary', s: 1, from: 1, to: 7, rate: 1, repeatAyah: false, repeatSeg: false,
                ayahCount: 2, segCount: 2, follow: true, volume: 1, wordFollow: false };
  let P = Object.assign({}, DEF, read(LS.reader, {}) || {});
  const saveP = () => write(LS.reader, P);

  const audio = $('#readerAudio');
  let cur = null;        // الآية الحالية {s,a}
  let playing = false;
  let ayahRep = 0, segRep = 0;

  const pad3 = n => String(n).padStart(3, '0');
  const urlOf = (s, a) => `https://everyayah.com/data/${recOf(P.reciter).dir}/${pad3(s)}${pad3(a)}.mp3`;
  const keyOf = (s, a) => s + ':' + a;
  const surahName = s => (state.meta && state.meta.surahs[s - 1] ? state.meta.surahs[s - 1].short : '') || '';

  /* خريطة الآية ← الصفحة */
  let ayahMap = null;
  async function loadMap() {
    if (ayahMap) return ayahMap;
    try { ayahMap = await (await fetch('data/ayahmap.json')).json(); } catch (e) { ayahMap = []; }
    return ayahMap;
  }
  async function pageOf(s, a) {
    const m = await loadMap();
    let lo = 0, hi = m.length - 1, ans = 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const [ms, ma, mp] = m[mid];
      if (ms < s || (ms === s && ma <= a)) { ans = mp; lo = mid + 1; } else hi = mid - 1;
    }
    return ans;
  }

  /* ---------- التشغيل ---------- */
  /* نفس كاش الصوت الثابت في sw.js وoffline.js عشان التنزيل ما يضيعش عند تحديث
     الـService Worker ولا يبقى في كاش ما حدش بيقرأه أو بيمسحه. النسخ القديمة في
     ayah-audio-v1 لسه بتتقرأ كبديل لحد ما الـSW يرحّلها عند التفعيل. */
  const CACHE = 'audio-v1';
  const LEGACY_CACHE = 'ayah-audio-v1';
  async function cachedAudio(url) {
    if (!('caches' in window)) return null;
    try {
      const c = await caches.open(CACHE);
      const hit = await c.match(url);
      if (hit) return hit;
      if ((await caches.keys()).includes(LEGACY_CACHE)) {
        const old = await caches.open(LEGACY_CACHE);
        return (await old.match(url)) || null;
      }
    } catch (e) {}
    return null;
  }
  async function srcFor(s, a) {
    const url = urlOf(s, a);
    const hit = await cachedAudio(url);
    /* نسخة خطأ محفوظة (مش ok ومش معتمة) ما تتشغلش؛ المعتمة القديمة نحاول نشغلها */
    if (hit && (hit.ok || hit.type === 'opaque')) {
      try { return URL.createObjectURL(await hit.blob()); } catch (e) {}
    }
    return url;
  }
  async function playAyah(s, a, autoplay) {
    cur = { s, a };
    paintNow();
    const src = await srcFor(s, a);
    if (audio.dataset.blob) { try { URL.revokeObjectURL(audio.dataset.blob); } catch (e) {} }
    audio.dataset.blob = src.startsWith('blob:') ? src : '';
    if (audio.src !== src) audio.src = src;
    audio.playbackRate = P.rate;
    audio.volume = P.volume;
    if (autoplay !== false && !P.wordFollow) audio.play().catch(() => {});
    if (P.follow) followAyah(s, a);
    if (P.wordFollow) startWordFollow(s, a);
  }
  async function followAyah(s, a) {
    const key = keyOf(s, a);
    const pg = await pageOf(s, a);
    if (pg !== state.page) await A.loadPage(pg);
    A.highlight(key);
  }
  function stopAll() {
    audio.pause();
    playing = false;
    paintPlay();
  }
  function toggle() {
    if (playing) { audio.pause(); return; }
    const el = $('#audio'); if (el && !el.paused) el.pause();
    if (!cur) { cur = { s: P.s, a: P.from }; playAyah(cur.s, cur.a); return; }
    if (!audio.src) { playAyah(cur.s, cur.a); return; }
    audio.play().catch(() => {});
  }
  function step(dir) {
    if (!cur) cur = { s: P.s, a: P.from };
    let { s, a } = cur;
    a += dir;
    if (a > P.to) { if (P.repeatSeg) { s = P.s; a = P.from; } else { s = P.s; a = P.to; } }
    if (a < P.from) { s = P.s; a = P.from; }
    ayahRep = 0;
    playAyah(s, a);
  }
  function seek(d) {
    if (!audio.duration) return;
    audio.currentTime = Math.max(0, Math.min(audio.duration - 0.3, audio.currentTime + d));
  }

  audio.addEventListener('play', () => { playing = true; paintPlay(); });
  audio.addEventListener('pause', () => { playing = false; paintPlay(); });
  audio.addEventListener('timeupdate', () => {
    const pct = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
    $('#rdFill').style.width = pct + '%';
    const rc = $('#recFill'); if (rc) rc.style.width = pct + '%';
    $('#pbFill').style.width = pct + '%';
    const t = Math.floor(audio.currentTime || 0);
    const fmt = v => Math.floor(v / 60) + ':' + String(Math.floor(v % 60)).padStart(2, '0');
    $('#rdCur').textContent = fmt(t);
    $('#pbTime').textContent = fmt(t);
    if (audio.duration) $('#rdDur').textContent = fmt(audio.duration);
  });
  audio.addEventListener('loadedmetadata', () => {
    const fmt = v => Math.floor(v / 60) + ':' + String(Math.floor(v % 60)).padStart(2, '0');
    $('#rdDur').textContent = fmt(audio.duration || 0);
  });
  audio.addEventListener('ended', () => {
    if (P.repeatAyah && ayahRep + 1 < (P.ayahCount || 2)) { ayahRep++; playAyah(cur.s, cur.a); return; }
    ayahRep = 0;
    if (cur.a < P.to) { playAyah(cur.s, cur.a + 1); return; }
    if (P.repeatSeg && segRep + 1 < (P.segCount || 2)) { segRep++; playAyah(P.s, P.from); return; }
    segRep = 0;
    playing = false; paintPlay();
  });

  /* ---------- الرسم ---------- */
  function paintPlay() {
    const icon = playing ? '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>' : '<path d="M7 5l12 7-12 7z"/>';
    const rd = $('#rdIco'); if (rd) rd.innerHTML = icon;
    const pb = $('#pbIco'); if (pb) pb.innerHTML = icon;
    const rb = $('#rbIco'); if (rb) rb.innerHTML = playing
      ? '<rect x="7" y="6" width="10" height="12" rx="2"/>'
      : '<path d="M8 5.5l11 6.5-11 6.5z"/>';
  }
  function paintNow() {
    if (!state.meta) { setTimeout(paintNow, 400); return; }
    const s = cur ? cur.s : P.s, a = cur ? cur.a : P.from;
    const nm = surahName(s);
    const r = recOf(P.reciter);
    $('#rdSurah').textContent = nm || '—';
    $('#rdSub').textContent = r.name + ' · ' + r.sub;
    $('#rdAyah').textContent = `الآية ${a} — ${nm}`;
    $('#pbSub').textContent = `${nm} · ${r.name}`;
    const rn = $('#recName'); if (rn) rn.textContent = nm + ' · الآية ' + a;
    const rs = $('#recSub'); if (rs) rs.textContent = r.name + ' · ' + r.sub;
    const sp = $('#rdSpeedVal'); if (sp) sp.textContent = P.rate + '×';
    const sp2 = $('#recSpeedVal'); if (sp2) { sp2.textContent = P.rate + '×'; sp2.setAttribute('dir', 'ltr'); }
    $$('.rd-tile').forEach(t => t.classList.toggle('on', t.dataset.rd === 'follow' && P.follow));
  }

  /* ---------- لوحة الإعدادات ---------- */
  const SECTIONS = {
    reciter: 'اختيار القارئ',
    segment: 'حدد المقطع',
    repeat: 'التكرار',
    speed: 'سرعة التلاوة',
    sound: 'إعدادات الصوت',
    download: 'تنزيل المقطع'
  };
  function openPanel(sec) {
    $('#rdPanelTitle').textContent = SECTIONS[sec] || 'إعدادات الصوت';
    renderPanel(sec);
    $('#rdPanel').hidden = false;
    requestAnimationFrame(() => $('#rdPanel').classList.add('open'));
  }
  function closePanel() {
    $('#rdPanel').classList.remove('open');
    setTimeout(() => { $('#rdPanel').hidden = true; }, 260);
  }
  function renderPanel(sec) {
    const b = $('#rdPanelBody');
    let html = '';
    if (sec === 'reciter' || sec === 'sound') {
      html += `<div class="rd-sec"><div class="rd-sec-t">اختر القارئ</div><div class="rd-box" id="rdRecList">` +
        RECITERS.map(r => `<button class="rd-rec${r.id === P.reciter ? ' on' : ''}" data-rec="${r.id}" type="button">
            <span class="rd-ava">${esc(r.ini)}</span>
            <span class="rd-rec-t"><b>${esc(r.name)}</b><span>${esc(r.sub)} · رواية حفص</span></span>
            <span class="rd-check"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
          </button>`).join('') + `</div></div>`;
    }
    if (sec === 'segment' || sec === 'sound') {
      const sName = surahName(P.s);
      html += `<div class="rd-sec"><div class="rd-sec-t">حدد المقطع</div><div class="rd-box"><div class="rd-seg">
          <div class="rd-seg-row">
            <span class="rd-seg-val">${esc(sName)} ${P.from}–${P.to}</span>
            <button class="rd-seg-edit" id="rdSegEdit" type="button">تعديل</button>
          </div>
          <div class="rd-seg-form" id="rdSegForm">
            <select id="rdSegSurah">${state.meta.surahs.map(s => `<option value="${s.n}"${s.n === P.s ? ' selected' : ''}>${s.n}. ${esc(s.short)} (${s.ayahs})</option>`).join('')}</select>
            <input id="rdSegFrom" type="number" min="1" value="${P.from}" aria-label="من آية">
            <input id="rdSegTo" type="number" min="1" value="${P.to}" aria-label="إلى آية">
            <button class="ok" id="rdSegOk" type="button">حفظ المقطع</button>
          </div>
        </div></div></div>`;
    }
    if (sec === 'repeat' || sec === 'sound') {
      html += `<div class="rd-sec"><div class="rd-sec-t">التكرار</div><div class="rd-box">
          <div class="rd-sw"><div class="rd-sw-t"><b>تكرار الآية</b><span>تعيد الآية قبل الانتقال للي بعدها</span></div>
            <div class="rd-count" data-c="ayahCount">${[2, 3, 5, 0].map(n => `<button data-n="${n}" class="${P.ayahCount === n ? 'on' : ''}" type="button">${n === 0 ? '∞' : n}</button>`).join('')}</div>
            <button class="rd-toggle${P.repeatAyah ? ' on' : ''}" data-t="repeatAyah" type="button" aria-label="تكرار الآية"></button></div>
          <div class="rd-sw"><div class="rd-sw-t"><b>تكرار المقطع</b><span>يعيد المقطع كله بعد ما يخلص</span></div>
            <div class="rd-count" data-c="segCount">${[2, 3, 5, 0].map(n => `<button data-n="${n}" class="${P.segCount === n ? 'on' : ''}" type="button">${n === 0 ? '∞' : n}</button>`).join('')}</div>
            <button class="rd-toggle${P.repeatSeg ? ' on' : ''}" data-t="repeatSeg" type="button" aria-label="تكرار المقطع"></button></div>
        </div></div>`;
    }
    if (sec === 'speed' || sec === 'sound') {
      html += `<div class="rd-sec"><div class="rd-sec-t">سرعة التلاوة</div><div class="rd-box"><div class="rd-speed" id="rdSpeed">
          ${RATES.map(v => `<button data-v="${v}" class="${P.rate === v ? 'on' : ''}" type="button">${v}×</button>`).join('')}
        </div></div></div>`;
    }
    if (sec === 'sound') {
      html += `<div class="rd-sec"><div class="rd-sec-t">مستوى الصوت</div><div class="rd-box"><div class="rd-vol">
          <input id="rdVol" type="range" min="0" max="100" value="${Math.round(P.volume * 100)}">
        </div></div></div>
        <div class="rd-hint">التلاوة من everyayah.com بصوت القراء الحقيقيين، رواية حفص عن عاصم. الملفات مشغّلة آية آية.</div>`;
    }
    if (sec === 'download') {
      html += `<div class="rd-sec"><div class="rd-sec-t">تنزيل المقطع للاستخدام من غير نت</div><div class="rd-box">
          <div class="rd-dl"><div class="rd-dl-bar"><span id="rdDlBar"></span></div><span class="rd-dl-txt" id="rdDlTxt">${P.from}–${P.to}</span>
          <button class="rd-seg-edit" id="rdDlGo" type="button">نزّل المقطع</button></div>
          <div class="rd-hint">هيتم تنزيل ${P.to - P.from + 1} آية من ${esc(surahName(P.s))} بصوت ${esc(recOf(P.reciter).name)}.</div>
        </div></div>`;
    }
    b.innerHTML = html;
  }

  /* أحداث اللوحة */
  $('#rdPanelBody').addEventListener('click', async e => {
    const rec = e.target.closest('[data-rec]');
    if (rec) { P.reciter = rec.dataset.rec; saveP(); renderPanel($('#rdPanelTitle').textContent === SECTIONS.reciter ? 'reciter' : 'sound'); paintNow(); return; }
    const tg = e.target.closest('[data-t]');
    if (tg) { P[tg.dataset.t] = !P[tg.dataset.t]; saveP(); tg.classList.toggle('on', P[tg.dataset.t]); return; }
    const cnt = e.target.closest('.rd-count button');
    if (cnt) {
      const wrap = cnt.closest('.rd-count');
      P[wrap.dataset.c] = parseInt(cnt.dataset.n, 10);
      saveP();
      $$('button', wrap).forEach(x => x.classList.toggle('on', x === cnt));
      return;
    }
    const sp = e.target.closest('#rdSpeed button');
    if (sp) { P.rate = parseFloat(sp.dataset.v); saveP(); audio.playbackRate = P.rate; $$('#rdSpeed button').forEach(x => x.classList.toggle('on', x === sp)); paintNow(); return; }
    if (e.target.closest('#rdSegEdit')) { $('#rdSegForm').classList.toggle('on'); return; }
    if (e.target.closest('#rdSegOk')) {
      const s = parseInt($('#rdSegSurah').value, 10);
      let f = parseInt($('#rdSegFrom').value, 10) || 1;
      let t = parseInt($('#rdSegTo').value, 10) || f;
      const max = state.meta.surahs[s - 1].ayahs;
      f = Math.max(1, Math.min(max, f)); t = Math.max(f, Math.min(max, t));
      P.s = s; P.from = f; P.to = t; saveP();
      cur = { s, a: f }; paintNow();
      if (e.target.closest('#rdSegOk')) { $('#rdSegForm').classList.remove('on'); $('.rd-seg-val').textContent = surahName(s) + ' ' + f + '–' + t; }
      return;
    }
    if (e.target.id === 'rdDlGo' || e.target.closest('#rdDlGo')) { return downloadSegment(); }
  });
  $('#rdPanelBody').addEventListener('input', e => {
    if (e.target.id === 'rdVol') { P.volume = parseInt(e.target.value, 10) / 100; audio.volume = P.volume; saveP(); }
  });

  /* ---------- التنزيل ---------- */
  async function downloadSegment() {
    const setTxt = t => { const el = $('#rdDlTxt'); if (el) el.textContent = t; };
    const setBar = pct => { const el = $('#rdDlBar'); if (el) el.style.width = pct + '%'; };
    if (!('caches' in window)) { setTxt('المتصفح مش بيدعم'); return; }
    const c = await caches.open(CACHE);
    const total = P.to - P.from + 1;
    let done = 0, ok = 0, fail = 0;
    setTxt('0/' + total);
    for (let a = P.from; a <= P.to; a++) {
      const url = urlOf(P.s, a);
      let good = false;
      try {
        const hit = await cachedAudio(url);
        if (hit && hit.ok) {
          /* موجود ومتحقق منه؛ نثبّته في الكاش الحالي لو كان في القديم */
          if (!(await c.match(url))) await c.put(url, hit.clone());
          good = !!(await c.match(url));
        } else {
          /* مش موجود، أو نسخة معتمة قديمة غير قابلة للتحقق: ننزّل بـCORS ونتحقق */
          const res = await fetch(url, { mode: 'cors', cache: 'no-cache' });
          if (res && res.ok) {
            await c.put(url, res);
            const saved = await c.match(url);
            good = !!(saved && saved.ok);
          }
        }
      } catch (err) { good = false; }
      done++;
      if (good) ok++; else fail++;
      setBar(done / total * 100);
      setTxt(ok + '/' + total + (fail ? ' · فشل ' + fail : ''));
    }
    /* «محمّل ✓» بس لو كل الآيات اتحققت على الجهاز؛ غير كدة النتيجة الحقيقية تظهر */
    if (fail === 0) setTxt('محمّل ✓');
    else if (ok > 0) setTxt('اتحمّل ' + ok + ' من ' + total + ' — فشل ' + fail + '، جرّب تاني وانت متصل');
    else setTxt('فشل التنزيل — اتأكد من النت وجرّب تاني');
  }

  /* ---------- فتح/غلق الشاشة ---------- */
  function openReader() {
    const el = $('#readerSheet');
    el.classList.add('open'); el.setAttribute('aria-hidden', 'false');
    if (!cur) cur = { s: P.s, a: P.from };
    paintNow();
  }
  function closeReader() {
    const el = $('#readerSheet');
    el.classList.remove('open'); el.setAttribute('aria-hidden', 'true');
  }

  /* ---------- تظليل الكلمة مع الصوت ---------- */
  function stopWordFollow() {
    const st = document.getElementById('rdAyahStrip');
    if (st) { st.hidden = true; st.innerHTML = ''; }
    if (window.AYFollow) window.AYFollow.stop();
  }
  function startWordFollow(s, a) {
    const st = document.getElementById('rdAyahStrip');
    if (!st) return;
    st.hidden = false;
    st.innerHTML = '<span class="rd-strip-wait">بيجيب توقيتات التلاوة…</span>';
    const host = st;
    if (window.AYFollow) {
      audio.pause();
      window.AYFollow.play(s + ':' + a, host);
    }
  }

  /* ---------- ربط الأزرار ---------- */
  $('#rdClose').addEventListener('click', closeReader);
  $('#rdGear').addEventListener('click', () => openPanel('sound'));
  $('#rdPanelClose').addEventListener('click', closePanel);
  $('#rdPlay').addEventListener('click', toggle);
  $('#rdPlayBig').addEventListener('click', () => { closePanel(); toggle(); });
  $('#rdPrevAyah').addEventListener('click', () => step(-1));
  $('#rdNextAyah').addEventListener('click', () => step(1));
  $('#rdBack').addEventListener('click', () => seek(-10));
  $('#rdFwd').addEventListener('click', () => seek(10));
  $$('.rd-tile').forEach(t => t.addEventListener('click', () => {
    const k = t.dataset.rd;
    if (k === 'follow') { P.follow = !P.follow; saveP(); paintNow(); return; }
    if (k === 'wordfollow') {
      P.wordFollow = !P.wordFollow; saveP(); paintNow();
      if (P.wordFollow) {
        const v = A.state && A.state.verse;
        if (v) cur = { s: +v.split(':')[0], a: +v.split(':')[1] };
        else if (!cur) cur = { s: P.s, a: P.from };
        startWordFollow(cur.s, cur.a);
      }
      else stopWordFollow();
      return;
    }
    if (k === 'download') { openPanel('download'); return; }
    openPanel(k);
  }));

  /* شريط التلاوة */
  $('#rbPlay').addEventListener('click', toggle);
  $('#rbGear').addEventListener('click', () => openPanel('sound'));
  $('#rbList').addEventListener('click', openReader);
  $('#rbMinus').addEventListener('click', () => { const i = RATES.indexOf(P.rate); P.rate = RATES[Math.max(0, i - 1)]; audio.playbackRate = P.rate; saveP(); paintNow(); });
  $('#rbPlus').addEventListener('click', () => { const i = RATES.indexOf(P.rate); P.rate = RATES[Math.min(RATES.length - 1, i + 1)]; audio.playbackRate = P.rate; saveP(); paintNow(); });

  /* لوحة الاستماع */
  $('#pbHead').addEventListener('click', () => {
    const bar = $('#playerBar');
    bar.dataset.open = bar.dataset.open === '1' ? '0' : '1';
  });
  $('#pbPlay').addEventListener('click', toggle);
  $('#pbPrev').addEventListener('click', () => step(-1));
  $('#pbNext').addEventListener('click', () => step(1));
  $('#pbOpen').addEventListener('click', openReader);

  /* الشريط السفلي */
  $('#tabbar').addEventListener('click', e => {
    const b = e.target.closest('[data-nav]'); if (!b) return;
    $$('#tabbar .tb-item').forEach(x => x.classList.toggle('on', x === b));
    const nav = b.dataset.nav;
    if (nav === 'mushaf') { A.closeSheet(); closeReader(); return; }
    if (nav === 'tajweed') { A.openSheet('indexSheet'); setTimeout(() => { const t = $('#idxTabs .tab[data-tab="taj"]'); if (t) t.click(); }, 60); return; }
    if (nav === 'search') { A.openSheet('indexSheet'); setTimeout(() => { const t = $('#idxTabs .tab[data-tab="surah"]'); if (t) t.click(); const s = $('#srch'); if (s) s.focus(); }, 80); return; }
    if (nav === 'marks') { A.openSheet('marksSheet'); return; }
    if (nav === 'more') { A.openSheet('indexSheet'); setTimeout(() => { const t = $('#idxTabs .tab[data-tab="help"]'); if (t) t.click(); }, 60); return; }
  });

  /* ---------- التكبير ---------- */
  const ZKEY = 'mushaf.zoom';
  let zoom = parseInt(read(ZKEY, 100), 10) || 100;
  function applyZoom() {
    state.zoom = zoom;
    write(ZKEY, zoom);
    $('#zoomVal').textContent = zoom + '%';
    A.fit();
  }
  $('#btnZoom').addEventListener('click', e => {
    e.stopPropagation();
    const p = $('#zoomPop');
    p.hidden = !p.hidden;
    $('#zoomVal').textContent = zoom + '%';
  });
  $('#zoomIn').addEventListener('click', () => { zoom = Math.min(160, zoom + 10); applyZoom(); });
  $('#zoomOut').addEventListener('click', () => { zoom = Math.max(80, zoom - 10); applyZoom(); });
  document.addEventListener('click', e => {
    const p = $('#zoomPop');
    if (!p.hidden && !e.target.closest('#zoomPop') && !e.target.closest('#btnZoom')) p.hidden = true;
  });
  state.zoom = zoom;
  setTimeout(() => { if (zoom !== 100) applyZoom(); }, 600);

  /* ---------- التنبيهات ---------- */
  function openNotifs() {
    const marks = read(LS.marks, {}), mem = read(LS.mem, {}), pm = read(LS.pmarks, {});
    const nMark = Object.keys(marks).length, nMem = Object.keys(mem).length, nPg = Object.keys(pm).length;
    const item = (ico, t, s, act) => `<button class="notif-item" ${act ? `data-act="${act}"` : ''} style="width:100%;background:none;border:none;border-bottom:1px solid rgba(138,106,47,.14);text-align:right">
        <span class="notif-ico">${ico}</span><span class="notif-txt"><b>${t}</b><span>${s}</span></span></button>`;
    const ic = {
      cont: '<svg viewBox="0 0 24 24"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5A1.5 1.5 0 0 0 20 18.5z"/></svg>',
      mark: '<svg viewBox="0 0 24 24"><path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"/></svg>',
      mem: '<svg viewBox="0 0 24 24"><path d="M12 4a5 5 0 0 0-5 5c0 4 5 11 5 11s5-7 5-11a5 5 0 0 0-5-5z"/></svg>'
    };
    const sName = surahName(state.page >= 1 ? (state.data ? surahOf(state.data.L.find(l => l.t === 'txt').w[0][0]) : 1) : 1);
    $('#notifBody').innerHTML =
      item(ic.cont, 'تابع من حيث وقفت', `صفحة ${state.page}${sName ? ' · ' + esc(sName) : ''}`, 'cont') +
      item(ic.mark, 'علاماتك', nMark ? `${nMark} آية معلَّمة` : 'لسه ما علّمتش آيات', 'marks') +
      item(ic.mem, 'ورد الحفظ', nMem ? `${nMem} آية في ورد الحفظ` : 'لسه ما ضفتش آيات للحفظ', 'mem') +
      item(ic.cont, 'صفحات محفوظة', nPg ? `${nPg} صفحة محفوظة` : 'لسه ما حفظتش صفحات', 'pmarks');
    A.openSheet('notifSheet');
  }
  $('#notifClose').addEventListener('click', () => A.closeSheet());
  $('#notifBody').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const k = b.dataset.act;
    A.closeSheet();
    if (k === 'cont') { A.loadPage(state.page); return; }
    if (k === 'marks' || k === 'mem' || k === 'pmarks') { A.openSheet('marksSheet'); }
  });

  /* ---------- الإعدادات ---------- */
  function openSettings() {
    const th = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    const seg = (k, arr, cur) => `<div class="set-seg">${arr.map(v => `<button data-set="${k}" data-v="${v.v}" class="${v.v === cur ? 'on' : ''}" type="button">${v.t}</button>`).join('')}</div>`;
    $('#setBody').innerHTML =
      `<div class="set-row"><div class="sr-t">المظهر<span class="sr-s">فاتح أو ليلي</span></div>
        ${seg('theme', [{ v: 'light', t: 'فاتح' }, { v: 'dark', t: 'ليلي' }], th)}</div>
      <div class="set-row"><div class="sr-t">حجم خط المصحف<span class="sr-s">${zoom}%</span></div>
        ${seg('zoom', [{ v: 80, t: '80' }, { v: 100, t: '100' }, { v: 120, t: '120' }, { v: 140, t: '140' }, { v: 160, t: '160' }], zoom)}</div>
      <div class="set-row"><div class="sr-t">خلفية الشاشات<span class="sr-s">زخارف إسلامية — صفحة المصحف تفضل نضيفة</span></div></div>
      <div id="bgGrid"></div>
      <div class="set-row"><div class="sr-t">بدون نت<span class="sr-s">ثبّت التطبيق ونزّل التلاوة والتسميع</span></div>
        <button class="rd-seg-edit" id="setOff" type="button">فتح</button></div>
      <div class="set-row"><div class="sr-t">القارئ الافتراضي<span class="sr-s">${esc(recOf(P.reciter).name)}</span></div>
        <button class="rd-seg-edit" id="setRec" type="button">تغيير</button></div>
      <div class="set-row"><div class="sr-t">عن التطبيق<span class="sr-s">آية ونور — المصحف وأحكام التجويد بصوت الشيخ الحصري</span></div></div>
      <div class="set-row"><div class="sr-t">المصادر<span class="sr-s">النص: مصحف المدينة (KFGQPC) · التلاوات: everyayah.com · توقيتات الكلمات: quran-align (CC BY 4.0) · التجويد: مداد</span></div></div>`;
    if (window.AYBG) window.AYBG.fill();
    A.openSheet('setSheet');
  }
  $('#setClose').addEventListener('click', () => A.closeSheet());
  $('#setBody').addEventListener('click', e => {
    const b = e.target.closest('[data-set]');
    if (b) {
      const k = b.dataset.set, v = b.dataset.v;
      if (k === 'theme') { A.setTheme(v); }
      if (k === 'zoom') { zoom = parseInt(v, 10); applyZoom(); }
      openSettings();
      return;
    }
    if (e.target.closest('#setRec')) { A.closeSheet(); openReader(); setTimeout(() => openPanel('reciter'), 300); }
  });

  /* ---------- الانتقال لصفحة ---------- */
  $('#btnJump').addEventListener('click', () => {
    const v = window.prompt('رقم الصفحة من 1 إلى 604', String(state.page));
    if (v == null) return;
    const n = parseInt(String(v).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)), 10);
    if (n >= 1 && n <= 604) A.loadPage(n);
  });

  /* ---------- البحث بالكلمة ---------- */
  let searchData = null;
  async function ensureSearch() {
    if (searchData) return searchData;
    try { searchData = await (await fetch('data/search.json')).json(); } catch (e) { searchData = []; }
    return searchData;
  }
  const normQ = t => (t || '').replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627').replace(/[\u0649\u0626]/g, '\u064A')
    .replace(/\u0629/g, '\u0647').replace(/\s+/g, ' ').trim();
  window.AYSearch = async function (q) {
    const data = await ensureSearch();
    const nq = normQ(q);
    if (nq.length < 2) return [];
    const out = [];
    for (const [s, a, pg, txt] of data) {
      if (txt.indexOf(nq) !== -1) { out.push({ s, a, pg, txt }); if (out.length >= 40) break; }
    }
    return out;
  };

  /* فتح شاشة القارئ من لوحة الآية */
  document.addEventListener('click', e => {
    const b = e.target.closest('#ayahActions .act[data-act="listen"]');
    if (!b) return;
    const rw = (window.AY && window.AY.state) ? window.AY.state.rw : 'hafs';
    if (rw && rw !== 'hafs' && window.RW && window.RW.ayahAudioOf && window.RW.ayahAudioOf(rw)) return;
    A.closeSheet(); openReader();
  });

  /* تكرار سريع + إيقاف يرجّع لأول الآية */
  const rbR = $('#rbRepeat'), rbS = $('#rbStop');
  function paintRepeat() { if (rbR) rbR.classList.toggle('on', !!P.repeatAyah); }
  if (rbR) rbR.addEventListener('click', () => { P.repeatAyah = !P.repeatAyah; saveP(); paintRepeat(); });
  paintRepeat();
  if (rbS) rbS.addEventListener('click', () => {
    audio.pause();
    try { audio.currentTime = 0; } catch (e) {}
    cur = { s: P.s, a: P.from };
    ayahRep = 0; segRep = 0; playing = false;
    paintPlay(); paintNow();
  });

  paintNow();
  paintPlay();
  Object.assign(window.AY, { openNotifs, openSettings });
  window.AYReader = { open: openReader, close: closeReader, panel: openPanel, play: () => playAyah(P.s, P.from), setZoom: v => { zoom = v; applyZoom(); } };
})();

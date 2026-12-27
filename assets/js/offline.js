/* ===== «آية ونور»: بدون نت — تثبيت التطبيق وتنزيل التلاوة ومحرك التسميع =====
   - يسجّل عامل الخدمة (sw.js) فالصفحة والنص والخطوط تشتغل أوفلاين.
   - ينزّل تلاوة سورة كاملة (ملفات الآيات) + توقيتات الكلمات + صفحات النص، ويوري الحجم قبل التنزيل.
   - يوري إيه اللي متحمّل وإيه اللي لأ، والمساحة المستخدمة، وزر مسح.
   التلاوة: everyayah.com · التوقيتات: quran-align (CC BY 4.0) · محرك التسميع: tarteel-ai/whisper-tiny-ar-quran (Apache-2.0) */
(function () {
  'use strict';
  const A = window.AY;
  if (!A) return;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = A.esc, read = A.read, write = A.write;
  const KEY = 'mushaf.offline';
  const OFF = Object.assign({ surahs: {} }, read(KEY, {}) || {});
  const save = () => write(KEY, OFF);

  /* أسماء كاشات ثابتة لا ترتبط برقم إصدار التطبيق — نفس أسماء sw.js بالضبط،
     عشان تحديث الـService Worker ما يمسحش التنزيلات. الكاشات القديمة
     (data-ayn-* وayah-audio-v1) تُقرأ وتُمسح مع الحالية، والـSW بيرحّلها عند التفعيل. */
  const C_AUDIO = 'audio-v1', C_DATA = 'data-ayn', C_MODEL = 'model-v1';
  const LEGACY_AUDIO = 'ayah-audio-v1';
  const isLegacyData = n => /^data-ayn-.+/.test(n);
  const isDataCache = n => n === C_DATA || isLegacyData(n);
  const isAudioCache = n => n === C_AUDIO || n === LEGACY_AUDIO || /^audio-/.test(n);
  const isModelCache = n => n === C_MODEL || /^model-/.test(n);
  const TOTAL_PAGES = 604;
  /* أسماء الكاشات الموجودة فعلًا من نوع معين — من غير ما نخلق كاشات فاضية بالفتح */
  async function existingCaches(pred) {
    if (!window.caches) return [];
    try { return (await caches.keys()).filter(pred); } catch (e) { return []; }
  }
  const pad3 = n => String(n).padStart(3, '0');
  const recOf = id => (window.REC ? window.REC.get(id) : { id: 'husary', name: 'محمود خليل الحصري', dir: 'Husary_128kbps' });
  const curRec = () => recOf(read(A.LS.reciter, 'husary'));
  const bps = dir => { const m = /(\d+)kbps/i.exec(dir || ''); return ((m ? +m[1] : 128) * 1000 / 8); }; /* بايت/ثانية */
  const mb = b => b >= 1024 * 1024 * 1024 ? (b / 1073741824).toFixed(2) + ' جيجا' : (b / 1048576).toFixed(b < 10485760 ? 1 : 0) + ' ميجا';
  const meta = () => (A.state.meta || { surahs: [] });
  const sName = s => { const x = meta().surahs[s - 1]; return x ? String(x.short).replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '') : ''; };
  const sAyahs = s => (meta().surahs[s - 1] ? meta().surahs[s - 1].ayahs : 0);

  let SZ = null;
  const sizes = async () => {
    if (SZ) return SZ;
    try { SZ = (await (await fetch('data/offline-sizes.json')).json()).surahs; } catch (e) { SZ = []; }
    return SZ;
  };
  const sizeOf = async (s, dir) => {
    const a = await sizes();
    const row = a.find(x => x.s === s);
    return row ? Math.round(row.sec * bps(dir)) : 0;
  };
  const pagesOf = async s => {
    const a = await sizes();
    const row = a.find(x => x.s === s);
    return row ? { p1: row.p1, p2: row.p2 } : null;
  };

  /* ---------- حالة الكاش ---------- */
  async function cachedAyahs(s, dir) {
    if (!window.caches) return 0;
    const pre = '/data/' + dir + '/' + pad3(s);
    const urls = new Set();
    for (const name of await existingCaches(isAudioCache)) {
      const c = await caches.open(name);
      for (const r of await c.keys()) if (r.url.indexOf(pre) > -1) urls.add(r.url);
    }
    return urls.size;
  }
  /* عدد صفحات النص المحفوظة فعلًا (أرقام صفحات مميزة) في كاش البيانات الحالي والقديم */
  async function cachedPages() {
    const pages = new Set();
    for (const name of await existingCaches(isDataCache)) {
      const c = await caches.open(name);
      for (const r of await c.keys()) {
        const m = /\/pages\/(\d{3})\.json/.exec(r.url);
        if (m) pages.add(+m[1]);
      }
    }
    return pages.size;
  }
  /* تنزيل ملف واحد والتحقق منه: النجاح بس لو الرد ok واتخزن وموجود في الكاش بعدها.
     نسخة موجودة ناجحة (ok) تُحسب؛ نسخة معتمة قديمة (opaque من no-cors) غير قابلة
     للتحقق فتتعاد محاولتها بـCORS، ولو فشلت تتحسب فشل وتفضل النسخة القديمة مكانها. */
  async function fetchToCache(cache, u) {
    const hit = await cache.match(u);
    if (hit && hit.ok) return true;
    const r = await fetch(u, { mode: 'cors', cache: 'no-cache' });
    if (!r || !r.ok) return false;
    await cache.put(u, r);
    const saved = await cache.match(u);
    return !!(saved && saved.ok);
  }
  async function usage() {
    try {
      if (navigator.storage && navigator.storage.estimate) {
        const e = await navigator.storage.estimate();
        return { usage: e.usage || 0, quota: e.quota || 0 };
      }
    } catch (e) {}
    return { usage: 0, quota: 0 };
  }
  async function modelReady() {
    if (!window.caches) return false;
    const c = await caches.open(C_MODEL);
    return (await c.keys()).length > 3;
  }

  /* ---------- التنزيل ---------- */
  let JOB = null; /* {s|text, done: اتعالج, ok: نجح واتحقق, fail: فشل, total, stop} */
  async function download(s) {
    const rec = curRec();
    const n = sAyahs(s);
    if (!n) return;
    const url = a => (window.REC ? window.REC.url(rec.dir, s, a) : '');
    const c = await caches.open(C_AUDIO);
    const dc = await caches.open(C_DATA);
    JOB = { s, done: 0, ok: 0, fail: 0, total: n, stop: false };
    paint();
    const one = async a => {
      if (JOB.stop) return;
      let ok = false;
      try { ok = await fetchToCache(c, url(a)); } catch (e) { ok = false; }
      JOB.done++;
      if (ok) JOB.ok++; else JOB.fail++;
      if (JOB.done % 3 === 0 || JOB.done === JOB.total) paint();
    };
    /* 4 طلبات في نفس الوقت */
    const list = Array.from({ length: n }, (_, i) => i + 1);
    const workers = Array.from({ length: 4 }, async () => {
      while (list.length && !JOB.stop) await one(list.shift());
    });
    await Promise.all(workers);
    /* التوقيتات + صفحات النص — فشلهم يتحسب ويظهر، ما يتقالش نجاح كامل من غيرهم */
    let extraFail = 0;
    if (!JOB.stop) {
      try { if (!(await fetchToCache(dc, 'data/wt/' + rec.id + '.json'))) extraFail++; }
      catch (e) { extraFail++; }
    }
    const pg = await pagesOf(s);
    if (pg && !JOB.stop) {
      for (let p = pg.p1; p <= pg.p2; p++) {
        if (JOB.stop) break;
        try { if (!(await fetchToCache(dc, 'data/pages/' + pad3(p) + '.json'))) extraFail++; }
        catch (e) { extraFail++; }
      }
    }
    const { ok, fail, stop: stopped } = JOB;
    /* السجل يعكس اللي اتحقق فعلًا على الجهاز، مش اللي اتطلب */
    const have = await cachedAyahs(s, rec.dir);
    if (have > 0) {
      OFF.surahs[s] = { rec: rec.id, at: Date.now(), n, ayahs: Math.min(have, n) };
    } else {
      delete OFF.surahs[s];
    }
    save();
    JOB = null;
    paint();
    if (stopped) toast('وقف التنزيل — اتحفظ ' + ok + ' من ' + n + ' آية من سورة ' + sName(s));
    else if (fail === 0 && extraFail === 0) toast('خلص تنزيل سورة ' + sName(s) + ' — بقت تشتغل من غير نت');
    else toast('اتنزّل ' + ok + ' من ' + n + ' آية من سورة ' + sName(s) + '، وفشل ' + fail +
      (extraFail ? ' و' + extraFail + ' ملف نص/توقيتات' : '') + ' — جرّب تاني وانت متصل');
  }

  async function downloadText() {
    const dc = await caches.open(C_DATA);
    JOB = { text: true, done: 0, ok: 0, fail: 0, total: TOTAL_PAGES, stop: false };
    paint();
    const pages = Array.from({ length: TOTAL_PAGES }, (_, i) => i + 1);
    const one = async p => {
      let ok = false;
      try { ok = await fetchToCache(dc, 'data/pages/' + pad3(p) + '.json'); } catch (e) { ok = false; }
      JOB.done++;
      if (ok) JOB.ok++; else JOB.fail++;
      if (JOB.done % 10 === 0 || JOB.done === JOB.total) paint();
    };
    const workers = Array.from({ length: 6 }, async () => { while (pages.length && !JOB.stop) await one(pages.shift()); });
    await Promise.all(workers);
    /* meta.json جزء من «المصحف على الجهاز»: من غيره الواجهة ما تفتحش أوفلاين */
    let metaOk = false;
    if (!JOB.stop) {
      try { metaOk = await fetchToCache(dc, 'data/meta.json'); } catch (e) { metaOk = false; }
    }
    const { ok, fail, stop: stopped } = JOB;
    JOB = null; paint();
    /* «المصحف كله» بس لو الـ604 صفحة كلهم اتحققوا على الجهاز فعلًا */
    const have = await cachedPages();
    if (stopped) toast('وقف التنزيل — على الجهاز ' + have + ' من ' + TOTAL_PAGES + ' صفحة');
    else if (fail === 0 && metaOk && have >= TOTAL_PAGES) toast('المصحف كله بقى على الجهاز — تقرأه من غير نت');
    else toast('اتنزّل ' + ok + ' من ' + TOTAL_PAGES + ' صفحة، وفشل ' + fail +
      (metaOk ? '' : ' وملف البيانات الأساسية') + ' — جرّب تاني وانت متصل');
  }

  async function downloadModel() {
    if (!window.AYASR) return;
    const box = $('#offModelState');
    if (box) box.textContent = 'بينزّل المحرك… سيب الصفحة مفتوحة';
    try {
      await window.AYASR.load(st => {
        const b = $('#offModelState');
        if (b) b.textContent = st === 'ready' ? 'المحرك جاهز — بيتحقق من حفظه على الجهاز…' : 'بينزّل المحرك…';
      });
      /* النجاح مشروط بوجود ملفات المحرك في الكاش فعلًا، مش بمجرد انتهاء التحميل */
      if (await modelReady()) {
        toast('محرك التسميع اتحفظ — التسميع يشتغل من غير نت');
      } else {
        if (box) box.textContent = 'المحرك اشتغل بس ما اتحفظش على الجهاز. جرّب تاني وانت متصل.';
        toast('محرك التسميع ما اتحفظش على الجهاز — جرّب تاني وانت متصل');
      }
    } catch (e) {
      if (box) box.textContent = 'مش عارف ينزّل المحرك دلوقتي. جرّب تاني وانت متصل.';
    }
    paint();
  }

  async function hardRefresh() {
    toast('بيحدّث… الصفحة هتفتح تاني لوحدها');
    try {
      if (navigator.serviceWorker) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map(r => r.unregister()));
      }
      const names = await caches.keys();
      await Promise.all(names.filter(n => n.indexOf('shell-') === 0).map(n => caches.delete(n)));
    } catch (e) {}
    setTimeout(() => location.reload(), 400);
  }

  async function clearAll() {
    if (!confirm('تمسح كل التلاوة والنص ومحرك التسميع اللي متحمّل؟')) return;
    /* يمسح فعلًا: كاش البيانات الحالي والقديم، وكاش الصوت الحالي والقديم، وكاش الموديل.
       كاش الـshell يفضل عشان التطبيق نفسه يفضل يفتح أوفلاين. */
    let remaining = 0;
    if (window.caches) {
      const targets = await existingCaches(n => isDataCache(n) || isAudioCache(n) || isModelCache(n));
      await Promise.all(targets.map(n => caches.delete(n)));
      /* تحقق فعلي قبل إعلان المسح: أي ملف باقي في كاشات التنزيلات يتحسب */
      for (const name of await existingCaches(n => isDataCache(n) || isAudioCache(n) || isModelCache(n))) {
        const c = await caches.open(name);
        remaining += (await c.keys()).length;
      }
    }
    OFF.surahs = {}; save(); paint();
    if (remaining === 0) toast('اتمسح. تقدر تنزّل تاني وقت ما تحب');
    else toast('لسه فيه ' + remaining + ' ملف ما اتمسحش — جرّب تاني');
  }
  async function clearSurah(s) {
    const rec = recOf((OFF.surahs[s] || {}).rec || curRec().id);
    if (window.caches) {
      const pre = '/' + rec.dir + '/' + pad3(s);
      for (const name of await existingCaches(isAudioCache)) {
        const c = await caches.open(name);
        const keys = await c.keys();
        await Promise.all(keys.filter(r => r.url.indexOf(pre) > -1).map(r => c.delete(r)));
      }
    }
    delete OFF.surahs[s]; save(); paint();
  }

  /* ---------- الواجهة ---------- */
  let toastT = 0;
  function toast(t) {
    const el = $('#offToast');
    if (!el) return;
    el.textContent = t; el.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(() => { el.hidden = true; }, 3200);
  }

  let picked = parseInt(read('mushaf.offSurah', 1), 10) || 1;

  function paint() {
    const b = $('#offBody');
    if (!b) return;
    const rec = curRec();
    const dl = OFF.surahs[picked];
    const cachedCount = dl ? dl.ayahs : 0;
    b.innerHTML = `
      <div class="off-card">
        <div class="off-h">ثبّت التطبيق على الشاشة</div>
        <div class="off-s">زي أي تطبيق: أيقونة على الشاشة الرئيسية، وتفتح من غير نت.</div>
        <div class="off-row">
          <button class="off-btn gold" id="offInstall" type="button">ثبّت آية ونور</button>
          <span class="off-state" id="offInstallState">${installState()}</span>
        </div>
        <div class="off-row" style="margin-top:8px">
          <button class="off-btn ghost" id="offRefresh" type="button">حدّث التطبيق</button>
          <span class="off-state">لو حاسس إن نسخة قديمة ظاهرة عندك</span>
        </div>
      </div>

      <div class="off-card">
        <div class="off-h">نزّل التلاوة للتسميع من غير نت</div>
        <div class="off-s">اختار سورة، والتطبيق ينزّل صوت آياتها وتوقيتات الكلمات وصفحاتها.</div>
        <div class="off-seg">
          <select id="offSurah">${meta().surahs.map(s => `<option value="${s.n}"${s.n === picked ? ' selected' : ''}>${s.n}. ${esc(sName(s.n))}</option>`).join('')}</select>
          <span class="off-chip" id="offSize">—</span>
        </div>
        <div class="off-rec">القارئ: ${esc(rec.name)} · ${esc(String(rec.dir).replace(/_/g, ' '))}</div>
        <div class="off-bar"><i id="offFill"></i></div>
        <div class="off-row">
          <button class="off-btn" id="offGo" type="button">${JOB && !JOB.text ? 'بيتنزّل…' : 'نزّل السورة'}</button>
          <button class="off-btn ghost" id="offStop" type="button" ${JOB ? '' : 'hidden'}>إيقاف</button>
          <span class="off-state" id="offProg">${progText()}</span>
        </div>
      </div>

      <div class="off-card">
        <div class="off-h">المصحف كله نصًّا من غير نت</div>
        <div class="off-s">604 صفحات مصحف المدينة — حوالي 7 ميجا، من غير صوت.</div>
        <div class="off-row">
          <button class="off-btn" id="offText" type="button">${JOB && JOB.text ? 'بيتنزّل…' : 'نزّل النص كله'}</button>
          <span class="off-state" id="offTextState">${JOB && JOB.text ? progText() : 'التحميل يشتغل في الخلفية'}</span>
        </div>
      </div>

      <div class="off-card">
        <div class="off-h">محرك التسميع</div>
        <div class="off-s">محرك تعرف التلاوة اللي بيشتغل على الجهاز (Whisper صغير للقرآن). ينزّل مرة واحدة — حوالي 140 ميجا — وبعدها التسميع يشتغل من غير نت.</div>
        <div class="off-row">
          <button class="off-btn" id="offModel" type="button">نزّل المحرك</button>
          <span class="off-state" id="offModelState">بيتحقق…</span>
        </div>
      </div>

      <div class="off-card">
        <div class="off-h">اللي متحمّل على جهازك</div>
        <div id="offList" class="off-list">بيتحسب…</div>
        <div class="off-row">
          <span class="off-state" id="offUse">—</span>
          <button class="off-btn ghost" id="offClear" type="button">امسح كل التنزيلات</button>
        </div>
      </div>
      <div class="off-foot">الصوت: everyayah.com · التوقيتات: quran-align (CC BY 4.0) · محرك التسميع: tarteel-ai/whisper-tiny-ar-quran (Apache-2.0)</div>`;
    refresh();
  }

  function progText() {
    if (!JOB) return '';
    /* العداد يعرض اللي نجح واتحقق، والفشل يظهر لوحده وما يتحسبش نجاح */
    return JOB.ok + ' من ' + JOB.total + (JOB.fail ? ' · فشل ' + JOB.fail : '');
  }
  function installState() {
    if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return 'مثبّت بالفعل';
    if (INSTALL) return 'اضغط للتثبيت';
    return 'من قايمة كروم: «إضافة إلى الشاشة الرئيسية»';
  }

  async function refresh() {
    const rec = curRec();
    const sz = await sizeOf(picked, rec.dir);
    const el = $('#offSize'); if (el) el.textContent = 'الحجم ≈ ' + mb(sz);
    const st = $('#offProg'); if (st) st.textContent = progText();
    const fill = $('#offFill');
    if (fill && JOB) fill.style.width = Math.round(JOB.done / Math.max(1, JOB.total) * 100) + '%';
    const mr = await modelReady();
    const ms = $('#offModelState'); if (ms && !ms.dataset.busy) ms.textContent = mr ? 'محفوظ على الجهاز' : 'لسه مش متحمّل';
    const u = await usage();
    const ue = $('#offUse'); if (ue) ue.textContent = u.usage ? 'المستخدم: ' + mb(u.usage) : '';
    /* قايمة اللي متحمّل */
    const list = $('#offList');
    if (list) {
      const ids = Object.keys(OFF.surahs).map(Number).sort((a, b) => a - b);
      const full = await cachedPages().catch(() => 0);
      let html = '';
      /* «المصحف كله» بس عند 604 صفحة كاملة؛ أقل من كدة يظهر جزئي بعدده الحقيقي */
      if (full >= TOTAL_PAGES) html += `<div class="off-item"><b>المصحف كله (نص)</b><span>${full} صفحة</span><i class="ok">✓</i></div>`;
      else if (full > 0) html += `<div class="off-item"><b>نص المصحف (جزئي)</b><span>${full} من ${TOTAL_PAGES} صفحة</span><i>⋯</i></div>`;
      if (!ids.length && !html) html = '<div class="off-empty">لسه مفيش حاجة متحمّلة. نزّل سورة من فوق وتبقى معاك من غير نت.</div>';
      for (const s of ids) {
        const d = OFF.surahs[s];
        if (!d) continue; /* اتمسحت أثناء الحساب (زر المسح) */
        const have = await cachedAyahs(s, recOf(d.rec).dir);
        const total = d.n || sAyahs(s);
        const okAll = have >= total;
        html += `<div class="off-item"><b>${esc(sName(s))}</b><span>${have} من ${total} آية · ${esc(recOf(d.rec).name)}</span><i class="${okAll ? 'ok' : ''}">${okAll ? '✓' : have ? '⋯' : '×'}</i><button class="off-x" data-del="${s}" type="button" aria-label="امسح">×</button></div>`;
      }
      list.innerHTML = html;
    }
    const is = $('#offInstallState'); if (is) is.textContent = installState();
  }

  /* ---------- التثبيت ---------- */
  let INSTALL = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); INSTALL = e;
    const s = $('#offInstallState'); if (s) s.textContent = installState();
  });
  window.addEventListener('appinstalled', () => { INSTALL = null; toast('اتثبت على الشاشة'); });

  /* ---------- الأحداث ---------- */
  function wire() {
    const b = $('#offBody');
    if (!b || b.dataset.wired) return;
    b.dataset.wired = '1';
    b.addEventListener('change', e => {
      if (e.target.id === 'offSurah') { picked = parseInt(e.target.value, 10); write('mushaf.offSurah', picked); paint(); }
    });
    b.addEventListener('click', async e => {
      if (e.target.closest('#offInstall')) {
        if (INSTALL) { INSTALL.prompt(); const r = await INSTALL.userChoice.catch(() => ({})); if (r && r.outcome === 'accepted') INSTALL = null; }
        else toast('من قايمة كروم ⋮ اختار «إضافة إلى الشاشة الرئيسية»');
        return;
      }
      if (e.target.closest('#offGo')) { if (!JOB) download(picked); return; }
      if (e.target.closest('#offStop')) { if (JOB) JOB.stop = true; return; }
      if (e.target.closest('#offText')) { if (!JOB) downloadText(); return; }
      if (e.target.closest('#offModel')) { const s = $('#offModelState'); if (s) { s.dataset.busy = '1'; } downloadModel(); return; }
      if (e.target.closest('#offClear')) { clearAll(); return; }
      if (e.target.closest('#offRefresh')) { hardRefresh(); return; }
      const d = e.target.closest('[data-del]');
      if (d) { clearSurah(parseInt(d.dataset.del, 10)); return; }
    });
  }

  function open() {
    if (window.AYHub && window.AYHub.hideHome) window.AYHub.hideHome();
    wire(); paint();
    A.openSheet('offSheet');
  }
  const offClose = document.getElementById('offClose');
  if (offClose) offClose.addEventListener('click', () => A.closeSheet());

  /* ---------- تسجيل عامل الخدمة ---------- */
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }

  window.AYOFF = { open, download: download, downloadText: downloadText, downloadModel: downloadModel, state: () => ({ job: JOB, surahs: OFF.surahs }) };

  /* زرار الإعدادات */
  document.addEventListener('click', e => {
    if (e.target.closest('#setOff')) { A.closeSheet(); setTimeout(open, 220); }
  });
})();

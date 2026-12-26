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

  const C_AUDIO = 'audio-v1', C_DATA = 'data-', C_MODEL = 'model-v1';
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
    const c = await caches.open(C_AUDIO);
    const keys = await c.keys();
    const pre = '/data/' + dir + '/' + pad3(s);
    return keys.filter(r => r.url.indexOf(pre) > -1).length;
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
  let JOB = null; /* {s, done, total, stop} */
  async function download(s) {
    const rec = curRec();
    const n = sAyahs(s);
    if (!n) return;
    const url = a => (window.REC ? window.REC.url(rec.dir, s, a) : '');
    const c = await caches.open(C_AUDIO);
    const dc = await caches.open('data-ayn-3');
    JOB = { s, done: 0, total: n, stop: false };
    paint();
    const one = async a => {
      if (JOB.stop) return;
      const u = url(a);
      try {
        const hit = await c.match(u);
        if (!hit) {
          const r = await fetch(u, { mode: 'no-cors', cache: 'no-cache' });
          if (r) await c.put(u, r);
        }
      } catch (e) { /* نكمل الباقي */ }
      JOB.done++;
      if (JOB.done % 3 === 0 || JOB.done === JOB.total) paint();
    };
    /* 4 طلبات في نفس الوقت */
    const list = Array.from({ length: n }, (_, i) => i + 1);
    const workers = Array.from({ length: 4 }, async () => {
      while (list.length && !JOB.stop) await one(list.shift());
    });
    await Promise.all(workers);
    /* التوقيتات + صفحات النص */
    try { const r = await fetch('data/wt/' + rec.id + '.json'); if (r.ok) await dc.put('data/wt/' + rec.id + '.json', r.clone()); } catch (e) {}
    const pg = await pagesOf(s);
    if (pg) {
      for (let p = pg.p1; p <= pg.p2; p++) {
        if (JOB.stop) break;
        const u = 'data/pages/' + pad3(p) + '.json';
        try { const hit = await dc.match(u); if (!hit) { const r = await fetch(u); if (r.ok) await dc.put(u, r.clone()); } } catch (e) {}
      }
    }
    if (!JOB.stop) {
      OFF.surahs[s] = { rec: rec.id, at: Date.now(), n, ayahs: JOB.done };
      save();
    }
    const stopped = JOB.stop;
    JOB = null;
    paint();
    if (!stopped) toast('خلص تنزيل سورة ' + sName(s) + ' — بقت تشتغل من غير نت');
  }

  async function downloadText() {
    const dc = await caches.open('data-ayn-3');
    JOB = { text: true, done: 0, total: 604, stop: false };
    paint();
    const pages = Array.from({ length: 604 }, (_, i) => i + 1);
    const one = async p => {
      const u = 'data/pages/' + pad3(p) + '.json';
      try { const hit = await dc.match(u); if (!hit) { const r = await fetch(u); if (r && r.ok) await dc.put(u, r.clone()); } } catch (e) {}
      JOB.done++;
      if (JOB.done % 10 === 0 || JOB.done === JOB.total) paint();
    };
    const workers = Array.from({ length: 6 }, async () => { while (pages.length && !JOB.stop) await one(pages.shift()); });
    await Promise.all(workers);
    const stopped = JOB.stop;
    JOB = null; paint();
    if (!stopped) toast('المصحف كله بقى على الجهاز — تقرأه من غير نت');
  }

  async function downloadModel() {
    if (!window.AYASR) return;
    const box = $('#offModelState');
    if (box) box.textContent = 'بينزّل المحرك… سيب الصفحة مفتوحة';
    try {
      await window.AYASR.load(st => {
        const b = $('#offModelState');
        if (b) b.textContent = st === 'ready' ? 'المحرك جاهز ومحفوظ على الجهاز' : 'بينزّل المحرك…';
      });
      toast('محرك التسميع اتحفظ — التسميع يشتغل من غير نت');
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
    if (!confirm('تمسح كل التلاوة والنص اللي متحمّل؟')) return;
    if (window.caches) { await caches.delete(C_AUDIO); await caches.delete('data-ayn-3'); }
    OFF.surahs = {}; save(); paint();
    toast('اتمسح. تقدر تنزّل تاني وقت ما تحب');
  }
  async function clearSurah(s) {
    const rec = recOf((OFF.surahs[s] || {}).rec || curRec().id);
    if (window.caches) {
      const c = await caches.open(C_AUDIO);
      const keys = await c.keys();
      const pre = '/' + rec.dir + '/' + pad3(s);
      await Promise.all(keys.filter(r => r.url.indexOf(pre) > -1).map(r => c.delete(r)));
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
    return JOB.done + ' من ' + JOB.total;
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
      const full = await (async () => { try { const c = await caches.open('data-ayn-3'); return (await c.keys()).filter(r => r.url.indexOf('/pages/') > -1).length; } catch (e) { return 0; } })();
      let html = '';
      if (full > 400) html += `<div class="off-item"><b>المصحف كله (نص)</b><span>${full} صفحة</span><i class="ok">✓</i></div>`;
      if (!ids.length && !html) html = '<div class="off-empty">لسه مفيش حاجة متحمّلة. نزّل سورة من فوق وتبقى معاك من غير نت.</div>';
      for (const s of ids) {
        const d = OFF.surahs[s];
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
    const SW_URL = 'sw.js?v=ayn-12';
    window.addEventListener('load', async () => {
      try {
        const hadCtl = !!navigator.serviceWorker.controller;
        const reg = await navigator.serviceWorker.register(SW_URL, { updateViaCache: 'none' });
        const ping = () => reg.update().catch(() => {});
        ping();
        setTimeout(ping, 4000);
        setInterval(ping, 10 * 60 * 1000);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) ping(); });
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (!hadCtl) return;
          if (sessionStorage.getItem('ayn-reloaded') === '1') return;
          sessionStorage.setItem('ayn-reloaded', '1');
          location.reload();
        });
        setTimeout(() => sessionStorage.removeItem('ayn-reloaded'), 10000);
      } catch (e) {}
    });
  }

  window.AYOFF = { open, download: download, downloadText: downloadText, downloadModel: downloadModel, state: () => ({ job: JOB, surahs: OFF.surahs }) };

  /* زرار الإعدادات */
  document.addEventListener('click', e => {
    if (e.target.closest('#setOff')) { A.closeSheet(); setTimeout(open, 220); }
  });
})();

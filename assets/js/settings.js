/* ===== «آية ونور»: شاشة الإعدادات الكاملة (تبويب في الشريط السفلي) ===== */
(function () {
  'use strict';
  const A = window.AY;
  if (!A) return;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = A.esc;

  const THEME = () => document.documentElement.dataset.theme || 'light';
  const ZOOM = () => parseInt(A.read(A.LS.zoom || 'mushaf.zoom', 100), 10) || 100;
  const REC = () => (window.REC ? window.REC.get(A.read(A.LS.reciter, 'husary')) : { name: 'محمود خليل الحصري' });

  function seg(k, opts, cur, fmt) {
    return `<div class="set-seg">${opts.map(o => {
      const v = fmt ? fmt(o) : o;
      return `<button data-s="${k}" data-v="${o}" class="${String(cur) === String(o) ? 'on' : ''}" type="button">${v}</button>`;
    }).join('')}</div>`;
  }

  function paint() {
    const b = $('#setpBody');
    if (!b) return;
    b.innerHTML = `
      <div class="setp-group">
        <div class="set-row"><div class="sr-t">المظهر<span class="sr-s">فاتح أو ليلي</span></div>
          ${seg('theme', ['light', 'dark'], THEME(), v => v === 'light' ? 'فاتح' : 'ليلي')}</div>
        <div class="set-row"><div class="sr-t">حجم خط المصحف<span class="sr-s">${ZOOM()}%</span></div>
          ${seg('zoom', [80, 100, 120, 140, 160], ZOOM())}</div>
      </div>

      <div class="setp-h">خلفية الشاشات</div>
      <div class="setp-group"><div id="setpBg"></div></div>

      <div class="setp-h">بدون نت</div>
      <div class="setp-group">
        <div class="set-row"><div class="sr-t">تثبيت وتنزيل<span class="sr-s">التطبيق على الشاشة، وتنزيل التلاوة والتسميع</span></div>
          <button class="setp-btn" id="setpOff" type="button">فتح</button></div>
      </div>

      <div class="setp-h">التلاوة</div>
      <div class="setp-group">
        <div class="set-row"><div class="sr-t">القارئ الافتراضي<span class="sr-s">${esc(REC().name)}</span></div>
          <button class="setp-btn" id="setpRec" type="button">تغيير</button></div>
      </div>

      <div class="setp-h">عن التطبيق</div>
      <div class="setp-group">
        <div class="set-row"><div class="sr-t">آية ونور<span class="sr-s">المصحف وأحكام التجويد — نسخة الويب والتطبيق</span></div></div>
        <div class="set-row"><div class="sr-t">المصادر<span class="sr-s">النص: مصحف المدينة (KFGQPC) · التلاوات: everyayah.com · توقيتات الكلمات: quran-align (CC BY 4.0) · التجويد: مداد · الإذاعة: qurango.net · صور الخلفيات: ويكيميديا كومنز (CC)</span></div></div>
      </div>
      <div class="setp-foot">الخلفيات والصور من ويكيميديا كومنز بتراخيص حرة، والقائمة الكاملة بالمؤلفين في ملف الحقوق جوه التطبيق.</div>`;
    if (window.AYBG) window.AYBG.fill($('#setpBg'));
  }

  let open = false;
  function show() {
    const p = $('#setPage');
    if (!p) return;
    paint();
    p.hidden = false;
    open = true;
    document.documentElement.dataset.setp = 'on';
    window.scrollTo(0, 0);
  }
  function hide() {
    const p = $('#setPage');
    if (p) p.hidden = true;
    open = false;
    delete document.documentElement.dataset.setp;
  }

  document.addEventListener('click', e => {
    if (e.target.closest('#navSettings')) { e.preventDefault(); show(); return; }
    if (e.target.closest('#setpBack')) { hide(); return; }
    const s = e.target.closest('[data-s]');
    if (s) {
      const k = s.dataset.s, v = s.dataset.v;
      if (k === 'theme') A.setTheme(v);
      if (k === 'zoom') { if (A.setZoom) A.setZoom(v); else { A.write('mushaf.zoom', v); if (A.fit) A.fit(); } }
      paint();
      return;
    }
    if (e.target.closest('#setpOff')) { if (window.AYOFF) window.AYOFF.open(); return; }
    if (e.target.closest('#setpRec')) {
      hide();
      const b = document.getElementById('pbOpen');
      if (b) b.click();
      return;
    }
  });

  window.AYSET = { show, hide, isOpen: () => open };
})();

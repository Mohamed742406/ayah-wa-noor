/* ===== صفحة المصحف بطول الشاشة =====
   الأشرطة اللي كانت تحت الصفحة بقت لوحة منسدلة فوقها،
   والصفحة نفسها بتاخد كل المساحة بين الشريط العلوي وشريط التنقل. */
(function () {
  const $ = s => document.querySelector(s);
  const root = document.documentElement;
  const MQ = () => window.matchMedia('(max-width: 520px) and (orientation: portrait)').matches;

  function measure() {
    const t = $('#tabbar');
    if (!t) return;
    const h = Math.round(t.getBoundingClientRect().height) || 58;
    root.style.setProperty('--tabbar-h', h + 'px');
    root.style.setProperty('--bot-chrome', h + 'px');
    // آخر الشريط العلوي (الصف الرئيسي + شريط المعلومات)
    const bars = ['.topbar', '.subbar', '.progress'];
    let top = 0;
    bars.forEach(sel => {
      const el = $(sel);
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.height > 0 && r.bottom > top) top = r.bottom;
    });
    if (!top) top = 118;
    root.style.setProperty('--top-chrome', Math.round(top) + 'px');
  }
  function drawer() { return $('#ctrlDrawer'); }
  function setOpen(v) {
    if (v) root.dataset.ctrl = 'open'; else delete root.dataset.ctrl;
    const f = $('#fabCtrl');
    if (f) f.setAttribute('aria-label', v ? 'إغلاق الأدوات' : 'أدوات الصفحة');
  }
  function isOpen() { return root.dataset.ctrl === 'open'; }

  function paintFab() {
    const f = $('#fabPlay');
    if (!f) return;
    const a = document.getElementById('audio'), ra = document.getElementById('readerAudio');
    const live = (a && a.src && !a.paused) || (ra && ra.src && !ra.paused);
    f.classList.toggle('on', !!live);
    f.innerHTML = live
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="5.5" width="3.6" height="13" rx="1"/><rect x="13.4" y="5.5" width="3.6" height="13" rx="1"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5l11 6.5-11 6.5z"/></svg>';
  }

  function refit() {
    measure();
    try { if (window.AY) { window.AY.sizePage && window.AY.sizePage(); window.AY.fit && window.AY.fit(); } } catch (e) {}
  }

  function refresh() {
    measure();
    const fabs = $('#pageFabs');
    if (!fabs) return;
    const onMushaf = !!document.querySelector('.tb-item[data-nav="mushaf"].on');
    const home = document.getElementById('home');
    const homeOpen = home && !home.hidden;
    const immersive = MQ() && onMushaf && !homeOpen;
    if (immersive) root.dataset.mushaf = 'on'; else delete root.dataset.mushaf;
    fabs.hidden = !immersive;
    if (fabs.hidden) setOpen(false);
  }

  function init() {
    const fabs = $('#pageFabs');
    if (!fabs) return;
    measure();

    $('#fabCtrl')?.addEventListener('click', () => setOpen(!isOpen()));
    $('#fabPlay')?.addEventListener('click', () => {
      // لو فيه آية/كلمة شغالة من لمس الصفحة: وقّف/كمّل عليها
      const a = document.getElementById('audio');
      const ra = document.getElementById('readerAudio');
      const live = (a && a.src && !a.ended) ? a : (ra && ra.src && !ra.ended ? ra : null);
      if (live) { if (live.paused) live.play().catch(() => {}); else live.pause(); paintFab(); return; }
      const b = $('#rbPlay') || $('#btnPlay') || $('#pbPlay');
      if (b) b.click();
      setTimeout(paintFab, 300);
    });

    const d = drawer();
    if (d) {
      d.addEventListener('click', e => { if (e.target === d) setOpen(false); });
      d.addEventListener('click', e => { if (e.target.closest('.recbar-prog')) return; }, true);
    }
    // الضغط على الصفحة يقفل اللوحة
    $('#stage')?.addEventListener('pointerdown', () => { if (isOpen()) setOpen(false); }, true);

    // صفحة جديدة أو تاب جديد: حدّث الحالة والمقاس
    document.addEventListener('click', () => setTimeout(refresh, 60), true);
    window.addEventListener('resize', () => setTimeout(refresh, 80));
    window.addEventListener('orientationchange', () => setTimeout(refresh, 200));
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', () => setTimeout(refit, 120));
      window.visualViewport.addEventListener('scroll', () => setTimeout(refit, 160));
    }
    document.addEventListener('visibilitychange', refresh);

    // أي تغيّر في مقاس صندوق النص (شريط المتصفح، متغيرات الشرائط، دوران الشاشة) يعيد الضبط
    let roT = 0;
    const inner = document.getElementById('mushafInner');
    if (window.ResizeObserver && inner) {
      const ro = new ResizeObserver(() => {
        clearTimeout(roT);
        roT = setTimeout(() => { measure(); try { if (window.AY && window.AY.fit) window.AY.fit(); } catch (e) {} }, 120);
      });
      ro.observe(inner);
      const st = document.getElementById('stage');
      if (st) ro.observe(st);
    }

    ['#audio','#readerAudio'].forEach(sel => {
      const el = document.querySelector(sel);
      if (el) { el.addEventListener('play', paintFab); el.addEventListener('pause', paintFab); el.addEventListener('ended', paintFab); }
    });
    // الخط بيوصل بعد أول رسم — نعيد الضبط بعد ما يتحمّل
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { setTimeout(refit, 60); setTimeout(refit, 500); setTimeout(refit, 1200); }).catch(() => {});
    }
    if (document.fonts && document.fonts.load) {
      document.fonts.load('20px Hafs').then(() => { refit(); setTimeout(refit, 300); }).catch(() => {});
      document.fonts.load('20px "Amiri Quran"').then(() => { refit(); setTimeout(refit, 300); }).catch(() => {});
    }
    if (document.fonts && document.fonts.addEventListener) {
      document.fonts.addEventListener('loadingdone', () => setTimeout(refit, 120));
    }

    paintFab();
    refresh();
    setTimeout(() => { refresh(); refit(); }, 400);
    setTimeout(() => { refresh(); refit(); }, 1200);
    setTimeout(() => { refresh(); refit(); }, 2600);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

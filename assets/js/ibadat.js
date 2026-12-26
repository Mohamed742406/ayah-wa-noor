/* ===== «آية ونور»: إذاعة القرآن · القبلة · دليل الوضوء والصلاة =====
   الإذاعة: بث عام مجاني من qurango.net (بلا اشتراك ولا مفتاح).
   القبلة: حساب اتجاه الكعبة من موقع المستخدم (أو جدة لو الموقع مش متاح).
   الأدلّة: خطوات الوضوء والصلاة مكتوبة بالعربي. */
(function () {
  'use strict';
  const A = window.AY;
  if (!A) return;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = A.esc;
  const toAr = A.toAr || (n => String(n));

  /* ---------------- الإذاعة ---------------- */
  const STATIONS = [
    { id: 'tarateel', name: 'تلاوات مختارة', sub: 'مقرئين مختلفين على مدار اليوم', url: 'https://qurango.net/radio/tarateel' },
    { id: 'radio_quran', name: 'إذاعة القرآن الكريم', sub: 'بث متواصل', url: 'https://qurango.net/radio/radio_quran' },
    { id: 'maher', name: 'ماهر المعيقلي', sub: 'تلاوة متواصلة', url: 'https://qurango.net/radio/maher_almuaiqly' },
    { id: 'dosari', name: 'ياسر الدوسري', sub: 'تلاوة متواصلة', url: 'https://qurango.net/radio/yasser_aldosari' },
    { id: 'tarateel2', name: 'تلاوات (سيرفر بديل)', sub: 'لو الأول وقف', url: 'https://backup.qurango.net/radio/tarateel' }
  ];
  const RA = new Audio();
  RA.preload = 'none';
  let playing = '';
  RA.addEventListener('error', () => { paintRadio('مش قادر يشغّل البث ده دلوقتي. جرّب محطة تانية.'); playing = ''; paintRadio(); });

  function paintRadio(msg) {
    const b = $('#radBody');
    if (!b) return;
    b.innerHTML = `<div class="rd2-card">
        <div class="rd2-h">إذاعة القرآن الكريم</div>
        <div class="rd2-s">بث عام مجاني — تختار المحطة وتسمعها وانت شغال. المصدر: qurango.net</div>
        <div class="rd2-list">
          ${STATIONS.map(s => `<button class="rd2-item${playing === s.id ? ' on' : ''}" data-st="${s.id}" type="button">
            <i class="rd2-dot"></i>
            <span><b>${esc(s.name)}</b><em>${esc(s.sub)}</em></span>
            <i class="rd2-ic">${playing === s.id ? '❚❚' : '▶'}</i>
          </button>`).join('')}
        </div>
        ${msg ? `<div class="rd2-msg">${esc(msg)}</div>` : ''}
        <div class="rd2-foot">لو البث اتقطع، اضغط المحطة تاني. البث محتاج نت.</div>
      </div>`;
  }
  function playStation(id) {
    const s = STATIONS.find(x => x.id === id);
    if (!s) return;
    if (playing === id) { RA.pause(); RA.src = ''; playing = ''; paintRadio(); return; }
    playing = id;
    RA.src = s.url;
    RA.play().then(() => paintRadio()).catch(() => { playing = ''; paintRadio('المتصفح منع التشغيل. دوس تاني على المحطة.'); });
  }

  /* ---------------- القبلة ---------------- */
  const KA = { lat: 21.422487, lng: 39.826206 };
  const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
  function bearing(lat, lng) {
    const φ1 = rad(lat), φ2 = rad(KA.lat), Δλ = rad(KA.lng - lng);
    const y = Math.sin(Δλ) * Math.cos(φ2);
    const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
    return (deg(Math.atan2(y, x)) + 360) % 360;
  }
  const CITY = { lat: 21.4858, lng: 39.1925, name: 'جدة' }; /* احتياطي لو الموقع مش متاح */
  let QIB = { lat: null, lng: null, from: '' };

  function paintQibla() {
    const b = $('#qibBody');
    if (!b) return;
    const lat = QIB.lat != null ? QIB.lat : CITY.lat;
    const lng = QIB.lng != null ? QIB.lng : CITY.lng;
    const brg = Math.round(bearing(lat, lng));
    b.innerHTML = `<div class="rd2-card">
        <div class="rd2-h">اتجاه القبلة</div>
        <div class="rd2-s">${QIB.lat != null ? 'محسوبة من موقعك الحالي' : 'محسوبة من ' + CITY.name + ' (الموقع مش متاح)'}</div>
        <div class="qb-wrap">
          <div class="qb-dial">
            <span class="qb-n">ش</span><span class="qb-e">ق</span><span class="qb-s">ج</span><span class="qb-w">غ</span>
            <div class="qb-needle" id="qbNeedle" style="transform:rotate(${brg}deg)">
              <i class="qb-arrow"></i><i class="qb-kaaba">🕋</i>
            </div>
            <div class="qb-center"></div>
          </div>
          <div class="qb-deg">${toAr(brg)}°<em>من الشمال</em></div>
        </div>
        <div class="rd2-row">
          <button class="rd2-btn" data-act="qibgps" type="button">حدّد موقعي</button>
          <span class="rd2-note">${lat.toFixed(3)}, ${lng.toFixed(3)}</span>
        </div>
        <div class="rd2-foot">لو بتستخدم البوصلة: وجّه أعلى الشاشة ناحية الشمال، والسهم بيشاور على الكعبة.</div>
      </div>`;
  }
  function qiblaGps() {
    if (!navigator.geolocation) { paintQibla(); return; }
    navigator.geolocation.getCurrentPosition(
      p => { QIB = { lat: p.coords.latitude, lng: p.coords.longitude, from: 'gps' }; paintQibla(); },
      () => { paintQibla(); },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 600000 }
    );
  }

  /* ---------------- الوضوء والصلاة ---------------- */
  const WUDU = [
    ['النية', 'تنوي الوضوء بقلبك، وتقول: بسم الله.'],
    ['الكفّان', 'تغسل كفّيك ثلاث مرات.'],
    ['المضمضة', 'تُدخل الماء في فمك وتحرّكه ثم تُخرجه — ثلاث مرات.'],
    ['الاستنشاق', 'تستنشق الماء في أنفك وتستنثر — ثلاث مرات.'],
    ['الوجه', 'تغسل وجهك من منبت الشعر إلى الذقن، ومن الأذن إلى الأذن — ثلاث مرات.'],
    ['اليدان إلى المرفقين', 'تبدأ باليمنى ثم اليسرى، من أطراف الأصابع إلى المرفق — ثلاث مرات.'],
    ['مسح الرأس', 'تمسح رأسك كله مرة واحدة ببلة يديك.'],
    ['الأذنان', 'تمسح أذنيك بإصبعيك السبّابتين، وبالإبهامين خلف الأذنين — مرة.'],
    ['الرجلان إلى الكعبين', 'تبدأ باليمنى ثم اليسرى، من الأصابع إلى الكعب — ثلاث مرات.'],
    ['الدعاء', 'تقول: أشهد أن لا إله إلا الله، وأشهد أن محمدًا رسول الله، اللهم اجعلني من التوابين.']
  ];
  const SALAH = [
    ['القيام والنية', 'تقف مستقبل القبلة وتنوي الصلاة التي تصليها.'],
    ['تكبيرة الإحرام', 'ترفع يديك وتقول: الله أكبر.'],
    ['الفاتحة', 'تقرأ الفاتحة، ثم ما تيسّر من القرآن.'],
    ['الركوع', 'تركع وتقول: سبحان ربي العظيم — ثلاثًا.'],
    ['الرفع من الركوع', 'تقوم وتقول: سمع الله لمن حمده، ربنا ولك الحمد.'],
    ['السجود', 'تسجد وتقول: سبحان ربي الأعلى — ثلاثًا.'],
    ['الجلسة بين السجدتين', 'تجلس وتقول: رب اغفر لي.'],
    ['السجدة الثانية', 'تسجد مرة ثانية، وبها تنتهي الركعة.'],
    ['التشهد', 'في الركعة الأخيرة تجلس للتشهد والصلاة على النبي ﷺ.'],
    ['التسليم', 'تسلّم عن يمينك وعن يسارك: السلام عليكم ورحمة الله.']
  ];
  const ARKAN = [['الفاتحة', 1], ['ركوع', 1], ['سجود', 2], ['جلسة', 1]];

  function paintGuide(tab) {
    const b = $('#gidBody');
    if (!b) return;
    const list = tab === 'wudu' ? WUDU : SALAH;
    b.innerHTML = `<div class="rd2-card">
        <div class="rd2-tabs">
          <button data-gt="wudu" class="${tab === 'wudu' ? 'on' : ''}" type="button">الوضوء</button>
          <button data-gt="salah" class="${tab === 'salah' ? 'on' : ''}" type="button">الصلاة</button>
        </div>
        <div class="gd-list">
          ${list.map((x, i) => `<div class="gd-item"><b>${toAr(i + 1)}</b><span><strong>${esc(x[0])}</strong><em>${esc(x[1])}</em></span></div>`).join('')}
        </div>
        <div class="rd2-foot">${tab === 'wudu'
          ? 'الوضوء فرضه: الوجه، واليدان إلى المرفقين، ومسح الرأس، والرجلان إلى الكعبين، والترتيب.'
          : 'أركان الصلاة في كل ركعة: الفاتحة، والركوع، والسجود مرتين، والجلسة بين السجدتين.'}</div>
      </div>`;
  }

  /* ---------------- الفتح والأحداث ---------------- */
  function openRadio() {
    if (window.AYHub) window.AYHub.hideHome();
    paintRadio();
    A.openSheet('radSheet');
  }
  function openQibla() {
    if (window.AYHub) window.AYHub.hideHome();
    paintQibla();
    A.openSheet('qibSheet');
    if (QIB.lat == null) qiblaGps();
  }
  function openGuide() {
    if (window.AYHub) window.AYHub.hideHome();
    paintGuide('wudu');
    A.openSheet('gidSheet');
  }

  document.addEventListener('click', e => {
    const st = e.target.closest('[data-st]');
    if (st) { playStation(st.dataset.st); return; }
    const gt = e.target.closest('[data-gt]');
    if (gt) { paintGuide(gt.dataset.gt); return; }
    const qa = e.target.closest('[data-act]');
    if (qa && qa.dataset.act === 'qibgps') { qiblaGps(); return; }
    if (e.target.closest('#radClose') || e.target.closest('#qibClose') || e.target.closest('#gidClose')) {
      RA.pause(); playing = ''; A.closeSheet();
    }
  });

  window.AYIB = { openRadio, openQibla, openGuide, stations: STATIONS, bearing,
    radioState: () => ({ id: playing, ready: RA.readyState, paused: RA.paused, t: Math.round(RA.currentTime * 10) / 10 }) };
})();

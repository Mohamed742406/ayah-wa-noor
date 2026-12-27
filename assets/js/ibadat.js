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
  let radioMsg = ''; /* رسالة الخطأ تفضل ظاهرة لحد ما المستخدم يجرّب تاني، ما تتمسحش بإعادة الرسم */
  RA.addEventListener('error', () => { playing = ''; paintRadio('مش قادر يشغّل البث ده دلوقتي. جرّب محطة تانية.'); });

  function paintRadio(msg) {
    if (msg !== undefined) radioMsg = msg;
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
        ${radioMsg ? `<div class="rd2-msg">${esc(radioMsg)}</div>` : ''}
        <div class="rd2-foot">لو البث اتقطع، اضغط المحطة تاني. البث محتاج نت.</div>
      </div>`;
  }
  function playStation(id) {
    const s = STATIONS.find(x => x.id === id);
    if (!s) return;
    if (playing === id) { RA.pause(); RA.src = ''; playing = ''; paintRadio(''); return; }
    playing = id;
    RA.src = s.url;
    paintRadio('');
    RA.play().then(() => paintRadio()).catch(() => { playing = ''; paintRadio('المتصفح منع التشغيل. دوس تاني على المحطة.'); });
  }

  /* ---------------- الموقع ومواقيت الصلاة ----------------
     الموقع وطريقة الحساب ومذهب العصر محفوظة محليًا، والافتراضي جدة/أم القرى/شافعي.
     القبلة والمواقيت بيستخدموا نفس الموقع المختار. */
  const readLS = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const writeLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const CITIES = [
    ['jeddah', 'جدة', 21.4858, 39.1925, 3], ['makkah', 'مكة المكرمة', 21.4225, 39.8262, 3],
    ['madinah', 'المدينة المنورة', 24.4672, 39.6111, 3], ['riyadh', 'الرياض', 24.7136, 46.6753, 3],
    ['dammam', 'الدمام', 26.4207, 50.0888, 3], ['cairo', 'القاهرة', 30.0444, 31.2357, 2, 'egypt'],
    ['alexandria', 'الإسكندرية', 31.2001, 29.9187, 2, 'egypt'], ['dubai', 'دبي', 25.2048, 55.2708, 4],
    ['abudhabi', 'أبوظبي', 24.4539, 54.3773, 4], ['doha', 'الدوحة', 25.2854, 51.5310, 3],
    ['kuwait', 'مدينة الكويت', 29.3759, 47.9774, 3], ['manama', 'المنامة', 26.2285, 50.5860, 3],
    ['muscat', 'مسقط', 23.5880, 58.3829, 4], ['amman', 'عمّان', 31.9454, 35.9284, 3],
    ['beirut', 'بيروت', 33.8938, 35.5016, 2, 'lebanon'], ['damascus', 'دمشق', 33.5138, 36.2765, 3],
    ['baghdad', 'بغداد', 33.3152, 44.3661, 3], ['jerusalem', 'القدس', 31.7683, 35.2137, 2, 'israel'],
    ['sanaa', 'صنعاء', 15.3694, 44.1910, 3], ['khartoum', 'الخرطوم', 15.5007, 32.5599, 2],
    ['tripoli', 'طرابلس', 32.8966, 13.1913, 2], ['tunis', 'تونس', 36.8065, 10.1815, 1],
    ['algiers', 'الجزائر', 36.7538, 3.0588, 1], ['rabat', 'الرباط', 34.0209, -6.8416, 1],
    ['casablanca', 'الدار البيضاء', 33.5731, -7.5898, 1], ['nouakchott', 'نواكشوط', 18.0858, -15.9785, 0]
  ].map(([id, name, lat, lng, tz, dst]) => ({ id, name, lat, lng, tz, dst }));
  const METHODS = {
    ummalqura: { name: 'أم القرى', fajr: 18.5, ishaMin: 90 },
    egypt: { name: 'الهيئة المصرية', fajr: 19.5, isha: 17.5 },
    mwl: { name: 'رابطة العالم الإسلامي', fajr: 18, isha: 17 },
    isna: { name: 'إسنا (أمريكا الشمالية)', fajr: 15, isha: 15 }
  };
  const LOC_KEY = 'mushaf.prayLoc';
  const LOC = Object.assign({ type: 'city', city: 'jeddah', lat: null, lng: null, method: 'ummalqura', asr: 1 },
    readLS(LOC_KEY, {}) || {});
  if (!CITIES.some(c => c.id === LOC.city)) LOC.city = 'jeddah';
  if (!METHODS[LOC.method]) LOC.method = 'ummalqura';
  LOC.asr = LOC.asr === 2 ? 2 : 1;
  if (LOC.type === 'gps' && (typeof LOC.lat !== 'number' || typeof LOC.lng !== 'number')) LOC.type = 'city';
  const saveLoc = () => writeLS(LOC_KEY, LOC);
  /* توقيت صيفي تقريبي باليوم لمدن بتغيّر ساعتها (مصر/لبنان/القدس) */
  function inDst(kind) {
    const d = new Date(), y = d.getFullYear();
    const lastDow = (mo, dow) => { const x = new Date(y, mo + 1, 0); x.setDate(x.getDate() - ((x.getDay() - dow + 7) % 7)); return x; };
    let from, to;
    if (kind === 'egypt') { from = lastDow(3, 5); to = lastDow(9, 4); }        /* آخر جمعة أبريل – آخر خميس أكتوبر */
    else if (kind === 'lebanon') { from = lastDow(2, 0); to = lastDow(9, 0); } /* آخر أحد مارس – آخر أحد أكتوبر */
    else { from = lastDow(2, 0); from.setDate(from.getDate() - 2); to = lastDow(9, 0); }
    return d >= from && d <= new Date(to.getTime() + 86400000);
  }
  function locCoords() {
    if (LOC.type === 'gps') return { lat: LOC.lat, lng: LOC.lng, tz: -new Date().getTimezoneOffset() / 60, name: 'موقعك الحالي' };
    const c = CITIES.find(x => x.id === LOC.city) || CITIES[0];
    return { lat: c.lat, lng: c.lng, tz: c.tz + (c.dst && inDst(c.dst) ? 1 : 0), name: c.name };
  }
  function locGps(done) {
    if (!navigator.geolocation) { if (done) done(false); return; }
    navigator.geolocation.getCurrentPosition(
      p => { LOC.type = 'gps'; LOC.lat = p.coords.latitude; LOC.lng = p.coords.longitude; saveLoc(); if (done) done(true); },
      () => { if (done) done(false); },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 600000 }
    );
  }

  const DEG = Math.PI / 180;
  const dsin = d => Math.sin(d * DEG), dcos = d => Math.cos(d * DEG), dtan = d => Math.tan(d * DEG);
  const darcsin = x => Math.asin(x) / DEG, darccos = x => Math.acos(x) / DEG;
  const darctan2 = (y, x) => Math.atan2(y, x) / DEG, darccot = x => Math.atan(1 / x) / DEG;
  const fixAngle = a => { a = a - 360 * Math.floor(a / 360); return a < 0 ? a + 360 : a; };
  const fixHour = a => { a = a - 24 * Math.floor(a / 24); return a < 0 ? a + 24 : a; };
  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    const A1 = Math.floor(y / 100), B = 2 - A1 + Math.floor(A1 / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }
  function sunPos(jd) {
    const D = jd - 2451545.0;
    const g = fixAngle(357.529 + 0.98560028 * D);
    const q = fixAngle(280.459 + 0.98564736 * D);
    const L = fixAngle(q + 1.915 * dsin(g) + 0.020 * dsin(2 * g));
    const e = 23.439 - 0.00000036 * D;
    const RA = fixHour(darctan2(dcos(e) * dsin(L), dcos(L)) / 15);
    return { decl: darcsin(dsin(e) * dsin(L)), eqt: q / 15 - RA };
  }
  /* مواقيت يوم (y/m/d بتوقيت المدينة) بالساعات المحلية للمدينة */
  function prayTimes(y, m, d, lat, lng, tz, method, asrFactor) {
    const M = METHODS[method] || METHODS.ummalqura;
    const jd = julian(y, m, d);
    const midDay = t => fixHour(12 - sunPos(jd + t).eqt);
    const angleTime = (angle, t, ccw) => {
      const decl = sunPos(jd + t).decl;
      const v = (-dsin(angle) - dsin(decl) * dsin(lat)) / (dcos(decl) * dcos(lat));
      const tt = darccos(Math.max(-1, Math.min(1, v))) / 15;
      return midDay(t) + (ccw ? -tt : tt);
    };
    const asrTime = t => {
      const decl = sunPos(jd + t).decl;
      return angleTime(-darccot((asrFactor === 2 ? 2 : 1) + dtan(Math.abs(lat - decl))), t);
    };
    let t = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, maghrib: 18, isha: 18 };
    for (let i = 0; i < 3; i++) {
      const p = {}; for (const k in t) p[k] = t[k] / 24;
      const mag = angleTime(0.833, p.maghrib);
      t = {
        fajr: angleTime(M.fajr, p.fajr, true),
        sunrise: angleTime(0.833, p.sunrise, true),
        dhuhr: midDay(p.dhuhr),
        asr: asrTime(p.asr),
        maghrib: mag,
        isha: M.ishaMin ? mag + M.ishaMin / 60 : angleTime(M.isha, p.isha)
      };
    }
    const out = {};
    for (const k in t) out[k] = fixHour(t[k] + tz - lng / 15);
    return out;
  }
  const PRAYERS = [['fajr', 'الفجر'], ['sunrise', 'الشروق'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];
  const hm = h => { const m = ((Math.round(h * 60) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)) + ':' + String(m % 60).padStart(2, '0'); };
  /* الصلاة التالية: بعد العشاء تبقى فجر بكرة (بيتحسب بتاريخ بكرة) مش فجر النهاردة اللي فات */
  function nextPrayer(nowMs) {
    const now = nowMs == null ? Date.now() : nowMs;
    const c = locCoords();
    const local = new Date(now + c.tz * 3600000); /* دلوقتي بتوقيت المدينة المختارة */
    const y = local.getUTCFullYear(), m = local.getUTCMonth() + 1, d = local.getUTCDate();
    const times = prayTimes(y, m, d, c.lat, c.lng, c.tz, LOC.method, LOC.asr);
    const dayStartUtc = Date.UTC(y, m - 1, d) - c.tz * 3600000;
    for (const [k, ar] of PRAYERS) {
      if (k === 'sunrise') continue;
      const at = dayStartUtc + times[k] * 3600000;
      if (at > now) return { k, ar, at, h: times[k], tomorrow: false, times, place: c.name };
    }
    const tm = new Date(Date.UTC(y, m - 1, d + 1));
    const tTimes = prayTimes(tm.getUTCFullYear(), tm.getUTCMonth() + 1, tm.getUTCDate(), c.lat, c.lng, c.tz, LOC.method, LOC.asr);
    return { k: 'fajr', ar: 'الفجر', at: dayStartUtc + 86400000 + tTimes.fajr * 3600000, h: tTimes.fajr, tomorrow: true, times, place: c.name };
  }
  const cdTxt = ms => {
    const s = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(s / 3600), mi = Math.floor(s % 3600 / 60), se = s % 60;
    return h + ':' + String(mi).padStart(2, '0') + ':' + String(se).padStart(2, '0');
  };
  const selStyle = 'width:100%;height:34px;border-radius:10px;border:1px solid rgba(138,106,47,.35);background:#f7efdc;color:#3b2c10;padding:0 8px;font:inherit;font-size:12.5px';
  function locControls() {
    return `<div class="rd2-card">
        <div class="rd2-h">الموقع وطريقة الحساب</div>
        <div class="rd2-s">المواقيت والقبلة بيتحسبوا على الجهاز للموقع ده، وبيتحفظ اختيارك.</div>
        <label class="rd2-note">المدينة</label>
        <select class="pr-city" style="${selStyle}">
          <option value="gps"${LOC.type === 'gps' ? ' selected' : ''}>موقعي الحالي (GPS)</option>
          ${CITIES.map(c => `<option value="${c.id}"${LOC.type === 'city' && LOC.city === c.id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}
        </select>
        <label class="rd2-note">طريقة الحساب</label>
        <select class="pr-method" style="${selStyle}">
          ${Object.keys(METHODS).map(k => `<option value="${k}"${LOC.method === k ? ' selected' : ''}>${esc(METHODS[k].name)}</option>`).join('')}
        </select>
        <label class="rd2-note">مذهب العصر</label>
        <select class="pr-asr" style="${selStyle}">
          <option value="1"${LOC.asr === 1 ? ' selected' : ''}>شافعي (المثل)</option>
          <option value="2"${LOC.asr === 2 ? ' selected' : ''}>حنفي (المثلان)</option>
        </select>
        <div class="rd2-row"><button class="rd2-btn" data-act="locgps" type="button">حدّد موقعي بـ GPS</button>
        <span class="rd2-note" id="locMsg"></span></div>
      </div>`;
  }
  function paintChip() {
    const n = nextPrayer();
    const a = $('#prayName'), b = $('#prayTime');
    const name = n.ar + (n.tomorrow ? ' (بكرة)' : '');
    if (a && a.textContent !== name) a.textContent = name;
    if (b && b.textContent !== hm(n.h)) b.textContent = hm(n.h);
    return n;
  }
  function paintPray() {
    const body = $('#prayBody');
    if (!body) return;
    const n = paintChip();
    const title = document.querySelector('#praySheet .sheet-title');
    if (title) title.textContent = 'مواقيت الصلاة · ' + n.place;
    body.innerHTML = `<div class="rd2-card">
        <div class="rd2-h">الصلاة التالية: ${esc(n.ar)}${n.tomorrow ? ' (بكرة)' : ''} · ${hm(n.h)}</div>
        <div class="rd2-s">باقي عليها <b id="prCount" style="direction:ltr;display:inline-block">${cdTxt(n.at - Date.now())}</b> · ${esc(n.place)} · ${esc(METHODS[LOC.method].name)} · عصر ${LOC.asr === 2 ? 'حنفي' : 'شافعي'}</div>
        ${PRAYERS.map(([k, ar]) => `<div class="pray-row${k === n.k && !n.tomorrow ? ' on' : ''}"><span class="pr-n">${ar}</span><span class="pr-t">${hm(n.times[k])}</span></div>`).join('')}
        <div class="rd2-foot">مواقيت النهاردة في ${esc(n.place)}، بتتحسب على الجهاز من غير نت.</div>
      </div>` + locControls();
  }
  /* عدّاد حي + تحديث الشارة (بيغطي على حساب extras.js القديم اللي كان بيعرض فجر اليوم بعد العشاء) */
  setInterval(() => {
    const n = paintChip();
    const el = $('#prCount');
    if (el) {
      if (n.at - Date.now() <= 0) paintPray();
      else el.textContent = cdTxt(n.at - Date.now());
    }
  }, 1000);

  /* ---------------- القبلة ---------------- */
  const KA = { lat: 21.422487, lng: 39.826206 };
  const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
  function bearing(lat, lng) {
    const φ1 = rad(lat), φ2 = rad(KA.lat), Δλ = rad(KA.lng - lng);
    const y = Math.sin(Δλ) * Math.cos(φ2);
    const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
    return (deg(Math.atan2(y, x)) + 360) % 360;
  }

  function paintQibla() {
    const b = $('#qibBody');
    if (!b) return;
    const c = locCoords();
    const lat = c.lat, lng = c.lng;
    const brg = Math.round(bearing(lat, lng));
    b.innerHTML = `<div class="rd2-card">
        <div class="rd2-h">اتجاه القبلة</div>
        <div class="rd2-s">محسوبة من ${esc(c.name)}${LOC.type === 'gps' ? '' : ' (الموقع المختار للمواقيت)'}</div>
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
          <button class="rd2-btn" data-act="locgps" type="button">حدّد موقعي</button>
          <span class="rd2-note">${lat.toFixed(3)}, ${lng.toFixed(3)}</span>
        </div>
        <div class="rd2-foot">لو بتستخدم البوصلة: وجّه أعلى الشاشة ناحية الشمال، والسهم بيشاور على الكعبة.</div>
      </div>` + locControls();
  }
  function refreshLocViews() { paintChip(); if ($('#prCount')) paintPray(); if ($('#qibBody') && $('#qibBody').innerHTML) paintQibla(); }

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
    paintQibla(); /* بالموقع المختار المحفوظ، من غير GPS تلقائي يلغي اختيار المدينة */
    A.openSheet('qibSheet');
  }
  function openPray() {
    paintPray();
    A.openSheet('praySheet');
  }
  function openGuide() {
    if (window.AYHub) window.AYHub.hideHome();
    paintGuide('wudu');
    A.openSheet('gidSheet');
  }

  /* زرار المواقيت: نلتقطه قبل معالج extras.js القديم (جدة ثابتة) ونعرض حسابنا بالموقع المختار */
  document.addEventListener('click', e => {
    if (e.target.closest && e.target.closest('#btnPray')) { e.stopPropagation(); openPray(); }
  }, true);
  document.addEventListener('change', e => {
    const t = e.target;
    if (!t.classList) return;
    if (t.classList.contains('pr-city')) {
      if (t.value === 'gps') {
        locGps(ok => { refreshLocViews(); if (!ok) { const m = $('#locMsg'); if (m) m.textContent = 'الموقع مش متاح، فضلنا على ' + locCoords().name + '.'; } });
      } else { LOC.type = 'city'; LOC.city = t.value; saveLoc(); refreshLocViews(); }
    } else if (t.classList.contains('pr-method')) { LOC.method = t.value; saveLoc(); refreshLocViews(); }
    else if (t.classList.contains('pr-asr')) { LOC.asr = t.value === '2' ? 2 : 1; saveLoc(); refreshLocViews(); }
  });
  document.addEventListener('click', e => {
    const st = e.target.closest('[data-st]');
    if (st) { playStation(st.dataset.st); return; }
    const gt = e.target.closest('[data-gt]');
    if (gt) { paintGuide(gt.dataset.gt); return; }
    const qa = e.target.closest('[data-act]');
    if (qa && qa.dataset.act === 'locgps') {
      locGps(ok => {
        refreshLocViews();
        if (!ok) { const m = $('#locMsg'); if (m) m.textContent = 'الموقع مش متاح، فضلنا على ' + locCoords().name + '.'; }
      });
      return;
    }
    if (e.target.closest('#radClose') || e.target.closest('#qibClose') || e.target.closest('#gidClose')) {
      RA.pause(); playing = ''; A.closeSheet();
    }
  });
  paintChip();

  window.AYIB = { openRadio, openQibla, openGuide, openPray, stations: STATIONS, bearing,
    prayer: { next: nextPrayer, times: prayTimes, cities: CITIES, methods: METHODS, loc: () => Object.assign({}, LOC), coords: locCoords, hm },
    radioState: () => ({ id: playing, ready: RA.readyState, paused: RA.paused, t: Math.round(RA.currentTime * 10) / 10 }) };
})();

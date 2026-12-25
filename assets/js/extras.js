/* ===== «آية ونور»: مواقيت الصلاة، السبحة، التمرير التلقائي، نقطة التنبيه ===== */
(function () {
  'use strict';
  const A = window.AY;
  if (!A) return;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const { read, write, esc, state } = A;
  const toAr = n => String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[+d]);

  /* ---------- مواقيت الصلاة: جدة، تقويم أم القرى (حساب على الجهاز) ---------- */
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
    const decl = darcsin(dsin(e) * dsin(L));
    return { decl, eqt: q / 15 - RA };
  }
  function prayTimes(date, lat, lng, tz) {
    const jd = julian(date.y, date.m, date.d);
    const midDay = t => fixHour(12 - sunPos(jd + t).eqt);
    const angleTime = (angle, t, ccw) => {
      const decl = sunPos(jd + t).decl;
      const noon = midDay(t);
      const v = (-dsin(angle) - dsin(decl) * dsin(lat)) / (dcos(decl) * dcos(lat));
      const tt = darccos(Math.max(-1, Math.min(1, v))) / 15;
      return noon + (ccw ? -tt : tt);
    };
    const asrTime = (f, t) => {
      const decl = sunPos(jd + t).decl;
      return angleTime(-darccot(f + dtan(Math.abs(lat - decl))), t);
    };
    let t = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, maghrib: 18, isha: 18 };
    for (let i = 0; i < 3; i++) {
      const p = {}; for (const k in t) p[k] = t[k] / 24;
      t = {
        fajr: angleTime(18.5, p.fajr, true),
        sunrise: angleTime(0.833, p.sunrise, true),
        dhuhr: midDay(p.dhuhr),
        asr: asrTime(1, p.asr),
        maghrib: angleTime(0.833, p.maghrib),
        isha: angleTime(0.833, p.isha) + 90 / 60
      };
    }
    const out = {};
    for (const k in t) out[k] = fixHour(t[k] + tz - lng / 15);
    return out;
  }
  const CITY = { lat: 21.4858, lng: 39.1925, tz: 3, name: 'جدة' };
  const PRAYERS = [['fajr', 'الفجر'], ['sunrise', 'الشروق'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];
  const hm = h => { const m = ((Math.round(h * 60) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)) + ':' + String(m % 60).padStart(2, '0'); };
  let T = null;
  function dayTimes() {
    const d = new Date();
    return prayTimes({ y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }, CITY.lat, CITY.lng, CITY.tz);
  }
  function nextPrayer() {
    if (!T) T = dayTimes();
    const now = new Date(), cur = now.getHours() + now.getMinutes() / 60;
    for (const [k, ar] of PRAYERS) { if (k === 'sunrise') continue; if (T[k] > cur) return { k, ar, v: T[k] }; }
    return { k: 'fajr', ar: 'الفجر', v: T.fajr };
  }
  function paintChip() {
    const n = nextPrayer();
    const a = $('#prayName'), b = $('#prayTime');
    if (a) a.textContent = n.ar;
    if (b) b.textContent = hm(n.v);
  }
  function paintPraySheet() {
    if (!T) T = dayTimes();
    const n = nextPrayer();
    const row = (k, ar) => `<div class="pray-row${k === n.k ? ' on' : ''}"><span class="pr-n">${ar}</span><span class="pr-t">${hm(T[k])}</span></div>`;
    const body = $('#prayBody');
    if (body) body.innerHTML = PRAYERS.map(([k, ar]) => row(k, ar)).join('') +
      `<div class="rd-hint">تقويم أم القرى · ${CITY.name} · بيتحسب على الجهاز من غير نت.</div>`;
  }
  const btnPray = $('#btnPray');
  if (btnPray) btnPray.addEventListener('click', () => { paintPraySheet(); A.openSheet('praySheet'); });
  const prayClose = $('#prayClose');
  if (prayClose) prayClose.addEventListener('click', () => A.closeSheet());

  /* ---------- السبحة ---------- */
  const SK = 'mushaf.sabha';
  let SB = Object.assign({ n: 0, t: 33 }, read(SK, {}) || {});
  const saveSB = () => write(SK, SB);
  function paintSabha() {
    const num = $('#sabhaNum');
    if (!num) return;
    num.textContent = toAr(SB.n);
    const tt = $('#sabhaTargetTxt');
    if (tt) tt.textContent = SB.t ? 'من ' + toAr(SB.t) : 'بلا حد';
    $$('#sabhaTargets button').forEach(b => b.classList.toggle('on', parseInt(b.dataset.t, 10) === SB.t));
    const c = $('#sabhaCount');
    if (c) c.classList.toggle('done', !!SB.t && SB.n >= SB.t);
  }
  function bump(k) {
    SB.n += k;
    saveSB();
    paintSabha();
    if (navigator.vibrate) { try { navigator.vibrate(SB.t && SB.n === SB.t ? [50, 40, 70] : 12); } catch (e) {} }
  }
  const sc = $('#sabhaCount');
  if (sc) sc.addEventListener('click', () => bump(1));
  $$('[data-add]').forEach(b => b.addEventListener('click', () => bump(parseInt(b.dataset.add, 10))));
  const sr = $('#sabhaReset');
  if (sr) sr.addEventListener('click', () => { SB.n = 0; saveSB(); paintSabha(); });
  $$('#sabhaTargets button').forEach(b => b.addEventListener('click', () => { SB.t = parseInt(b.dataset.t, 10); saveSB(); paintSabha(); }));
  const sabhaClose = $('#sabhaClose');
  if (sabhaClose) sabhaClose.addEventListener('click', () => A.closeSheet());
  const tabbar = $('#tabbar');
  if (tabbar) tabbar.addEventListener('click', e => {
    const b = e.target.closest('[data-nav="sabha"]');
    if (!b) return;
    paintSabha();
    A.openSheet('sabhaSheet');
  });

  /* ---------- التمرير التلقائي ---------- */
  const AK = 'mushaf.auto';
  let AU = Object.assign({ on: false, sp: 'mid', sync: true }, read(AK, {}) || {});
  const saveA = () => write(AK, AU);
  const SPEED = { slow: 10, mid: 24, fast: 48 };
  let raf = 0, last = 0, acc = 0;
  const innerEl = () => A.mushafInner();
  const room = () => { const el = innerEl(); return el ? el.scrollHeight - el.clientHeight : 0; };
  function paintAuto() {
    const b = $('#abToggle');
    if (b) { b.classList.toggle('on', !!AU.on); b.setAttribute('aria-pressed', AU.on ? 'true' : 'false'); }
    $$('#abSpeed button').forEach(x => x.classList.toggle('on', x.dataset.sp === AU.sp));
    const s = $('#abSync');
    if (s) { s.classList.toggle('on', !!AU.sync); s.setAttribute('aria-pressed', AU.sync ? 'true' : 'false'); }
  }
  function stopAuto() {
    AU.on = false;
    saveA();
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    paintAuto();
  }
  function tick(ts) {
    if (!AU.on) return;
    const dt = Math.min(0.3, (ts - last) / 1000);
    last = ts;
    const el = innerEl();
    const max = el ? el.scrollHeight - el.clientHeight : 0;
    if (max <= 4) { stopAuto(); return; }
    const ra = $('#readerAudio');
    const talking = AU.sync && ra && !ra.paused;
    if (!talking) {
      acc += SPEED[AU.sp] * dt;
      if (acc >= 1) { const step = Math.floor(acc); acc -= step; el.scrollTop = Math.min(max, el.scrollTop + step); }
    }
    if (el.scrollTop >= max - 2) { stopAuto(); return; }
    raf = requestAnimationFrame(tick);
  }
  function startAuto() {
    if (room() <= 4 && window.AYReader && window.AYReader.setZoom) window.AYReader.setZoom(Math.max(130, parseInt(state.zoom, 10) || 100));
    AU.on = true;
    saveA();
    paintAuto();
    last = performance.now();
    acc = 0;
    raf = requestAnimationFrame(tick);
  }
  const abT = $('#abToggle');
  if (abT) abT.addEventListener('click', () => { AU.on ? stopAuto() : startAuto(); });
  $$('#abSpeed button').forEach(b => b.addEventListener('click', () => { AU.sp = b.dataset.sp; saveA(); paintAuto(); }));
  const abS = $('#abSync');
  if (abS) abS.addEventListener('click', () => { AU.sync = !AU.sync; saveA(); paintAuto(); });
  const stageEl = $('#stage');
  if (stageEl) ['touchstart', 'pointerdown', 'wheel'].forEach(ev => stageEl.addEventListener(ev, () => { if (AU.on) stopAuto(); }, { passive: true }));

  /* ---------- إخفاء الآيات (وضع الحفظ) ---------- */
  const HK = 'mushaf.hide';
  let HIDE = read(HK, false) === true;
  function paintHide() {
    document.documentElement.dataset.hide = HIDE ? 'on' : 'off';
    const b = $('#abHide');
    if (b) { b.classList.toggle('on', HIDE); b.setAttribute('aria-pressed', HIDE ? 'true' : 'false'); }
  }
  const abH = $('#abHide');
  if (abH) abH.addEventListener('click', () => { HIDE = !HIDE; write(HK, HIDE); paintHide(); });
  paintHide();

  /* ---------- إظهار كلمة كلمة بالسهم ---------- */
  const WK = 'mushaf.word';
  let WORD = read(WK, false) === true;
  function paintWord() {
    document.documentElement.dataset.word = WORD ? 'on' : 'off';
    const b = $('#abWord');
    if (b) { b.classList.toggle('on', WORD); b.setAttribute('aria-pressed', WORD ? 'true' : 'false'); }
  }
  function ayahKeysOnPage() {
    const out = [];
    document.querySelectorAll('#mushafInner [data-v]').forEach(el => { if (out[out.length - 1] !== el.dataset.v) out.push(el.dataset.v); });
    return out;
  }
  function currentKey() {
    const hl = document.querySelector('#mushafInner [data-v].hl');
    if (hl) return hl.dataset.v;
    const ks = ayahKeysOnPage();
    return ks.length ? ks[0] : null;
  }
  function wordsOf(k) {
    return Array.from(document.querySelectorAll('#mushafInner [data-v="' + k + '"]'));
  }
  function revealWord() {
    if (!HIDE) { HIDE = true; write(HK, true); paintHide(); }
    WORD = true; write(WK, true); paintWord();
    let k = currentKey();
    if (!k) return;
    let ws = wordsOf(k);
    let next = ws.find(w => !w.classList.contains('hl-w'));
    if (!next) {
      const ks = ayahKeysOnPage();
      const i = ks.indexOf(k);
      if (i >= 0 && i < ks.length - 1) { k = ks[i + 1]; ws = wordsOf(k); next = ws[0]; }
    }
    if (next) {
      next.classList.add('hl-w');
      try { next.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
    }
  }
  const abW = $('#abWord');
  if (abW) abW.addEventListener('click', revealWord);
  paintWord();

  /* ---------- نقطة التنبيه على الجرس ---------- */
  const NSEEN = 'mushaf.notifSeen';
  function notifCount() {
    const m1 = read(A.LS.marks, {}), m2 = read(A.LS.mem, {}), m3 = read(A.LS.pmarks, {});
    return Object.keys(m1).length + Object.keys(m2).length + Object.keys(m3).length;
  }
  function paintDot() {
    const dot = $('#notifDot');
    if (!dot) return;
    const seen = read(NSEEN, 0) || 0;
    dot.hidden = !(notifCount() > seen);
  }
  const origNotifs = A.openNotifs;
  A.openNotifs = function () { write(NSEEN, notifCount()); paintDot(); if (origNotifs) origNotifs(); };

  /* ---------- إقلاع ---------- */
  paintChip(); paintSabha(); paintAuto(); paintDot();
  setTimeout(() => { T = null; paintChip(); }, 2500);
  setInterval(() => { T = null; paintChip(); }, 10 * 60 * 1000);
})();

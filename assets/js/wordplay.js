/* ===== تحديد كلمة أو آية وسماع تلاوتها =====
   توقيتات كل كلمة من بيانات quran-align (github.com/cpfair/quran-align — CC BY 4.0)
   الصوت: everyayah.com — نفس ملف الآية اللي التطبيق بيشغّله، فالكلمة بتتقطع من نفس التلاوة. */
(function () {
  'use strict';

  /* القراء اللي عندهم توقيتات كلمة بكلمة (بمجلدات everyayah) */
  var COVERED = { husary: 1, minshawy: 1, abdulbasit: 1, alafasy: 1, shaatree: 1, shuraym: 1, minshawy2: 1, abdulbasit2: 1, muallim: 1 };
  var DB = {}, PENDING = {}, raf = 0, cur = null;

  function recId() {
    try {
      var v = JSON.parse(localStorage.getItem('mushaf.reciter'));
      if (v && window.REC.get(v).id) return window.REC.get(v).id;
    } catch (e) {}
    return 'husary';
  }
  function covered(id) { return !!COVERED[id || recId()]; }
  function au() { return document.getElementById('audio'); }
  function sOf(k) { return parseInt(k.split(':')[0], 10); }
  function aOf(k) { return parseInt(k.split(':')[1], 10); }

  function load(id) {
    id = id || recId();
    if (DB[id]) return Promise.resolve(DB[id]);
    if (!covered(id)) return Promise.resolve(null);
    if (PENDING[id]) return PENDING[id];
    PENDING[id] = fetch('data/wt/' + id + '.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { DB[id] = d; return d; })
      .catch(function () { return null; });
    return PENDING[id];
  }

  function stopLoop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }

  function emit(name, a, b) {
    var f = WP['on' + name];
    if (typeof f === 'function') { try { f(a, b); } catch (e) {} }
  }

  /* تشغيل مقطع من ملف الآية: من start لـ end (ثواني) */
  function playSeg(src, start, end, onTick) {
    var el = au();
    if (!el) return;
    stopLoop();
    cur = { src: src, end: end };
    var began = false;
    var begin = function () {
      if (began || cur.src !== src) return;
      began = true;
      var d = el.duration;
      if (isFinite(d) && d > 0 && end > d - 0.05) cur.end = d - 0.02;
      try { el.currentTime = Math.max(0, start - 0.02); } catch (e) {}
      el.play().catch(function () {});
      loop();
    };
    function loop() {
      stopLoop();
      var step = function () {
        if (!cur || cur.src !== src) return;
        var t = el.currentTime;
        if (onTick) onTick(t);
        if (t >= cur.end || el.paused) {
          if (t >= cur.end) { try { el.pause(); } catch (e) {} }
          emit('Stop'); return;
        }
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }
    if (el.getAttribute('src') !== src) {
      el.setAttribute('src', src);
      try { el.load(); } catch (e) {}
      el.addEventListener('loadedmetadata', begin, { once: true });
      el.addEventListener('canplay', begin, { once: true });
      setTimeout(function () { if (el.readyState >= 1) begin(); }, 1500);
    } else if (el.readyState >= 1) begin();
    else {
      el.addEventListener('loadedmetadata', begin, { once: true });
      el.addEventListener('canplay', begin, { once: true });
    }
  }

  /* تحديد كلمة وسماعها لوحدها */
  function playWord(key, i) {
    var id = recId();
    emit('Select', key, i);
    load(id).then(function (d) {
      var t = d && d[key];
      var n = t ? t.length / 2 : 0;
      if (!t || i < 0 || i >= n) { playAyah(key); return; }
      var start = t[2 * i] / 1000, end = t[2 * i + 1] / 1000;
      if (end <= start) end = start + 0.4;
      var src = window.REC.url(window.REC.dirOf(id), sOf(key), aOf(key));
      playSeg(src, start, end, function () { emit('Progress', key, i); });
    });
  }

  /* تحديد آية كاملة وسماعها، مع تظليل الكلمة اللي بتتقرأ */
  function playAyah(key) {
    var id = recId();
    emit('Select', key, -1);
    var src = window.REC.url(window.REC.dirOf(id), sOf(key), aOf(key));
    load(id).then(function (d) {
      var t = d && d[key];
      if (!t) { playSeg(src, 0, 1e6, function () {}); return; }
      var n = t.length / 2, start = t[0] / 1000, end = t[2 * n - 1] / 1000;
      playSeg(src, start, end, function (sec) { emit('Progress', key, idxAt(t, sec)); });
    });
  }

  function idxAt(t, sec) {
    var ms = sec * 1000, n = t.length / 2, i = -1;
    for (var k = 0; k < n; k++) { if (ms >= t[2 * k]) i = k; else break; }
    return i;
  }

  /* متابعة الكلمة مع صوت شغّاله التطبيق (زرار استمع) */
  function follow(key) {
    var id = recId();
    load(id).then(function (d) {
      var t = d && d[key];
      if (!t) return;
      stopLoop();
      var el = au();
      cur = { src: el.getAttribute('src'), end: 1e6 };
      var step = function () {
        if (!cur) return;
        emit('Progress', key, idxAt(t, el.currentTime));
        if (el.paused || el.ended) { emit('Stop'); return; }
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });
  }

  function stop() {
    stopLoop(); cur = null;
    var el = au();
    if (el) { try { el.pause(); } catch (e) {} }
    emit('Stop');
  }

  function clearSel() { stop(); emit('Select', null, -1); }

  var WP = window.WP = {
    playWord: playWord, playAyah: playAyah, follow: follow, stop: stop,
    clear: clearSel, load: load, covered: covered, recId: recId,
    has: function (key) { var d = DB[recId()]; return !!(d && d[key]); }
  };
})();

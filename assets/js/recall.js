/* ===== وضع التسميع من صفحة المصحف =====
   دوسة على الصفحة: كل الآيات تختفي، والميكروفون يشتغل، والكلمات تظهر واحدة ورا التانية مع قراءتك.
   دوسة تانية ترجّع الصفحة زي ما كانت. */
(function () {
  'use strict';
  var R = { on: false, ptr: -1, words: [], stream: null, sr: null, asr: false, bar: null, msg: null, done: false };

  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  function norm(w) {
    return String(w || '')
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[^\u0621-\u064A]/g, '');
  }
  function lev(a, b) {
    var m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    var prev = [], i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      var cur = [i];
      for (j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }
  function matchStrict(said, exp) {
    if (!said || !exp) return false;
    return said === exp || lev(said, exp) <= 1;
  }
  function match(said, exp) {
    if (!said || !exp) return false;
    if (said === exp) return true;
    if (lev(said, exp) <= 2) return true;
    var sh = Math.min(said.length, exp.length);
    return sh >= 3 && (said.indexOf(exp) === 0 || exp.indexOf(said) === 0);
  }

  function paint() {
    for (var i = 0; i <= R.ptr && i < R.words.length; i++) R.words[i].el.classList.add('shown');
    R.words.forEach(function (w, i) { w.el.classList.toggle('cur', i === R.ptr); });
    var cur = R.words[R.ptr];
    if (cur && cur.el.scrollIntoView) {
      var b = cur.el.getBoundingClientRect();
      if (b.top < 60 || b.bottom > window.innerHeight - 90) cur.el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }

  function said(text) {
    if (!R.on || R.done) return;
    var toks = String(text || '').split(/\s+/).map(norm).filter(Boolean);
    for (var t = 0; t < toks.length; t++) {
      var from = R.ptr + 1;
      var wide = (R.ptr < 0 || R.miss >= 3) ? 40 : 4;
      var to = Math.min(R.words.length - 1, from + wide), hit = -1;
      for (var i = from; i <= to; i++) {
        var ok = wide > 4 ? matchStrict(toks[t], R.words[i].norm) : match(toks[t], R.words[i].norm);
        if (ok) { hit = i; break; }
      }
      if (hit >= 0) { R.ptr = hit; R.miss = 0; paint(); }
      else R.miss = (R.miss || 0) + 1;
    }
    if (R.ptr >= R.words.length - 1) {
      R.done = true;
      if (R.msg) R.msg.textContent = 'خلصت الصفحة · دوس في أي حاجة ترجّع المصحف';
    } else if (R.msg) {
      R.msg.textContent = 'بتسمّع · ' + ar(R.ptr + 1) + ' من ' + ar(R.words.length);
    }
  }

  function useWebSpeech() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return false;
    try {
      var sr = new SR();
      sr.lang = 'ar-SA';
      sr.continuous = true;
      sr.interimResults = true;
      sr.onresult = function (e) {
        var txt = '';
        for (var i = e.resultIndex; i < e.results.length; i++) txt += e.results[i][0].transcript + ' ';
        said(txt);
      };
      sr.onerror = function () {
        R.srErr = (R.srErr || 0) + 1;
        if (R.srErr >= 3) { try { sr.onend = null; sr.stop(); } catch (err) {} R.sr = null; useLocalAsr(); }
      };
      sr.onend = function () { if (R.on && !R.done && R.sr) { try { sr.start(); } catch (err) {} } };
      sr.start();
      R.sr = sr;
      if (R.msg) R.msg.textContent = 'ابدأ اقرأ…';
      return true;
    } catch (e) { return false; }
  }

  function useLocalAsr() {
    if (!window.AYASR || !navigator.mediaDevices) { if (R.msg) R.msg.textContent = 'محتاج إذن الميكروفون'; return; }
    if (R.msg) R.msg.textContent = 'بنجهز محرك التعرف…';
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(function (s) {
      if (!R.on) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      R.stream = s; R.asr = true;
      window.AYASR.start(s, said, function (status) {
        if (R.msg) R.msg.textContent = status === 'loading' ? 'بنجهز محرك التعرف…' : (status === 'ready' ? 'ابدأ اقرأ…' : '');
      });
    }).catch(function () { if (R.msg) R.msg.textContent = 'محتاج إذن الميكروفون'; });
  }

  function startAsr() {
    var st = window.AYASR && window.AYASR.state ? window.AYASR.state() : null;
    /* المحرك المحلي لو كان محمّل خلاص (من تاب التسميع)، وإلا تعرف كروم فورًا والمحلي يتحمّل في الخلفية */
    if (st && st.status === 'ready') {
      if (R.msg) R.msg.textContent = 'بنجهز الميكروفون…';
      navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(function (s) {
        if (!R.on) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
        R.stream = s;
        R.asr = true;
        window.AYASR.start(s, said, function (status) {
          if (R.msg) R.msg.textContent = status === 'loading' ? 'بنجهز محرك التعرف…' : (status === 'ready' ? 'ابدأ اقرأ…' : '');
        });
      }).catch(function () { if (!useWebSpeech() && R.msg) R.msg.textContent = 'محتاج إذن الميكروفون'; });
      return;
    }
    if (!useWebSpeech() && window.AYASR) {
      if (R.msg) R.msg.textContent = 'بنجهز محرك التعرف…';
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
        if (!R.on) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
        R.stream = s; R.asr = true;
        window.AYASR.start(s, said, function (status) {
          if (R.msg) R.msg.textContent = status === 'loading' ? 'بنجهز محرك التعرف…' : (status === 'ready' ? 'ابدأ اقرأ…' : '');
        });
      }).catch(function () { if (R.msg) R.msg.textContent = 'محتاج إذن الميكروفون'; });
    } else if (window.AYASR && window.AYASR.load) {
      window.AYASR.load(function () {});   /* تسخين للمرة الجاية */
    }
  }

  function start() {
    if (R.on) return;
    var els = Array.prototype.slice.call(document.querySelectorAll('#mushafInner .wd'));
    if (!els.length) return;
    R.words = els.map(function (el) { return { el: el, norm: norm(el.textContent) }; });
    R.ptr = -1; R.miss = 0; R.done = false; R.on = true;
    if (window.AY && window.AY.setClean) { try { window.AY.setClean(false); } catch (e) {} }
    document.documentElement.dataset.recall = 'on';
    if (!R.bar) {
      R.bar = document.createElement('div');
      R.bar.className = 'rcl-bar';
      R.bar.innerHTML = '<span class="rcl-dot"></span><span id="rclMsg">ابدأ اقرأ…</span><i>·</i><b>اضغط للرجوع</b>';
      document.body.appendChild(R.bar);
      R.msg = R.bar.querySelector('#rclMsg');
    }
    R.bar.classList.add('on');
    startAsr();
  }

  function stop() {
    if (!R.on) return;
    R.on = false;
    document.documentElement.dataset.recall = 'off';
    if (R.sr) { try { R.sr.onend = null; R.sr.stop(); } catch (e) {} R.sr = null; }
    if (R.asr && window.AYASR) { try { window.AYASR.stop(); } catch (e) {} }
    if (R.stream) { try { R.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} R.stream = null; }
    R.asr = false;
    R.words.forEach(function (w) { w.el.classList.remove('shown', 'cur'); });
    R.words = []; R.ptr = -1;
    if (R.bar) R.bar.classList.remove('on');
  }

  window.RCL = { start: start, stop: stop, on: function () { return R.on; }, _say: function (t) { said(t); } };
})();

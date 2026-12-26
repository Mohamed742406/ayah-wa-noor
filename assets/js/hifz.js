/* ===== «آية ونور»: قسم الحفظ (ورد، تكرار، وصل، فراغات، تسميع) ===== */
(function () {
  'use strict';
  const A = window.AY;
  if (!A) return;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const { read, write, esc, state } = A;
  const toAr = n => String(n); // أرقام إنجليزية فقط
  const KEY = 'mushaf.hifz';
  const H = Object.assign({ s: 1, from: 1, to: 7, items: {} }, read(KEY, {}) || {});
  const save = () => write(KEY, H);
  const DAY = 86400000;
  const dayNum = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); };
  const IVL = [1, 3, 7, 14, 30, 30];

  let AY = null;
  async function ayat() {
    if (AY) return AY;
    try {
      const arr = await (await fetch('data/ayat.json')).json();
      AY = new Map();
      arr.forEach(([s, a, p, t]) => AY.set(s + ':' + a, { s, a, p, t }));
    } catch (e) { AY = new Map(); }
    return AY;
  }
  const atxt = k => (AY && AY.get(k) ? AY.get(k).t : '');
  const sname = s => (state.meta && state.meta.surahs[s - 1] ? state.meta.surahs[s - 1].short : '');
  const keys = () => { const o = []; for (let a = H.from; a <= H.to; a++) o.push(H.s + ':' + a); return o; };
  const itemOf = k => H.items[k] || null;
  const stateOf = it => !it ? 'new' : (it.r < 1 ? 'new' : (it.r < 3 ? 'rev' : 'ok'));
  const due = () => { const d = dayNum(); return keys().filter(k => { const it = H.items[k]; return it && it.d <= d; }); };
  function counts() {
    let n = 0, r = 0, ok = 0;
    keys().forEach(k => { const s = stateOf(itemOf(k)); if (s === 'ok') ok++; else if (s === 'rev') r++; else n++; });
    return { n, r, ok, total: keys().length };
  }
  function mark(k, ok) {
    const it = H.items[k] || { r: 0, d: dayNum() };
    if (ok) { it.r = Math.min(6, (it.r || 0) + 1); it.d = dayNum() + IVL[Math.min(it.r, IVL.length - 1)]; }
    else { it.r = Math.max(0, (it.r || 0) - 1); it.d = dayNum(); }
    it.l = dayNum();
    H.items[k] = it;
    save();
  }

  /* ---------- الصوت ---------- */
  const DIR = () => (window.REC ? window.REC.dirOf((A.read && A.read(A.LS.reciter, 'husary')) || 'husary') : 'Husary_128kbps');
  const pad3 = n => String(n).padStart(3, '0');
  const AU = new Audio();
  AU.preload = 'auto';
  let AULeft = 0, AUOnEnd = null;
  AU.addEventListener('ended', () => {
    if (AULeft > 1) { AULeft--; AU.currentTime = 0; AU.play().catch(() => {}); return; }
    AULeft = 0;
    if (AUOnEnd) { const f = AUOnEnd; AUOnEnd = null; f(); }
  });
  function playKey(k, times, onEnd) {
    const [s, a] = k.split(':').map(Number);
    const ra = $('#readerAudio'); if (ra) ra.pause();
    AULeft = times || 1;
    AUOnEnd = onEnd || null;
    AU.src = `https://everyayah.com/data/${DIR()}/${pad3(s)}${pad3(a)}.mp3`;
    AU.play().catch(() => { AULeft = 0; if (AUOnEnd) { const f = AUOnEnd; AUOnEnd = null; f(); } });
  }

  /* ---------- العرض ---------- */
  let view = 'ward';
  let rev = null;       // مراجعة: {list, i}
  let rep = { k: null, n: 5, done: false };
  let join = null;      // {k, opts, picked}
  let blank = null;     // {k, words, blanks, picks, opts}
  let rec = null;       // {k, url, recorder, chunks, state}
  let pgm = null;       // تسميع صفحة: {page, keys, i, all, rec:{...}}
  let loadingPage = false;

  function head(html) { return html; }

  function render() {
    const b = $('#hzBody');
    if (!b) return;
    if (view === 'ward') b.innerHTML = viewWard();
    else if (view === 'due') b.innerHTML = viewDue();
    else if (view === 'pagerec') b.innerHTML = viewPageMem();
    else if (view === 'recite1') b.innerHTML = viewRecite1();
    else if (view === 'repeat') b.innerHTML = viewRepeat();
    else if (view === 'join') b.innerHTML = viewJoin();
    else if (view === 'blank') b.innerHTML = viewBlank();
    else b.innerHTML = pgm ? viewPageMem() : viewReciteEntry();
    $$('#hzTabs button').forEach(x => x.classList.toggle('on', x.dataset.hz === view));
  }

  function viewWard() {
    const c = counts();
    const pct = c.total ? Math.round(c.ok / c.total * 100) : 0;
    if (rev) {
      const k = rev.list[rev.i];
      const s = +k.split(':')[0], a = +k.split(':')[1];
      const it = itemOf(k);
      return `<div class="hz-card">
        <div class="hz-ref">${esc(sname(s))} · الآية ${toAr(a)}</div>
        <div class="hz-ayah">${esc(atxt(k))}</div>
        <div class="hz-row">
          <button class="hz-btn" data-act="play" data-k="${k}" type="button">تلاوة</button>
          <button class="hz-btn" data-act="hideword" data-k="${k}" type="button">كلمة كلمة</button>
        </div>
        <div class="hz-prog"><i style="width:${Math.round((rev.i + 1) / rev.list.length * 100)}%"></i></div>
        <div class="hz-meta">${toAr(rev.i + 1)} من ${toAr(rev.list.length)} · ${it ? toAr(it.r) + ' مراجعة' : 'جديد'}</div>
        <div class="hz-row">
          <button class="hz-ok" data-act="good" type="button">حفظتها</button>
          <button class="hz-again" data-act="again" type="button">أعيدها</button>
        </div>
        <button class="hz-link" data-act="openmushaf" data-k="${k}" type="button">افتحها في المصحف</button>
      </div>`;
    }
    return `<div class="hz-card">
        <div class="hz-h">ورد الحفظ</div>
        <div class="hz-seg">
          <select id="hzSurah">${state.meta.surahs.map(s => `<option value="${s.n}"${s.n === H.s ? ' selected' : ''}>${s.n}. ${esc(s.short)}</option>`).join('')}</select>
          <input id="hzFrom" type="number" min="1" value="${H.from}" aria-label="من آية">
          <input id="hzTo" type="number" min="1" value="${H.to}" aria-label="إلى آية">
          <button class="hz-btn gold" data-act="saverange" type="button">حفظ الورد</button>
        </div>
        <div class="hz-bars">
          <div class="hz-bar"><span class="n"></span><b>${toAr(c.n)}</b><i>جديد</i></div>
          <div class="hz-bar"><span class="r"></span><b>${toAr(c.r)}</b><i>مراجعة</i></div>
          <div class="hz-bar"><span class="o"></span><b>${toAr(c.ok)}</b><i>متقن</i></div>
        </div>
        <div class="hz-prog"><i style="width:${pct}%"></i></div>
        <div class="hz-meta">${toAr(c.ok)} من ${toAr(c.total)} متقن · ${toAr(due().length)} للمراجعة النهاردة</div>
        <div class="hz-row">
          <button class="hz-ok" data-act="review" type="button">مراجعة النهاردة</button>
          <button class="hz-again" data-act="reviewall" type="button">كل الورد</button>
        </div>
      </div>
      <div class="hz-hint">نظام المراجعة: الآية ترجع بعد يوم، ثم يومين، ثم 4، 8، 16، 32 يوم. لما تثبت 3 مراجعات تتحول «متقن».</div>`;
  }

  function pickKeys() { return keys().filter(k => atxt(k)); }

  function viewRepeat() {
    const ks = pickKeys();
    const k = rep.k || ks[0] || '1:1';
    return `<div class="hz-card">
      <div class="hz-h">تكرار الحفظ</div>
      <div class="hz-seg">
        <select id="hzRepAyah">${ks.map(x => `<option value="${x}"${x === k ? ' selected' : ''}>${esc(sname(+x.split(':')[0]))} · ${toAr(+x.split(':')[1])}</option>`).join('')}</select>
      </div>
      <div class="hz-ayah small">${esc(atxt(k))}</div>
      <div class="hz-chips" id="hzRepN">
        ${[5, 10, 20].map(n => `<button data-n="${n}" class="${rep.n === n ? 'on' : ''}" type="button">${toAr(n)} مرات</button>`).join('')}
      </div>
      <div class="hz-row">
        <button class="hz-ok" data-act="repplay" type="button">شغّل التكرار</button>
        <button class="hz-again" data-act="rephide" type="button">اختبرها من الذاكرة</button>
      </div>
      <div class="hz-meta" id="hzRepInfo">${rep.done ? 'خلص التكرار، جرب تقولها لوحدك.' : 'التلاوة بصوت الشيخ الحصري، والتكرار قبل الإخفاء.'}</div>
    </div>`;
  }

  function viewJoin() {
    if (!join) return `<div class="hz-card"><div class="hz-h">وصل الآيات</div>
      <div class="hz-meta">اختبر حفظك: نشوف أول آية، واختار اللي بعدها.</div>
      <button class="hz-ok" data-act="joinnew" type="button">ابدأ الاختبار</button></div>`;
    const [s, a] = join.base.split(':').map(Number);
    const opts = join.opts.map(k => {
      const cls = join.picked ? (k === join.k ? 'ok' : (k === join.picked ? 'bad' : '')) : '';
      return `<button class="hz-opt ${cls}" data-opt="${k}" type="button">${esc(atxt(k))}</button>`;
    }).join('');
    return `<div class="hz-card">
      <div class="hz-ref">${esc(sname(s))} · الآية ${toAr(a)}</div>
      <div class="hz-ayah">${esc(atxt(join.base))}</div>
      <div class="hz-q">إيه الآية اللي بعدها؟</div>
      <div class="hz-opts">${opts}</div>
      ${join.picked ? `<div class="hz-res ${join.picked === join.k ? 'ok' : 'bad'}">${join.picked === join.k ? 'صح، كمل كده' : 'الآية الصح: ' + esc(atxt(join.k))}</div>` : ''}
      <div class="hz-row">
        <button class="hz-ok" data-act="joinnew" type="button">سؤال تاني</button>
        <button class="hz-again" data-act="joinplay" type="button">اسمع التلاوة</button>
      </div>
    </div>`;
  }

  function viewBlank() {
    if (!blank) return `<div class="hz-card"><div class="hz-h">ملء الفراغات</div>
      <div class="hz-meta">كلمات ناقصة تختارها من القايمة.</div>
      <button class="hz-ok" data-act="blanknew" type="button">ابدأ</button></div>`;
    const parts = blank.pieces.map((p, i) => p.blank
      ? `<span class="hz-gap${p.filled ? ' filled' : ''}">${p.filled ? esc(p.filled) : '…'}</span>` : esc(p.text)).join(' ');
    const opts = blank.opts.map(w => {
      const used = blank.pieces.some(p => p.blank && p.filled === w);
      return `<button class="hz-word${used ? ' used' : ''}" data-w="${esc(w)}" type="button">${esc(w)}</button>`;
    }).join('');
    const doneAll = blank.pieces.every(p => !p.blank || p.filled);
    return `<div class="hz-card">
      <div class="hz-ref">${esc(sname(+blank.k.split(':')[0]))} · الآية ${toAr(+blank.k.split(':')[1])}</div>
      <div class="hz-ayah">${parts}</div>
      <div class="hz-words">${opts}</div>
      ${doneAll ? `<div class="hz-res ${blank.correct ? 'ok' : 'bad'}">${blank.correct ? 'تمام، الآية كاملة صح' : 'فيه كلمة غلط، جرب تاني'}</div>` : ''}
      <div class="hz-row">
        <button class="hz-ok" data-act="blankcheck" type="button">تحقق</button>
        <button class="hz-again" data-act="blanknew" type="button">آية تانية</button>
      </div>
    </div>`;
  }

  function viewReciteEntry() {
    return `<div class="hz-card hz-big">
      <div class="hz-h">تسميع الصفحة</div>
      <div class="hz-big-ttl">اقرأ الصفحة من حفظك والصفحة مخفية</div>
      <div class="hz-big-sub">بتفتح على صفحة ${toAr(state.page || 1)} اللي انت واقف عليها في المصحف. كل ما تخلص آية دوس الزرار فتظهر آية واحدة بس، ولما تخلص الصفحة كلها تظهر كاملة. التسجيل بيبدأ معاك من الأول وتقدر تسمعه في الآخر وتقارنه بتلاوة الشيخ.</div>
      <button class="hz-bigbtn" data-act="pagestart" type="button"${loadingPage ? ' disabled' : ''}>${loadingPage ? 'بيفتح الصفحة…' : 'ابدأ التسميع'}</button>
      <button class="hz-link" data-act="recite1" type="button">أو تسميع آية واحدة بس</button>
    </div>`;
  }

  function viewRecite1() {
    const ks = pickKeys();
    const k = (rec && rec.k) || ks[0] || '1:1';
    const st = rec ? rec.state : 'idle';
    return `<div class="hz-card">
      <div class="hz-h">تسميع بصوتك</div>
      <div class="hz-seg"><select id="hzRecAyah">${ks.map(x => `<option value="${x}"${x === k ? ' selected' : ''}>${esc(sname(+x.split(':')[0]))} · ${toAr(+x.split(':')[1])}</option>`).join('')}</select></div>
      <div class="hz-ayah small">${esc(atxt(k))}</div>
      <div class="hz-row">
        <button class="hz-btn" data-act="recplay" type="button">تلاوة القارئ</button>
        <button class="hz-ok" data-act="recstart" type="button">${st === 'rec' ? 'بيتسجل… إيقاف' : 'سجّل صوتك'}</button>
      </div>
      ${rec && rec.url ? `<audio id="hzRecAudio" controls src="${rec.url}" style="width:100%;margin-top:10px"></audio>` : ''}
      <button class="hz-link" data-act="pagestart" type="button">تسميع الصفحة كاملة بدل آية واحدة</button>
      <div class="hz-meta">${st === 'rec' ? 'بيتسجل دلوقتي، اقفل وانت خلصت.' : (rec && rec.url ? 'اسمع تسجيلك وقارنه بتلاوة القارئ.' : 'اسمع القارئ الأول، بعدين سجّل تسميعك وقارن.')}</div>
    </div>`;
  }

  /* ---------- تسميع صفحة كاملة ---------- */
  function pageKeysOf(d) {
    const out = [];
    (d.L || []).forEach(l => {
      if (l.t !== 'txt') return;
      l.w.forEach(t => { if (!t[2] && out.indexOf(t[0]) < 0) out.push(t[0]); });
    });
    return out;
  }
  async function startPageMem() {
    const page = state.page || 1;
    loadingPage = true; render();
    await A.loadPage(page);
    await new Promise(r => setTimeout(r, 420));
    const keys = pageKeysOf((A.state && A.state.data) || {});
    if (!keys.length) { alert('الصفحة دي مش محمّلة. افتح المصحف على صفحة تانية وجرب.'); return; }
    await ayat();
    loadingPage = false;
    const flat = [], starts = [];
    keys.forEach((k, ai) => {
      starts.push(flat.length);
      atxt(k).split(/\s+/).filter(Boolean).forEach(w => flat.push({ ai, w }));
    });
    pgm = { page, keys, i: -1, all: false, flat, starts, ptr: -1, speech: 'off',
      rec: { state: 'idle', url: null, media: null, chunks: [] } };
    render();
    startPageRec();
  }
  /* ---------- التعرف على الكلام: كشف الكلمة بكلمة ---------- */
  function normWord(w) {
    return String(w || '')
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[^\u0621-\u064A]/g, '');
  }
  function lev(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    let prev = new Array(n + 1);
    for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }
  function wordMatches(said, expected) {
    if (!said || !expected) return false;
    if (said === expected) return true;
    const d = lev(said, expected);
    if (d <= 2) return true;
    const short = Math.min(said.length, expected.length);
    if (short >= 3 && (said.startsWith(expected) || expected.startsWith(said))) return true;
    return false;
  }
  function speechSay(text) {
    if (!pgm) return;
    const toks = String(text || '').split(/\s+/).map(normWord).filter(Boolean);
    if (!toks.length) return;
    let moved = false;
    for (let ti = 0; ti < toks.length; ti++) {
      const tok = toks[ti];
      const near = ti === 0 ? 4 : 3;
      let hit = -1;
      for (let step = 1; step <= near; step++) {
        const idx = pgm.ptr + step;
        if (idx >= pgm.flat.length) break;
        if (wordMatches(tok, normWord(pgm.flat[idx].w))) { hit = idx; break; }
      }
      /* لو أول كلمة في الجملة بعيدة (الكلام سبق المؤشر) ندوّر قدامها شوية بمطابقة أدق */
      if (hit < 0 && ti === 0) {
        const n0 = normWord(tok);
        for (let step = 5; step <= 14; step++) {
          const idx = pgm.ptr + step;
          if (idx >= pgm.flat.length) break;
          const exp = normWord(pgm.flat[idx].w);
          if (n0 === exp || lev(n0, exp) <= 1) { hit = idx; break; }
        }
      }
      if (hit >= 0) { pgm.ptr = hit; moved = true; }
    }
    if (moved) {
      const ai = pgm.flat[pgm.ptr].ai;
      if (ai !== pgm.i) pgm.i = ai;
      render();
    }
  }
  function startSpeech() {
    if (!pgm) return;
    /* المحرك المحلي (موديل قرآن في المتصفح) هو الأساس */
    if (window.AYASR && pgm.rec && pgm.rec.stream) {
      pgm.speech = 'local';
      const lab = () => document.getElementById('hzVad');
      window.AYASR.start(pgm.rec.stream, txt => speechSay(txt), st => {
        const l = lab();
        if (st === 'loading' && l) l.textContent = 'بنجهز محرك التعرف على التلاوة (مرة واحدة، حوالي 60 ميجا)…';
        if (st === 'ready' && l) l.textContent = 'محرك التعرف جاهز، اقرأ براحتك.';
        if (st === 'error') { startWebSpeech(); }
      });
      return;
    }
    startWebSpeech();
  }
  function startWebSpeech() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!pgm) return;
    if (!SR) { pgm.speech = 'unsupported'; return; }
    try {
      const rec = new SR();
      rec.lang = 'ar-SA';
      rec.interimResults = true;
      rec.continuous = true;
      rec.maxAlternatives = 1;
      rec.onresult = ev => {
        let txt = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) txt += ' ' + ev.results[i][0].transcript;
        speechSay(txt);
      };
      rec.onerror = ev => {
        const e = ev && ev.error;
        pgm.speech = (e === 'network' || e === 'service-not-allowed' || e === 'not-allowed') ? 'fallback' : pgm.speech;
        if (pgm.speech === 'fallback') { const l = document.getElementById('hzVad'); if (l) l.textContent = 'التعرف على الكلام مش متاح، بنكشف السكوت بدله.'; }
      };
      rec.onend = () => { if (pgm && pgm.rec.state === 'rec' && pgm.speech === 'on') { try { rec.start(); } catch (e) {} } };
      rec.start();
      pgm.speech = 'on';
      pgm.sr = rec;
    } catch (e) { pgm.speech = 'unsupported'; }
  }
  function stopSpeech() {
    if (!pgm) return;
    try { if (pgm.sr) pgm.sr.onend = null, pgm.sr.stop(); } catch (e) {}
    pgm.sr = null;
  }

  /* كشف الصوت: أول ما يسكت بعد ما قرأ، تظهر الآية اللي بعدها لوحدها */
  const VAD_TH = 0.045;
  const VAD_SIL = 1200;
  function startVad(stream) {
    const r = pgm && pgm.rec;
    if (!r || !stream) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { r.vad = 'unsupported'; return; }
      r.ac = new AC();
      r.an = r.ac.createAnalyser();
      r.an.fftSize = 1024;
      r.srcNode = r.ac.createMediaStreamSource(stream);
      r.srcNode.connect(r.an);
      if (r.ac.state === 'suspended') { try { r.ac.resume(); } catch (e) {} }
      r.lastVoice = 0; r.spoke = false; r.vad = 'on';
      vadTick();
    } catch (e) { r.vad = 'error'; }
  }
  function stopVad() {
    const r = pgm && pgm.rec;
    if (!r) return;
    if (r.vadRaf) { cancelAnimationFrame(r.vadRaf); r.vadRaf = 0; }
    try { if (r.srcNode) r.srcNode.disconnect(); } catch (e) {}
    try { if (r.ac && r.ac.state !== 'closed') r.ac.close(); } catch (e) {}
    r.ac = null; r.an = null; r.srcNode = null; r.vad = 'off';
  }
  function vadTick() {
    const r = pgm && pgm.rec;
    if (!r || r.state !== 'rec' || !r.an) return;
    const buf = new Uint8Array(r.an.fftSize);
    r.an.getByteTimeDomainData(buf);
    let sum = 0;
    for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; }
    const rms = Math.sqrt(sum / buf.length);
    const level = (typeof r.forceRms === 'number') ? r.forceRms : rms;
    const now = Date.now();
    if (level > VAD_TH) {
      r.lastVoice = now;
      if (!r.voiceStart) r.voiceStart = now;
      if (now - r.voiceStart >= 300) r.spoke = true;   /* لازم 300 مللي صوت متصل قبل ما نعتبره بدأ يقرأ */
    } else { r.voiceStart = 0; }
    if (r.spoke && r.lastVoice && (now - r.lastVoice) > VAD_SIL && !pgm.all && pgm.speech !== 'on') {
      r.lastVoice = now;
      pageNextAuto();
    }
    r.rms = Math.round(level * 100) / 100;
    const lab = document.getElementById('hzVad');
    if (lab) {
      lab.textContent = pgm.all ? 'الصفحة ظهرت خلاص.'
        : pgm.speech === 'local' ? (pgm.ptr >= 0 ? 'بيتعرف على كلامك… والكلام بيظهر معاك.' : 'محرك التعرف شغال، ابدأ اقرأ.')
        : pgm.speech === 'on' ? (r.spoke ? 'سامعك… والكلام بيظهر معاك.' : 'مستني تقرأ…')
        : pgm.speech === 'unsupported' ? 'التعرف على الكلام مش متاح على المتصفح ده، بنكشف السكوت بدله.'
        : pgm.speech === 'fallback' ? 'التعرف على الكلام وقف، بنكشف السكوت بدله.'
        : !r.spoke ? 'مستني أول آية تتقرأ…'
        : (level > VAD_TH ? 'سامعك… كمّل.' : 'سكتّ، بجيب الآية اللي بعدها…');
      lab.className = 'hz-vad' + (level > VAD_TH ? ' on' : '');
    }
    r.vadRaf = requestAnimationFrame(vadTick);
  }
  function pageNextAuto() {
    if (!pgm) return;
    pgm.i++;
    if (pgm.i >= pgm.keys.length) { pgm.all = true; pgm.i = pgm.keys.length - 1; stopVad(); stopPageRec(); }
    render();
  }

  function stopPageRec() {
    if (!pgm || !pgm.rec) return;
    const r = pgm.rec;
    stopVad(); stopSpeech();
    try { if (window.AYASR) window.AYASR.stop(); } catch (e) {}
    if (r.media && r.media.state !== 'inactive') { try { r.media.stop(); } catch (e) {} }
    if (r.stream) { try { r.stream.getTracks().forEach(t => t.stop()); } catch (e) {} }
    r.state = 'idle';
  }
  function startPageRec() {
    if (!pgm) return;
    const r = pgm.rec;
    if (!navigator.mediaDevices || !window.MediaRecorder) { r.state = 'unsupported'; render(); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
      const mr = new MediaRecorder(stream);
      r.chunks = [];
      mr.addEventListener('dataavailable', ev => { if (ev.data && ev.data.size) r.chunks.push(ev.data); });
      mr.addEventListener('stop', () => {
        try { stream.getTracks().forEach(t => t.stop()); } catch (e) {}
        if (r.chunks.length) {
          if (r.url) { try { URL.revokeObjectURL(r.url); } catch (e) {} }
          r.url = URL.createObjectURL(new Blob(r.chunks, { type: 'audio/webm' }));
        }
        r.state = 'done';
        render();
      });
      r.media = mr; r.stream = stream; r.state = 'rec';
      mr.start();
      startVad(stream);
      startSpeech();
      render();
    }).catch(err => { r.state = (err && err.name === 'NotAllowedError') ? 'denied' : 'error'; r.err = (err && err.message) || ''; render(); });
  }
  function viewPageMem() {
    if (!pgm) {
      if (loadingPage) return `<div class="hz-card"><div class="hz-h">تسميع الصفحة</div><div class="hz-res">بيفتح صفحة ${toAr(state.page || 1)}…</div></div>`;
      return `<div class="hz-card">
        <div class="hz-h">تسميع صفحة كاملة</div>
        <div class="hz-res">الصفحة اللي انت واقف عليها في المصحف هي اللي هتتسمّع. الصفحة بتختفي، وكل ما تخلص آية تظهر لوحدها، ولما تخلص الصفحة كلها تظهر كاملة.</div>
        <div class="hz-row"><button class="hz-ok" data-act="pagestart" type="button">ابدأ تسميع الصفحة ${toAr(state.page || 1)}</button></div>
      </div>`;
    }
    const total = pgm.keys.length;
    const done = pgm.i + 1;
    const curK = pgm.i >= 0 && pgm.i < total ? pgm.keys[pgm.i] : null;
    const r = pgm.rec;
    const recLine = r.state === 'rec' ? 'بيتسجل دلوقتي… اقرأ براحتك.'
      : r.state === 'denied' ? 'مفيش إذن للميكروفون، التسميع شغال بس مش بيتسجل.'
      : r.state === 'unsupported' ? 'المتصفح ده مش بيسجل صوت.'
      : r.state === 'error' ? 'التسجيل ما اشتغلش: ' + (r.err || 'خطأ في المتصفح')
      : r.url ? 'تسجيلك جاهز، اسمعه وقارنه بالشيخ.' : 'لسه مفيش تسجيل.';
    let body;
    if (pgm.all) {
      body = `<div class="hz-page">${pgm.keys.map(k => `<div class="hz-page-ay"><b>${toAr(+k.split(':')[1])}</b><span>${esc(atxt(k))}</span></div>`).join('')}</div>`;
    } else if (curK) {
      const ai = pgm.i;
      const start = pgm.starts[ai] || 0;
      const words = atxt(curK).split(/\s+/).filter(Boolean);
      const shown = pgm.ptr < start ? 0 : Math.min(words.length, pgm.ptr - start + 1);
      const html = words.map((w, i) => `<span class="tz-w${i < shown ? ' on' : ''}">${esc(w)}</span>`).join(' ');
      body = `<div class="hz-ayah big tz">${html}</div>`;
    } else {
      body = `<div class="hz-hidden">الصفحة مخفية. اقرأ من حفظك، والكلام هيظهر كلمة كلمة مع صوتك.</div>`;
    }
    return `<div class="hz-card">
      <div class="hz-h">تسميع صفحة ${toAr(pgm.page)}</div>
      <div class="hz-prog"><i style="width:${total ? Math.round(done / total * 100) : 0}%"></i></div>
      <div class="hz-vad" id="hzVad">${pgm.all ? 'الصفحة ظهرت خلاص.' : (r.state === 'rec' ? 'مستني أول آية تتقرأ…' : '')}</div>
      <div class="hz-meta">${toAr(Math.max(done, 0))} من ${toAr(total)}${curK ? ' · ' + esc(sname(+curK.split(':')[0])) + ' · الآية ' + toAr(+curK.split(':')[1]) : ''}</div>
      ${body}
      <div class="hz-row">
        <button class="hz-ok" data-act="wordnext" type="button"${pgm.all ? ' disabled' : ''}>عدّي الكلمة</button>
        <button class="hz-btn" data-act="ayahnext" type="button"${pgm.all ? ' disabled' : ''}>عدّي الآية</button>
      </div>
      <div class="hz-row">
        ${curK ? `<button class="hz-btn" data-act="play" data-k="${curK}" type="button">تلاوة الشيخ</button>` : ''}
        <button class="hz-btn" data-act="pageall" type="button">${pgm.all ? 'اخفي الصفحة تاني' : 'ورّيني الصفحة كلها'}</button>
      </div>
      <div class="hz-row">
        <button class="hz-${r.state === 'rec' ? 'again' : 'ok'}" data-act="pagerec" type="button">${r.state === 'rec' ? 'وقّف التسجيل' : (r.url ? 'سجّل تاني' : 'سجّل صوتك')}</button>
      </div>
      ${r.url ? `<audio controls src="${r.url}" style="width:100%;margin-top:8px"></audio>` : ''}
      <div class="hz-meta">${recLine}</div>
      <button class="hz-link" data-act="pageclose" type="button">اقفل وضع التسميع</button>
    </div>`;
  }

  /* ---------- أفعال ---------- */
  async function open() {
    await ayat();
    if (!state.meta) return;
    paintBadge();
    render();
    A.openSheet('hifzSheet');
  }

  function newJoin() {
    const ks = pickKeys();
    if (!ks.length) return;
    const pool = ks.filter(k => { const [s, a] = k.split(':').map(Number); const su = state.meta.surahs[s - 1]; return a < su.ayahs; });
    const base = (pool.length ? pool : ks)[Math.floor(Math.random() * (pool.length ? pool.length : ks.length))];
    const [s, a] = base.split(':').map(Number);
    const right = s + ':' + (a + 1);
    const opts = [right];
    const su = state.meta.surahs[s - 1];
    let guard = 0;
    while (opts.length < 4 && guard++ < 60) {
      let cand;
      if (Math.random() < 0.6) {
        const off = 2 + Math.floor(Math.random() * 6);
        cand = s + ':' + Math.max(1, Math.min(su.ayahs, a + (Math.random() < 0.5 ? off : -off)));
      } else {
        const ss = 1 + Math.floor(Math.random() * 114);
        const aa = 1 + Math.floor(Math.random() * state.meta.surahs[ss - 1].ayahs);
        cand = ss + ':' + aa;
      }
      if (opts.indexOf(cand) === -1 && cand !== base && atxt(cand)) opts.push(cand);
    }
    join = { k: right, opts: opts.sort(() => Math.random() - 0.5), picked: null, base };
    render();
  }

  function newBlank() {
    const ks = pickKeys();
    if (!ks.length) return;
    const k = ks[Math.floor(Math.random() * ks.length)];
    const words = atxt(k).split(' ').filter(Boolean);
    const idx = [];
    let guard = 0;
    while (idx.length < Math.min(3, Math.max(1, Math.floor(words.length / 4))) && guard++ < 40) {
      const i = Math.floor(Math.random() * words.length);
      if (words[i].replace(/[^\u0621-\u064A]/g, '').length > 2 && idx.indexOf(i) === -1) idx.push(i);
    }
    idx.sort((x, y) => x - y);
    const pieces = words.map((w, i) => idx.indexOf(i) !== -1 ? { blank: true, sol: w, filled: null } : { text: w });
    const pool = [];
    for (let g = 0; g < 40 && pool.length < 6; g++) {
      const kk = ks[Math.floor(Math.random() * ks.length)];
      const ws = atxt(kk).split(' ');
      const w = ws[Math.floor(Math.random() * ws.length)];
      if (w && w.replace(/[^\u0621-\u064A]/g, '').length > 2 && pool.indexOf(w) === -1) pool.push(w);
    }
    const opts = idx.map(i => words[i]).concat(pool).sort(() => Math.random() - 0.5);
    blank = { k, pieces, opts, correct: false };
    render();
  }

  async function recStart() {
    if (rec && rec.state === 'rec' && rec.recorder) { rec.recorder.stop(); rec.state = 'done'; return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      recorder.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      recorder.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunks, { type: chunks[0] ? chunks[0].type : 'audio/webm' });
        if (rec && rec.url) URL.revokeObjectURL(rec.url);
        rec.url = URL.createObjectURL(blob);
        rec.state = 'done';
        render();
      };
      rec = { k: ($('#hzRecAyah') || {}).value || (rec ? rec.k : '1:1'), url: rec ? rec.url : null, state: 'rec', recorder };
      recorder.start();
      render();
    } catch (e) {
      const m = $('#hzBody');
      if (m) m.insertAdjacentHTML('afterbegin', '<div class="hz-res bad">محتاج إذن الميكروفون عشان تسجل.</div>');
    }
  }

  /* ---------- مواعيد المراجعة (مستحق النهاردة) ---------- */
  let revDue = false;
  const allDue = () => {
    const d = dayNum();
    return Object.keys(H.items).filter(k => H.items[k] && H.items[k].d <= d)
      .sort((a, b) => H.items[a].d - H.items[b].d);
  };
  const allSoon = (days) => {
    const d = dayNum();
    return Object.keys(H.items).filter(k => H.items[k] && H.items[k].d > d && H.items[k].d <= d + days);
  };
  function addKey(k) {
    if (!H.items[k]) { H.items[k] = { r: 0, d: dayNum() + 1, l: dayNum() }; save(); }
    paintBadge();
  }
  function delKey(k) { if (H.items[k]) { delete H.items[k]; save(); paintBadge(); } }
  function paintBadge() {
    const el = document.getElementById('hzDueBadge');
    if (!el) return;
    const n = allDue().length;
    el.textContent = n ? String(n) : '';
    el.hidden = !n;
  }
  function fmtDay(d) {
    const diff = d - dayNum();
    if (diff <= 0) return 'مستحق النهاردة';
    if (diff === 1) return 'بكرة';
    return 'بعد ' + diff + ' يوم';
  }
  function viewDue() {
    if (revDue && rev && rev.list.length) {
      const k = rev.list[rev.i];
      const s = +k.split(':')[0], a = +k.split(':')[1];
      const it = itemOf(k);
      return `<div class="hz-card">
        <div class="hz-ref">${esc(sname(s))} · الآية ${toAr(a)}</div>
        <div class="hz-ayah">${esc(atxt(k))}</div>
        <div class="hz-row">
          <button class="hz-btn" data-act="play" data-k="${k}" type="button">تلاوة</button>
          <button class="hz-btn" data-act="hideword" data-k="${k}" type="button">كلمة كلمة</button>
        </div>
        <div class="hz-prog"><i style="width:${Math.round((rev.i + 1) / rev.list.length * 100)}%"></i></div>
        <div class="hz-meta">${toAr(rev.i + 1)} من ${toAr(rev.list.length)} · مراجعة ${it ? toAr(Math.min((it.r || 0) + 1, 5)) : '1'} من 5</div>
        <div class="hz-row">
          <button class="hz-ok" data-act="gooddue" type="button">حفظتها</button>
          <button class="hz-again" data-act="againdue" type="button">أعيدها</button>
        </div>
        <button class="hz-link" data-act="openmushaf" data-k="${k}" type="button">افتحها في المصحف</button>
      </div>`;
    }
    const dueL = allDue();
    const soon7 = allSoon(7);
    const rows = dueL.slice(0, 40).map(k => {
      const s = +k.split(':')[0], a = +k.split(':')[1];
      const it = H.items[k];
      return `<div class="hz-due-row">
        <button class="hz-due-main" data-act="openmushaf" data-k="${k}" type="button">
          <b>${esc(sname(s))} · ${toAr(a)}</b>
          <span>${fmtDay(it.d)} · مراجعة ${toAr(Math.min((it.r || 0) + 1, 5))} من 5</span>
        </button>
        <button class="hz-due-b" data-act="play" data-k="${k}" type="button" aria-label="تلاوة">▷</button>
        <button class="hz-due-b ok" data-act="gooddue" data-k="${k}" type="button" aria-label="حفظتها">✓</button>
      </div>`;
    }).join('');
    return `<div class="hz-card">
        <div class="hz-h">مواعيد المراجعة</div>
        <div class="hz-bars">
          <div class="hz-bar"><span class="r"></span><b>${toAr(dueL.length)}</b><i>مستحق النهاردة</i></div>
          <div class="hz-bar"><span class="n"></span><b>${toAr(soon7.length)}</b><i>خلال 7 أيام</i></div>
          <div class="hz-bar"><span class="o"></span><b>${toAr(Object.keys(H.items).length)}</b><i>إجمالي المحفوظ</i></div>
        </div>
        <div class="hz-row">
          <button class="hz-ok" data-act="startdue" type="button"${dueL.length ? '' : ' disabled'}>ابدأ مراجعة المستحق</button>
          <button class="hz-btn" data-act="pagestart" type="button">تسميع الصفحة</button>
        </div>
        <div class="hz-meta">كل آية بتحفظها بتدخل جدول: بكرة، وبعد 3 أيام، وبعد أسبوع، وبعد 14 يوم، وبعد شهر. لو قلت «أعيدها» بترجع النهاردة تاني.</div>
        ${rows ? `<div class="hz-due-list">${rows}</div>` : '<div class="hz-res">مفيش حاجة مستحقة النهاردة. ارجع بكرة أو احفظ آية جديدة من المصحف بزرار «احفظ».</div>'}
      </div>`;
  }

  window.AYHifz = { add: addKey, del: delKey, due: allDue, badge: paintBadge, vad: (v) => { if (pgm && pgm.rec) pgm.rec.forceRms = (v === null ? undefined : v); }, say: (t) => speechSay(t), page: () => pgm };

  /* ---------- الأحداث ---------- */
  const tabs = $('#hzTabs');
  if (tabs) tabs.addEventListener('click', e => {
    const b = e.target.closest('[data-hz]'); if (!b) return;
    view = b.dataset.hz;
    rev = null; revDue = false;
    render();
  });
  const close = $('#hifzClose');
  if (close) close.addEventListener('click', () => A.closeSheet());
  const tab = $('#tabbar');
  if (tab) tab.addEventListener('click', e => { if (e.target.closest('[data-nav="hifz"]')) open(); });

  const body = $('#hzBody');
  if (body) body.addEventListener('change', e => {
    if (e.target.id === 'hzRepAyah') { rep.k = e.target.value; rep.done = false; render(); }
    if (e.target.id === 'hzRecAyah') { if (rec && rec.url) URL.revokeObjectURL(rec.url); rec = { k: e.target.value, url: null, state: 'idle' }; render(); }
  });
  if (body) body.addEventListener('click', async e => {
    const n = e.target.closest('[data-n]');
    if (n && e.target.closest('#hzRepN')) { rep.n = parseInt(n.dataset.n, 10); render(); return; }
    const o = e.target.closest('[data-opt]');
    if (o && join) { join.picked = o.dataset.opt; render(); return; }
    const w = e.target.closest('[data-w]');
    if (w && blank) {
      const next = blank.pieces.find(p => p.blank && !p.filled);
      if (next) { next.filled = w.dataset.w; render(); }
      return;
    }
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act, k = b.dataset.k;
    if (act === 'saverange') {
      const s = parseInt($('#hzSurah').value, 10);
      let f = parseInt($('#hzFrom').value, 10) || 1;
      let t = parseInt($('#hzTo').value, 10) || f;
      const max = state.meta.surahs[s - 1].ayahs;
      f = Math.max(1, Math.min(max, f)); t = Math.max(f, Math.min(max, t));
      H.s = s; H.from = f; H.to = t;
      save(); render(); return;
    }
    if (act === 'review' || act === 'reviewall') {
      await ayat();
      const list = act === 'review' ? due() : pickKeys();
      if (!list.length) { alert('مفيش آيات مستحقة النهاردة. كل الورد متأجل.'); return; }
      rev = { list, i: 0 }; render(); return;
    }
    if (act === 'good') { mark(rev.list[rev.i], true); nextRev(); return; }
    if (act === 'again') { mark(rev.list[rev.i], false); nextRev(); return; }
    if (act === 'gooddue') {
      if (revDue && rev && rev.list.length) { mark(rev.list[rev.i], true); nextRev(); }
      else if (k) { mark(k, true); render(); }
      paintBadge();
      return;
    }
    if (act === 'againdue') {
      if (revDue && rev && rev.list.length) { mark(rev.list[rev.i], false); nextRev(); }
      else if (k) { mark(k, false); render(); }
      paintBadge();
      return;
    }
    if (act === 'startdue') {
      await ayat();
      const list = allDue();
      if (!list.length) { render(); return; }
      rev = { list, i: 0 }; revDue = true; render(); return;
    }
    if (act === 'play') { playKey(k, 1); return; }
    if (act === 'hideword') {
      A.closeSheet();
      const [s, a] = k.split(':').map(Number);
      const pg = (AY.get(k) || {}).p;
      if (pg) await A.loadPage(pg);
      setTimeout(() => {
        const el = document.querySelector('#mushafInner [data-v="' + k + '"]');
        if (el) { el.classList.add('hl'); }
        const hb = document.querySelector('#abHide'); if (hb && document.documentElement.dataset.hide !== 'on') hb.click();
      }, 500);
      return;
    }
    if (act === 'openmushaf') {
      A.closeSheet();
      const pg = (AY.get(k) || {}).p;
      if (pg) { await A.loadPage(pg); setTimeout(() => { A.highlight(k); }, 400); }
      return;
    }
    if (act === 'recite1') { view = 'recite1'; render(); return; }
    if (act === 'pagestart') { view = 'recite'; await startPageMem(); return; }
    if (act === 'wordnext') {
      if (!pgm) return;
      pgm.ptr = Math.min(pgm.flat.length - 1, pgm.ptr + 1);
      if (pgm.ptr >= 0) pgm.i = pgm.flat[pgm.ptr].ai;
      render(); return;
    }
    if (act === 'ayahnext') {
      if (!pgm) return;
      const ai = Math.max(0, pgm.i);
      const nextStart = pgm.starts[ai + 1];
      pgm.ptr = (nextStart == null) ? pgm.flat.length - 1 : nextStart - 1;
      pgm.i = ai;
      if (nextStart == null) { pgm.all = true; stopVad(); stopPageRec(); }
      render(); return;
    }
    if (act === 'pagenext') {
      if (!pgm) return;
      pgm.i++;
      if (pgm.i >= pgm.keys.length) { pgm.all = true; pgm.i = pgm.keys.length - 1; stopPageRec(); }
      render();
      return;
    }
    if (act === 'pageprev') { if (!pgm) return; pgm.all = false; pgm.i = Math.max(-1, pgm.i - 1); render(); return; }
    if (act === 'pageall') { if (!pgm) return; pgm.all = !pgm.all; render(); return; }
    if (act === 'pagerec') {
      if (!pgm) return;
      if (pgm.rec.state === 'rec') stopPageRec(); else startPageRec();
      render(); return;
    }
    if (act === 'pageclose') { stopPageRec(); pgm = null; view = 'recite'; render(); return; }
    if (act === 'repplay') {
      const kk = $('#hzRepAyah') ? $('#hzRepAyah').value : rep.k;
      rep.k = kk; rep.done = false;
      playKey(kk, rep.n, () => { rep.done = true; render(); });
      const inf = $('#hzRepInfo'); if (inf) inf.textContent = 'بيتكرر ' + toAr(rep.n) + ' مرات…';
      return;
    }
    if (act === 'rephide') {
      const kk = ($('#hzRepAyah') || {}).value || rep.k;
      rep.k = kk;
      A.closeSheet();
      const pg = (AY.get(kk) || {}).p;
      if (pg) await A.loadPage(pg);
      setTimeout(() => {
        const el = document.querySelector('#mushafInner [data-v="' + kk + '"]');
        if (el) el.classList.add('hl');
        const hb = document.querySelector('#abHide');
        if (hb && document.documentElement.dataset.hide !== 'on') hb.click();
        playKey(kk, 1);
      }, 500);
      return;
    }
    if (act === 'joinnew') { await ayat(); newJoin(); return; }
    if (act === 'joinplay') { if (join) playKey(join.k, 1); return; }
    if (act === 'blanknew') { await ayat(); newBlank(); return; }
    if (act === 'blankcheck') {
      if (!blank) return;
      blank.correct = blank.pieces.every(p => !p.blank || p.filled === p.sol);
      render(); return;
    }
    if (act === 'recplay') {
      const kk = ($('#hzRecAyah') || {}).value || (rec ? rec.k : '1:1');
      playKey(kk, 1); return;
    }
    if (act === 'recstart') { await recStart(); return; }
  });

  function nextRev() {
    rev.i++;
    if (rev.i >= rev.list.length) { rev = null; revDue = false; paintBadge(); render(); return; }
    render();
  }

  /* ---------- تنبيه ورد الحفظ ---------- */
  const prevNotifs = A.openNotifs;
  A.openNotifs = function () {
    if (prevNotifs) prevNotifs();
    const nb = $('#notifBody');
    if (!nb) return;
    const n = due().length;
    const rows = Array.from(nb.querySelectorAll('.notif-item'));
    const row = rows.find(r => r.dataset.act === 'mem') || rows.find(r => /ورد الحفظ/.test(r.textContent));
    if (row) {
      row.dataset.act = 'hifz';
      const sp = row.querySelector('.notif-txt span');
      if (sp) sp.textContent = n ? toAr(n) + ' آية مستحقة للمراجعة' : 'مفيش آيات مستحقة النهاردة';
    }
  };
  const nbody = $('#notifBody');
  if (nbody) nbody.addEventListener('click', e => {
    const b = e.target.closest('[data-act="hifz"]');
    if (b) setTimeout(open, 280);
  });

  Object.assign(window.AY, { openHifz: open });
  ayat();
})();

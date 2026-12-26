/* ============================================================
   آية ونور — الوجهة الافتتاحية + المعجم + المتشابهات + الاستكشاف + دفتر التدبر + استماع للصفحة
   يعتمد على window.AY من app.js
   ============================================================ */
(function () {
  'use strict';
  const AY = window.AY;
  if (!AY) return;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const esc = AY.esc;
  const read = AY.read, write = AY.write;
  const CACHE = new Map();
  const jget = async p => {
    if (!CACHE.has(p)) CACHE.set(p, await fetch(p).then(r => r.json()));
    return CACHE.get(p);
  };
  const LS = { notes: 'mushaf.notes', home: 'mushaf.home' };
  const stripT = t => String(t || '').replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');
  const surahName = n => {
    const s = AY.state && AY.state.meta && AY.state.meta.surahs && AY.state.meta.surahs[n - 1];
    return s ? stripT(s.short) : '';
  };
  const toAr = AY.toAr;
  const IC = {
    mushaf: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5A1.5 1.5 0 0 0 20 18.5z"/>',
    tafsir: '<path d="M4 5h9a3 3 0 0 1 3 3v11a2 2 0 0 0-2-2H4zM20 5h-2a3 3 0 0 0-2 1"/>',
    hifz: '<path d="M12 4l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.5 10.2l5.9-.9z"/>',
    lex: '<path d="M5 6h7M8.5 6v9M14 11h5M16.5 11v4"/><path d="M4 20h16"/>',
    similar: '<path d="M8 7h8M8 12h5M8 17h8"/><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v13A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5z"/>',
    explore: '<circle cx="12" cy="12" r="8"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    stories: '<path d="M5 5.5A1.5 1.5 0 0 1 6.5 4H11v16H6.5A1.5 1.5 0 0 1 5 18.5z"/><path d="M15 4h4a1 1 0 0 1 1 1v13.5a1.5 1.5 0 0 1-1.5 1.5H15z"/><path d="M8 8h.5M8 11h.5"/>',
    tajweed: '<path d="M6 4v16M6 5h9a3 3 0 0 1 0 6H6"/><circle cx="17" cy="17" r="2.5"/>',
    sabha: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="4.5" r="1.4"/><circle cx="19.5" cy="12" r="1.4"/><circle cx="12" cy="19.5" r="1.4"/><circle cx="4.5" cy="12" r="1.4"/>',
    pray: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
    notes: '<path d="M6 4h9l4 4v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M9 12h6M9 16h4"/>',
    play: '<path d="M7 5l11 7-11 7z"/>',
    home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    next: '<path d="M9 5l7 7-7 7"/>',
    arrow: '<path d="M14 6l-6 6 6 6"/>',
    book: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H20v14H6.5A2.5 2.5 0 0 0 4 20.5z"/>',
    photo: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M4 17l5-5 4 4 3-3 4 4"/>',
    offline: '<path d="M12 4v9M8.6 10.6L12 14l3.4-3.4"/><path d="M5 16.5a4 4 0 0 1 .8-7.9A5.5 5.5 0 0 1 17 9.2a3.7 3.7 0 0 1 .4 7.3"/><path d="M8 20h8"/>'
  };
  const svg = (p, cls) => `<svg viewBox="0 0 24 24" aria-hidden="true"${cls ? ` class="${cls}"` : ''}>${p}</svg>`;

  /* ---------------- آية اليوم ---------------- */
  function dayIndex() {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    return Math.floor((now - start) / 86400000) % 366;
  }

  /* ---------------- الوجهة الافتتاحية ---------------- */
  let homeEl = null;


  /* Arabic counts */
  const arCount = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : (n >= 3 && n <= 10) ? few : many;

  /* ---- English digits only across the platform UI ---- */
  const ARD = '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669';
  const PED = '\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9';
  const toEn = s => String(s).replace(/[\u0660-\u0669\u06F0-\u06F9]/g,
    d => { const i = ARD.indexOf(d); return i >= 0 ? String(i) : String(PED.indexOf(d)); });
  function enText(n) { const t = n.nodeValue; if (!t) return; const v = toEn(t); if (v !== t) n.nodeValue = v; }
  function enify(root) {
    if (!root) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) {
      if (n.parentElement && n.parentElement.closest('[data-keep-ar]')) continue;
      enText(n);
    }
  }
  function enObserve(root) {
    if (!root || root._enObs) return; root._enObs = 1; enify(root);
    new MutationObserver(ms => {
      for (const m of ms) {
        if (m.type === 'characterData') {
          if (m.target.parentElement && m.target.parentElement.closest('[data-keep-ar]')) continue;
          enText(m.target);
        } else {
          m.addedNodes.forEach(n => {
            if (n.nodeType === 3) { if (!(n.parentElement && n.parentElement.closest('[data-keep-ar]'))) enText(n); }
            else if (n.nodeType === 1) enify(n);
          });
        }
      }
    }).observe(root, { subtree: true, childList: true, characterData: true });
  }

  function buildHome() {
    if (homeEl) return homeEl;
    homeEl = document.createElement('section');
    homeEl.id = 'home';
    homeEl.setAttribute('aria-label', 'الرئيسية');
    homeEl.hidden = true;
    homeEl.innerHTML = `
      <div class="home-wrap">
        <div class="home-top">
          <div class="home-brand">
            <i class="mark">۞</i>
            <div><b>آية ونور</b><span>المصحف والتجويد بصوت الحصري</span></div>
          </div>
          <button class="icon-btn" id="homeClose" type="button" aria-label="إغلاق">${svg(IC.close)}</button>
        </div>
        <div class="home-cols">
          <div>
            <div class="home-hero">
              <i class="orn"></i>
              <h1>اقرأ <em>آية</em> تنوّر</h1>
              <div class="hero-motto"><i></i><span>خير الناس أنفعهم للناس</span><i></i></div>
              <p>مصحف المدينة كاملًا بخط مجمع الملك فهد، بتلاوات متعددة وروايات، وتفسير ومعاني كلمات في مكان واحد.</p>
            </div>
            <div id="homeCont"></div>
            <div class="home-khatma only-phone" id="homeKhatma"></div>
            <div class="home-sec-title">أقسام المنصة</div>
            <div class="home-grid" id="homeGrid"></div>
          </div>
          <div>
            <div class="home-sec-title">آية اليوم</div>
            <div class="home-day" id="homeDay"></div>
            <div class="home-khatma only-pc" id="homeKhatmaPc"></div>
            <div class="home-jump">
              <div class="home-sec-title">فهرس السور</div>
              <input class="home-jump-q" id="homeJumpQ" type="search" placeholder="اكتب اسم سورة أو رقمها" />
              <div class="home-jump-list" id="homeJumpList"></div>
            </div>
            <div class="home-foot">
              604 صفحة بخط مجمع الملك فهد لطباعة المصحف الشريف · تلاوة الشيخ محمود خليل الحصري ·
              التفسير الميسّر · غريب القرآن «السراج»
            </div>
          </div>
        </div>
      </div>`;
    document.body.appendChild(homeEl);
    enObserve(homeEl);
    $('#homeClose', homeEl).addEventListener('click', hideHome);
    homeEl.addEventListener('click', e => {
      const q = e.target.closest('[data-go]');
      if (q) { act(q.dataset.go); return; }
      const c = e.target.closest('[data-feat]');
      if (c) { openFeature(c.dataset.feat); }
    });
    return homeEl;
  }

  function fillHome() {
    const page = parseInt(read(AY.LS.page, 1), 10) || 1;
    const cont = $('#homeCont');
    if (cont) {
      cont.innerHTML = page > 1
        ? `<button class="home-cont" type="button" data-go="continue">
             <div class="lab"><b>تابع من حيث وقفت</b><span dir="ltr">${page} / 604</span></div>
             <div class="big" id="contTitle">صفحة ${toAr(page)}</div>
             <div class="sub" id="contSub">اضغط لتكمل القراءة</div>
             <div class="bar"><i style="width:${(page / 604 * 100).toFixed(1)}%"></i></div>
             <div class="go">${svg(IC.arrow)}<span>تابع القراءة</span></div>
           </button>`
        : `<button class="home-cont" type="button" data-go="mushaf">
             <div class="lab"><b>ابدأ من أول المصحف</b><span dir="ltr">0 / 604</span></div>
             <div class="big">سورة الفاتحة</div>
             <div class="sub">604 صفحة بخط مجمع الملك فهد وتلاوة الحصري</div>
             <div class="go">${svg(IC.arrow)}<span>افتح المصحف</span></div>
           </button>`;
      renderKhatma();
      wireJump();
      fetch(`data/pages/${String(page).padStart(3, '0')}.json`).then(r => r.json()).then(d => {
        const t = (d.L || []).find(l => l.t === 'txt');
        if (!t) return;
        const sn = surahName(parseInt(t.w[0][0].split(':')[0], 10));
        const tt = $('#contTitle'), ss = $('#contSub');
        if (tt) tt.textContent = sn ? `سورة ${sn}` : `صفحة ${toAr(page)}`;
        if (ss) ss.textContent = `صفحة ${page} · الجزء ${d.j || 1}`;
      }).catch(() => {});
    }
    const grid = $('#homeGrid');
    if (grid && !grid.children.length) {
      const items = [
        ['mushaf', IC.mushaf, 'المصحف', '604 صفحة، شكلان للصفحة', ''],
        ['tafsir', IC.tafsir, 'التفسير', 'التفسير الميسّر لكل آية', ''],
        ['hifz', IC.hifz, 'الحفظ', 'ورد وتكرار واختبار وتسميع', ''],
        ['stories', IC.stories, 'قصص القرآن', 'قصص الأنبياء والأمم بآياتها', 'جديد'],
        ['lex', IC.lex, 'معجم القرآن', 'معاني الكلمات وأصولها', 'جديد'],
        ['similar', IC.similar, 'المتشابهات', 'ألفاظ تكررت ومواضعها', 'جديد'],
        ['explore', IC.explore, 'الاستكشاف', 'شخصيات وأماكن وأقوام', 'جديد'],
        ['notes', IC.notes, 'دفتري', 'تدبّرك وملاحظاتك', 'جديد'],
        ['tajweed', IC.tajweed, 'التجويد', 'أحكام القراءة الصحيحة', ''],
        ['sabha', IC.sabha, 'السبحة', 'تسبيح وعدّ', ''],
        ['pray', IC.pray, 'المواقيت', 'أم القرى · جدة', ''],
        ['offline', IC.offline, 'بدون نت', 'ثبّت التطبيق ونزّل التلاوة', 'جديد'],
        ['radio', IC.play, 'الإذاعة', 'إذاعة القرآن الكريم بث مباشر', 'جديد'],
        ['qibla', IC.explore, 'القبلة', 'اتجاه الكعبة من مكانك', 'جديد'],
        ['guide', IC.book, 'الوضوء والصلاة', 'خطوات الوضوء والصلاة', 'جديد'],
        ['bg', IC.photo, 'الخلفيات', 'صور مساجد وزخارف إسلامية', 'جديد']
      ];
      grid.innerHTML = items.map(([k, i, t, s, b]) => `
        <button class="home-card" type="button" data-feat="${k}">
          ${b ? `<i class="badge">${b}</i>` : ''}
          <span class="ico">${svg(i)}</span>
          <b>${t}</b><span>${s}</span>
        </button>`).join('');
    }
    const day = $('#homeDay');
    if (day && !day.children.length) {
      jget('data/daily.json').then(list => {
        const a = list[dayIndex() % list.length];
        const sn = surahName(a[0]);
        day.innerHTML = `
          <div class="hd"><b>${esc(sn)} · الآية ${toAr(a[1])}</b><span>صفحة ${toAr(a[2])}</span></div>
          <div class="txt">${esc(a[3])}</div>
          <div class="row">
            <button type="button" data-act="dayTafsir">${svg(IC.tafsir)}<span>تفسيرها</span></button>
            <button type="button" data-act="dayListen">${svg(IC.play)}<span>استمع</span></button>
            <button type="button" data-act="dayOpen">${svg(IC.mushaf)}<span>افتحها</span></button>
          </div>`;
        day.addEventListener('click', ev => {
          const b = ev.target.closest('[data-act]');
          if (!b) return;
          if (b.dataset.act === 'dayOpen') goAyah(a[0], a[1]);
          else if (b.dataset.act === 'dayTafsir') goAyah(a[0], a[1], 'tafsir');
          else playAyah(a[0], a[1]);
        });
      }).catch(() => {});
    }
  }

  function showHome() {
    buildHome(); fillHome();
    homeEl.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function hideHome() {
    if (homeEl) homeEl.hidden = true;
    document.body.style.overflow = '';
    try { sessionStorage.setItem('hub.seen', '1'); } catch (e) {}
  }

  function act(what) {
    if (what === 'mushaf') { hideHome(); if (AY.state.page !== 1) AY.loadPage(1); else AY.fit(); return; }
    if (what === 'continue') { hideHome(); AY.loadPage(parseInt(read(AY.LS.page, 1), 10) || 1); return; }
  }

  /* ---------------- التنقل لآية ---------------- */
  async function goAyah(s, a, action) {
    hideHome(); closeHub();
    await AY.loadPage(0 + (await pageOf(s, a)));
    setTimeout(() => { if (AY.openAyah) AY.openAyah(`${s}:${a}`, action); }, 420);
  }
  const PAGE_CACHE = { m: null };
  async function pageOf(s, a) {
    if (!PAGE_CACHE.m) PAGE_CACHE.m = await jget('data/ayahpage.json');
    return PAGE_CACHE.m[`${s}:${a}`] || 1;
  }

  /* ---------------- استماع ---------------- */
  const recDir = () => (window.REC ? window.REC.dirOf(AY.read(AY.LS.reciter, 'husary')) : 'Husary_128kbps');
  const pad3 = n => String(n).padStart(3, '0');
  const ayahUrl = (s, a) => {
    const rw = AY.state.rw;
    if (rw && rw !== 'hafs' && window.RW) {
      const pick = window.RW.ayahRec(rw);
      if (pick) return window.RW.ayahUrl(pick.rec.id, s, a);
    }
    return `https://everyayah.com/data/${recDir()}/${pad3(s)}${pad3(a)}.mp3`;
  };
  /* وصف التلاوة في شريط التشغيل */
  const recLabel = () => {
    const rw = AY.state.rw;
    if (rw && rw !== 'hafs' && window.RW) {
      const pick = window.RW.ayahRec(rw);
      if (pick) return pick.rec.name + ' · ' + window.RW.get(rw).short;
      return 'تلاوة السورة · ' + window.RW.get(rw).short;
    }
    const id = AY.read(AY.LS.reciter, 'husary');
    const r = (window.RECITERS || []).filter(x => x.id === id)[0];
    return 'تلاوة ' + (r ? r.name : 'الحصري');
  };
  const PL = { audio: null, list: [], i: 0, on: false };
  function ensureAudio() {
    if (!PL.audio) {
      PL.audio = new Audio();
      PL.audio.preload = 'none';
      PL.audio.addEventListener('ended', () => { advance(); });
      PL.audio.addEventListener('error', () => { advance(); });
    }
    return PL.audio;
  }
  function playAyah(s, a) {
    if (AY.state.rw && AY.state.rw !== 'hafs' && !(window.RW && window.RW.ayahAudioOf(AY.state.rw))) {
      barShow('آية آية متاحة على حفص وورش وشعبة والبزي. الرواية دي السورة كاملة');
      setTimeout(stopPlay, 2600); return;
    }
    const au = ensureAudio();
    PL.list = [[s, a]]; PL.i = 0; PL.on = true; PL.round = 1;
    au.src = ayahUrl(s, a); au.play().catch(() => {});
    barShow(`سورة ${surahName(s)} · الآية ${toAr(a)}`);
  }
  /* تكرار الصفحة: rep = عدد المرات (1 لا تكرار، 2، 3) و 0 معناها مستمر */
  PL.rep = PL.rep || 1;
  PL.round = PL.round || 1;
  PL.gap = PL.gap || 0;
  function advance() {
    if (!PL.on) return;
    if (PL.gap) { setTimeout(step, PL.gap * 1000); return; }
    step();
  }
  function step() {
    if (!PL.on) return;
    PL.i++;
    if (PL.i >= PL.list.length) {
      if (PL.rep === 0) { PL.i = 0; }
      else if (PL.round < PL.rep) { PL.round++; PL.i = 0; }
      else if (PL.cont) { contNextPage(); return; }
      else { stopPlay(); return; }
    }
    playNext();
  }
  function repLabel() {
    return PL.rep === 0 ? 'مستمر' : (PL.rep === 1 ? '×1' : '×' + PL.rep);
  }
  function syncBar() {
    if (!barEl) return;
    const rb = barEl.querySelector('#ppRep'), gb = barEl.querySelector('#ppGap'), sub = barEl.querySelector('#ppSub');
    if (rb) { rb.textContent = repLabel(); rb.classList.toggle('on', PL.rep !== 1); }
    if (gb) { gb.textContent = PL.gap ? 'فاصل ' + PL.gap + 'ث' : 'فاصل'; gb.classList.toggle('on', !!PL.gap); }
    const cb = barEl.querySelector('#ppCont');
    if (cb) cb.classList.toggle('on', !!PL.cont);
    if (sub) {
      const rounds = PL.rep === 0 ? 'تكرار مستمر' : (PL.rep > 1 ? `مرة ${PL.round} من ${PL.rep}` : recLabel());
      sub.textContent = rounds;
    }
  }
  function playNext() {
    if (!PL.on) return;
    if (PL.i >= PL.list.length) { stopPlay(); return; }
    const [s, a] = PL.list[PL.i];
    const au = ensureAudio();
    au.src = ayahUrl(s, a); au.play().catch(() => {});
    const key = s + ':' + a;
    if (AY.highlight) AY.highlight(key);
    scrollAyah(key);
    barShow(`سورة ${surahName(s)} · الآية ${toAr(a)}`);
  }
  function buildList() {
    const d = AY.state.data;
    if (!d) return [];
    const keys = [];
    (d.L || []).forEach(l => {
      if (l.t !== 'txt') return;
      l.w.forEach(t => { if (!t[2] && keys.indexOf(t[0]) < 0) keys.push(t[0]); });
    });
    PL.list = keys.map(k => k.split(':').map(Number));
    return PL.list;
  }
  function scrollAyah(key) {
    const root = AY.mushafInner && AY.mushafInner();
    if (!root) return;
    const el = root.querySelector('[data-v="' + key + '"]');
    if (el && el.scrollIntoView) { try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {} }
  }
  async function contNextPage() {
    const n = (AY.state.page || 1) + 1;
    if (n > 604) { stopPlay(); return; }
    await AY.loadPage(n);
    await new Promise(r => setTimeout(r, 420));
    if (!PL.on) return;
    if (!buildList().length) { stopPlay(); return; }
    PL.i = 0; PL.round = 1;
    playNext();
  }
  function listenPage() {
    if (AY.state.rw && AY.state.rw !== 'hafs' && !(window.RW && window.RW.ayahAudioOf(AY.state.rw))) {
      barShow('آية آية متاحة على حفص وورش وشعبة والبزي. الرواية دي السورة كاملة');
      setTimeout(stopPlay, 2600); return;
    }
    if (!buildList().length) return;
    PL.i = 0; PL.on = true; PL.round = 1;
    playNext();
  }
  function stopPlay() {
    PL.on = false;
    if (PL.audio) { PL.audio.pause(); PL.audio.removeAttribute('src'); }
    const b = document.getElementById('pagePlay');
    if (b) b.hidden = true;
    document.body.classList.remove('pageplaying');
  }
  let barEl = null;
  function barShow(text) {
    if (barEl) { const sb = barEl.querySelector('#ppSub'); if (sb) sb.textContent = recLabel(); }
    if (!barEl) {
      barEl = document.createElement('div');
      barEl.className = 'pageplay';
      barEl.id = 'pagePlay';
      barEl.innerHTML = `<button type="button" data-p="stop" aria-label="إيقاف">${svg('<rect x="7" y="7" width="10" height="10" rx="1.5"/>')}</button>
        <div class="nm"><b>${esc(text)}</b><span id="ppSub">${esc(recLabel())}</span></div>
        <button type="button" class="pp-t" id="ppRep" data-p="rep" aria-label="تكرار">${repLabel()}</button>
        <button type="button" class="pp-t" id="ppGap" data-p="gap" aria-label="فاصل بين الآيات">فاصل</button>
        <button type="button" class="pp-t" id="ppCont" data-p="cont" aria-label="سماع متصل بين الصفحات">متصل</button>
        <button type="button" data-p="next" aria-label="التالي">${svg('<path d="M6 5l9 7-9 7z"/><rect x="16" y="5" width="2.6" height="14" rx="1"/>')}</button>`;
      document.body.appendChild(barEl);
      barEl.addEventListener('click', e => {
        const b = e.target.closest('[data-p]');
        if (!b) return;
        if (b.dataset.p === 'stop') { stopPlay(); return; }
        if (b.dataset.p === 'rep') {
          PL.rep = PL.rep === 1 ? 2 : PL.rep === 2 ? 3 : PL.rep === 3 ? 0 : 1;
          PL.round = 1; syncBar(); return;
        }
        if (b.dataset.p === 'gap') {
          PL.gap = PL.gap === 0 ? 2 : PL.gap === 2 ? 4 : 0;
          syncBar(); return;
        }
        if (b.dataset.p === 'cont') { PL.cont = !PL.cont; syncBar(); return; }
        PL.i++; playNext();
      });
    }
    barEl.hidden = false;
    document.body.classList.add('pageplaying');
    const b = barEl.querySelector('b');
    if (b) b.textContent = text;
    syncBar();
  }

  /* ---------------- شاشة الميزة ---------------- */
  let hubSheet = null, hubTitle = '', hubBody = null;
  function ensureSheet() {
    if (hubSheet) return hubSheet;
    hubSheet = document.createElement('section');
    hubSheet.className = 'sheet';
    hubSheet.id = 'hubSheet';
    hubSheet.setAttribute('aria-hidden', 'true');
    hubSheet.innerHTML = `<div class="grip"></div>
      <div class="sheet-top">
        <div class="ayah-ref" id="hubTitle">—</div>
        <button class="icon-btn ghost" type="button" id="hubClose" aria-label="إغلاق">${svg(IC.close)}</button>
      </div>
      <div class="hub-body" id="hubBody"></div>`;
    document.body.appendChild(hubSheet);
    hubBody = $('#hubBody', hubSheet);
    enObserve(hubSheet);
    $('#hubClose', hubSheet).addEventListener('click', closeHub);
    hubBody.addEventListener('click', e => {
      const c = e.target.closest('[data-story]');
      if (c) { renderStory(c.dataset.story); return; }
      const ay = e.target.closest('[data-story-ayah]');
      if (ay) { const [s, a] = ay.dataset.storyAyah.split(':').map(Number); goAyah(s, a); }
    });
    return hubSheet;
  }
  function openHub(title) {
    ensureSheet();
    hubTitle = title;
    $('#hubTitle', hubSheet).textContent = title;
    AY.openSheet('hubSheet');
  }
  function closeHub() { if (hubSheet) AY.closeSheet(); }

  const FEATURES = {
    stories: { title: 'قصص القرآن', render: renderStories },
    lex: { title: 'معجم القرآن', render: renderLex },
    similar: { title: 'المتشابهات', render: renderSimilar },
    explore: { title: 'الاستكشاف', render: renderExplore },
    notes: { title: 'دفتري', render: renderNotes },
    tafsir: { title: 'التفسير', render: renderTafsirHub },
    hifz: { title: 'الحفظ', go: () => { hideHome(); const b = document.querySelector('[data-nav="hifz"]'); if (b) b.click(); } },
    tajweed: { title: 'التجويد', go: () => { hideHome(); const b = document.querySelector('[data-nav="tajweed"]'); if (b) b.click(); } },
    sabha: { title: 'السبحة', go: () => { hideHome(); const b = document.querySelector('[data-nav="sabha"]'); if (b) b.click(); } },
    pray: { title: 'المواقيت', go: () => { hideHome(); const b = document.getElementById('btnPray'); if (b) b.click(); } },
    offline: { title: 'بدون نت', go: () => { hideHome(); if (window.AYOFF) window.AYOFF.open(); } },
    radio: { title: 'الإذاعة', go: () => { hideHome(); if (window.AYIB) window.AYIB.openRadio(); } },
    qibla: { title: 'القبلة', go: () => { hideHome(); if (window.AYIB) window.AYIB.openQibla(); } },
    guide: { title: 'الوضوء والصلاة', go: () => { hideHome(); if (window.AYIB) window.AYIB.openGuide(); } },
    bg: { title: 'الخلفيات', go: () => { hideHome(); if (window.AYBG) window.AYBG.open(); } },
    mushaf: { go: () => act('mushaf') }
  };
  function openFeature(name) {
    const f = FEATURES[name];
    if (!f) return;
    if (f.go) { f.go(); return; }
    hideHome();
    openHub(f.title);
    f.render();
  }

  /* ---- قصص القرآن ---- */
  let ST = null, AYMAP = null;
  async function stData() { if (!ST) ST = await jget('data/stories.json'); return ST; }
  async function ayData() {
    if (AYMAP) return AYMAP;
    const arr = await jget('data/ayat.json');
    AYMAP = new Map();
    arr.forEach(([s, a, p, t]) => AYMAP.set(s + ':' + a, { s, a, p, t }));
    return AYMAP;
  }
  let STVERSE = null;
  async function verseStory(k) {
    const list = await stData();
    if (!STVERSE) {
      STVERSE = new Map();
      list.forEach(st => st.r.forEach(([s, f, t]) => {
        for (let a = f; a <= t; a++) { const kk = s + ':' + a; if (!STVERSE.has(kk)) STVERSE.set(kk, st.id); }
      }));
    }
    return STVERSE.get(k) || null;
  }
  async function renderStories() {
    openHub('قصص القرآن');
    hubBody.innerHTML = '<div class="hub-empty">جارٍ التحميل…</div>';
    const list = await stData();
    const kinds = [];
    list.forEach(st => { if (kinds.indexOf(st.k) < 0) kinds.push(st.k); });
    hubBody.innerHTML = '<div class="hub-note">قصص الأنبياء والأمم كما وردت في القرآن. افتح القصة تقرا آياتها، ومن أي آية تدخل للمصحف على صفحتها.</div>' +
      kinds.map(k => {
        const items = list.filter(st => st.k === k);
        return `<div class="st-kind">${esc(k)}<span>${items.length}</span></div><div class="st-grid">` +
          items.map(st => {
            const n = st.r.reduce((x, r) => x + (r[2] - r[1] + 1), 0);
            return `<button class="st-card" type="button" data-story="${st.id}">
              <b>${esc(st.t)}</b><span>${esc(st.d)}</span><i>${n} آية</i></button>`;
          }).join('') + '</div>';
      }).join('');
  }
  async function renderStory(id) {
    const list = await stData();
    const st = list.find(x => x.id === id);
    if (!st) return;
    const A = await ayData();
    openHub(st.t);
    let html = `<div class="hub-note">${esc(st.d)}</div>`;
    st.r.forEach(r => {
      const s = r[0], f = r[1], t = r[2];
      html += `<div class="st-sec"><div class="st-ref">سورة ${esc(surahName(s))} · من ${f} إلى ${t}</div>`;
      for (let a = f; a <= t; a++) {
        const ay = A.get(s + ':' + a);
        if (!ay) continue;
        html += `<button class="st-ayah" type="button" data-story-ayah="${s}:${a}" data-page="${ay.p}">
          <span class="st-an">${a}</span><span class="st-at">${esc(ay.t)}</span></button>`;
      }
      html += '</div>';
    });
    hubBody.innerHTML = html;
  }
  async function storyOfVerse(k) {
    const id = await verseStory(k);
    if (!id) return null;
    const list = await stData();
    return list.find(x => x.id === id) || null;
  }
  window.AYStories = { open: (id) => renderStory(id), list: renderStories, of: storyOfVerse };

  /* ---- المعجم ---- */
  async function renderLex(q) {
    openHub('معجم القرآن');
    hubBody.innerHTML = `<div class="hub-note">اكتب كلمة أو جزءًا منها لتعرف معناها، وأصلها، وعدد مواضعها في المصحف. المعاني من «السراج في بيان غريب القرآن».</div>
      <div class="hub-search"><input id="lexQ" type="search" placeholder="مثال: صبر، رحمة، تقوى" value="${esc(q || '')}"><button type="button" id="lexGo">ابحث</button></div>
      <div id="lexOut"><div class="hub-empty">جارٍ التحميل…</div></div>`;
    const input = $('#lexQ'), out = $('#lexOut');
    const run = async () => {
      const data = await jget('data/lexicon.json');
      const term = (input.value || '').trim();
      const norm = s => s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
        .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
      const keys = Object.keys(data);
      let hits = [];
      if (!term) {
        hits = keys.filter(k => data[k].c >= 8).slice(0, 40);
      } else {
        const t = norm(term);
        hits = keys.filter(k => k.includes(t)).slice(0, 60);
      }
      if (!hits.length) { out.innerHTML = `<div class="hub-empty">ما لقيتش «${esc(term)}» في المعجم.<br>جرّب كلمة أقصر أو جزءًا منها.</div>`; return; }
      out.innerHTML = `<div class="hub-count">${toAr(hits.length)} كلمة</div>` + hits.map(k => {
        const e = data[k];
        return `<div class="hub-item" data-k="${esc(k)}">
          <b>${esc(e.w)}</b>
          <span class="mn">${e.m.map(m => esc(m)).join(' · ')}</span>
          <span class="mt">${e.c ? `تكررت ${e.c} ${arCount(e.c, 'مرة واحدة', 'مرتين', 'مرات', 'مرة')}` : 'وردت في المصحف'}${e.b ? ' · ' + esc(e.b) : ''}</span>
          <span class="refs">${e.r.map(r => `<i data-ref="${r}">${esc(surahName(+r.split(':')[0]))} ${toAr(+r.split(':')[1])}</i>`).join('')}</span>
        </div>`;
      }).join('');
    };
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); run(); } });
    $('#lexGo').addEventListener('click', run);
    out.addEventListener('click', e => {
      const chip = e.target.closest('[data-ref]');
      if (chip) { const [s, a] = chip.dataset.ref.split(':').map(Number); goAyah(s, a); }
    });
    run();
  }

  /* ---- المتشابهات ---- */
  async function renderSimilar(q) {
    openHub('المتشابهات');
    hubBody.innerHTML = `<div class="hub-note">ألفاظ تكررت في مواضع قليلة من القرآن. اكتب كلمة أو عبارة لترى كل مواضعها، واضغط الموضع لتفتحه في المصحف.</div>
      <div class="hub-search"><input id="simQ" type="search" placeholder="مثال: فانفجرت، أولئك هم" value="${esc(q || '')}"><button type="button" id="simGo">ابحث</button></div>
      <div id="simOut"><div class="hub-empty">جارٍ التحميل…</div></div>`;
    const input = $('#simQ'), out = $('#simOut');
    const norm = s => s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
    const run = async () => {
      const data = await jget('data/similar.json');
      const t = norm((input.value || '').trim());
      const pool = t ? data.filter(e => e.k.includes(t)) : data.filter(e => e.r.length === 2);
      const seen = new Set(); const hits = [];
      for (const e of pool) {
        const sig = e.r.map(x => x.join(':')).sort().join('|');
        if (seen.has(sig)) continue;
        seen.add(sig); hits.push(e);
        if (hits.length >= 40) break;
      }
      if (!hits.length) { out.innerHTML = `<div class="hub-empty">ما لقيتش مواضع متشابهة لـ«${esc(input.value)}».</div>`; return; }
      out.innerHTML = `<div class="hub-count">${toAr(hits.length)} لفظ</div>` + hits.map(e => `
        <div class="hub-item">
          <b>${esc(e.w)}</b>
          <span class="mt">في ${e.r.length} ${arCount(e.r.length, 'موضع واحد', 'موضعين', 'مواضع', 'موضعًا')}</span>
          <span class="refs">${e.r.map(([s, a]) => `<i data-ref="${s}:${a}">${esc(surahName(s))} ${toAr(a)}</i>`).join('')}</span>
        </div>`).join('');
    };
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); run(); } });
    $('#simGo').addEventListener('click', run);
    out.addEventListener('click', e => {
      const chip = e.target.closest('[data-ref]');
      if (chip) { const [s, a] = chip.dataset.ref.split(':').map(Number); goAyah(s, a); }
    });
    run();
  }

  /* ---- الاستكشاف ---- */
  async function renderExplore() {
    openHub('الاستكشاف');
    const data = await jget('data/explore.json');
    const cats = [];
    data.forEach(e => { if (cats.indexOf(e.c) < 0) cats.push(e.c); });
    hubBody.innerHTML = `<div class="hub-note">اختر اسمًا لتعرف كم مرة ذُكر في القرآن، وتفتح مواضعه في المصحف.</div>
      <div class="hub-chips" id="expChips">${cats.map((c, i) => `<button type="button" data-c="${esc(c)}"${i === 0 ? ' class="on"' : ''}>${esc(c)}</button>`).join('')}</div>
      <div id="expOut"></div>`;
    const out = $('#expOut');
    const draw = c => {
      const list = data.filter(e => e.c === c);
      out.innerHTML = list.map(e => `
        <div class="hub-item">
          <b>${esc(e.n)}</b>
          <span class="mt">ذُكر في ${e.refs.length} ${arCount(e.refs.length, 'آية واحدة', 'آيتين', 'آيات', 'آية')}</span>
          <span class="refs">${e.refs.slice(0, 10).map(([s, a]) => `<i data-ref="${s}:${a}">${esc(surahName(s))} ${toAr(a)}</i>`).join('')}${e.refs.length > 10 ? `<i data-more="${esc(e.n)}">+${toAr(e.refs.length - 10)}</i>` : ''}</span>
        </div>`).join('');
    };
    $('#expChips').addEventListener('click', e => {
      const b = e.target.closest('[data-c]');
      if (!b) return;
      $$('#expChips button').forEach(x => x.classList.toggle('on', x === b));
      draw(b.dataset.c);
    });
    out.addEventListener('click', e => {
      const chip = e.target.closest('[data-ref]');
      if (chip) { const [s, a] = chip.dataset.ref.split(':').map(Number); goAyah(s, a); return; }
      const more = e.target.closest('[data-more]');
      if (more) {
        const item = more.closest('.hub-item');
        const ent = data.find(x => x.n === more.dataset.more);
        if (ent && item) item.querySelector('.refs').innerHTML = ent.refs.map(([s, a]) => `<i data-ref="${s}:${a}">${esc(surahName(s))} ${toAr(a)}</i>`).join('');
      }
    });
    draw(cats[0]);
  }

  /* ---- دفتري ---- */
  function renderNotes() {
    openHub('دفتري');
    const notes = read(LS.notes, {}) || {};
    const keys = Object.keys(notes).filter(k => (notes[k] || '').trim());
    if (!keys.length) {
      hubBody.innerHTML = `<div class="hub-empty">لسه مفيش تدبّرات محفوظة.<br>اضغط على أي آية في المصحف، واختار «تدبّر»، واكتب اللي فهمته.</div>`;
      return;
    }
    hubBody.innerHTML = `<div class="hub-count">${toAr(keys.length)} آية كتبت فيها</div>` + keys.reverse().map(k => {
      const [s, a] = k.split(':').map(Number);
      return `<div class="hub-item" data-open="${k}">
        <b>سورة ${esc(surahName(s))} · الآية ${toAr(a)}</b>
        <span class="mn">${esc(notes[k]).replace(/\n/g, '<br>')}</span>
        <span class="mt">اضغط لفتح الآية</span>
      </div>`;
    }).join('');
    hubBody.addEventListener('click', e => {
      const it = e.target.closest('[data-open]');
      if (it) { const [s, a] = it.dataset.open.split(':').map(Number); goAyah(s, a); }
    });
  }

  /* ---- تدبّر: محرر ملاحظة ---- */
  function openNoteEditor(key, text) {
    let el = document.getElementById('noteSheet');
    if (!el) {
      el = document.createElement('section');
      el.className = 'sheet'; el.id = 'noteSheet'; el.setAttribute('aria-hidden', 'true');
      document.body.appendChild(el);
    }
    const notes = read(LS.notes, {}) || {};
    const [s, a] = key.split(':').map(Number);
    el.innerHTML = `<div class="grip"></div>
      <div class="sheet-top"><div class="ayah-ref">تدبّر · سورة ${esc(surahName(s))} — الآية ${toAr(a)}</div>
        <button class="icon-btn ghost" type="button" id="noteClose" aria-label="إغلاق">${svg(IC.close)}</button></div>
      <div class="note-editor">
        <div class="v" data-keep-ar>${esc(text || '')}</div>
        <textarea id="noteText" placeholder="اكتب هنا ما فهمته من الآية…">${esc(notes[key] || '')}</textarea>
        <div class="row"><button class="save" type="button" id="noteSave">احفظ التدبر</button>
        <button class="del" type="button" id="noteDel">امسح</button></div>
      </div>`;
    enObserve(el);
    AY.openSheet('noteSheet');
    const closeNote = () => {
      el.classList.remove('open'); el.setAttribute('aria-hidden', 'true');
      AY.closeSheet();
      setTimeout(() => { el.innerHTML = ''; }, 320);
    };
    $('#noteClose', el).addEventListener('click', closeNote);
    $('#noteSave', el).addEventListener('click', () => {
      const v = $('#noteText', el).value.trim();
      const n = read(LS.notes, {}) || {};
      if (v) n[key] = v; else delete n[key];
      write(LS.notes, n);
      closeNote();
      if (hubBody && $('#hubTitle', hubSheet) && $('#hubTitle', hubSheet).textContent === 'دفتري') renderNotes();
      flash(v ? 'تم حفظ التدبر' : 'تم المسح');
    });
    $('#noteDel', el).addEventListener('click', () => {
      const n = read(LS.notes, {}) || {};
      delete n[key]; write(LS.notes, n); closeNote(); flash('تم المسح');
    });
  }
  let flashEl = null;

  /* ---------------- ورد الختمة ---------------- */
  const KH = { key: 'mushaf.khatma' };
  function khRead() {
    let k = null;
    try { k = JSON.parse(localStorage.getItem(KH.key) || 'null'); } catch (e) {}
    if (!k || typeof k !== 'object') k = { per: 4, days: {} };
    if (!k.days) k.days = {};
    if (!k.per) k.per = 4;
    return k;
  }
  function khSave(k) { try { localStorage.setItem(KH.key, JSON.stringify(k)); } catch (e) {} }
  function todayKey() {
    const d = new Date(), p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function khToday() { const k = khRead(); return k.days[todayKey()] || []; }
  function khMarkPage(n) {
    const k = khRead(), t = todayKey(), list = k.days[t] || [];
    if (list.indexOf(n) === -1) { list.push(n); k.days[t] = list; khSave(k); }
  }
  function khStreak(k) {
    let n = 0; const d = new Date();
    for (;;) {
      const p = x => String(x).padStart(2, '0');
      const key = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
      const list = k.days[key] || [];
      if (list.length >= k.per) { n++; d.setDate(d.getDate() - 1); } else break;
    }
    return n;
  }
  function wireJump() {
    const q = document.getElementById('homeJumpQ'), list = document.getElementById('homeJumpList');
    if (!q || !list) return;
    const draw = () => {
      const nq = normAr(q.value.trim());
      const rows = (AY.state.meta.surahs || []).filter(x => !nq || normAr(x.short).includes(nq) || normAr(x.name).includes(nq) || String(x.n) === nq).slice(0, 60);
      list.innerHTML = rows.map(x => `<button class="hj-row" data-p="${x.page}"><span class="hj-n">${x.n}</span><span class="hj-nm">${esc(x.short)}</span><span class="hj-p">صفحة ${x.page}</span></button>`).join('') || '<div class="hj-empty">مفيش سورة بالاسم ده</div>';
    };
    q.addEventListener('input', draw);
    list.addEventListener('click', ev => {
      const b = ev.target.closest('.hj-row'); if (!b) return;
      hideHome(); AY.loadPage(parseInt(b.dataset.p, 10) || 1);
    });
    draw();
  }

  function renderKhatma() {
    const els = [document.getElementById('homeKhatma'), document.getElementById('homeKhatmaPc')].filter(Boolean);
    if (!els.length) return;
    const el = els[0];
    const k = khRead(), today = khToday(), done = today.length, per = k.per;
    const pct = Math.min(100, Math.round(done / per * 100));
    const total = Object.keys(k.days).reduce((a, d) => a + (k.days[d] || []).length, 0);
    const streak = khStreak(k);
    el.innerHTML = `
      <div class="kh-top"><b>ورد الختمة</b>
        <span class="kh-streak">${streak ? streak + ' يوم متتابع' : 'ابدأ وردك'}</span></div>
      <div class="kh-line"><span class="kh-num" dir="ltr">${done} / ${per}</span><span>صفحات النهارده</span></div>
      <div class="kh-bar"><i style="width:${pct}%"></i></div>
      <div class="kh-per">${[2, 4, 8].map(v => '<button type="button" data-khper="' + v + '" class="' + (v === per ? 'on' : '') + '">' + v + ' صفحات</button>').join('')}</div>
      <div class="kh-row">
        <button type="button" class="kh-go" data-khgo="1">${done >= per ? 'الورد خلص، كمّل قراءة' : 'اقرأ ورد النهاردة'}</button>
        <span class="kh-tot">إجمالي قريت ${total} صفحة</span>
      </div>`;
    els.slice(1).forEach(x => { x.innerHTML = el.innerHTML; });
    const handler = ev => {
      const b = ev.target.closest('[data-khper]');
      if (b) { const kk = khRead(); kk.per = +b.dataset.khper; khSave(kk); renderKhatma(); return; }
      const g = ev.target.closest('[data-khgo]');
      if (g) {
        const kk = khRead(), list = kk.days[todayKey()] || [];
        act('continue');
        if (list.length < kk.per) setTimeout(() => { flash('وردك النهاردة: ' + list.length + ' من ' + kk.per + ' صفحة'); }, 400);
      }
    };
    els.forEach(x => { x.onclick = handler; });
  }
  window.AYKhatma = { page: n => { khMarkPage(n); if (document.getElementById('homeKhatma')) renderKhatma(); } };

  function flash(msg) {
    if (!flashEl) {
      flashEl = document.createElement('div');
      flashEl.style.cssText = 'position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:120;' +
        'background:#2f2410;color:#fdf6e4;font:600 12px/1 "Plex Ar",sans-serif;padding:11px 16px;border-radius:999px;' +
        'opacity:0;transition:opacity .25s;pointer-events:none';
      document.body.appendChild(flashEl);
    }
    flashEl.textContent = msg;
    requestAnimationFrame(() => { flashEl.style.opacity = '1'; });
    clearTimeout(flashEl._t);
    flashEl._t = setTimeout(() => { flashEl.style.opacity = '0'; }, 1800);
  }

  /* ---- تبويب التفسير: يفتح لوحة الآية على التفسير ---- */
  function renderTafsirHub() {
    closeHub();
    hideHome();
    if (AY.state.verse && AY.openAyah) { AY.openAyah(AY.state.verse, 'tafsir'); return; }
    const d = AY.state.data;
    const t = d && (d.L || []).find(l => l.t === 'txt');
    if (t) AY.openAyah(t.w[0][0], 'tafsir');
  }

  /* ---------------- التهيئة ---------------- */
  function init() {
    buildHome();
    // زر الرئيسية في الشريط العلوي
    const top = document.querySelector('.topbar');
    if (top && !document.getElementById('btnHome')) {
      const b = document.createElement('button');
      b.className = 'icon-btn'; b.id = 'btnHome'; b.type = 'button'; b.setAttribute('aria-label', 'الرئيسية');
      b.innerHTML = svg(IC.home);
      top.insertBefore(b, top.firstChild ? top.firstChild.nextSibling : null);
      b.addEventListener('click', () => { showHome(); });
    }
    // زر «تدبّر» في لوحة الآية
    const acts = document.getElementById('ayahActions');
    if (acts && !acts.querySelector('[data-act="note"]')) {
      const b = document.createElement('button');
      b.className = 'act'; b.type = 'button'; b.dataset.act = 'note';
      b.innerHTML = svg(IC.notes) + '<span>تدبّر</span>';
      acts.appendChild(b);
      acts.addEventListener('click', e => {
        const nb = e.target.closest('[data-act="note"]');
        if (!nb) return;
        e.stopPropagation(); e.preventDefault();
        const key = AY.state.verse;
        const txt = document.getElementById('ayahText') ? document.getElementById('ayahText').textContent : '';
        openNoteEditor(key, txt);
      }, true);
    }
    // زر «استمع للصفحة» في شريط التحريك
    const ab = document.getElementById('autoBar');
    if (ab && !document.getElementById('abPage')) {
      const b = document.createElement('button');
      b.className = 'ab-sync'; b.id = 'abPage'; b.type = 'button';
      b.innerHTML = svg(IC.play) + '<span>الصفحة</span>';
      b.style.cssText = 'display:inline-flex;align-items:center;gap:5px';
      ab.appendChild(b);
      b.addEventListener('click', () => { listenPage(); });
    }
    // انتقال سريع لسورة/جزء من داخل لوحة الآية
    wireAyahJump();
    // معاني الكلمات عند الدوس على أي كلمة في الصفحة
    wireWordTap();
    setTimeout(() => { lxMap(); }, 2200);
    // الشاشة الافتتاحية
    const h = location.hash || '';
    let seen = false;
    try { seen = sessionStorage.getItem('hub.seen') === '1'; } catch (e) {}
    if (!seen && !/[pv]=/.test(h)) setTimeout(showHome, 60);
    // اختصارات من الهاش
    window.addEventListener('hashchange', () => {
      const m = /#\/?(lex|similar|explore|notes)/.exec(location.hash);
      if (m) openFeature(m[1]);
    });
  }

  /* ---------------- معنى الكلمة عند الدوس عليها ---------------- */
  const LX = { map: null, full: null, busy: false };
  const lxNorm = t => {
    const n = AY.normAr(String(t || '')).replace(/[\u064B-\u065F]/g, '').replace(/\s+/g, ' ').trim();
    return n;
  };
  const lxVariants = n => {
    const out = [n];
    ['وال', 'بال', 'كال', 'فال', 'ال', 'لل'].forEach(p => { if (n.indexOf(p) === 0 && n.length > p.length + 1) out.push(n.slice(p.length)); });
    ['و', 'ف', 'ب', 'ك', 'ل'].forEach(p => { if (n.indexOf(p) === 0 && n.length > p.length + 1) out.push(n.slice(p.length)); });
    return out;
  };
  function lxMap() {
    if (LX.map) return Promise.resolve(LX.map);
    if (!LX.busy) {
      LX.busy = fetch('data/lexmap.json').then(r => r.json()).then(j => { LX.map = j; return j; }).catch(() => { LX.busy = false; return null; });
    }
    return LX.busy;
  }
  function lxFull() {
    if (LX.full) return Promise.resolve(LX.full);
    return fetch('data/lexicon.json').then(r => r.json()).then(j => { LX.full = j; return j; });
  }
  function lxHit(word, nextWords) {
    if (!LX.map) return null;
    const n = lxNorm(word);
    if (!n) return null;
    for (const v of lxVariants(n)) if (LX.map.w[v]) return LX.map.w[v];
    for (let L = 4; L >= 2; L--) {
      const cand = lxNorm([word].concat(nextWords.slice(0, L - 1)).join(' '));
      if (cand && LX.map.p[cand]) return LX.map.p[cand];
    }
    return null;
  }
  let wordEl = null;
  function closeWord() {
    if (wordEl) { wordEl.remove(); wordEl = null; }
  }
  function showWord(wd, key) {
    lxFull().then(j => {
      const e = j[key];
      if (!e) return;
      closeWord();
      const card = document.createElement('div');
      card.className = 'wordcard';
      card.innerHTML = `<div class="wc-top"><b>${esc(e.w)}</b><button type="button" class="wc-x" aria-label="إغلاق">${svg(IC.close)}</button></div>
        <div class="wc-m">${(e.m || []).map(x => `<p>${esc(x)}</p>`).join('')}</div>
        <div class="wc-btns">
          <button type="button" data-wc="tafsir">تفسير الآية</button>
          <button type="button" data-wc="listen">اسمع الآية</button>
        </div>
        <div class="wc-src">${esc(e.b)}${e.a ? ' · ' + esc(e.a) : ''}</div>
        ${(e.r && e.r.length) ? `<div class="wc-ref">${(e.r.indexOf(key) >= 0 ? 'المعنى من الآية دي' : 'المعنى من موضع تاني للكلمة')}: ${e.r.slice(0, 3).map(r => { const q = r.split(':'); return esc(surahName(+q[0])) + ' ' + esc(q[1]); }).join(' · ')}${e.r.length > 3 ? ' وغيرها' : ''}</div>` : ''}`;
      document.body.appendChild(card);
      wordEl = card;
      card.addEventListener('click', ev => {
        if (ev.target.closest('.wc-x')) { closeWord(); return; }
        const b = ev.target.closest('[data-wc]');
        if (!b) return;
        const parts = key.split(':').map(Number);
        if (b.dataset.wc === 'tafsir') { closeWord(); AY.openAyah(key, 'tafsir'); }
        else { closeWord(); playAyah(parts[0], parts[1] || 1); }
      });
    });
  }
  function wireWordTap() {
    document.addEventListener('click', ev => {
      if (ev.target.closest && ev.target.closest('.wordcard')) return;
      const wd = ev.target.closest && ev.target.closest('.wd');
      if (!wd) { if (wordEl && !ev.target.closest('.wd')) closeWord(); return; }
      if (!LX.map) return;
      const key = wd.getAttribute('data-v');
      const sib = [];
      let n = wd.nextElementSibling;
      while (n && sib.length < 3) { if (n.classList.contains('wd')) sib.push(n.textContent); n = n.nextElementSibling; }
      const hit = lxHit(wd.textContent, sib);
      if (!hit) return;
      ev.stopPropagation(); ev.preventDefault();
      showWord(wd, hit);
    }, true);
  }

  function juzOfPage(n) {
    const js = (AY.state.meta && AY.state.meta.juz) || [];
    let cur = 1;
    js.forEach(j => { if (j.page <= n) cur = j.n; });
    return cur;
  }
  function syncAyahJump(key) {
    const su = document.getElementById('ajSurah'), jz = document.getElementById('ajJuz');
    if (!su || !jz) return;
    if (key) su.value = String(parseInt(String(key).split(':')[0], 10) || 1);
    jz.value = String(juzOfPage(AY.state.page || 1));
  }
  function fillAyahJump() {
    const su = document.getElementById('ajSurah'), jz = document.getElementById('ajJuz');
    if (!su || !jz) return false;
    const meta = AY.state.meta || {};
    const list = meta.surahs || [], jlist = meta.juz || [];
    if (!list.length) return false;
    if (su.options.length !== list.length) {
      su.innerHTML = list.map(x => `<option value="${x.n}">${x.n} · ${esc(x.short)}</option>`).join('');
    }
    if (jz.options.length !== jlist.length) {
      jz.innerHTML = jlist.map(x => `<option value="${x.n}">${x.n}</option>`).join('');
    }
    return true;
  }
  function wireAyahJump() {
    const su = document.getElementById('ajSurah'), jz = document.getElementById('ajJuz');
    if (!su || !jz || su._wired) return;
    su._wired = jz._wired = 1;
    const goPage = p => {
      AY.loadPage(parseInt(p, 10) || 1);
      if (AY.closeSheet) AY.closeSheet();
    };
    su.addEventListener('change', () => {
      const list = (AY.state.meta && AY.state.meta.surahs) || [];
      const x = list.find(y => String(y.n) === su.value);
      if (x) goPage(x.page);
    });
    jz.addEventListener('change', () => {
      const list = (AY.state.meta && AY.state.meta.juz) || [];
      const x = list.find(y => String(y.n) === jz.value);
      if (x) goPage(x.page);
    });
    const _open = AY.openAyah;
    AY.openAyah = function (k, act, r) { _open.call(AY, k, act, r); fillAyahJump(); syncAyahJump(k); };
    fillAyahJump();
    syncAyahJump(null);
  }

  window.AYHub = { showHome, hideHome, openFeature, goAyah, listenPage, playAyah, stopPlay, openNoteEditor, syncAyahJump, _pl: PL };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else setTimeout(init, 0);
})();

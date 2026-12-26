'use strict';
/* ===== الروايات (القراءات): نص مصحف مجمع الملك فهد لكل رواية + تلاوة السورة كاملة =====
   النص: مجمع الملك فهد لطباعة المصحف الشريف (بيانات KFGQPC) — كل رواية بخطها.
   الصوت: mp3quran.net — سورة كاملة لكل قارئ. */
window.RW = {
  list: [
    { id: 'hafs', name: 'حفص عن عاصم', short: 'حفص', font: 'Hafs', file: null, note: 'المصحف الافتراضي · تلاوة آية آية', audio: [] },
    { id: 'warsh', name: 'ورش عن نافع', short: 'ورش', font: 'Warsh', file: 'data/riwayat/warsh.json',
      note: 'رواية أهل المغرب · تلاوة آية آية والسورة كاملة',
      ayahAudio: [
        { name: 'محمود خليل الحصري', id: 261 },
        { name: 'عبد الباسط عبد الصمد', id: 262 },
        { name: 'ياسين الجزائري', id: 263 },
        { name: 'عبد الكريم الدغوش', id: 264 },
        { name: 'العيون الكوشي', id: 265 },
        { name: 'رشيد بلعالية', id: 266 },
        { name: 'محمد عبدالكريم', id: 267 }
      ],
      audio: [
        { name: 'محمود خليل الحصري', server: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r3/' },
        { name: 'إبراهيم الدوسري', server: 'https://cdn.mp3quran.net/audio/ibrahim-dosari/r1/' },
        { name: 'ياسين الجزائري', server: 'https://cdn.mp3quran.net/audio/yassen-jazairi/r1/' },
        { name: 'العيون الكوشي', server: 'https://cdn.mp3quran.net/audio/laayoun-kouchi/r1/' },
        { name: 'عبد الباسط عبد الصمد', server: 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r2/' }
      ] },
    { id: 'qaloon', name: 'قالون عن نافع', short: 'قالون', font: 'Qaloon', file: 'data/riwayat/qaloon.json',
      note: 'رواية ليبيا وتونس · تلاوة السورة كاملة', audio: [
        { name: 'محمود خليل الحصري', server: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r5/' },
        { name: 'أحمد الطرابلسي', server: 'https://cdn.mp3quran.net/audio/ahmad-tarabulsi/r1/' },
        { name: 'الدوكالي محمد العالم', server: 'https://cdn.mp3quran.net/audio/dokali-alim/r1/' },
        { name: 'أحمد ديبان', server: 'https://cdn.mp3quran.net/audio/ahmad-deeban/r5/' },
        { name: 'محمد أبو سنينة', server: 'https://cdn.mp3quran.net/audio/muhammad-abusnaina/r1/' }
      ] },
    { id: 'shouba', name: 'شعبة عن عاصم', short: 'شعبة', font: 'Shouba', file: 'data/riwayat/shouba.json',
      note: 'رواية شعبة عن عاصم · تلاوة آية آية والسورة كاملة',
      ayahAudio: [
        { name: 'عبدالرشيد صوفي', id: 275 },
        { name: 'عبد الحكيم عبد اللطيف الأزهري', id: 276 }
      ],
      audio: [
        { name: 'أحمد ديبان', server: 'https://cdn.mp3quran.net/audio/ahmad-deeban/r2/' },
        { name: 'علي الحذيفي', server: 'https://cdn.mp3quran.net/audio/ali-hudhaifi/r3/' },
        { name: 'صابر عبدالحكم', server: 'https://cdn.mp3quran.net/audio/saber-abdulhakam/r7/' }
      ] },
    { id: 'doori', name: 'الدوري عن أبي عمرو', short: 'الدوري', font: 'Doori', file: 'data/riwayat/doori.json',
      note: 'رواية الدوري عن أبي عمرو · تلاوة السورة كاملة', audio: [
        { name: 'محمود خليل الحصري', server: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r4/' },
        { name: 'الفاتح محمد الزبير', server: 'https://cdn.mp3quran.net/audio/fateh-zubair/r1/' },
        { name: 'أحمد ديبان', server: 'https://cdn.mp3quran.net/audio/ahmad-deeban/r6/' },
        { name: 'مفتاح السلطني', server: 'https://cdn.mp3quran.net/audio/muftah-saltani/r1/' },
        { name: 'نورين محمد صديق', server: 'https://cdn.mp3quran.net/audio/noreen-siddiq/r1/' }
      ] },
    { id: 'soosi', name: 'السوسي عن أبي عمرو', short: 'السوسي', font: 'Soosi', file: 'data/riwayat/soosi.json',
      note: 'رواية السوسي عن أبي عمرو · تلاوة السورة كاملة', audio: [
        { name: 'عبدالرشيد صوفي', server: 'https://cdn.mp3quran.net/audio/abdulrasheed-sufi/r2/' }
      ] },
    { id: 'bazzi', name: 'البزي عن ابن كثير', short: 'البزي', font: 'Bazzi', file: 'data/riwayat/bazzi.json',
      note: 'رواية البزي عن ابن كثير · تلاوة آية آية والسورة كاملة',
      ayahAudio: [
        { name: 'محمد عبدالحكيم سعيد العبدالله', id: 268 }
      ],
      audio: [
        { name: 'أحمد ديبان', server: 'https://cdn.mp3quran.net/audio/ahmad-deeban/r4/' },
        { name: 'عكاشة كميني', server: 'https://cdn.mp3quran.net/audio/okasha-kameny/r2/' }
      ] },
    { id: 'qumbul', name: 'قنبل عن ابن كثير', short: 'قنبل', font: 'Qumbul', file: 'data/riwayat/qumbul.json',
      note: 'رواية قنبل عن ابن كثير · تلاوة السورة كاملة', audio: [
        { name: 'أحمد ديبان', server: 'https://cdn.mp3quran.net/audio/ahmad-deeban/r3/' }
      ] }
  ],
  get(id) { return window.RW.list.find(r => r.id === id) || window.RW.list[0]; },
  /* التلاوة آية آية لكل رواية (ملفات quranpedia) — بترقيم آيات نفس الرواية */
  ayahAudioOf(id) {
    const R = window.RW.get(id);
    return (R && R.ayahAudio && R.ayahAudio.length) ? R.ayahAudio : null;
  },
  ayahUrl(recId, s, a) {
    const p = n => String(n).padStart(3, '0');
    return 'https://files.quranpedia.net/recitations/' + recId + '/' + p(s) + p(a) + '.mp3';
  },
  /* خريطة آية الرواية إلى آية حفص المطابقة (للتفسير ومعاني الكلمات) */
  hafsMaps: {},
  async hafsMap(id) {
    if (this.hafsMaps[id]) return this.hafsMaps[id];
    try {
      const m = await fetch('data/riwayat/hafsm/' + id + '.json').then(r => r.json());
      this.hafsMaps[id] = m;
      return m;
    } catch (e) { return null; }
  },
  async hafsKey(id, s, a) {
    const m = await this.hafsMap(id);
    if (!m || !m[s] || !m[s][a - 1]) return s + ':' + a;
    return s + ':' + m[s][a - 1];
  },
  ayahRec(id) {
    const list = window.RW.ayahAudioOf(id);
    if (!list) return null;
    let pick = 0;
    try { pick = parseInt(localStorage.getItem('ay.ayahRec.' + id) || '0', 10) || 0; } catch (e) {}
    if (pick < 0 || pick >= list.length) pick = 0;
    return { list, i: pick, rec: list[pick] };
  }
};

window.RWP = {
  store: {},
  au: null,
  rec: 0,
  playing: false,

  pageKey() {
    const AY = window.AY;
    return AY.state.rw === 'hafs' ? AY.LS.page : AY.LS.page + '.' + AY.state.rw;
  },

  async data(id) {
    if (this.store[id]) return this.store[id];
    const R = window.RW.get(id);
    const d = await fetch(R.file).then(r => r.json());
    this.store[id] = d;
    return d;
  },

  /* عرض صفحة برواية غير حفص، بنفس شكل بيانات الصفحة حتى تعمل التظليل والتنقل */
  async load(n) {
    const AY = window.AY, id = AY.state.rw, R = window.RW.get(id);
    const d = await this.data(id);
    n = Math.min(d.t, Math.max(1, n));
    const page = d.pg[String(n)] || [];
    const blocks = [];
    let cur = [];
    const flush = () => { if (cur.length) { blocks.push({ t: 'txt', w: cur }); cur = []; } };
    page.forEach(pair => {
      const k = pair[0], txt = pair[1];
      const s = +k.split(':')[0], a = +k.split(':')[1];
      if (a === 1) { flush(); blocks.push({ t: 'hdr', s }); if (s !== 9 && d.bsm && !(s === 1 && d.b1)) blocks.push({ t: 'bsm' }); }
      txt.split(/\s+/).filter(Boolean).forEach(w => cur.push([k, w, 0]));
      cur.push([k, '', 1]);
    });
    flush();
    const total = blocks.filter(b => b.t === 'txt').reduce((a, b) => a + b.w.length, 0);
    const wide = AY.mushafInner().clientWidth > 820;
    const per = Math.max(6, Math.round(total / (wide ? 21 : 13)));
    const L = [];
    blocks.forEach(b => {
      if (b.t !== 'txt') { L.push(b); return; }
      for (let i = 0; i < b.w.length; i += per) L.push({ t: 'txt', w: b.w.slice(i, i + per) });
    });
    const juz = d.pj[String(n)] || 1;
    const data = { p: n, j: juz, L };
    AY.state.page = n;
    AY.state.data = data;
    AY.state.cache.set(n, data);

    let html = '';
    L.forEach(l => {
      if (l.t === 'hdr') {
        const s = AY.state.meta.surahs[l.s - 1];
        const nm = s ? s.name : '';
        html += `<div class="hdr" data-plain="${AY.esc(nm)}" data-font="Plex Ar" data-scale="0.56">${AY.esc(nm)}</div>`;
      } else if (l.t === 'bsm') {
        html += `<div class="ln bism" data-plain="${AY.esc(d.bsm)}" data-font="${R.font}" data-scale="1">${AY.esc(d.bsm)}</div>`;
      } else {
        const parts = l.w.map(t => t[2] ? AY.anumHTML(t[0]) : `<span class="wd" data-v="${t[0]}">${AY.esc(t[1])}</span>`);
        const last = l.w[l.w.length - 1];
        const plain = l.w.filter(t => !t[2]).map(t => t[1]).join(' ') + ' ' + (last ? last[0].split(':')[1] : '');
        html += `<div class="ln" data-plain="${AY.esc(plain)}" data-font="${R.font}" data-scale="1">${parts.join(' ')}</div>`;
      }
    });
    const inner = AY.mushafInner();
    inner.innerHTML = html;
    inner.dataset.few = L.length < 15 ? '1' : '0';

    const chipEl = document.getElementById('rwName');
    if (chipEl) chipEl.textContent = R.short;
    const firstKey = page.length ? page[0][0] : '1:1';
    const s = AY.state.meta.surahs[+firstKey.split(':')[0] - 1];
    const q = sel => document.querySelector(sel);
    if (q('#tbSurah')) q('#tbSurah').textContent = s ? s.short : '';
    if (q('#tbJuz')) q('#tbJuz').textContent = 'الجزء ' + juz;
    if (q('#tbPage')) q('#tbPage').textContent = n + ' / ' + d.t;
    if (q('#bandSurah')) q('#bandSurah').textContent = s ? `سورة ${s.short}` : '';
    if (q('#bandPage')) q('#bandPage').textContent = n;
    if (q('#bandJuz')) q('#bandJuz').textContent = `الجزء ${juz}`;
    if (q('#pgNum')) q('#pgNum').textContent = n;
    if (q('#pgFoot')) q('#pgFoot').textContent = `${R.name} · الجزء ${juz} · صفحة ${n}`;
    if (q('#progFill')) q('#progFill').style.width = (n / d.t * 100).toFixed(2) + '%';
    if (q('#pgProg')) q('#pgProg').style.width = (n / d.t * 100).toFixed(1) + '%';
    const tb = document.querySelector('.toolbar');
    if (tb) { tb.dataset.label = 'صفحة ' + n; const pill = document.getElementById('tbPill'); if (pill) pill.textContent = tb.dataset.label; }
    AY.write(this.pageKey(), n);
    try { history.replaceState(null, '', `#p=${n}&rw=${id}`); } catch (e) {}
    AY.fit();
    /* لو النص طلع أطول من الصفحة، صغّر المقاس لحد ما يدخل */
    const shrink = () => {
      for (let i = 0; i < 10 && inner.scrollHeight > inner.clientHeight + 1; i++) {
        const cur = parseFloat(getComputedStyle(inner).getPropertyValue('--qfs')) || 18;
        const next = Math.max(7, cur * (inner.clientHeight / inner.scrollHeight) * 0.96);
        if (Math.abs(next - cur) < 0.08) break;
        inner.style.setProperty('--qfs', next.toFixed(2) + 'px');
      }
    };
    requestAnimationFrame(shrink);
    setTimeout(shrink, 120);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(shrink).catch(() => {});
  },

  /* خريطة الآية → صفحتها في الرواية الحالية */
  keyPage(id) {
    if (this.kp && this.kp.id === id) return this.kp.map;
    const d = this.store[id];
    const m = {};
    Object.keys(d.pg).forEach(p => d.pg[p].forEach(pair => { const k = pair[0]; if (!(k in m)) m[k] = +p; }));
    this.kp = { id, map: m };
    return m;
  },
  async pageOf(s, a) {
    const id = window.AY.state.rw;
    const d = await this.data(id);
    const m = this.keyPage(id);
    return m[s + ':' + a] || d.sp[s] || 1;
  },

  set(id) {
    const AY = window.AY;
    if (!window.RW.get(id) || AY.state.rw === id) { this.closePicker(); return; }
    AY.state.rw = id;
    AY.write(AY.LS.rw, id);
    document.documentElement.dataset.rw = id;
    document.documentElement.dataset.ayah = (window.RW.ayahAudioOf && window.RW.ayahAudioOf(id)) ? '1' : '0';
    const chip = document.getElementById('rwName');
    if (chip) chip.textContent = window.RW.get(id).short;
    AY.state.cache.clear();
    AY.state.data = null;
    this.closePicker();
    this.stop();
    const saved = parseInt(AY.read(this.pageKey(), 0), 10);
    AY.loadPage(saved || AY.state.page, true);
  },

  /* ---------- اختيار القراءة ---------- */
  openPicker() {
    let m = document.getElementById('rwModal');
    if (!m) {
      m = document.createElement('div');
      m.id = 'rwModal';
      m.className = 'rw-modal';
      m.hidden = true;
      document.body.appendChild(m);
    }
    const cur = window.AY.state.rw;
    m.innerHTML = `<div class="rw-sheet">
      <div class="rw-hd"><b>القراءة</b><button type="button" id="rwClose" aria-label="إغلاق">×</button></div>
      <p class="rw-note">النص بخط مصحف مجمع الملك فهد لطباعة المصحف الشريف لكل رواية. التلاوة لكل رواية سورة كاملة.</p>
      <div class="rw-list">${window.RW.list.map(r => `<button type="button" class="rw-item${r.id === cur ? ' on' : ''}" data-rw="${r.id}">
        <b>${r.name}</b><span>${r.note}</span></button>`).join('')}</div>
    </div>`;
    m.hidden = false;
    m.addEventListener('click', e => {
      if (e.target === m || e.target.closest('#rwClose')) { this.closePicker(); return; }
      const it = e.target.closest('[data-rw]');
      if (it) this.set(it.dataset.rw);
    }, { once: true });
  },
  closePicker() {
    const m = document.getElementById('rwModal');
    if (m) m.hidden = true;
  },

  /* ---------- سماع السورة كاملة ---------- */
  curSurah() {
    const AY = window.AY;
    const L = (AY.state.data && AY.state.data.L) || [];
    for (const l of L) if (l.t === 'txt' && l.w.length) return +l.w[0][0].split(':')[0];
    return 1;
  },
  listenHTML() {
    const AY = window.AY, R = window.RW.get(AY.state.rw);
    const s = this.curSurah();
    const su = AY.state.meta.surahs[s - 1];
    const sname = su ? su.short : '';
    const aa = R.ayahAudio && R.ayahAudio.length ? R.ayahAudio : null;
    const pick = aa ? (window.RW.ayahRec(AY.state.rw) || { i: 0 }) : null;
    const ayahBlock = aa ? `<div class="rw-card rw-ayahcard">
        <div class="rw-ttl">الآية المختارة · تلاوة آية آية</div>
        <div class="reciters">${aa.map((a, i) => `<button class="rec${i === pick.i ? ' on' : ''}" type="button" data-rwayah="${i}">${AY.esc(a.name)}</button>`).join('')}</div>
        <button class="rw-play" id="rwAyahPlay" type="button">اسمع الآية</button>
        <p class="rw-msg">آية آية برواية ${R.name}، بترقيم آيات الرواية نفسها.</p>
      </div>` : '';
    return `<h4>القراءة: ${R.name}</h4>` + ayahBlock + `
      <div class="rw-card">
        <div class="rw-ttl">سورة ${sname} كاملة</div>
        <div class="reciters">${R.audio.map((a, i) => `<button class="rec${i === this.rec ? ' on' : ''}" type="button" data-rwaudio="${i}">${AY.esc(a.name)}</button>`).join('')}</div>
        <button class="rw-play" id="rwPlay" type="button">${this.playing ? 'إيقاف' : 'اسمع السورة'}</button>
        <div class="rw-bar"><i id="rwFill"></i></div>
        <div class="rw-time" id="rwTime">0:00</div>
        <p class="rw-msg">تلاوة السورة كاملة برواية ${R.name}.${aa ? '' : ' سماع آية آية متاح على حفص وورش وشعبة والبزي.'}</p>
      </div>
      <div class="src-line">النص: مجمع الملك فهد · التلاوة: mp3quran.net${aa ? ' · آية آية: quranpedia.net' : ''}</div>`;
  },
  wire() {
    if (this._wired) return;
    this._wired = true;
    const AY = window.AY;
    const body = document.getElementById('ayahBody');
    if (!body) return;
    body.addEventListener('click', e => {
      if (e.target.closest('#rwPlay')) { this.toggle(); return; }
      const ya = e.target.closest('[data-rwayah]');
      if (ya) {
        const i = parseInt(ya.dataset.rwayah, 10) || 0;
        try { localStorage.setItem('ay.ayahRec.' + AY.state.rw, String(i)); } catch (err) {}
        AY.renderBody();
        return;
      }
      if (e.target.closest('#rwAyahPlay')) {
        const k = AY.state.verse || '';
        const parts = k.split(':').map(Number);
        if (parts[0] && window.AYHub && window.AYHub.playAyah) window.AYHub.playAyah(parts[0], parts[1] || 1);
        return;
      }
      const b = e.target.closest('[data-rwaudio]');
      if (!b) return;
      this.rec = parseInt(b.dataset.rwaudio, 10) || 0;
      const was = this.playing;
      this.stop();
      AY.renderBody();
      if (was) setTimeout(() => this.toggle(), 60);
    });
  },
  ensure() {
    if (this.au) return this.au;
    this.au = new Audio();
    this.au.preload = 'none';
    const fill = () => { const f = document.getElementById('rwFill'); if (f && this.au.duration) f.style.width = (this.au.currentTime / this.au.duration * 100) + '%'; };
    const time = () => {
      const t = document.getElementById('rwTime');
      if (!t) return;
      const f = v => Math.floor(v / 60) + ':' + String(Math.floor(v % 60)).padStart(2, '0');
      t.textContent = f(this.au.currentTime || 0) + ' / ' + (this.au.duration ? f(this.au.duration) : '—');
    };
    this.au.addEventListener('timeupdate', () => { fill(); time(); });
    this.au.addEventListener('loadedmetadata', time);
    this.au.addEventListener('ended', () => { this.playing = false; this.paint(); });
    this.au.addEventListener('pause', () => { this.playing = false; this.paint(); });
    this.au.addEventListener('play', () => { this.playing = true; this.paint(); });
    return this.au;
  },
  paint() {
    const b = document.getElementById('rwPlay');
    if (b) b.textContent = this.playing ? 'إيقاف' : 'اسمع السورة';
  },
  toggle() {
    const AY = window.AY, R = window.RW.get(AY.state.rw);
    const au = this.ensure();
    if (this.playing) { au.pause(); return; }
    const s = this.curSurah();
    const server = (R.audio[this.rec] || R.audio[0]).server;
    const url = server + String(s).padStart(3, '0') + '.mp3';
    if (au.src !== url) au.src = url;
    au.play().catch(() => { this.playing = false; this.paint(); });
  },
  stop() { if (this.au) { this.au.pause(); } this.playing = false; this.paint(); }
};

/* ربط شريحة القراءة في الشريط العلوي */
document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('btnRw');
  if (btn) btn.addEventListener('click', () => window.RWP.openPicker());
});

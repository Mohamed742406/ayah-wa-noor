/* ===== آية ونور — ميزات إضافية «أدواتي» =====
   ١) نسخة احتياطية من بياناتي (تصدير/استيراد JSON محلي)
   ٢) بطاقة آية للمشاركة (Canvas + PNG + Web Share)
   ٣) ختمة بتاريخ انتهاء وخطة تعويض هادية
   كله محلي: مفيش حسابات ولا خوادم، والبيانات في localStorage بس.
   الملف ده ما بيعدّلش أي حاجة في باقي الموقع؛ بيضيف زر ولوحة بس. */
(function () {
  'use strict';

  /* ---------- منطق نقي (قابل للاختبار بره المتصفح) ---------- */
  var TOTAL_PAGES = 604;
  var BACKUP_APP = 'ayah-wa-noor';
  var BACKUP_VERSION = 1;
  var KEY_PREFIXES = ['mushaf.', 'ay.']; /* مفاتيح الموقع في localStorage */
  var PLAN_KEY = 'mushaf.khatmaPlan';

  function isSiteKey(k) {
    return typeof k === 'string' && KEY_PREFIXES.some(function (p) { return k.indexOf(p) === 0; });
  }

  /* بناء كائن النسخة الاحتياطية من خريطة مفاتيح/قيم */
  function buildBackup(entries, nowISO) {
    var keys = {};
    Object.keys(entries).forEach(function (k) {
      if (isSiteKey(k) && typeof entries[k] === 'string') keys[k] = entries[k];
    });
    return { app: BACKUP_APP, kind: 'backup', version: BACKUP_VERSION, exportedAt: nowISO, keys: keys };
  }

  /* التحقق من ملف مستورد؛ بيرجع {ok, error?, keys?, exportedAt?, version?} */
  function validateBackup(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, error: 'الملف مش نسخة احتياطية صالحة.' };
    if (obj.app !== BACKUP_APP || obj.kind !== 'backup') return { ok: false, error: 'الملف ده مش نسخة احتياطية من «آية ونور».' };
    if (typeof obj.version !== 'number' || obj.version < 1 || obj.version > BACKUP_VERSION) {
      return { ok: false, error: 'إصدار النسخة (' + obj.version + ') أحدث من اللي الموقع يعرفه. حدّث الموقع الأول.' };
    }
    if (!obj.keys || typeof obj.keys !== 'object' || Array.isArray(obj.keys)) return { ok: false, error: 'النسخة فاضية أو تالفة.' };
    var keys = {}, bad = 0;
    Object.keys(obj.keys).forEach(function (k) {
      if (isSiteKey(k) && typeof obj.keys[k] === 'string') keys[k] = obj.keys[k]; else bad++;
    });
    if (!Object.keys(keys).length) return { ok: false, error: 'مفيش بيانات صالحة جوه الملف.' };
    return { ok: true, keys: keys, exportedAt: obj.exportedAt || null, version: obj.version, ignored: bad };
  }

  /* دمج آمن: قيم الملف تكسب، وأي مفتاح حالي مش موجود في الملف يفضل زي ما هو (مفيش حذف) */
  function mergeKeys(current, incoming) {
    var out = {}, added = 0, replaced = 0;
    Object.keys(current).forEach(function (k) { out[k] = current[k]; });
    Object.keys(incoming).forEach(function (k) {
      if (!isSiteKey(k)) return;
      if (Object.prototype.hasOwnProperty.call(out, k)) { if (out[k] !== incoming[k]) replaced++; }
      else added++;
      out[k] = incoming[k];
    });
    return { merged: out, added: added, replaced: replaced };
  }

  /* ---------- تواريخ (محلية، من غير مشاكل مناطق زمنية) ---------- */
  function dateKey(d) {
    var p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function parseKey(key) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ''));
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return (d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3]) ? d : null;
  }
  function diffDays(fromKey, toKey) { /* أيام كاملة من from إلى to */
    var a = parseKey(fromKey), b = parseKey(toKey);
    if (!a || !b) return null;
    return Math.round((b - a) / 86400000);
  }

  /* ---------- حسابات الختمة ----------
     plan: {startPage, endDate, done:{'YYYY-MM-DD': عدد صفحات}}
     الصفحات بتتقرأ من startPage لحد 604. اللي فات بيتوزع على الأيام الباقية
     تلقائيًا لأن المطلوب اليومي بيتحسب كل يوم من الباقي الفعلي. */
  function planCalc(plan, today) {
    var startPage = Math.min(TOTAL_PAGES, Math.max(1, parseInt(plan.startPage, 10) || 1));
    var totalToRead = TOTAL_PAGES - startPage + 1;
    var doneTotal = 0, doneToday = 0;
    Object.keys(plan.done || {}).forEach(function (d) {
      var n = Math.max(0, parseInt(plan.done[d], 10) || 0);
      doneTotal += n;
      if (d === today) doneToday = n;
    });
    doneTotal = Math.min(doneTotal, totalToRead);
    var remaining = totalToRead - doneTotal;              /* صفحات لسه ما اتقرتش */
    var nextPage = remaining > 0 ? startPage + doneTotal : null; /* أول صفحة جاية */
    var span = diffDays(today, plan.endDate);             /* 0 = الانتهاء النهاردة */
    var daysLeft = span === null ? null : span + 1;       /* شامل النهاردة ويوم الانتهاء */
    var finished = remaining === 0;
    var overdue = !finished && daysLeft !== null && daysLeft <= 0;
    /* ورد النهاردة ثابت طول اليوم: بيتحسب من باقي أول اليوم (الباقي + اللي خلص النهاردة) */
    var todayTarget = 0;
    if (!finished && daysLeft > 0) todayTarget = Math.min(remaining + doneToday, Math.ceil((remaining + doneToday) / daysLeft));
    if (overdue) todayTarget = remaining;
    var todayLeft = Math.max(0, todayTarget - doneToday);
    return {
      startPage: startPage, totalToRead: totalToRead, doneTotal: doneTotal, doneToday: doneToday,
      remaining: remaining, nextPage: nextPage, daysLeft: daysLeft,
      finished: finished, overdue: overdue,
      todayTarget: todayTarget, todayLeft: todayLeft,
      pct: totalToRead ? Math.round(doneTotal / totalToRead * 100) : 100
    };
  }

  /* لفّ نص الآية على أسطر بعرض معين؛ measure(text) بترجع العرض بالبكسل.
     النص نفسه ما بيتغيّرش حرفيًا — بنقسّم على المسافات بس للرسم. */
  function wrapLines(text, maxWidth, measure) {
    var words = String(text).split(' ').filter(Boolean);
    var lines = [], cur = '';
    words.forEach(function (w) {
      var trial = cur ? cur + ' ' + w : w;
      if (cur && measure(trial) > maxWidth) { lines.push(cur); cur = w; }
      else cur = trial;
    });
    if (cur) lines.push(cur);
    return lines;
  }

  var PURE = {
    TOTAL_PAGES: TOTAL_PAGES, BACKUP_VERSION: BACKUP_VERSION, PLAN_KEY: PLAN_KEY,
    isSiteKey: isSiteKey, buildBackup: buildBackup, validateBackup: validateBackup,
    mergeKeys: mergeKeys, dateKey: dateKey, parseKey: parseKey, diffDays: diffDays,
    planCalc: planCalc, wrapLines: wrapLines
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = PURE; return; }
  if (typeof document === 'undefined' || window.__awfLoaded) return;
  window.__awfLoaded = true;

  /* ---------- أدوات واجهة ---------- */
  var AR = '٠١٢٣٤٥٦٧٨٩';
  var toAr = function (n) { return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; }); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var stripT = function (t) { return String(t || '').replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, ''); };
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var todayKey = function () { return dateKey(new Date()); };
  var fmtDate = function (key) {
    var d = parseKey(key);
    if (!d) return key || '';
    try { return d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }
    catch (e) { return key; }
  };
  var svg = function (paths) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + paths + '</svg>';
  };
  var IC = {
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18.5 15.5l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    down: '<path d="M12 4v10M8 11l4 4 4-4M5 19h14"/>',
    up: '<path d="M12 14V4M8 7l4-4 4 4M5 19h14"/>',
    share: '<circle cx="6" cy="12" r="2.5"/><circle cx="17.5" cy="5.5" r="2.5"/><circle cx="17.5" cy="18.5" r="2.5"/><path d="M8.2 10.8l7-4M8.2 13.2l7 4"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    book: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5A1.5 1.5 0 0 0 20 18.5z"/>'
  };

  function readLS() {
    var out = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (isSiteKey(k)) out[k] = localStorage.getItem(k);
      }
    } catch (e) {}
    return out;
  }
  function downloadBlob(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  /* ---------- بناء اللوحة ---------- */
  var fab = document.createElement('button');
  fab.type = 'button'; fab.className = 'awf-fab';
  fab.setAttribute('aria-label', 'أدواتي: الختمة وبطاقة الآية والنسخة الاحتياطية');
  fab.innerHTML = svg(IC.spark) + '<span>أدواتي</span>';

  var scrim = document.createElement('div');
  scrim.className = 'awf-scrim';

  var panel = document.createElement('section');
  panel.className = 'awf-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'أدواتي');
  panel.setAttribute('aria-hidden', 'true');
  panel.innerHTML =
    '<div class="awf-grip"></div>' +
    '<div class="awf-head"><b>أدواتي<small>كلها على جهازك بس — من غير حسابات ولا خوادم</small></b>' +
    '<button type="button" class="awf-x" data-awf-close aria-label="إغلاق">' + svg(IC.close) + '</button></div>' +
    '<div class="awf-tabs" role="tablist">' +
      '<button type="button" class="awf-tab awf-on" data-awf-tab="khatma">ختمة بتاريخ</button>' +
      '<button type="button" class="awf-tab" data-awf-tab="card">بطاقة آية</button>' +
      '<button type="button" class="awf-tab" data-awf-tab="backup">نسخة احتياطية</button>' +
    '</div>' +
    '<div class="awf-body">' +
      '<div class="awf-sec awf-on" data-awf-sec="khatma"></div>' +
      '<div class="awf-sec" data-awf-sec="card"></div>' +
      '<div class="awf-sec" data-awf-sec="backup"></div>' +
    '</div>';

  function mount() {
    document.body.appendChild(fab);
    document.body.appendChild(scrim);
    document.body.appendChild(panel);
    renderBackup(); renderCard(); renderKhatma();
  }
  function openPanel(tab) {
    if (tab) switchTab(tab);
    scrim.classList.add('awf-on'); panel.classList.add('awf-on');
    panel.setAttribute('aria-hidden', 'false');
    if (tab === 'card') refreshCardDefault();
    if (tab === 'khatma') renderKhatma();
  }
  function closePanel() {
    scrim.classList.remove('awf-on'); panel.classList.remove('awf-on');
    panel.setAttribute('aria-hidden', 'true');
  }
  function switchTab(name) {
    panel.querySelectorAll('[data-awf-tab]').forEach(function (b) { b.classList.toggle('awf-on', b.dataset.awfTab === name); });
    panel.querySelectorAll('[data-awf-sec]').forEach(function (s) { s.classList.toggle('awf-on', s.dataset.awfSec === name); });
  }
  fab.addEventListener('click', function () { openPanel(); renderKhatma(); refreshCardDefault(); });
  scrim.addEventListener('click', closePanel);
  panel.addEventListener('click', function (ev) {
    if (ev.target.closest('[data-awf-close]')) closePanel();
    var t = ev.target.closest('[data-awf-tab]');
    if (t) { switchTab(t.dataset.awfTab); if (t.dataset.awfTab === 'card') refreshCardDefault(); }
  });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') closePanel(); });

  /* ================= ١) النسخة الاحتياطية ================= */
  var pendingImport = null; /* {keys, exportedAt} بعد التحقق وقبل التأكيد */

  function renderBackup() {
    var el = $('[data-awf-sec="backup"]', panel);
    var count = Object.keys(readLS()).length;
    el.innerHTML =
      '<h3>نسخة احتياطية من بياناتي</h3>' +
      '<p>علاماتك وملاحظاتك وورد الحفظ وإعداداتك محفوظة على الجهاز ده بس. ' +
      'نزّلها في ملف واحد، ولو غيّرت الموبايل أو المتصفح استوردها ترجع زي ما كانت.</p>' +
      '<div class="awf-row"><button type="button" class="awf-btn" data-awf-export>' + svg(IC.down) +
        'تنزيل نسختي (' + toAr(count) + ' بند)</button>' +
      '<button type="button" class="awf-btn awf-ghost" data-awf-import-btn>' + svg(IC.up) + 'استيراد نسخة</button></div>' +
      '<input type="file" accept=".json,application/json" data-awf-file hidden>' +
      '<div data-awf-import-zone></div>' +
      '<div class="awf-msg" data-awf-backup-msg></div>' +
      '<div class="awf-note">خصوصيتك: الملف فيه بياناتك الشخصية في الموقع (علامات، ملاحظات تدبّر، إعدادات). ' +
      'احفظه في مكان آمن وما تبعتهوش لحد. الاستيراد بيدمج بهدوء: بيضيف ويحدّث اللي في الملف، ' +
      'وما بيمسحش أي حاجة موجودة عندك مش موجودة في الملف.</div>';
    $('[data-awf-export]', el).addEventListener('click', exportBackup);
    var fileIn = $('[data-awf-file]', el);
    $('[data-awf-import-btn]', el).addEventListener('click', function () { fileIn.click(); });
    fileIn.addEventListener('change', function () {
      if (fileIn.files && fileIn.files[0]) readImportFile(fileIn.files[0]);
      fileIn.value = '';
    });
  }
  function backupMsg(text, ok) {
    var m = $('[data-awf-backup-msg]', panel);
    if (m) { m.textContent = text; m.className = 'awf-msg ' + (ok ? 'awf-ok' : 'awf-err'); }
  }
  function exportBackup() {
    var data = buildBackup(readLS(), new Date().toISOString());
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    downloadBlob(blob, 'ayah-wa-noor-backup-' + todayKey() + '.json');
    backupMsg('اتنزّلت نسختك (' + toAr(Object.keys(data.keys).length) + ' بند). احفظها في مكان آمن.', true);
  }
  function readImportFile(file) {
    var zone = $('[data-awf-import-zone]', panel);
    zone.innerHTML = ''; pendingImport = null;
    file.text().then(function (txt) {
      var obj;
      try { obj = JSON.parse(txt); } catch (e) { backupMsg('الملف مش JSON صالح — اتأكد إنه ملف النسخة الاحتياطية نفسه.', false); return; }
      var v = validateBackup(obj);
      if (!v.ok) { backupMsg(v.error, false); return; }
      var cur = readLS();
      var m = mergeKeys(cur, v.keys);
      pendingImport = v;
      var when = v.exportedAt ? fmtDate(String(v.exportedAt).slice(0, 10)) : 'تاريخ غير معروف';
      zone.innerHTML =
        '<div class="awf-confirm"><p>دي نسخة من <b>' + esc(when) + '</b> فيها <b>' + toAr(Object.keys(v.keys).length) + ' بند</b>: ' +
        toAr(m.added) + ' جديد و' + toAr(m.replaced) + ' هيتحدّث بقيم الملف، والباقي عندك هيفضل زي ما هو من غير حذف. نكمّل؟</p>' +
        '<label class="awf-check"><input type="checkbox" data-awf-safety checked>' +
        '<span>نزّل نسخة من بياناتي الحالية الأول (احتياطي قبل الاستبدال)</span></label>' +
        '<div class="awf-row"><button type="button" class="awf-btn" data-awf-import-yes>' + svg(IC.check) + 'أيوه، استورد</button>' +
        '<button type="button" class="awf-btn awf-ghost" data-awf-import-no>إلغاء</button></div></div>';
      backupMsg('', true);
      $('[data-awf-import-no]', zone).addEventListener('click', function () { zone.innerHTML = ''; pendingImport = null; });
      $('[data-awf-import-yes]', zone).addEventListener('click', function () {
        if ($('[data-awf-safety]', zone).checked) exportBackup();
        applyImport();
      });
    }).catch(function () { backupMsg('ما قدرناش نقرا الملف. جرّب تاني.', false); });
  }
  function applyImport() {
    if (!pendingImport) return;
    var failed = 0, applied = 0;
    Object.keys(pendingImport.keys).forEach(function (k) {
      try { localStorage.setItem(k, pendingImport.keys[k]); applied++; } catch (e) { failed++; }
    });
    pendingImport = null;
    $('[data-awf-import-zone]', panel).innerHTML =
      '<div class="awf-row"><button type="button" class="awf-btn awf-wide" data-awf-reload>إعادة تحميل الصفحة لتطبيق بياناتي</button></div>';
    $('[data-awf-reload]', panel).addEventListener('click', function () { location.reload(); });
    backupMsg('تم الاستيراد: ' + toAr(applied) + ' بند اتطبّق' + (failed ? ' و' + toAr(failed) + ' فشل (مساحة التخزين مليانة غالبًا)' : '') +
      '. أعد تحميل الصفحة عشان الإعدادات والعلامات تظهر.', !failed);
    renderKhatma();
  }

  /* ================= ٢) بطاقة آية للمشاركة ================= */
  var ayatCache = null, metaCache = null, cardState = { surah: 1, ayah: 1, blob: null, fileName: '' };

  function loadAyat() {
    if (!ayatCache) ayatCache = fetch('data/ayat.json').then(function (r) { return r.json(); });
    return ayatCache;
  }
  function loadMeta() {
    if (window.AY && AY.state && AY.state.meta) return Promise.resolve(AY.state.meta);
    if (!metaCache) metaCache = fetch('data/meta.json').then(function (r) { return r.json(); });
    return metaCache;
  }
  /* الآية الحالية: المفتوحة في لوحة الآية، وإلا أول آية في الصفحة الظاهرة */
  function currentRef(ayat) {
    try {
      if (window.AY && AY.state && AY.state.verse) {
        var p = String(AY.state.verse).split(':');
        if (+p[0] >= 1 && +p[1] >= 1) return { surah: +p[0], ayah: +p[1] };
      }
      var page = (window.AY && AY.state && AY.state.page) || parseInt((JSON.parse(localStorage.getItem('mushaf.page') || '1')), 10) || 1;
      for (var i = 0; i < ayat.length; i++) if (ayat[i][2] === page) return { surah: ayat[i][0], ayah: ayat[i][1] };
    } catch (e) {}
    return { surah: 1, ayah: 1 };
  }
  function findAyah(ayat, s, a) {
    for (var i = 0; i < ayat.length; i++) if (ayat[i][0] === s && ayat[i][1] === a) return ayat[i][3];
    return null;
  }

  function renderCard() {
    var el = $('[data-awf-sec="card"]', panel);
    el.innerHTML =
      '<h3>بطاقة آية للمشاركة</h3>' +
      '<p>صورة أنيقة بالآية اللي بتقراها دلوقتي، أو اختار أي آية. النص من مصحف الموقع حرفيًا.</p>' +
      '<div class="awf-2col">' +
        '<label class="awf-field"><span>السورة</span><select data-awf-surah aria-label="السورة"></select></label>' +
        '<label class="awf-field"><span>رقم الآية</span><input type="number" min="1" value="1" inputmode="numeric" data-awf-ayah aria-label="رقم الآية"></label>' +
      '</div>' +
      '<div class="awf-cardwrap"><canvas data-awf-canvas width="1080" height="1350"></canvas></div>' +
      '<div class="awf-row"><button type="button" class="awf-btn" data-awf-card-down>' + svg(IC.down) + 'تنزيل PNG</button>' +
      '<button type="button" class="awf-btn awf-ghost" data-awf-card-share>' + svg(IC.share) + 'مشاركة</button></div>' +
      '<div class="awf-msg" data-awf-card-msg></div>';
    var sel = $('[data-awf-surah]', el), num = $('[data-awf-ayah]', el);
    loadMeta().then(function (meta) {
      sel.innerHTML = meta.surahs.map(function (s) {
        return '<option value="' + s.n + '">' + toAr(s.n) + ' · ' + esc(stripT(s.short)) + '</option>';
      }).join('');
      sel.value = String(cardState.surah);
    }).catch(function () {});
    sel.addEventListener('change', function () { cardState.surah = +sel.value; clampAyah().then(drawCard); });
    num.addEventListener('change', function () { cardState.ayah = Math.max(1, parseInt(num.value, 10) || 1); clampAyah().then(drawCard); });
    $('[data-awf-card-down]', el).addEventListener('click', function () {
      ensureBlob().then(function (b) { if (b) downloadBlob(b, cardState.fileName); });
    });
    $('[data-awf-card-share]', el).addEventListener('click', shareCard);
  }
  function clampAyah() {
    return loadMeta().then(function (meta) {
      var s = meta.surahs[cardState.surah - 1];
      if (s) cardState.ayah = Math.min(s.ayahs, Math.max(1, cardState.ayah));
      var num = $('[data-awf-ayah]', panel);
      if (num) { num.value = cardState.ayah; if (s) num.max = s.ayahs; }
    }).catch(function () {});
  }
  function refreshCardDefault() {
    loadAyat().then(function (ayat) {
      var ref = currentRef(ayat);
      cardState.surah = ref.surah; cardState.ayah = ref.ayah;
      var sel = $('[data-awf-surah]', panel);
      if (sel && sel.options.length) sel.value = String(ref.surah);
      return clampAyah();
    }).then(drawCard).catch(function () { cardMsg('ما قدرناش نحمّل نص الآيات — اتأكد من الاتصال وجرّب تاني.', false); });
  }
  function cardMsg(text, ok) {
    var m = $('[data-awf-card-msg]', panel);
    if (m) { m.textContent = text; m.className = 'awf-msg ' + (ok ? 'awf-ok' : 'awf-err'); }
  }

  function drawCard() {
    return Promise.all([loadAyat(), loadMeta()]).then(function (res) {
      var ayat = res[0], meta = res[1];
      var text = findAyah(ayat, cardState.surah, cardState.ayah);
      var surah = meta.surahs[cardState.surah - 1];
      if (!text || !surah) { cardMsg('الآية دي مش موجودة — راجع رقم السورة والآية.', false); return; }
      cardState.text = text;
      cardState.ref = 'سورة ' + stripT(surah.short) + ' · الآية ' + toAr(cardState.ayah);
      cardState.fileName = 'ayah-' + cardState.surah + '-' + cardState.ayah + '.png';
      cardState.blob = null;
      var fonts = (document.fonts && document.fonts.load)
        ? Promise.all([document.fonts.load('64px Hafs', text), document.fonts.load('700 40px "Plex Ar"', 'آية ونور')]).catch(function () {})
        : Promise.resolve();
      return fonts.then(function () { paintCard(text, surah); cardMsg('', true); });
    }).catch(function () { cardMsg('ما قدرناش نرسم البطاقة — جرّب تاني.', false); });
  }

  function paintCard(text, surah) {
    var canvas = $('[data-awf-canvas]', panel);
    var W = 1080, pad = 110, maxTextW = W - pad * 2;
    var ctx = canvas.getContext('2d');
    /* اختيار حجم خط يناسب طول الآية، والبطاقة بتطول لو الآية طويلة */
    var size = 66, lines = [], lineH = 0;
    for (; size >= 34; size -= 4) {
      ctx.font = size + 'px Hafs, "Amiri Quran", serif';
      lines = wrapLines(text, maxTextW, function (t) { return ctx.measureText(t).width; });
      lineH = size * 1.95;
      if (lines.length * lineH <= 760) break;
    }
    var headH = 250, footH = 210;
    var H = Math.max(1080, Math.round(headH + lines.length * lineH + 130 + footH));
    canvas.width = W; canvas.height = H;
    ctx = canvas.getContext('2d');

    /* الخلفية الكريمية */
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#fdf9ee'); g.addColorStop(0.55, '#f8f0da'); g.addColorStop(1, '#f1e4c4');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    /* إطار ذهبي مزدوج ومعيّنات في الأركان */
    ctx.strokeStyle = '#a97f36'; ctx.lineWidth = 3;
    ctx.strokeRect(38, 38, W - 76, H - 76);
    ctx.strokeStyle = 'rgba(169,127,54,.45)'; ctx.lineWidth = 1.5;
    ctx.strokeRect(54, 54, W - 108, H - 108);
    ctx.fillStyle = '#a97f36';
    [[38, 38], [W - 38, 38], [38, H - 38], [W - 38, H - 38]].forEach(function (c) {
      ctx.save(); ctx.translate(c[0], c[1]); ctx.rotate(Math.PI / 4);
      ctx.fillRect(-11, -11, 22, 22); ctx.restore();
    });

    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    /* اسم الموقع وشعاره النصي */
    ctx.fillStyle = '#8a6a2f';
    ctx.font = '700 58px "Plex Ar", sans-serif';
    ctx.fillText('آية ونور', W / 2, 128);
    ctx.font = '500 30px "Plex Ar", sans-serif';
    ctx.fillStyle = 'rgba(138,106,47,.85)';
    ctx.fillText('المصحف وأحكام التجويد', W / 2, 182);
    ornament(ctx, W / 2, 228);

    /* نص الآية حرفيًا بخط المصحف */
    ctx.fillStyle = '#21352b';
    ctx.font = size + 'px Hafs, "Amiri Quran", serif';
    var y = headH + lineH / 2 + 16;
    lines.forEach(function (line) { ctx.fillText(line, W / 2, y); y += lineH; });

    /* مرجع السورة والآية */
    var refY = y + 42;
    ctx.font = '600 36px "Plex Ar", sans-serif';
    var refW = ctx.measureText(cardState.ref).width + 72;
    ctx.strokeStyle = 'rgba(169,127,54,.6)'; ctx.lineWidth = 1.5;
    roundRect(ctx, W / 2 - refW / 2, refY - 34, refW, 68, 34); ctx.stroke();
    ctx.fillStyle = '#8a6a2f';
    ctx.fillText(cardState.ref, W / 2, refY + 2);

    /* تذييل */
    ornament(ctx, W / 2, H - 128);
    ctx.font = '500 29px "Plex Ar", sans-serif';
    ctx.fillStyle = 'rgba(97,115,106,.95)';
    ctx.fillText('منصة «آية ونور» — المصحف وأحكام التجويد', W / 2, H - 84);
  }
  function ornament(ctx, cx, y) {
    ctx.save();
    ctx.strokeStyle = 'rgba(169,127,54,.65)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx - 150, y); ctx.lineTo(cx - 26, y);
    ctx.moveTo(cx + 26, y); ctx.lineTo(cx + 150, y); ctx.stroke();
    ctx.fillStyle = '#a97f36';
    ctx.translate(cx, y); ctx.rotate(Math.PI / 4); ctx.fillRect(-8, -8, 16, 16);
    ctx.restore();
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function ensureBlob() {
    if (cardState.blob) return Promise.resolve(cardState.blob);
    var canvas = $('[data-awf-canvas]', panel);
    return new Promise(function (resolve) {
      if (canvas.toBlob) canvas.toBlob(function (b) { cardState.blob = b; resolve(b); }, 'image/png');
      else resolve(null);
    });
  }
  function shareCard() {
    ensureBlob().then(function (blob) {
      var shareText = (cardState.text || '') + '\n— ' + (cardState.ref || '') + '\nمنصة آية ونور';
      var file = blob && window.File ? new File([blob], cardState.fileName, { type: 'image/png' }) : null;
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: 'آية ونور', text: shareText });
      }
      if (navigator.share) return navigator.share({ title: 'آية ونور', text: shareText });
      cardMsg('المشاركة المباشرة مش متاحة في المتصفح ده — نزّل الصورة وشاركها من جهازك.', false);
    }).catch(function (e) {
      if (e && e.name !== 'AbortError') cardMsg('ما تمتش المشاركة — جرّب تنزيل الصورة.', false);
    });
  }

  /* ================= ٣) ختمة بتاريخ انتهاء ================= */
  function readPlan() {
    try {
      var p = JSON.parse(localStorage.getItem(PLAN_KEY) || 'null');
      if (p && typeof p === 'object' && p.endDate && p.startPage) { p.done = p.done || {}; return p; }
    } catch (e) {}
    return null;
  }
  function savePlan(p) { try { localStorage.setItem(PLAN_KEY, JSON.stringify(p)); } catch (e) {} }
  function currentPageGuess() {
    try {
      if (window.AY && AY.state && AY.state.page) return AY.state.page;
      return Math.min(TOTAL_PAGES, Math.max(1, parseInt(JSON.parse(localStorage.getItem('mushaf.page') || '1'), 10) || 1));
    } catch (e) { return 1; }
  }

  function renderKhatma() {
    var el = $('[data-awf-sec="khatma"]', panel);
    if (!el) return;
    var plan = readPlan();
    if (!plan) { renderKhatmaSetup(el, null); return; }
    var c = planCalc(plan, todayKey());
    if (c.finished) {
      el.innerHTML =
        '<h3>ختمة بتاريخ انتهاء</h3>' +
        '<div class="awf-today"><div class="awf-today-n">تمّت الختمة، تقبّل الله منك<br>' +
        'قريت ' + toAr(c.totalToRead) + ' صفحة من صفحة ' + toAr(c.startPage) + ' لآخر المصحف.</div></div>' +
        '<div class="awf-row"><button type="button" class="awf-btn" data-awf-plan-new>بدء ختمة جديدة</button></div>';
      $('[data-awf-plan-new]', el).addEventListener('click', function () { renderKhatmaSetup(el, plan); });
      return;
    }
    var todayHtml;
    if (c.overdue) {
      todayHtml = 'عدّى تاريخ الانتهاء ولسه باقي <b>' + toAr(c.remaining) + ' صفحة</b>.<br>ما فيش مشكلة — مدّد التاريخ والباقي هيتوزع بهدوء.';
    } else if (c.todayLeft > 0) {
      todayHtml = 'ورد النهاردة: <b>' + toAr(c.todayTarget) + ' صفحة</b>' +
        (c.doneToday ? ' — خلصت منها ' + toAr(c.doneToday) + '، باقي عليك <b>' + toAr(c.todayLeft) + '</b>' : '') +
        '<br>من صفحة ' + toAr(c.nextPage) + ' لصفحة ' + toAr(Math.min(TOTAL_PAGES, c.nextPage + c.todayLeft - 1));
    } else {
      todayHtml = 'خلصت ورد النهاردة، أحسنت<br>أي قراءة زيادة هتخفف ورد الأيام الجاية.';
    }
    el.innerHTML =
      '<h3>ختمة بتاريخ انتهاء</h3>' +
      '<p>هدفك تخلص يوم <b>' + esc(fmtDate(plan.endDate)) + '</b>. لو فاتك يوم، الباقي بيتوزع على الأيام اللي فاضلة تلقائيًا من غير ضغط.</p>' +
      '<div class="awf-stats">' +
        '<div class="awf-stat"><b>' + toAr(c.remaining) + '</b><span>صفحة باقية</span></div>' +
        '<div class="awf-stat"><b>' + toAr(Math.max(0, c.daysLeft)) + '</b><span>يوم باقي</span></div>' +
        '<div class="awf-stat"><b>' + toAr(c.todayTarget) + '</b><span>المطلوب النهاردة</span></div>' +
      '</div>' +
      '<div class="awf-bar"><i style="width:' + c.pct + '%"></i></div>' +
      '<p class="awf-done-line">أنجزت ' + toAr(c.doneTotal) + ' من ' + toAr(c.totalToRead) + ' صفحة (' + toAr(c.pct) + '٪) · صفحتك الجاية ' + toAr(c.nextPage) + '</p>' +
      '<div class="awf-today"><div class="awf-today-n">' + todayHtml + '</div></div>' +
      (c.todayLeft > 0 && !c.overdue
        ? '<button type="button" class="awf-btn awf-wide" data-awf-done-today>' + svg(IC.check) + 'خلصت ورد النهاردة</button>'
        : '') +
      '<div class="awf-row">' +
        '<button type="button" class="awf-mini" data-awf-plus aria-label="صفحة زيادة قريتها">+</button>' +
        '<button type="button" class="awf-btn awf-ghost" data-awf-open-page>' + svg(IC.book) + 'افتح صفحة ' + toAr(c.nextPage) + '</button>' +
        '<button type="button" class="awf-mini" data-awf-minus aria-label="تصحيح: صفحة أقل">−</button>' +
      '</div>' +
      '<p class="awf-done-line">قريت النهاردة ' + toAr(c.doneToday) + ' صفحة — عدّل بـ + و − لو قريت أكتر أو غلطت.</p>' +
      '<div class="awf-row"><button type="button" class="awf-btn awf-ghost" data-awf-plan-edit>تعديل الخطة</button>' +
      '<button type="button" class="awf-btn awf-danger" data-awf-plan-del>حذف الخطة</button></div>' +
      '<div data-awf-plan-confirm></div>';

    var bump = function (delta) {
      var p = readPlan(); if (!p) return;
      var t = todayKey();
      p.done[t] = Math.max(0, (parseInt(p.done[t], 10) || 0) + delta);
      if (!p.done[t]) delete p.done[t];
      savePlan(p); renderKhatma();
    };
    var doneBtn = $('[data-awf-done-today]', el);
    if (doneBtn) doneBtn.addEventListener('click', function () { bump(c.todayLeft); });
    $('[data-awf-plus]', el).addEventListener('click', function () { bump(1); });
    $('[data-awf-minus]', el).addEventListener('click', function () { bump(-1); });
    $('[data-awf-open-page]', el).addEventListener('click', function () {
      closePanel();
      if (window.AY && AY.loadPage) AY.loadPage(c.nextPage);
    });
    $('[data-awf-plan-edit]', el).addEventListener('click', function () { renderKhatmaSetup(el, plan); });
    $('[data-awf-plan-del]', el).addEventListener('click', function () {
      var zone = $('[data-awf-plan-confirm]', el);
      zone.innerHTML = '<div class="awf-confirm"><p>نحذف خطة الختمة وتقدمها المسجل؟</p>' +
        '<div class="awf-row"><button type="button" class="awf-btn awf-danger" data-awf-del-yes>أيوه، احذف</button>' +
        '<button type="button" class="awf-btn awf-ghost" data-awf-del-no>إلغاء</button></div></div>';
      $('[data-awf-del-no]', zone).addEventListener('click', function () { zone.innerHTML = ''; });
      $('[data-awf-del-yes]', zone).addEventListener('click', function () {
        try { localStorage.removeItem(PLAN_KEY); } catch (e) {}
        renderKhatma();
      });
    });
  }

  function renderKhatmaSetup(el, existing) {
    var in30 = new Date(); in30.setDate(in30.getDate() + 29);
    var defEnd = existing ? existing.endDate : dateKey(in30);
    var defStart = existing ? existing.startPage : currentPageGuess();
    el.innerHTML =
      '<h3>' + (existing ? 'تعديل خطة الختمة' : 'ختمة بتاريخ انتهاء') + '</h3>' +
      '<p>اختار عايز تخلص الختمة إمتى وانت واقف عند صفحة كام، وهنحسب لك ورد كل يوم. ' +
      'لو فاتك يوم في النص، الباقي بيتوزع على الأيام اللي فاضلة بهدوء.</p>' +
      '<label class="awf-field"><span>تاريخ الانتهاء</span>' +
        '<input type="date" data-awf-end min="' + todayKey() + '" value="' + esc(defEnd) + '"></label>' +
      '<label class="awf-field"><span>صفحة البداية الحالية (من ١ لـ ٦٠٤)</span>' +
        '<input type="number" data-awf-start min="1" max="604" inputmode="numeric" value="' + defStart + '"></label>' +
      '<div class="awf-note" data-awf-plan-preview></div>' +
      '<div class="awf-row"><button type="button" class="awf-btn" data-awf-plan-save>' + svg(IC.check) +
        (existing ? 'حفظ التعديل' : 'ابدأ الخطة') + '</button>' +
      (existing ? '<button type="button" class="awf-btn awf-ghost" data-awf-plan-cancel>رجوع</button>' : '') + '</div>' +
      '<div class="awf-msg" data-awf-plan-msg></div>';
    var endIn = $('[data-awf-end]', el), startIn = $('[data-awf-start]', el), prev = $('[data-awf-plan-preview]', el);
    var preview = function () {
      var start = Math.min(TOTAL_PAGES, Math.max(1, parseInt(startIn.value, 10) || 1));
      var span = diffDays(todayKey(), endIn.value);
      if (span === null || span < 0) { prev.textContent = 'اختار تاريخ انتهاء من النهاردة وطالع.'; return; }
      var days = span + 1, pages = TOTAL_PAGES - start + 1;
      prev.innerHTML = 'هتقرأ <b>' + toAr(pages) + ' صفحة</b> في <b>' + toAr(days) + ' يوم</b>، يعني حوالي <b>' +
        toAr(Math.ceil(pages / days)) + ' صفحة في اليوم</b>، وتخلص يوم ' + esc(fmtDate(endIn.value)) + ' بإذن الله.';
    };
    endIn.addEventListener('change', preview);
    startIn.addEventListener('input', preview);
    preview();
    var cancel = $('[data-awf-plan-cancel]', el);
    if (cancel) cancel.addEventListener('click', renderKhatma);
    $('[data-awf-plan-save]', el).addEventListener('click', function () {
      var span = diffDays(todayKey(), endIn.value);
      var msg = $('[data-awf-plan-msg]', el);
      if (span === null || span < 0) { msg.textContent = 'اختار تاريخ انتهاء صحيح من النهاردة وطالع.'; msg.className = 'awf-msg awf-err'; return; }
      var start = Math.min(TOTAL_PAGES, Math.max(1, parseInt(startIn.value, 10) || 1));
      var plan = existing && existing.done ? existing : { done: {} };
      plan.v = 1; plan.startPage = start; plan.endDate = endIn.value;
      if (!plan.createdAt) plan.createdAt = new Date().toISOString();
      savePlan(plan); renderKhatma();
    });
  }

  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();

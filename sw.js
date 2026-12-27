/* ===== آية ونور — عامل الخدمة (Service Worker) =====
   الهدف: التطبيق يشتغل من غير نت بعد أول تحميل:
   - الصفحة والملفات (HTML/CSS/JS/خطوط) تتكاش عند التثبيت في كاش shell مرقّم بالإصدار.
   - نصوص الصفحات وملفات التوقيتات في كاش بيانات ثابت الاسم (data-ayn) لا يرتبط برقم
     الإصدار، فتحديث التطبيق لا يمسح التنزيلات. الكاشات القديمة data-ayn-* تُرحَّل إليه
     عند التفعيل ثم تُحذف، ولو فشل الترحيل تبقى مكانها ولا تُمسح.
   - ملفات التلاوة (everyayah.com) ومحرك التسميع (jsdelivr/Hugging Face) في كاشات ثابتة
     الاسم أيضًا، ولا تُمسح عند التحديث — المسح بأمر صريح من الشاشة فقط.
   - لا يُخزَّن في أي كاش إلا رد ناجح متحقق منه (response.ok)؛ الردود المعتمة (opaque)
     من طلبات no-cors لا تُخزَّن لأن حالة الخطأ فيها غير قابلة للتحقق. */
'use strict';

/* رقم الإصدار يخص كاش الـshell فقط؛ كاشات البيانات والصوت والموديل ثابتة الاسم */
const V = 'ayn-16'; /* أعلى من الحي ayn-15 عشان التحديث يوصل */
const SHELL = 'shell-' + V;
const DATA = 'data-ayn';
const AUDIO = 'audio-v1';
const MODEL = 'model-v1';

/* كاشات قديمة معروفة: بيانات مرقّمة بالإصدار، وصوت القارئ قبل توحيد الاسم */
const isLegacyData = n => /^data-ayn-.+/.test(n);
const LEGACY_AUDIO = 'ayah-audio-v1';

const SHELL_FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'assets/css/app.css',
  'assets/css/reading.css',
  'assets/css/designs.css',
  'assets/css/design5.css',
  'assets/css/shell.css',
  'assets/css/reader.css',
  'assets/css/hifz.css',
  'assets/css/mushaf-page.css',
  'assets/css/hub.css',
  'assets/css/riwayat.css',
  'assets/css/bg.css',
  'assets/css/fit.css',
  'assets/css/features.css',
  'assets/js/reciters.js',
  'assets/js/wordplay.js',
  'assets/js/recall.js',
  'assets/js/riwayat.js',
  'assets/js/app.js',
  'assets/js/reader.js',
  'assets/js/extras.js',
  'assets/js/asr.js',
  'assets/js/hifz.js',
  'assets/js/hub.js',
  'assets/js/offline.js',
  'assets/js/fitpage.js',
  'assets/js/bg.js',
  'assets/js/ibadat.js',
  'assets/js/settings.js',
  'assets/js/features.js',
  'assets/js/qcf.js',
  'assets/fonts/amiri-quran-arabic.woff2',
  'assets/fonts/hafs.woff2',
  'assets/fonts/plex-arabic-400.woff2',
  'assets/img/logo.webp',
  'assets/img/icon-192.png',
  'data/meta.json'
];

/* ترحيل كاش قديم إلى كاش ثابت: ننسخ اللي مش موجود، ونحذف القديم بس لو الترحيل كمل.
   أي فشل يسيب الكاش القديم مكانه (البيانات ما تضيعش) ويرجع false. */
async function migrateCache(oldName, targetName) {
  try {
    const old = await caches.open(oldName);
    const target = await caches.open(targetName);
    for (const req of await old.keys()) {
      if (await target.match(req)) continue;
      const res = await old.match(req);
      if (res) await target.put(req, res);
    }
    await caches.delete(oldName);
    return true;
  } catch (err) {
    return false;
  }
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(SHELL);
    /* كل ملف لوحده: لو واحد فشل ميفشّلش التثبيت كله */
    await Promise.all(SHELL_FILES.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    /* meta.json لازم يبقى في كاش البيانات كمان، لأن طلبات /data/ بتتوجه له؛
       نجدد نسخته مع كل تحديث، ولو الشبكة فشلت ننسخ أي نسخة موجودة أصلًا. */
    try {
      const dc = await caches.open(DATA);
      let placed = false;
      try {
        const r = await fetch(new Request('data/meta.json', { cache: 'reload' }));
        if (r && r.ok) { await dc.put('data/meta.json', r); placed = true; }
      } catch (err) { /* نكمل للبديل */ }
      if (!placed) {
        const existing = await caches.match('data/meta.json', { ignoreSearch: true });
        if (existing) await dc.put('data/meta.json', existing).catch(() => {});
      }
    } catch (err) { /* التثبيت يكمل حتى لو meta اتأخر؛ معالج fetch عنده بدائل */ }
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const names = await caches.keys();
    /* ترحيل التنزيلات القديمة للكاشات الثابتة قبل أي حذف */
    for (const n of names.filter(isLegacyData)) await migrateCache(n, DATA);
    if (names.includes(LEGACY_AUDIO)) await migrateCache(LEGACY_AUDIO, AUDIO);
    /* الحذف يقتصر على كاشات shell القديمة؛ البيانات والصوت والموديل — وأي كاش
       غير معروف — لا تُمسح عند التحديث أبدًا. */
    const after = await caches.keys();
    await Promise.all(after
      .filter(n => n.indexOf('shell-') === 0 && n !== SHELL)
      .map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

const isAudio = u => /(^|\.)everyayah\.com$/.test(u.hostname);
const isModel = u => /(^|\.)jsdelivr\.net$|(^|\.)huggingface\.co$|(^|\.)hf\.co$|(^|\.)cdn-lfs/.test(u.hostname);

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);

  /* ---- نفس الموقع ---- */
  if (u.origin === location.origin) {
    /* طلب صفحة: الشبكة الأول، ولو مفيش نت نرجّع الصفحة المتكاشة */
    if (req.mode === 'navigate') {
      e.respondWith((async () => {
        try {
          const r = await fetch(req);
          if (r && r.ok) {
            const c = await caches.open(SHELL); c.put('index.html', r.clone()).catch(() => {});
          }
          return r;
        } catch (err) {
          const c = await caches.open(SHELL);
          return (await c.match('index.html')) || (await c.match('./')) || Response.error();
        }
      })());
      return;
    }
    /* نصوص الصفحات والتوقيتات وبيانات /data/: كاش البيانات الثابت أولًا */
    if (/\/data\//.test(u.pathname)) {
      e.respondWith((async () => {
        const c = await caches.open(DATA);
        const hit = await c.match(req, { ignoreSearch: true });
        /* meta.json: الشبكة الأول عشان ما يقدمش في الكاش الثابت، والكاش بديل أوفلاين.
           البديل يشمل نسخة الـshell وأي كاش قديم لسه ما اترحّلش. */
        if (/\/data\/meta\.json$/.test(u.pathname)) {
          try {
            const r = await fetch(req);
            if (r && r.ok) { c.put(req, r.clone()).catch(() => {}); return r; }
            return hit || (await caches.match(req, { ignoreSearch: true })) || r;
          } catch (err) {
            return hit || (await caches.match(req, { ignoreSearch: true })) || Response.error();
          }
        }
        /* طلب صريح بإعادة التحقق (تنزيل من شاشة الأوفلاين) يتجاوز النسخة المحفوظة
           عشان يقدر يستبدلها ويتحقق منها، مع الرجوع لها لو الشبكة فشلت */
        const revalidate = req.cache === 'no-cache' || req.cache === 'reload';
        if (hit && !revalidate) return hit;
        try {
          const r = await fetch(req);
          if (r && r.ok) { c.put(req, r.clone()).catch(() => {}); return r; }
          /* رد خطأ لا يُخزَّن؛ ولو فيه نسخة قديمة في أي كاش نرجّعها بدل الخطأ */
          return hit || (await caches.match(req, { ignoreSearch: true })) || r;
        } catch (err) {
          return hit || (await caches.match(req, { ignoreSearch: true })) || Response.error();
        }
      })());
      return;
    }
    /* باقي الملفات: الكاش الأول، ولا يُخزَّن إلا رد ناجح */
    e.respondWith((async () => {
      const c = await caches.open(SHELL);
      const hit = await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      try {
        const r = await fetch(req);
        if (r && r.ok) c.put(req, r.clone()).catch(() => {});
        return r;
      } catch (err) {
        return Response.error();
      }
    })());
    return;
  }

  /* ---- التلاوة: كاش أولًا، وبعدين الشبكة ----
     التخزين مشروط برد CORS ناجح (ok) عشان رد خطأ ما يتخزنش كأنه صوت.
     لو CORS فشل (شبكة أو منع) نرجّع رد no-cors للتشغيل من غير ما نخزّنه. */
  if (isAudio(u)) {
    e.respondWith((async () => {
      const c = await caches.open(AUDIO);
      const hit = (await c.match(req, { ignoreSearch: true }))
        || (await caches.match(req, { ignoreSearch: true }));
      /* إعادة تحقق صريحة تتجاوز النسخة المحفوظة (قد تكون معتمة غير قابلة للتحقق) */
      const revalidate = req.cache === 'no-cache' || req.cache === 'reload';
      if (hit && !revalidate) return hit;
      try {
        const r = await fetch(req);
        if (r && r.ok) c.put(req, r.clone()).catch(() => {});
        return r;
      } catch (err) {
        if (hit) return hit;
        try { return await fetch(req, { mode: 'no-cors' }); }
        catch (err2) { return Response.error(); }
      }
    })());
    return;
  }

  /* ---- محرك التسميع وملفات الموديل: كاش أولًا، وتخزين الناجح فقط ---- */
  if (isModel(u)) {
    e.respondWith((async () => {
      const c = await caches.open(MODEL);
      const hit = await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      try {
        const r = await fetch(req);
        if (r && r.ok) c.put(req, r.clone()).catch(() => {});
        return r;
      } catch (err) {
        return Response.error();
      }
    })());
    return;
  }
  /* أي حاجة تانية: سيبها للشبكة */
});

/* رسائل من الصفحة */
self.addEventListener('message', e => {
  const d = e.data || {};
  const port = e.ports && e.ports[0];
  const reply = (m) => { if (port) port.postMessage(m); else if (e.source) e.source.postMessage(m); };

  if (d.t === 'hello') {
    e.waitUntil((async () => {
      const est = (self.navigator && navigator.storage && navigator.storage.estimate) ? await navigator.storage.estimate() : {};
      reply({ t: 'hello', version: V, usage: est.usage || 0, quota: est.quota || 0 });
    })());
  }
  if (d.t === 'clear') {
    e.waitUntil((async () => {
      /* المسح الصريح يشمل الكاش الحالي وأي كاش قديم من نفس النوع */
      const names = await caches.keys();
      let targets;
      if (d.key === 'audio') targets = names.filter(n => n === AUDIO || n === LEGACY_AUDIO || /^audio-/.test(n));
      else if (d.key === 'data') targets = names.filter(n => n === DATA || isLegacyData(n));
      else if (d.key === 'model') targets = names.filter(n => n === MODEL || /^model-/.test(n));
      else if (d.key === 'all') targets = names.filter(n =>
        n === DATA || isLegacyData(n) || n === AUDIO || n === LEGACY_AUDIO ||
        /^audio-/.test(n) || n === MODEL || /^model-/.test(n));
      else targets = names.filter(n => n.indexOf('shell-') === 0);
      const results = await Promise.all(targets.map(n => caches.delete(n)));
      reply({ t: 'cleared', key: d.key, deleted: targets.filter((n, i) => results[i]) });
    })());
  }
});

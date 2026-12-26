/* ===== آية ونور — عامل الخدمة (Service Worker) =====
   الهدف: التطبيق يشتغل من غير نت بعد أول تحميل:
   - الصفحة والملفات (HTML/CSS/JS/خطوط) تتكاش عند التثبيت.
   - نصوص الصفحات وملفات التوقيتات تتكاش أول ما تتفتح، وأيضًا عند التنزيل الصريح.
   - ملفات التلاوة (everyayah.com) ومحرك التسميع (jsdelivr/Hugging Face) تتكاش لما تتنزّل.
   الكاش بيتشال بس بأمر من الشاشة (زر «امسح التنزيلات»)، مش عند التحديث. */
'use strict';

const V = 'ayn-12';
const SHELL = 'shell-' + V;
const DATA = 'data-' + V;
const AUDIO = 'audio-v1';
const MODEL = 'model-v1';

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
  'assets/js/qcf.js',
  'assets/js/bg.js',
  'assets/js/ibadat.js',
  'assets/js/settings.js',
  'assets/fonts/amiri-quran-arabic.woff2',
  'assets/fonts/hafs.woff2',
  'assets/fonts/plex-arabic-400.woff2',
  'assets/img/logo.webp',
  'assets/img/icon-192.png',
  'data/meta.json'
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(SHELL);
    /* كل ملف لوحده: لو واحد فشل ميفشّلش التثبيت كله */
    await Promise.all(SHELL_FILES.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keep = [SHELL, DATA, AUDIO, MODEL];
    const names = await caches.keys();
    await Promise.all(names.filter(n => !keep.includes(n)).map(n => caches.delete(n)));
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
          const c = await caches.open(SHELL); c.put('index.html', r.clone()).catch(() => {});
          return r;
        } catch (err) {
          const c = await caches.open(SHELL);
          return (await c.match('index.html')) || (await c.match('./')) || Response.error();
        }
      })());
      return;
    }
    /* نصوص الصفحات والتوقيتات: الكاش الأول */
    if (/\/data\//.test(u.pathname)) {
      e.respondWith((async () => {
        const c = await caches.open(DATA);
        const hit = await c.match(req, { ignoreSearch: true });
        if (hit) return hit;
        try {
          const r = await fetch(req);
          if (r && r.ok) c.put(req, r.clone()).catch(() => {});
          return r;
        } catch (err) {
          return hit || Response.error();
        }
      })());
      return;
    }
    /* JS/CSS: الشبكة الأول (عشان أي تحديث يوصل فورًا) وبعدين الكاش */
    if (/\.(js|css)$/.test(u.pathname)) {
      e.respondWith((async () => {
        const c = await caches.open(SHELL);
        try {
          const r = await fetch(req);
          if (r && r.ok) c.put(req, r.clone()).catch(() => {});
          return r;
        } catch (err) {
          const hit = await c.match(req, { ignoreSearch: true });
          return hit || Response.error();
        }
      })());
      return;
    }
    /* باقي الملفات: الكاش الأول */
    e.respondWith((async () => {
      const c = await caches.open(SHELL);
      const hit = await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      try {
        const r = await fetch(req);
        if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()).catch(() => {});
        return r;
      } catch (err) {
        return Response.error();
      }
    })());
    return;
  }

  /* ---- التلاوة: كاش أولًا، وبعدين الشبكة ---- */
  if (isAudio(u)) {
    e.respondWith((async () => {
      const c = await caches.open(AUDIO);
      const hit = await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      try {
        const r = await fetch(req, { mode: 'no-cors' });
        if (r) c.put(req, r.clone()).catch(() => {});
        return r;
      } catch (err) {
        return Response.error();
      }
    })());
    return;
  }

  /* ---- محرك التسميع وملفات الموديل: كاش أولًا ---- */
  if (isModel(u)) {
    e.respondWith((async () => {
      const c = await caches.open(MODEL);
      const hit = await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      try {
        const r = await fetch(req);
        if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()).catch(() => {});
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
      const name = d.key === 'audio' ? AUDIO : d.key === 'data' ? DATA : d.key === 'model' ? MODEL : SHELL;
      await caches.delete(name);
      reply({ t: 'cleared', key: d.key });
    })());
  }
});

/* ===== محرك تعرف صوت محلي للقرآن (Whisper مدرَّب على التلاوة، يشتغل في المتصفح) =====
   الموديل: tarteel-ai/whisper-tiny-ar-quran (ترخيص Apache-2.0) بصيغة ONNX
   بيشتغل بالكامل في المتصفح (WASM) من غير سيرفر ومن غير مفتاح API. */
(function () {
  'use strict';
  const CDN = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.0.2';
  const MODEL = 'omartariq612/tarteel-ai-whisper-tiny-ar-quran-onnx';
  const S = { pipe: null, loading: null, status: 'idle', err: '' };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  /* تحميل الموديل مع إعادة محاولة: فشل مرة (نت قطع مثلًا) ما يقفلش المحرك للأبد */
  async function load(onStatus) {
    if (S.pipe) return S.pipe;
    if (S.loading) return S.loading;
    S.status = 'loading';
    if (onStatus) onStatus('loading');
    S.loading = (async () => {
      let lastErr = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          if (attempt) await sleep(attempt * 2000);
          /* كسر كاش عند الإعادة: import لنفس الرابط ممكن يرجّع الفشل المخزّن */
          const mod = await import(attempt ? CDN + '?retry=' + attempt : CDN);
          mod.env.allowLocalModels = false;
          const pipe = await mod.pipeline('automatic-speech-recognition', MODEL, { dtype: 'q8' });
          S.pipe = pipe;
          S.status = 'ready';
          S.err = '';
          if (onStatus) onStatus('ready');
          return pipe;
        } catch (e) { lastErr = e; }
      }
      throw lastErr || new Error('load failed');
    })().catch(e => {
      S.status = 'error'; S.err = e && e.message;
      S.loading = null; /* نسمح بمحاولة جديدة بعدين بدل ما نرجّع نفس الوعد المرفوض */
      if (onStatus) onStatus('error');
      throw e;
    });
    return S.loading;
  }

  /* التقاط الصوت من نفس ستريم الميكروفون وتحويله لنص كل عدة ثوانٍ */
  const R = { ac: null, src: null, proc: null, buf: [], onText: null, running: false, busy: false, pipe: null, gen: 0, chain: Promise.resolve() };
  function start(stream, onText, onStatus) {
    if (R.running) return;
    const gen = ++R.gen;
    R.onText = onText; R.running = true; R.buf = [];
    load(onStatus).then(pipe => {
      if (!R.running || gen !== R.gen) return; /* اتوقفنا واحنا بنحمّل */
      R.pipe = pipe;
      const AC = window.AudioContext || window.webkitAudioContext;
      R.ac = new AC({ sampleRate: 16000 });
      R.src = R.ac.createMediaStreamSource(stream);
      R.proc = R.ac.createScriptProcessor(4096, 1, 1);
      R.proc.onaudioprocess = e => {
        if (!R.running || gen !== R.gen) return;
        R.buf.push(new Float32Array(e.inputBuffer.getChannelData(0)));
        const n = R.buf.reduce((a, b) => a + b.length, 0);
        if (n >= 16000 * 4 && !R.busy) queueChunk(false);
      };
      R.src.connect(R.proc);
      R.proc.connect(R.ac.destination);
    }).catch(() => { if (gen === R.gen) R.running = false; });
  }
  function join(parts) {
    let n = 0; parts.forEach(p => n += p.length);
    const out = new Float32Array(n); let o = 0;
    parts.forEach(p => { out.set(p, o); o += p.length; });
    return out;
  }
  function queueChunk(final) {
    R.chain = R.chain.then(() => runChunk(final)).catch(() => {});
    return R.chain;
  }
  async function runChunk(final) {
    if (!R.pipe || !R.buf.length) return;
    const audio = join(R.buf);
    /* في النص نخلي آخر 0.6 ثانية للربط مع الجملة اللي بعدها؛ في الآخر نعالج الكل */
    const keep = final ? 0 : Math.floor(16000 * 0.6);
    R.buf = keep && audio.length > keep ? [audio.slice(audio.length - keep)] : [];
    if (audio.length < 16000 * 0.3) return; /* جزء أخير قصير قوي، مفيهوش كلمة */
    R.busy = true;
    try {
      const out = await R.pipe(audio, { language: 'ar', task: 'transcribe' });
      if (out && out.text && R.onText) R.onText(out.text);
    } catch (e) { /* نكمل */ }
    R.busy = false;
  }
  function stop() {
    R.running = false;
    R.gen++;
    try { if (R.proc) { R.proc.disconnect(); R.proc.onaudioprocess = null; } } catch (e) {}
    try { if (R.src) R.src.disconnect(); } catch (e) {}
    try { if (R.ac && R.ac.state !== 'closed') R.ac.close(); } catch (e) {}
    R.ac = null; R.src = null; R.proc = null;
    /* آخر جزء صوتي اتقال قبل الإيقاف يتعالج ويوصل كنص، ما يترميش */
    if (R.pipe && R.buf.length) queueChunk(true);
    else R.buf = [];
  }

  window.AYASR = {
    load: (cb) => load(cb),
    start: (stream, onText, onStatus) => start(stream, onText, onStatus),
    stop,
    state: () => ({ status: S.status, err: S.err }),
    model: MODEL
  };
})();

/* ===== محرك تعرف صوت محلي للقرآن (Whisper مدرَّب على التلاوة، يشتغل في المتصفح) =====
   الموديل: tarteel-ai/whisper-tiny-ar-quran (ترخيص Apache-2.0) بصيغة ONNX
   بيشتغل بالكامل في المتصفح (WASM) من غير سيرفر ومن غير مفتاح API. */
(function () {
  'use strict';
  const CDN = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.0.2';
  const MODEL = 'omartariq612/tarteel-ai-whisper-tiny-ar-quran-onnx';
  const S = { pipe: null, loading: null, status: 'idle', err: '' };

  async function load(onStatus) {
    if (S.pipe) return S.pipe;
    if (S.loading) return S.loading;
    S.status = 'loading';
    if (onStatus) onStatus('loading');
    S.loading = (async () => {
      const mod = await import(CDN);
      mod.env.allowLocalModels = false;
      const pipe = await mod.pipeline('automatic-speech-recognition', MODEL, { dtype: 'q8' });
      S.pipe = pipe;
      S.status = 'ready';
      if (onStatus) onStatus('ready');
      return pipe;
    })().catch(e => { S.status = 'error'; S.err = e && e.message; if (onStatus) onStatus('error'); throw e; });
    return S.loading;
  }

  /* التقاط الصوت من نفس ستريم الميكروفون وتحويله لنص كل عدة ثوانٍ */
  const R = { ac: null, src: null, proc: null, buf: [], onText: null, running: false, busy: false };
  function start(stream, onText, onStatus) {
    if (R.running) return;
    R.onText = onText; R.running = true; R.buf = [];
    load(onStatus).then(pipe => {
      const AC = window.AudioContext || window.webkitAudioContext;
      R.ac = new AC({ sampleRate: 16000 });
      R.src = R.ac.createMediaStreamSource(stream);
      R.proc = R.ac.createScriptProcessor(4096, 1, 1);
      R.proc.onaudioprocess = e => {
        if (!R.running) return;
        R.buf.push(new Float32Array(e.inputBuffer.getChannelData(0)));
        const n = R.buf.reduce((a, b) => a + b.length, 0);
        if (n >= 16000 * 4 && !R.busy) runChunk(pipe);
      };
      R.src.connect(R.proc);
      R.proc.connect(R.ac.destination);
    }).catch(() => { R.running = false; });
  }
  function join(parts) {
    let n = 0; parts.forEach(p => n += p.length);
    const out = new Float32Array(n); let o = 0;
    parts.forEach(p => { out.set(p, o); o += p.length; });
    return out;
  }
  async function runChunk(pipe) {
    if (!R.buf.length) return;
    R.busy = true;
    const audio = join(R.buf);
    /* نخلي آخر 0.6 ثانية للربط مع الجملة اللي بعدها */
    const keep = Math.floor(16000 * 0.6);
    R.buf = keep && audio.length > keep ? [audio.slice(audio.length - keep)] : [];
    try {
      const out = await pipe(audio, { language: 'ar', task: 'transcribe' });
      if (out && out.text && R.onText) R.onText(out.text);
    } catch (e) { /* نكمل */ }
    R.busy = false;
  }
  function stop() {
    R.running = false;
    try { if (R.proc) { R.proc.disconnect(); R.proc.onaudioprocess = null; } } catch (e) {}
    try { if (R.src) R.src.disconnect(); } catch (e) {}
    try { if (R.ac && R.ac.state !== 'closed') R.ac.close(); } catch (e) {}
    R.ac = null; R.src = null; R.proc = null; R.buf = [];
  }

  window.AYASR = {
    load: (cb) => load(cb),
    start: (stream, onText, onStatus) => start(stream, onText, onStatus),
    stop,
    state: () => ({ status: S.status, err: S.err }),
    model: MODEL
  };
})();

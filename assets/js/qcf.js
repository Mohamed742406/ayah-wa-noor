/* ===== خطوط المصحف لكل صفحة (QCF v2) =====
   كل صفحة ليها خطها الخاص، والسطور مضبوطة على عرض الصفحة بالمليمتر،
   فمفيش تمديد ولا فراغات: كل سطر بيطلع بعرض الصفحة بالظبط. */
(function () {
  const Q = { data: null, loading: null, page: 0, fontPage: 0 };

  function load() {
    if (Q.data) return Promise.resolve(Q.data);
    if (Q.loading) return Q.loading;
    Q.loading = fetch('data/qcf-words.json').then(r => r.json())
      .then(d => { Q.data = d; Q.loading = null; return d; })
      .catch(() => { Q.loading = null; return null; });
    return Q.loading;
  }

  function setFont(page) {
    if (Q.fontPage === page) return;
    let st = document.getElementById('qcfFont');
    if (!st) { st = document.createElement('style'); st.id = 'qcfFont'; document.head.appendChild(st); }
    st.textContent = `@font-face{font-family:'QCF${page}';src:url('assets/fonts/qcf/p${page}.woff2') format('woff2');font-display:block;}`;
    Q.fontPage = page;
  }

  function paint(page) {
    const d = Q.data && Q.data[page];
    if (!d) return false;
    const inner = document.getElementById('mushafInner');
    if (!inner) return false;
    const keys = Object.keys(d).map(Number).sort((a, b) => a - b);
    if (!keys.length) return false;
    setFont(page);
    const spare = Array.from(inner.children).filter(el => el.classList.contains('hdr') || el.classList.contains('bism'));
    inner.innerHTML = '';
    const wi = new Map();
    const maxLine = keys[keys.length - 1];
    for (let i = 1; i <= maxLine; i++) {
      const w = d[String(i)];
      if (!w) {
        const sp = spare.shift();
        if (sp) { sp.classList.add('qcf-aux'); inner.appendChild(sp); }
        else { const e = document.createElement('div'); e.className = 'ln qcf blank qcf-aux'; e.innerHTML = '&nbsp;'; inner.appendChild(e); }
        continue;
      }
      const el = document.createElement('div');
      el.className = 'ln qcf';
      el.dataset.font = 'QCF' + page;
      el.innerHTML = w.map(([vk, code, ty]) => {
        if (ty === 'e') return `<span class="anum qcf-anum" data-v="${vk}">${code}</span>`;
        const n = wi.get(vk) || 0; wi.set(vk, n + 1);
        return `<span class="wd" data-v="${vk}" data-wi="${n}">${code}</span>`;
      }).join(' ');
      el.dataset.plain = w.map(x => x[1]).join('');
      inner.appendChild(el);
    }
    inner.classList.add('qcf');
    inner.style.setProperty('--qcf-font', `'QCF${page}'`);
    document.documentElement.dataset.qcf = '1';
    Q.page = page;
    return true;
  }

  /* المقاس: أوسع سطر = عرض الصفحة، ثم السطور تتوزع بالتساوي (flex space-between)
     فكل سطر بيبقى بعرض الصفحة بالظبط من غير أي تمدد للحروف. */
  function layout() {
    const inner = document.getElementById('mushafInner');
    if (!inner || !inner.classList.contains('qcf')) return;
    inner.style.height = '';
    inner.style.minHeight = '';
    inner.style.setProperty('bottom', '6px', 'important');
    const lines = Array.from(inner.querySelectorAll('.ln.qcf'));
    const rows = Array.from(inner.children);
    if (!lines.length) return;
    const availW = Math.max(60, inner.clientWidth - 2);
    const availH = Math.max(60, inner.clientHeight - 4);
    inner.classList.add('qcf-flex');
    inner.style.setProperty('--qfs', '20px');
    inner.style.setProperty('--qlh', '1.8');
    void inner.offsetHeight;
    let maxW = 1;
    lines.forEach(l => {
      let sum = 0;
      for (const k of l.children) {
        const cs = getComputedStyle(k);
        sum += k.getBoundingClientRect().width + (parseFloat(cs.marginLeft) || 0) + (parseFloat(cs.marginRight) || 0);
      }
      if (sum > maxW) maxW = sum;
    });
    const INK = 1.68;
    let fs = 20 * (availW / maxW);
    const fsH = availH / (rows.length * INK);
    if (fs > fsH) fs = fsH;
    let lh = availH / (rows.length * fs);
    if (lh < 1.55) lh = 1.55;
    if (lh > 2.2) lh = 2.2;
    inner.style.setProperty('--qfs', fs.toFixed(2) + 'px');
    inner.style.setProperty('--qlh', lh.toFixed(3));
    for (let k = 0; k < 8; k++) {
      const over = inner.scrollHeight - inner.clientHeight;
      if (over <= 0) break;
      fs = fs * ((inner.clientHeight - 2) / inner.scrollHeight) * 0.995;
      lh = availH / (rows.length * fs);
      if (lh < 1.55) lh = 1.55;
      if (lh > 2.2) lh = 2.2;
      inner.style.setProperty('--qfs', fs.toFixed(2) + 'px');
      inner.style.setProperty('--qlh', lh.toFixed(3));
      void inner.offsetHeight;
    }
  }

  function apply() {
    if (Q.off) return;
    const page = (window.AY && AY.state && AY.state.page) || 1;
    load().then(() => {
      if (paint(page)) {
        layout();
        if (document.fonts && document.fonts.load) {
          document.fonts.load(`20px 'QCF${page}'`).then(() => { layout(); setTimeout(layout, 150); setTimeout(layout, 600); setTimeout(layout, 1400); }).catch(() => {
          Q.off = true;
          const inn = document.getElementById('mushafInner');
          if (inn) inn.classList.remove('qcf', 'qcf-flex');
          delete document.documentElement.dataset.qcf;
          if (window.AY && AY.loadPage) AY.loadPage((AY.state && AY.state.page) || page);
        });
        }
      } else {
        delete document.documentElement.dataset.qcf;
        document.getElementById('mushafInner')?.classList.remove('qcf');
      }
    });
  }

  // بعد كل تحميل صفحة: نستبدل السطور بسطور خط الصفحة
  function hook() {
    if (!window.AY || !AY.loadPage) return setTimeout(hook, 60);
    const orig = AY.loadPage;
    AY.loadPage = function (n) {
      const r = orig.apply(this, arguments);
      setTimeout(apply, 40);
      setTimeout(apply, 400);
      return r;
    };
    const origFit = AY.fit;
    AY.fit = function () {
      const r = origFit.apply(this, arguments);
      return r;
    };
    if (AY.state && AY.state.data) setTimeout(apply, 200);
    window.AYQCF = { apply, load, layout };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook);
  else hook();
})();

/* ===== «آية ونور»: خلفيات الشاشات (زخارف إسلامية من تصميمنا، خفيفة SVG) =====
   بتتطبق على القوائم واللوحات والرئيسية — مش على صفحة المصحف. */
(function () {
  'use strict';
  const KEY = 'mushaf.bg';
  const LIST = [
    { id: 'none', name: 'بدون', size: 0 },
    { id: 'khatam', name: 'نجمة', size: 96 },
    { id: 'circles', name: 'دوائر', size: 80 },
    { id: 'hex', name: 'سداسي', size: 84 },
    { id: 'arches', name: 'أقواس', size: 72 },
    { id: 'lattice', name: 'مشربية', size: 48 },
    { id: 'rosette', name: 'وردة', size: 96 },
    { id: 'stars', name: 'نجوم', size: 64 },
    { id: 'arabesque', name: 'أرابيسك', size: 120 },
    { id: 'band', name: 'شريط', size: 64 },
    { id: 'paper', name: 'رقّ', size: 60 },
    { id: 'mihrab', name: 'محراب', size: 140 },
    { id: 'diamond', name: 'معينات', size: 40 },
    { id: 'ph-tiles2', name: 'بلاط إسلامي', cat: 'a1', size: 0, photo: 1 },
    { id: 'ph-carpet2', name: 'سجاد الصلاة', cat: 'a1', size: 0, photo: 1 },
    { id: 'ph-lamp2', name: 'قناديل المسجد', cat: 'a1', size: 0, photo: 1 },
    { id: 'ph-mihrab2', name: 'محراب', cat: 'a1', size: 0, photo: 1 },
    { id: 'ph-quran-ms', name: 'مصحف مخطوط', cat: 'a1', size: 0, photo: 1 },
    { id: 'ph-muqarnas', name: 'مقرنصات', cat: 'a1', size: 0, photo: 1 },
    { id: 'ph-minbar', name: 'منابر', cat: 'a1', size: 0, photo: 1 },
    { id: 'ph-door2', name: 'أبواب خشب', cat: 'a2', size: 0, photo: 1 },
    { id: 'ph-door', name: 'أبواب مغربية', cat: 'a2', size: 0, photo: 1 },
    { id: 'ph-callig2', name: 'خط عربي', cat: 'a2', size: 0, photo: 1 },
    { id: 'ph-mash2', name: 'مشربية', cat: 'a2', size: 0, photo: 1 },
    { id: 'ph-ayasofya', name: 'آيا صوفيا', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-istiqlal', name: 'استقلال جاكرتا', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-umawi', name: 'الجامع الأموي بدمشق', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-blue', name: 'السلطان أحمد', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-qaboos', name: 'السلطان قابوس', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-suleyman', name: 'السليمانية', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-lotfollah', name: 'الشيخ لطف الله', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-qarawiyyin', name: 'القرويين فاس', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-koutoubia', name: 'الكتبية مراكش', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-crystal', name: 'المسجد الكريستالي', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-samarra', name: 'الملوية سامراء', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-badshahi', name: 'بادشاهي لاهور', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-bibi', name: 'بيبي هيبة', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-hassan2', name: 'جامع الحسن الثاني', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-zaytuna', name: 'جامع الزيتونة', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-shah', name: 'جامع الشاه', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-kairouan', name: 'جامع عقبة بن نافع', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-cordoba', name: 'جامع قرطبة', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-rustem', name: 'رستم باشا', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-brunei', name: 'عمر علي سيف الدين بروناي', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-faisal', name: 'فيصل إسلام آباد', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-alhambra', name: 'قصر الحمراء', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-qutb', name: 'قطب منار', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-zayed', name: 'مسجد الشيخ زايد', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-putra', name: 'مسجد بوترا', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-djenne', name: 'مسجد جينيه', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-nasir', name: 'نصير الملك', cat: 'm1', size: 0, photo: 1 },
    { id: 'ph-haram', name: 'الحرم المكي', cat: 'm2', size: 0, photo: 1 },
    { id: 'ph-kaaba', name: 'الكعبة', cat: 'm2', size: 0, photo: 1 },
    { id: 'ph-aqsa', name: 'المسجد الأقصى', cat: 'm2', size: 0, photo: 1 },
    { id: 'ph-nabawi', name: 'المسجد النبوي', cat: 'm2', size: 0, photo: 1 },
    { id: 'ph-sakhra', name: 'قبة الصخرة', cat: 'm2', size: 0, photo: 1 },
    { id: 'ph-ibn-tulun', name: 'أحمد بن طولون', cat: 'm3', size: 0, photo: 1 },
    { id: 'ph-azhar', name: 'الأزهر', cat: 'm3', size: 0, photo: 1 },
    { id: 'ph-rifai', name: 'الرفاعي', cat: 'm3', size: 0, photo: 1 },
    { id: 'ph-sultan-hassan', name: 'السلطان حسن', cat: 'm3', size: 0, photo: 1 },
    { id: 'ph-morsi', name: 'المرسي أبو العباس', cat: 'm3', size: 0, photo: 1 },
    { id: 'ph-amr', name: 'عمرو بن العاص', cat: 'm3', size: 0, photo: 1 },
    { id: 'ph-muhammad-ali', name: 'محمد علي بالقلعة', cat: 'm3', size: 0, photo: 1 }
  ];
  const A = window.AY;
  const read = (k, d) => (A && A.read ? A.read(k, d) : (localStorage.getItem(k) || d));
  const write = (k, v) => (A && A.write ? A.write(k, v) : localStorage.setItem(k, v));

  let cur = read(KEY, 'none') || 'none';

  function apply(id) {
    cur = id && id !== 'none' ? id : 'none';
    const html = document.documentElement;
    if (cur === 'none') html.removeAttribute('data-bg');
    else html.setAttribute('data-bg', cur);
    write(KEY, cur);
    fill();
  }

  const CATNAME = { m2: 'الحرم والنبوي والأقصى', m1: 'مساجد كبرى', m3: 'مساجد مصر', a1: 'فن إسلامي ونقوش', a2: 'خط وأبواب ومشربية' };
  function swatch(p) {
    const st = p.id === 'none' ? ''
      : p.photo ? `data-src="assets/img/ph/th/${p.id.slice(3)}.jpg"`
      : `background-image:url(assets/img/bg/${p.id}.svg);background-size:${Math.round(p.size / 1.6)}px`;
    return `<button class="bg-sw${p.id === 'none' ? ' none' : ''}${p.id === cur ? ' on' : ''}${p.photo ? ' lazy' : ''}" data-bgid="${p.id}" type="button" ${st} aria-label="${p.name}"><b>${p.name}</b></button>`;
  }
  function fill(target) {
    const box = target || document.getElementById('bgGrid');
    if (!box) return;
    const plain = LIST.filter(p => !p.photo);
    const photos = LIST.filter(p => p.photo);
    let html = `<div class="bg-cat">زخارف خفيفة</div><div class="bg-grid">${plain.map(swatch).join('')}</div>`;
    const order = ['m2', 'm1', 'm3', 'a1', 'a2'];
    order.forEach(c => {
      const list = photos.filter(p => p.cat === c);
      if (!list.length) return;
      html += `<div class="bg-cat">${CATNAME[c] || c}</div><div class="bg-grid">${list.map(swatch).join('')}</div>`;
    });
    box.innerHTML = html;
    lazySwatches();
  }
  /* المصغرات تتحمل بس لما تبان في الشاشة */
  function lazySwatches() {
    const els = Array.from(document.querySelectorAll('.bg-sw[data-src]'));
    if (!('IntersectionObserver' in window)) {
      els.forEach(e => { e.style.backgroundImage = `url(${e.dataset.src})`; });
      return;
    }
    const io = new IntersectionObserver((ents) => {
      ents.forEach(en => {
        if (!en.isIntersecting) return;
        const e = en.target;
        e.style.backgroundImage = `url(${e.dataset.src})`;
        e.style.backgroundSize = 'cover';
        e.style.backgroundPosition = 'center';
        io.unobserve(e);
      });
    }, { root: null, rootMargin: '120px' });
    els.forEach(e => io.observe(e));
  }

  function open() {
    if (window.AYHub && window.AYHub.hideHome) window.AYHub.hideHome();
    const box = document.getElementById('bgSheetBody');
    if (box) fill(box);
    if (A && A.openSheet) A.openSheet('bgSheet');
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-bgid]');
    if (b) {
      apply(b.dataset.bgid);
      if (e.target.closest('#bgSheetBody')) setTimeout(() => { if (A && A.closeSheet) A.closeSheet(); }, 260);
      return;
    }
    if (e.target.closest('#bgClose')) { if (A && A.closeSheet) A.closeSheet(); }
  });

  /* التطبيق من أول ما الصفحة تفتح */
  if (cur && cur !== 'none') document.documentElement.setAttribute('data-bg', cur);
  window.AYBG = { apply, fill, open, list: LIST, current: () => cur };
})();

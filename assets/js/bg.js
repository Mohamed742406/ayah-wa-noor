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
    { id: 'ph-aqsa2', name: 'المسجد الأقصى', size: 0, photo: 1 },
    { id: 'ph-alhambra', name: 'قصر الحمراء', size: 0, photo: 1 },
    { id: 'ph-lotfollah', name: 'الشيخ لطف الله', size: 0, photo: 1 },
    { id: 'ph-putra', name: 'مسجد بوترا', size: 0, photo: 1 },
    { id: 'ph-suleyman', name: 'السليمانية', size: 0, photo: 1 },
    { id: 'ph-badshahi', name: 'بادشاهي', size: 0, photo: 1 }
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

  function fill() {
    const box = document.getElementById('bgGrid');
    if (!box) return;
    box.innerHTML = LIST.map(p => {
      const st = p.id === 'none' ? '' : p.photo
        ? `background-image:url(assets/img/ph/${p.id.slice(3)}.jpg);background-size:cover;background-position:center`
        : `background-image:url(assets/img/bg/${p.id}.svg);background-size:${Math.round(p.size / 1.6)}px`;
      return `<button class="bg-sw${p.id === 'none' ? ' none' : ''}${p.id === cur ? ' on' : ''}" data-bgid="${p.id}" type="button" style="${st}" aria-label="${p.name}"><b>${p.name}</b></button>`;
    }).join('');
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-bgid]');
    if (b) { apply(b.dataset.bgid); return; }
  });

  /* التطبيق من أول ما الصفحة تفتح */
  if (cur && cur !== 'none') document.documentElement.setAttribute('data-bg', cur);
  window.AYBG = { apply, fill, list: LIST, current: () => cur };
})();

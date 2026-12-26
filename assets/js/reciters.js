'use strict';
/* قائمة القراء الموحّدة لكل الشاشات — everyayah.com (ملف لكل آية، رواية حفص عن عاصم)
   كل قارئ: id ثابت للتخزين، الاسم، النوع (مرتل / مجود / تعليمي)، ومجلد التلاوة على everyayah */
window.REC = {
  styles: ['مرتل', 'مجود', 'تعليمي'],
  list: [
    { id: 'husary',      name: 'محمود خليل الحصري',    style: 'مرتل',   dir: 'Husary_128kbps' },
    { id: 'minshawy',    name: 'محمد صديق المنشاوي',   style: 'مرتل',   dir: 'Minshawy_Murattal_128kbps' },
    { id: 'abdulbasit',  name: 'عبد الباسط عبد الصمد', style: 'مرتل',   dir: 'Abdul_Basit_Murattal_192kbps' },
    { id: 'alafasy',     name: 'مشاري العفاسي',        style: 'مرتل',   dir: 'Alafasy_128kbps' },
    { id: 'shaatree',    name: 'أبو بكر الشاطري',      style: 'مرتل',   dir: 'Abu_Bakr_Ash-Shaatree_128kbps' },
    { id: 'maher',       name: 'ماهر المعيقلي',        style: 'مرتل',   dir: 'MaherAlMuaiqly128kbps' },
    { id: 'sudais',      name: 'عبد الرحمن السديس',    style: 'مرتل',   dir: 'Abdurrahmaan_As-Sudais_192kbps' },
    { id: 'shuraym',     name: 'سعود الشريم',          style: 'مرتل',   dir: 'Saood_ash-Shuraym_64kbps' },
    { id: 'hudhaify',    name: 'علي الحذيفي',          style: 'مرتل',   dir: 'Hudhaify_128kbps' },
    { id: 'ayyoub',      name: 'محمد أيوب',            style: 'مرتل',   dir: 'Muhammad_Ayyoub_128kbps' },
    { id: 'husary2',     name: 'محمود خليل الحصري',    style: 'مجود',   dir: 'Husary_Mujawwad_64kbps' },
    { id: 'minshawy2',   name: 'محمد صديق المنشاوي',   style: 'مجود',   dir: 'Minshawy_Mujawwad_192kbps' },
    { id: 'abdulbasit2', name: 'عبد الباسط عبد الصمد', style: 'مجود',   dir: 'Abdul_Basit_Mujawwad_128kbps' },
    { id: 'muallim',     name: 'الحصري المعلم',        style: 'تعليمي', dir: 'Husary_Muallim_128kbps' }
  ],
  get(id) { return window.REC.list.find(r => r.id === id) || window.REC.list[0]; },
  dirOf(id) { return window.REC.get(id).dir; },
  url(dir, s, a) {
    const p = n => String(n).padStart(3, '0');
    return `https://everyayah.com/data/${dir}/${p(s)}${p(a)}.mp3`;
  }
};

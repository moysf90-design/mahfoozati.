'use strict';

/* ================= أدوات عامة ================= */
const $ = s => document.querySelector(s);
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = ts => new Date(ts).toLocaleDateString('ar-SA-u-ca-gregory', { day: 'numeric', month: 'short', year: 'numeric' });

function norm(s) {
  return String(s || '').toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
}

let toastT;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('on'), 2200);
}

/* ================= المنصات ================= */
const PLATS = [
  { k: 'x', n: 'تويتر / X', re: /(^|\.)(x|twitter)\.com$/ },
  { k: 'ig', n: 'انستقرام', re: /instagram\.com$/ },
  { k: 'snap', n: 'سناب', re: /snapchat\.com$/ },
  { k: 'tt', n: 'تيك توك', re: /tiktok\.com$/ },
  { k: 'yt', n: 'يوتيوب', re: /(youtube\.com|youtu\.be)$/ },
  { k: 'tg', n: 'تيليجرام', re: /(t\.me|telegram\.me)$/ },
  { k: 'wa', n: 'واتساب', re: /(wa\.me|whatsapp\.com)$/ },
  { k: 'fb', n: 'فيسبوك', re: /(facebook\.com|fb\.com|fb\.watch)$/ },
  { k: 'th', n: 'ثريدز', re: /threads\.(net|com)$/ },
  { k: 'li', n: 'لينكدإن', re: /linkedin\.com$/ },
  { k: 'rd', n: 'ريديت', re: /reddit\.com$/ }
];
const OTHER = { k: 'web', n: 'موقع' };
const TEXT = { k: 'txt', n: 'نص / رسالة' };
const ALLP = [...PLATS, OTHER, TEXT];
const platInfo = k => ALLP.find(p => p.k === k) || OTHER;

function platOf(url) {
  if (!url) return TEXT;
  try {
    const h = new URL(url).hostname.replace(/^www\./, '');
    return PLATS.find(p => p.re.test(h)) || OTHER;
  } catch (e) { return OTHER; }
}
function host(u) { try { return new URL(u).hostname.replace(/^www\./, '') + new URL(u).pathname.slice(0, 40); } catch (e) { return u; } }

// null = غير صالح، '' = فاضي
function cleanUrl(s) {
  s = String(s || '').trim();
  if (!s) return '';
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  try {
    const u = new URL(s);
    return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : null;
  } catch (e) { return null; }
}

/* ================= البيانات ================= */
const KEY = 'mahfoozati_v1';
const ICONS = ['💼', '🎮', '⚖️', '🤖', '📱', '💡', '🏠', '📈', '🛒', '✈️', '🍔', '📚', '🎬', '🎵', '⚽', '🚗', '💰', '🧠', '🔧', '⭐'];
const COLORS = ['#38bdf8', '#34d399', '#fbbf24', '#f87171', '#a78bfa', '#f472b6', '#fb923c', '#2dd4bf', '#94a3b8'];

function seed() {
  return {
    lists: [
      { id: uid(), name: 'الوظائف', icon: '💼', color: '#38bdf8' },
      { id: uid(), name: 'سوني 5', icon: '🎮', color: '#34d399' },
      { id: uid(), name: 'القانون', icon: '⚖️', color: '#fbbf24' },
      { id: uid(), name: 'الذكاء الاصطناعي', icon: '🤖', color: '#a78bfa' }
    ],
    items: []
  };
}
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && Array.isArray(d.lists) && Array.isArray(d.items)) return d;
  } catch (e) {}
  return seed();
}
let S = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('تعذر الحفظ، المساحة ممتلئة؟'); }
}
// اطلب من المتصفح عدم مسح البيانات تلقائياً
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}

/* ================= الحالة والعرض ================= */
let V = { n: 'home', id: null, f: '', q: '' };
let installEv = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; });

function match(i, q) {
  const nq = norm(q.trim());
  if (!nq) return true;
  const ln = i.lists.map(id => (S.lists.find(l => l.id === id) || {}).name || '').join(' ');
  const hay = norm([i.title, i.mt, i.desc, i.text, i.url, i.note, platInfo(i.plat).n, ln].join(' '));
  return nq.split(/\s+/).every(w => hay.includes(w));
}

function render() {
  const app = $('#app');
  if (V.n === 'home') renderHome(app); else renderList(app);
}

/* ---------- الرئيسية ---------- */
function renderHome(app) {
  app.innerHTML =
    `<header class="top"><h1>📌 محفوظاتي</h1><button class="ic" data-act="settings" aria-label="الإعدادات">⚙️</button></header>
     <div class="search"><input id="q" type="search" placeholder="ابحث في كل المحفوظات…" value="${esc(V.q)}"></div>
     <main id="res"></main>
     <button class="fab" data-act="new" aria-label="إضافة">＋</button>`;
  $('#q').addEventListener('input', e => { V.q = e.target.value; drawHome(); });
  drawHome();
}

function snipOf(i) {
  const s = i.title || i.mt || i.text || i.desc || (i.url ? host(i.url) : '');
  return String(s).replace(/\s+/g, ' ').trim().slice(0, 90);
}

function tile(id, icon, name, color, n, snip) {
  return `<button class="tile" data-act="open" data-id="${esc(id)}" style="--c:${esc(color)}"><span class="em">${icon}</span><b>${esc(name)}</b><small>${n} عنصر</small>${snip ? `<span class="snip">آخر: ${esc(snip)}</span>` : ''}</button>`;
}

function drawHome() {
  const r = $('#res');
  if (V.q.trim()) {
    const m = S.items.filter(i => match(i, V.q));
    r.innerHTML = m.length ? m.map(i => card(i, true)).join('') : '<p class="empty">ما لقيت نتائج</p>';
    return;
  }
  const cnt = id => S.items.filter(i => i.lists.includes(id)).length;
  const un = S.items.filter(i => !i.lists.length).length;
  const last = f => { const i = S.items.find(f); return i ? snipOf(i) : ''; };
  r.innerHTML =
    '<div class="grid">' +
    tile('all', '📚', 'الكل', '#a78bfa', S.items.length, last(() => true)) +
    S.lists.map(l => tile(l.id, l.icon, l.name, l.color, cnt(l.id), last(i => i.lists.includes(l.id)))).join('') +
    (un ? tile('none', '📥', 'غير مصنّف', '#94a3b8', un, last(i => !i.lists.length)) : '') +
    '<button class="tile add" data-act="newlist"><span class="em">＋</span><b>قائمة جديدة</b></button></div>' +
    (S.items.length ? '' : '<p class="empty">ما فيه محفوظات للحين.<br>من أي تطبيق اضغط مشاركة واختر «محفوظاتي»،<br>أو اضغط ＋ والصق نص أو رابط.</p>');
}

/* ---------- صفحة القائمة ---------- */
const inScope = i => V.id === 'all' || (V.id === 'none' ? !i.lists.length : i.lists.includes(V.id));

function renderList(app) {
  const l = S.lists.find(x => x.id === V.id);
  const title = l ? l.name : (V.id === 'none' ? 'غير مصنّف' : 'الكل');
  const icon = l ? l.icon : (V.id === 'none' ? '📥' : '📚');
  app.innerHTML =
    `<header class="top"><button class="ic" data-act="back" aria-label="رجوع">→</button><h1>${icon} ${esc(title)}</h1>${l ? '<button class="ic" data-act="editlist" aria-label="تعديل القائمة">⋯</button>' : '<span></span>'}</header>
     <div class="search"><input id="q" type="search" placeholder="ابحث في ${esc(title)}…" value="${esc(V.q)}"></div>
     <div id="chips" class="fchips"></div>
     <main id="res"></main>
     <button class="fab" data-act="new" aria-label="إضافة">＋</button>`;
  $('#q').addEventListener('input', e => { V.q = e.target.value; drawList(); });
  drawList();
}

function drawList() {
  const base = S.items.filter(inScope);
  const plats = [...new Set(base.map(i => i.plat))];
  if (V.f && !plats.includes(V.f)) V.f = '';
  $('#chips').innerHTML = plats.length > 1
    ? `<button data-act="filter" data-k="" class="${V.f ? '' : 'on'}">الكل</button>` +
      plats.map(k => `<button data-act="filter" data-k="${esc(k)}" class="${V.f === k ? 'on' : ''}">${esc(platInfo(k).n)}</button>`).join('')
    : '';
  const m = base.filter(i => (!V.f || i.plat === V.f) && match(i, V.q));
  $('#res').innerHTML = m.length
    ? m.map(i => card(i, V.id === 'all')).join('')
    : `<p class="empty">${base.length ? 'ما لقيت نتائج' : 'القائمة فاضية.<br>شارك أي منشور وصنّفه هنا.'}</p>`;
}

/* ---------- بطاقة عنصر ---------- */
function card(i, showLists) {
  const p = platInfo(i.plat);
  const ttl = i.title || i.mt || '';
  const body = i.text || i.desc || '';
  const img = i.img && /^https:\/\//i.test(i.img) ? i.img : '';
  const tags = showLists
    ? i.lists.map(id => S.lists.find(l => l.id === id)).filter(Boolean)
        .map(l => `<span class="tag" style="--c:${esc(l.color)}">${l.icon} ${esc(l.name)}</span>`).join('')
    : '';
  return `<article class="card">
    <div class="meta"><span class="badge">${esc(p.n)}</span><span>${fmt(i.ts)}</span></div>
    <div class="cbody">
      <div class="ctx">
        ${ttl ? `<p class="ttl">${esc(ttl)}</p>` : ''}
        ${body ? `<p class="txt" data-act="expand">${esc(body)}</p>` : ''}
        ${i.url ? `<p class="lnk">${esc(host(i.url))}</p>` : ''}
      </div>
      ${img ? `<img class="thumb" src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}
    </div>
    ${i.note ? `<p class="note">📝 ${esc(i.note)}</p>` : ''}
    ${tags ? `<div class="tags">${tags}</div>` : ''}
    <div class="acts">
      ${i.url ? `<a class="btn pri" href="${esc(i.url)}" target="_blank" rel="noopener noreferrer">فتح</a>` : ''}
      <button class="btn" data-act="copy" data-id="${esc(i.id)}">نسخ</button>
      <button class="btn" data-act="edit" data-id="${esc(i.id)}">تعديل</button>
    </div></article>`;
}

/* ================= النوافذ السفلية ================= */
function sheet(html) {
  const r = $('#sheet-root');
  r.innerHTML = `<div class="bd"></div><div class="sh" role="dialog">${html}</div>`;
  r.classList.add('on');
  r.querySelector('.bd').onclick = closeSheet;
  return r.querySelector('.sh');
}
function closeSheet() {
  const r = $('#sheet-root');
  r.classList.remove('on');
  r.innerHTML = '';
}

/* ---------- حفظ / تعديل عنصر ---------- */
function itemSheet(it, defaults) {
  const isNew = !it;
  const d = it || Object.assign({ text: '', url: '', plat: '', note: '', lists: [] }, defaults || {});
  const sel = new Set(d.lists);
  let manual = !isNew;

  const sh = sheet(
    `<h2>${isNew ? 'حفظ جديد' : 'تعديل'}</h2>
     <label>عنوان مختصر (يظهر في القائمة)</label>
     <input id="f-title" value="${esc(d.title || '')}" placeholder="يتعبّى تلقائياً من الرابط، أو اكتبه بنفسك">
     <label>النص</label>
     <textarea id="f-text" rows="4" placeholder="الصق نص المنشور أو الرسالة">${esc(d.text)}</textarea>
     <label>الرابط</label>
     <input id="f-url" type="url" dir="ltr" inputmode="url" placeholder="https://" value="${esc(d.url)}">
     <label>المنصة</label>
     <select id="f-plat">${ALLP.map(p => `<option value="${p.k}">${esc(p.n)}</option>`).join('')}</select>
     <label>القوائم</label>
     <div id="f-chips" class="chips"></div>
     <div class="row"><input id="f-nl" placeholder="قائمة جديدة…"><button class="btn" id="f-addl" type="button">إضافة</button></div>
     <label>ملاحظة (اختياري)</label>
     <input id="f-note" value="${esc(d.note)}" placeholder="مثلاً: آخر موعد للتقديم 15 ديسمبر">
     <div class="row end">
       ${isNew ? '' : '<button class="btn danger" id="f-del" type="button">حذف</button>'}
       <button class="btn" id="f-cancel" type="button">إلغاء</button>
       <button class="btn pri" id="f-save" type="button">حفظ</button>
     </div>`
  );

  const platSel = sh.querySelector('#f-plat');
  const urlIn = sh.querySelector('#f-url');
  platSel.value = d.plat || platOf(cleanUrl(d.url) || '').k;

  urlIn.addEventListener('input', () => {
    if (manual) return;
    const u = cleanUrl(urlIn.value);
    platSel.value = platOf(u || '').k;
  });
  platSel.addEventListener('change', () => { manual = true; });

  const chips = sh.querySelector('#f-chips');
  const drawChips = () => {
    chips.innerHTML = S.lists.length
      ? S.lists.map(l => `<button type="button" class="chip ${sel.has(l.id) ? 'on' : ''}" data-id="${esc(l.id)}" style="--c:${esc(l.color)}">${l.icon} ${esc(l.name)}</button>`).join('')
      : '<span class="sub">ما عندك قوائم، أضف وحدة تحت</span>';
  };
  drawChips();
  chips.onclick = e => {
    const b = e.target.closest('.chip');
    if (!b) return;
    const id = b.dataset.id;
    sel.has(id) ? sel.delete(id) : sel.add(id);
    drawChips();
  };

  sh.querySelector('#f-addl').onclick = () => {
    const inp = sh.querySelector('#f-nl');
    const name = inp.value.trim();
    if (!name) return;
    const l = { id: uid(), name, icon: '📁', color: COLORS[S.lists.length % COLORS.length] };
    S.lists.push(l);
    sel.add(l.id);
    save();
    inp.value = '';
    drawChips();
  };

  sh.querySelector('#f-cancel').onclick = closeSheet;

  if (!isNew) {
    sh.querySelector('#f-del').onclick = () => {
      if (!confirm('حذف هذا العنصر نهائياً؟')) return;
      S.items = S.items.filter(x => x.id !== it.id);
      save(); closeSheet(); render(); toast('تم الحذف');
    };
  }

  sh.querySelector('#f-save').onclick = () => {
    const text = sh.querySelector('#f-text').value.trim();
    const url = cleanUrl(urlIn.value);
    if (url === null) return toast('الرابط غير صحيح');
    if (!text && !url) return toast('اكتب نص أو ضع رابط');
    const plat = platSel.value;
    const note = sh.querySelector('#f-note').value.trim();
    const title = sh.querySelector('#f-title').value.trim();
    const lists = [...sel];
    let target;

    if (isNew) {
      const dup = url && S.items.find(x => x.url === url);
      if (dup) {
        dup.lists = [...new Set([...dup.lists, ...lists])];
        if (note && !dup.note) dup.note = note;
        save(); closeSheet(); render();
        return toast('كان محفوظ من قبل، أضفته للقوائم المختارة');
      }
      target = { id: uid(), text, url, plat, note, title, lists, ts: Date.now() };
      S.items.unshift(target);
    } else {
      if (it.url !== url) { delete it.mt; delete it.desc; delete it.img; delete it.pf; }
      Object.assign(it, { text, url, plat, note, title, lists });
      target = it;
    }
    save(); closeSheet(); render(); toast('تم الحفظ ✓');
    if (url) enrich(target);
  };
}

/* ---------- إضافة / تعديل قائمة ---------- */
function listSheet(l) {
  const isNew = !l;
  const d = l || { name: '', icon: ICONS[0], color: COLORS[S.lists.length % COLORS.length] };
  let icon = d.icon, color = d.color;

  const sh = sheet(
    `<h2>${isNew ? 'قائمة جديدة' : 'تعديل القائمة'}</h2>
     <label>الاسم</label>
     <input id="l-name" value="${esc(d.name)}" placeholder="مثلاً: العقار">
     <label>الأيقونة</label>
     <div class="pick" id="l-icons"></div>
     <label>اللون</label>
     <div class="pick cols" id="l-cols"></div>
     <div class="row end">
       ${isNew ? '' : '<button class="btn danger" id="l-del" type="button">حذف القائمة</button>'}
       <button class="btn" id="l-cancel" type="button">إلغاء</button>
       <button class="btn pri" id="l-save" type="button">حفظ</button>
     </div>`
  );
  const di = sh.querySelector('#l-icons'), dc = sh.querySelector('#l-cols');
  const draw = () => {
    di.innerHTML = ICONS.map(x => `<button type="button" data-v="${x}" class="${x === icon ? 'on' : ''}">${x}</button>`).join('');
    dc.innerHTML = COLORS.map(x => `<button type="button" data-v="${x}" style="--c:${x}" class="${x === color ? 'on' : ''}"></button>`).join('');
  };
  draw();
  di.onclick = e => { const b = e.target.closest('button'); if (b) { icon = b.dataset.v; draw(); } };
  dc.onclick = e => { const b = e.target.closest('button'); if (b) { color = b.dataset.v; draw(); } };
  sh.querySelector('#l-cancel').onclick = closeSheet;

  if (!isNew) {
    sh.querySelector('#l-del').onclick = () => {
      if (!confirm('حذف القائمة؟ المحفوظات اللي فيها ما تنحذف، تصير «غير مصنّف» إذا ما كانت في قائمة ثانية.')) return;
      S.lists = S.lists.filter(x => x.id !== l.id);
      S.items.forEach(i => { i.lists = i.lists.filter(id => id !== l.id); });
      save(); closeSheet();
      V = { n: 'home', id: null, f: '', q: '' };
      render(); toast('تم حذف القائمة');
    };
  }

  sh.querySelector('#l-save').onclick = () => {
    const name = sh.querySelector('#l-name').value.trim();
    if (!name) return toast('اكتب اسم القائمة');
    if (isNew) S.lists.push({ id: uid(), name, icon, color });
    else Object.assign(l, { name, icon, color });
    save(); closeSheet(); render();
  };
}

/* ---------- الإعدادات ---------- */
function settingsSheet() {
  const sh = sheet(
    `<h2>الإعدادات</h2>
     <p class="sub">${S.items.length} محفوظ في ${S.lists.length} قائمة. كل شي مخزّن على جوالك فقط.</p>
     <div class="row"><button class="btn pri" id="s-exp" type="button">تصدير نسخة احتياطية</button></div>
     <div class="row"><button class="btn" id="s-imp" type="button">استيراد نسخة احتياطية</button><input id="s-file" type="file" accept="application/json,.json" hidden></div>
     ${installEv ? '<div class="row"><button class="btn" id="s-inst" type="button">تثبيت التطبيق على الشاشة</button></div>' : ''}
     <p class="sub" style="margin-top:16px">نصيحة: صدّر نسخة احتياطية من وقت لوقت، لأن لو مسحت بيانات المتصفح تروح المحفوظات.</p>
     <div class="row end"><button class="btn" id="s-close" type="button">إغلاق</button></div>`
  );
  sh.querySelector('#s-close').onclick = closeSheet;

  sh.querySelector('#s-exp').onclick = () => {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mahfoozati-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('تم التصدير');
  };

  const file = sh.querySelector('#s-file');
  sh.querySelector('#s-imp').onclick = () => file.click();
  file.onchange = () => {
    const f = file.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const d = JSON.parse(rd.result);
        if (!Array.isArray(d.lists) || !Array.isArray(d.items)) throw 0;
        if (!confirm('سيتم استبدال كل المحفوظات الحالية بالنسخة المستوردة. متأكد؟')) return;
        d.items.forEach(i => { i.lists = Array.isArray(i.lists) ? i.lists : []; });
        S = { lists: d.lists, items: d.items };
        save(); closeSheet(); V = { n: 'home', id: null, f: '', q: '' }; render(); toast('تم الاستيراد ✓');
      } catch (e) { toast('الملف غير صالح'); }
    };
    rd.readAsText(f);
  };

  const inst = sh.querySelector('#s-inst');
  if (inst) inst.onclick = async () => { installEv.prompt(); installEv = null; closeSheet(); };
}

/* ================= الأحداث ================= */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const a = b.dataset.act, id = b.dataset.id;
  const item = id ? S.items.find(x => x.id === id) : null;
  switch (a) {
    case 'settings': settingsSheet(); break;
    case 'new': {
      const real = V.n === 'list' && S.lists.some(l => l.id === V.id);
      itemSheet(null, real ? { lists: [V.id] } : {});
      break;
    }
    case 'newlist': listSheet(); break;
    case 'open':
      V = { n: 'list', id, f: '', q: '' };
      history.pushState({ v: 'list' }, '');
      render(); window.scrollTo(0, 0);
      break;
    case 'back':
      if (history.state && history.state.v === 'list') history.back();
      else { V = { n: 'home', id: null, f: '', q: '' }; render(); }
      break;
    case 'editlist': listSheet(S.lists.find(l => l.id === V.id)); break;
    case 'filter': V.f = b.dataset.k; drawList(); break;
    case 'edit': if (item) itemSheet(item); break;
    case 'copy':
      if (item) {
        const t = [item.text, item.url].filter(Boolean).join('\n');
        (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject())
          .then(() => toast('تم النسخ'), () => toast('تعذر النسخ'));
      }
      break;
    case 'expand': b.classList.toggle('open'); break;
  }
});

window.addEventListener('popstate', () => {
  closeSheet();
  if (V.n === 'list') { V = { n: 'home', id: null, f: '', q: '' }; render(); }
});

/* ================= استقبال المشاركة ================= */
function handleShare() {
  const p = new URLSearchParams(location.search);
  const title = (p.get('title') || '').trim();
  let text = (p.get('text') || '').trim();
  let url = (p.get('url') || '').trim();
  if (!title && !text && !url) return;

  if (!url) {
    const m = text.match(/https?:\/\/[^\s]+/);
    if (m) { url = m[0]; text = text.replace(m[0], '').trim(); }
  }
  const parts = [];
  if (title && title !== text) parts.push(title);
  if (text) parts.push(text);
  const body = parts.join('\n');

  history.replaceState(null, '', location.pathname);
  itemSheet(null, { text: body, url: cleanUrl(url) || url });
}

/* ================= المعاينة التلقائية من الرابط ================= */
const GEN = /^(instagram|snapchat|x|twitter|tiktok|facebook|youtube|threads|log ?in|sign ?in)\b/i;
const enriching = new Set();

async function enrich(it) {
  if (!it || !it.url || enriching.has(it.id)) return;
  enriching.add(it.id);
  it.pf = Date.now();
  try {
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), 10000);
    const r = await fetch('https://api.microlink.io/?url=' + encodeURIComponent(it.url), { signal: c.signal });
    clearTimeout(t);
    const j = await r.json();
    if (j && j.status === 'success' && j.data) {
      const d = j.data;
      const cl = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 300);
      let mt = cl(d.title), desc = cl(d.description);
      if (GEN.test(mt) && mt.length < 25) mt = '';
      if (desc === mt) desc = '';
      it.mt = mt;
      it.desc = desc;
      it.img = d.image && /^https:\/\//i.test(d.image.url || '') ? d.image.url : '';
    }
  } catch (e) { /* بدون إنترنت أو انتهى الحد المجاني، نحاول لاحقاً */ }
  enriching.delete(it.id);
  save();
  if ($('#res')) { if (V.n === 'home') drawHome(); else drawList(); }
}

function backfill() {
  const day = 864e5;
  S.items
    .filter(i => i.url && !i.mt && !i.desc && (!i.pf || Date.now() - i.pf > day))
    .slice(0, 5)
    .forEach((i, k) => setTimeout(() => enrich(i), k * 1500));
}

render();
handleShare();
backfill();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

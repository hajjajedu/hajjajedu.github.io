// ==================== المكتبة التعليمية: فيديوهات وملفات الشعب والوحدات ====================
(function () {
  const TAB = 'library', MAX_MB = 50;
  let items = [], loadError = false, fDiv = 'all', fType = 'all', q = '', formOpen = false;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = id => document.getElementById(id);
  const api = () => SUPABASE_URL + '/rest/v1/edu_library';
  const canPublish = () => currentUser && ['manager', 'division'].includes(currentUser.role);
  const canDelete = it => currentUser.role === 'manager' || it.publisher_id === currentUser.id;
  const ytId = u => (String(u).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/) || [])[1];
  const field = 'w-full px-3 py-2.5 border border-slate-300 text-sm bg-white';

  async function load() {
    try {
      const r = await fetch(api() + '?select=*&order=created_at.desc', { headers: sbHeaders() });
      if (!r.ok) throw new Error(r.status);
      items = await r.json(); loadError = false;
    } catch (e) { loadError = true; }
    if (activeTab === TAB) list();
  }

  function media(it) {
    const y = ytId(it.url);
    if (y) return `<iframe class="w-full aspect-video" src="https://www.youtube-nocookie.com/embed/${y}" title="${esc(it.title)}" loading="lazy" allowfullscreen></iframe>`;
    if (!/^https:\/\//i.test(it.url)) return '';
    if (it.kind === 'video' && /\.(mp4|webm|mov|m4v)(\?|$)/i.test(it.url)) return `<video class="w-full aspect-video bg-black" controls preload="metadata" src="${esc(it.url)}"></video>`;
    return `<a class="flex items-center justify-center gap-2 aspect-video bg-slate-100 font-bold text-sm text-teal-800" href="${esc(it.url)}" target="_blank" rel="noopener"><i data-lucide="${it.kind === 'video' ? 'play' : 'file-down'}" class="w-5 h-5"></i>${it.kind === 'video' ? 'مشاهدة الفيديو' : 'فتح الملف'}</a>`;
  }

  function list() {
    const box = $('lib-list'); if (!box) return;
    const rows = items.filter(i => (fDiv === 'all' || i.division === fDiv) && (fType === 'all' || i.kind === fType) && (i.title + ' ' + (i.description || '')).includes(q));
    box.innerHTML = loadError ? '<p class="glass-card p-6 text-sm">تعذّر تحميل المكتبة. تحقق من الاتصال، ومن تنفيذ ملف supabase_library.sql.</p>'
      : !rows.length ? '<p class="glass-card p-6 text-sm">لا يوجد محتوى منشور هنا حتى الآن.</p>'
      : `<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">${rows.map(i => `
        <article class="glass-card overflow-hidden">${media(i)}
          <div class="p-4">
            <h3 class="font-bold text-slate-900">${esc(i.title)}</h3>
            <p class="text-xs text-teal-700 font-semibold">${esc(i.division)}</p>
            <p class="text-sm text-slate-600 mt-1">${esc(i.description)}</p>
            <div class="flex justify-between text-xs text-slate-500 mt-3"><span>${new Date(i.created_at).toLocaleDateString('ar-IQ')}</span>
            ${canDelete(i) ? `<button data-del="${esc(i.id)}" class="text-rose-700 font-bold">حذف</button>` : ''}</div>
          </div></article>`).join('')}</div>`;
    box.querySelectorAll('[data-del]').forEach(b => b.onclick = () => appConfirm('سيُحذف هذا المحتوى من المكتبة.', () => remove(b.dataset.del), 'حذف المحتوى', 'حذف'));
    lucide.createIcons();
  }

  async function remove(id) {
    const it = items.find(x => String(x.id) === id); if (!it || !canDelete(it)) return;
    const r = await fetch(`${api()}?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', headers: sbHeaders() }).catch(() => null);
    if (!r || !r.ok) return showToast('تعذّر الحذف', 'error');
    const mark = '/object/public/library/';
    if (it.url.startsWith(SUPABASE_URL) && it.url.includes(mark))
      fetch(SUPABASE_URL + '/storage/v1/object/library/' + it.url.split(mark)[1], { method: 'DELETE', headers: sbHeaders() }).catch(() => {});
    showToast('تم الحذف'); load();
  }

  async function publish(e) {
    e.preventDefault();
    const file = $('lib-file').files[0], btn = $('lib-send');
    let url = $('lib-url').value.trim();
    if (!file && !/^https:\/\//i.test(url)) return showToast('أضف رابطاً يبدأ بـ https أو اختر ملفاً', 'error');
    if (file && file.size > MAX_MB * 1048576) return showToast(`الحد الأقصى ${MAX_MB} ميغابايت. للفيديو الأكبر استخدم رابط يوتيوب`, 'error');
    btn.disabled = true; btn.textContent = 'جارٍ النشر...';
    try {
      if (file) {
        const path = Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + file.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '');
        const up = await fetch(`${SUPABASE_URL}/storage/v1/object/library/${path}`, { method: 'POST', headers: { ...sbHeaders(), 'Content-Type': file.type || 'application/octet-stream' }, body: file });
        if (!up.ok) throw new Error('upload');
        url = `${SUPABASE_URL}/storage/v1/object/public/library/${path}`;
      }
      const r = await fetch(api(), { method: 'POST', headers: sbHeaders('return=minimal'), body: JSON.stringify({
        title: $('lib-title').value.trim(), description: $('lib-desc').value.trim(), kind: $('lib-kind').value,
        division: $('lib-div').value, url, publisher_id: currentUser.id }) });
      if (!r.ok) throw new Error('save');
      formOpen = false; showToast('تم النشر'); addAudit('نشر في المكتبة', $('lib-title').value.trim());
      render(); load();
    } catch (err) { showToast('تعذّر النشر. تحقق من الاتصال وإعداد Supabase', 'error'); btn.disabled = false; btn.textContent = 'نشر'; }
  }

  function render() {
    destroyCharts();
    const host = $('main-content');
    const names = state.divisions.map(d => d.name);
    const own = (state.divisions.find(d => d.id === currentUser.entityId) || {}).name || currentUser.name;
    const pubNames = currentUser.role === 'manager' ? ['إدارة القسم', ...names] : [own];
    const opt = (v, t, sel) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(t)}</option>`;
    host.innerHTML = `<div id="lib-root" class="space-y-4">
      <div class="flex flex-wrap gap-2">
        <input id="lib-q" class="${field} flex-1 min-w-[10rem]" style="width:auto" placeholder="ابحث بالعنوان" value="${esc(q)}">
        <select id="lib-fdiv" class="${field}" style="width:auto">${opt('all', 'كل الشعب والوحدات', fDiv)}${['إدارة القسم', ...names].map(n => opt(n, n, fDiv)).join('')}</select>
        <select id="lib-ftype" class="${field}" style="width:auto">${opt('all', 'الكل', fType)}${opt('video', 'فيديوهات', fType)}${opt('file', 'ملفات', fType)}</select>
        ${canPublish() ? `<button id="lib-add" class="px-4 py-2.5 rounded-lg bg-[#0f2942] text-white font-bold text-sm">${formOpen ? 'إغلاق' : 'نشر محتوى'}</button>` : ''}
      </div>
      ${formOpen && canPublish() ? `<form id="lib-form" class="glass-card p-4 grid gap-3 sm:grid-cols-2">
        <input id="lib-title" required maxlength="150" class="${field}" placeholder="العنوان">
        <select id="lib-div" class="${field}">${pubNames.map(n => opt(n, n)).join('')}</select>
        <select id="lib-kind" class="${field}">${opt('video', 'فيديو تعليمي')}${opt('file', 'ملف')}</select>
        <input id="lib-url" type="url" class="${field}" placeholder="رابط يوتيوب أو رابط الملف">
        <label class="sm:col-span-2 text-sm">أو ارفع ملفاً (حتى ${MAX_MB} ميغابايت)<input id="lib-file" type="file" class="${field}" accept="video/mp4,video/webm,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,image/*"></label>
        <textarea id="lib-desc" rows="2" class="${field} sm:col-span-2" placeholder="وصف مختصر"></textarea>
        <button id="lib-send" class="sm:col-span-2 py-2.5 rounded-lg bg-teal-700 text-white font-bold text-sm">نشر</button></form>` : ''}
      <div id="lib-list"></div></div>`;
    $('lib-q').oninput = e => { q = e.target.value.trim(); list(); };
    $('lib-fdiv').onchange = e => { fDiv = e.target.value; list(); };
    $('lib-ftype').onchange = e => { fType = e.target.value; list(); };
    if ($('lib-add')) $('lib-add').onclick = () => { formOpen = !formOpen; render(); };
    if ($('lib-form')) $('lib-form').onsubmit = publish;
    list();
  }

  if (typeof V9_SIDEBAR_GROUPS !== 'undefined') V9_SIDEBAR_GROUPS.find(g => g.key === 'resources').ids.unshift(TAB);
  const nav = getNavItems;
  getNavItems = function () {
    const r = nav();
    if (currentUser && !r.some(x => x.id === TAB)) r.splice(1, 0, { id: TAB, label: 'المكتبة التعليمية', icon: 'clapperboard' });
    return r;
  };
  const tab = renderCurrentTab;
  renderCurrentTab = function () {
    tab.apply(this, arguments);
    if (activeTab !== TAB || !currentUser) return;
    $('header-actions').innerHTML = '';
    $('page-title').textContent = 'المكتبة التعليمية';
    $('page-subtitle').textContent = 'فيديوهات وملفات تعليمية تنشرها الشعب والوحدات';
    render(); load();
  };
})();

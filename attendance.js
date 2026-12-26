// ==================== حضور وغياب موظفي القسم ====================
(function () {
  const TAB = 'attendance';
  const STATUS = { present: 'حاضر', late: 'متأخر', leave: 'مجاز', absent: 'غائب' };
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const isFollowUp = () => {
    const d = state.divisions.find(x => x.id === currentUser.entityId);
    return currentUser.role === 'division' && /متابعة/.test(`${d ? d.name : ''} ${currentUser.name || ''} ${currentUser.roleLabel || ''}`);
  };
  const allowed = () => currentUser && (['manager', 'deputy'].includes(currentUser.role) || isFollowUp());
  const atSchool = u => /مدرسة|ابتدائية|متوسطة|[إا]عدادية|ثانوية|روضة/.test(u.workplace || '') || (state.schools || []).some(x => x.name && x.name === u.workplace);
  const inUnit = u => state.divisions.some(d => d.id === u.entityId || (d.name && d.name === u.workplace)) || /شعبة|وحدة|القسم|الديوان/.test(u.workplace || '');
  const isHq = u => u.role !== 'school' && u.role !== 'manager' && (['division', 'clerk', 'deputy'].includes(u.role) || inUnit(u) || (u.role === 'staff' && !atSchool(u)));
  const unitOf = u => state.divisions.find(d => d.id === u.entityId) || state.divisions.find(d => d.name && d.name === u.workplace);
  const isMain = (u, d) => d && (u.id === 'u_' + d.id || u.name === d.name);
  const label = u => { const d = unitOf(u); return isMain(u, d) && d.head ? d.head : u.name; };
  const unitName = u => (unitOf(u) || {}).name || 'موظفو القسم';
  const staff = () => state.users.filter(u => isHq(u) && u.active !== false && (place === 'all' || (u.workplace || '') === place));
  const api = () => SUPABASE_URL + '/rest/v1/edu_attendance';
  let day = today(), place = 'all', marks = {}, ready = false, ticket = 0;
  const field = 'px-3 py-2 border border-slate-300 text-sm bg-white';
  const btn = 'px-4 py-2 rounded-lg text-sm font-bold ';

  let pin = '';
  const rpc = async (fn, body) => {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: sbHeaders(), body: JSON.stringify(body) });
    const t = await r.text();
    if (!r.ok) throw new Error(t);
    return t ? JSON.parse(t) : null;
  };
  const why = e => /BAD_PIN/.test(e.message) ? 'رمز وحدة المتابعة غير صحيح' : /EXPIRED/.test(e.message) ? 'انتهت صلاحية الرمز، امسح الرمز الظاهر الآن'
    : /DEVICE/.test(e.message) ? 'هذا الهاتف أو الحساب مرتبط بغيره. راجع وحدة المتابعة' : 'تعذّر الاتصال. تحقق من الإنترنت وإعداد قاعدة البيانات';

  function overlay(title, onClose) {
    const o = document.createElement('div');
    o.className = 'fixed inset-0 z-[90] flex items-center justify-center p-4';
    o.style.background = 'rgba(6,38,42,.95)';
    o.innerHTML = `<div class="w-full max-w-md bg-white rounded-xl p-5 text-center space-y-3" style="color:#10201f;background:#fff">
      <p class="font-bold">${title}</p><div data-body class="flex justify-center"></div><p data-msg class="text-sm"></p>
      <button class="px-5 py-2 rounded-lg bg-slate-200 font-bold text-sm">إغلاق</button></div>`;
    document.body.appendChild(o);
    o.querySelector('button').onclick = () => { o.remove(); onClose(); };
    return o;
  }

  async function showQr() {
    if (!pin) return showToast('أدخل رمز وحدة المتابعة أولاً', 'warning');
    let timer, open = true, last = '';
    const o = overlay('امسح الرمز لتسجيل حضورك', () => { open = false; clearTimeout(timer); load(); });
    const body = o.querySelector('[data-body]'), msg = o.querySelector('[data-msg]');
    (async function tick() {
      try {
        const code = await rpc('att_code', { p_pin: pin });
        if (!open) return;
        if (code !== last) { last = code; body.innerHTML = ''; new QRCode(body, { text: location.origin + location.pathname + '#att=' + code, width: 260, height: 260 }); }
        const rows = await fetchRange(today(), today());
        const names = rows.filter(r => /^QR /.test(r.note || '')).map(r => '✓ ' + r.name);
        msg.textContent = `سجّل الحضور: ${names.length}\n${names.join('، ')}`;
        msg.style.whiteSpace = 'pre-line';
      } catch (e) { body.innerHTML = ''; last = ''; msg.textContent = why(e); }
      if (open) timer = setTimeout(tick, 3000);
    })();
  }

  const codeIn = t => (String(t).match(/(?:#att=|^ATT:)([0-9a-f]{32})/) || [])[1];
  async function checkin(code, who, o) {
    const msg = o.querySelector('[data-msg]');
    msg.textContent = 'جارٍ التسجيل...';
    try {
      let device = localStorage.getItem('att_device');
      if (!device) { device = Date.now() + '-' + Math.random().toString(36).slice(2); localStorage.setItem('att_device', device); }
      await rpc('att_checkin', { p_code: code, p_user: who.id, p_name: who.name, p_device: device });
      o.querySelector('[data-body]').innerHTML = '';
      msg.innerHTML = `<span style="display:block;font-size:1.5rem;font-weight:700;color:#0b3438">تم تسجيل الحضور</span><span style="display:block">${esc(who.name)}</span><span style="display:block;margin-top:.5rem;font-size:1.1rem">وفقكم الله لما يحب ويرضى</span>`;
    } catch (e) { msg.textContent = why(e); }
  }
  let pending = codeIn(location.hash);
  if (pending) history.replaceState(null, '', location.pathname + location.search);
  function usePending(who) {
    const code = pending; pending = null;
    checkin(code, who, overlay('تسجيل الحضور', () => {}));
  }

  function scan() {
    let done = false;
    const reader = document.createElement('div'); reader.id = 'att-reader'; reader.style.width = '100%';
    let camera, starting;
    const stop = () => { done = true; if (starting) starting.then(() => camera.stop()).catch(() => {}); };
    const o = overlay('وجّه الكاميرا نحو رمز الديوان', stop);
    o.querySelector('[data-body]').appendChild(reader);
    const msg = o.querySelector('[data-msg]');
    camera = new Html5Qrcode('att-reader');
    starting = camera.start({ facingMode: 'environment' }, { fps: 10, qrbox: 220 }, async text => {
      const code = codeIn(text);
      if (done || !code) return;
      stop();
      checkin(code, { id: currentUser.id, name: label(currentUser) }, o);
    });
    starting.catch(() => { msg.textContent = 'تعذّر فتح الكاميرا. اسمح للموقع باستخدامها'; });
  }

  async function fetchRange(from, to) {
    let all = [];
    for (let offset = 0; ; offset += 1000) {
      const r = await fetch(`${api()}?select=*&day=gte.${from}&day=lte.${to}&order=day,user_id&limit=1000&offset=${offset}`, { headers: sbHeaders() });
      if (!r.ok) throw new Error(r.status);
      const rows = await r.json(); all = all.concat(rows);
      if (rows.length < 1000) return all;
    }
  }

  async function load() {
    const mine = ++ticket; ready = false; marks = {}; table('جارٍ التحميل...');
    try {
      const rows = await fetchRange(day, day);
      if (mine !== ticket) return;
      rows.forEach(r => { marks[r.user_id] = { status: r.status, note: r.note || '' }; });
      ready = true; table();
    } catch (e) { if (mine === ticket) table('تعذّر التحميل. تحقق من الاتصال، ومن تنفيذ ملف supabase_attendance.sql.'); }
  }

  function counts() {
    const list = staff(), c = k => list.filter(u => (marks[u.id] || {}).status === k).length;
    $('att-sum').textContent = Object.entries(STATUS).map(([k, v]) => `${v}: ${c(k)}`).join('، ') + `، غير مسجل: ${list.filter(u => !(marks[u.id] || {}).status).length}`;
  }

  function table(message) {
    const box = $('att-list'); if (!box) return;
    const list = staff();
    $('att-sum').textContent = '';
    if (message || !list.length) { box.innerHTML = `<p class="glass-card p-6 text-sm">${message || 'لا يوجد موظفون. أضفهم من صفحة حسابات الكادر.'}</p>`; return; }
    box.innerHTML = `<div class="glass-card divide-y divide-slate-100">${list.slice().sort((a, b) => unitName(a).localeCompare(unitName(b), 'ar') || Number(isMain(b, unitOf(b))) - Number(isMain(a, unitOf(a)))).map((u, i, all) => { const m = marks[u.id] || {}, d = unitOf(u), head = isMain(u, d); return `${!i || unitName(all[i - 1]) !== unitName(u) ? `<div class="px-3 py-2 bg-slate-100 font-bold text-sm text-teal-800">${esc(unitName(u))}</div>` : ''}
      <div class="p-3 flex flex-wrap items-center gap-2" data-u="${esc(u.id)}">
        <div class="flex-1 min-w-[10rem]"><div class="font-bold text-sm">${head && !d.head ? 'لم يُكتب اسم المسؤول' : esc(label(u))}</div><div class="text-xs text-slate-500">${head ? 'المسؤول' : esc(u.jobTitle || u.roleLabel || 'موظف')}</div>${head ? `<button type="button" data-name="${esc(d.id)}" class="text-xs font-bold text-teal-700">كتابة اسم المسؤول</button>` : ''}</div>
        <select class="${field}" aria-label="حالة ${esc(label(u))}"><option value="">غير مسجل</option>${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${m.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <input class="${field}" maxlength="200" placeholder="ملاحظة" value="${esc(m.note)}">
        <button type="button" data-reset class="text-xs font-bold text-teal-700">فك ربط الهاتف</button>
      </div>`; }).join('')}</div>`;
    box.querySelectorAll('[data-name]').forEach(b => b.onclick = () => {
      const d = state.divisions.find(x => String(x.id) === b.dataset.name);
      const name = (prompt('اسم مسؤول ' + d.name, d.head || '') || '').trim();
      if (name) { d.head = name; saveState(); table(); }
    });
    box.querySelectorAll('[data-u]').forEach(row => {
      const id = row.dataset.u, sel = row.querySelector('select'), note = row.querySelector('input');
      row.querySelector('[data-reset]').onclick = async () => {
        if (!pin) return showToast('أدخل رمز وحدة المتابعة أولاً', 'warning');
        try { await rpc('att_reset_device', { p_pin: pin, p_user: id }); showToast('تم فك ربط الهاتف'); } catch (e) { showToast(why(e), 'error'); }
      };
      sel.onchange = note.oninput = () => { marks[id] = { status: sel.value, note: note.value }; counts(); };
    });
    counts();
  }

  async function save() {
    if (!ready || !allowed()) return;
    const rows = staff().filter(u => (marks[u.id] || {}).status).map(u => ({ day, user_id: u.id, name: label(u), status: marks[u.id].status, note: marks[u.id].note.trim(), recorded_by: currentUser.name }));
    if (!rows.length) return showToast('حدد حالة موظف واحد على الأقل', 'warning');
    if (!pin) return showToast('أدخل رمز وحدة المتابعة أولاً', 'warning');
    try { await rpc('att_save', { p_pin: pin, p_rows: rows }); } catch (e) { return showToast(why(e), 'error'); }
    showToast(`تم حفظ حضور ${rows.length} موظف`); addAudit('تسجيل الحضور', day);
  }

  async function monthly() {
    const month = day.slice(0, 7), [y, m] = month.split('-').map(Number);
    let rows;
    try { rows = await fetchRange(month + '-01', `${month}-${pad(new Date(y, m, 0).getDate())}`); }
    catch (e) { return showToast('تعذّر تحميل الخلاصة', 'error'); }
    const ids = new Set(staff().map(u => u.id)), sum = {};
    rows.filter(r => place === 'all' || ids.has(r.user_id)).forEach(r => {
      sum[r.user_id] = sum[r.user_id] || { name: r.name, present: 0, late: 0, leave: 0, absent: 0 };
      sum[r.user_id][r.status]++;
    });
    const safe = v => /^[=+\-@]/.test(v) ? "'" + v : v;
    const lines = [['الاسم', ...Object.values(STATUS)], ...Object.values(sum).map(s => [safe(s.name), ...Object.keys(STATUS).map(k => s[k])])];
    const csv = '\ufeff' + lines.map(l => l.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `attendance-${month}.csv`; a.click(); URL.revokeObjectURL(a.href);
  }

  function render() {
    const host = $('main-content');
    if (!allowed()) { host.innerHTML = ''; return; }
    const places = [...new Set(state.users.filter(isHq).map(u => u.workplace).filter(Boolean))];
    host.innerHTML = `<div class="space-y-4">
      <div class="flex flex-wrap gap-2">
        <input id="att-pin" type="password" autocomplete="off" class="${field}" placeholder="رمز وحدة المتابعة" value="${esc(pin)}">
        <button id="att-qr" class="${btn}bg-[#0f2942] text-white">عرض رمز الحضور</button>
        <input id="att-day" type="date" class="${field}" value="${day}" max="${today()}">
        <select id="att-place" class="${field}"><option value="all">كل أماكن العمل</option>${places.map(p => `<option value="${esc(p)}" ${p === place ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>
        <button id="att-all" class="${btn}bg-slate-200">تحديد الباقين حاضرين</button>
        <button id="att-save" class="${btn}bg-[#0f2942] text-white">حفظ الحضور</button>
        <button id="att-month" class="${btn}bg-teal-700 text-white">تنزيل خلاصة الشهر (Excel)</button>
      </div>
      <p id="att-sum" class="text-sm font-bold"></p><div id="att-list"></div></div>`;
    $('att-day').onchange = e => { day = e.target.value || today(); load(); };
    $('att-place').onchange = e => { place = e.target.value; if (ready) table(); };
    $('att-all').onclick = () => { if (!ready) return; staff().forEach(u => { if (!(marks[u.id] || {}).status) marks[u.id] = { status: 'present', note: (marks[u.id] || {}).note || '' }; }); table(); };
    $('att-save').onclick = save;
    $('att-pin').oninput = e => { pin = e.target.value; };
    $('att-qr').onclick = showQr;
    $('att-month').onclick = monthly;
    load();
  }

  if (typeof V9_SIDEBAR_GROUPS !== 'undefined') V9_SIDEBAR_GROUPS.find(g => g.key === 'operations').ids.unshift(TAB);
  const nav = getNavItems;
  getNavItems = function () {
    const r = nav();
    if (allowed() && !r.some(x => x.id === TAB)) r.splice(1, 0, { id: TAB, label: 'الحضور والغياب', icon: 'user-check' });
    return r;
  };
  const canScan = () => currentUser && isHq(currentUser);
  if (typeof V9_SIDEBAR_GROUPS !== 'undefined') V9_SIDEBAR_GROUPS.find(g => g.key === 'operations').ids.unshift('checkin');
  const nav2 = getNavItems;
  getNavItems = function () {
    const r = nav2();
    if (canScan() && !r.some(x => x.id === 'checkin')) r.splice(1, 0, { id: 'checkin', label: 'تسجيل حضوري', icon: 'scan-line' });
    return r;
  };
  const tab = renderCurrentTab;
  renderCurrentTab = function () {
    tab.apply(this, arguments);
    if (activeTab === 'checkin' && canScan()) {
      destroyCharts();
      $('header-actions').innerHTML = '';
      $('page-title').textContent = 'تسجيل حضوري';
      $('page-subtitle').textContent = 'امسح الرمز المعروض في ديوان القسم';
      $('main-content').innerHTML = '<button id="att-scan" class="w-full max-w-sm py-4 rounded-xl bg-[#0f2942] text-white font-bold">مسح رمز الحضور</button>';
      $('att-scan').onclick = scan;
      return;
    }
    if (canScan()) {
      const who = { id: currentUser.id, name: label(currentUser) };
      localStorage.setItem('att_user', JSON.stringify(who));
      if (pending) usePending(who);
    }
    if (canScan() && activeTab !== TAB) {
      $('main-content').insertAdjacentHTML('afterbegin', '<button id="att-go" class="w-full mb-4 py-4 rounded-xl bg-[#0f2942] text-white font-bold">تسجيل حضوري (مسح الرمز)</button>');
      $('att-go').onclick = () => { activeTab = 'checkin'; renderSidebar(); renderCurrentTab(); };
    }
    if (activeTab !== TAB || !allowed()) return;
    destroyCharts();
    $('header-actions').innerHTML = '';
    $('page-title').textContent = 'الحضور والغياب';
    $('page-subtitle').textContent = 'وحدة المتابعة: السجل اليومي لموظفي القسم (إصدار 10.9)';
    render(); lucide.createIcons();
  };
  if (pending) {
    let who = null;
    try { who = JSON.parse(localStorage.getItem('att_user')); } catch (e) {}
    if (who && who.id) usePending(who);
    else showToast('سجّل الدخول بحسابك مرة واحدة ليُسجَّل حضورك', 'warning');
  }
})();

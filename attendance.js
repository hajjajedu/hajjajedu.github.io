// ==================== حضور وغياب موظفي القسم — V11.0 ====================
(function () {
  const STATUS = { present: 'حاضر', late: 'متأخر', leave: 'مجاز', absent: 'غائب' };
  const STATUS_BADGE = {
    present: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    late: 'bg-amber-50 text-amber-700 border-amber-200',
    leave: 'bg-sky-50 text-sky-700 border-sky-200',
    absent: 'bg-rose-50 text-rose-700 border-rose-200'
  };
  const PIN_STORE_KEY = 'hajjaj_att_pin';
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

  const isFollowUp = (u) => {
    const user = u || currentUser;
    if (!user) return false;
    const d = (state.divisions || []).find(x => x.id === user.entityId);
    return user.role === 'division' && /متابعة/.test(`${d ? d.name : ''} ${user.name || ''} ${user.roleLabel || ''}`);
  };
  const isAttendanceManager = () => Boolean(currentUser && (['manager', 'deputy'].includes(currentUser.role) || isFollowUp(currentUser)));

  const atSchool = u => /مدرسة|ابتدائية|متوسطة|[إا]عدادية|ثانوية|روضة/.test(u.workplace || '') || (state.schools || []).some(x => x.name && x.name === u.workplace);
  const inUnit = u => (state.divisions || []).some(d => d.id === u.entityId || (d.name && d.name === u.workplace)) || /شعبة|وحدة|القسم|الديوان/.test(u.workplace || '');
  const isHqAttendanceUser = (u) => {
    if (!u) return false;
    return u.role !== 'school' && u.role !== 'manager' && (['division', 'clerk', 'deputy'].includes(u.role) || inUnit(u) || (u.role === 'staff' && !atSchool(u)));
  };
  const canAttendanceCheckin = () => Boolean(currentUser && isHqAttendanceUser(currentUser));

  const unitOf = u => (state.divisions || []).find(d => d.id === u.entityId) || (state.divisions || []).find(d => d.name && d.name === u.workplace);
  const isMain = (u, d) => Boolean(d && (u.id === 'u_' + d.id || u.name === d.name));
  const label = u => { const d = unitOf(u); return isMain(u, d) && d.head ? d.head : u.name; };
  const unitName = u => (unitOf(u) || {}).name || 'موظفو القسم';

  const api = () => SUPABASE_URL + '/rest/v1/edu_attendance';
  let day = today(), place = 'all', searchQ = '', statusFilter = 'all';
  let marks = {}, ready = false, ticket = 0;
  let pin = '';
  try { pin = sessionStorage.getItem(PIN_STORE_KEY) || ''; } catch (e) { pin = ''; }

  const setPin = (val) => {
    pin = String(val || '');
    try {
      if (pin) sessionStorage.setItem(PIN_STORE_KEY, pin);
      else sessionStorage.removeItem(PIN_STORE_KEY);
    } catch (e) {}
  };

  const staff = () => (state.users || []).filter(u => isHqAttendanceUser(u) && u.active !== false && (place === 'all' || (u.workplace || '') === place));
  const filteredStaff = () => {
    const q = searchQ.trim().toLowerCase();
    return staff().filter(u => {
      const st = (marks[u.id] || {}).status || '';
      if (statusFilter === 'none' && st) return false;
      if (statusFilter !== 'all' && statusFilter !== 'none' && st !== statusFilter) return false;
      if (q) {
        const hay = `${label(u)} ${unitName(u)} ${u.workplace || ''} ${u.jobTitle || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  };

  const field = 'px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20';
  const btn = 'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition ';

  const rpc = async (fn, body) => {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: sbHeaders(), body: JSON.stringify(body) });
    const t = await r.text();
    if (!r.ok) throw new Error(t);
    return t ? JSON.parse(t) : null;
  };

  const why = e => {
    const m = String((e && e.message) || e || '');
    if (/BAD_PIN/.test(m)) return 'رمز وحدة المتابعة غير صحيح';
    if (/EXPIRED/.test(m)) return 'انتهت صلاحية الرمز، امسح الرمز الظاهر الآن';
    if (/DEVICE/.test(m)) return 'هذا الهاتف أو الحساب مرتبط بجهاز آخر. راجع وحدة المتابعة';
    return 'تعذّر الاتصال. تحقق من الإنترنت وإعداد قاعدة البيانات';
  };

  function overlay(title, onClose) {
    const o = document.createElement('div');
    o.className = 'fixed inset-0 z-[90] flex items-center justify-center p-4';
    o.style.background = 'rgba(6,38,42,.92)';
    o.innerHTML = `<div class="w-full max-w-md bg-white rounded-2xl p-5 text-center space-y-3 shadow-2xl border border-slate-200" style="color:#10201f;background:#fff">
      <p class="font-extrabold text-base text-[#0f2942]">${esc(title)}</p>
      <div data-body class="flex justify-center min-h-[40px]"></div>
      <p data-msg class="text-sm text-slate-600"></p>
      <button type="button" data-close class="px-5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 font-bold text-sm transition">إغلاق</button>
    </div>`;
    document.body.appendChild(o);
    const close = () => {
      if (!o.isConnected) return;
      o.remove();
      if (typeof onClose === 'function') onClose();
    };
    o.querySelector('[data-close]').onclick = close;
    o.onclick = (e) => { if (e.target === o) close(); };
    return o;
  }

  async function showQr() {
    if (!pin) return showToast('أدخل رمز وحدة المتابعة أولاً', 'warning');
    if (typeof QRCode === 'undefined') return showToast('مكتبة QRCode غير محمّلة. أعد تحميل الصفحة.', 'error');
    let timer = null, open = true, last = '';
    const o = overlay('امسح الرمز لتسجيل حضورك', () => { open = false; clearTimeout(timer); if (typeof load === 'function') load(); });
    const body = o.querySelector('[data-body]'), msg = o.querySelector('[data-msg]');
    msg.textContent = 'جارٍ توليد الرمز...';
    (async function tick() {
      if (!open) return;
      try {
        const code = await rpc('att_code', { p_pin: pin });
        if (!open) return;
        if (code !== last) {
          last = code;
          body.innerHTML = '';
          new QRCode(body, { text: location.origin + location.pathname + '#att=' + code, width: 250, height: 250, correctLevel: (QRCode.CorrectLevel ? QRCode.CorrectLevel.M : 0) });
        }
        const rows = await fetchRange(today(), today());
        if (!open) return;
        const names = rows.filter(r => /^QR /.test(r.note || '')).map(r => '✓ ' + r.name);
        msg.textContent = `سجّل الحضور بالرمز اليوم: ${names.length}${names.length ? '\n' + names.join('، ') : ''}`;
        msg.style.whiteSpace = 'pre-line';
      } catch (e) {
        if (!open) return;
        body.innerHTML = '';
        last = '';
        msg.textContent = why(e);
      }
      if (open) timer = setTimeout(tick, 3000);
    })();
  }

  const codeIn = t => (String(t || '').match(/(?:#att=|^ATT:)([0-9a-f]{32})/) || [])[1] || '';

  async function checkin(code, who, o) {
    const msg = o.querySelector('[data-msg]');
    const body = o.querySelector('[data-body]');
    msg.textContent = 'جارٍ التسجيل...';
    try {
      let device = localStorage.getItem('att_device');
      if (!device) {
        device = Date.now() + '-' + Math.random().toString(36).slice(2);
        localStorage.setItem('att_device', device);
      }
      const res = await rpc('att_checkin', { p_code: code, p_user: who.id, p_name: who.name, p_device: device });
      body.innerHTML = '';
      const heading = res === 'exists' ? 'تم تسجيل حضورك مسبقاً اليوم' : (res === 'late' ? 'تم تسجيل الحضور (متأخر)' : 'تم تسجيل الحضور بنجاح');
      const color = res === 'late' ? '#b45309' : '#0f766e';
      msg.innerHTML = `<span style="display:block;font-size:1.35rem;font-weight:800;color:${color}">${heading}</span>
        <span style="display:block;margin-top:.35rem;font-weight:700">${esc(who.name)}</span>
        <span style="display:block;margin-top:.5rem;font-size:.95rem;color:#475569">وفقكم الله لما يحب ويرضى</span>`;
    } catch (e) {
      msg.textContent = why(e);
    }
  }

  const PENDING_KEY = 'hajjaj_att_pending';
  const getSavedPending = () => {
    try {
      const raw = sessionStorage.getItem(PENDING_KEY);
      if (!raw) return '';
      const obj = JSON.parse(raw);
      if (!obj || !obj.code || (Date.now() - (obj.ts || 0)) > 120000) {
        sessionStorage.removeItem(PENDING_KEY);
        return '';
      }
      return obj.code;
    } catch (e) { return ''; }
  };
  const setSavedPending = (code) => {
    try {
      if (code) sessionStorage.setItem(PENDING_KEY, JSON.stringify({ code, ts: Date.now() }));
      else sessionStorage.removeItem(PENDING_KEY);
    } catch (e) {}
  };

  let pending = codeIn(location.hash) || getSavedPending();
  if (codeIn(location.hash)) {
    setSavedPending(pending);
    history.replaceState(null, '', location.pathname + location.search);
  }

  function usePending(who) {
    const code = pending || getSavedPending();
    if (!code || !who || !who.id) return;
    pending = '';
    setSavedPending('');
    checkin(code, who, overlay('تسجيل الحضور عبر QR', () => {}));
  }

  function handleAttendanceQrText(rawText) {
    const code = codeIn(rawText);
    if (!code) return false;
    if (!currentUser || !isHqAttendanceUser(currentUser)) {
      if (typeof showToast === 'function') {
        showToast('هذا باركود حضور ديوان القسم — سجّل الدخول بحساب موظف/شعبة أولاً', 'warning');
      }
      return true;
    }
    const who = { id: currentUser.id, name: label(currentUser) };
    localStorage.setItem('att_user', JSON.stringify(who));
    checkin(code, who, overlay('تسجيل الحضور عبر QR', () => {}));
    return true;
  }

  function onAttendanceUserLogin(user) {
    if (!user || !isHqAttendanceUser(user)) return;
    const who = { id: user.id, name: label(user) };
    localStorage.setItem('att_user', JSON.stringify(who));
    if (pending || getSavedPending()) {
      setTimeout(() => usePending(who), 150);
    }
  }

  function scan() {
    if (typeof Html5Qrcode === 'undefined') {
      return showToast('مكتبة الكاميرا غير محمّلة. تحقق من الإنترنت وأعد المحاولة.', 'error');
    }
    let done = false;
    let camera = null;
    let starting = null;
    const reader = document.createElement('div');
    reader.id = 'att-reader-' + Date.now();
    reader.style.width = '100%';
    reader.style.maxWidth = '320px';

    const stop = () => {
      if (done) return;
      done = true;
      if (starting && camera) {
        starting.then(() => camera.stop().catch(() => {})).catch(() => {});
      }
    };

    const o = overlay('وجّه الكاميرا نحو رمز الديوان', stop);
    o.querySelector('[data-body]').appendChild(reader);
    const msg = o.querySelector('[data-msg]');
    msg.textContent = 'جارٍ فتح الكاميرا...';

    try {
      camera = new Html5Qrcode(reader.id);
      starting = camera.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (text) => {
          const code = codeIn(text);
          if (done || !code) return;
          stop();
          const who = { id: currentUser.id, name: label(currentUser) };
          localStorage.setItem('att_user', JSON.stringify(who));
          checkin(code, who, o);
        },
        () => {}
      );
      starting.then(() => { if (!done) msg.textContent = 'ضع رمز QR داخل الإطار'; })
        .catch(() => { msg.textContent = 'تعذّر فتح الكاميرا. اسمح للمتصفح باستخدام الكاميرا.'; });
    } catch (e) {
      msg.textContent = 'تعذّر تشغيل الماسح الضوئي على هذا الجهاز.';
    }
  }

  async function fetchRange(from, to) {
    let all = [];
    for (let offset = 0; ; offset += 1000) {
      const r = await fetch(`${api()}?select=*&day=gte.${from}&day=lte.${to}&order=day,user_id&limit=1000&offset=${offset}`, { headers: sbHeaders() });
      if (!r.ok) throw new Error(r.status);
      const rows = await r.json();
      all = all.concat(rows);
      if (rows.length < 1000) return all;
    }
  }

  async function load() {
    const mine = ++ticket;
    ready = false;
    marks = {};
    table('جارٍ تحميل سجل اليوم...');
    try {
      const rows = await fetchRange(day, day);
      if (mine !== ticket) return;
      rows.forEach(r => { marks[r.user_id] = { status: r.status, note: r.note || '' }; });
      ready = true;
      table();
    } catch (e) {
      if (mine === ticket) table('تعذّر التحميل. تحقق من الاتصال ومن تنفيذ ملف supabase_setup_all_v11.sql.');
    }
  }

  function counts() {
    const el = $('att-sum');
    if (!el) return;
    const list = staff();
    const c = k => list.filter(u => (marks[u.id] || {}).status === k).length;
    const un = list.filter(u => !(marks[u.id] || {}).status).length;
    const pill = (key, text, count, cls) =>
      `<button type="button" data-sf="${key}" class="px-2.5 py-1 rounded-full border text-xs font-bold transition ${statusFilter === key ? 'ring-2 ring-teal-500 ' : ''}${cls}">${text}: ${count}</button>`;
    el.innerHTML = [
      pill('all', 'الكل', list.length, 'bg-slate-100 text-slate-700 border-slate-200'),
      pill('present', STATUS.present, c('present'), STATUS_BADGE.present),
      pill('late', STATUS.late, c('late'), STATUS_BADGE.late),
      pill('leave', STATUS.leave, c('leave'), STATUS_BADGE.leave),
      pill('absent', STATUS.absent, c('absent'), STATUS_BADGE.absent),
      pill('none', 'غير مسجل', un, 'bg-slate-50 text-slate-600 border-slate-200')
    ].join('');
    el.querySelectorAll('[data-sf]').forEach(b => {
      b.onclick = () => { statusFilter = b.dataset.sf; table(); };
    });
  }

  function openEditHeadNameModal(divId) {
    const d = (state.divisions || []).find(x => String(x.id) === String(divId));
    if (!d) return;
    if (typeof openModal === 'function') {
      openModal(`اسم مسؤول ${d.name}`, `
        <form id="att-head-form" class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1.5">الاسم الثلاثي لمسؤول الشعبة / الوحدة</label>
            <input id="att-head-input" type="text" required value="${esc(d.head || '')}" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600" placeholder="أدخل اسم المسؤول" />
          </div>
          <div class="flex items-center justify-end gap-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200">إلغاء</button>
            <button type="submit" class="px-5 py-2 rounded-xl bg-[#0f2942] text-white text-xs font-bold hover:bg-[#1a3f63]">حفظ الاسم</button>
          </div>
        </form>
      `);
      setTimeout(() => { const inp = $('att-head-input'); if (inp) inp.focus(); }, 60);
      const form = $('att-head-form');
      if (form) {
        form.onsubmit = (e) => {
          e.preventDefault();
          const name = ($('att-head-input').value || '').trim();
          if (!name) return;
          d.head = name;
          saveState();
          closeModal();
          showToast('تم تحديث اسم المسؤول بنجاح', 'success');
          table();
        };
      }
    }
  }

  function table(message) {
    const box = $('att-list');
    if (!box) return;
    const allList = staff();
    const list = filteredStaff();
    counts();
    if (message || !allList.length) {
      box.innerHTML = `<div class="glass-card p-6 text-sm text-slate-600">${esc(message || 'لا يوجد موظفون. أضفهم من صفحة حسابات الكادر.')}</div>`;
      return;
    }
    if (!list.length) {
      box.innerHTML = `<div class="glass-card p-6 text-sm text-slate-500">لا توجد نتائج مطابقة للبحث أو الفلتر المحدد.</div>`;
      return;
    }
    const sorted = list.slice().sort((a, b) =>
      unitName(a).localeCompare(unitName(b), 'ar') || Number(isMain(b, unitOf(b))) - Number(isMain(a, unitOf(a)))
    );
    box.innerHTML = `<div class="glass-card overflow-hidden divide-y divide-slate-100">${sorted.map((u, i, arr) => {
      const m = marks[u.id] || {};
      const d = unitOf(u);
      const head = isMain(u, d);
      const unitHeader = (!i || unitName(arr[i - 1]) !== unitName(u))
        ? `<div class="px-4 py-2.5 bg-slate-100/90 font-extrabold text-xs text-teal-900 border-b border-slate-200">${esc(unitName(u))}</div>`
        : '';
      const badgeCls = m.status ? STATUS_BADGE[m.status] : 'bg-white border-slate-300';
      return `${unitHeader}
        <div class="p-3 sm:px-4 flex flex-wrap items-center gap-2.5 hover:bg-slate-50/70 transition" data-u="${esc(u.id)}">
          <div class="flex-1 min-w-[11rem]">
            <div class="font-bold text-sm text-slate-900">${head && !d.head ? '<span class="text-amber-700">لم يُكتب اسم المسؤول</span>' : esc(label(u))}</div>
            <div class="text-[11px] text-slate-500 flex flex-wrap items-center gap-2">
              <span>${head ? 'المسؤول' : esc(u.jobTitle || u.roleLabel || 'موظف')}</span>
              ${head ? `<button type="button" data-name="${esc(d.id)}" class="text-[11px] font-bold text-teal-700 hover:underline">تعديل الاسم</button>` : ''}
            </div>
          </div>
          <select class="${field} font-bold ${badgeCls}" aria-label="حالة ${esc(label(u))}">
            <option value="">غير مسجل</option>
            ${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${m.status === k ? 'selected' : ''}>${v}</option>`).join('')}
          </select>
          <input class="${field} w-44 sm:w-52" maxlength="200" placeholder="ملاحظة" value="${esc(m.note)}">
          <button type="button" data-reset class="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-teal-700 hover:bg-teal-50 transition">فك ربط الهاتف</button>
        </div>`;
    }).join('')}</div>`;

    box.querySelectorAll('[data-name]').forEach(b => {
      b.onclick = () => openEditHeadNameModal(b.dataset.name);
    });
    box.querySelectorAll('[data-u]').forEach(row => {
      const id = row.dataset.u;
      const sel = row.querySelector('select');
      const note = row.querySelector('input');
      row.querySelector('[data-reset]').onclick = async () => {
        if (!pin) return showToast('أدخل رمز وحدة المتابعة أولاً', 'warning');
        const ok = (typeof appConfirm === 'function')
          ? await appConfirm('هل تريد فك ربط الهاتف لهذا الموظف ليتمكن من التسجيل بجهاز جديد؟', { title: 'فك ربط الهاتف', confirmLabel: 'فك الربط', danger: true })
          : true;
        if (!ok) return;
        try {
          await rpc('att_reset_device', { p_pin: pin, p_user: id });
          showToast('تم فك ربط الهاتف بنجاح', 'success');
        } catch (e) {
          showToast(why(e), 'error');
        }
      };
      sel.onchange = () => {
        marks[id] = { status: sel.value, note: note.value };
        sel.className = `${field} font-bold ${sel.value ? STATUS_BADGE[sel.value] : 'bg-white border-slate-300'}`;
        counts();
      };
      note.oninput = () => {
        marks[id] = { status: sel.value, note: note.value };
      };
    });
  }

  async function save() {
    if (!ready || !isAttendanceManager()) return;
    const rows = staff()
      .filter(u => (marks[u.id] || {}).status)
      .map(u => ({
        day,
        user_id: u.id,
        name: label(u),
        status: marks[u.id].status,
        note: (marks[u.id].note || '').trim(),
        recorded_by: currentUser.name
      }));
    if (!rows.length) return showToast('حدد حالة موظف واحد على الأقل', 'warning');
    if (!pin) return showToast('أدخل رمز وحدة المتابعة أولاً', 'warning');
    try {
      await rpc('att_save', { p_pin: pin, p_rows: rows });
      showToast(`تم حفظ حضور ${rows.length} موظف`, 'success');
      if (typeof addAudit === 'function') addAudit('تسجيل الحضور', `${day} (${rows.length} موظف)`);
    } catch (e) {
      showToast(why(e), 'error');
    }
  }

  async function monthly() {
    const month = day.slice(0, 7);
    const [y, m] = month.split('-').map(Number);
    let rows;
    try {
      rows = await fetchRange(month + '-01', `${month}-${pad(new Date(y, m, 0).getDate())}`);
    } catch (e) {
      return showToast('تعذّر تحميل الخلاصة الشهرية', 'error');
    }
    const ids = new Set(staff().map(u => u.id));
    const sum = {};
    rows.filter(r => place === 'all' || ids.has(r.user_id)).forEach(r => {
      sum[r.user_id] = sum[r.user_id] || { name: r.name, present: 0, late: 0, leave: 0, absent: 0 };
      if (sum[r.user_id][r.status] !== undefined) sum[r.user_id][r.status]++;
    });
    const safe = v => /^[=+\-@]/.test(String(v)) ? "'" + v : v;
    const lines = [['الاسم', ...Object.values(STATUS)], ...Object.values(sum).map(s => [safe(s.name), ...Object.keys(STATUS).map(k => s[k])])];
    const csv = '\ufeff' + lines.map(l => l.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `attendance-${month}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function printAttendanceA4() {
    const list = staff().slice().sort((a, b) =>
      unitName(a).localeCompare(unitName(b), 'ar') || Number(isMain(b, unitOf(b))) - Number(isMain(a, unitOf(a)))
    );
    const c = k => list.filter(u => (marks[u.id] || {}).status === k).length;
    const rowsHtml = list.map((u, idx) => {
      const m = marks[u.id] || {};
      return `<tr>
        <td>${idx + 1}</td>
        <td style="text-align:right;font-weight:700">${esc(label(u))}</td>
        <td>${esc(unitName(u))}</td>
        <td>${m.status ? STATUS[m.status] : 'غير مسجل'}</td>
        <td style="text-align:right">${esc(m.note || '')}</td>
      </tr>`;
    }).join('');
    const managerName = (state.settings && state.settings.managerName) || 'جمال ناصر حسين';
    const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>كشف الحضور اليومي ${esc(day)}</title>
      <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet">
      <style>
        @page { size: A4; margin: 12mm; }
        body { font-family: 'Cairo', sans-serif; color: #0f172a; margin: 0; padding: 12px; position: relative; }
        .wm { position: fixed; top: 50%; left: 50%; transform: translate(-50%,-50%); width: 320px; opacity: 0.06; pointer-events: none; z-index: 0; }
        .hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0f2942; padding-bottom: 10px; margin-bottom: 14px; font-size: 13px; font-weight: 700; position: relative; z-index: 1; }
        .hdr img { height: 70px; }
        .title { text-align: center; font-size: 18px; font-weight: 800; color: #0f2942; margin: 8px 0 4px; position: relative; z-index: 1; }
        .sub { text-align: center; font-size: 12px; color: #475569; margin-bottom: 12px; position: relative; z-index: 1; }
        .kpis { display: flex; justify-content: center; gap: 12px; margin-bottom: 14px; font-size: 12px; font-weight: 700; position: relative; z-index: 1; }
        .kpi { border: 1px solid #cbd5e1; border-radius: 8px; padding: 4px 12px; background: #f8fafc; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; position: relative; z-index: 1; }
        th, td { border: 1px solid #94a3b8; padding: 6px 8px; text-align: center; }
        th { background: #e2e8f0; color: #0f2942; font-weight: 800; }
        .sig { display: flex; justify-content: space-between; margin-top: 28px; font-size: 13px; font-weight: 700; position: relative; z-index: 1; }
        @media print { .no-print { display: none; } }
      </style></head><body>
      <img src="./saladin_emblem.png" class="wm" alt="">
      <div class="hdr">
        <div>جمهورية العراق<br>وزارة التربية</div>
        <img src="./iraq_eagle.png" alt="">
        <div style="text-align:left">المديرية العامة لتربية محافظة صلاح الدين<br>قسم تربية الحجاج</div>
      </div>
      <div class="title">كشف الحضور والغياب اليومي لموظفي ديوان القسم</div>
      <div class="sub">التاريخ: ${esc(day)} ${place !== 'all' ? ' — مكان العمل: ' + esc(place) : ''}</div>
      <div class="kpis">
        <div class="kpi">حاضر: ${c('present')}</div>
        <div class="kpi">متأخر: ${c('late')}</div>
        <div class="kpi">مجاز: ${c('leave')}</div>
        <div class="kpi">غائب: ${c('absent')}</div>
        <div class="kpi">المجموع: ${list.length}</div>
      </div>
      <table>
        <thead><tr><th style="width:42px">ت</th><th>الاسم</th><th>الشعبة / الوحدة</th><th style="width:85px">الحالة</th><th>الملاحظات</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div class="sig">
        <div>مسؤول وحدة المتابعة<br><br>التوقيع: .......................</div>
        <div style="text-align:left">مدير قسم تربية الحجاج<br>${esc(managerName)}<br><br>التوقيع: .......................</div>
      </div>
      <div class="no-print" style="text-align:center;margin-top:20px">
        <button onclick="window.print()" style="padding:8px 24px;background:#0f2942;color:#fff;border:none;border-radius:8px;font-family:inherit;font-weight:700;cursor:pointer">طباعة A4</button>
      </div>
    </body></html>`;
    const w = window.open('', '_blank');
    if (!w) return showToast('اسمح للنوافذ المنبثقة لطباعة الكشف', 'warning');
    w.document.write(html);
    w.document.close();
  }

  function renderAttendanceView(host) {
    if (!host) return;
    if (!isAttendanceManager()) {
      host.innerHTML = '<div class="glass-card p-6 text-sm text-rose-700 font-bold">هذه الصفحة متاحة لمدير القسم ووحدة المتابعة فقط.</div>';
      return;
    }
    const places = [...new Set((state.users || []).filter(isHqAttendanceUser).map(u => u.workplace).filter(Boolean))];
    host.innerHTML = `<div class="space-y-4">
      <div class="glass-card p-4 space-y-3">
        <div class="flex flex-wrap items-center gap-2">
          <div class="flex items-center gap-1.5">
            <input id="att-pin" type="password" autocomplete="off" class="${field} w-44" placeholder="رمز وحدة المتابعة" value="${esc(pin)}">
            ${pin ? `<button id="att-pin-clear" type="button" class="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-600" title="مسح الرمز المحفوظ بالجلسة">مسح</button>` : ''}
          </div>
          <button id="att-qr" type="button" class="${btn} bg-[#0f2942] hover:bg-[#1a3f63] text-white"><i data-lucide="qr-code" class="w-4 h-4"></i><span>عرض رمز الحضور</span></button>
          <input id="att-day" type="date" class="${field}" value="${esc(day)}" max="${today()}">
          <select id="att-place" class="${field}">
            <option value="all">كل أماكن العمل</option>
            ${places.map(p => `<option value="${esc(p)}" ${p === place ? 'selected' : ''}>${esc(p)}</option>`).join('')}
          </select>
          <input id="att-search" type="search" class="${field} flex-1 min-w-[10rem]" placeholder="بحث بالاسم أو الشعبة..." value="${esc(searchQ)}">
        </div>
        <div class="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <button id="att-all" type="button" class="${btn} bg-slate-100 hover:bg-slate-200 text-slate-800"><i data-lucide="check-check" class="w-4 h-4"></i><span>تحديد الباقين حاضرين</span></button>
          <button id="att-save" type="button" class="${btn} bg-[#0f2942] hover:bg-[#1a3f63] text-white"><i data-lucide="save" class="w-4 h-4"></i><span>حفظ الحضور</span></button>
          <button id="att-print" type="button" class="${btn} bg-white border border-slate-300 hover:bg-slate-50 text-slate-800"><i data-lucide="printer" class="w-4 h-4"></i><span>طباعة كشف A4</span></button>
          <button id="att-month" type="button" class="${btn} bg-teal-700 hover:bg-teal-800 text-white"><i data-lucide="file-spreadsheet" class="w-4 h-4"></i><span>خلاصة الشهر (Excel)</span></button>
        </div>
      </div>
      <div id="att-sum" class="flex flex-wrap items-center gap-2"></div>
      <div id="att-list"></div>
    </div>`;

    $('att-pin').oninput = e => { setPin(e.target.value); };
    const clr = $('att-pin-clear');
    if (clr) clr.onclick = () => { setPin(''); renderAttendanceView(host); };
    $('att-qr').onclick = showQr;
    $('att-day').onchange = e => { day = e.target.value || today(); load(); };
    $('att-place').onchange = e => { place = e.target.value; if (ready) table(); };
    $('att-search').oninput = e => { searchQ = e.target.value; if (ready) table(); };
    $('att-all').onclick = () => {
      if (!ready) return;
      staff().forEach(u => {
        if (!(marks[u.id] || {}).status) marks[u.id] = { status: 'present', note: (marks[u.id] || {}).note || '' };
      });
      table();
    };
    $('att-save').onclick = save;
    $('att-print').onclick = printAttendanceA4;
    $('att-month').onclick = monthly;
    if (typeof lucide !== 'undefined') lucide.createIcons();
    load();
  }

  function renderAttendanceCheckinView(host) {
    if (!host) return;
    if (!canAttendanceCheckin()) {
      host.innerHTML = '<div class="glass-card p-6 text-sm text-slate-600">ميزة مسح الحضور مخصصة لموظفي ديوان القسم والوحدات والشُعب.</div>';
      return;
    }
    const who = { id: currentUser.id, name: label(currentUser) };
    localStorage.setItem('att_user', JSON.stringify(who));
    if (pending) usePending(who);

    host.innerHTML = `<div class="glass-card p-6 max-w-md mx-auto text-center space-y-4">
      <div class="w-16 h-16 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center mx-auto">
        <i data-lucide="scan-line" class="w-8 h-8"></i>
      </div>
      <div>
        <h3 class="text-lg font-extrabold text-slate-900">تسجيل الحضور اليومي</h3>
        <p class="text-xs text-slate-500 mt-1">الحساب: <span class="font-bold text-slate-800">${esc(who.name)}</span></p>
        <p class="text-xs text-slate-500 mt-0.5">امسح رمز QR المعروض في ديوان القسم (وحدة المتابعة).</p>
      </div>
      <button id="att-scan" type="button" class="w-full py-3.5 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white font-bold text-sm transition flex items-center justify-center gap-2 shadow-lg">
        <i data-lucide="camera" class="w-5 h-5"></i>
        <span>فتح الكاميرا ومسح الرمز</span>
      </button>
    </div>`;
    $('att-scan').onclick = scan;
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }

  // Export clean globals (NO monkey-patching getNavItems or renderCurrentTab!)
  window.isAttendanceManager = isAttendanceManager;
  window.isHqAttendanceUser = isHqAttendanceUser;
  window.canAttendanceCheckin = canAttendanceCheckin;
  window.renderAttendanceView = renderAttendanceView;
  window.renderAttendanceCheckinView = renderAttendanceCheckinView;
  window.printAttendanceA4 = printAttendanceA4;
  window.onAttendanceUserLogin = onAttendanceUserLogin;
  window.handleAttendanceQrText = handleAttendanceQrText;

  // Handle direct QR hash link if user opened app from phone camera
  if (pending) {
    setTimeout(() => {
      if (typeof currentUser !== 'undefined' && currentUser && canAttendanceCheckin()) {
        const who = { id: currentUser.id, name: label(currentUser) };
        localStorage.setItem('att_user', JSON.stringify(who));
        usePending(who);
        return;
      }
      let who = null;
      try { who = JSON.parse(localStorage.getItem('att_user')); } catch (e) {}
      if (who && who.id) {
        usePending(who);
      } else if (typeof showToast === 'function') {
        showToast('تم قراءة رمز الحضور — سجّل الدخول الآن وسيُثبَّت حضورك تلقائياً', 'info');
      }
    }, 300);
  }
})();

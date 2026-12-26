// ==================== MODULE: registry.js (V8.7 — بوابة وحدة الصادر والوارد والأرشفة المركزية) ====================
// إدارة وتوجيه الكتب المهمّشة من مدير القسم + الأرشفة والحفظ المركزي برقم الإضبارة والرف والسنة

const REG_CATEGORIES = [
  'إداري عام',
  'نقل وتنسيب وملاك',
  'إجازات وغيابات',
  'تعميمات وأوامر إدارية',
  'أبنية مدرسية وصيانة',
  'تجهيزات ومخازن',
  'امتحانات وإحصاءات',
  'مالي وحسابات',
  'أخرى'
];

let regSubTab = 'incoming_route';
let regSearchQ = '';
let regArchYear = 'all';
let regArchDir = 'all';
let regArchCat = 'all';

function isRegistryUnitUser() {
  if (!currentUser) return false;
  if (currentUser.role === 'manager') return true;
  if (typeof hasPerm === 'function' && hasPerm('canIssueLetters')) return true;
  if (currentUser.role === 'division') {
    const n = String(currentUser.name || '');
    return /صادر|وارد|الصادر|الوارد|أرشفة|ارشفة|الأرشفة|قلم/.test(n);
  }
  return false;
}

function regDownloadCSV(filename, headers, rows) {
  const esc = v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
  const csv = '\uFEFF' + [headers.map(esc).join(','), ...rows.map(r => r.map(esc).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

// =========================================================================
// Main View
// =========================================================================
function renderRegistryPortalView(container) {
  if (!isRegistryUnitUser()) {
    container.innerHTML = '<div class="glass-card rounded-2xl p-10 text-center text-slate-500 text-sm">هذه البوابة مخصصة لمدير القسم ووحدة الصادر والوارد والأرشفة.</div>';
    return;
  }
  const letters = state.letters || [];
  const incomingAll = letters.filter(l => l.direction === 'incoming');
  const outgoingAll = letters.filter(l => l.direction === 'outgoing');
  const waitingEndorse = incomingAll.filter(l => l.status === 'pending_endorsement').length;
  const readyToRoute = incomingAll.filter(l => l.status === 'endorsed_waiting_original' || l.status === 'in_progress').length;
  const archivedAll = letters.filter(l => l.status === 'archived' || l.archiveMeta);

  container.innerHTML = `
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div class="glass-card rounded-2xl p-4 border-r-4 border-r-amber-500">
        <div class="text-[11px] font-bold text-amber-700">بانتظار توجيه المدير</div>
        <div class="text-2xl font-black text-amber-600 mt-1">${waitingEndorse}</div>
      </div>
      <div class="glass-card rounded-2xl p-4 border-r-4 border-r-sky-500">
        <div class="text-[11px] font-bold text-sky-700">وارد موجّه / قيد التنفيذ</div>
        <div class="text-2xl font-black text-sky-700 mt-1">${readyToRoute}</div>
      </div>
      <div class="glass-card rounded-2xl p-4 border-r-4 border-r-teal-500">
        <div class="text-[11px] font-bold text-teal-700">إجمالي الكتب الصادرة</div>
        <div class="text-2xl font-black text-teal-700 mt-1">${outgoingAll.length}</div>
      </div>
      <div class="glass-card rounded-2xl p-4 border-r-4 border-r-[#0f2942]">
        <div class="text-[11px] font-bold text-slate-600">الكتب المؤرشفة والمحفوظة</div>
        <div class="text-2xl font-black text-[#0f2942] mt-1">${archivedAll.length}</div>
      </div>
    </div>

    <div class="glass-card rounded-2xl p-2 flex flex-wrap gap-1.5 text-xs font-bold">
      <button onclick="regSubTab='incoming_route'; renderCurrentTab();" class="px-3.5 py-2 rounded-xl transition ${regSubTab === 'incoming_route' ? 'bg-[#0f2942] text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100'}">الوارد وتوجيه المدير (${incomingAll.length})</button>
      <button onclick="regSubTab='outgoing_manage'; renderCurrentTab();" class="px-3.5 py-2 rounded-xl transition ${regSubTab === 'outgoing_manage' ? 'bg-[#0f2942] text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100'}">إدارة الصادر (${outgoingAll.length})</button>
      <button onclick="regSubTab='archive_box'; renderCurrentTab();" class="px-3.5 py-2 rounded-xl transition ${regSubTab === 'archive_box' ? 'bg-[#0f2942] text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100'}">الأرشيف المركزي والحفظ (${archivedAll.length})</button>
    </div>

    <div id="reg-sub-content"></div>
  `;

  const sub = document.getElementById('reg-sub-content');
  if (regSubTab === 'incoming_route') renderRegIncomingTab(sub, incomingAll);
  else if (regSubTab === 'outgoing_manage') renderRegOutgoingTab(sub, outgoingAll);
  else renderRegArchiveTab(sub, archivedAll);
}

// =========================================================================
// Sub-Tab 1: الوارد وتوجيه المدير
// =========================================================================
function renderRegIncomingTab(el, incomingAll) {
  const q = regSearchQ.trim().toLowerCase();
  const list = incomingAll.filter(l => {
    if (!q) return true;
    return `${l.bookNo || ''} ${l.subject || ''} ${l.fromName || ''} ${l.toName || ''} ${l.endorsement || ''}`.toLowerCase().includes(q);
  });

  el.innerHTML = `
    <div class="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2">
      <input id="reg-q-in" type="text" value="${escapeHtml(regSearchQ)}" placeholder="بحث برقم الكتاب، الموضوع، المدرسة، أو نص التوجيه..."
        class="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
      <button onclick="exportRegArchiveCSV(true)" class="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold">تصدير الوارد CSV</button>
    </div>

    <div class="space-y-3">
      ${list.length === 0 ? '<div class="glass-card rounded-2xl p-10 text-center text-slate-400 text-sm">لا توجد كتب واردة مطابقة.</div>' : list.map(l => {
        const isArch = l.status === 'archived' || Boolean(l.archiveMeta);
        const stLabel = isArch ? 'مؤرشف ومحفوظ'
          : (l.status === 'pending_endorsement' ? 'بانتظار توجيه المدير'
          : (l.status === 'original_received' ? 'مكتمل / مستلم ورقياً' : 'موجّه / قيد التنفيذ'));
        const stCls = isArch ? 'bg-slate-800 text-white'
          : (l.status === 'pending_endorsement' ? 'bg-amber-100 text-amber-800'
          : (l.status === 'original_received' ? 'bg-emerald-100 text-emerald-700' : 'bg-sky-100 text-sky-800'));
        return `
          <div class="glass-card rounded-2xl p-4 space-y-2.5">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div class="space-y-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${stCls}">${stLabel}</span>
                  <span class="text-xs font-mono font-bold text-[#0f2942]">العدد: ${escapeHtml(l.bookNo || '—')}</span>
                  <span class="text-[11px] text-slate-500">${escapeHtml(l.bookDate || '')}</span>
                  ${l.archiveMeta ? `<span class="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-[10px] font-bold">إضبارة: ${escapeHtml(l.archiveMeta.fileNo || '—')}</span>` : ''}
                </div>
                <h4 class="text-sm font-extrabold text-slate-900">${escapeHtml(l.subject || 'بدون موضوع')}</h4>
                <p class="text-[11px] text-slate-600">الجهة المرسلة: <strong>${escapeHtml(l.fromName || '—')}</strong></p>
                <div class="flex flex-wrap items-center gap-1 pt-0.5">
                  <span class="text-[11px] text-slate-500 font-semibold">موجّه إلى:</span>
                  ${(Array.isArray(l.toEntityNames) && l.toEntityNames.length)
                    ? l.toEntityNames.map(nm => `<span class="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-[10px] font-bold">${escapeHtml(nm)}</span>`).join('')
                    : `<span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">${escapeHtml(l.toName || 'غير محددة بعد')}</span>`}
                </div>
                ${l.endorsement ? `<div class="mt-1 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950 font-semibold">توجيه المدير: ${escapeHtml(l.endorsement)}</div>` : ''}
              </div>
              <div class="flex flex-wrap gap-1.5 text-[11px] font-bold">
                <button onclick="openRegRouteModal('${l.id}')" class="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white">توجيه / إحالة</button>
                <button onclick="openArchiveLetterModal('${l.id}')" class="px-3 py-1.5 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white">${isArch ? 'تحديث الأرشيف' : 'أرشفة وحفظ'}</button>
                <button onclick="openLetterDetail('${l.id}')" class="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700">التفاصيل</button>
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  document.getElementById('reg-q-in')?.addEventListener('input', e => {
    regSearchQ = e.target.value;
    renderRegIncomingTab(el, incomingAll);
    const inp = document.getElementById('reg-q-in');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });
}

// =========================================================================
// Sub-Tab 2: إدارة الصادر
// =========================================================================
function renderRegOutgoingTab(el, outgoingAll) {
  const q = regSearchQ.trim().toLowerCase();
  const list = outgoingAll.filter(l => {
    if (!q) return true;
    return `${l.bookNo || ''} ${l.subject || ''} ${l.toName || ''}`.toLowerCase().includes(q);
  });

  el.innerHTML = `
    <div class="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2">
      <input id="reg-q-out" type="text" value="${escapeHtml(regSearchQ)}" placeholder="بحث في الكتب الصادرة برقم الكتاب أو الموضوع أو المدرسة..."
        class="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
      <button onclick="if(typeof openIssueLetterModal==='function')openIssueLetterModal();" class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold">+ إصدار كتاب صادر جديد</button>
    </div>

    <div class="space-y-3">
      ${list.length === 0 ? '<div class="glass-card rounded-2xl p-10 text-center text-slate-400 text-sm">لا توجد كتب صادرة مطابقة.</div>' : list.map(l => {
        const isArch = l.status === 'archived' || Boolean(l.archiveMeta);
        return `
          <div class="glass-card rounded-2xl p-4 flex flex-wrap items-start justify-between gap-3">
            <div class="space-y-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-xs font-mono font-bold text-[#0f2942]">العدد: ${escapeHtml(l.bookNo || '—')}</span>
                <span class="text-[11px] text-slate-500">${escapeHtml(l.bookDate || '')}</span>
                ${l.schoolAcknowledged
                  ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">مؤكد الاستلام ✓</span>`
                  : `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">بانتظار استلام المدرسة</span>`}
                ${isArch ? `<span class="px-2 py-0.5 rounded-full bg-slate-800 text-white text-[10px] font-bold">مؤرشف (${escapeHtml((l.archiveMeta && l.archiveMeta.fileNo) || '—')})</span>` : ''}
              </div>
              <h4 class="text-sm font-extrabold text-slate-900">${escapeHtml(l.subject || 'بدون موضوع')}</h4>
              <p class="text-[11px] text-slate-600">إلى: <strong>${escapeHtml(l.toName || '—')}</strong></p>
            </div>
            <div class="flex flex-wrap gap-1.5 text-[11px] font-bold">
              <button onclick="openArchiveLetterModal('${l.id}')" class="px-3 py-1.5 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white">${isArch ? 'تحديث الأرشيف' : 'أرشفة وحفظ'}</button>
              <button onclick="if(typeof printOfficialLetterById==='function')printOfficialLetterById('${l.id}'); else openLetterDetail('${l.id}');" class="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200">طباعة A4</button>
              <button onclick="openLetterDetail('${l.id}')" class="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700">التفاصيل</button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  document.getElementById('reg-q-out')?.addEventListener('input', e => {
    regSearchQ = e.target.value;
    renderRegOutgoingTab(el, outgoingAll);
    const inp = document.getElementById('reg-q-out');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });
}

// =========================================================================
// Sub-Tab 3: الأرشيف المركزي والحفظ
// =========================================================================
function renderRegArchiveTab(el, archivedAll) {
  const years = [...new Set(archivedAll.map(l => (l.archiveMeta && l.archiveMeta.year) || String(l.bookDate || '').slice(0, 4)).filter(Boolean))].sort().reverse();
  const q = regSearchQ.trim().toLowerCase();
  const filtered = archivedAll.filter(l => {
    const m = l.archiveMeta || {};
    const yr = m.year || String(l.bookDate || '').slice(0, 4);
    if (regArchYear !== 'all' && yr !== regArchYear) return false;
    if (regArchDir !== 'all' && l.direction !== regArchDir) return false;
    if (regArchCat !== 'all' && m.category !== regArchCat) return false;
    if (q && !`${l.bookNo || ''} ${l.subject || ''} ${l.fromName || ''} ${l.toName || ''} ${m.fileNo || ''} ${m.shelf || ''} ${m.notes || ''}`.toLowerCase().includes(q)) return false;
    return true;
  });

  el.innerHTML = `
    <div class="glass-card rounded-2xl p-4 flex flex-wrap items-center gap-2">
      <input id="reg-q-arch" type="text" value="${escapeHtml(regSearchQ)}" placeholder="بحث برقم الإضبارة، الرف، العدد، الموضوع، أو الجهة..."
        class="flex-1 min-w-[190px] px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
      <select id="reg-ay" class="px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white">
        <option value="all">كل السنوات</option>
        ${years.map(y => `<option value="${y}" ${regArchYear === y ? 'selected' : ''}>${y}</option>`).join('')}
      </select>
      <select id="reg-ad" class="px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white">
        <option value="all" ${regArchDir === 'all' ? 'selected' : ''}>وارد + صادر</option>
        <option value="incoming" ${regArchDir === 'incoming' ? 'selected' : ''}>وارد فقط</option>
        <option value="outgoing" ${regArchDir === 'outgoing' ? 'selected' : ''}>صادر فقط</option>
      </select>
      <select id="reg-ac" class="px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white">
        <option value="all">كل التصنيفات</option>
        ${REG_CATEGORIES.map(c => `<option value="${c}" ${regArchCat === c ? 'selected' : ''}>${c}</option>`).join('')}
      </select>
      <button onclick="exportRegArchiveCSV(false)" class="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold">تصدير سجل الأرشيف CSV</button>
    </div>

    <div class="glass-card rounded-2xl overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-right text-xs">
          <thead class="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th class="px-3 py-3 font-bold">الإضبارة / الملف</th>
              <th class="px-3 py-3 font-bold text-center">النوع</th>
              <th class="px-3 py-3 font-bold">العدد والتاريخ</th>
              <th class="px-3 py-3 font-bold">الموضوع</th>
              <th class="px-3 py-3 font-bold">التصنيف</th>
              <th class="px-3 py-3 font-bold">مكان الحفظ / الرف</th>
              <th class="px-3 py-3 font-bold text-center">إجراء</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${filtered.length === 0 ? '<tr><td colspan="7" class="text-center py-8 text-slate-400">لا توجد كتب مؤرشفة مطابقة للبحث.</td></tr>' : filtered.map(l => {
              const m = l.archiveMeta || {};
              return `
                <tr class="hover:bg-slate-50/70">
                  <td class="px-3 py-2.5 font-mono font-bold text-[#0f2942]">${escapeHtml(m.fileNo || 'غير مرقّم')}</td>
                  <td class="px-3 py-2.5 text-center"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${l.direction === 'incoming' ? 'bg-amber-100 text-amber-800' : 'bg-teal-100 text-teal-800'}">${l.direction === 'incoming' ? 'وارد' : 'صادر'}</span></td>
                  <td class="px-3 py-2.5 whitespace-nowrap"><strong>${escapeHtml(l.bookNo || '—')}</strong><div class="text-[10px] text-slate-400">${escapeHtml(l.bookDate || '')}</div></td>
                  <td class="px-3 py-2.5 font-bold text-slate-900">${escapeHtml((l.subject || '').slice(0, 60))}</td>
                  <td class="px-3 py-2.5 text-slate-600">${escapeHtml(m.category || 'إداري عام')}</td>
                  <td class="px-3 py-2.5 text-slate-700 font-semibold">${escapeHtml(m.shelf || 'غير محدد')}</td>
                  <td class="px-3 py-2.5 text-center whitespace-nowrap">
                    <button onclick="openArchiveLetterModal('${l.id}')" class="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold">تعديل</button>
                    <button onclick="restoreFromArchive('${l.id}')" class="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold">إرجاع</button>
                    <button onclick="openLetterDetail('${l.id}')" class="px-2 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold">عرض</button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById('reg-q-arch')?.addEventListener('input', e => {
    regSearchQ = e.target.value;
    renderRegArchiveTab(el, archivedAll);
    const inp = document.getElementById('reg-q-arch');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });
  document.getElementById('reg-ay')?.addEventListener('change', e => { regArchYear = e.target.value; renderRegArchiveTab(el, archivedAll); });
  document.getElementById('reg-ad')?.addEventListener('change', e => { regArchDir = e.target.value; renderRegArchiveTab(el, archivedAll); });
  document.getElementById('reg-ac')?.addEventListener('change', e => { regArchCat = e.target.value; renderRegArchiveTab(el, archivedAll); });
}

// =========================================================================
// Modals: توجيه / إحالة كتاب + أرشفة وحفظ
// =========================================================================
function openRegRouteModal(letterId) {
  const l = (state.letters || []).find(x => x.id === letterId);
  if (!l) return;
  const divs = state.divisions || [];
  const schools = state.schools || [];
  const isMgr = currentUser && currentUser.role === 'manager';
  const selectedSet = new Set([
    ...(Array.isArray(l.toEntityIds) ? l.toEntityIds : []),
    ...(l.toEntityId ? [l.toEntityId] : [])
  ]);

  const mainDivs = divs.filter(d => (typeof getDivKind === 'function' ? getDivKind(d) === 'شعبة' : d.type === 'شعبة') && !d.parentDivisionId);
  const divRows = [];
  mainDivs.forEach(d => {
    divRows.push({ obj: d, level: 'main' });
    divs.filter(u => u.parentDivisionId === d.id).forEach(u => divRows.push({ obj: u, level: 'sub' }));
  });
  divs.filter(d => {
    const isMain = (typeof getDivKind === 'function' ? getDivKind(d) === 'شعبة' : d.type === 'شعبة') && !d.parentDivisionId;
    const isChild = d.parentDivisionId && divs.some(p => p.id === d.parentDivisionId);
    return !isMain && !isChild;
  }).forEach(u => divRows.push({ obj: u, level: 'standalone' }));

  const divCheckboxes = divRows.map(({ obj, level }) => `
    <label class="rr-opt-div flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border ${selectedSet.has(obj.id) ? 'border-teal-400 bg-teal-50/70' : 'border-slate-200 bg-white'} cursor-pointer hover:border-teal-400 text-xs ${level === 'sub' ? 'mr-4' : ''}">
      <span class="flex items-center gap-2 min-w-0">
        <input type="checkbox" class="rr-chk w-4 h-4 rounded text-teal-600 cursor-pointer shrink-0" value="${obj.id}" data-name="${escapeHtml(obj.name)}" ${selectedSet.has(obj.id) ? 'checked' : ''} />
        <span class="font-bold text-slate-900 truncate">${level === 'sub' ? '↳ ' : ''}${escapeHtml(obj.name)}</span>
      </span>
      <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 shrink-0">${level === 'main' ? 'شعبة' : (level === 'sub' ? 'وحدة فرعية' : 'وحدة مستقلة')}</span>
    </label>
  `).join('');

  const schoolCheckboxes = schools.map(s => `
    <label class="rr-opt-sch flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border ${selectedSet.has(s.id) ? 'border-sky-400 bg-sky-50/70' : 'border-slate-200 bg-white'} cursor-pointer hover:border-sky-400 text-xs" data-search="${escapeHtml((s.name || '').toLowerCase())}">
      <span class="flex items-center gap-2 min-w-0">
        <input type="checkbox" class="rr-chk w-4 h-4 rounded text-sky-600 cursor-pointer shrink-0" value="${s.id}" data-name="${escapeHtml(s.name)}" ${selectedSet.has(s.id) ? 'checked' : ''} />
        <span class="font-semibold text-slate-800 truncate">${escapeHtml(s.name)}</span>
      </span>
      <span class="text-[10px] text-slate-400 shrink-0">${escapeHtml(s.stage || 'مدرسة')}</span>
    </label>
  `).join('');

  openModal(`تحويل وتوجيه الكتاب (${escapeHtml(l.bookNo || 'بدون عدد')}) — اختيار متعدد`, `
    <form id="reg-route-form" class="space-y-3">
      <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
        <div class="font-bold text-slate-900">${escapeHtml(l.subject || '')}</div>
        <div class="text-slate-500 mt-0.5">من: ${escapeHtml(l.fromName || '—')}</div>
      </div>

      <div class="space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <label class="text-xs font-extrabold text-slate-800">اختر الشُعب / الوحدات / المدارس المستلمة: <span id="rr-count" class="text-teal-700">(${selectedSet.size})</span></label>
          <div class="flex flex-wrap gap-1 text-[10px] font-bold">
            <button type="button" id="rr-all-divs" class="px-2 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200">كل الشُعب والوحدات</button>
            <button type="button" id="rr-all-sch" class="px-2 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200">كل المدارس</button>
            <button type="button" id="rr-clear" class="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700">مسح التحديد</button>
          </div>
        </div>

        <div class="max-h-56 overflow-y-auto space-y-2 p-2 rounded-xl bg-slate-50 border border-slate-200">
          <div class="text-[11px] font-extrabold text-[#0f2942] px-1">الشُعب والوحدات (${divs.length})</div>
          <div class="space-y-1.5">${divCheckboxes || '<p class="text-[11px] text-slate-400 px-1">لا توجد شُعب أو وحدات.</p>'}</div>
          ${schools.length ? `
            <div class="pt-2 border-t border-slate-200 space-y-1.5">
              <div class="flex items-center justify-between gap-2 px-1">
                <span class="text-[11px] font-extrabold text-[#0f2942]">المدارس (${schools.length})</span>
                <input id="rr-sch-q" type="text" placeholder="بحث باسم مدرسة..." class="px-2 py-1 rounded-lg border border-slate-300 text-[11px] bg-white outline-none w-40" />
              </div>
              <div id="rr-sch-list" class="space-y-1">${schoolCheckboxes}</div>
            </div>
          ` : ''}
        </div>
      </div>

      <div>
        <label class="block text-xs font-bold text-slate-700 mb-1">${isMgr ? 'نص تهميش وتوجيه مدير القسم' : 'نص التوجيه المعتمد من مدير القسم / ملاحظة الصادر والوارد'}</label>
        <textarea id="rr-note" rows="2" placeholder="مثال: استناداً لتوجيه السيد مدير القسم — للعمل بموجبه وإعلامنا" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none">${escapeHtml(l.endorsement || '')}</textarea>
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-700 mb-1">الحالة بعد التحويل</label>
        <select id="rr-status" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none">
          <option value="endorsed_waiting_original" ${l.status === 'endorsed_waiting_original' ? 'selected' : ''}>مهمّش وموجّه (بانتظار الأصل)</option>
          <option value="in_progress" ${l.status === 'in_progress' ? 'selected' : ''}>قيد التنفيذ والمتابعة</option>
          <option value="original_received" ${l.status === 'original_received' ? 'selected' : ''}>مكتمل / مستلم ورقياً</option>
        </select>
      </div>
      <button type="submit" class="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold">اعتماد التحويل وإرسال لجميع الجهات المحددة</button>
    </form>
  `);

  const updateCount = () => {
    const n = document.querySelectorAll('#reg-route-form .rr-chk:checked').length;
    const cEl = document.getElementById('rr-count');
    if (cEl) cEl.textContent = `(${n})`;
  };
  document.querySelectorAll('#reg-route-form .rr-chk').forEach(ch => ch.addEventListener('change', updateCount));
  document.getElementById('rr-all-divs')?.addEventListener('click', () => {
    document.querySelectorAll('#reg-route-form .rr-opt-div .rr-chk').forEach(ch => ch.checked = true);
    updateCount();
  });
  document.getElementById('rr-all-sch')?.addEventListener('click', () => {
    document.querySelectorAll('#reg-route-form .rr-opt-sch .rr-chk').forEach(ch => ch.checked = true);
    updateCount();
  });
  document.getElementById('rr-clear')?.addEventListener('click', () => {
    document.querySelectorAll('#reg-route-form .rr-chk').forEach(ch => ch.checked = false);
    updateCount();
  });
  document.getElementById('rr-sch-q')?.addEventListener('input', e => {
    const sq = e.target.value.trim().toLowerCase();
    document.querySelectorAll('#rr-sch-list .rr-opt-sch').forEach(lbl => {
      lbl.classList.toggle('hidden', Boolean(sq) && !lbl.getAttribute('data-search').includes(sq));
    });
  });

  document.getElementById('reg-route-form').addEventListener('submit', e => {
    e.preventDefault();
    const checked = Array.from(document.querySelectorAll('#reg-route-form .rr-chk:checked'));
    if (!checked.length) {
      showToast('يرجى اختيار شعبة أو وحدة أو مدرسة واحدة على الأقل', 'error');
      return;
    }
    const ids = checked.map(c => c.value);
    const names = checked.map(c => c.getAttribute('data-name') || c.value);
    l.toEntityIds = ids;
    l.toEntityNames = names;
    l.toEntityId = ids[0];
    l.toName = names.join('، ');
    l.endorsement = document.getElementById('rr-note').value.trim();
    l.status = document.getElementById('rr-status').value;
    if (!Array.isArray(l.history)) l.history = [];
    l.history.push({
      action: `تحويل متعدد عبر الصادر والوارد إلى (${names.length}): ${l.toName}`,
      by: currentUser ? currentUser.name : 'الصادر والوارد',
      at: new Date().toLocaleString('ar-IQ'),
      note: l.endorsement
    });
    addAudit('تحويل كتاب متعدد الجهات', `كتاب ${l.bookNo || ''} ← ${l.toName}`);
    saveState();
    closeModal();
    renderCurrentTab();
    showToast(`تم تحويل الكتاب إلى ${names.length} جهة بنجاح`);
  });
}

function openArchiveLetterModal(letterId) {
  const l = (state.letters || []).find(x => x.id === letterId);
  if (!l) return;
  const m = l.archiveMeta || {};
  const defaultYear = m.year || String(l.bookDate || '').slice(0, 4) || String(new Date().getFullYear());
  const nextIdx = (state.letters || []).filter(x => x.archiveMeta).length + 1;
  const defaultFileNo = m.fileNo || `م-${defaultYear}-${String(nextIdx).padStart(3, '0')}`;

  openModal(`أرشفة وحفظ الكتاب (${escapeHtml(l.bookNo || 'بدون عدد')})`, `
    <form id="reg-arch-form" class="space-y-3">
      <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
        <div class="font-bold text-slate-900">${escapeHtml(l.subject || '')}</div>
        <div class="text-slate-500 mt-0.5">${l.direction === 'incoming' ? 'وارد من: ' + escapeHtml(l.fromName || '—') : 'صادر إلى: ' + escapeHtml(l.toName || '—')}</div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">رقم الإضبارة / الملف</label>
          <input id="ra-file" type="text" required value="${escapeHtml(defaultFileNo)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono outline-none" />
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">سنة الحفظ</label>
          <input id="ra-year" type="text" required value="${escapeHtml(defaultYear)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">تصنيف المعاملة</label>
          <select id="ra-cat" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none">
            ${REG_CATEGORIES.map(c => `<option value="${c}" ${m.category === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">مكان الحفظ / الخزانة والرف</label>
          <input id="ra-shelf" type="text" value="${escapeHtml(m.shelf || '')}" placeholder="مثال: خزانة 1 - رف أ" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
        </div>
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-700 mb-1">ملاحظات الأرشفة</label>
        <input id="ra-notes" type="text" value="${escapeHtml(m.notes || '')}" placeholder="مثال: النسخة الأصلية محفوظة مع المرفقات" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
      </div>
      <button type="submit" class="w-full py-2.5 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold">حفظ في الأرشيف المركزي</button>
    </form>
  `);

  document.getElementById('reg-arch-form').addEventListener('submit', e => {
    e.preventDefault();
    l.archiveMeta = {
      fileNo: document.getElementById('ra-file').value.trim(),
      year: document.getElementById('ra-year').value.trim(),
      category: document.getElementById('ra-cat').value,
      shelf: document.getElementById('ra-shelf').value.trim(),
      notes: document.getElementById('ra-notes').value.trim(),
      archivedAt: todayDateStr(),
      archivedBy: currentUser ? currentUser.name : 'وحدة الصادر والوارد'
    };
    l.status = 'archived';
    if (!Array.isArray(l.history)) l.history = [];
    l.history.push({
      action: `أرشفة وحفظ في إضبارة ${l.archiveMeta.fileNo}`,
      by: l.archiveMeta.archivedBy,
      at: new Date().toLocaleString('ar-IQ'),
      note: l.archiveMeta.shelf ? `مكان الحفظ: ${l.archiveMeta.shelf}` : ''
    });
    addAudit('أرشفة وحفظ كتاب', `كتاب ${l.bookNo || ''} → إضبارة ${l.archiveMeta.fileNo}`);
    saveState();
    closeModal();
    renderCurrentTab();
    showToast(`تم حفظ الكتاب في الأرشيف (إضبارة ${l.archiveMeta.fileNo})`);
  });
}

function restoreFromArchive(letterId) {
  const l = (state.letters || []).find(x => x.id === letterId);
  if (!l) return;
  l.status = l.direction === 'incoming' ? 'in_progress' : 'sent';
  if (!Array.isArray(l.history)) l.history = [];
  l.history.push({
    action: 'إرجاع الكتاب من الأرشيف للمتابعة',
    by: currentUser ? currentUser.name : 'وحدة الصادر والوارد',
    at: new Date().toLocaleString('ar-IQ'),
    note: ''
  });
  addAudit('إرجاع من الأرشيف', `إرجاع الكتاب ${l.bookNo || ''} للمتابعة`);
  saveState();
  renderCurrentTab();
  showToast('تم إرجاع الكتاب من الأرشيف');
}

function exportRegArchiveCSV(incomingOnly = false) {
  const list = incomingOnly
    ? (state.letters || []).filter(l => l.direction === 'incoming')
    : (state.letters || []).filter(l => l.status === 'archived' || l.archiveMeta);
  regDownloadCSV(
    incomingOnly ? 'سجل_الوارد_وتوجيهات_المدير.csv' : 'سجل_الارشيف_المركزي_الحجاج.csv',
    ['رقم الإضبارة', 'السنة', 'النوع', 'العدد', 'التاريخ', 'الموضوع', 'من', 'إلى', 'التصنيف', 'مكان الحفظ', 'تاريخ الأرشفة', 'ملاحظات'],
    list.map(l => {
      const m = l.archiveMeta || {};
      return [m.fileNo || '', m.year || String(l.bookDate || '').slice(0, 4), l.direction === 'incoming' ? 'وارد' : 'صادر', l.bookNo || '', l.bookDate || '', l.subject || '', l.fromName || '', l.toName || '', m.category || '', m.shelf || '', m.archivedAt || '', m.notes || l.endorsement || ''];
    })
  );
}

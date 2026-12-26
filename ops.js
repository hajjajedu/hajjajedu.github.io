// ==================== MODULE: ops.js (V8.1 — العمليات التربوية الميدانية) ====================
// 1. ملاك المدارس والفائض والشاغر (ops_staffing)
// 2. صيانة وأبنية المدارس وبلاغات الأعطال بالصور (ops_maintenance)
// 3. إدارة الغيابات والإجازات المرضية والاعتيادية (ops_leaves)
// 4. ملف المدرسة الشامل 360° (ops_school_profile)
// 5. بوابة الإحصاءات والقبول والامتحانات (ops_stats)

const OPS_SPECIALTIES = [
  'لغة عربية', 'لغة إنكليزية', 'رياضيات', 'علوم', 'فيزياء', 'كيمياء', 'أحياء',
  'اجتماعيات', 'تربية إسلامية', 'حاسوب', 'تربية رياضية', 'تربية فنية', 'معلم صف', 'إداري / معاون', 'أخرى'
];
const OPS_MAINT_TYPES = ['كهرباء', 'ماء ومجاري', 'صحيات', 'كرفانات', 'صفوف / جدران آيلة للسقوط', 'أبواب ونوافذ', 'تكييف وتبريد', 'أثاث مدرسي', 'أخرى'];
const OPS_LEAVE_TYPES = ['اعتيادية', 'مرضية', 'أمومة / وضع', 'بدون راتب', 'غياب غير مبرر', 'إيفاد / مهمة رسمية'];

let opsStaffingFilter = 'all';
let opsStaffingSearch = '';
let opsMaintFilter = 'all';
let opsLeaveFilter = 'all';
let opsLeaveSearch = '';
let opsSelectedSchoolId = '';
let opsStatsFilter = 'all';

function ensureOpsStores() {
  if (!state.settings) state.settings = {};
  if (!Array.isArray(state.settings.opsStaffing)) state.settings.opsStaffing = [];
  if (!Array.isArray(state.settings.opsMaintenance)) state.settings.opsMaintenance = [];
  if (!Array.isArray(state.settings.opsLeaves)) state.settings.opsLeaves = [];
  if (!Array.isArray(state.settings.opsStats)) state.settings.opsStats = [];
}

function opsDownloadCSV(filename, headers, rows) {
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
// 1. ملاك المدارس والفائض والشاغر (ops_staffing)
// =========================================================================
function renderOpsStaffingView(container) {
  ensureOpsStores();
  const list = state.settings.opsStaffing;
  const totalNeed = list.reduce((a, r) => a + (Number(r.needed) || 0), 0);
  const totalHave = list.reduce((a, r) => a + (Number(r.available) || 0), 0);
  const totalShort = list.reduce((a, r) => a + Math.max(0, (Number(r.needed) || 0) - (Number(r.available) || 0)), 0);
  const totalSurplus = list.reduce((a, r) => a + Math.max(0, (Number(r.available) || 0) - (Number(r.needed) || 0)), 0);

  const q = opsStaffingSearch.trim().toLowerCase();
  const filtered = list.filter(r => {
    const diff = (Number(r.available) || 0) - (Number(r.needed) || 0);
    if (opsStaffingFilter === 'short' && diff >= 0) return false;
    if (opsStaffingFilter === 'surplus' && diff <= 0) return false;
    if (opsStaffingFilter === 'balanced' && diff !== 0) return false;
    if (q) {
      const hay = `${r.schoolName || ''} ${r.specialty || ''} ${r.notes || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  container.innerHTML = `
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div class="glass-card rounded-2xl p-4"><div class="text-[11px] font-bold text-slate-500">إجمالي الحاجة</div><div class="text-2xl font-black text-[#0f2942] mt-1">${totalNeed}</div></div>
      <div class="glass-card rounded-2xl p-4"><div class="text-[11px] font-bold text-slate-500">الملاك المتوفر</div><div class="text-2xl font-black text-sky-700 mt-1">${totalHave}</div></div>
      <div class="glass-card rounded-2xl p-4 border-r-4 border-r-rose-500"><div class="text-[11px] font-bold text-rose-700">مجموع الشواغر</div><div class="text-2xl font-black text-rose-600 mt-1">${totalShort}</div></div>
      <div class="glass-card rounded-2xl p-4 border-r-4 border-r-amber-500"><div class="text-[11px] font-bold text-amber-700">مجموع الفائض</div><div class="text-2xl font-black text-amber-600 mt-1">${totalSurplus}</div></div>
    </div>

    <div class="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
        <input id="ops-staff-q" type="text" value="${escapeHtml(opsStaffingSearch)}" placeholder="بحث باسم المدرسة أو الاختصاص..."
          class="flex-1 min-w-[180px] px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
        <select id="ops-staff-f" class="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none">
          <option value="all" ${opsStaffingFilter === 'all' ? 'selected' : ''}>الكل (${list.length})</option>
          <option value="short" ${opsStaffingFilter === 'short' ? 'selected' : ''}>شاغر فقط</option>
          <option value="surplus" ${opsStaffingFilter === 'surplus' ? 'selected' : ''}>فائض فقط</option>
          <option value="balanced" ${opsStaffingFilter === 'balanced' ? 'selected' : ''}>متوازن</option>
        </select>
      </div>
      <div class="flex flex-wrap gap-2">
        <button onclick="exportOpsStaffingCSV()" class="px-3 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold">تصدير CSV</button>
        <button onclick="openOpsStaffingModal()" class="px-3.5 py-2 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold">+ إضافة / تحديث ملاك</button>
      </div>
    </div>

    <div class="glass-card rounded-2xl overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-right text-xs">
          <thead class="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th class="px-3 py-3 font-bold">المدرسة</th>
              <th class="px-3 py-3 font-bold">الاختصاص</th>
              <th class="px-3 py-3 font-bold text-center">الحاجة</th>
              <th class="px-3 py-3 font-bold text-center">المتوفر</th>
              <th class="px-3 py-3 font-bold text-center">الفرق / الحالة</th>
              <th class="px-3 py-3 font-bold">ملاحظات</th>
              <th class="px-3 py-3 font-bold text-center">إجراء</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${filtered.length === 0 ? '<tr><td colspan="7" class="text-center py-8 text-slate-400">لا توجد بيانات ملاك بعد. اضغط «+ إضافة / تحديث ملاك» للبدء.</td></tr>' : filtered.map(r => {
              const diff = (Number(r.available) || 0) - (Number(r.needed) || 0);
              const badge = diff < 0
                ? `<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold">شاغر ${Math.abs(diff)}</span>`
                : (diff > 0
                  ? `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">فائض +${diff}</span>`
                  : `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold">متوازن</span>`);
              return `
                <tr class="hover:bg-slate-50/70">
                  <td class="px-3 py-2.5 font-bold text-slate-900">${escapeHtml(r.schoolName)}</td>
                  <td class="px-3 py-2.5">${escapeHtml(r.specialty)}</td>
                  <td class="px-3 py-2.5 text-center font-bold">${Number(r.needed) || 0}</td>
                  <td class="px-3 py-2.5 text-center font-bold">${Number(r.available) || 0}</td>
                  <td class="px-3 py-2.5 text-center">${badge}</td>
                  <td class="px-3 py-2.5 text-slate-500">${escapeHtml(r.notes || '—')}</td>
                  <td class="px-3 py-2.5 text-center whitespace-nowrap">
                    <button onclick="openOpsStaffingModal('${r.id}')" class="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold">تعديل</button>
                    <button onclick="deleteOpsStaffing('${r.id}')" class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold">حذف</button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById('ops-staff-q')?.addEventListener('input', e => {
    opsStaffingSearch = e.target.value;
    renderOpsStaffingView(container);
    const el = document.getElementById('ops-staff-q');
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  });
  document.getElementById('ops-staff-f')?.addEventListener('change', e => {
    opsStaffingFilter = e.target.value;
    renderOpsStaffingView(container);
  });
}

function openOpsStaffingModal(editId = '') {
  ensureOpsStores();
  const existing = editId ? state.settings.opsStaffing.find(x => x.id === editId) : null;
  const schools = state.schools || [];
  openModal(existing ? 'تعديل سجل ملاك مدرسة' : 'إضافة ملاك مدرسة (فائض / شاغر)', `
    <form id="ops-staff-form" class="space-y-3">
      <div>
        <label class="block text-xs font-bold text-slate-700 mb-1">المدرسة</label>
        <select id="os-school" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none">
          ${schools.map(s => `<option value="${s.id}" ${existing && existing.schoolId === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-700 mb-1">الاختصاص</label>
        <select id="os-spec" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none">
          ${OPS_SPECIALTIES.map(sp => `<option value="${sp}" ${existing && existing.specialty === sp ? 'selected' : ''}>${sp}</option>`).join('')}
        </select>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">الحاجة الفعلية</label>
          <input id="os-need" type="number" min="0" required value="${existing ? existing.needed : 0}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">الملاك المتوفر حالياً</label>
          <input id="os-avail" type="number" min="0" required value="${existing ? existing.available : 0}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
        </div>
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-700 mb-1">ملاحظات</label>
        <input id="os-notes" type="text" value="${escapeHtml(existing ? existing.notes : '')}" placeholder="مثال: دوام مزدوج / بحاجة لتنسيب" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
      </div>
      <button type="submit" class="w-full py-2.5 rounded-xl bg-[#0f2942] text-white text-xs font-bold">حفظ السجل</button>
    </form>
  `);
  document.getElementById('ops-staff-form').addEventListener('submit', e => {
    e.preventDefault();
    const sId = document.getElementById('os-school').value;
    const sObj = (state.schools || []).find(s => s.id === sId);
    const rec = {
      id: existing ? existing.id : 'stf_' + Date.now(),
      schoolId: sId,
      schoolName: sObj ? sObj.name : sId,
      specialty: document.getElementById('os-spec').value,
      needed: Number(document.getElementById('os-need').value) || 0,
      available: Number(document.getElementById('os-avail').value) || 0,
      notes: document.getElementById('os-notes').value.trim(),
      updatedAt: todayDateStr()
    };
    if (existing) {
      Object.assign(existing, rec);
    } else {
      state.settings.opsStaffing.unshift(rec);
    }
    addAudit('تحديث ملاك مدرسة', `${rec.schoolName} — ${rec.specialty} (حاجة ${rec.needed} / متوفر ${rec.available})`);
    saveState();
    closeModal();
    renderCurrentTab();
    showToast('تم حفظ سجل الملاك بنجاح');
  });
}

function deleteOpsStaffing(id) {
  ensureOpsStores();
  state.settings.opsStaffing = state.settings.opsStaffing.filter(x => x.id !== id);
  saveState();
  renderCurrentTab();
  showToast('تم حذف السجل');
}

function exportOpsStaffingCSV() {
  ensureOpsStores();
  opsDownloadCSV('ملاك_المدارس_الفائض_والشاغر.csv',
    ['المدرسة', 'الاختصاص', 'الحاجة', 'المتوفر', 'الفرق', 'الحالة', 'ملاحظات'],
    state.settings.opsStaffing.map(r => {
      const diff = (Number(r.available) || 0) - (Number(r.needed) || 0);
      return [r.schoolName, r.specialty, r.needed, r.available, diff, diff < 0 ? 'شاغر' : (diff > 0 ? 'فائض' : 'متوازن'), r.notes || ''];
    })
  );
}

// =========================================================================
// 2. صيانة وأبنية المدارس وبلاغات الأعطال بالصور (ops_maintenance)
// =========================================================================
function renderOpsMaintenanceView(container) {
  ensureOpsStores();
  const isSchool = currentUser && currentUser.role === 'school';
  const canManage = currentUser && (currentUser.role === 'manager' || isBuildingsUnitUser());
  let list = state.settings.opsMaintenance;
  if (isSchool) list = list.filter(t => t.schoolId === currentUser.entityId || t.schoolName === currentUser.name);

  const countNew = list.filter(t => t.status === 'جديد').length;
  const countProg = list.filter(t => t.status === 'قيد المعالجة').length;
  const countDone = list.filter(t => t.status === 'منجز').length;
  const totalCost = list.reduce((a, t) => a + (Number(t.estCost) || 0), 0);

  const filtered = opsMaintFilter === 'all' ? list : list.filter(t => t.status === opsMaintFilter);

  container.innerHTML = `
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div class="glass-card rounded-2xl p-4 border-r-4 border-r-rose-500"><div class="text-[11px] font-bold text-rose-700">بلاغات جديدة</div><div class="text-2xl font-black text-rose-600 mt-1">${countNew}</div></div>
      <div class="glass-card rounded-2xl p-4 border-r-4 border-r-amber-500"><div class="text-[11px] font-bold text-amber-700">قيد المعالجة</div><div class="text-2xl font-black text-amber-600 mt-1">${countProg}</div></div>
      <div class="glass-card rounded-2xl p-4 border-r-4 border-r-emerald-500"><div class="text-[11px] font-bold text-emerald-700">منجزة</div><div class="text-2xl font-black text-emerald-600 mt-1">${countDone}</div></div>
      <div class="glass-card rounded-2xl p-4"><div class="text-[11px] font-bold text-slate-500">التكلفة التقديرية الكلية</div><div class="text-xl font-black text-[#0f2942] mt-1">${totalCost.toLocaleString('en-US')} <span class="text-xs font-bold">د.ع</span></div></div>
    </div>

    <div class="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap gap-1.5 text-xs font-bold">
        ${['all', 'جديد', 'قيد المعالجة', 'منجز', 'مرفوض'].map(st => `
          <button onclick="opsMaintFilter='${st}'; renderCurrentTab();" class="px-3 py-1.5 rounded-xl ${opsMaintFilter === st ? 'bg-[#0f2942] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">${st === 'all' ? 'الكل' : st}</button>
        `).join('')}
      </div>
      <button onclick="openOpsMaintModal()" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold">+ رفع بلاغ عطل / صيانة</button>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      ${filtered.length === 0 ? '<div class="col-span-full glass-card rounded-2xl p-10 text-center text-slate-400 text-sm">لا توجد بلاغات صيانة ضمن هذا التصنيف.</div>' : filtered.map(t => {
        const stCls = t.status === 'منجز' ? 'bg-emerald-100 text-emerald-700' : (t.status === 'قيد المعالجة' ? 'bg-amber-100 text-amber-800' : (t.status === 'مرفوض' ? 'bg-slate-200 text-slate-600' : 'bg-rose-100 text-rose-700'));
        const prCls = t.priority === 'عاجل' ? 'text-rose-700 bg-rose-50 border-rose-200' : (t.priority === 'متوسط' ? 'text-amber-700 bg-amber-50 border-amber-200' : 'text-slate-600 bg-slate-50 border-slate-200');
        return `
          <div class="glass-card rounded-2xl p-4 flex flex-col gap-3">
            <div class="flex items-start justify-between gap-2">
              <div>
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${stCls}">${escapeHtml(t.status)}</span>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${prCls}">${escapeHtml(t.priority)}</span>
                  <span class="text-[11px] font-bold text-slate-500">${escapeHtml(t.type)}</span>
                </div>
                <h4 class="text-sm font-extrabold text-slate-900 mt-1">${escapeHtml(t.schoolName)}</h4>
              </div>
              <span class="text-[10px] text-slate-400 whitespace-nowrap">${escapeHtml(t.createdAt || '')}</span>
            </div>
            <p class="text-xs text-slate-700 leading-relaxed">${escapeHtml(t.description || '')}</p>
            ${t.photoData ? `<img src="${t.photoData}" alt="صورة العطل" onclick="window.open('${t.photoData}','_blank')" class="w-full h-40 object-cover rounded-xl border border-slate-200 cursor-pointer" />` : ''}
            <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px]">
              <span class="text-slate-500 font-semibold">التكلفة التقديرية: <strong class="text-slate-800">${(Number(t.estCost) || 0).toLocaleString('en-US')} د.ع</strong></span>
              <div class="flex gap-1.5">
                ${canManage ? `
                  <select onchange="updateOpsMaintStatus('${t.id}', this.value)" class="px-2 py-1 rounded-lg border border-slate-300 text-[11px] bg-white font-bold">
                    ${['جديد', 'قيد المعالجة', 'منجز', 'مرفوض'].map(s => `<option value="${s}" ${t.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                  </select>
                  <button onclick="deleteOpsMaint('${t.id}')" class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold">حذف</button>
                ` : ''}
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function openOpsMaintModal() {
  ensureOpsStores();
  const isSchool = currentUser && currentUser.role === 'school';
  const schools = state.schools || [];
  openModal('رفع بلاغ عطل أو صيانة مدرسية', `
    <form id="ops-maint-form" class="space-y-3">
      <div>
        <label class="block text-xs font-bold text-slate-700 mb-1">المدرسة</label>
        ${isSchool
          ? `<input type="text" readonly value="${escapeHtml(currentUser.name)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold" />`
          : `<select id="om-school" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none">${schools.map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('')}</select>`}
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">نوع العطل / الصيانة</label>
          <select id="om-type" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none">${OPS_MAINT_TYPES.map(t => `<option value="${t}">${t}</option>`).join('')}</select>
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">الأولوية</label>
          <select id="om-prio" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none">
            <option value="عاجل">عاجل</option><option value="متوسط" selected>متوسط</option><option value="اعتيادي">اعتيادي</option>
          </select>
        </div>
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-700 mb-1">وصف المشكلة وموقعها داخل المدرسة</label>
        <textarea id="om-desc" rows="3" required placeholder="مثال: عطل كامل في منظومة كهرباء الجناح الشمالي..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none"></textarea>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">التكلفة التقديرية (د.ع)</label>
          <input id="om-cost" type="number" min="0" value="0" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">صورة العطل (اختياري)</label>
          <input id="om-photo" type="file" accept="image/*" class="w-full text-[11px]" />
        </div>
      </div>
      <button type="submit" class="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold">إرسال البلاغ لوحدة الأبنية المدرسية</button>
    </form>
  `);
  document.getElementById('ops-maint-form').addEventListener('submit', async e => {
    e.preventDefault();
    let photoData = '';
    const fileInput = document.getElementById('om-photo');
    if (fileInput && fileInput.files && fileInput.files[0]) {
      try {
        const compressed = (typeof compressImageFileForUpload === 'function')
          ? await compressImageFileForUpload(fileInput.files[0], 1000, 0.65)
          : fileInput.files[0];
        if (typeof uploadFileToSupabaseStorage === 'function') {
          try {
            const uploadedUrl = await uploadFileToSupabaseStorage(compressed);
            if (uploadedUrl) photoData = uploadedUrl;
          } catch (_ue) {}
        }
        if (!photoData) {
          photoData = await new Promise(res => {
            const fr = new FileReader();
            fr.onload = () => res(fr.result || '');
            fr.onerror = () => res('');
            fr.readAsDataURL(compressed);
          });
        }
      } catch (err) {}
    }
    const sId = isSchool ? currentUser.entityId : document.getElementById('om-school').value;
    const sObj = (state.schools || []).find(s => s.id === sId);
    const rec = {
      id: 'mnt_' + Date.now(),
      schoolId: sId,
      schoolName: isSchool ? currentUser.name : (sObj ? sObj.name : sId),
      type: document.getElementById('om-type').value,
      priority: document.getElementById('om-prio').value,
      description: document.getElementById('om-desc').value.trim(),
      estCost: Number(document.getElementById('om-cost').value) || 0,
      photoData,
      status: 'جديد',
      createdAt: todayDateStr()
    };
    state.settings.opsMaintenance.unshift(rec);
    addAudit('رفع بلاغ صيانة', `${rec.schoolName} — ${rec.type} (${rec.priority})`);
    saveState();
    closeModal();
    renderCurrentTab();
    showToast('تم رفع بلاغ الصيانة بنجاح');
  });
}

function updateOpsMaintStatus(id, status) {
  ensureOpsStores();
  const t = state.settings.opsMaintenance.find(x => x.id === id);
  if (!t) return;
  t.status = status;
  addAudit('تحديث بلاغ صيانة', `${t.schoolName} — ${t.type} ← ${status}`);
  saveState();
  renderCurrentTab();
  showToast(`تم تحديث الحالة إلى «${status}»`);
}

function deleteOpsMaint(id) {
  ensureOpsStores();
  state.settings.opsMaintenance = state.settings.opsMaintenance.filter(x => x.id !== id);
  saveState();
  renderCurrentTab();
  showToast('تم حذف البلاغ');
}

// =========================================================================
// 3. إدارة الغيابات والإجازات المرضية والاعتيادية (ops_leaves)
// =========================================================================
function renderOpsLeavesView(container) {
  ensureOpsStores();
  const list = state.settings.opsLeaves;
  const q = opsLeaveSearch.trim().toLowerCase();
  const filtered = list.filter(r => {
    if (opsLeaveFilter !== 'all' && r.type !== opsLeaveFilter) return false;
    if (q && !`${r.empName || ''} ${r.schoolName || ''} ${r.notes || ''}`.toLowerCase().includes(q)) return false;
    return true;
  });

  // Alert summary for employees with >= 3 unexcused absences or > 30 regular days
  const byEmp = {};
  list.forEach(r => {
    if (!byEmp[r.empName]) byEmp[r.empName] = { regular: 0, sick: 0, unexcusedCount: 0, totalDays: 0 };
    const d = Number(r.days) || 0;
    byEmp[r.empName].totalDays += d;
    if (r.type === 'اعتيادية') byEmp[r.empName].regular += d;
    if (r.type === 'مرضية') byEmp[r.empName].sick += d;
    if (r.type === 'غياب غير مبرر') byEmp[r.empName].unexcusedCount += 1;
  });
  const alerts = Object.entries(byEmp).filter(([, v]) => v.unexcusedCount >= 3 || v.regular > 30 || v.sick > 45);

  container.innerHTML = `
    ${alerts.length ? `
      <div class="rounded-2xl bg-rose-50 border border-rose-300 p-3.5 text-xs text-rose-900 space-y-1">
        <div class="font-extrabold">تنبيهات تجاوز الرصيد / الغياب المتكرر (${alerts.length}):</div>
        <div class="flex flex-wrap gap-2">${alerts.map(([n, v]) => `<span class="px-2.5 py-1 rounded-full bg-white border border-rose-200 font-bold">${escapeHtml(n)} — اعتيادية: ${v.regular} يوم | مرضية: ${v.sick} يوم | غياب غير مبرر: ${v.unexcusedCount}</span>`).join('')}</div>
      </div>
    ` : ''}

    <div class="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2 flex-1">
        <input id="ops-lv-q" type="text" value="${escapeHtml(opsLeaveSearch)}" placeholder="بحث باسم الموظف أو المدرسة..." class="flex-1 min-w-[180px] px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
        <select id="ops-lv-f" class="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none">
          <option value="all" ${opsLeaveFilter === 'all' ? 'selected' : ''}>كل الأنواع (${list.length})</option>
          ${OPS_LEAVE_TYPES.map(t => `<option value="${t}" ${opsLeaveFilter === t ? 'selected' : ''}>${t}</option>`).join('')}
        </select>
      </div>
      <div class="flex gap-2">
        <button onclick="exportOpsLeavesCSV()" class="px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-bold">تصدير CSV</button>
        <button onclick="openOpsLeaveModal()" class="px-3.5 py-2 rounded-xl bg-[#0f2942] text-white text-xs font-bold">+ تسجيل إجازة / غياب</button>
      </div>
    </div>

    <div class="glass-card rounded-2xl overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-right text-xs">
          <thead class="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th class="px-3 py-3 font-bold">الاسم</th>
              <th class="px-3 py-3 font-bold">المدرسة / الجهة</th>
              <th class="px-3 py-3 font-bold">النوع</th>
              <th class="px-3 py-3 font-bold text-center">من</th>
              <th class="px-3 py-3 font-bold text-center">إلى</th>
              <th class="px-3 py-3 font-bold text-center">الأيام</th>
              <th class="px-3 py-3 font-bold">ملاحظات</th>
              <th class="px-3 py-3 font-bold text-center">حذف</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${filtered.length === 0 ? '<tr><td colspan="8" class="text-center py-8 text-slate-400">لا توجد إجازات أو غيابات مسجلة بعد.</td></tr>' : filtered.map(r => `
              <tr class="hover:bg-slate-50/70">
                <td class="px-3 py-2.5 font-bold text-slate-900">${escapeHtml(r.empName)}</td>
                <td class="px-3 py-2.5">${escapeHtml(r.schoolName || '—')}</td>
                <td class="px-3 py-2.5"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${r.type === 'غياب غير مبرر' ? 'bg-rose-100 text-rose-700' : 'bg-sky-100 text-sky-800'}">${escapeHtml(r.type)}</span></td>
                <td class="px-3 py-2.5 text-center">${escapeHtml(r.fromDate)}</td>
                <td class="px-3 py-2.5 text-center">${escapeHtml(r.toDate)}</td>
                <td class="px-3 py-2.5 text-center font-black">${r.days}</td>
                <td class="px-3 py-2.5 text-slate-500">${escapeHtml(r.notes || '—')}</td>
                <td class="px-3 py-2.5 text-center"><button onclick="deleteOpsLeave('${r.id}')" class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold">حذف</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById('ops-lv-q')?.addEventListener('input', e => {
    opsLeaveSearch = e.target.value;
    renderOpsLeavesView(container);
    const el = document.getElementById('ops-lv-q');
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  });
  document.getElementById('ops-lv-f')?.addEventListener('change', e => {
    opsLeaveFilter = e.target.value;
    renderOpsLeavesView(container);
  });
}

function openOpsLeaveModal() {
  ensureOpsStores();
  const today = todayDateStr();
  openModal('تسجيل إجازة أو غياب موظف', `
    <form id="ops-lv-form" class="space-y-3">
      <div><label class="block text-xs font-bold text-slate-700 mb-1">اسم الموظف / المعلم / المدرس</label><input id="ol-emp" type="text" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" /></div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block text-xs font-bold text-slate-700 mb-1">المدرسة / الجهة</label><input id="ol-school" type="text" list="ol-schools-dl" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" /><datalist id="ol-schools-dl">${(state.schools || []).map(s => `<option value="${escapeHtml(s.name)}">`).join('')}</datalist></div>
        <div><label class="block text-xs font-bold text-slate-700 mb-1">النوع</label><select id="ol-type" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none">${OPS_LEAVE_TYPES.map(t => `<option value="${t}">${t}</option>`).join('')}</select></div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block text-xs font-bold text-slate-700 mb-1">من تاريخ</label><input id="ol-from" type="date" required value="${today}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" /></div>
        <div><label class="block text-xs font-bold text-slate-700 mb-1">إلى تاريخ</label><input id="ol-to" type="date" required value="${today}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" /></div>
      </div>
      <div><label class="block text-xs font-bold text-slate-700 mb-1">ملاحظات / رقم التقرير الطبي</label><input id="ol-notes" type="text" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" /></div>
      <button type="submit" class="w-full py-2.5 rounded-xl bg-[#0f2942] text-white text-xs font-bold">حفظ السجل</button>
    </form>
  `);
  document.getElementById('ops-lv-form').addEventListener('submit', e => {
    e.preventDefault();
    const f = document.getElementById('ol-from').value;
    const t = document.getElementById('ol-to').value;
    const days = Math.max(1, Math.round((new Date(t) - new Date(f)) / 86400000) + 1);
    const rec = {
      id: 'lv_' + Date.now(),
      empName: document.getElementById('ol-emp').value.trim(),
      schoolName: document.getElementById('ol-school').value.trim(),
      type: document.getElementById('ol-type').value,
      fromDate: f, toDate: t, days,
      notes: document.getElementById('ol-notes').value.trim()
    };
    state.settings.opsLeaves.unshift(rec);
    addAudit('تسجيل إجازة/غياب', `${rec.empName} — ${rec.type} (${rec.days} يوم)`);
    saveState();
    closeModal();
    renderCurrentTab();
    showToast('تم حفظ الإجازة / الغياب بنجاح');
  });
}

function deleteOpsLeave(id) {
  ensureOpsStores();
  state.settings.opsLeaves = state.settings.opsLeaves.filter(x => x.id !== id);
  saveState();
  renderCurrentTab();
  showToast('تم حذف السجل');
}

function exportOpsLeavesCSV() {
  ensureOpsStores();
  opsDownloadCSV('سجل_الاجازات_والغيابات.csv',
    ['الاسم', 'المدرسة/الجهة', 'النوع', 'من', 'إلى', 'الأيام', 'ملاحظات'],
    state.settings.opsLeaves.map(r => [r.empName, r.schoolName || '', r.type, r.fromDate, r.toDate, r.days, r.notes || ''])
  );
}

// =========================================================================
// 4. ملف المدرسة الشامل 360° (ops_school_profile)
// =========================================================================
function renderOpsSchoolProfileView(container) {
  ensureOpsStores();
  const schools = state.schools || [];
  if (!schools.length) {
    container.innerHTML = '<div class="glass-card rounded-2xl p-10 text-center text-slate-400">لا توجد مدارس مسجلة بعد.</div>';
    return;
  }
  if (!opsSelectedSchoolId || !schools.some(s => s.id === opsSelectedSchoolId)) {
    opsSelectedSchoolId = schools[0].id;
  }
  const s = schools.find(x => x.id === opsSelectedSchoolId);
  const staffing = state.settings.opsStaffing.filter(r => r.schoolId === s.id || r.schoolName === s.name);
  const maint = state.settings.opsMaintenance.filter(r => r.schoolId === s.id || r.schoolName === s.name);
  const stats = state.settings.opsStats.find(r => r.schoolId === s.id || r.schoolName === s.name);
  const visits = (state.settings.supervisorVisits || []).filter(v => v.schoolId === s.id || v.schoolName === s.name);
  const letters = (state.letters || []).filter(l => l.fromEntityId === s.id || l.toEntityId === s.id || l.toName === s.name || l.fromName === s.name);
  const shortage = staffing.reduce((a, r) => a + Math.max(0, (Number(r.needed) || 0) - (Number(r.available) || 0)), 0);
  const surplus = staffing.reduce((a, r) => a + Math.max(0, (Number(r.available) || 0) - (Number(r.needed) || 0)), 0);

  container.innerHTML = `
    <div class="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2 flex-1 min-w-[240px]">
        <label class="text-xs font-extrabold text-slate-700 whitespace-nowrap">اختر المدرسة:</label>
        <select id="ops-prof-select" class="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white outline-none">
          ${schools.map(sc => `<option value="${sc.id}" ${sc.id === s.id ? 'selected' : ''}>${escapeHtml(sc.name)} ${sc.stage ? `(${escapeHtml(sc.stage)})` : ''}</option>`).join('')}
        </select>
      </div>
      <button onclick="activeTab='v7_map'; renderSidebar(); renderCurrentTab();" class="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold">عرض على الخريطة</button>
    </div>

    <div class="grid grid-cols-2 lg:grid-cols-5 gap-3">
      <div class="glass-card rounded-2xl p-4"><div class="text-[11px] font-bold text-slate-500">عدد الطلاب</div><div class="text-2xl font-black text-[#0f2942] mt-1">${stats ? stats.totalStudents : '—'}</div></div>
      <div class="glass-card rounded-2xl p-4"><div class="text-[11px] font-bold text-slate-500">الصفوف / الشعب</div><div class="text-2xl font-black text-sky-700 mt-1">${stats ? stats.classrooms : '—'}</div></div>
      <div class="glass-card rounded-2xl p-4"><div class="text-[11px] font-bold text-rose-700">شواغر / فائض</div><div class="text-xl font-black mt-1"><span class="text-rose-600">${shortage}</span> / <span class="text-amber-600">+${surplus}</span></div></div>
      <div class="glass-card rounded-2xl p-4"><div class="text-[11px] font-bold text-slate-500">بلاغات الصيانة</div><div class="text-2xl font-black text-amber-600 mt-1">${maint.length}</div></div>
      <div class="glass-card rounded-2xl p-4"><div class="text-[11px] font-bold text-slate-500">الكتب / الزيارات</div><div class="text-xl font-black text-teal-700 mt-1">${letters.length} / ${visits.length}</div></div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div class="glass-card rounded-2xl p-5 space-y-2 text-xs">
        <h3 class="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-2">البيانات الأساسية</h3>
        <div class="grid grid-cols-2 gap-2">
          <div><span class="text-slate-500">الاسم:</span> <strong class="text-slate-900">${escapeHtml(s.name)}</strong></div>
          <div><span class="text-slate-500">المرحلة:</span> <strong>${escapeHtml(s.stage || 'غير محددة')}</strong></div>
          <div><span class="text-slate-500">المدير:</span> <strong>${escapeHtml(s.principal || 'غير محدد')}</strong></div>
          <div><span class="text-slate-500">الهاتف:</span> <strong>${escapeHtml(s.phone || '—')}</strong></div>
          <div class="col-span-2"><span class="text-slate-500">الإحداثيات:</span> <strong dir="ltr">${(s.lat && s.lng) ? `${Number(s.lat).toFixed(5)}, ${Number(s.lng).toFixed(5)}` : 'غير مثبتة على الخريطة'}</strong></div>
        </div>
      </div>

      <div class="glass-card rounded-2xl p-5 space-y-2 text-xs">
        <h3 class="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-2">آخر بلاغات الصيانة (${maint.length})</h3>
        ${maint.length === 0 ? '<p class="text-slate-400">لا توجد بلاغات صيانة مسجلة.</p>' : maint.slice(0, 4).map(m => `<div class="flex justify-between items-center py-1 border-b border-slate-50"><span><strong>${escapeHtml(m.type)}</strong> — ${escapeHtml(m.description.slice(0, 45))}</span><span class="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-bold">${escapeHtml(m.status)}</span></div>`).join('')}
      </div>

      <div class="glass-card rounded-2xl p-5 space-y-2 text-xs">
        <h3 class="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-2">الملاك والاختصاصات (${staffing.length})</h3>
        ${staffing.length === 0 ? '<p class="text-slate-400">لم تُضف بيانات ملاك لهذه المدرسة بعد.</p>' : staffing.map(r => {
          const d = (Number(r.available) || 0) - (Number(r.needed) || 0);
          return `<div class="flex justify-between py-1 border-b border-slate-50"><span>${escapeHtml(r.specialty)}</span><span class="font-bold ${d < 0 ? 'text-rose-600' : (d > 0 ? 'text-amber-600' : 'text-emerald-600')}">حاجة ${r.needed} / متوفر ${r.available}</span></div>`;
        }).join('')}
      </div>

      <div class="glass-card rounded-2xl p-5 space-y-2 text-xs">
        <h3 class="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-2">آخر الكتب وزيارات المشرفين</h3>
        ${letters.slice(0, 3).map(l => `<div class="py-1 border-b border-slate-50 flex justify-between"><span>كتاب ${escapeHtml(l.bookNo || '—')}: ${escapeHtml((l.subject || '').slice(0, 40))}</span><span class="text-slate-400">${escapeHtml(l.bookDate || '')}</span></div>`).join('')}
        ${visits.slice(0, 3).map(v => `<div class="py-1 border-b border-slate-50 flex justify-between text-teal-800"><span>زيارة إشرافية: ${escapeHtml(v.supervisorName || '')}</span><span>${escapeHtml(v.date || '')}</span></div>`).join('')}
        ${(!letters.length && !visits.length) ? '<p class="text-slate-400">لا توجد كتب أو زيارات مرتبطة بعد.</p>' : ''}
      </div>
    </div>
  `;

  document.getElementById('ops-prof-select')?.addEventListener('change', e => {
    opsSelectedSchoolId = e.target.value;
    renderOpsSchoolProfileView(container);
  });
}

// =========================================================================
// 5. بوابة الإحصاءات والقبول والامتحانات (ops_stats)
// =========================================================================
function renderOpsStatsView(container) {
  ensureOpsStores();
  const isSchool = currentUser && currentUser.role === 'school';
  const schools = state.schools || [];
  const allStats = state.settings.opsStats;

  if (isSchool) {
    const mine = allStats.find(r => r.schoolId === currentUser.entityId || r.schoolName === currentUser.name);
    container.innerHTML = `
      <div class="glass-card rounded-2xl p-6 max-w-2xl mx-auto space-y-4">
        <h3 class="text-base font-extrabold text-slate-900">استمارة إحصائية المدرسة (${escapeHtml(currentUser.name)})</h3>
        <form id="ops-stats-school-form" class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div><label class="block font-bold mb-1">العام الدراسي</label><input id="st-year" value="${escapeHtml(mine ? mine.year : '2026-2027')}" required class="w-full px-3 py-2 rounded-xl border border-slate-300" /></div>
          <div><label class="block font-bold mb-1">نوع الدوام</label><select id="st-shift" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"><option value="صباحي" ${mine && mine.shift === 'صباحي' ? 'selected' : ''}>صباحي</option><option value="مسائي" ${mine && mine.shift === 'مسائي' ? 'selected' : ''}>مسائي</option><option value="مزدوج" ${mine && mine.shift === 'مزدوج' ? 'selected' : ''}>مزدوج</option></select></div>
          <div><label class="block font-bold mb-1">الطلاب الذكور</label><input id="st-boys" type="number" min="0" value="${mine ? mine.boys : 0}" class="w-full px-3 py-2 rounded-xl border border-slate-300" /></div>
          <div><label class="block font-bold mb-1">الطالبات الإناث</label><input id="st-girls" type="number" min="0" value="${mine ? mine.girls : 0}" class="w-full px-3 py-2 rounded-xl border border-slate-300" /></div>
          <div><label class="block font-bold mb-1">عدد الصفوف / الشعب</label><input id="st-classes" type="number" min="0" value="${mine ? mine.classrooms : 0}" class="w-full px-3 py-2 rounded-xl border border-slate-300" /></div>
          <div><label class="block font-bold mb-1">الناجحون</label><input id="st-pass" type="number" min="0" value="${mine ? mine.passed : 0}" class="w-full px-3 py-2 rounded-xl border border-slate-300" /></div>
          <div><label class="block font-bold mb-1">الراسبون</label><input id="st-fail" type="number" min="0" value="${mine ? mine.failed : 0}" class="w-full px-3 py-2 rounded-xl border border-slate-300" /></div>
          <div><label class="block font-bold mb-1">التسرب / المنقطعون</label><input id="st-drop" type="number" min="0" value="${mine ? mine.dropout : 0}" class="w-full px-3 py-2 rounded-xl border border-slate-300" /></div>
          <div class="sm:col-span-2"><button type="submit" class="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold">إرسال / تحديث الإحصائية للقسم</button></div>
        </form>
      </div>
    `;
    document.getElementById('ops-stats-school-form').addEventListener('submit', e => {
      e.preventDefault();
      const boys = Number(document.getElementById('st-boys').value) || 0;
      const girls = Number(document.getElementById('st-girls').value) || 0;
      const rec = {
        schoolId: currentUser.entityId, schoolName: currentUser.name,
        year: document.getElementById('st-year').value.trim(),
        shift: document.getElementById('st-shift').value,
        boys, girls, totalStudents: boys + girls,
        classrooms: Number(document.getElementById('st-classes').value) || 0,
        passed: Number(document.getElementById('st-pass').value) || 0,
        failed: Number(document.getElementById('st-fail').value) || 0,
        dropout: Number(document.getElementById('st-drop').value) || 0,
        updatedAt: todayDateStr()
      };
      const idx = state.settings.opsStats.findIndex(r => r.schoolId === rec.schoolId);
      if (idx >= 0) state.settings.opsStats[idx] = rec; else state.settings.opsStats.push(rec);
      addAudit('رفع إحصائية مدرسة', `${rec.schoolName} — إجمالي الطلاب: ${rec.totalStudents}`);
      saveState();
      showToast('تم إرسال إحصائية المدرسة بنجاح');
    });
    return;
  }

  const totStudents = allStats.reduce((a, r) => a + (Number(r.totalStudents) || 0), 0);
  const totClasses = allStats.reduce((a, r) => a + (Number(r.classrooms) || 0), 0);
  const totPass = allStats.reduce((a, r) => a + (Number(r.passed) || 0), 0);
  const totFail = allStats.reduce((a, r) => a + (Number(r.failed) || 0), 0);
  const passRate = (totPass + totFail) ? Math.round((totPass / (totPass + totFail)) * 100) : 0;

  const submittedIds = new Set(allStats.map(r => r.schoolId));
  const pendingCount = schools.filter(s => !submittedIds.has(s.id)).length;
  const rows = opsStatsFilter === 'pending'
    ? schools.filter(s => !submittedIds.has(s.id)).map(s => ({ schoolName: s.name, pending: true }))
    : allStats;

  container.innerHTML = `
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div class="glass-card rounded-2xl p-4"><div class="text-[11px] font-bold text-slate-500">إجمالي الطلاب</div><div class="text-2xl font-black text-[#0f2942] mt-1">${totStudents.toLocaleString('en-US')}</div></div>
      <div class="glass-card rounded-2xl p-4"><div class="text-[11px] font-bold text-slate-500">الصفوف / الشعب</div><div class="text-2xl font-black text-sky-700 mt-1">${totClasses}</div></div>
      <div class="glass-card rounded-2xl p-4"><div class="text-[11px] font-bold text-emerald-700">نسبة النجاح العامة</div><div class="text-2xl font-black text-emerald-600 mt-1">${passRate}%</div></div>
      <div class="glass-card rounded-2xl p-4"><div class="text-[11px] font-bold text-amber-700">المدارس المسلّمة</div><div class="text-2xl font-black text-amber-600 mt-1">${allStats.length} / ${schools.length}</div></div>
    </div>

    <div class="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2">
      <div class="flex gap-1.5 text-xs font-bold">
        <button onclick="opsStatsFilter='submitted'; renderCurrentTab();" class="px-3 py-1.5 rounded-xl ${opsStatsFilter !== 'pending' ? 'bg-[#0f2942] text-white' : 'bg-slate-100 text-slate-700'}">المدارس المسلّمة (${allStats.length})</button>
        <button onclick="opsStatsFilter='pending'; renderCurrentTab();" class="px-3 py-1.5 rounded-xl ${opsStatsFilter === 'pending' ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-700'}">لم تسلّم بعد (${pendingCount})</button>
      </div>
      <button onclick="exportOpsStatsCSV()" class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold">تصدير الجدول الشامل للمديرية CSV</button>
    </div>

    <div class="glass-card rounded-2xl overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-right text-xs">
          <thead class="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th class="px-3 py-3 font-bold">المدرسة</th>
              <th class="px-3 py-3 font-bold text-center">الدوام</th>
              <th class="px-3 py-3 font-bold text-center">ذكور</th>
              <th class="px-3 py-3 font-bold text-center">إناث</th>
              <th class="px-3 py-3 font-bold text-center">المجموع</th>
              <th class="px-3 py-3 font-bold text-center">الصفوف</th>
              <th class="px-3 py-3 font-bold text-center">ناجح</th>
              <th class="px-3 py-3 font-bold text-center">راسب</th>
              <th class="px-3 py-3 font-bold text-center">تسرب</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${rows.length === 0 ? '<tr><td colspan="9" class="text-center py-8 text-slate-400">لا توجد بيانات لعرضها.</td></tr>' : rows.map(r => r.pending ? `
              <tr><td class="px-3 py-2.5 font-bold text-slate-800">${escapeHtml(r.schoolName)}</td><td colspan="8" class="px-3 py-2.5 text-center text-rose-600 font-bold">بانتظار رفع الاستمارة</td></tr>
            ` : `
              <tr class="hover:bg-slate-50/70">
                <td class="px-3 py-2.5 font-bold text-slate-900">${escapeHtml(r.schoolName)}</td>
                <td class="px-3 py-2.5 text-center">${escapeHtml(r.shift)}</td>
                <td class="px-3 py-2.5 text-center">${r.boys}</td>
                <td class="px-3 py-2.5 text-center">${r.girls}</td>
                <td class="px-3 py-2.5 text-center font-black">${r.totalStudents}</td>
                <td class="px-3 py-2.5 text-center">${r.classrooms}</td>
                <td class="px-3 py-2.5 text-center text-emerald-700 font-bold">${r.passed}</td>
                <td class="px-3 py-2.5 text-center text-rose-600 font-bold">${r.failed}</td>
                <td class="px-3 py-2.5 text-center">${r.dropout}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function exportOpsStatsCSV() {
  ensureOpsStores();
  opsDownloadCSV('احصاءات_قسم_تربية_الحجاج.csv',
    ['المدرسة', 'العام الدراسي', 'الدوام', 'ذكور', 'إناث', 'المجموع', 'الصفوف', 'الناجحون', 'الراسبون', 'التسرب', 'تاريخ التحديث'],
    state.settings.opsStats.map(r => [r.schoolName, r.year, r.shift, r.boys, r.girls, r.totalStudents, r.classrooms, r.passed, r.failed, r.dropout, r.updatedAt])
  );
}

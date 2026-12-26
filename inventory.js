// ==================== MODULE: inventory.js (V8.4 — تجهيزات ومخزن قسم تربية الحجاج) ====================
// منظومة متكاملة لإدارة:
// 1. المخزن الرئيسي والأرصدة والوارد (تنبيهات نقص المخزون)
// 2. سندات الصرف والتوزيع للمدارس والشُعب مع خصم تلقائي ووصل استلام رسمي A4
// 3. طلبات التجهيز المرفوعة من المدارس مع الصرف المباشر وتأكيد الاستلام
// 4. تقارير الجرد والاستهلاك وتصدير CSV

const INV_CATEGORIES = [
  'كتب ومناهج دراسية',
  'رحلات ومقاعد طلابية',
  'سبورات وأقلام ومستلزماتها',
  'قرطاسية وأوراق طبع',
  'أجهزة إلكترونية وحاسبات وطابعات',
  'تكييف ومبردات ومراوح',
  'مستلزمات صحيات وتنظيف',
  'أثاث إداري وخزائن',
  'أخرى'
];

const INV_UNITS = ['قطعة', 'نسخة', 'رزمة', 'علبة', 'كارتون', 'مجموعة', 'طقم', 'رحلة'];

let invSubTab = 'stock';
let invStockSearch = '';
let invStockCat = 'all';
let invVoucherSearch = '';
let invReqFilter = 'all';

function isSupplyUnitUser() {
  if (!currentUser) return false;
  if (currentUser.role === 'manager') return true;
  if (currentUser.role === 'division') {
    const n = String(currentUser.name || '');
    return /تجهيز|التجهيز|مخزن|المخزن|مخازن/.test(n);
  }
  return false;
}

function ensureInvStore() {
  if (!state.settings) state.settings = {};
  if (!state.settings.opsInventory || typeof state.settings.opsInventory !== 'object') {
    state.settings.opsInventory = { items: [], vouchers: [], requests: [], seq: 1 };
  }
  const store = state.settings.opsInventory;
  if (!Array.isArray(store.items)) store.items = [];
  if (!Array.isArray(store.vouchers)) store.vouchers = [];
  if (!Array.isArray(store.requests)) store.requests = [];
  if (!Number(store.seq)) store.seq = store.vouchers.length + 1;
  return store;
}

function invNextVoucherNo() {
  const store = ensureInvStore();
  const yr = new Date().getFullYear();
  const num = String(store.seq || 1).padStart(3, '0');
  store.seq = (Number(store.seq) || 1) + 1;
  return `SR-${yr}-${num}`;
}

function invDownloadCSV(filename, headers, rows) {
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
// Main View Dispatcher
// =========================================================================
function renderOpsInventoryView(container) {
  const store = ensureInvStore();
  const isSchool = currentUser && currentUser.role === 'school';

  if (isSchool) {
    renderInvSchoolView(container, store);
    return;
  }

  const totalItems = store.items.length;
  const totalBalance = store.items.reduce((a, it) => a + (Number(it.balance) || 0), 0);
  const lowStockCount = store.items.filter(it => (Number(it.balance) || 0) <= (Number(it.minAlert) || 0)).length;
  const pendingReqs = store.requests.filter(r => r.status === 'قيد الانتظار').length;
  const totalVouchers = store.vouchers.length;

  container.innerHTML = `
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div class="glass-card rounded-2xl p-4"><div class="text-[11px] font-bold text-slate-500">الأصناف بالمخزن</div><div class="text-2xl font-black text-[#0f2942] mt-1">${totalItems} <span class="text-xs font-bold text-slate-400">صنف</span></div></div>
      <div class="glass-card rounded-2xl p-4"><div class="text-[11px] font-bold text-sky-700">إجمالي الأرصدة المتوفرة</div><div class="text-2xl font-black text-sky-700 mt-1">${totalBalance.toLocaleString('en-US')}</div></div>
      <div class="glass-card rounded-2xl p-4 border-r-4 border-r-rose-500"><div class="text-[11px] font-bold text-rose-700">أصناف قريبة من النفاد</div><div class="text-2xl font-black text-rose-600 mt-1">${lowStockCount}</div></div>
      <div class="glass-card rounded-2xl p-4 border-r-4 border-r-amber-500"><div class="text-[11px] font-bold text-amber-700">طلبات مدارس بالانتظار</div><div class="text-2xl font-black text-amber-600 mt-1">${pendingReqs}</div></div>
    </div>

    <div class="glass-card rounded-2xl p-2 flex flex-wrap gap-1.5 text-xs font-bold">
      <button onclick="invSubTab='stock'; renderCurrentTab();" class="px-3.5 py-2 rounded-xl transition ${invSubTab === 'stock' ? 'bg-[#0f2942] text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100'}">المخزن الرئيسي (${totalItems})</button>
      <button onclick="invSubTab='vouchers'; renderCurrentTab();" class="px-3.5 py-2 rounded-xl transition ${invSubTab === 'vouchers' ? 'bg-[#0f2942] text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100'}">سندات الصرف والتوزيع (${totalVouchers})</button>
      <button onclick="invSubTab='requests'; renderCurrentTab();" class="px-3.5 py-2 rounded-xl transition ${invSubTab === 'requests' ? 'bg-[#0f2942] text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100'}">طلبات المدارس ${pendingReqs ? `<span class="mr-1 px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px]">${pendingReqs}</span>` : ''}</button>
      <button onclick="invSubTab='reports'; renderCurrentTab();" class="px-3.5 py-2 rounded-xl transition ${invSubTab === 'reports' ? 'bg-[#0f2942] text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100'}">التقارير والجرد</button>
    </div>

    <div id="inv-sub-content"></div>
  `;

  const sub = document.getElementById('inv-sub-content');
  if (invSubTab === 'stock') renderInvStockTab(sub, store);
  else if (invSubTab === 'vouchers') renderInvVouchersTab(sub, store);
  else if (invSubTab === 'requests') renderInvRequestsTab(sub, store);
  else renderInvReportsTab(sub, store);
}

// =========================================================================
// Sub-Tab 1: المخزن الرئيسي
// =========================================================================
function renderInvStockTab(el, store) {
  const q = invStockSearch.trim().toLowerCase();
  const filtered = store.items.filter(it => {
    if (invStockCat !== 'all' && it.category !== invStockCat) return false;
    if (q && !`${it.name || ''} ${it.category || ''} ${it.notes || ''} ${it.code || ''}`.toLowerCase().includes(q)) return false;
    return true;
  });

  el.innerHTML = `
    <div class="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
        <input id="inv-sq" type="text" value="${escapeHtml(invStockSearch)}" placeholder="بحث باسم المادة أو التصنيف..."
          class="flex-1 min-w-[180px] px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
        <select id="inv-sc" class="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none">
          <option value="all" ${invStockCat === 'all' ? 'selected' : ''}>كل التصنيفات</option>
          ${INV_CATEGORIES.map(c => `<option value="${c}" ${invStockCat === c ? 'selected' : ''}>${c}</option>`).join('')}
        </select>
      </div>
      <div class="flex flex-wrap gap-2">
        <button onclick="openInvIssueVoucherModal()" class="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold">+ صرف للمدرسة</button>
        <button onclick="openInvItemModal()" class="px-3.5 py-2 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold">+ إضافة مادة للمخزن</button>
      </div>
    </div>

    <div class="glass-card rounded-2xl overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-right text-xs">
          <thead class="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th class="px-3 py-3 font-bold">المادة / التجهيز</th>
              <th class="px-3 py-3 font-bold">التصنيف</th>
              <th class="px-3 py-3 font-bold text-center">الوحدة</th>
              <th class="px-3 py-3 font-bold text-center">الوارد الكلي</th>
              <th class="px-3 py-3 font-bold text-center">المصروف</th>
              <th class="px-3 py-3 font-bold text-center">الرصيد المتوفر</th>
              <th class="px-3 py-3 font-bold text-center">إجراء</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${filtered.length === 0 ? '<tr><td colspan="7" class="text-center py-8 text-slate-400">المخزن فارغ حالياً. اضغط «+ إضافة مادة للمخزن» للبدء.</td></tr>' : filtered.map(it => {
              const bal = Number(it.balance) || 0;
              const min = Number(it.minAlert) || 0;
              const isOut = bal <= 0;
              const isLow = bal > 0 && bal <= min;
              const balBadge = isOut
                ? `<span class="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 font-black">نفدت (0)</span>`
                : (isLow
                  ? `<span class="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-black">${bal} (منخفض)</span>`
                  : `<span class="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-black">${bal}</span>`);
              return `
                <tr class="hover:bg-slate-50/70">
                  <td class="px-3 py-2.5 font-bold text-slate-900">
                    ${escapeHtml(it.name)}
                    ${it.notes ? `<div class="text-[10px] text-slate-400 font-normal">${escapeHtml(it.notes)}</div>` : ''}
                  </td>
                  <td class="px-3 py-2.5 text-slate-600">${escapeHtml(it.category)}</td>
                  <td class="px-3 py-2.5 text-center">${escapeHtml(it.unit || 'قطعة')}</td>
                  <td class="px-3 py-2.5 text-center font-bold">${Number(it.totalIn) || 0}</td>
                  <td class="px-3 py-2.5 text-center font-bold text-sky-700">${Number(it.totalOut) || 0}</td>
                  <td class="px-3 py-2.5 text-center">${balBadge}</td>
                  <td class="px-3 py-2.5 text-center whitespace-nowrap">
                    <button onclick="openInvStockInModal('${it.id}')" class="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold">+ توريد</button>
                    <button onclick="openInvItemModal('${it.id}')" class="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold">تعديل</button>
                    <button onclick="deleteInvItem('${it.id}')" class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold">حذف</button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById('inv-sq')?.addEventListener('input', e => {
    invStockSearch = e.target.value;
    renderInvStockTab(el, store);
    const inp = document.getElementById('inv-sq');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });
  document.getElementById('inv-sc')?.addEventListener('change', e => {
    invStockCat = e.target.value;
    renderInvStockTab(el, store);
  });
}

function openInvItemModal(editId = '') {
  const store = ensureInvStore();
  const existing = editId ? store.items.find(x => x.id === editId) : null;
  openModal(existing ? 'تعديل بيانات مادة بالمخزن' : 'إضافة مادة / تجهيز جديد للمخزن', `
    <form id="inv-item-form" class="space-y-3">
      <div><label class="block text-xs font-bold text-slate-700 mb-1">اسم المادة أو الكتاب أو التجهيز</label><input id="ii-name" type="text" required value="${escapeHtml(existing ? existing.name : '')}" placeholder="مثال: رحلة مدرسية ثنائية / كتاب رياضيات صف سادس" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" /></div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block text-xs font-bold text-slate-700 mb-1">التصنيف</label><select id="ii-cat" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none">${INV_CATEGORIES.map(c => `<option value="${c}" ${existing && existing.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
        <div><label class="block text-xs font-bold text-slate-700 mb-1">وحدة القياس</label><select id="ii-unit" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none">${INV_UNITS.map(u => `<option value="${u}" ${existing && existing.unit === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        ${existing
          ? `<div><label class="block text-xs font-bold text-slate-700 mb-1">الرصيد الحالي المتوفر</label><input id="ii-qty" type="number" min="0" required value="${Number(existing.balance) || 0}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" /></div>`
          : `<div><label class="block text-xs font-bold text-slate-700 mb-1">الكمية الواردة الأولية</label><input id="ii-qty" type="number" min="0" required value="0" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" /></div>`}
        <div><label class="block text-xs font-bold text-slate-700 mb-1">حد التنبيه عند النقص</label><input id="ii-min" type="number" min="0" required value="${existing ? (Number(existing.minAlert) || 0) : 5}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" /></div>
      </div>
      <div><label class="block text-xs font-bold text-slate-700 mb-1">ملاحظات / رقم مستند المديرية</label><input id="ii-notes" type="text" value="${escapeHtml(existing ? (existing.notes || '') : '')}" placeholder="مثال: وارد من مخازن تربية صلاح الدين - وجبة 1" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" /></div>
      <button type="submit" class="w-full py-2.5 rounded-xl bg-[#0f2942] text-white text-xs font-bold">حفظ بالمخزن</button>
    </form>
  `);
  document.getElementById('inv-item-form').addEventListener('submit', e => {
    e.preventDefault();
    const qty = Number(document.getElementById('ii-qty').value) || 0;
    if (existing) {
      existing.name = document.getElementById('ii-name').value.trim();
      existing.category = document.getElementById('ii-cat').value;
      existing.unit = document.getElementById('ii-unit').value;
      existing.balance = qty;
      existing.minAlert = Number(document.getElementById('ii-min').value) || 0;
      existing.notes = document.getElementById('ii-notes').value.trim();
      addAudit('تعديل مادة بالمخزن', `${existing.name} — الرصيد: ${qty}`);
    } else {
      const rec = {
        id: 'itm_' + Date.now(),
        name: document.getElementById('ii-name').value.trim(),
        category: document.getElementById('ii-cat').value,
        unit: document.getElementById('ii-unit').value,
        totalIn: qty,
        totalOut: 0,
        balance: qty,
        minAlert: Number(document.getElementById('ii-min').value) || 0,
        notes: document.getElementById('ii-notes').value.trim(),
        updatedAt: todayDateStr()
      };
      store.items.unshift(rec);
      addAudit('إضافة مادة للمخزن', `${rec.name} — كمية أولية: ${qty} ${rec.unit}`);
    }
    saveState();
    closeModal();
    renderCurrentTab();
    showToast('تم حفظ بيانات المادة بنجاح');
  });
}

function openInvStockInModal(itemId) {
  const store = ensureInvStore();
  const it = store.items.find(x => x.id === itemId);
  if (!it) return;
  openModal(`توريد كمية إضافية: ${escapeHtml(it.name)}`, `
    <form id="inv-in-form" class="space-y-3">
      <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">الرصيد المتوفر حالياً: <strong class="text-teal-700">${it.balance} ${escapeHtml(it.unit)}</strong></div>
      <div><label class="block text-xs font-bold text-slate-700 mb-1">الكمية المضافة (الواردة)</label><input id="in-qty" type="number" min="1" required value="1" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" /></div>
      <div><label class="block text-xs font-bold text-slate-700 mb-1">رقم مستند الإدخال / المصدر</label><input id="in-note" type="text" placeholder="مثال: مستند تربية صلاح الدين رقم 42" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" /></div>
      <button type="submit" class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">إضافة إلى رصيد المخزن</button>
    </form>
  `);
  document.getElementById('inv-in-form').addEventListener('submit', e => {
    e.preventDefault();
    const q = Number(document.getElementById('in-qty').value) || 0;
    it.totalIn = (Number(it.totalIn) || 0) + q;
    it.balance = (Number(it.balance) || 0) + q;
    it.updatedAt = todayDateStr();
    const note = document.getElementById('in-note').value.trim();
    addAudit('توريد للمخزن', `إضافة ${q} ${it.unit} إلى «${it.name}» ${note ? '(' + note + ')' : ''}`);
    saveState();
    closeModal();
    renderCurrentTab();
    showToast(`تم توريد ${q} ${it.unit} بنجاح`);
  });
}

function deleteInvItem(itemId) {
  const store = ensureInvStore();
  store.items = store.items.filter(x => x.id !== itemId);
  saveState();
  renderCurrentTab();
  showToast('تم حذف المادة من المخزن');
}

// =========================================================================
// Sub-Tab 2: سندات الصرف والتوزيع
// =========================================================================
function renderInvVouchersTab(el, store) {
  const q = invVoucherSearch.trim().toLowerCase();
  const filtered = store.vouchers.filter(v => {
    if (!q) return true;
    const itemNames = (v.lines || []).map(l => l.itemName).join(' ');
    return `${v.voucherNo} ${v.schoolName} ${v.receiverName} ${itemNames}`.toLowerCase().includes(q);
  });

  el.innerHTML = `
    <div class="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2">
      <input id="inv-vq" type="text" value="${escapeHtml(invVoucherSearch)}" placeholder="بحث برقم السند أو المدرسة أو المستلم أو المادة..."
        class="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
      <button onclick="openInvIssueVoucherModal()" class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold">+ إصدار سند صرف جديد</button>
    </div>

    <div class="space-y-3">
      ${filtered.length === 0 ? '<div class="glass-card rounded-2xl p-10 text-center text-slate-400 text-sm">لا توجد سندات صرف مسجلة بعد.</div>' : filtered.map(v => `
        <div class="glass-card rounded-2xl p-4 space-y-2.5">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <span class="px-2.5 py-0.5 rounded-full bg-[#0f2942] text-white text-[11px] font-mono font-bold">${escapeHtml(v.voucherNo)}</span>
                <span class="text-sm font-extrabold text-slate-900">${escapeHtml(v.schoolName)}</span>
                ${v.confirmed
                  ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">مؤكد الاستلام ✓ ${escapeHtml(v.confirmedAt || '')}</span>`
                  : `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">بانتظار تأكيد الاستلام</span>`}
              </div>
              <p class="text-[11px] text-slate-500 mt-1">التاريخ: <strong>${escapeHtml(v.date)}</strong> • المستلم: <strong>${escapeHtml(v.receiverName || 'إدارة المدرسة')}</strong> ${v.notes ? `• ${escapeHtml(v.notes)}` : ''}</p>
            </div>
            <div class="flex gap-1.5">
              <button onclick="printInvVoucherA4('${v.id}')" class="px-3 py-1.5 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-[11px] font-bold">طباعة وصل A4</button>
              <button onclick="deleteInvVoucher('${v.id}')" class="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold">حذف</button>
            </div>
          </div>
          <div class="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
            ${(v.lines || []).map(l => `<span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-[11px] font-bold">${escapeHtml(l.itemName)}: <strong class="text-teal-700">${l.qty}</strong> ${escapeHtml(l.unit || '')}</span>`).join('')}
          </div>
        </div>
      `).join('')}
    </div>
  `;

  document.getElementById('inv-vq')?.addEventListener('input', e => {
    invVoucherSearch = e.target.value;
    renderInvVouchersTab(el, store);
    const inp = document.getElementById('inv-vq');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });
}

function openInvIssueVoucherModal(prefillSchoolId = '', prefillNote = '', fromRequestId = '') {
  const store = ensureInvStore();
  if (!store.items.length) {
    showToast('أضف مواد إلى المخزن الرئيسي أولاً قبل الصرف', 'error');
    return;
  }
  const schools = state.schools || [];
  const divs = state.divisions || [];
  const optionsHtml = `
    <optgroup label="المدارس">${schools.map(s => `<option value="school:${s.id}" ${prefillSchoolId === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}</optgroup>
    <optgroup label="الشُعب والوحدات">${divs.map(d => `<option value="div:${d.id}">${escapeHtml(d.name)}</option>`).join('')}</optgroup>
  `;
  const itemOptions = store.items.map(it => `<option value="${it.id}">${escapeHtml(it.name)} (المتوفر: ${it.balance} ${escapeHtml(it.unit)})</option>`).join('');

  openModal('إصدار سند صرف وتجهيز رسمي', `
    <form id="inv-issue-form" class="space-y-3">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><label class="block text-xs font-bold text-slate-700 mb-1">الجهة المستلمة</label><select id="iv-target" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none">${optionsHtml}</select></div>
        <div><label class="block text-xs font-bold text-slate-700 mb-1">اسم المستلم المخوّل</label><input id="iv-recv" type="text" required placeholder="مثال: مدير المدرسة / الأستاذ علي" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" /></div>
      </div>
      <div class="space-y-2" id="iv-lines">
        <div class="flex items-center justify-between"><label class="text-xs font-bold text-slate-700">المواد المصروفة:</label><button type="button" id="iv-add-line" class="text-[11px] font-bold text-teal-700 hover:underline">+ إضافة سطر مادة</button></div>
        <div class="iv-line grid grid-cols-12 gap-2">
          <select class="iv-item col-span-8 px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white">${itemOptions}</select>
          <input type="number" min="1" value="1" required class="iv-qty col-span-3 px-2.5 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
          <button type="button" onclick="this.parentElement.remove()" class="col-span-1 rounded-xl bg-rose-50 text-rose-600 font-bold text-xs">×</button>
        </div>
      </div>
      <div><label class="block text-xs font-bold text-slate-700 mb-1">ملاحظات</label><input id="iv-notes" type="text" value="${escapeHtml(prefillNote)}" placeholder="مثال: توزيع الوجبة الأولى للعام الدراسي" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" /></div>
      <button type="submit" class="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold">اعتماد الصرف وخصم الكميات تلقائياً</button>
    </form>
  `);

  document.getElementById('iv-add-line').addEventListener('click', () => {
    const row = document.createElement('div');
    row.className = 'iv-line grid grid-cols-12 gap-2';
    row.innerHTML = `
      <select class="iv-item col-span-8 px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white">${itemOptions}</select>
      <input type="number" min="1" value="1" required class="iv-qty col-span-3 px-2.5 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
      <button type="button" onclick="this.parentElement.remove()" class="col-span-1 rounded-xl bg-rose-50 text-rose-600 font-bold text-xs">×</button>
    `;
    document.getElementById('iv-lines').appendChild(row);
  });

  document.getElementById('inv-issue-form').addEventListener('submit', e => {
    e.preventDefault();
    const rows = Array.from(document.querySelectorAll('#iv-lines .iv-line'));
    if (!rows.length) { showToast('أضف مادة واحدة على الأقل', 'error'); return; }
    const lines = [];
    for (const r of rows) {
      const itId = r.querySelector('.iv-item').value;
      const qty = Number(r.querySelector('.iv-qty').value) || 0;
      const it = store.items.find(x => x.id === itId);
      if (!it || qty <= 0) continue;
      if (qty > (Number(it.balance) || 0)) {
        showToast(`الرصيد لا يكفي للمادة «${it.name}» (المتوفر: ${it.balance})`, 'error');
        return;
      }
      lines.push({ itemId: it.id, itemName: it.name, unit: it.unit, qty });
    }
    if (!lines.length) { showToast('لم يتم تحديد مواد صالحة للصرف', 'error'); return; }

    // Deduct stock
    lines.forEach(l => {
      const it = store.items.find(x => x.id === l.itemId);
      if (it) {
        it.balance = Math.max(0, (Number(it.balance) || 0) - l.qty);
        it.totalOut = (Number(it.totalOut) || 0) + l.qty;
        it.updatedAt = todayDateStr();
      }
    });

    const tgtVal = document.getElementById('iv-target').value;
    const [tKind, tId] = tgtVal.split(':');
    const tObj = tKind === 'school'
      ? (state.schools || []).find(s => s.id === tId)
      : (state.divisions || []).find(d => d.id === tId);

    const voucher = {
      id: 'vch_' + Date.now(),
      voucherNo: invNextVoucherNo(),
      targetKind: tKind,
      schoolId: tId,
      schoolName: tObj ? tObj.name : tId,
      receiverName: document.getElementById('iv-recv').value.trim(),
      notes: document.getElementById('iv-notes').value.trim(),
      date: todayDateStr(),
      lines,
      confirmed: false,
      confirmedAt: ''
    };
    store.vouchers.unshift(voucher);

    if (fromRequestId) {
      const req = store.requests.find(x => x.id === fromRequestId);
      if (req) { req.status = 'تمت الموافقة والصرف'; req.voucherNo = voucher.voucherNo; }
    }

    addAudit('صرف تجهيزات', `سند ${voucher.voucherNo} إلى ${voucher.schoolName} (${lines.length} مادة)`);
    saveState();
    closeModal();
    invSubTab = 'vouchers';
    renderCurrentTab();
    showToast(`تم إصدار سند الصرف ${voucher.voucherNo} بنجاح`);
  });
}

function deleteInvVoucher(vId, _confirmed = false) {
  const store = ensureInvStore();
  const v = store.vouchers.find(x => x.id === vId);
  if (!v) return;
  if (typeof appConfirm === 'function' && !_confirmed) {
    appConfirm(`هل تريد حذف السند ${v.voucherNo} وإرجاع الكميات إلى رصيد المخزن؟`, () => deleteInvVoucher(vId, true), 'إلغاء سند صرف');
    return;
  }
  (v.lines || []).forEach(l => {
    const it = store.items.find(x => x.id === l.itemId);
    if (it) {
      it.balance = (Number(it.balance) || 0) + (Number(l.qty) || 0);
      it.totalOut = Math.max(0, (Number(it.totalOut) || 0) - (Number(l.qty) || 0));
    }
  });
  store.vouchers = store.vouchers.filter(x => x.id !== vId);
  addAudit('حذف سند صرف', `إلغاء ${v.voucherNo} وإرجاع الكميات للمخزن`);
  saveState();
  renderCurrentTab();
  showToast('تم حذف السند وإرجاع الكميات للمخزن');
}

function printInvVoucherA4(vId) {
  const store = ensureInvStore();
  const v = store.vouchers.find(x => x.id === vId);
  if (!v) return;
  const signerName = (state.settings && state.settings.signerName) || 'جمال ناصر حسين';
  const rowsHtml = (v.lines || []).map((l, i) => `
    <tr>
      <td>${i + 1}</td>
      <td style="text-align:right;font-weight:700">${escapeHtml(l.itemName)}</td>
      <td>${escapeHtml(l.unit || 'قطعة')}</td>
      <td style="font-weight:900;font-size:13px">${l.qty}</td>
      <td></td>
    </tr>
  `).join('');

  const w = window.open('', '_blank', 'width=900,height=740');
  if (!w) { showToast('يرجى السماح بفتح النوافذ المنبثقة للطباعة', 'error'); return; }
  w.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>سند صرف ${escapeHtml(v.voucherNo)}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm 14mm; }
    body { font-family: 'Cairo', 'Amiri', Tahoma, Arial, sans-serif; color: #0f172a; margin: 0; background: #f1f5f9; }
    .paper { background: #fff; max-width: 210mm; min-height: 297mm; margin: 0 auto; padding: 14mm 16mm; box-sizing: border-box; position: relative; }
    .watermark { position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 320px; opacity: 0.05; pointer-events: none; z-index: 0; }
    .content { position: relative; z-index: 1; }
    .hdr { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 10px; border-bottom: 2px solid #0f2942; padding-bottom: 10px; }
    .hdr-r { text-align: right; font-weight: 800; font-size: 13px; line-height: 1.5; }
    .hdr-c img { height: 76px; display: block; margin: 0 auto; }
    .hdr-l { text-align: right; justify-self: end; font-weight: 800; font-size: 12px; line-height: 1.55; }
    .diamond { text-align: center; margin: 10px 0 12px; font-size: 11px; color: #0f2942; letter-spacing: 3px; }
    .title { text-align: center; font-size: 19px; font-weight: 900; color: #0f2942; margin: 6px 0 14px; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 14px; font-size: 12.5px; margin-bottom: 16px; background: #f8fafc; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #64748b; padding: 8px 6px; text-align: center; }
    th { background: #0f2942; color: #fff; font-weight: 700; }
    .sigs { margin-top: 56px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; text-align: center; font-size: 12.5px; font-weight: 800; line-height: 2; }
    .no-print { text-align: center; margin: 12px 0; }
    @media print { body { background: #fff; } .no-print { display: none; } .paper { padding: 0; margin: 0; max-width: none; } }
  </style></head><body>
  <div class="no-print"><button onclick="window.print()" style="padding:10px 24px;background:#0f2942;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;font-size:14px;">طباعة سند الصرف A4</button></div>
  <div class="paper">
    <img class="watermark" src="./saladin_emblem.png" alt="" />
    <div class="content">
      <div class="hdr">
        <div class="hdr-r">جمهورية العراق<br>وزارة التربية</div>
        <div class="hdr-c"><img src="./iraq_eagle.png" alt="شعار العراق" /></div>
        <div class="hdr-l">المديرية العامة لتربية محافظة صلاح الدين<br>قسم تربية الحجاج — التجهيزات والمخازن<br>رقم السند: ${escapeHtml(v.voucherNo)}<br>التاريخ: ${escapeHtml(v.date)}</div>
      </div>
      <div class="diamond">◆ ──────────────────── ◆</div>
      <div class="title">وصل استلام وصرف تجهيزات مدرسية</div>
      <div class="meta">
        <div><strong>الجهة المستلمة:</strong> ${escapeHtml(v.schoolName)}</div>
        <div><strong>اسم المستلم:</strong> ${escapeHtml(v.receiverName || '—')}</div>
        <div><strong>حالة الاستلام الإلكتروني:</strong> ${v.confirmed ? 'تم تأكيد الاستلام ✓ (' + escapeHtml(v.confirmedAt) + ')' : 'بانتظار تأكيد المدرسة'}</div>
        <div><strong>ملاحظات:</strong> ${escapeHtml(v.notes || 'لا توجد')}</div>
      </div>
      <table>
        <thead><tr><th style="width:45px">ت</th><th>اسم المادة / التجهيز</th><th style="width:90px">الوحدة</th><th style="width:90px">الكمية</th><th style="width:140px">ملاحظات</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <p style="font-size:12px;margin-top:16px">تم تسليم المواد المذكورة أعلاه كاملةً وبحالة جيدة وتُعتبر عهدة رسمية على الجهة المستلمة اعتباراً من تاريخه.</p>
      <div class="sigs">
        <div>أمين المخزن / التجهيزات<br><br>التوقيع: ................</div>
        <div>المستلم المخوّل<br>${escapeHtml(v.receiverName || '')}<br>التوقيع: ................</div>
        <div>مدير قسم تربية الحجاج<br>${escapeHtml(signerName)}<br>التوقيع: ................</div>
      </div>
    </div>
  </div></body></html>`);
  w.document.close();
}

// =========================================================================
// Sub-Tab 3: طلبات المدارس
// =========================================================================
function renderInvRequestsTab(el, store) {
  const filtered = invReqFilter === 'all' ? store.requests : store.requests.filter(r => r.status === invReqFilter);
  el.innerHTML = `
    <div class="glass-card rounded-2xl p-4 flex flex-wrap gap-1.5 text-xs font-bold">
      ${['all', 'قيد الانتظار', 'تمت الموافقة والصرف', 'مرفوض'].map(st => `
        <button onclick="invReqFilter='${st}'; renderCurrentTab();" class="px-3 py-1.5 rounded-xl ${invReqFilter === st ? 'bg-[#0f2942] text-white' : 'bg-slate-100 text-slate-700'}">${st === 'all' ? 'الكل (' + store.requests.length + ')' : st}</button>
      `).join('')}
    </div>
    <div class="space-y-3">
      ${filtered.length === 0 ? '<div class="glass-card rounded-2xl p-10 text-center text-slate-400 text-sm">لا توجد طلبات تجهيز ضمن هذا التصنيف.</div>' : filtered.map(r => `
        <div class="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${r.status === 'تمت الموافقة والصرف' ? 'bg-emerald-100 text-emerald-700' : (r.status === 'مرفوض' ? 'bg-slate-200 text-slate-600' : 'bg-amber-100 text-amber-800')}">${escapeHtml(r.status)}</span>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${r.priority === 'عاجل' ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'}">${escapeHtml(r.priority || 'اعتيادي')}</span>
              <strong class="text-sm text-slate-900">${escapeHtml(r.schoolName)}</strong>
            </div>
            <p class="text-xs text-slate-700">المطلوب: <strong>${escapeHtml(r.itemName)}</strong> — الكمية: <strong>${r.qty}</strong> (${escapeHtml(r.category)}) ${r.reason ? `• ${escapeHtml(r.reason)}` : ''}</p>
            <p class="text-[10px] text-slate-400">${escapeHtml(r.date)} ${r.voucherNo ? `• تم الصرف بسند: ${escapeHtml(r.voucherNo)}` : ''}</p>
          </div>
          ${r.status === 'قيد الانتظار' ? `
            <div class="flex gap-1.5 text-xs font-bold">
              <button onclick="openInvIssueVoucherModal('${r.schoolId}', '${escapeHtml('صرف بناءً على طلب: ' + r.itemName + ' (' + r.qty + ')')}', '${r.id}')" class="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white">صرف مباشر</button>
              <button onclick="rejectInvRequest('${r.id}')" class="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700">رفض</button>
            </div>
          ` : ''}
        </div>
      `).join('')}
    </div>
  `;
}

function rejectInvRequest(reqId) {
  const store = ensureInvStore();
  const r = store.requests.find(x => x.id === reqId);
  if (!r) return;
  r.status = 'مرفوض';
  addAudit('رفض طلب تجهيز', `${r.schoolName} — ${r.itemName}`);
  saveState();
  renderCurrentTab();
  showToast('تم رفض الطلب');
}

// =========================================================================
// Sub-Tab 4: التقارير والجرد وتصدير CSV
// =========================================================================
function renderInvReportsTab(el, store) {
  const lowItems = store.items.filter(it => (Number(it.balance) || 0) <= (Number(it.minAlert) || 0));
  const bySchool = {};
  store.vouchers.forEach(v => {
    if (!bySchool[v.schoolName]) bySchool[v.schoolName] = { vouchers: 0, qty: 0 };
    bySchool[v.schoolName].vouchers += 1;
    bySchool[v.schoolName].qty += (v.lines || []).reduce((a, l) => a + (Number(l.qty) || 0), 0);
  });
  const schoolRows = Object.entries(bySchool).sort((a, b) => b[1].qty - a[1].qty);

  el.innerHTML = `
    <div class="glass-card rounded-2xl p-4 flex flex-wrap gap-2 justify-between items-center">
      <div class="text-xs font-extrabold text-slate-800">تصدير تقارير المخزن والتجهيزات الرسمية (Excel / CSV):</div>
      <div class="flex flex-wrap gap-2">
        <button onclick="exportInvStockCSV()" class="px-3.5 py-2 rounded-xl bg-[#0f2942] text-white text-xs font-bold">تصدير جرد المخزن CSV</button>
        <button onclick="exportInvVouchersCSV()" class="px-3.5 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold">تصدير سجل الصرف والتوزيع CSV</button>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div class="glass-card rounded-2xl p-5 space-y-2 text-xs">
        <h3 class="text-sm font-extrabold text-rose-700 border-b border-slate-100 pb-2">مواد تحتاج تعزيز رصيد (${lowItems.length})</h3>
        ${lowItems.length === 0 ? '<p class="text-emerald-700 font-bold">جميع المواد فوق الحد الأدنى للتنبيه.</p>' : lowItems.map(it => `<div class="flex justify-between py-1 border-b border-slate-50"><span><strong>${escapeHtml(it.name)}</strong> (${escapeHtml(it.category)})</span><span class="text-rose-600 font-black">متوفر: ${it.balance} / الحد: ${it.minAlert}</span></div>`).join('')}
      </div>
      <div class="glass-card rounded-2xl p-5 space-y-2 text-xs">
        <h3 class="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-2">ملخص الاستلام حسب المدرسة / الجهة</h3>
        ${schoolRows.length === 0 ? '<p class="text-slate-400">لا توجد عمليات صرف بعد.</p>' : schoolRows.map(([name, info]) => `<div class="flex justify-between py-1 border-b border-slate-50"><strong>${escapeHtml(name)}</strong><span class="text-slate-600">${info.vouchers} سند • <strong class="text-teal-700">${info.qty}</strong> وحدة مصروفة</span></div>`).join('')}
      </div>
    </div>
  `;
}

function exportInvStockCSV() {
  const store = ensureInvStore();
  invDownloadCSV('جرد_مخزن_تربية_الحجاج.csv',
    ['المادة', 'التصنيف', 'الوحدة', 'الوارد الكلي', 'المصروف', 'الرصيد المتوفر', 'حد التنبيه', 'ملاحظات'],
    store.items.map(it => [it.name, it.category, it.unit, it.totalIn, it.totalOut, it.balance, it.minAlert, it.notes || ''])
  );
}

function exportInvVouchersCSV() {
  const store = ensureInvStore();
  const rows = [];
  store.vouchers.forEach(v => {
    (v.lines || []).forEach(l => {
      rows.push([v.voucherNo, v.date, v.schoolName, v.receiverName, l.itemName, l.unit, l.qty, v.confirmed ? 'نعم' : 'لا', v.confirmedAt || '']);
    });
  });
  invDownloadCSV('سجل_صرف_التجهيزات_الحجاج.csv',
    ['رقم السند', 'التاريخ', 'الجهة المستلمة', 'اسم المستلم', 'المادة', 'الوحدة', 'الكمية', 'تم تأكيد الاستلام', 'تاريخ التأكيد'],
    rows
  );
}

// =========================================================================
// School Portal View (طلبات تجهيز + تأكيد استلام سندات الصرف)
// =========================================================================
function renderInvSchoolView(container, store) {
  const myVouchers = store.vouchers.filter(v => v.schoolId === currentUser.entityId || v.schoolName === currentUser.name);
  const myReqs = store.requests.filter(r => r.schoolId === currentUser.entityId || r.schoolName === currentUser.name);

  container.innerHTML = `
    <div class="glass-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 class="text-sm font-extrabold text-slate-900">تجهيزات ومستلزمات ${escapeHtml(currentUser.name)}</h3>
        <p class="text-[11px] text-slate-500">ارفع احتياجات المدرسة من الكتب والرحلات والقرطاسية، وأكّد استلام السندات الواردة من القسم</p>
      </div>
      <button onclick="openInvSchoolReqModal()" class="px-4 py-2 rounded-xl bg-[#0f2942] text-white text-xs font-bold">+ رفع طلب تجهيز جديد</button>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div class="glass-card rounded-2xl p-5 space-y-3">
        <h4 class="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-2">سندات الصرف الواردة إلينا (${myVouchers.length})</h4>
        ${myVouchers.length === 0 ? '<p class="text-xs text-slate-400">لا توجد سندات صرف موجهة لمدرستكم حالياً.</p>' : myVouchers.map(v => `
          <div class="p-3 rounded-xl border border-slate-200 space-y-2 text-xs">
            <div class="flex justify-between items-center gap-2">
              <strong class="font-mono text-[#0f2942]">${escapeHtml(v.voucherNo)}</strong>
              <span class="text-[10px] text-slate-400">${escapeHtml(v.date)}</span>
            </div>
            <div class="flex flex-wrap gap-1">${(v.lines || []).map(l => `<span class="px-2 py-0.5 rounded bg-slate-100 font-bold">${escapeHtml(l.itemName)}: ${l.qty} ${escapeHtml(l.unit || '')}</span>`).join('')}</div>
            <div class="flex justify-between items-center pt-1">
              ${v.confirmed
                ? `<span class="text-emerald-700 font-bold">تم تأكيد الاستلام ✓ (${escapeHtml(v.confirmedAt)})</span>`
                : `<button onclick="confirmInvVoucherReceipt('${v.id}')" class="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold">تأكيد استلام المواد</button>`}
              <button onclick="printInvVoucherA4('${v.id}')" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold">طباعة الوصل</button>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="glass-card rounded-2xl p-5 space-y-3">
        <h4 class="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-2">طلباتنا المرفوعة للقسم (${myReqs.length})</h4>
        ${myReqs.length === 0 ? '<p class="text-xs text-slate-400">لم ترفعوا أي طلب تجهيز بعد.</p>' : myReqs.map(r => `
          <div class="p-3 rounded-xl border border-slate-200 flex justify-between items-center gap-2 text-xs">
            <div>
              <strong>${escapeHtml(r.itemName)}</strong> (الكمية: ${r.qty})
              <div class="text-[10px] text-slate-400">${escapeHtml(r.category)} • ${escapeHtml(r.date)}</div>
            </div>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${r.status === 'تمت الموافقة والصرف' ? 'bg-emerald-100 text-emerald-700' : (r.status === 'مرفوض' ? 'bg-slate-200 text-slate-600' : 'bg-amber-100 text-amber-800')}">${escapeHtml(r.status)}</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function openInvSchoolReqModal() {
  const store = ensureInvStore();
  openModal('رفع طلب تجهيز جديد لقسم تربية الحجاج', `
    <form id="inv-req-form" class="space-y-3">
      <div><label class="block text-xs font-bold text-slate-700 mb-1">التصنيف</label><select id="ir-cat" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">${INV_CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('')}</select></div>
      <div class="grid grid-cols-3 gap-2">
        <div class="col-span-2"><label class="block text-xs font-bold text-slate-700 mb-1">المادة المطلوبة</label><input id="ir-item" type="text" required placeholder="مثال: رحلات مزدوجة / سبورة بيضاء" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" /></div>
        <div><label class="block text-xs font-bold text-slate-700 mb-1">الكمية</label><input id="ir-qty" type="number" min="1" required value="1" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" /></div>
      </div>
      <div><label class="block text-xs font-bold text-slate-700 mb-1">الأولوية</label><select id="ir-prio" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"><option value="اعتيادي">اعتيادي</option><option value="عاجل">عاجل</option></select></div>
      <div><label class="block text-xs font-bold text-slate-700 mb-1">سبب الحاجة (اختياري)</label><input id="ir-reason" type="text" placeholder="مثال: زيادة أعداد الطلاب في الصف الأول" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" /></div>
      <button type="submit" class="w-full py-2.5 rounded-xl bg-[#0f2942] text-white text-xs font-bold">إرسال الطلب لوحدة التجهيزات</button>
    </form>
  `);
  document.getElementById('inv-req-form').addEventListener('submit', e => {
    e.preventDefault();
    const rec = {
      id: 'req_' + Date.now(),
      schoolId: currentUser.entityId,
      schoolName: currentUser.name,
      category: document.getElementById('ir-cat').value,
      itemName: document.getElementById('ir-item').value.trim(),
      qty: Number(document.getElementById('ir-qty').value) || 1,
      priority: document.getElementById('ir-prio').value,
      reason: document.getElementById('ir-reason').value.trim(),
      status: 'قيد الانتظار',
      date: todayDateStr()
    };
    store.requests.unshift(rec);
    addAudit('طلب تجهيز مدرسة', `${rec.schoolName} — ${rec.itemName} (${rec.qty})`);
    saveState();
    closeModal();
    renderCurrentTab();
    showToast('تم إرسال طلب التجهيز بنجاح');
  });
}

function confirmInvVoucherReceipt(vId) {
  const store = ensureInvStore();
  const v = store.vouchers.find(x => x.id === vId);
  if (!v) return;
  v.confirmed = true;
  v.confirmedAt = todayDateStr();
  addAudit('تأكيد استلام تجهيزات', `${currentUser.name} أكدت استلام السند ${v.voucherNo}`);
  saveState();
  renderCurrentTab();
  showToast('تم تأكيد استلام التجهيزات بنجاح');
}

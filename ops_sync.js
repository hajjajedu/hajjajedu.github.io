// ==================== MODULE: ops_sync.js (V9.0 — التحسينات المعمارية والأمنية) ====================
// 1. نافذة تأكيد موحدة بتصميم التطبيق بدل confirm() الافتراضي للمتصفح
// 2. القائمة الجانبية المجمّعة والقابلة للطي (4 أقسام مرتبة بدل 24 عنصر مبعثر)
// 3. دوال تشفير SHA-256 لكلمات المرور وإخفاء عرضها كنص مكشوف
// 4. مزامنة اختيارية للجداول المستقلة الجديدة في Supabase (مع رجوع آمن تلقائي لـ settings)

// ---------- 1. Custom Executive Confirm Modal ----------
let _v9ConfirmCallback = null;

function appConfirm(message, onOk, title = 'تأكيد الإجراء', okLabel = 'نعم، تأكيد', isDanger = true) {
  _v9ConfirmCallback = typeof onOk === 'function' ? onOk : null;
  const old = document.getElementById('v9-confirm-overlay');
  if (old) old.remove();

  const overlay = document.createElement('div');
  overlay.id = 'v9-confirm-overlay';
  overlay.className = 'fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4';
  overlay.innerHTML = `
    <div class="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden" dir="rtl" style="animation: v85FadeUp 0.18s ease-out">
      <div class="px-5 py-4 border-b border-slate-100 flex items-center gap-2.5">
        <div class="w-9 h-9 rounded-xl ${isDanger ? 'bg-rose-100 text-rose-700' : 'bg-teal-100 text-teal-700'} flex items-center justify-center shrink-0">
          <i data-lucide="${isDanger ? 'alert-triangle' : 'help-circle'}" class="w-5 h-5"></i>
        </div>
        <h3 class="text-sm font-extrabold text-slate-900">${escapeHtml(title)}</h3>
      </div>
      <div class="px-5 py-4 text-xs text-slate-700 leading-relaxed whitespace-pre-line">${escapeHtml(message)}</div>
      <div class="px-5 py-3 bg-slate-50 border-t border-slate-100 flex gap-2 justify-end">
        <button type="button" id="v9-cfm-cancel" class="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold">إلغاء</button>
        <button type="button" id="v9-cfm-ok" class="px-4 py-2 rounded-xl ${isDanger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#0f2942] hover:bg-[#1a3f63]'} text-white text-xs font-bold">${escapeHtml(okLabel)}</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  if (window.lucide) lucide.createIcons();

  const close = () => { overlay.remove(); _v9ConfirmCallback = null; };
  overlay.querySelector('#v9-cfm-cancel').addEventListener('click', close);
  overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
  overlay.querySelector('#v9-cfm-ok').addEventListener('click', () => {
    const fn = _v9ConfirmCallback;
    close();
    if (fn) fn();
  });
}

// ---------- 2. Grouped Collapsible Sidebar ----------
const V9_SIDEBAR_GROUPS = [
  {
    key: 'correspondence',
    label: 'المراسلات والأرشفة',
    icon: 'mail',
    ids: ['incoming', 'outgoing', 'ops_registry', 'tracker', 'v7_templates', 'requests']
  },
  {
    key: 'operations',
    label: 'المدارس والعمليات',
    icon: 'school',
    ids: ['ops_staffing', 'ops_maintenance', 'ops_leaves', 'ops_school_profile', 'ops_stats', 'v7_map', 'v7_visits']
  },
  {
    key: 'resources',
    label: 'التجهيزات والمصادر',
    icon: 'package',
    ids: ['ops_inventory', 'forms_library', 'admin_calendar', 'portals', 'ratibi']
  },
  {
    key: 'admin',
    label: 'الإدارة والرقابة',
    icon: 'shield',
    ids: ['divisions', 'schools', 'staff_accounts', 'permissions', 'audit', 'settings']
  }
];

let v9OpenGroups = { correspondence: true, operations: false, resources: false, admin: false };

function v9ToggleGroup(key) {
  v9OpenGroups[key] = !v9OpenGroups[key];
  if (typeof renderSidebar === 'function') renderSidebar();
}

function renderGroupedSidebarHtml(items, ratibiUrl) {
  const renderBtn = it => it.id === 'ratibi' ? `
    <a href="${escapeHtml(ratibiUrl)}" target="_blank" rel="noopener noreferrer" onclick="closeMobileSidebar()"
      class="nav-item w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] font-semibold transition text-slate-300 hover:bg-white/10 hover:text-white">
      <span class="flex items-center gap-2.5 truncate"><i data-lucide="${it.icon}" class="w-4 h-4 shrink-0"></i><span class="truncate">${it.label}</span></span>
    </a>` : `
    <button data-tab="${it.id}" class="nav-item w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] font-semibold transition ${activeTab === it.id ? 'active' : 'text-slate-300 hover:bg-white/10 hover:text-white'}">
      <span class="flex items-center gap-2.5 truncate"><i data-lucide="${it.icon}" class="w-4 h-4 shrink-0"></i><span class="truncate">${it.label}</span></span>
      ${it.badge ? `<span class="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-400 text-slate-950">${it.badge}</span>` : ''}
    </button>`;

  const byId = {};
  items.forEach(it => { byId[it.id] = it; });
  const used = new Set();

  let html = '';
  // Pin dashboard at the top
  if (byId['dashboard']) {
    html += `<div class="mb-2">${renderBtn(byId['dashboard'])}</div>`;
    used.add('dashboard');
  }

  V9_SIDEBAR_GROUPS.forEach(g => {
    const gItems = g.ids.map(id => byId[id]).filter(Boolean);
    if (!gItems.length) return;
    gItems.forEach(it => used.add(it.id));
    const hasActive = gItems.some(it => it.id === activeTab);
    if (hasActive) v9OpenGroups[g.key] = true;
    const isOpen = Boolean(v9OpenGroups[g.key]);
    const totalBadge = gItems.reduce((a, it) => a + (Number(it.badge) || 0), 0);

    html += `
      <div class="mb-1.5">
        <button type="button" onclick="v9ToggleGroup('${g.key}')"
          class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-[11px] font-extrabold tracking-wide ${hasActive ? 'text-teal-300 bg-white/5' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'} transition">
          <span class="flex items-center gap-2"><i data-lucide="${g.icon}" class="w-3.5 h-3.5 shrink-0"></i><span>${g.label}</span></span>
          <span class="flex items-center gap-1.5">
            ${(!isOpen && totalBadge) ? `<span class="px-1.5 py-0.5 text-[9px] rounded-full bg-amber-400 text-slate-950 font-black">${totalBadge}</span>` : ''}
            <i data-lucide="${isOpen ? 'chevron-down' : 'chevron-left'}" class="w-3.5 h-3.5"></i>
          </span>
        </button>
        <div class="${isOpen ? 'space-y-0.5 mt-1 pr-1.5 border-r border-white/10' : 'hidden'}">
          ${gItems.map(renderBtn).join('')}
        </div>
      </div>
    `;
  });

  // Any remaining ungrouped items
  const rest = items.filter(it => !used.has(it.id));
  if (rest.length) {
    html += `<div class="pt-1 border-t border-white/10 space-y-0.5">${rest.map(renderBtn).join('')}</div>`;
  }
  return html;
}

// ---------- 3. Password Hashing Helper (SHA-256) ----------
async function v9HashPassword(plain) {
  const s = String(plain || '');
  if (s.startsWith('sha256:')) return s;
  if (!window.crypto || !window.crypto.subtle) return s;
  try {
    const enc = new TextEncoder().encode('hajjaj-edu-v9::' + s);
    const buf = await window.crypto.subtle.digest('SHA-256', enc);
    const hex = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    return 'sha256:' + hex;
  } catch (e) {
    return s;
  }
}

// ---------- 4. Optional Dedicated Supabase Tables Sync ----------
let _v9OpsTablesAvailable = null;

async function v9CheckOpsTables() {
  if (_v9OpsTablesAvailable !== null) return _v9OpsTablesAvailable;
  if (typeof SUPABASE_URL === 'undefined' || !SUPABASE_URL || !SUPABASE_KEY) return false;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/ops_inventory?select=id&limit=1`, {
      headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY }
    });
    _v9OpsTablesAvailable = res.ok;
    return res.ok;
  } catch (e) {
    _v9OpsTablesAvailable = false;
    return false;
  }
}

async function v9SyncOpsTable(tableName, rows) {
  if (!Array.isArray(rows)) return false;
  const ok = await v9CheckOpsTables();
  if (!ok) return false;
  try {
    const payload = rows.map(r => ({
      id: String(r.id || r.schoolId || ('row_' + Date.now() + Math.random())),
      data: r,
      updated_at: new Date().toISOString()
    }));
    if (!payload.length) return true;
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${tableName}?on_conflict=id`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: 'Bearer ' + SUPABASE_KEY,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify(payload)
    });
    return res.ok;
  } catch (e) {
    return false;
  }
}

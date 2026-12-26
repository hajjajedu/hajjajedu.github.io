// ==================== MODULE: config.js ====================
const STORAGE_KEY = 'dept_gov_system_hajaj_v1';

    const PERM_DEFS = [
      { key: 'canEndorse', label: 'تهميش الكتب' },
      { key: 'canRedirect', label: 'إعادة الإحالة' },
      { key: 'canReturn', label: 'إرجاع للاستيفاء' },
      { key: 'canIssueLetters', label: 'تصدير كتب رسمية' },
      { key: 'canMarkOriginal', label: 'تأكيد وصول الأصل' },
      { key: 'canPublishCircular', label: 'نشر التعميمات' },
      { key: 'canViewSecret', label: 'الاطلاع على السري' },
      { key: 'canExportReports', label: 'تصدير التقارير' },
      { key: 'canManageEntities', label: 'إدارة المدارس والشُعب' },
      { key: 'canResetAudit', label: 'تصفير سجل الرقابة' }
    ];

    function defaultPermsForRole(role) {
      if (role === 'manager') {
        return { canEndorse: true, canRedirect: true, canReturn: true, canIssueLetters: true, canMarkOriginal: true, canPublishCircular: true, canViewSecret: true, canExportReports: true, canManageEntities: true, canResetAudit: true };
      }
      if (role === 'deputy') {
        return { canEndorse: false, canRedirect: true, canReturn: true, canIssueLetters: true, canMarkOriginal: true, canPublishCircular: true, canViewSecret: true, canExportReports: true, canManageEntities: false, canResetAudit: false };
      }
      if (role === 'clerk') {
        return { canEndorse: false, canRedirect: false, canReturn: false, canIssueLetters: false, canMarkOriginal: true, canPublishCircular: false, canViewSecret: false, canExportReports: true, canManageEntities: false, canResetAudit: false };
      }
      if (role === 'division') {
        return { canEndorse: false, canRedirect: false, canReturn: false, canIssueLetters: true, canMarkOriginal: false, canPublishCircular: true, canViewSecret: false, canExportReports: true, canManageEntities: false, canResetAudit: false };
      }
      if (role === 'teacher' || role === 'instructor' || role === 'staff') {
        return { canEndorse: false, canRedirect: false, canReturn: false, canIssueLetters: false, canMarkOriginal: false, canPublishCircular: false, canViewSecret: false, canExportReports: false, canManageEntities: false, canResetAudit: false };
      }
      return { canEndorse: false, canRedirect: false, canReturn: false, canIssueLetters: false, canMarkOriginal: false, canPublishCircular: false, canViewSecret: false, canExportReports: false, canManageEntities: false, canResetAudit: false };
    }

    function hasPerm(permKey) {
      if (!currentUser) return false;
      if (currentUser.role === 'manager') return true;
      if (permKey === 'canEndorse' && state.delegation && state.delegation.active && state.delegation.toUserId === currentUser.id) {
        return true;
      }
      const p = currentUser.permissions || defaultPermsForRole(currentUser.role);
      return Boolean(p[permKey]);
    }

    function canResetAuditLog() {
      if (!currentUser) return false;
      if (currentUser.role === 'manager') return true;
      if (hasPerm('canResetAudit')) return true;
      // Grant automatically to Audit Unit / Division («وحدة التدقيق» / «شعبة التدقيق»)
      const divObj = (state.divisions || []).find(d => d.id === currentUser.entityId);
      const checkText = [
        currentUser.name || '',
        currentUser.workplace || '',
        currentUser.jobTitle || '',
        divObj ? (divObj.name || '') : ''
      ].join(' ');
      if (/التدقيق|تدقيق/i.test(checkText) && currentUser.role === 'division') return true;
      return false;
    }

    function openResetAuditLogModal() {
      if (!canResetAuditLog()) {
        showToast('تصفير سجل الرقابة متاح فقط لمدير القسم ووحدة التدقيق', 'error');
        return;
      }
      const total = (state.auditLogs || []).length;
      openModal('تصفير سجل الرقابة والحوكمة', `
        <form id="reset-audit-form" class="space-y-4">
          <div class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 leading-6">
            أنت على وشك تصفير <strong>${total}</strong> سجل من سجل الرقابة. يُنصح بتصدير نسخة CSV احتياطية قبل المتابعة، وسيتم توثيق عملية التصفير نفسها تلقائياً كأول سجل جديد باسمك ووقتك.
          </div>
          <div>
            <button type="button" onclick="exportAuditCSV()" class="w-full py-2 rounded-xl bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 text-xs font-bold">تصدير نسخة CSV احتياطية من السجل أولاً</button>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">سبب التصفير (اختياري)</label>
            <input id="reset-audit-reason" type="text" placeholder="مثال: إغلاق الفترة الشهرية / التدقيق الدوري..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
          </div>
          <label class="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
            <input id="reset-audit-confirm" type="checkbox" required class="rounded border-slate-300" />
            <span>أؤكد رغبتي في تصفير سجل الرقابة الحالي.</span>
          </label>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold">إلغاء</button>
            <button type="submit" class="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold">تنفيذ التصفير الآن</button>
          </div>
        </form>
      `);
      document.getElementById('reset-audit-form').addEventListener('submit', async e => {
        e.preventDefault();
        const reason = document.getElementById('reset-audit-reason').value.trim();
        const detail = `تم تصفير سجل الرقابة (${total} سجل) بواسطة ${currentUser.name}${reason ? ' — السبب: ' + reason : ''}`;
        const freshEntry = {
          id: 'AUD-' + Date.now(),
          time: nowStr(),
          actor: currentUser.name,
          action: 'تصفير سجل الرقابة',
          detail
        };
        await sbDeleteAllAuditLogs();
        state.auditLogs = [freshEntry];
        if (typeof _cloudSnapshot === 'object' && _cloudSnapshot) {
          _cloudSnapshot.auditIds = {};
        }
        try { await sbInsertAudit([freshEntry]); } catch (_) {}
        saveState();
        closeModal();
        renderCurrentTab();
        showToast('تم تصفير سجل الرقابة محلياً وسحابياً وتوثيق العملية بنجاح');
      });
    }

    function isBuildingsUnitUser() {
      if (!currentUser || currentUser.role !== 'division') return false;
      const divObj = (state.divisions || []).find(d => d.id === currentUser.entityId);
      const checkText = [
        currentUser.name || '',
        currentUser.workplace || '',
        currentUser.jobTitle || '',
        divObj ? (divObj.name || '') : ''
      ].join(' ');
      return /الابنية|الأبنية|ابنية|أبنية/.test(checkText);
    }

    async function deleteSingleAuditLog(globalIdx, _confirmed = false) {
      if (!canResetAuditLog()) {
        showToast('حذف سجلات الرقابة متاح لمدير القسم ووحدة التدقيق فقط', 'error');
        return;
      }
      const entry = (state.auditLogs || [])[globalIdx];
      if (!entry) return;
      if (typeof appConfirm === 'function' && !arguments[1]) { appConfirm(`هل تريد حذف هذا السجل؟\n(${entry.action}) — ${entry.actor}`, () => deleteSingleAuditLog(globalIdx, true), 'حذف سجل رقابة'); return; }
      await sbDeleteSingleAuditLog(entry);
      state.auditLogs.splice(globalIdx, 1);
      saveState();
      renderCurrentTab();
      showToast('تم حذف السجل بنجاح');
    }

    function canViewLetter(l) {
      if (!currentUser) return false;
      if (l.priority === 'secret' && !hasPerm('canViewSecret') && l.fromEntityId !== currentUser.entityId && l.toEntityId !== currentUser.entityId) {
        return false;
      }
      return true;
    }

    function getSeedState() {
      return {
        settings: {
          ministryLine: 'وزارة التربية — المديرية العامة للتربية',
          departmentName: 'قسم تربية الحجاج',
          managerName: 'مدير القسم',
          nextOutgoingNo: 1,
          nextIncomingNo: 1,
          officialFooter: 'صادر إلكترونياً عبر نظام الحوكمة الإدارية الموحد',
          ratibiUrl: 'https://sd-ratiby.icc.edu.egov.iq'
        },
        delegation: {
          active: false,
          toUserId: '',
          toUserName: '',
          untilDate: '',
          reason: ''
        },
        quickStamps: [
          'للإجراء الأصولي لحين ورود الكتاب الرسمي',
          'للاطلاع والمتابعة وإبداء الرأي خلال 48 ساعة',
          'موافق مبدئياً ويُحفظ لحين استلام الأصل',
          'عاجل جداً — يُعرض على مدير القسم بعد التدقيق'
        ],
        divisions: [],
        schools: [],
        users: [
          {
            id: 'u_admin',
            username: 'admin',
            password: '1234',
            role: 'manager',
            roleLabel: 'مدير القسم (إشراف عام)',
            name: 'مدير القسم',
            entityId: 'dept',
            active: true,
            permissions: defaultPermsForRole('manager')
          }
        ],
        letters: [],
        circulars: [],
        messages: [],
        forms: [],
        calendarEvents: [],
        passwordResetRequests: [],
        auditLogs: []
      };
    }

    function loadState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          const seed = getSeedState();
          // Ensure forward-compatible keys
          if (!parsed.settings) parsed.settings = seed.settings;
          if (!parsed.quickStamps) parsed.quickStamps = seed.quickStamps;
          if (!parsed.divisions) parsed.divisions = seed.divisions;
          if (!parsed.delegation) parsed.delegation = seed.delegation;
          if (parsed.settings.nextOutgoingNo == null) parsed.settings.nextOutgoingNo = 1550;
          if (!parsed.settings.ratibiUrl) parsed.settings.ratibiUrl = 'https://sd-ratiby.icc.edu.egov.iq';
          if (!parsed.forms) parsed.forms = [];
          if (!parsed.calendarEvents) parsed.calendarEvents = [];
          if (!parsed.passwordResetRequests) parsed.passwordResetRequests = [];
          if (parsed.users) parsed.users.forEach(u => { if (!u.permissions) u.permissions = defaultPermsForRole(u.role); });
          return parsed;
        }
      } catch (e) {}
      return getSeedState();
    }

    function saveState(skipCloud = false) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (e) {
        if (e && (e.name === 'QuotaExceededError' || e.code === 22)) {
          showToast('تم حفظ البيانات في الجلسة الحالية فقط — حجم المرفقات تجاوز مساحة التخزين المؤقت للمتصفح', 'warning');
        }
      }
      if (!skipCloud && typeof scheduleCloudPush === 'function') {
        scheduleCloudPush();
        if (typeof v9ScheduleOpsTablesPush === 'function') v9ScheduleOpsTablesPush();
      }
    }

    let pendingUploadAttachments = [];
    let pendingOutgoingAttachments = [];
    let pendingChatAttachments = [];
    let pendingCircularAttachments = [];
    let activePortalSubTab = 'circulars';

    function removePendingChatAtt(idx) {
      pendingChatAttachments.splice(idx, 1);
      renderPendingChips(pendingChatAttachments, 'chat-file-previews', 'removePendingChatAtt');
    }

    function removePendingCircularAtt(idx) {
      pendingCircularAttachments.splice(idx, 1);
      renderPendingChips(pendingCircularAttachments, 'cir-file-previews', 'removePendingCircularAtt');
    }

    function openStandaloneImage(src, name) {
      openModal(`معاينة: ${name}`, `
        <div class="space-y-4">
          <div class="bg-slate-900 rounded-xl p-2 flex items-center justify-center max-h-[65vh] overflow-auto">
            <img src="${src}" alt="${escapeHtml(name)}" class="max-w-full max-h-[60vh] rounded-lg object-contain" />
          </div>
          <div class="flex justify-end gap-2">
            <a href="${src}" download="${escapeHtml(name)}" class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold">تحميل الصورة</a>
            ${(currentUser && currentUser.role === 'school' && l.direction === 'outgoing') ? `
            <button type="button" onclick="startReplyToLetter('${l.id}')" class="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold">رد رسمي على الكتاب</button>
          ` : ''}
          <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold">إغلاق</button>
          </div>
        </div>
      `);
    }

    function renderPortalAttachmentsList(atts, dark = false) {
      if (!atts || !atts.length) return '';
      return `<div class="flex flex-wrap gap-2 mt-2.5">
        ${atts.map(a => {
          const isImg = (a.type || '').startsWith('image/');
          const cardCls = dark
            ? 'bg-white/10 border-white/20 text-white hover:bg-white/20'
            : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50';
          return isImg
            ? `<button type="button" onclick="openStandaloneImage('${a.dataUrl}', '${escapeHtml(a.name)}')" class="flex items-center gap-2 p-1.5 rounded-xl border text-[11px] font-bold transition ${cardCls}">
                <img src="${a.dataUrl}" alt="${escapeHtml(a.name)}" class="w-8 h-8 rounded-lg object-cover shrink-0" />
                <span class="max-w-[140px] truncate">${escapeHtml(a.name)}</span>
              </button>`
            : `<a href="${a.dataUrl}" download="${escapeHtml(a.name)}" class="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition ${cardCls}">
                <i data-lucide="paperclip" class="w-3.5 h-3.5 shrink-0"></i>
                <span class="max-w-[150px] truncate">${escapeHtml(a.name)}</span>
                <span class="opacity-70 text-[10px]">(${escapeHtml(a.size)})</span>
              </a>`;
        }).join('')}
      </div>`;
    }

    function formatBytes(bytes) {
      if (!bytes || bytes < 1024) return `${bytes || 0} B`;
      if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
      return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    }

    async function uploadFileToSupabaseStorage(file) {
      if (typeof SUPABASE_URL === 'undefined' || !SUPABASE_URL || !SUPABASE_KEY) return null;
      const safeName = (file.name || 'file').replace(/[^a-zA-Z0-9._-]/g, '_');
      const objPath = `letters/${Date.now()}_${Math.floor(Math.random() * 10000)}_${safeName}`;
      try {
        const res = await fetch(`${SUPABASE_URL}/storage/v1/object/attachments/${objPath}`, {
          method: 'POST',
          headers: {
            'apikey': SUPABASE_KEY,
    'Content-Type': file.type || 'application/octet-stream',
            'x-upsert': 'true'
          },
          body: file
        });
        if (!res.ok) return null;
        return `${SUPABASE_URL}/storage/v1/object/public/attachments/${objPath}`;
      } catch (e) {
        return null;
      }
    }

    function compressImageFileForUpload(file, maxDim = 1400, quality = 0.72) {
      return new Promise(resolve => {
        if (!file || !(file.type || '').startsWith('image/')) { resolve(file); return; }
        const img = new Image();
        const url = URL.createObjectURL(file);
        img.onload = () => {
          URL.revokeObjectURL(url);
          let { width, height } = img;
          if (width <= maxDim && height <= maxDim && file.size < 350 * 1024) {
            resolve(file);
            return;
          }
          if (width > height && width > maxDim) {
            height = Math.round(height * (maxDim / width));
            width = maxDim;
          } else if (height > maxDim) {
            width = Math.round(width * (maxDim / height));
            height = maxDim;
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob(blob => {
            if (!blob || blob.size >= file.size) { resolve(file); return; }
            const newName = file.name.replace(/\.[^.]+$/, '') + '.jpg';
            resolve(new File([blob], newName, { type: 'image/jpeg' }));
          }, 'image/jpeg', quality);
        };
        img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
        img.src = url;
      });
    }

    function resolveSchoolEntityByName(rawText) {
      const q = String(rawText || '').trim().replace(/^إلى\s*\/\/?\s*/i, '').trim().toLowerCase();
      if (!q) return null;
      const schools = (state.schools || []).filter(s => s.active !== false);
      return schools.find(s => String(s.name || '').trim().toLowerCase() === q)
        || schools.find(s => q.includes(String(s.name || '').trim().toLowerCase()) && String(s.name || '').trim().length >= 4)
        || null;
    }

    function readFilesAsAttachments(fileList, targetArray, onDone) {
      const files = Array.from(fileList || []);
      if (!files.length) return;
      const MAX_SIZE = 10 * 1024 * 1024; // 10 MB when uploaded to Supabase Storage
      let remaining = files.length;
      const finishOne = () => { remaining--; if (remaining === 0) onDone(); };
      files.forEach(async file => {
        if (file.size > MAX_SIZE) {
          showToast(`تم تخطي ${file.name} لأنه يتجاوز 10 MB`, 'warning');
          finishOne();
          return;
        }
        file = await compressImageFileForUpload(file);
        const attId = 'ATT-' + Date.now() + '-' + Math.floor(Math.random() * 10000);
        // Try real cloud upload to Supabase Storage first
        const cloudUrl = await uploadFileToSupabaseStorage(file);
        if (cloudUrl) {
          targetArray.push({
            id: attId,
            name: file.name,
            type: file.type || 'application/octet-stream',
            size: formatBytes(file.size),
            sizeBytes: file.size,
            dataUrl: cloudUrl,
            isCloudUrl: true,
            uploadedAt: nowStr(),
            uploadedBy: currentUser ? currentUser.name : 'النظام'
          });
          finishOne();
          return;
        }
        // Fallback to local dataUrl preview (for files <= 2MB)
        if (file.size > 2 * 1024 * 1024) {
          showToast(`تعذّر رفع ${file.name} للسحابة وحجمه أكبر من 2 MB`, 'warning');
          finishOne();
          return;
        }
        const reader = new FileReader();
        reader.onload = ev => {
          targetArray.push({
            id: attId,
            name: file.name,
            type: file.type || 'application/octet-stream',
            size: formatBytes(file.size),
            sizeBytes: file.size,
            dataUrl: ev.target.result,
            uploadedAt: nowStr(),
            uploadedBy: currentUser ? currentUser.name : 'النظام'
          });
          finishOne();
        };
        reader.onerror = () => {
          showToast(`تعذّرت قراءة الملف ${file.name}`, 'error');
          finishOne();
        };
        reader.readAsDataURL(file);
      });
    }

    function renderPendingChips(list, containerId, removeFnName) {
      const el = document.getElementById(containerId);
      if (!el) return;
      if (!list.length) {
        el.innerHTML = '';
        return;
      }
      el.innerHTML = list.map((a, idx) => {
        const isImg = (a.type || '').startsWith('image/');
        return `
          <div class="flex items-center gap-2 p-2 rounded-xl border border-slate-200 bg-white text-xs">
            ${isImg
              ? `<img src="${a.dataUrl}" alt="${escapeHtml(a.name)}" class="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0" />`
              : `<div class="w-10 h-10 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0"><i data-lucide="file-text" class="w-5 h-5"></i></div>`}
            <div class="min-w-0 flex-1">
              <p class="font-bold text-slate-800 truncate">${escapeHtml(a.name)}</p>
              <p class="text-[10px] text-slate-400">${escapeHtml(a.size)}</p>
            </div>
            <button type="button" onclick="${removeFnName}(${idx})" class="p-1 rounded-lg text-rose-500 hover:bg-rose-50 shrink-0" title="إزالة"><i data-lucide="x" class="w-4 h-4"></i></button>
          </div>
        `;
      }).join('');
      if (window.lucide) lucide.createIcons();
    }

    function removePendingUpload(idx) {
      pendingUploadAttachments.splice(idx, 1);
      renderPendingChips(pendingUploadAttachments, 'up-file-previews', 'removePendingUpload');
    }

    function removePendingOutgoing(idx) {
      pendingOutgoingAttachments.splice(idx, 1);
      renderPendingChips(pendingOutgoingAttachments, 'out-file-previews', 'removePendingOutgoing');
    }

    function openImageLightbox(letterId, attId) {
      const l = state.letters.find(x => x.id === letterId);
      const att = l && (l.attachments || []).find(a => a.id === attId);
      if (!att || !att.dataUrl) return;
      openModal(`معاينة الصورة: ${att.name}`, `
        <div class="space-y-4">
          <div class="bg-slate-900 rounded-xl p-2 flex items-center justify-center max-h-[65vh] overflow-auto">
            <img src="${att.dataUrl}" alt="${escapeHtml(att.name)}" class="max-w-full max-h-[60vh] rounded-lg object-contain" />
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>الحجم: <strong>${escapeHtml(att.size)}</strong> • رفع بواسطة: <strong>${escapeHtml(att.uploadedBy || '—')}</strong></span>
            <div class="flex gap-2">
              <a href="${att.dataUrl}" download="${escapeHtml(att.name)}" class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold flex items-center gap-1.5">
                <i data-lucide="download" class="w-3.5 h-3.5"></i><span>تحميل الصورة</span>
              </a>
              <button type="button" onclick="openLetterDetail('${letterId}')" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold">رجوع للكتاب</button>
            </div>
          </div>
        </div>
      `);
    }

    function addAttachmentsToExistingLetter(letterId, fileList) {
      const l = state.letters.find(x => x.id === letterId);
      if (!l) return;
      if (!l.attachments) l.attachments = [];
      const temp = [];
      readFilesAsAttachments(fileList, temp, () => {
        if (!temp.length) return;
        l.attachments.push(...temp);
        l.attachmentName = `${l.attachments.length} مرفقات (${temp[0].name})`;
        l.attachmentSize = temp.length === 1 ? temp[0].size : 'متعدد';
        pushHistory(l, `إرفاق ${temp.length} ملف/صورة إضافية للكتاب`);
        addAudit('إرفاق ملفات وصور', `إضافة ${temp.length} مرفق إلى الكتاب ${l.bookNo}`);
        saveState();
        openLetterDetail(letterId);
        showToast(`تم إرفاق ${temp.length} ملف/صورة بنجاح`);
      });
    }

    let state = loadState();
    let currentUser = null;
    let activeTab = 'dashboard';
    let filterStatus = 'all';
    let filterDivision = 'all';
    let filterPriority = 'all';
    let searchQuery = '';
    let portalFilter = 'all';
    let chartInstances = [];

    function todayDateStr() {
      const d = new Date();
      const pad = n => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    }

    function nowStr() {
      const d = new Date();
      const pad = n => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }

    function escapeHtml(str) {
      return String(str ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[c]));
    }

    function addAudit(action, detail) {
      state.auditLogs.unshift({
        id: 'AUD-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        time: nowStr(),
        actor: currentUser ? currentUser.name : 'النظام',
        action,
        detail
      });
      if (state.auditLogs.length > 120) state.auditLogs.pop();
    }

    function pushHistory(letter, note) {
      if (!letter.history) letter.history = [];
      letter.history.push({
        time: nowStr(),
        actor: currentUser ? currentUser.name : 'النظام',
        note
      });
    }

    function showToast(message, type = 'success') {
      const colors = {
        success: 'bg-emerald-700 text-white border-emerald-600',
        info: 'bg-[#0f2942] text-white border-slate-700',
        warning: 'bg-amber-600 text-white border-amber-500',
        error: 'bg-rose-600 text-white border-rose-500'
      };
      const el = document.createElement('div');
      el.className = `toast-enter px-4 py-3 rounded-xl shadow-lg border text-sm font-semibold flex items-center gap-2 ${colors[type] || colors.info}`;
      el.innerHTML = `<i data-lucide="${type === 'error' ? 'alert-circle' : type === 'warning' ? 'alert-triangle' : 'check-circle-2'}" class="w-4 h-4 shrink-0"></i><span>${escapeHtml(message)}</span>`;
      document.getElementById('toast-container').appendChild(el);
      if (window.lucide) lucide.createIcons();
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.25s';
        setTimeout(() => el.remove(), 250);
      }, 3400);
    }

    function copyText(text) {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(() => showToast('تم النسخ إلى الحافظة')).catch(() => fallbackCopy(text));
      } else {
        fallbackCopy(text);
      }
    }

    function fallbackCopy(text) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast('تم النسخ إلى الحافظة');
      } catch (e) {
        showToast('تعذّر النسخ تلقائياً', 'warning');
      }
      ta.remove();
    }

    function exportCSV(filename, headers, rows) {
      const escapeCsv = val => `"${String(val ?? '').replace(/"/g, '""')}"`;
      const csv = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows.map(r => r.map(escapeCsv).join(','))].join('\r\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`تم تصدير الملف: ${filename}`);
    }

    function exportAllUsersCSV() {
      const roleMap = {
        manager: 'مدير القسم',
        deputy: 'معاون مدير القسم',
        clerk: 'موظف وارد وأرشيف',
        division: 'شعبة / وحدة',
        school: 'مدرسة',
        teacher: 'معلم',
        instructor: 'مدرس',
        staff: 'موظف'
      };
      const getEntityLabel = u => {
        if (u.workplace) return u.workplace;
        if (u.role === 'school') {
          const s = (state.schools || []).find(x => x.id === u.entityId);
          if (s) return s.name;
        }
        if (u.role === 'division') {
          const d = (state.divisions || []).find(x => x.id === u.entityId);
          if (d) return d.name;
        }
        return u.roleLabel || 'قسم تربية الحجاج';
      };
      const users = [...(state.users || [])].sort((a, b) => {
        const pDiff = (b.pendingApproval ? 1 : 0) - (a.pendingApproval ? 1 : 0);
        if (pDiff !== 0) return pDiff;
        return String(a.role || '').localeCompare(String(b.role || ''));
      });
      const headers = ['ت', 'الاسم الكامل', 'الفئة / الدور', 'اسم المستخدم (اليوزر)', 'الجهة / المدرسة / الشعبة', 'العنوان الوظيفي', 'رقم الهاتف', 'حالة الحساب', 'إجبار تغيير كلمة المرور'];
      const rows = users.map((u, idx) => [
        idx + 1,
        u.name || '',
        roleMap[u.role] || u.roleLabel || u.role || '',
        u.username || '',
        getEntityLabel(u),
        u.jobTitle || u.roleLabel || '',
        u.phone || '',
        u.pendingApproval ? 'بانتظار الموافقة' : (u.active === false ? 'معطّل' : 'مفعّل'),
        u.mustChangePassword ? 'نعم' : 'لا'
      ]);
      exportCSV(`hajjaj_edu_users_${todayDateStr()}.csv`, headers, rows);
      addAudit('تصدير قائمة المستخدمين', `تصدير قائمة اليوزرات والمسجلين (${users.length} حساب) بصيغة CSV`);
      saveState();
    }

    function openModal(title, htmlContent) {
      document.getElementById('modal-title').textContent = title;
      document.getElementById('modal-body').innerHTML = htmlContent;
      document.getElementById('modal-overlay').classList.remove('hidden');
      if (window.lucide) lucide.createIcons();
    }

    function closeModal() {
      document.getElementById('modal-overlay').classList.add('hidden');
      document.getElementById('modal-body').innerHTML = '';
    }

    function confirmAction(title, message, onConfirmLabel, onConfirmFn) {
      openModal(title, `
        <p class="text-sm text-slate-700 leading-7 mb-5">${escapeHtml(message)}</p>
        <div class="flex justify-end gap-2">
          <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold">إلغاء</button>
          <button type="button" id="confirm-yes-btn" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold">${escapeHtml(onConfirmLabel)}</button>
        </div>
      `);
      document.getElementById('confirm-yes-btn').addEventListener('click', () => {
        closeModal();
        onConfirmFn();
      });
    }

    function syncBranding() {
      const loginMin = document.getElementById('login-ministry-line');
      const sideMin = document.getElementById('sidebar-ministry-line');
      const loginDept = document.getElementById('login-dept-name');
      const sideDept = document.getElementById('sidebar-dept-title');
      if (loginMin) loginMin.textContent = state.settings.ministryLine;
      if (sideMin) sideMin.textContent = state.settings.ministryLine;
      if (loginDept) loginDept.textContent = state.settings.departmentName;
      if (sideDept) sideDept.textContent = state.settings.departmentName;
      document.title = `${state.settings.departmentName} — نظام الحوكمة الإدارية`;
    }

    function getNotifications() {
      if (!currentUser) return [];
      const notifs = [];
      if (currentUser.role === 'manager' || currentUser.role === 'deputy' || currentUser.role === 'clerk') {
        state.letters.filter(l => l.direction === 'incoming' && l.status === 'pending_endorsement').forEach(l => {
          notifs.push({ title: `بانتظار التهميش: كتاب ${l.bookNo}`, desc: `${l.fromName} — ${l.subject}`, type: 'warning', letterId: l.id });
        });
        state.letters.filter(l => l.direction === 'incoming' && l.status === 'completed_by_division').forEach(l => {
          notifs.push({ title: `مُنجز من الشعبة: كتاب ${l.bookNo}`, desc: `${l.toName} رفعت الموقف النهائي`, type: 'success', letterId: l.id });
        });
      } else if (currentUser.role === 'division') {
        state.letters.filter(l => l.direction === 'incoming' && letterMatchesEntity(l, currentUser.entityId) && ['endorsed_waiting_original', 'in_progress'].includes(l.status)).forEach(l => {
          notifs.push({ title: `مهمة محالة: كتاب ${l.bookNo}`, desc: l.subject, type: 'info', letterId: l.id });
        });
      } else if (currentUser.role === 'school') {
        state.letters.filter(l => l.direction === 'outgoing' && letterMatchesEntity(l, currentUser.entityId) && !l.schoolAcknowledged).forEach(l => {
          notifs.push({ title: `كتاب رسمي جديد: صادر ${l.bookNo}`, desc: l.subject, type: 'info', letterId: l.id });
        });
        state.letters.filter(l => l.direction === 'incoming' && l.fromEntityId === currentUser.entityId && l.status === 'returned').forEach(l => {
          notifs.push({ title: `كتاب مُرجَع للاستيفاء: ${l.bookNo}`, desc: l.returnReason || 'يرجى استكمال النواقص', type: 'error', letterId: l.id });
        });
      }
      return notifs;
    }

    function updateNotifBadges() {
      const count = getNotifications().length;
      const dBadge = document.getElementById('desktop-notif-badge');
      const mBadge = document.getElementById('mobile-notif-badge');
      if (count > 0) {
        dBadge.textContent = count;
        mBadge.textContent = count;
        dBadge.classList.remove('hidden');
        mBadge.classList.remove('hidden');
      } else {
        dBadge.classList.add('hidden');
        mBadge.classList.add('hidden');
      }
    }

    function openNotificationsModal() {
      const notifs = getNotifications();
      openModal('التنبيهات والإشعارات الإدارية', `
        ${notifs.length === 0 ? `
          <div class="text-center py-8 text-slate-400">
            <i data-lucide="bell-off" class="w-8 h-8 mx-auto mb-2"></i>
            <p class="text-sm">لا توجد تنبيهات معلقة حالياً.</p>
          </div>
        ` : `
          <div class="space-y-2.5">
            ${notifs.map(n => `
              <button type="button" onclick="closeModal(); openLetterDetail('${n.letterId}')" class="w-full text-right p-3.5 rounded-xl border transition flex items-start justify-between gap-3 ${n.type === 'error' ? 'border-rose-200 bg-rose-50 hover:bg-rose-100/70' : n.type === 'warning' ? 'border-amber-200 bg-amber-50 hover:bg-amber-100/70' : n.type === 'success' ? 'border-emerald-200 bg-emerald-50 hover:bg-emerald-100/70' : 'border-sky-200 bg-sky-50 hover:bg-sky-100/70'}">
                <div>
                  <p class="text-xs font-extrabold text-slate-900">${escapeHtml(n.title)}</p>
                  <p class="text-xs text-slate-600 mt-0.5">${escapeHtml(n.desc)}</p>
                </div>
                <i data-lucide="chevron-left" class="w-4 h-4 text-slate-500 shrink-0 mt-1"></i>
              </button>
            `).join('')}
          </div>
        `}
      `);
    }


// ==================== MODULE: auth.js ====================
// === V6: Salted SHA-256 Password Hardening (Web Crypto API) ===
    const PW_HASH_PREFIX = 'v6sha256$';

    function isHashedPassword(val) {
      return typeof val === 'string' && val.startsWith(PW_HASH_PREFIX);
    }

    function _generateSalt(len = 12) {
      const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      const arr = new Uint8Array(len);
      if (window.crypto && window.crypto.getRandomValues) {
        window.crypto.getRandomValues(arr);
      } else {
        for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
      }
      return Array.from(arr, b => chars[b % chars.length]).join('');
    }

    async function hashPassword(plain, salt = null) {
      const raw = String(plain || '');
      if (!window.crypto || !window.crypto.subtle) return raw;
      const useSalt = salt || _generateSalt();
      const data = new TextEncoder().encode(useSalt + ':' + raw);
      const digest = await window.crypto.subtle.digest('SHA-256', data);
      const hex = Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
      return `${PW_HASH_PREFIX}${useSalt}$${hex}`;
    }

    async function verifyPassword(plain, stored) {
      const raw = String(plain || '');
      const target = String(stored || '');
      if (!isHashedPassword(target)) {
        return { ok: raw === target, legacyPlaintext: raw === target };
      }
      const parts = target.split('$');
      if (parts.length !== 3) return { ok: false, legacyPlaintext: false };
      const recomputed = await hashPassword(raw, parts[1]);
      return { ok: recomputed === target, legacyPlaintext: false };
    }

    function renderQuickLogins() {
      syncBranding();
    }

    async function attemptLogin(username, password) {
      const errEl = document.getElementById('login-error');
      const cleanName = String(username || '').trim().toLowerCase();
      const candidate = state.users.find(u => String(u.username || '').toLowerCase() === cleanName);
      if (!candidate) {
        errEl.textContent = 'اسم المستخدم أو كلمة المرور غير صحيحة.';
        errEl.classList.remove('hidden');
        return;
      }
      const check = await verifyPassword(password, candidate.password);
      if (!check.ok) {
        errEl.textContent = 'اسم المستخدم أو كلمة المرور غير صحيحة.';
        errEl.classList.remove('hidden');
        return;
      }
      // Transparently upgrade legacy plaintext password to salted SHA-256 hash on login
      if (check.legacyPlaintext && window.crypto && window.crypto.subtle) {
        candidate.password = await hashPassword(password);
        candidate.pwHardened = true;
        saveState();
      }
      const user = candidate;
      if (user.active === false) {
        errEl.textContent = user.pendingApproval ? 'حسابك مسجّل وبانتظار موافقة وتفعيل مدير القسم.' : 'هذا الحساب معطّل إدارياً حالياً. يرجى مراجعة إدارة القسم.';
        errEl.classList.remove('hidden');
        return;
      }
      errEl.classList.add('hidden');
      currentUser = user;
      activeTab = user.role === 'school' ? 'school_inbox' : (['teacher', 'instructor', 'staff'].includes(user.role) ? 'staff_home' : 'dashboard');
      filterStatus = 'all';
      filterDivision = 'all';
      filterPriority = 'all';
      searchQuery = '';
      document.getElementById('login-view').classList.add('hidden');
      document.getElementById('app-view').classList.remove('hidden');
      document.getElementById('sidebar-user-name').textContent = user.name;
      if (user.mustChangePassword) {
        setTimeout(() => openForcedPasswordChangeModal(), 350);
      }
      document.getElementById('mobile-user-name').textContent = user.name;
      document.getElementById('sidebar-user-role').textContent = user.roleLabel;
      syncBranding();
      renderSidebar();
      renderCurrentTab();
      updateNotifBadges();
      if (typeof v85UpdateBottomNav === 'function') v85UpdateBottomNav();
      if (typeof window.onAttendanceUserLogin === 'function') window.onAttendanceUserLogin(user);
      showToast(`أهلاً بك، ${user.name}`, 'info');
      if (user.role === 'manager' && !user.mustChangePassword) {
        setTimeout(() => maybePromptWeeklyBackup(), 600);
      }
    }

    function logout() {
      currentUser = null;
      document.getElementById('app-view').classList.add('hidden');
      document.getElementById('login-view').classList.remove('hidden');
      document.getElementById('login-password').value = '';
      renderQuickLogins();
      if (typeof v85UpdateBottomNav === 'function') v85UpdateBottomNav();
      if (window.lucide) lucide.createIcons();
    }

    // === V7.22: إظهار وإخفاء النوافذ للشُعب والوحدات ===
    const DIVISION_WINDOW_DEFS = [
      { id: 'dashboard', label: 'ملخص الشعبة / الوحدة', shortLabel: 'الملخص', icon: 'layout-dashboard', defaultOn: true },
      { id: 'incoming', label: 'بوابة الوارد والتهميش / الكتب المحالة', shortLabel: 'الوارد', icon: 'inbox', defaultOn: true },
      { id: 'outgoing', label: 'سجل الصادر وتصدير الكتب', shortLabel: 'الصادر', icon: 'send', defaultOn: true },
      { id: 'tracker', label: 'وين وصل كتابي؟', shortLabel: 'التتبع', icon: 'git-commit-horizontal', defaultOn: true },
      { id: 'requests', label: 'نماذج الطلبات الجاهزة', shortLabel: 'الطلبات', icon: 'file-signature', defaultOn: false },
      { id: 'forms_library', label: 'مركز الاستمارات والضوابط', shortLabel: 'الاستمارات', icon: 'folder-open', defaultOn: true },
      { id: 'admin_calendar', label: 'التقويم الإداري', shortLabel: 'التقويم', icon: 'calendar-days', defaultOn: true },
      { id: 'v7_templates', label: 'الأمر الإداري الذكي', shortLabel: 'الأمر الذكي', icon: 'wand-2', defaultOn: false },
      { id: 'v7_map', label: 'خريطة حالة المدارس', shortLabel: 'الخريطة', icon: 'map-pinned', defaultOn: false },
      { id: 'v7_visits', label: 'دفتر زيارات المشرفين', shortLabel: 'الزيارات', icon: 'clipboard-check', defaultOn: false },
      { id: 'portals', label: 'بوابات التواصل والتعميمات', shortLabel: 'التواصل', icon: 'messages-square', defaultOn: true },
      { id: 'divisions', label: 'بوابة الوحدات والشُعب واليوزرات', shortLabel: 'الوحدات', icon: 'building-2', defaultOn: false },
      { id: 'schools', label: 'بوابة المدارس واليوزرات', shortLabel: 'المدارس', icon: 'school', defaultOn: false },
      { id: 'staff_accounts', label: 'المعلمين والمدرسين والموظفين', shortLabel: 'الموظفين', icon: 'users', defaultOn: false },
      { id: 'audit', label: 'سجل الرقابة وتقييم الأداء', shortLabel: 'الرقابة', icon: 'history', defaultOn: false },
      { id: 'ops_staffing', label: 'ملاك المدارس والفائض والشاغر', shortLabel: 'الملاك', icon: 'users-round', defaultOn: false },
      { id: 'ops_maintenance', label: 'صيانة وأبنية المدارس', shortLabel: 'الصيانة', icon: 'wrench', defaultOn: false },
      { id: 'ops_leaves', label: 'إدارة الغيابات والإجازات', shortLabel: 'الإجازات', icon: 'calendar-off', defaultOn: false },
      { id: 'ops_school_profile', label: 'ملف المدرسة الشامل', shortLabel: 'ملف مدرسة', icon: 'building', defaultOn: false },
      { id: 'ops_stats', label: 'بوابة الإحصاءات والامتحانات', shortLabel: 'الإحصاءات', icon: 'bar-chart-3', defaultOn: false },
      { id: 'ops_inventory', label: 'تجهيزات ومخزن القسم', shortLabel: 'التجهيزات', icon: 'package', defaultOn: false },
      { id: 'ops_registry', label: 'وحدة الصادر والوارد والأرشفة', shortLabel: 'الأرشفة', icon: 'archive', defaultOn: false },
      { id: 'attendance', label: 'الحضور والغياب (وحدة المتابعة)', shortLabel: 'الحضور', icon: 'user-check', defaultOn: false },
      { id: 'checkin', label: 'تسجيل حضوري (QR)', shortLabel: 'حضوري', icon: 'scan-line', defaultOn: true }
    ];

    function getDefaultTabVisibleForDivision(tabId, entityId) {
      if (state.settings && state.settings.divisionGlobalTabs && typeof state.settings.divisionGlobalTabs[tabId] === 'boolean') {
        return state.settings.divisionGlobalTabs[tabId];
      }
      if (tabId === 'v7_map' || tabId === 'ops_maintenance') {
        const div = (state.divisions || []).find(d => d.id === entityId);
        if (div && /الابنية|الأبنية|ابنية|أبنية/.test(String(div.name || ''))) return true;
        if (!entityId && typeof isBuildingsUnitUser === 'function' && isBuildingsUnitUser()) return true;
        return false;
      }
      if (tabId === 'ops_registry') {
        const div = (state.divisions || []).find(d => d.id === entityId);
        if (div && /صادر|وارد|الصادر|الوارد|أرشفة|ارشفة|الأرشفة|قلم/.test(String(div.name || ''))) return true;
        if (!entityId && typeof isRegistryUnitUser === 'function' && isRegistryUnitUser()) return true;
        return false;
      }
      if (tabId === 'ops_inventory') {
        const div = (state.divisions || []).find(d => d.id === entityId);
        if (div && /تجهيز|التجهيز|مخزن|المخزن|مخازن/.test(String(div.name || ''))) return true;
        if (!entityId && typeof isSupplyUnitUser === 'function' && isSupplyUnitUser()) return true;
        return false;
      }
      if (tabId === 'attendance') {
        const div = (state.divisions || []).find(d => d.id === entityId);
        if (div && /متابعة/.test(String(div.name || ''))) return true;
        return false;
      }
      if (tabId === 'audit') {
        const div = (state.divisions || []).find(d => d.id === entityId);
        if (div && /التدقيق|تدقيق/.test(String(div.name || ''))) return true;
        if (!entityId && typeof canResetAuditLog === 'function' && canResetAuditLog()) return true;
        return false;
      }
      const def = DIVISION_WINDOW_DEFS.find(w => w.id === tabId);
      return def ? Boolean(def.defaultOn) : false;
    }

    function isTabVisibleForDivision(tabId, entityId) {
      const div = entityId ? (state.divisions || []).find(d => d.id === entityId) : null;
      if (div && div.tabVisibility && typeof div.tabVisibility[tabId] === 'boolean') {
        return div.tabVisibility[tabId];
      }
      return getDefaultTabVisibleForDivision(tabId, entityId);
    }

    function toggleDivisionGlobalTab(tabId, checked) {
      if (!state.settings.divisionGlobalTabs) state.settings.divisionGlobalTabs = {};
      state.settings.divisionGlobalTabs[tabId] = Boolean(checked);
      const def = DIVISION_WINDOW_DEFS.find(w => w.id === tabId);
      const label = def ? def.label : tabId;
      addAudit('تحديث نوافذ الشُعب والوحدات', `${checked ? 'إظهار' : 'إطفاء'} نافذة «${label}» افتراضياً لجميع الشُعب والوحدات`);
      saveState();
      showToast(`تم ${checked ? 'إظهار' : 'إطفاء'} نافذة ${label} افتراضياً`, 'info');
      renderPermissionsView(document.getElementById('main-content'));
      if (window.lucide) lucide.createIcons();
    }

    function toggleDivisionTab(divId, tabId, checked, refreshView = false) {
      const div = (state.divisions || []).find(d => d.id === divId);
      if (!div) return;
      if (!div.tabVisibility) div.tabVisibility = {};
      div.tabVisibility[tabId] = Boolean(checked);
      const def = DIVISION_WINDOW_DEFS.find(w => w.id === tabId);
      const label = def ? def.label : tabId;
      addAudit('تخصيص نوافذ وحدة/شعبة', `${checked ? 'إظهار' : 'إطفاء'} نافذة «${label}» لـ ${div.name}`);
      saveState();
      showToast(`${checked ? 'إظهار' : 'إطفاء'} «${def ? def.shortLabel : tabId}» لـ ${div.name}`, 'info');
      if (refreshView) renderCurrentTab();
    }

    function setDivisionTabsPreset(divId, mode) {
      const div = (state.divisions || []).find(d => d.id === divId);
      if (!div) return;
      if (mode === 'default') {
        delete div.tabVisibility;
        addAudit('إعادة تعيين نوافذ وحدة/شعبة', `إرجاع نوافذ ${div.name} إلى الوضع الافتراضي`);
        showToast(`تم إرجاع نوافذ ${div.name} للافتراضي`);
      } else {
        const val = mode === 'all';
        div.tabVisibility = {};
        DIVISION_WINDOW_DEFS.forEach(w => { div.tabVisibility[w.id] = val; });
        addAudit('تخصيص نوافذ وحدة/شعبة', `${val ? 'إظهار جميع النوافذ' : 'إطفاء جميع النوافذ'} لـ ${div.name}`);
        showToast(val ? `تم إظهار جميع النوافذ لـ ${div.name}` : `تم إطفاء جميع النوافذ لـ ${div.name}`);
      }
      saveState();
      openDivisionTabsModal(divId);
      if (activeTab === 'divisions') renderDivisionsCards();
    }

    // === V8.0: نوافذ المدارس والموظفين + تطبيق جماعي + تنبيهات الجهاز + تقرير الأداء الشهري A4 ===
    const SCHOOL_WINDOW_DEFS = [
      { id: 'school_inbox', label: 'وارد وصادر المدرسة', shortLabel: 'وارد/صادر', icon: 'mail-open', defaultOn: true },
      { id: 'requests', label: 'نماذج الطلبات الجاهزة', shortLabel: 'الطلبات', icon: 'file-signature', defaultOn: true },
      { id: 'school_upload', label: 'رفع كتاب رسمي للقسم', shortLabel: 'رفع كتاب', icon: 'upload-cloud', defaultOn: true },
      { id: 'tracker', label: 'وين وصل كتابي؟', shortLabel: 'التتبع', icon: 'git-commit-horizontal', defaultOn: true },
      { id: 'forms_library', label: 'مركز الاستمارات والضوابط', shortLabel: 'الاستمارات', icon: 'folder-open', defaultOn: true },
      { id: 'admin_calendar', label: 'التقويم الإداري', shortLabel: 'التقويم', icon: 'calendar-days', defaultOn: true },
      { id: 'portals', label: 'التعميمات والتواصل', shortLabel: 'التواصل', icon: 'messages-square', defaultOn: true },
      { id: 'ops_maintenance', label: 'بلاغات الصيانة والأعطال', shortLabel: 'الصيانة', icon: 'wrench', defaultOn: true },
      { id: 'ops_stats', label: 'إحصائية المدرسة', shortLabel: 'الإحصائية', icon: 'bar-chart-3', defaultOn: true },
      { id: 'ops_inventory', label: 'تجهيزات وطلبات المدرسة', shortLabel: 'التجهيزات', icon: 'package', defaultOn: true }
    ];

    const STAFF_WINDOW_DEFS = [
      { id: 'staff_home', label: 'ملفي الوظيفي ومعلوماتي', shortLabel: 'ملفي', icon: 'id-card', defaultOn: true },
      { id: 'requests', label: 'نماذج الطلبات الجاهزة', shortLabel: 'الطلبات', icon: 'file-signature', defaultOn: true },
      { id: 'school_upload', label: 'رفع طلب / كتاب للقسم', shortLabel: 'رفع طلب', icon: 'upload-cloud', defaultOn: true },
      { id: 'tracker', label: 'وين وصل كتابي؟', shortLabel: 'التتبع', icon: 'git-commit-horizontal', defaultOn: true },
      { id: 'forms_library', label: 'مركز الاستمارات والضوابط', shortLabel: 'الاستمارات', icon: 'folder-open', defaultOn: true },
      { id: 'admin_calendar', label: 'التقويم الإداري', shortLabel: 'التقويم', icon: 'calendar-days', defaultOn: true },
      { id: 'portals', label: 'التعميمات والتواصل', shortLabel: 'التواصل', icon: 'messages-square', defaultOn: true },
      { id: 'checkin', label: 'تسجيل حضوري (QR)', shortLabel: 'حضوري', icon: 'scan-line', defaultOn: true }
    ];

    function isTabVisibleForSchool(tabId) {
      if (state.settings && state.settings.schoolGlobalTabs && typeof state.settings.schoolGlobalTabs[tabId] === 'boolean') {
        return state.settings.schoolGlobalTabs[tabId];
      }
      const def = SCHOOL_WINDOW_DEFS.find(w => w.id === tabId);
      return def ? Boolean(def.defaultOn) : true;
    }

    function isTabVisibleForStaff(tabId) {
      if (state.settings && state.settings.staffGlobalTabs && typeof state.settings.staffGlobalTabs[tabId] === 'boolean') {
        return state.settings.staffGlobalTabs[tabId];
      }
      const def = STAFF_WINDOW_DEFS.find(w => w.id === tabId);
      return def ? Boolean(def.defaultOn) : true;
    }

    function toggleSchoolGlobalTab(tabId, checked) {
      if (!state.settings.schoolGlobalTabs) state.settings.schoolGlobalTabs = {};
      state.settings.schoolGlobalTabs[tabId] = Boolean(checked);
      const def = SCHOOL_WINDOW_DEFS.find(w => w.id === tabId);
      addAudit('تحديث نوافذ المدارس', `${checked ? 'إظهار' : 'إطفاء'} نافذة «${def ? def.label : tabId}» لإدارات المدارس`);
      saveState();
      showToast(`تم ${checked ? 'إظهار' : 'إطفاء'} «${def ? def.shortLabel : tabId}» للمدارس`, 'info');
      renderPermissionsView(document.getElementById('main-content'));
      if (window.lucide) lucide.createIcons();
    }

    function toggleStaffGlobalTab(tabId, checked) {
      if (!state.settings.staffGlobalTabs) state.settings.staffGlobalTabs = {};
      state.settings.staffGlobalTabs[tabId] = Boolean(checked);
      const def = STAFF_WINDOW_DEFS.find(w => w.id === tabId);
      addAudit('تحديث نوافذ الموظفين', `${checked ? 'إظهار' : 'إطفاء'} نافذة «${def ? def.label : tabId}» للمعلمين والمدرسين والموظفين`);
      saveState();
      showToast(`تم ${checked ? 'إظهار' : 'إطفاء'} «${def ? def.shortLabel : tabId}» للموظفين`, 'info');
      renderPermissionsView(document.getElementById('main-content'));
      if (window.lucide) lucide.createIcons();
    }

    function applyDivisionTabsToChildren(divId) {
      const parent = (state.divisions || []).find(d => d.id === divId);
      if (!parent) return;
      const children = (state.divisions || []).filter(d => d.parentDivisionId === divId);
      if (!children.length) {
        showToast('لا توجد وحدات فرعية تابعة لهذه الشعبة', 'info');
        return;
      }
      const snapshot = {};
      DIVISION_WINDOW_DEFS.forEach(w => {
        snapshot[w.id] = isTabVisibleForDivision(w.id, divId);
      });
      children.forEach(c => {
        c.tabVisibility = { ...snapshot };
      });
      addAudit('تطبيق نوافذ الشعبة على وحداتها', `تعميم إعدادات نوافذ «${parent.name}» على ${children.length} وحدة فرعية`);
      saveState();
      showToast(`تم تطبيق إعدادات النوافذ على ${children.length} وحدة تابعة بنجاح`);
      openDivisionTabsModal(divId);
    }

    // === تنبيهات سطح المكتب والجوال (Web Notifications API) ===
    async function enableBrowserNotifications() {
      if (!('Notification' in window)) {
        showToast('متصفحك الحالي لا يدعم إشعارات النظام', 'error');
        return;
      }
      try {
        const perm = await Notification.requestPermission();
        if (perm === 'granted') {
          state.settings.browserNotificationsEnabled = true;
          saveState();
          sendDeviceNotification('قسم تربية الحجاج', 'تم تفعيل التنبيهات الفورية للكتب الجديدة والتهميشات.', 'hj-notif-test');
          showToast('تم تفعيل تنبيهات الجهاز بنجاح');
          if (activeTab === 'settings') renderSettingsView(document.getElementById('main-content'));
        } else {
          showToast('تم رفض إذن التنبيهات من المتصفح', 'error');
        }
      } catch (e) {
        showToast('تعذر تفعيل التنبيهات حالياً', 'error');
      }
    }

    function sendDeviceNotification(title, body, tag = 'hj-letter') {
      try {
        if (!('Notification' in window) || Notification.permission !== 'granted') return;
        if (state.settings && state.settings.browserNotificationsEnabled === false) return;
        if (navigator.serviceWorker && navigator.serviceWorker.ready) {
          navigator.serviceWorker.ready.then(reg => {
            if (reg && reg.showNotification) {
              reg.showNotification(title, {
                body,
                icon: './icon-192.png',
                badge: './favicon.png',
                tag,
                dir: 'rtl',
                lang: 'ar'
              });
            } else {
              new Notification(title, { body, icon: './icon-192.png', tag });
            }
          }).catch(() => {});
        } else {
          new Notification(title, { body, icon: './icon-192.png', tag });
        }
      } catch (e) {}
    }

    function notifyOnNewCloudLetters(prevLetters, nextLetters) {
      if (!currentUser || !Array.isArray(prevLetters) || prevLetters.length === 0) return;
      const prevIds = new Set(prevLetters.map(l => l.id));
      const newOnes = (nextLetters || []).filter(l => l && l.id && !prevIds.has(l.id));
      if (!newOnes.length) return;
      const relevant = newOnes.filter(l => {
        if (currentUser.role === 'manager') return l.direction === 'incoming';
        if (currentUser.role === 'division') return letterMatchesEntity(l, currentUser.entityId);
        if (currentUser.role === 'school') return l.direction === 'outgoing' && (letterMatchesEntity(l, currentUser.entityId) || l.toEntityId === 'ALL' || l.toName === currentUser.name);
        return false;
      });
      if (!relevant.length) return;
      const top = relevant[0];
      const msg = relevant.length === 1
        ? `كتاب جديد (${top.bookNo || 'بدون عدد'}): ${top.subject || ''}`
        : `وصول ${relevant.length} كتب رسمية جديدة إلى بريدك`;
      sendDeviceNotification('قسم تربية الحجاج — بريد جديد', msg, 'hj-new-' + (top.id || Date.now()));
    }

    // === تقرير الأداء الشهري الرسمي (A4) ===
    function printMonthlyPerformanceReport(selectedMonth = '') {
      const now = new Date();
      const monthKey = selectedMonth || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const [yy, mm] = monthKey.split('-');
      const monthName = `${mm} / ${yy}`;
      const allLetters = (state.letters || []).filter(l => {
        const d = String(l.bookDate || l.createdAt || '').slice(0, 7);
        return !selectedMonth ? true : d === monthKey;
      });
      const doneStatuses = ['original_received', 'archived', 'done', 'completed'];
      const totalAll = allLetters.length;
      const doneAll = allLetters.filter(l => doneStatuses.includes(l.status)).length;
      const openAll = allLetters.filter(l => !doneStatuses.includes(l.status) && l.status !== 'returned').length;
      const overdueAll = allLetters.filter(l => {
        if (doneStatuses.includes(l.status)) return false;
        const t = new Date(l.bookDate || l.createdAt || 0).getTime();
        return t > 0 && ((Date.now() - t) / 86400000) > 5;
      }).length;
      const rateAll = totalAll ? Math.round((doneAll / totalAll) * 100) : 0;

      const divs = state.divisions || [];
      const rows = divs.map((d, idx) => {
        const assigned = allLetters.filter(l => l.toEntityId === d.id);
        const done = assigned.filter(l => doneStatuses.includes(l.status));
        const open = assigned.filter(l => !doneStatuses.includes(l.status) && l.status !== 'returned');
        const overdue = open.filter(l => {
          const t = new Date(l.bookDate || l.createdAt || 0).getTime();
          return t > 0 && ((Date.now() - t) / 86400000) > 5;
        });
        const rate = assigned.length ? Math.round((done.length / assigned.length) * 100) : 100;
        const avgDays = done.length
          ? (done.reduce((acc, l) => {
              const s = new Date(l.bookDate || l.createdAt || 0).getTime();
              const e = new Date(l.updatedAt || l.originalReceivedAt || Date.now()).getTime();
              return acc + Math.max(0, (e - s) / 86400000);
            }, 0) / done.length).toFixed(1)
          : '—';
        const kindLabel = getDivKind(d) === 'شعبة' ? 'شعبة' : (d.parentDivisionId ? 'وحدة فرعية' : 'وحدة مستقلة');
        return `
          <tr>
            <td>${idx + 1}</td>
            <td style="text-align:right;font-weight:700">${escapeHtml(d.name)} <span style="font-size:10px;color:#64748b">(${kindLabel})</span></td>
            <td>${escapeHtml(d.head || '—')}</td>
            <td>${assigned.length}</td>
            <td style="color:#0f766e;font-weight:700">${done.length}</td>
            <td>${open.length}</td>
            <td style="color:${overdue.length ? '#be123c' : '#334155'};font-weight:${overdue.length ? '700' : '400'}">${overdue.length}</td>
            <td style="font-weight:700">${assigned.length ? rate + '%' : '—'}</td>
            <td>${avgDays}</td>
          </tr>
        `;
      }).join('');

      const todayStr = todayDateStr();
      const signerName = (state.settings && state.settings.signerName) || 'جمال ناصر حسين';
      const w = window.open('', '_blank', 'width=960,height=780');
      if (!w) { showToast('يرجى السماح بفتح النوافذ المنبثقة للطباعة', 'error'); return; }
      w.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>تقرير الأداء الشهري - ${escapeHtml(monthName)}</title>
      <style>
        @page { size: A4 portrait; margin: 12mm 14mm; }
        body { font-family: 'Cairo', 'Amiri', Tahoma, Arial, sans-serif; color: #0f172a; margin: 0; background: #f1f5f9; }
        .paper { background: #fff; max-width: 210mm; min-height: 297mm; margin: 0 auto; padding: 14mm 16mm; box-sizing: border-box; position: relative; }
        .watermark { position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 320px; opacity: 0.05; pointer-events: none; z-index: 0; }
        .content { position: relative; z-index: 1; }
        .hdr { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 10px; border-bottom: 2px solid #0f2942; padding-bottom: 10px; }
        .hdr-r { text-align: right; font-weight: 800; font-size: 13px; line-height: 1.5; }
        .hdr-c img { height: 78px; display: block; margin: 0 auto; }
        .hdr-l { text-align: right; justify-self: end; font-weight: 800; font-size: 12.5px; line-height: 1.5; }
        .diamond { text-align: center; margin: 10px 0 14px; font-size: 11px; color: #0f2942; letter-spacing: 3px; }
        .title { text-align: center; font-size: 18px; font-weight: 900; color: #0f2942; margin: 8px 0 4px; }
        .sub { text-align: center; font-size: 12px; color: #475569; margin-bottom: 16px; }
        .kpis { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-bottom: 16px; }
        .kpi { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 6px; text-align: center; background: #f8fafc; }
        .kpi b { display: block; font-size: 20px; color: #0f2942; }
        .kpi span { font-size: 11px; color: #475569; font-weight: 700; }
        table { width: 100%; border-collapse: collapse; font-size: 11.5px; margin-top: 8px; }
        th, td { border: 1px solid #94a3b8; padding: 6px 5px; text-align: center; }
        th { background: #0f2942; color: #fff; font-weight: 700; }
        tr:nth-child(even) td { background: #f8fafc; }
        .sig { margin-top: 42px; display: flex; justify-content: flex-end; }
        .sig-box { text-align: center; width: 220px; font-size: 13px; font-weight: 800; line-height: 1.8; }
        .no-print { text-align: center; margin: 14px 0; }
        @media print { body { background: #fff; } .no-print { display: none; } .paper { padding: 0; margin: 0; max-width: none; } }
      </style></head><body>
      <div class="no-print"><button onclick="window.print()" style="padding:10px 24px;background:#0f2942;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;font-size:14px;">طباعة التقرير A4 / حفظ PDF</button></div>
      <div class="paper">
        <img class="watermark" src="./saladin_emblem.png" alt="" />
        <div class="content">
          <div class="hdr">
            <div class="hdr-r">جمهورية العراق<br>وزارة التربية</div>
            <div class="hdr-c"><img src="./iraq_eagle.png" alt="شعار العراق" /></div>
            <div class="hdr-l">المديرية العامة لتربية محافظة صلاح الدين<br>قسم تربية الحجاج<br>التاريخ: ${escapeHtml(todayStr)}</div>
          </div>
          <div class="diamond">◆ ──────────────────── ◆</div>
          <div class="title">تقرير الأداء الشهري وإنجاز الشُعب والوحدات</div>
          <div class="sub">النطاق: ${selectedMonth ? escapeHtml(monthName) : 'السجل الشامل حتى تاريخ ' + escapeHtml(todayStr)} • عدد الشُعب والوحدات: ${divs.length}</div>
          <div class="kpis">
            <div class="kpi"><b>${totalAll}</b><span>إجمالي الكتب</span></div>
            <div class="kpi"><b style="color:#0f766e">${doneAll}</b><span>منجزة</span></div>
            <div class="kpi"><b>${openAll}</b><span>قيد المتابعة</span></div>
            <div class="kpi"><b style="color:#be123c">${overdueAll}</b><span>متأخرة (+5 يوم)</span></div>
            <div class="kpi"><b>${rateAll}%</b><span>نسبة الإنجاز</span></div>
          </div>
          <table>
            <thead>
              <tr>
                <th>#</th><th>الشعبة / الوحدة</th><th>المسؤول</th><th>المحال</th><th>المنجز</th><th>المفتوح</th><th>المتأخر</th><th>نسبة الإنجاز</th><th>متوسط الأيام</th>
              </tr>
            </thead>
            <tbody>${rows || '<tr><td colspan="9">لا توجد شُعب أو وحدات مسجلة.</td></tr>'}</tbody>
          </table>
          <div class="sig">
            <div class="sig-box">${escapeHtml(signerName)}<br>مدير قسم تربية الحجاج<br><span style="font-size:11px;font-weight:400">${escapeHtml(todayStr)}</span></div>
          </div>
        </div>
      </div></body></html>`);
      w.document.close();
    }

    function openDivisionTabsModal(divId) {
      const div = (state.divisions || []).find(d => d.id === divId);
      if (!div) return;
      const hasCustom = div.tabVisibility && Object.keys(div.tabVisibility).length > 0;
      const rowsHtml = DIVISION_WINDOW_DEFS.map(w => {
        const isOn = isTabVisibleForDivision(w.id, divId);
        const isOverridden = div.tabVisibility && typeof div.tabVisibility[w.id] === 'boolean';
        return `
          <label class="flex items-center justify-between gap-3 p-2.5 rounded-xl border ${isOn ? 'border-teal-200 bg-teal-50/40' : 'border-slate-200 bg-slate-50/60'} cursor-pointer hover:border-teal-400 transition">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-8 h-8 rounded-lg ${isOn ? 'bg-teal-100 text-teal-700' : 'bg-slate-200 text-slate-500'} flex items-center justify-center shrink-0">
                <i data-lucide="${w.icon}" class="w-4 h-4"></i>
              </div>
              <div class="min-w-0">
                <div class="text-xs font-bold text-slate-900 truncate">${escapeHtml(w.label)}</div>
                <div class="text-[10px] ${isOverridden ? 'text-amber-700 font-bold' : 'text-slate-400'}">${isOverridden ? 'مخصص لهذه الجهة' : 'وفق الإعداد الافتراضي'}</div>
              </div>
            </div>
            <input type="checkbox" ${isOn ? 'checked' : ''} onchange="toggleDivisionTab('${divId}', '${w.id}', this.checked, false); openDivisionTabsModal('${divId}');"
              class="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500 cursor-pointer shrink-0" />
          </label>
        `;
      }).join('');

      openModal(`نوافذ ${escapeHtml(div.name)}`, `
        <div class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs">
            <span class="text-slate-600 font-semibold">${hasCustom ? 'توجد تخصيصات خاصة لهذه الجهة' : 'تعمل حالياً بالإعدادات الافتراضية للشُعب والوحدات'}</span>
            <div class="flex flex-wrap gap-1.5">
              <button type="button" onclick="setDivisionTabsPreset('${divId}', 'all')" class="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold">إظهار الكل</button>
              <button type="button" onclick="setDivisionTabsPreset('${divId}', 'none')" class="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold">إطفاء الكل</button>
              <button type="button" onclick="setDivisionTabsPreset('${divId}', 'default')" class="px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold">الافتراضي</button>
              ${(state.divisions || []).filter(x => x.parentDivisionId === divId).length > 0 ? `<button type="button" onclick="applyDivisionTabsToChildren('${divId}')" class="px-2.5 py-1 rounded-lg bg-[#0f2942] hover:bg-[#1a3f63] text-white font-bold">تطبيق على الوحدات التابعة (${(state.divisions || []).filter(x => x.parentDivisionId === divId).length})</button>` : ''}
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[55vh] overflow-y-auto pl-1">
            ${rowsHtml}
          </div>
          <p class="text-[11px] text-slate-500">يتم الحفظ الفوري والمزامنة مع السحابة. أي نافذة يتم إطفاؤها تختفي فوراً من القائمة الجانبية لحسابات هذه الجهة. نافذتا الصلاحيات والإعدادات تبقيان محصورة بمدير القسم فقط.</p>
          <button type="button" onclick="closeModal()" class="w-full py-2.5 rounded-xl bg-[#0f2942] text-white text-xs font-bold">تم</button>
        </div>
      `);
      if (window.lucide) lucide.createIcons();
    }

    function letterMatchesEntity(l, entityId) {
      if (!l || !entityId) return false;
      if (l.toEntityId === entityId) return true;
      if (Array.isArray(l.toEntityIds) && l.toEntityIds.includes(entityId)) return true;
      return false;
    }

    function getNavItems() {
      if (!currentUser) return [];
      const pendingCount = state.letters.filter(l => l.direction === 'incoming' && l.status === 'pending_endorsement').length;
      if (currentUser.role === 'manager') {
        return [
          { id: 'dashboard', label: 'لوحة الإشراف والحوكمة', icon: 'layout-dashboard' },
          { id: 'incoming', label: 'بوابة الوارد والتهميش', icon: 'inbox', badge: pendingCount },
          { id: 'outgoing', label: 'سجل الصادر وتصدير الكتب', icon: 'send' },
          { id: 'tracker', label: 'وين وصل كتابي؟', icon: 'git-commit-horizontal' },
          { id: 'requests', label: 'نماذج الطلبات الجاهزة', icon: 'file-signature' },
          { id: 'forms_library', label: 'مركز الاستمارات والضوابط', icon: 'folder-open' },
          { id: 'admin_calendar', label: 'التقويم الإداري', icon: 'calendar-days' },
          { id: 'v7_templates', label: 'الأمر الإداري الذكي', icon: 'wand-2' },
          { id: 'v7_map', label: 'خريطة حالة المدارس', icon: 'map-pinned' },
          { id: 'v7_visits', label: 'دفتر زيارات المشرفين', icon: 'clipboard-check' },
          { id: 'ops_staffing', label: 'ملاك المدارس والفائض والشاغر', icon: 'users-round' },
          { id: 'ops_maintenance', label: 'صيانة وأبنية المدارس', icon: 'wrench' },
          { id: 'ops_leaves', label: 'الغيابات والإجازات', icon: 'calendar-off' },
          { id: 'ops_school_profile', label: 'ملف المدرسة الشامل', icon: 'building' },
          { id: 'ops_stats', label: 'الإحصاءات والامتحانات', icon: 'bar-chart-3' },
          { id: 'ops_inventory', label: 'تجهيزات ومخزن القسم', icon: 'package' },
          { id: 'ops_registry', label: 'الصادر والوارد والأرشفة', icon: 'archive' },
          { id: 'attendance', label: 'الحضور والغياب', icon: 'user-check' },
          { id: 'portals', label: 'بوابات التواصل والتعميمات', icon: 'messages-square' },
          ...(hasPerm('canManageEntities') ? [{ id: 'divisions', label: 'بوابة الوحدات والشُعب واليوزرات', icon: 'building-2' }] : []),
          ...(hasPerm('canManageEntities') ? [{ id: 'schools', label: 'بوابة المدارس واليوزرات', icon: 'school' },
          { id: 'staff_accounts', label: 'المعلمين والمدرسين والموظفين', icon: 'users', badge: state.users.filter(u => u.pendingApproval).length + (state.passwordResetRequests || []).filter(r => r.status === 'pending').length }] : []),
          ...(currentUser.role === 'manager' ? [{ id: 'permissions', label: 'الصلاحيات والتفويض', icon: 'shield-alert' }] : []),
          { id: 'audit', label: 'سجل الرقابة وتقييم الأداء', icon: 'history' },
          ...(currentUser.role === 'manager' ? [{ id: 'settings', label: 'الإعدادات والنسخ الاحتياطي', icon: 'settings' }] : [])
        ];
      }
      if (currentUser.role === 'division') {
        const divOpen = state.letters.filter(l => l.direction === 'incoming' && letterMatchesEntity(l, currentUser.entityId) && ['endorsed_waiting_original', 'in_progress'].includes(l.status)).length;
        const staffPending = state.users.filter(u => u.pendingApproval).length + (state.passwordResetRequests || []).filter(r => r.status === 'pending').length;
        const divNavCatalog = [
          { id: 'dashboard', label: 'ملخص الشعبة / الوحدة', icon: 'layout-dashboard' },
          { id: 'incoming', label: 'الكتب المحالة إلينا', icon: 'inbox', badge: divOpen },
          { id: 'outgoing', label: 'كتب صادرة للمدارس', icon: 'send' },
          { id: 'tracker', label: 'وين وصل كتابي؟', icon: 'git-commit-horizontal' },
          { id: 'requests', label: 'نماذج الطلبات الجاهزة', icon: 'file-signature' },
          { id: 'forms_library', label: 'مركز الاستمارات والضوابط', icon: 'folder-open' },
          { id: 'admin_calendar', label: 'التقويم الإداري', icon: 'calendar-days' },
          { id: 'v7_templates', label: 'الأمر الإداري الذكي', icon: 'wand-2' },
          { id: 'v7_map', label: 'خريطة حالة المدارس', icon: 'map-pinned' },
          { id: 'v7_visits', label: 'دفتر زيارات المشرفين', icon: 'clipboard-check' },
          { id: 'portals', label: 'التنسيق الداخلي والتعميمات', icon: 'messages-square' },
          { id: 'divisions', label: 'بوابة الوحدات والشُعب واليوزرات', icon: 'building-2' },
          { id: 'schools', label: 'بوابة المدارس واليوزرات', icon: 'school' },
          { id: 'staff_accounts', label: 'المعلمين والمدرسين والموظفين', icon: 'users', badge: staffPending },
          { id: 'audit', label: 'سجل الرقابة وتقييم الأداء', icon: 'history' },
          { id: 'ops_staffing', label: 'ملاك المدارس والفائض والشاغر', icon: 'users-round' },
          { id: 'ops_maintenance', label: 'صيانة وأبنية المدارس', icon: 'wrench' },
          { id: 'ops_leaves', label: 'الغيابات والإجازات', icon: 'calendar-off' },
          { id: 'ops_school_profile', label: 'ملف المدرسة الشامل', icon: 'building' },
          { id: 'ops_stats', label: 'الإحصاءات والامتحانات', icon: 'bar-chart-3' },
          { id: 'ops_inventory', label: 'تجهيزات ومخزن القسم', icon: 'package' },
          { id: 'ops_registry', label: 'الصادر والوارد والأرشفة', icon: 'archive' },
          { id: 'attendance', label: 'الحضور والغياب', icon: 'user-check' },
          { id: 'checkin', label: 'تسجيل حضوري', icon: 'scan-line' }
        ];
        return divNavCatalog.filter(it => isTabVisibleForDivision(it.id, currentUser.entityId));
      }
      if (['teacher', 'instructor', 'staff'].includes(currentUser.role)) {
        const staffNavCatalog = [
          { id: 'staff_home', label: 'ملفي الوظيفي ومعلوماتي', icon: 'id-card' },
          { id: 'requests', label: 'نماذج الطلبات الجاهزة', icon: 'file-signature' },
          { id: 'school_upload', label: 'رفع طلب / كتاب للقسم', icon: 'upload-cloud' },
          { id: 'tracker', label: 'وين وصل كتابي؟', icon: 'git-commit-horizontal' },
          { id: 'forms_library', label: 'مركز الاستمارات والضوابط', icon: 'folder-open' },
          { id: 'admin_calendar', label: 'التقويم الإداري', icon: 'calendar-days' },
          { id: 'portals', label: 'التعميمات والتواصل', icon: 'messages-square' },
          ...((typeof isHqAttendanceUser === 'function' && isHqAttendanceUser(currentUser)) ? [{ id: 'checkin', label: 'تسجيل حضوري', icon: 'scan-line' }] : [])
        ];
        return staffNavCatalog.filter(it => isTabVisibleForStaff(it.id));
      }
      const unack = state.letters.filter(l => l.direction === 'outgoing' && (letterMatchesEntity(l, currentUser.entityId) || l.toEntityId === 'ALL' || (currentUser.name && l.toName === currentUser.name)) && !l.schoolAcknowledged).length;
      const returned = state.letters.filter(l => l.direction === 'incoming' && l.fromEntityId === currentUser.entityId && l.status === 'returned').length;
      const schoolNavCatalog = [
        { id: 'school_inbox', label: 'وارد وصادر المدرسة', icon: 'mail-open', badge: unack + returned },
        { id: 'requests', label: 'نماذج الطلبات الجاهزة', icon: 'file-signature' },
        { id: 'school_upload', label: 'رفع كتاب رسمي للقسم', icon: 'upload-cloud' },
        { id: 'ops_maintenance', label: 'بلاغات الصيانة والأعطال', icon: 'wrench' },
        { id: 'ops_stats', label: 'إحصائية المدرسة', icon: 'bar-chart-3' },
        { id: 'ops_inventory', label: 'تجهيزات وطلبات المدرسة', icon: 'package' },
        { id: 'tracker', label: 'وين وصل كتابي؟', icon: 'git-commit-horizontal' },
        { id: 'forms_library', label: 'مركز الاستمارات والضوابط', icon: 'folder-open' },
        { id: 'admin_calendar', label: 'التقويم الإداري', icon: 'calendar-days' },
        { id: 'portals', label: 'التعميمات والتواصل', icon: 'messages-square' }
      ];
      return schoolNavCatalog.filter(it => isTabVisibleForSchool(it.id));
    }

    function renderSidebar() {
      if (typeof v85UpdateBottomNav === 'function') v85UpdateBottomNav();
      const nav = document.getElementById('sidebar-nav');
      const items = getNavItems();
      if (!items.some(x => x.id === 'ratibi')) {
        items.push({ id: 'ratibi', label: 'منصة راتبي', icon: 'wallet' });
      }
      const _ratibiUrl = (state.settings.ratibiUrl || 'https://sd-ratiby.icc.edu.egov.iq').trim();
      if (items.length > 10 && typeof renderGroupedSidebarHtml === 'function') {
        nav.innerHTML = renderGroupedSidebarHtml(items, _ratibiUrl);
      } else nav.innerHTML = items.map(it => it.id === 'ratibi' ? `
        <a href="${escapeHtml(_ratibiUrl)}" target="_blank" rel="noopener noreferrer" onclick="closeMobileSidebar()"
          class="nav-item w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition text-slate-300 hover:bg-white/10 hover:text-white">
          <span class="flex items-center gap-2.5 truncate">
            <i data-lucide="${it.icon}" class="w-4 h-4 shrink-0"></i>
            <span class="truncate">${it.label}</span>
          </span>
        </a>
      ` : `
        <button data-tab="${it.id}" class="nav-item w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${activeTab === it.id ? 'active' : 'text-slate-300 hover:bg-white/10 hover:text-white'}">
          <span class="flex items-center gap-2.5 truncate">
            <i data-lucide="${it.icon}" class="w-4 h-4 shrink-0"></i>
            <span class="truncate">${it.label}</span>
          </span>
          ${it.badge ? `<span class="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-400 text-slate-950">${it.badge}</span>` : ''}
        </button>
      `).join('');
      nav.querySelectorAll('[data-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          activeTab = btn.getAttribute('data-tab');
          closeMobileSidebar();
          renderSidebar();
          renderCurrentTab();
        });
      });
      const resetBtn = document.getElementById('btn-reset-demo');
      if (resetBtn) {
        if (currentUser && currentUser.role === 'manager') resetBtn.classList.remove('hidden');
        else resetBtn.classList.add('hidden');
      }
      if (window.lucide) lucide.createIcons();
    }


// ==================== MODULE: views.js ====================
// === V6: Reusable Pagination State & Helper ===
    const V6_PAGE_SIZE = 20;
    let incomingPage = 1;
    let outgoingPage = 1;
    let auditPage = 1;

    function paginateList(list, page, pageSize = V6_PAGE_SIZE) {
      const total = list.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const safePage = Math.min(Math.max(1, page || 1), totalPages);
      const start = (safePage - 1) * pageSize;
      return {
        items: list.slice(start, start + pageSize),
        page: safePage,
        totalPages,
        total,
        start: total === 0 ? 0 : start + 1,
        end: Math.min(start + pageSize, total)
      };
    }

    function renderPagerHTML(meta, onChangeFnName) {
      if (meta.total <= V6_PAGE_SIZE && meta.page === 1) {
        return `<div class="v6-pager text-slate-500"><span>إجمالي السجلات: <strong>${meta.total}</strong></span></div>`;
      }
      return `
        <div class="v6-pager">
          <div class="text-slate-500">عرض <strong>${meta.start}–${meta.end}</strong> من أصل <strong>${meta.total}</strong> سجل</div>
          <div class="flex items-center gap-2">
            <button type="button" class="v6-pager-btn" ${meta.page <= 1 ? 'disabled' : ''} onclick="${onChangeFnName}(${meta.page - 1})">السابق</button>
            <span class="font-bold text-slate-700 px-1">صفحة ${meta.page} / ${meta.totalPages}</span>
            <button type="button" class="v6-pager-btn" ${meta.page >= meta.totalPages ? 'disabled' : ''} onclick="${onChangeFnName}(${meta.page + 1})">التالي</button>
          </div>
        </div>
      `;
    }

    function setIncomingPage(p) { incomingPage = p; renderIncomingRows(); }
    function setOutgoingPage(p) { outgoingPage = p; renderOutgoingView(document.getElementById('main-content')); if (window.lucide) lucide.createIcons(); }
    function setAuditPage(p) { auditPage = p; renderAuditView(document.getElementById('main-content')); if (window.lucide) lucide.createIcons(); }

    function destroyCharts() {
      chartInstances.forEach(c => { try { c.destroy(); } catch (e) {} });
      chartInstances = [];
    }

    function statusBadge(letter) {
      if (letter.direction === 'outgoing') {
        return letter.schoolAcknowledged
          ? '<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">مُستلم ومُطلع عليه</span>'
          : '<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800">صادر — بانتظار الاستلام</span>';
      }
      const map = {
        pending_endorsement: 'bg-amber-100 text-amber-800|بانتظار التهميش',
        endorsed_waiting_original: 'bg-teal-100 text-teal-800|مهمّش — بانتظار الأصل',
        in_progress: 'bg-sky-100 text-sky-800|قيد التنفيذ بالشعبة',
        completed_by_division: 'bg-indigo-100 text-indigo-800|مُنجز ومرفوع للمدير',
        returned: 'bg-rose-100 text-rose-800|مُرجَع للاستيفاء',
        original_received: 'bg-emerald-100 text-emerald-800|واصل رسمياً ومغلق',
        archived: 'bg-slate-200 text-slate-700|مؤرشف'
      };
      const [cls, label] = (map[letter.status] || 'bg-slate-100 text-slate-700|غير محدد').split('|');
      return `<span class="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold ${cls}">${label}</span>`;
    }

    function priorityBadge(p) {
      if (p === 'urgent') return '<span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-100 text-rose-700">عاجل</span>';
      if (p === 'secret') return '<span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-100 text-purple-700">سري</span>';
      return '<span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600">عادي</span>';
    }

    function isOverdue(l) {
      return l.direction === 'incoming' && l.dueDate && !['original_received', 'returned'].includes(l.status) && l.dueDate < todayDateStr();
    }

    function renderCurrentTab() {
      destroyCharts();
      if (typeof v85UpdateBottomNav === 'function') v85UpdateBottomNav();
      updateNotifBadges();
      const delBanner = document.getElementById('delegation-banner');
      if (state.delegation && state.delegation.active && currentUser && currentUser.role !== 'school') {
        delBanner.innerHTML = `<div class="rounded-2xl bg-amber-50 border border-amber-300 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
          <div class="flex items-center gap-2 font-bold"><i data-lucide="user-check" class="w-4 h-4 text-amber-600 shrink-0"></i><span>تفويض إداري نشط: صلاحية التهميش مفوّضة إلى <strong>${escapeHtml(state.delegation.toUserName)}</strong> حتى تاريخ ${escapeHtml(state.delegation.untilDate)} ${state.delegation.reason ? `(${escapeHtml(state.delegation.reason)})` : ''}</span></div>
          ${currentUser.role === 'manager' ? `<button onclick="cancelDelegation()" class="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold">إلغاء التفويض</button>` : ''}
        </div>`;
        delBanner.classList.remove('hidden');
      } else {
        delBanner.classList.add('hidden');
      }
      const titleEl = document.getElementById('page-title');
      const subEl = document.getElementById('page-subtitle');
      const actionsEl = document.getElementById('header-actions');
      const mainEl = document.getElementById('main-content');
      actionsEl.innerHTML = '';

      if (currentUser && currentUser.role !== 'manager' && activeTab !== 'ratibi') {
        const allowedDivTabs = getNavItems().map(x => x.id);
        if (!allowedDivTabs.includes(activeTab)) {
          if (allowedDivTabs.length > 0) {
            activeTab = allowedDivTabs[0];
            renderSidebar();
          } else {
            titleEl.textContent = currentUser.name;
            subEl.textContent = 'حالة ظهور النوافذ';
            mainEl.innerHTML = '<div class="glass-card rounded-2xl p-10 text-center space-y-2"><div class="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 mx-auto flex items-center justify-center"><i data-lucide="eye-off" class="w-6 h-6"></i></div><h3 class="text-base font-extrabold text-slate-900">جميع النوافذ مطفأة مؤقتاً لهذه الجهة</h3><p class="text-xs text-slate-500">يمكن لمدير القسم إعادة تفعيل النوافذ المطلوبة من بوابة الصلاحيات أو بوابة الوحدات والشُعب.</p></div>';
            if (window.lucide) lucide.createIcons();
            return;
          }
        }
      }

      if (activeTab === 'dashboard') {
        titleEl.textContent = currentUser.role === 'manager' ? 'لوحة الإشراف العام والحوكمة' : `ملخص ${currentUser.name}`;
        subEl.textContent = 'متابعة فورية للكتب الواردة والصادرة وحالة التهميش وسير التنفيذ ومهل الإنجاز';
        if (currentUser.role === 'manager') {
          actionsEl.innerHTML = `
            <button onclick="openIssueLetterModal()" class="px-3.5 py-2 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm">
              <i data-lucide="send" class="w-4 h-4"></i><span>تصدير كتاب لمدرسة</span>
            </button>
          `;
        }
        renderDashboard(mainEl);
      } else if (activeTab === 'incoming') {
        titleEl.textContent = currentUser.role === 'manager' ? 'بوابة الوارد والتهميش والإحالة' : 'الكتب المحالة إلى الشعبة / الوحدة';
        subEl.textContent = currentUser.role === 'manager'
          ? 'تهميش بضغطة زر، إعادة توجيه للشُعب، إرجاع للاستيفاء، أو تأكيد وصول الكتاب الورقي الرسمي'
          : 'استعراض الكتب المهمّشة من مدير القسم، تسجيل قيد التنفيذ، ورفع موقف الشعبة';
        actionsEl.innerHTML = `
          ${(currentUser && (currentUser.role === 'manager' || hasPerm('canIssueLetters'))) ? `
            <button onclick="openTrashLettersModal()" class="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center gap-1.5">
              <i data-lucide="trash-2" class="w-4 h-4"></i><span>سلة المحذوفات (${(state.settings.trashLetters || []).length})</span>
            </button>
          ` : ''}
          <button onclick="exportIncomingCSV()" class="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5">
            <i data-lucide="download" class="w-4 h-4"></i><span>تصدير سجل الوارد CSV</span>
          </button>
        `;
        renderIncomingView(mainEl);
      } else if (activeTab === 'outgoing') {
        titleEl.textContent = 'سجل الصادر وتصدير الكتب إلى المدارس';
        subEl.textContent = 'إصدار كتب رسمية موجهة لمدرسة محددة أو تعميمها على جميع المدارس مع متابعة الاستلام';
        actionsEl.innerHTML = `
          ${(currentUser && (currentUser.role === 'manager' || hasPerm('canIssueLetters'))) ? `
            <button onclick="openTrashLettersModal()" class="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center gap-1.5">
              <i data-lucide="trash-2" class="w-4 h-4"></i><span>سلة المحذوفات (${(state.settings.trashLetters || []).length})</span>
            </button>
          ` : ''}
          <button onclick="exportOutgoingCSV()" class="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5">
            <i data-lucide="download" class="w-4 h-4"></i><span>تصدير الصادر CSV</span>
          </button>
          ${hasPerm('canIssueLetters') ? `<button onclick="openIssueLetterModal()" class="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm">
            <i data-lucide="plus" class="w-4 h-4"></i><span>كتاب صادر جديد</span>
          </button>` : ''}
        `;
        renderOutgoingView(mainEl);
      } else if (activeTab === 'portals') {
        titleEl.textContent = 'بوابات التواصل والتعميمات';
        subEl.textContent = 'التنسيق الداخلي بين الشُعب والمدارس ونشر التعميمات الإدارية الفورية';
        renderPortalsView(mainEl);
      } else if (activeTab === 'divisions') {
        titleEl.textContent = 'بوابة الوحدات والشُعب واليوزرات';
        subEl.textContent = 'إضافة الشُعب والوحدات الإدارية وإدارة أكثر من يوزر دخول لكل شعبة أو وحدة';
        actionsEl.innerHTML = `
          <button onclick="openAddDivisionModal()" class="px-4 py-2 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold flex items-center gap-1.5">
            <i data-lucide="plus" class="w-4 h-4"></i><span>إضافة شعبة / وحدة</span>
          </button>
        `;
        renderDivisionsView(mainEl);
      } else if (activeTab === 'schools') {
        titleEl.textContent = 'بوابة المدارس واليوزرات';
        subEl.textContent = 'إضافة المدارس وإنشاء وإدارة يوزرات متعددة لكل مدرسة مع نسخ بيانات الدخول';
        actionsEl.innerHTML = `
          <button onclick="openBulkImportSchoolsModal()" class="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5">
            <i data-lucide="file-spreadsheet" class="w-4 h-4"></i><span>استيراد Excel / CSV</span>
          </button>
          <button onclick="openAddSchoolModal()" class="px-4 py-2 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold flex items-center gap-1.5">
            <i data-lucide="user-plus" class="w-4 h-4"></i><span>إضافة مدرسة جديدة</span>
          </button>
        `;
        renderSchoolsView(mainEl);
      } else if (activeTab === 'audit') {
        titleEl.textContent = 'سجل الرقابة والحوكمة والتقارير';
        subEl.textContent = 'توثيق زمني كامل لكل إجراء داخل النظام مع إمكانية التصدير كملف Excel/CSV';
        actionsEl.innerHTML = `
          ${canResetAuditLog() ? `
            <button onclick="openResetAuditLogModal()" class="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5">
              <i data-lucide="trash-2" class="w-4 h-4"></i><span>تصفير سجل الرقابة</span>
            </button>
          ` : ''}
          <button onclick="printMonthlyPerformanceReport()" class="px-3.5 py-2 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold flex items-center gap-1.5">
            <i data-lucide="printer" class="w-4 h-4"></i><span>تقرير الأداء الشهري A4</span>
          </button>
          <button onclick="exportAuditCSV()" class="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5">
            <i data-lucide="download" class="w-4 h-4"></i><span>تصدير السجل CSV</span>
          </button>
        `;
        renderAuditView(mainEl);
      } else if (activeTab === 'settings') {
        titleEl.textContent = 'إعدادات القسم والترويسة وأختام التهميش';
        subEl.textContent = 'تخصيص ترويسة الكتب الرسمية المطبوعة وإدارة صيغ التهميش الجاهزة بضغطة زر';
        renderSettingsView(mainEl);
      } else if (activeTab === 'permissions') {
        titleEl.textContent = 'مصفوفة الصلاحيات الدقيقة والتفويض الإداري';
        subEl.textContent = 'تحكم كامل بصلاحيات كل حساب (تهميش، إحالة، سري، تصدير، إدارة) وتفعيل التفويض المؤقت بالنيابة';
        renderPermissionsView(mainEl);
      } else if (activeTab === 'staff_accounts') {
        titleEl.textContent = 'بوابة المعلمين والمدرسين والموظفين';
        subEl.textContent = 'إضافة وإدارة حسابات المعلمين والمدرسين والموظفين مع تحديد نوع العمل والمعلومات والصلاحيات';
        actionsEl.innerHTML = `
          <button onclick="openBulkImportStaffModal()" class="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5">
            <i data-lucide="file-spreadsheet" class="w-4 h-4"></i><span>استيراد Excel / CSV</span>
          </button>
          <button onclick="openAddStaffUserModal()" class="px-4 py-2 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold flex items-center gap-1.5">
            <i data-lucide="user-plus" class="w-4 h-4"></i><span>إضافة حساب جديد</span>
          </button>
        `;
        renderStaffAccountsView(mainEl);
      } else if (activeTab === 'staff_home') {
        titleEl.textContent = `ملف ${currentUser.name}`;
        subEl.textContent = 'البيانات الوظيفية والصلاحيات الممنوحة وحالة الطلبات والكتب المرفوعة';
        renderStaffHomeView(mainEl);
      } else if (activeTab === 'ratibi') {
        titleEl.textContent = 'منصة راتبي';
        subEl.textContent = 'بوابة الوصول السريع إلى منصة الرواتب التابعة للمديرية العامة للتربية';
        renderRatibiView(mainEl);
      } else if (activeTab === 'somee') {
        titleEl.textContent = 'دليل النشر المجاني على Netlify';
        subEl.textContent = 'خطوات الرفع المباشر عبر Netlify Drop وخيارات ربط قاعدة بيانات سحابية مجانية للمدارس';
        renderSomeeGuide(mainEl);
      } else if (activeTab === 'school_inbox') {
        titleEl.textContent = `بوابة ${currentUser.name}`;
        subEl.textContent = 'الكتب الرسمية الصادرة من القسم ومتابعة حالة الكتب التي رفعتها المدرسة';
        renderSchoolInbox(mainEl);
      } else if (activeTab === 'school_upload') {
        titleEl.textContent = 'رفع كتاب رسمي إلى القسم';
        subEl.textContent = 'تحديد الشعبة أو الوحدة المعنية وإرفاق صور أو ملفات PDF مع إصدار وصل رفع إلكتروني';
        renderSchoolUpload(mainEl);
      } else if (activeTab === 'requests') {
        titleEl.textContent = 'نماذج الطلبات الجاهزة بضغطة زر';
        subEl.textContent = 'قوالب إدارية رسمية جاهزة (إجازات، تأييد استمرار، نقل أو تنسيب، استفسار راتب) تُرفع فوراً مع وصل إلكتروني';
        renderRequestsView(mainEl);
      } else if (activeTab === 'tracker') {
        titleEl.textContent = 'متابعة حالة المعاملة — وين وصل كتابي؟';
        subEl.textContent = 'ابحث برقم الكتاب أو الموضوع لمتابعة مراحل سير المعاملة خطوة بخطوة وطباعة وصل الرفع';
        renderTrackerView(mainEl);
      } else if (activeTab === 'ops_staffing') {
        titleEl.textContent = 'ملاك المدارس والفائض والشاغر';
        subEl.textContent = 'حساب الفائض والشاغر تلقائياً لكل مدرسة واختصاص قبل إصدار أوامر النقل والتنسيب';
        renderOpsStaffingView(mainEl);
      } else if (activeTab === 'ops_maintenance') {
        titleEl.textContent = 'صيانة وأبنية المدارس وبلاغات الأعطال';
        subEl.textContent = 'رفع ومتابعة بلاغات الأعطال المدرسية بالصور وحالة الإنجاز والتكلفة التقديرية';
        renderOpsMaintenanceView(mainEl);
      } else if (activeTab === 'ops_leaves') {
        titleEl.textContent = 'إدارة الغيابات والإجازات';
        subEl.textContent = 'سجل مركزي للإجازات الاعتيادية والمرضية مع تنبيهات تجاوز الرصيد والغياب المتكرر';
        renderOpsLeavesView(mainEl);
      } else if (activeTab === 'ops_school_profile') {
        titleEl.textContent = 'ملف المدرسة الشامل';
        subEl.textContent = 'عرض موحد لكل بيانات المدرسة وملاكها وصيانتها وكتبها وزيارات المشرفين';
        renderOpsSchoolProfileView(mainEl);
      } else if (activeTab === 'attendance') {
        titleEl.textContent = 'الحضور والغياب';
        subEl.textContent = 'وحدة المتابعة: السجل اليومي لموظفي ديوان القسم والـ QR (إصدار 11.1)';
        if (typeof renderAttendanceView === 'function') renderAttendanceView(mainEl);
      } else if (activeTab === 'checkin') {
        titleEl.textContent = 'تسجيل حضوري';
        subEl.textContent = 'امسح رمز QR المعروض في ديوان القسم لتسجيل حضورك اليومي';
        if (typeof renderAttendanceCheckinView === 'function') renderAttendanceCheckinView(mainEl);
      } else if (activeTab === 'ops_registry') {
        titleEl.textContent = 'بوابة وحدة الصادر والوارد والأرشفة';
        subEl.textContent = 'إدارة وتوجيه الكتب المهمّشة من مدير القسم والأرشفة المركزية برقم الإضبارة ومكان الحفظ';
        renderRegistryPortalView(mainEl);
      } else if (activeTab === 'ops_inventory') {
        titleEl.textContent = 'تجهيزات ومخزن قسم تربية الحجاج';
        subEl.textContent = 'إدارة المخزن الرئيسي، سندات الصرف والتوزيع بوصل رسمي A4، طلبات المدارس، وتقارير الجرد';
        renderOpsInventoryView(mainEl);
      } else if (activeTab === 'ops_stats') {
        titleEl.textContent = 'بوابة الإحصاءات والقبول والامتحانات';
        subEl.textContent = 'تجميع إحصاءات الطلاب والصفوف ونسب النجاح لجميع المدارس وتصديرها للمديرية العامة';
        renderOpsStatsView(mainEl);
      } else if (activeTab === 'forms_library') {
        titleEl.textContent = 'مركز الاستمارات والضوابط';
        subEl.textContent = 'مكتبة مركزية للاستمارات الرسمية، التعليمات، والكتب الوزارية المتكررة للتحميل في أي وقت';
        if (currentUser && (currentUser.role === 'manager' || currentUser.role === 'deputy')) {
          actionsEl.innerHTML = `<button onclick="openAddFormModal()" class="px-4 py-2 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold flex items-center gap-1.5"><i data-lucide="file-plus-2" class="w-4 h-4"></i><span>إضافة استمارة / ضوابط</span></button>`;
        }
        renderFormsLibraryView(mainEl);
      } else if (activeTab === 'admin_calendar') {
        titleEl.textContent = 'التقويم الإداري والمواعيد المهمة';
        subEl.textContent = 'مواعيد الامتحانات، رفع الجداول، العلاوات والترفيعات، والتقارير الشهرية مع تمييز المواعيد القريبة';
        if (currentUser && (currentUser.role === 'manager' || currentUser.role === 'deputy')) {
          actionsEl.innerHTML = `<button onclick="openAddCalendarEventModal()" class="px-4 py-2 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold flex items-center gap-1.5"><i data-lucide="calendar-plus" class="w-4 h-4"></i><span>إضافة موعد جديد</span></button>`;
        }
        renderAdminCalendarView(mainEl);
      } else if (activeTab === 'v7_templates') {
        titleEl.textContent = 'مولّد الأمر الإداري الذكي';
        subEl.textContent = 'إصدار كتب رسمية متكررة بصيغة وزارة التربية العراقية مع معاينة فورية وختم وتوثيق QR';
        renderSmartOrdersView(mainEl);
      } else if (activeTab === 'v7_map') {
        titleEl.textContent = 'خريطة حالة مدارس الحجاج';
        subEl.textContent = 'نظرة ميدانية فورية على التزام المدارس بالكتب الرسمية والتعميمات (أخضر / أصفر / أحمر)';
        actionsEl.innerHTML = `<button onclick="openMonthlyReportModal()" class="px-4 py-2 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold flex items-center gap-1.5"><i data-lucide="file-bar-chart" class="w-4 h-4"></i><span>تقرير الأداء PDF</span></button>`;
        renderSchoolsMapView(mainEl);
      } else if (activeTab === 'v7_visits') {
        titleEl.textContent = 'دفتر زيارات المشرفين التربويين';
        subEl.textContent = 'توثيق الزيارات الميدانية والملاحظات والتقييمات وتحويل أي ملاحظة إلى كتاب متابعة بضغطة زر';
        actionsEl.innerHTML = `<button onclick="openAddVisitModal()" class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5"><i data-lucide="plus" class="w-4 h-4"></i><span>تسجيل زيارة ميدانية</span></button>`;
        renderSupervisorVisitsView(mainEl);
      }

      if (window.lucide) lucide.createIcons();
    }

    function renderDashboard(container) {
      const relevantIncoming = currentUser.role === 'division'
        ? state.letters.filter(l => l.direction === 'incoming' && letterMatchesEntity(l, currentUser.entityId))
        : state.letters.filter(l => l.direction === 'incoming');
      const outgoing = state.letters.filter(l => l.direction === 'outgoing');
      const pending = relevantIncoming.filter(l => l.status === 'pending_endorsement');
      const waitingOrig = relevantIncoming.filter(l => ['endorsed_waiting_original', 'in_progress', 'completed_by_division'].includes(l.status));
      const overdueCount = relevantIncoming.filter(isOverdue).length;
      const denom = relevantIncoming.length + outgoing.length;
      const handledCount = relevantIncoming.filter(l => !['pending_endorsement', 'returned'].includes(l.status)).length + outgoing.filter(l => l.schoolAcknowledged).length;
      const govRate = denom > 0 ? Math.round((handledCount / denom) * 100) : 100;

      const focusList = currentUser.role === 'division'
        ? relevantIncoming.filter(l => ['endorsed_waiting_original', 'in_progress'].includes(l.status))
        : pending;

      const _latestCir = (state.circulars || [])[0];
      const _activeSchools = (state.schools || []).filter(s => s.active !== false);
      const _unreadSchCount = _latestCir
        ? _activeSchools.filter(s => !((_latestCir.readBy || []).includes(s.id) || (_latestCir.readBy || []).includes(s.name))).length
        : 0;
      container.innerHTML = `
        ${typeof v9BuildRoleDashboardBanner === 'function' ? v9BuildRoleDashboardBanner() : ''}
        ${currentUser.role === 'manager' || currentUser.role === 'deputy' ? `
        <div class="rounded-2xl bg-gradient-to-l from-[#0f2942] via-[#153a5e] to-[#0d9488] text-white p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm">
          <div>
            <p class="text-[11px] font-bold text-teal-200 mb-0.5">الموقف اليومي السريع — ${todayDateStr()}</p>
            <h3 class="text-sm sm:text-base font-extrabold">ملخص الصباح: <span class="text-amber-300">${pending.length}</span> بانتظار التهميش • <span class="text-rose-300">${overdueCount}</span> متجاوزة المهلة • <span class="text-teal-200">${_unreadSchCount}</span> مدرسة لم تطّلع على آخر تعميم</h3>
          </div>
          <div class="flex flex-wrap items-center gap-2 shrink-0">
            <button type="button" onclick="activeTab='incoming'; filterStatus='pending_endorsement'; renderSidebar(); renderCurrentTab();" class="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold">عالج الوارد</button>
            <button type="button" onclick="activeTab='v7_map'; renderSidebar(); renderCurrentTab();" class="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold">خريطة المدارس</button>
            <button type="button" onclick="openMonthlyReportModal()" class="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center gap-1.5"><i data-lucide="file-bar-chart" class="w-3.5 h-3.5"></i><span>تقرير PDF</span></button>
          </div>
        </div>` : ''}
        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div class="glass-card rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p class="text-xs font-bold text-slate-500">إجمالي الكتب الواردة</p>
              <p class="text-3xl font-extrabold text-slate-900 mt-1">${relevantIncoming.length}</p>
              <p class="text-[11px] text-slate-400 mt-1">${overdueCount > 0 ? `متأخرة عن المهلة: ${overdueCount}` : 'لا توجد كتب متأخرة'}</p>
            </div>
            <div class="w-12 h-12 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center"><i data-lucide="inbox" class="w-6 h-6"></i></div>
          </div>

          <div class="glass-card rounded-2xl p-5 flex items-center justify-between border-r-4 border-r-amber-500">
            <div>
              <p class="text-xs font-bold text-slate-500">${currentUser.role === 'division' ? 'مهام محالة للتنفيذ' : 'بانتظار التهميش'}</p>
              <p class="text-3xl font-extrabold text-amber-600 mt-1">${focusList.length}</p>
              <p class="text-[11px] text-slate-400 mt-1">قيد المتابعة لحين الأصل: ${waitingOrig.length}</p>
            </div>
            <div class="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center"><i data-lucide="stamp" class="w-6 h-6"></i></div>
          </div>

          <div class="glass-card rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p class="text-xs font-bold text-slate-500">الكتب الصادرة للمدارس</p>
              <p class="text-3xl font-extrabold text-teal-700 mt-1">${outgoing.length}</p>
              <p class="text-[11px] text-slate-400 mt-1">تم تأكيد استلام ${outgoing.filter(l => l.schoolAcknowledged).length} منها</p>
            </div>
            <div class="w-12 h-12 rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center"><i data-lucide="send" class="w-6 h-6"></i></div>
          </div>

          <div class="glass-card rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p class="text-xs font-bold text-slate-500">مؤشر الحوكمة والاستجابة</p>
              <p class="text-3xl font-extrabold text-[#0f2942] mt-1">${govRate}%</p>
              <p class="text-[11px] text-slate-400 mt-1">${state.schools.filter(s => s.active !== false).length} مدرسة نشطة • ${state.divisions.length} شعب</p>
            </div>
            <div class="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center"><i data-lucide="shield-check" class="w-6 h-6"></i></div>
          </div>
        </div>

        ${hasPerm('canManageEntities') ? `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button type="button" onclick="activeTab='schools'; renderSidebar(); renderCurrentTab();" class="glass-card rounded-2xl p-5 text-right hover:border-amber-400 hover:shadow-md transition flex items-center justify-between gap-4 border-r-4 border-r-amber-500">
            <div>
              <p class="text-xs font-bold text-amber-700">بوابة مستقلّة</p>
              <h3 class="text-lg font-extrabold text-slate-900 mt-0.5">بوابة المدارس واليوزرات</h3>
              <p class="text-xs text-slate-500 mt-1">إضافة مدارس جديدة وإنشاء وإدارة يوزرات دخول لكل مدرسة (${state.schools.length} مدرسة • ${state.users.filter(u => u.role === 'school').length} يوزر)</p>
            </div>
            <div class="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0"><i data-lucide="school" class="w-6 h-6"></i></div>
          </button>
          <button type="button" onclick="activeTab='divisions'; renderSidebar(); renderCurrentTab();" class="glass-card rounded-2xl p-5 text-right hover:border-sky-400 hover:shadow-md transition flex items-center justify-between gap-4 border-r-4 border-r-sky-600">
            <div>
              <p class="text-xs font-bold text-sky-700">بوابة مستقلّة</p>
              <h3 class="text-lg font-extrabold text-slate-900 mt-0.5">بوابة الوحدات والشُعب واليوزرات</h3>
              <p class="text-xs text-slate-500 mt-1">إضافة شعب ووحدات إدارية وإنشاء يوزرات موظفيها (${state.divisions.length} شعبة/وحدة • ${state.users.filter(u => u.role === 'division').length} يوزر)</p>
            </div>
            <div class="w-12 h-12 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0"><i data-lucide="building-2" class="w-6 h-6"></i></div>
          </button>
        </div>` : ''}

        <div class="glass-card rounded-2xl p-5">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <i data-lucide="zap" class="w-4 h-4 text-amber-500"></i>
              <span>${currentUser.role === 'division' ? 'كتب محالة من مدير القسم بانتظار إجراء الشعبة' : 'كتب بانتظار التهميش السريع بضغطة زر'}</span>
            </h3>
            <button onclick="activeTab='incoming'; renderSidebar(); renderCurrentTab();" class="text-xs font-bold text-teal-700 hover:underline">عرض السجل الكامل</button>
          </div>
          ${focusList.length === 0 ? `
            <div class="text-center py-8 text-slate-400 text-sm">
              <i data-lucide="check-circle-2" class="w-8 h-8 mx-auto mb-2 text-emerald-500"></i>
              <p>ممتاز! لا توجد معاملات معلقة حالياً.</p>
            </div>
          ` : `
            <div class="space-y-3">
              ${focusList.map(l => `
                <div class="p-4 rounded-xl border ${isOverdue(l) ? 'border-rose-300 bg-rose-50/40' : 'border-amber-200 bg-amber-50/40'} flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div class="min-w-0">
                    <div class="flex flex-wrap items-center gap-2 mb-1">
                      <span class="font-mono text-xs font-bold text-slate-700">كتاب ${escapeHtml(l.bookNo)}</span>
                      ${priorityBadge(l.priority)}
                      ${isOverdue(l) ? '<span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-600 text-white">متأخر</span>' : ''}
                      <span class="text-xs font-semibold text-teal-700">← ${escapeHtml(l.toName)}</span>
                    </div>
                    <p class="text-sm font-bold text-slate-900">${escapeHtml(l.subject)}</p>
                    <p class="text-xs text-slate-500 mt-0.5">الجهة الرافعة: ${escapeHtml(l.fromName)} • المهلة: ${escapeHtml(l.dueDate || 'غير محددة')}</p>
                  </div>
                  <div class="flex flex-wrap items-center gap-2 shrink-0">
                    ${currentUser.role === 'manager' ? `
                      <button onclick="quickEndorse('${l.id}')" class="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5">
                        <i data-lucide="stamp" class="w-3.5 h-3.5"></i><span>تهميش فوري</span>
                      </button>
                      <button onclick="openReturnLetterModal('${l.id}')" class="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 text-xs font-bold">إرجاع للاستيفاء</button>
                    ` : `
                      <button onclick="openDivisionActionModal('${l.id}')" class="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center gap-1.5">
                        <i data-lucide="clipboard-check" class="w-3.5 h-3.5"></i><span>تحديث الموقف / إنجاز</span>
                      </button>
                    `}
                    <button onclick="openLetterDetail('${l.id}')" class="px-3 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold">التفاصيل</button>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="glass-card rounded-2xl p-5">
            <h3 class="text-sm font-extrabold text-slate-800 mb-3">توزيع الكتب الواردة حسب الشعبة / الوحدة</h3>
            <div class="relative h-64">
              <canvas id="chart-divisions"></canvas>
            </div>
          </div>
          <div class="glass-card rounded-2xl p-5">
            <h3 class="text-sm font-extrabold text-slate-800 mb-3">توزيع حالات المعاملات في النظام</h3>
            <div class="relative h-64">
              <canvas id="chart-status"></canvas>
            </div>
          </div>
        </div>
      `;

      const divLabels = state.divisions.length ? state.divisions.map(d => d.name.replace('شعبة ', '').replace('وحدة ', '')) : ['لا توجد شعب بعد'];
      const divCounts = state.divisions.length ? state.divisions.map(d => state.letters.filter(l => l.direction === 'incoming' && l.toEntityId === d.id).length) : [0];

      const c1 = new Chart(document.getElementById('chart-divisions'), {
        type: 'bar',
        data: {
          labels: divLabels,
          datasets: [{
            label: 'عدد الكتب',
            data: divCounts,
            backgroundColor: ['#0f2942', '#0d9488', '#0284c7', '#d97706', '#6366f1', '#e11d48'],
            borderRadius: 8
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            y: { beginAtZero: true, ticks: { stepSize: 1, font: { family: 'Cairo' } } },
            x: { ticks: { font: { family: 'Cairo' } } }
          }
        }
      });

      const statusData = [
        state.letters.filter(l => l.direction === 'incoming' && l.status === 'pending_endorsement').length,
        state.letters.filter(l => l.direction === 'incoming' && l.status === 'endorsed_waiting_original').length,
        state.letters.filter(l => l.direction === 'incoming' && ['in_progress', 'completed_by_division'].includes(l.status)).length,
        state.letters.filter(l => l.direction === 'incoming' && l.status === 'original_received').length,
        state.letters.filter(l => l.direction === 'incoming' && l.status === 'returned').length,
        state.letters.filter(l => l.direction === 'outgoing').length
      ];

      const hasAnyStatus = statusData.some(v => v > 0);
      const c2 = new Chart(document.getElementById('chart-status'), {
        type: 'doughnut',
        data: {
          labels: hasAnyStatus ? ['بانتظار التهميش', 'مهمّش (بانتظار الأصل)', 'قيد التنفيذ / منجز', 'واصل رسمياً', 'مُرجَع', 'صادر للمدارس'] : ['لا توجد كتب بعد'],
          datasets: [{
            data: hasAnyStatus ? statusData : [1],
            backgroundColor: hasAnyStatus ? ['#d97706', '#0d9488', '#0284c7', '#059669', '#e11d48', '#1e40af'] : ['#e2e8f0'],
            borderWidth: 2,
            borderColor: '#ffffff'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom', labels: { font: { family: 'Cairo', size: 11 } } } }
        }
      });
      chartInstances.push(c1, c2);
    }

    function getFilteredIncoming() {
      let list = state.letters.filter(l => l.direction === 'incoming' && canViewLetter(l));
      if (window.__archiveYearFilter && window.__archiveYearFilter !== 'all') {
        list = list.filter(l => String(l.bookDate || '').startsWith(window.__archiveYearFilter));
      }
      if (currentUser.role === 'division') list = list.filter(l => letterMatchesEntity(l, currentUser.entityId));
      if (filterStatus !== 'all') list = list.filter(l => l.status === filterStatus);
      if (filterPriority !== 'all') list = list.filter(l => l.priority === filterPriority);
      if (filterDivision !== 'all' && currentUser.role === 'manager') list = list.filter(l => l.toEntityId === filterDivision);
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        list = list.filter(l =>
          l.subject.toLowerCase().includes(q) ||
          l.bookNo.toLowerCase().includes(q) ||
          l.fromName.toLowerCase().includes(q) ||
          l.toName.toLowerCase().includes(q)
        );
      }
      return list;
    }

    function renderIncomingRows() {
      const tbody = document.getElementById('incoming-tbody');
      if (!tbody) return;
      const allList = getFilteredIncoming();
      const meta = paginateList(allList, incomingPage);
      incomingPage = meta.page;
      const list = meta.items;
      const pagerEl = document.getElementById('incoming-pager');
      if (pagerEl) pagerEl.innerHTML = renderPagerHTML(meta, 'setIncomingPage');
      tbody.innerHTML = list.length === 0
        ? `<tr><td colspan="5" class="text-center py-8 text-slate-400">لا توجد كتب مطابقة لمعايير البحث.</td></tr>`
        : list.map(l => `
          <tr class="hover:bg-slate-50/80 transition ${isOverdue(l) ? 'bg-rose-50/30' : ''}">
            <td class="px-4 py-3.5 whitespace-nowrap">
              <div class="font-mono font-bold text-slate-800">${escapeHtml(l.bookNo)}</div>
              <div class="text-[11px] text-slate-400">${escapeHtml(l.bookDate)}</div>
              ${l.dueDate ? `<div class="text-[10px] mt-0.5 font-bold ${isOverdue(l) ? 'text-rose-600' : 'text-slate-500'}">مهلة: ${escapeHtml(l.dueDate)}</div>` : ''}
              ${isOverdue(l) ? `<button type="button" onclick="openWhatsAppReminder('${l.id}')" class="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[10px] font-bold" title="إرسال تذكير واتساب جاهز">تذكير واتساب</button>` : ''}
            </td>
            <td class="px-4 py-3.5">
              <div class="flex flex-wrap items-center gap-1.5 mb-0.5">${priorityBadge(l.priority)}<span class="font-bold text-slate-900">${escapeHtml(l.subject)}</span></div>
              <div class="text-xs text-slate-500">من: ${escapeHtml(l.fromName)} • مرفق: ${escapeHtml(l.attachmentName)}</div>
            </td>
            <td class="px-4 py-3.5 whitespace-nowrap text-xs font-bold text-slate-700">${escapeHtml(l.toName)}</td>
            <td class="px-4 py-3.5">
              ${statusBadge(l)}
              ${l.endorsementText ? `<p class="text-[11px] text-teal-700 mt-1 font-semibold truncate max-w-xs">«${escapeHtml(l.endorsementText)}»</p>` : ''}
              ${l.divisionNote ? `<p class="text-[11px] text-sky-700 mt-0.5 truncate max-w-xs">الشعبة: ${escapeHtml(l.divisionNote)}</p>` : ''}
              ${l.returnReason ? `<p class="text-[11px] text-rose-700 mt-0.5 truncate max-w-xs">سبب الإرجاع: ${escapeHtml(l.returnReason)}</p>` : ''}
            </td>
            <td class="px-4 py-3.5 whitespace-nowrap">
              <div class="flex flex-wrap items-center gap-1.5">
                ${hasPerm('canEndorse') && l.status === 'pending_endorsement' ? `
                  <button onclick="quickEndorse('${l.id}')" class="px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold">تهميش</button>
                  ${hasPerm('canReturn') ? `<button onclick="openReturnLetterModal('${l.id}')" class="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 text-xs font-bold">إرجاع</button>` : ''}
                ` : ''}
                ${hasPerm('canRedirect') && !['original_received', 'archived'].includes(l.status) ? `
                  <button onclick="openRedirectModal('${l.id}')" class="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold" title="إعادة توجيه لشعبة أخرى">إحالة</button>
                ` : ''}
                ${currentUser.role === 'division' && ['endorsed_waiting_original', 'in_progress'].includes(l.status) ? `
                  <button onclick="openDivisionActionModal('${l.id}')" class="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold">تنفيذ / موقف</button>
                ` : ''}
                ${hasPerm('canMarkOriginal') && ['endorsed_waiting_original', 'in_progress', 'completed_by_division'].includes(l.status) ? `
                  <button onclick="markOriginalReceived('${l.id}')" class="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">وصل الأصل</button>
                ` : ''}
                ${hasPerm('canMarkOriginal') && l.status === 'original_received' ? `<button onclick="archiveLetter('${l.id}')" class="px-2.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold">أرشفة</button>` : ''}
                <button onclick="openLetterDetail('${l.id}')" class="px-2.5 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold">عرض</button>
              </div>
            </td>
          </tr>
        `).join('');
      if (window.lucide) lucide.createIcons();
    }

    function renderIncomingView(container) {
      container.innerHTML = `
        <div class="glass-card rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div class="relative md:col-span-4">
            <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute right-3 top-3"></i>
            <input id="search-incoming" type="text" value="${escapeHtml(searchQuery)}" placeholder="بحث برقم الكتاب، الموضوع، أو المدرسة..."
              class="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600" />
          </div>
          <select id="filter-status" class="md:col-span-3 px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none">
            <option value="all" ${filterStatus === 'all' ? 'selected' : ''}>كل الحالات</option>
            <option value="pending_endorsement" ${filterStatus === 'pending_endorsement' ? 'selected' : ''}>بانتظار التهميش</option>
            <option value="endorsed_waiting_original" ${filterStatus === 'endorsed_waiting_original' ? 'selected' : ''}>مهمّش (بانتظار الأصل)</option>
            <option value="in_progress" ${filterStatus === 'in_progress' ? 'selected' : ''}>قيد التنفيذ بالشعبة</option>
            <option value="completed_by_division" ${filterStatus === 'completed_by_division' ? 'selected' : ''}>مُنجز ومرفوع للمدير</option>
            <option value="returned" ${filterStatus === 'returned' ? 'selected' : ''}>مُرجَع للاستيفاء</option>
            <option value="original_received" ${filterStatus === 'original_received' ? 'selected' : ''}>واصل رسمياً ومغلق</option>
            <option value="archived" ${filterStatus === 'archived' ? 'selected' : ''}>مؤرشف</option>
          </select>
          <select id="filter-priority" class="md:col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none">
            <option value="all" ${filterPriority === 'all' ? 'selected' : ''}>كل الأولويات</option>
            <option value="urgent" ${filterPriority === 'urgent' ? 'selected' : ''}>عاجل</option>
            <option value="secret" ${filterPriority === 'secret' ? 'selected' : ''}>سري</option>
            <option value="normal" ${filterPriority === 'normal' ? 'selected' : ''}>عادي</option>
          </select>
          ${currentUser.role === 'manager' ? `
            <select id="filter-division" class="md:col-span-3 px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none">
              <option value="all" ${filterDivision === 'all' ? 'selected' : ''}>جميع الشُعب والوحدات</option>
              ${state.divisions.map(d => `<option value="${d.id}" ${filterDivision === d.id ? 'selected' : ''}>${escapeHtml(d.name)}</option>`).join('')}
            </select>
          ` : '<div class="md:col-span-3 flex items-center text-xs text-slate-500 px-2">عرض الكتب المحالة إلى وحدتكم فقط</div>'}
        </div>

        <div class="glass-card rounded-2xl overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-right text-sm">
              <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs">
                <tr>
                  <th class="px-4 py-3 font-bold">رقم الكتاب</th>
                  <th class="px-4 py-3 font-bold">الموضوع والجهة المرسلة</th>
                  <th class="px-4 py-3 font-bold">الشعبة المحال إليها</th>
                  <th class="px-4 py-3 font-bold">الحالة والتهميش</th>
                  <th class="px-4 py-3 font-bold">إجراءات</th>
                </tr>
              </thead>
              <tbody id="incoming-tbody" class="divide-y divide-slate-100"></tbody>
            </table>
          </div>
          <div class="px-4 py-2 border-t border-slate-100 bg-slate-50/60 flex flex-wrap items-center gap-2 text-[11px]">
            <span class="font-bold text-slate-600">السنة:</span>
            ${['all', '2026', '2027', '2028'].map(yr => `<button type="button" onclick="setArchiveYearFilter('${yr}')" class="px-2.5 py-1 rounded-lg font-bold transition ${(window.__archiveYearFilter || 'all') === yr ? 'bg-[#0f2942] text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'}">${yr === 'all' ? 'كل السنوات' : yr}</button>`).join('')}
            <button type="button" onclick="openOcrHelperModal()" class="mr-auto px-3 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-bold inline-flex items-center gap-1"><i data-lucide="scan-text" class="w-3.5 h-3.5"></i><span>استخراج بيانات من نص/صورة (OCR)</span></button>
          </div>
          <div id="incoming-pager"></div>
        </div>
      `;

      renderIncomingRows();
      document.getElementById('search-incoming').addEventListener('input', e => { searchQuery = e.target.value; incomingPage = 1; renderIncomingRows(); });
      document.getElementById('filter-status').addEventListener('change', e => { filterStatus = e.target.value; incomingPage = 1; renderIncomingRows(); });
      document.getElementById('filter-priority').addEventListener('change', e => { filterPriority = e.target.value; incomingPage = 1; renderIncomingRows(); });
      const divSel = document.getElementById('filter-division');
      if (divSel) divSel.addEventListener('change', e => { filterDivision = e.target.value; incomingPage = 1; renderIncomingRows(); });
    }

    function renderOutgoingView(container) {
      let fullList = state.letters.filter(l => l.direction === 'outgoing');
      if (currentUser.role === 'division') {
        fullList = fullList.filter(l => l.fromEntityId === currentUser.entityId || l.fromEntityId === 'dept');
      }
      const outMeta = paginateList(fullList, outgoingPage);
      outgoingPage = outMeta.page;
      const list = outMeta.items;
      container.innerHTML = `
        <div class="grid grid-cols-1 gap-4">
          ${list.length === 0 ? '<div class="glass-card rounded-2xl p-8 text-center text-slate-400 text-sm">لا توجد كتب صادرة مسجلة حالياً.</div>' : list.map(l => `
            <div class="glass-card rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div class="flex flex-wrap items-center gap-2 mb-1">
                  <span class="font-mono text-xs font-bold bg-slate-100 px-2 py-0.5 rounded text-slate-700">صادر ${escapeHtml(l.bookNo)}</span>
                  <span class="text-xs text-slate-400">${escapeHtml(l.bookDate)}</span>
                  ${priorityBadge(l.priority)}
                  ${statusBadge(l)}
                </div>
                <h4 class="text-base font-extrabold text-slate-900">${escapeHtml(l.subject)}</h4>
                <p class="text-xs text-slate-600 mt-1">الجهة المُصدِرة: ${escapeHtml(l.fromName)} • إلى: <strong class="text-[#0f2942]">${escapeHtml(l.toName)}</strong></p>
              </div>
              <div class="flex flex-wrap items-center gap-2 shrink-0">
                ${(currentUser && (currentUser.role === 'manager' || hasPerm('canIssueLetters'))) ? `
                  <button onclick="if(typeof openArchiveLetterModal==='function')openArchiveLetterModal('${l.id}')" class="px-3 py-2 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold flex items-center gap-1">
                    <i data-lucide="archive" class="w-3.5 h-3.5"></i><span>أرشفة وحفظ</span>
                  </button>
                  <button onclick="openEditLetterModal('${l.id}')" class="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center gap-1">
                    <i data-lucide="pencil" class="w-3.5 h-3.5"></i><span>تعديل</span>
                  </button>
                  <button onclick="deleteLetterById('${l.id}')" class="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i><span>حذف</span>
                  </button>
                ` : ''}
                <button onclick="openLetterDetail('${l.id}')" class="px-4 py-2 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold flex items-center gap-1.5">
                  <i data-lucide="printer" class="w-3.5 h-3.5"></i><span>معاينة وطباعة الكتاب</span>
                </button>
              </div>
            </div>
          `).join('')}
        </div>
        <div class="glass-card rounded-2xl overflow-hidden mt-2">${renderPagerHTML(outMeta, 'setOutgoingPage')}</div>
      `;
    }

    function renderPortalsView(container) {
      const visibleMessages = portalFilter === 'all'
        ? state.messages
        : state.messages.filter(m => m.channel === portalFilter);

      container.innerHTML = `
        <div class="glass-card rounded-2xl p-4 sm:p-5 space-y-4">
          <!-- Simple Top Switcher -->
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div class="inline-flex rounded-xl bg-slate-100 p-1 gap-1">
              <button type="button" onclick="activePortalSubTab='circulars'; renderPortalsView(document.getElementById('main-content')); if (window.lucide) lucide.createIcons();"
                class="px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${activePortalSubTab === 'circulars' ? 'bg-white text-[#0f2942] shadow-sm' : 'text-slate-600 hover:text-slate-900'}">
                <i data-lucide="megaphone" class="w-4 h-4 text-teal-600"></i>
                <span>التعميمات (${state.circulars.length})</span>
              </button>
              <button type="button" onclick="activePortalSubTab='messages'; renderPortalsView(document.getElementById('main-content')); if (window.lucide) lucide.createIcons();"
                class="px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${activePortalSubTab === 'messages' ? 'bg-white text-[#0f2942] shadow-sm' : 'text-slate-600 hover:text-slate-900'}">
                <i data-lucide="messages-square" class="w-4 h-4 text-sky-600"></i>
                <span>المراسلات السريعة (${state.messages.length})</span>
              </button>
            </div>

            ${activePortalSubTab === 'circulars' && currentUser.role !== 'school'
              ? `<button type="button" onclick="openAddCircularModal()" class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5">
                  <i data-lucide="plus" class="w-4 h-4"></i><span>نشر تعميم / ملف</span>
                </button>`
              : ''}

            ${activePortalSubTab === 'messages'
              ? `<select id="portal-channel-filter" class="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none">
                  <option value="all" ${portalFilter === 'all' ? 'selected' : ''}>كل القنوات</option>
                  <option value="تنسيق داخلي" ${portalFilter === 'تنسيق داخلي' ? 'selected' : ''}>تنسيق داخلي</option>
                  <option value="تواصل مدرسة - قسم" ${portalFilter === 'تواصل مدرسة - قسم' ? 'selected' : ''}>تواصل مدرسة - قسم</option>
                </select>`
              : ''}
          </div>

          ${activePortalSubTab === 'circulars' ? `
            <!-- Circulars Tab -->
            <div class="space-y-3">
              ${state.circulars.length === 0 ? `
                <div class="text-center py-10 text-slate-400">
                  <i data-lucide="megaphone" class="w-8 h-8 mx-auto mb-2 opacity-40"></i>
                  <p class="text-sm font-semibold">لا توجد تعميمات منشورة بعد.</p>
                </div>
              ` : state.circulars.map(c => `
                <div class="p-4 rounded-xl border ${c.urgent ? 'border-rose-200 bg-rose-50/40' : 'border-slate-200 bg-slate-50/40'}">
                  <div class="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <span class="text-[11px] font-bold ${c.urgent ? 'text-rose-700' : 'text-teal-700'}">${c.urgent ? 'عاجل' : 'تعميم'} • ${escapeHtml(c.target)}</span>
                    <span class="text-[11px] text-slate-400">${escapeHtml(c.date)}</span>
                  </div>
                  <h4 class="text-sm font-extrabold text-slate-900">${escapeHtml(c.title)}</h4>
                  <p class="text-xs text-slate-600 leading-6 mt-1 whitespace-pre-line">${escapeHtml(c.body)}</p>
                  ${renderPortalAttachmentsList(c.attachments, false)}
                  ${(() => {
                    const activeSch = (state.schools || []).filter(s => s.active !== false);
                    const rb = Array.isArray(c.readBy) ? c.readBy : [];
                    const readCount = activeSch.filter(s => rb.includes(s.id) || rb.includes(s.name)).length;
                    const myRead = currentUser.role === 'school' && (rb.includes(currentUser.entityId) || rb.includes(currentUser.name));
                    return `
                    <div class="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2 border-t border-slate-200/60">
                      <div class="flex flex-wrap items-center gap-2">
                        <p class="text-[11px] text-slate-500 font-semibold">${escapeHtml(c.author)}</p>
                        ${activeSch.length > 0 ? `<span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">اطّلعت ${readCount} / ${activeSch.length} مدرسة</span>` : ''}
                        ${currentUser.role === 'school'
                          ? (myRead
                              ? `<span class="px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[10px] font-bold">تم تأكيد اطلاعكم</span>`
                              : `<button type="button" onclick="acknowledgeCircular('${c.id}')" class="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[10px] font-bold">تأكيد الاطلاع</button>`)
                          : `<button type="button" onclick="openCircularReceiptsModal('${c.id}')" class="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold">عرض المدارس المتأخرة</button>`}
                      </div>`;
                  })()}
                    ${(currentUser.role === 'manager' || hasPerm('canPublishCircular') || c.author === currentUser.name) ? `
                      <div class="flex items-center gap-3">
                        <button type="button" onclick="openEditCircularModal('${c.id}')" class="text-[11px] text-sky-700 hover:underline font-bold inline-flex items-center gap-1"><i data-lucide="pencil" class="w-3 h-3"></i><span>تعديل</span></button>
                        <button type="button" onclick="deleteCircular('${c.id}')" class="text-[11px] text-rose-600 hover:underline font-bold inline-flex items-center gap-1"><i data-lucide="trash-2" class="w-3 h-3"></i><span>حذف</span></button>
                      </div>` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          ` : `
            <!-- Simple Messages + File Upload Tab -->
            <div class="space-y-4">
              <div id="chat-feed" class="space-y-2.5 max-h-96 overflow-y-auto pl-1">
                ${visibleMessages.length === 0 ? `
                  <div class="text-center py-10 text-slate-400">
                    <i data-lucide="message-square" class="w-8 h-8 mx-auto mb-2 opacity-40"></i>
                    <p class="text-sm font-semibold">لا توجد رسائل بعد. ابدأ بإرسال رسالة أو ملف أدناه.</p>
                  </div>
                ` : visibleMessages.map(m => `
                  <div class="p-3.5 rounded-xl border ${m.senderRole === 'manager' ? 'bg-[#0f2942] text-white border-[#0f2942]' : 'bg-slate-50 border-slate-200 text-slate-800'}">
                    <div class="flex flex-wrap items-center justify-between gap-1 text-[11px] ${m.senderRole === 'manager' ? 'text-teal-300' : 'text-slate-500'} mb-1">
                      <span class="font-bold">${escapeHtml(m.sender)} → ${escapeHtml(m.recipient)}</span>
                      <span>${escapeHtml(m.time)}${m.edited ? ' • معدّلة' : ''}</span>
                    </div>
                    ${m.text ? `<p class="text-xs leading-6 whitespace-pre-line">${escapeHtml(m.text)}</p>` : ''}
                    ${renderPortalAttachmentsList(m.attachments, m.senderRole === 'manager')}
                    ${(currentUser.role === 'manager' || m.sender === currentUser.name) ? `
                      <div class="flex items-center justify-end gap-3 mt-2 pt-2 border-t ${m.senderRole === 'manager' ? 'border-white/15' : 'border-slate-200/70'}">
                        <button type="button" onclick="openEditMessageModal('${m.id}')" class="text-[11px] ${m.senderRole === 'manager' ? 'text-teal-300 hover:text-teal-200' : 'text-sky-700 hover:underline'} font-bold inline-flex items-center gap-1"><i data-lucide="pencil" class="w-3 h-3"></i><span>تعديل</span></button>
                        <button type="button" onclick="deleteMessage('${m.id}')" class="text-[11px] ${m.senderRole === 'manager' ? 'text-rose-300 hover:text-rose-200' : 'text-rose-600 hover:underline'} font-bold inline-flex items-center gap-1"><i data-lucide="trash-2" class="w-3 h-3"></i><span>حذف</span></button>
                      </div>` : ''}
                  </div>
                `).join('')}
              </div>

              <form id="chat-form" class="space-y-2.5 pt-3 border-t border-slate-200">
                <div class="flex flex-col sm:flex-row gap-2">
                  <select id="chat-recipient" class="sm:w-60 px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none">
                    <option value="إدارة القسم">إلى: إدارة القسم / المدير</option>
                    ${state.divisions.map(d => `<option value="${escapeHtml(d.name)}">إلى: ${escapeHtml(d.name)}</option>`).join('')}
                    ${state.schools.map(s => `<option value="${escapeHtml(s.name)}">إلى: ${escapeHtml(s.name)}</option>`).join('')}
                  </select>
                  <input id="chat-input" type="text" placeholder="اكتب رسالتك هنا (أو أرفق ملفاً مباشرة)..." class="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600" />
                  <label class="px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5 shrink-0" title="إرفاق صور أو ملفات">
                    <i data-lucide="paperclip" class="w-4 h-4 text-teal-600"></i>
                    <span>ملف</span>
                    <input id="chat-file-input" type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt" class="hidden" />
                  </label>
                  <button type="submit" class="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shrink-0">إرسال</button>
                </div>
                <div id="chat-file-previews" class="grid grid-cols-1 sm:grid-cols-2 gap-2"></div>
              </form>
            </div>
          `}
        </div>
      `;

      const chFilter = document.getElementById('portal-channel-filter');
      if (chFilter) {
        chFilter.addEventListener('change', e => {
          portalFilter = e.target.value;
          renderPortalsView(container);
          if (window.lucide) lucide.createIcons();
        });
      }

      const chatFileInput = document.getElementById('chat-file-input');
      if (chatFileInput) {
        renderPendingChips(pendingChatAttachments, 'chat-file-previews', 'removePendingChatAtt');
        chatFileInput.addEventListener('change', e => {
          readFilesAsAttachments(e.target.files, pendingChatAttachments, () => {
            renderPendingChips(pendingChatAttachments, 'chat-file-previews', 'removePendingChatAtt');
            e.target.value = '';
          });
        });
      }

      const chatForm = document.getElementById('chat-form');
      if (chatForm) {
        chatForm.addEventListener('submit', e => {
          e.preventDefault();
          const text = document.getElementById('chat-input').value.trim();
          const recipient = document.getElementById('chat-recipient').value;
          if (!text && pendingChatAttachments.length === 0) {
            showToast('اكتب رسالة أو أرفق ملفاً قبل الإرسال', 'warning');
            return;
          }
          state.messages.push({
            id: 'MSG-' + Date.now(),
            channel: currentUser.role === 'school' ? 'تواصل مدرسة - قسم' : 'تنسيق داخلي',
            sender: currentUser.name,
            senderRole: currentUser.role,
            recipient,
            text,
            attachments: pendingChatAttachments.slice(),
            time: nowStr()
          });
          const attCount = pendingChatAttachments.length;
          pendingChatAttachments = [];
          addAudit('رسالة تنسيق', `إرسال رسالة من ${currentUser.name} إلى ${recipient}${attCount ? ` مع ${attCount} مرفق` : ''}`);
          saveState();
          renderPortalsView(container);
          if (window.lucide) lucide.createIcons();
          showToast('تم الإرسال بنجاح');
        });
      }
    }

    let divisionSearchQ = '';
    let schoolSearchQ = '';

    function renderEntityUsersList(entityId) {
      const entityUsers = state.users.filter(x => x.entityId === entityId);
      if (!entityUsers.length) return '<p class="text-[11px] text-slate-400">لا توجد يوزرات مضافة بعد.</p>';
      return entityUsers.map(u => `
        <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs ${u.active === false ? 'opacity-60' : ''}">
          <div class="min-w-0">
            <p class="font-bold text-slate-900 truncate">${escapeHtml(u.name)} <span class="text-[10px] font-normal text-slate-500">(${escapeHtml(u.roleLabel)})</span></p>
            <p class="text-[11px] font-mono text-[#0f2942] mt-0.5">User: <strong>${escapeHtml(u.username)}</strong> | Pass: <strong title="مخفية للأمان — استخدم زر النسخ أو التعديل">••••••••</strong></p>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button type="button" onclick="copyText('اسم المستخدم: ${escapeHtml(u.username)}\nكلمة المرور: ${escapeHtml(u.password)}')" class="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-teal-50 text-teal-700" title="نسخ بيانات الدخول"><i data-lucide="copy" class="w-3.5 h-3.5"></i></button>
            <button type="button" onclick="toggleSingleUserActive('${u.id}')" class="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-amber-50 ${u.active === false ? 'text-emerald-700' : 'text-amber-700'}" title="${u.active === false ? 'تفعيل' : 'تعطيل'}"><i data-lucide="${u.active === false ? 'check-circle' : 'ban'}" class="w-3.5 h-3.5"></i></button>
            <button type="button" onclick="deleteSingleUser('${u.id}')" class="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-rose-50 text-rose-600" title="حذف اليوزر"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
          </div>
        </div>
      `).join('');
    }

    function getDivKind(d) {
      return d.type || (String(d.name || '').startsWith('وحدة') ? 'وحدة' : 'شعبة');
    }

    function renderDivisionsCards() {
      const grid = document.getElementById('divisions-grid');
      if (!grid) return;
      const q = divisionSearchQ.trim().toLowerCase();
      const all = state.divisions || [];
      const matches = d => !q || String(d.name || '').toLowerCase().includes(q) || String(d.head || '').toLowerCase().includes(q);

      const mainDivs = all.filter(d => getDivKind(d) === 'شعبة' && !d.parentDivisionId);
      const nestedByParent = {};
      const standaloneUnits = [];
      all.forEach(d => {
        if (getDivKind(d) === 'شعبة' && !d.parentDivisionId) return;
        if (d.parentDivisionId && all.some(p => p.id === d.parentDivisionId)) {
          if (!nestedByParent[d.parentDivisionId]) nestedByParent[d.parentDivisionId] = [];
          nestedByParent[d.parentDivisionId].push(d);
        } else {
          standaloneUnits.push(d);
        }
      });

      const visibleDivs = mainDivs.filter(d => matches(d) || (nestedByParent[d.id] || []).some(matches));
      const visibleStandalone = standaloneUnits.filter(matches);

      if (visibleDivs.length === 0 && visibleStandalone.length === 0) {
        grid.innerHTML = '<div class="col-span-full glass-card rounded-2xl p-8 text-center text-slate-400 text-sm">لا توجد شعب أو وحدات مطابقة للبحث.</div>';
        return;
      }

      const renderUnitRow = (u) => {
        const uAssigned = state.letters.filter(l => l.direction === 'incoming' && l.toEntityId === u.id).length;
        const uUsers = state.users.filter(x => x.entityId === u.id).length;
        return `
          <div class="rounded-xl bg-white border border-slate-200 p-3 space-y-2">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200">وحدة فرعية</span>
                  <span class="text-xs font-extrabold text-slate-900">${escapeHtml(u.name)}</span>
                </div>
                <p class="text-[11px] text-slate-500 mt-0.5">المسؤول: <strong class="text-slate-700">${escapeHtml(u.head || 'غير محدد')}</strong> • محال: ${uAssigned}</p>
              </div>
              <div class="flex items-center gap-1 text-[10px] font-bold shrink-0">
                <button type="button" onclick="openDivisionTabsModal('${u.id}')" class="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200">النوافذ</button>
                <button type="button" onclick="openAddEntityUserModal('division', '${u.id}', '${escapeHtml(u.name)}')" class="px-2 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800">+ يوزر (${uUsers})</button>
                <button type="button" onclick="openEditDivisionModal('${u.id}')" class="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700">تعديل</button>
                <button type="button" onclick="deleteDivision('${u.id}')" class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700">حذف</button>
              </div>
            </div>
            <div class="space-y-1">${renderEntityUsersList(u.id)}</div>
          </div>
        `;
      };

      const divCardsHtml = visibleDivs.map(d => {
        const assigned = state.letters.filter(l => l.direction === 'incoming' && l.toEntityId === d.id).length;
        const open = state.letters.filter(l => l.direction === 'incoming' && l.toEntityId === d.id && !['original_received', 'returned', 'archived'].includes(l.status)).length;
        const uCount = state.users.filter(x => x.entityId === d.id).length;
        const children = (nestedByParent[d.id] || []).filter(c => !q || matches(d) || matches(c));
        return `
          <div class="glass-card rounded-2xl p-5 flex flex-col justify-between gap-4 border-r-4 border-r-sky-600">
            <div class="space-y-3">
              <div class="flex items-start justify-between gap-2">
                <div class="flex items-center gap-2.5">
                  <div class="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0"><i data-lucide="building-2" class="w-5 h-5"></i></div>
                  <div>
                    <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200">شعبة رئيسية</span>
                    <h4 class="text-base font-extrabold text-slate-900 mt-0.5">${escapeHtml(d.name)}</h4>
                  </div>
                </div>
                <span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 shrink-0">محال: ${assigned} | مفتوح: ${open}</span>
              </div>
              <p class="text-xs text-slate-500">المسؤول: <strong class="text-slate-700">${escapeHtml(d.head || 'غير محدد')}</strong> ${d.phone ? `• ${escapeHtml(d.phone)}` : ''}</p>
              <div class="space-y-2">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-extrabold text-slate-700">يوزرات الشعبة (${uCount})</span>
                  <button type="button" onclick="openAddEntityUserModal('division', '${d.id}', '${escapeHtml(d.name)}')" class="text-[11px] font-bold text-teal-700 hover:underline flex items-center gap-1"><i data-lucide="user-plus" class="w-3.5 h-3.5"></i><span>إضافة يوزر</span></button>
                </div>
                <div class="space-y-1.5">${renderEntityUsersList(d.id)}</div>
              </div>

              <div class="rounded-xl bg-slate-50/90 border border-slate-200 p-3 space-y-2.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-extrabold text-[#0f2942]">الوحدات التابعة للشعبة (${children.length})</span>
                  <button type="button" onclick="openAddDivisionModal('${d.id}')" class="px-2.5 py-1 rounded-lg bg-[#0f2942] hover:bg-[#1a3f63] text-white text-[10px] font-bold">+ وحدة تابعة</button>
                </div>
                ${children.length === 0
                  ? `<p class="text-[11px] text-slate-400">لا توجد وحدات فرعية مضافة داخل هذه الشعبة بعد.</p>`
                  : `<div class="space-y-2">${children.map(renderUnitRow).join('')}</div>`}
              </div>
            </div>
            <div class="flex gap-2 pt-3 border-t border-slate-100">
              <button onclick="openDivisionTabsModal('${d.id}')" class="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold">النوافذ</button>
              <button onclick="openEditDivisionModal('${d.id}')" class="flex-1 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold">تعديل البيانات</button>
              <button onclick="deleteDivision('${d.id}')" class="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold">حذف</button>
            </div>
          </div>
        `;
      }).join('');

      const standaloneHtml = visibleStandalone.length === 0 ? '' : `
        <div class="col-span-full pt-2">
          <h3 class="text-sm font-extrabold text-slate-800 mb-3 flex items-center gap-2">
            <span class="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
            <span>الوحدات المستقلة / الأخرى (${visibleStandalone.length})</span>
          </h3>
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            ${visibleStandalone.map(d => {
              const assigned = state.letters.filter(l => l.direction === 'incoming' && l.toEntityId === d.id).length;
              const open = state.letters.filter(l => l.direction === 'incoming' && l.toEntityId === d.id && !['original_received', 'returned', 'archived'].includes(l.status)).length;
              const uCount = state.users.filter(x => x.entityId === d.id).length;
              return `
                <div class="glass-card rounded-2xl p-5 flex flex-col justify-between gap-4 border-r-4 border-r-amber-500">
                  <div>
                    <div class="flex items-start justify-between gap-2 mb-3">
                      <div class="flex items-center gap-2.5">
                        <div class="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0"><i data-lucide="layers" class="w-5 h-5"></i></div>
                        <div>
                          <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">وحدة مستقلة</span>
                          <h4 class="text-base font-extrabold text-slate-900 mt-0.5">${escapeHtml(d.name)}</h4>
                        </div>
                      </div>
                      <span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 shrink-0">محال: ${assigned} | مفتوح: ${open}</span>
                    </div>
                    <p class="text-xs text-slate-500 mb-3">المسؤول: <strong class="text-slate-700">${escapeHtml(d.head || 'غير محدد')}</strong> ${d.phone ? `• ${escapeHtml(d.phone)}` : ''}</p>
                    <div class="space-y-2">
                      <div class="flex items-center justify-between">
                        <span class="text-xs font-extrabold text-slate-700">يوزرات الوحدة (${uCount})</span>
                        <button type="button" onclick="openAddEntityUserModal('division', '${d.id}', '${escapeHtml(d.name)}')" class="text-[11px] font-bold text-teal-700 hover:underline flex items-center gap-1"><i data-lucide="user-plus" class="w-3.5 h-3.5"></i><span>إضافة يوزر جديد</span></button>
                      </div>
                      <div class="space-y-1.5">${renderEntityUsersList(d.id)}</div>
                    </div>
                  </div>
                  <div class="flex gap-2 pt-3 border-t border-slate-100">
                    <button onclick="openDivisionTabsModal('${d.id}')" class="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold">النوافذ</button>
                    <button onclick="openEditDivisionModal('${d.id}')" class="flex-1 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold">تعديل البيانات / ربط بشعبة</button>
                    <button onclick="deleteDivision('${d.id}')" class="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold">حذف</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;

      grid.innerHTML = divCardsHtml + standaloneHtml;
      if (window.lucide) lucide.createIcons();
    }

    function renderDivisionsView(container) {
      container.innerHTML = `
        <div class="glass-card rounded-2xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div class="relative flex-1">
            <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute right-3 top-3"></i>
            <input id="search-divisions" type="text" value="${escapeHtml(divisionSearchQ)}" placeholder="بحث باسم الشعبة أو الوحدة أو المسؤول..." class="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600" />
          </div>
          <div class="text-xs font-bold text-slate-600 shrink-0">الإجمالي: ${state.divisions.length} شعبة/وحدة • ${state.users.filter(u => u.role === 'division').length} يوزر دخول</div>
        </div>
        <div id="divisions-grid" class="grid grid-cols-1 lg:grid-cols-2 gap-4"></div>
      `;
      renderDivisionsCards();
      document.getElementById('search-divisions').addEventListener('input', e => {
        divisionSearchQ = e.target.value;
        renderDivisionsCards();
      });
    }

    function renderSchoolsCards() {
      const grid = document.getElementById('schools-grid');
      if (!grid) return;
      const q = schoolSearchQ.trim().toLowerCase();
      const filtered = state.schools.filter(s => !q || s.name.toLowerCase().includes(q) || (s.principal || '').toLowerCase().includes(q) || (s.stage || '').toLowerCase().includes(q));
      grid.innerHTML = filtered.length === 0 ? '<div class="col-span-full glass-card rounded-2xl p-8 text-center text-slate-400 text-sm">لا توجد مدارس مطابقة للبحث.</div>' : filtered.map(s => {
        const sentCount = state.letters.filter(l => l.fromEntityId === s.id).length;
        const recvCount = state.letters.filter(l => l.toEntityId === s.id).length;
        const isActive = s.active !== false;
        const uCount = state.users.filter(x => x.entityId === s.id).length;
        return `
          <div class="glass-card rounded-2xl p-5 flex flex-col justify-between gap-4 ${!isActive ? 'opacity-75 border-rose-200' : ''}">
            <div>
              <div class="flex items-start justify-between gap-2 mb-3">
                <div class="flex items-center gap-2.5">
                  <div class="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0"><i data-lucide="school" class="w-5 h-5"></i></div>
                  <div>
                    <div class="flex items-center gap-1">
                      <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">${escapeHtml(s.stage)}</span>
                      <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}">${isActive ? 'نشطة' : 'معطّلة'}</span>
                    </div>
                    <h4 class="text-base font-extrabold text-slate-900 mt-0.5">${escapeHtml(s.name)}</h4>
                  </div>
                </div>
                <span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 shrink-0">وارد: ${sentCount} | صادر: ${recvCount}</span>
              </div>
              <p class="text-xs text-slate-500 mb-3">مدير المدرسة: <strong class="text-slate-700">${escapeHtml(s.principal)}</strong> ${s.phone ? `• ${escapeHtml(s.phone)}` : ''}</p>
              <div class="space-y-2">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-extrabold text-slate-700">يوزرات المدرسة (${uCount})</span>
                  <button type="button" onclick="openAddEntityUserModal('school', '${s.id}', '${escapeHtml(s.name)}')" class="text-[11px] font-bold text-teal-700 hover:underline flex items-center gap-1"><i data-lucide="user-plus" class="w-3.5 h-3.5"></i><span>إضافة يوزر جديد</span></button>
                </div>
                <div class="space-y-1.5">${renderEntityUsersList(s.id)}</div>
              </div>
            </div>
            <div class="space-y-2 pt-3 border-t border-slate-100">
              <div class="grid grid-cols-2 gap-1.5">
                <button onclick="openIssueLetterModal('${s.id}')" class="py-2 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-[11px] font-bold flex items-center justify-center gap-1">
                  <i data-lucide="send" class="w-3.5 h-3.5"></i><span>كتاب مباشر</span>
                </button>
                <button onclick="openSchoolProfileModal('${s.id}')" class="py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold flex items-center justify-center gap-1">
                  <i data-lucide="id-card" class="w-3.5 h-3.5"></i><span>سجل المدرسة</span>
                </button>
              </div>
              <div class="flex gap-1.5">
                <button onclick="openEditSchoolModal('${s.id}')" class="flex-1 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-[11px] font-bold">تعديل</button>
                <button onclick="toggleSchoolActive('${s.id}')" class="flex-1 py-1.5 rounded-lg ${isActive ? 'bg-amber-50 text-amber-800 hover:bg-amber-100' : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'} text-[11px] font-bold">${isActive ? 'تعطيل' : 'تفعيل'}</button>
                <button onclick="deleteSchool('${s.id}')" class="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold">حذف</button>
              </div>
            </div>
          </div>
        `;
      }).join('');
      if (window.lucide) lucide.createIcons();
    }

    function renderSchoolsView(container) {
      container.innerHTML = `
        <div class="glass-card rounded-2xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div class="relative flex-1">
            <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute right-3 top-3"></i>
            <input id="search-schools" type="text" value="${escapeHtml(schoolSearchQ)}" placeholder="بحث باسم المدرسة أو المدير أو المرحلة..." class="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600" />
          </div>
          <div class="text-xs font-bold text-slate-600 shrink-0">الإجمالي: ${state.schools.length} مدرسة • ${state.users.filter(u => u.role === 'school').length} يوزر دخول</div>
        </div>
        <div id="schools-grid" class="grid grid-cols-1 lg:grid-cols-2 gap-4"></div>
      `;
      renderSchoolsCards();
      document.getElementById('search-schools').addEventListener('input', e => {
        schoolSearchQ = e.target.value;
        renderSchoolsCards();
      });
    }

    function renderAuditView(container) {
      const divStats = state.divisions.map(d => {
        const assigned = state.letters.filter(l => l.direction === 'incoming' && l.toEntityId === d.id);
        const done = assigned.filter(l => ['completed_by_division', 'original_received', 'archived'].includes(l.status)).length;
        const open = assigned.filter(l => ['endorsed_waiting_original', 'in_progress'].includes(l.status)).length;
        const overdue = assigned.filter(isOverdue).length;
        const rate = assigned.length > 0 ? Math.round((done / assigned.length) * 100) : 100;
        return { name: d.name, head: d.head, total: assigned.length, done, open, overdue, rate };
      });
      container.innerHTML = `
        <div class="glass-card rounded-2xl overflow-hidden">
          <div class="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <h3 class="text-sm font-extrabold text-slate-900">تقرير أداء الشُعب والوحدات والالتزام بالمهل (SLA)</h3>
            <span class="text-[11px] text-slate-500 font-semibold">حوكمة ورقابة إدارية</span>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-right text-xs">
              <thead class="bg-white border-b border-slate-200 text-slate-600">
                <tr>
                  <th class="px-4 py-2.5 font-bold">الشعبة / الوحدة</th>
                  <th class="px-4 py-2.5 font-bold">المحال</th>
                  <th class="px-4 py-2.5 font-bold">المنجز</th>
                  <th class="px-4 py-2.5 font-bold">قيد المتابعة</th>
                  <th class="px-4 py-2.5 font-bold">المتأخر</th>
                  <th class="px-4 py-2.5 font-bold">نسبة الإنجاز</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${divStats.map(ds => `
                  <tr>
                    <td class="px-4 py-2.5"><div class="font-bold text-slate-900">${escapeHtml(ds.name)}</div><div class="text-[11px] text-slate-400">${escapeHtml(ds.head || '')}</div></td>
                    <td class="px-4 py-2.5 font-bold">${ds.total}</td>
                    <td class="px-4 py-2.5 font-bold text-emerald-700">${ds.done}</td>
                    <td class="px-4 py-2.5 font-bold text-sky-700">${ds.open}</td>
                    <td class="px-4 py-2.5 font-bold ${ds.overdue > 0 ? 'text-rose-600' : 'text-slate-400'}">${ds.overdue}</td>
                    <td class="px-4 py-2.5">
                      <div class="flex items-center gap-2">
                        <div class="flex-1 max-w-[90px] h-2 rounded-full bg-slate-200 overflow-hidden"><div class="h-full bg-teal-600" style="width:${ds.rate}%"></div></div>
                        <span class="font-bold text-slate-800">${ds.rate}%</span>
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="glass-card rounded-2xl overflow-hidden">
          <div class="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-sm font-extrabold text-slate-900">سجل الإجراءات والتدقيق (${(state.auditLogs || []).length})</h3>
            ${canResetAuditLog() ? `
              <button type="button" onclick="openResetAuditLogModal()" class="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5">
                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i><span>تصفير سجل الرقابة بالكامل</span>
              </button>
            ` : ''}
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-right text-sm">
              <thead class="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th class="px-4 py-3 font-bold">الوقت والتاريخ</th>
                  <th class="px-4 py-3 font-bold">المنفّذ</th>
                  <th class="px-4 py-3 font-bold">نوع الإجراء</th>
                  <th class="px-4 py-3 font-bold">التفاصيل</th>
                  ${canResetAuditLog() ? '<th class="px-4 py-3 font-bold text-center">إجراء</th>' : ''}
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${(() => { const _am = paginateList(state.auditLogs, auditPage); auditPage = _am.page; window.__lastAuditMeta = _am; return _am.items; })().length === 0 ? `<tr><td colspan="${canResetAuditLog() ? 5 : 4}" class="text-center py-8 text-xs text-slate-400">لا توجد إجراءات مسجلة في السجل بعد.</td></tr>` : window.__lastAuditMeta.items.map((a, i) => {
                  const globalIdx = (window.__lastAuditMeta.start || ((window.__lastAuditMeta.page - 1) * 15)) + i;
                  return `
                  <tr class="hover:bg-slate-50/70">
                    <td class="px-4 py-3 whitespace-nowrap font-mono text-xs text-slate-500">${escapeHtml(a.time)}</td>
                    <td class="px-4 py-3 whitespace-nowrap font-bold text-slate-800 text-xs">${escapeHtml(a.actor)}</td>
                    <td class="px-4 py-3 whitespace-nowrap"><span class="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 text-[11px] font-bold">${escapeHtml(a.action)}</span></td>
                    <td class="px-4 py-3 text-xs text-slate-600">${escapeHtml(a.detail)}</td>
                    ${canResetAuditLog() ? `<td class="px-4 py-3 text-center whitespace-nowrap"><button type="button" onclick="deleteSingleAuditLog(${globalIdx})" class="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold">حذف</button></td>` : ''}
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
          ${renderPagerHTML(window.__lastAuditMeta || paginateList(state.auditLogs, 1), 'setAuditPage')}
        </div>
      `;
    }

    function renderSettingsView(container) {
      if (!currentUser || currentUser.role !== 'manager') {
        container.innerHTML = `
        <div class="glass-card rounded-2xl p-5 border-r-4 border-r-teal-500 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="text-sm font-extrabold text-slate-900 flex items-center gap-2"><i data-lucide="bell-ring" class="w-4 h-4 text-teal-600"></i><span>إشعارات وتنبيهات الجهاز (Desktop / Mobile)</span></h3>
            <p class="text-[11px] text-slate-500 mt-0.5">الحالة الحالية: <strong>${('Notification' in window) ? (Notification.permission === 'granted' ? 'مفعّلة ✅' : (Notification.permission === 'denied' ? 'مرفوضة من المتصفح' : 'غير مفعّلة بعد')) : 'غير مدعومة'}</strong></p>
          </div>
          <button type="button" onclick="enableBrowserNotifications()" class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold">تفعيل / اختبار التنبيهات</button>
        </div>
<div class="glass-card rounded-2xl p-8 text-center text-rose-700 font-bold text-sm">هذه الصفحة مخصّصة لمدير القسم فقط لتعديل الترويسة الرسمية وإعدادات النظام.</div>`;
        return;
      }
      container.innerHTML = `
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="glass-card rounded-2xl p-6">
            <h3 class="text-base font-extrabold text-slate-900 mb-4 flex items-center gap-2">
              <i data-lucide="file-text" class="w-4 h-4 text-teal-600"></i>
              <span>إعدادات الهوية والترويسة (تظهر في الدخول والقائمة والكتب)</span>
            </h3>
            <form id="settings-form" class="space-y-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">اسم الوزارة / المديرية</label>
                <input id="set-ministry" type="text" required value="${escapeHtml(state.settings.ministryLine)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600" />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">اسم القسم</label>
                <input id="set-dept" type="text" required value="${escapeHtml(state.settings.departmentName)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600" />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">اسم مدير القسم (المعتمد)</label>
                <input id="set-manager" type="text" required value="${escapeHtml(state.settings.managerName)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600" />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">تذييل الكتاب الرسمي</label>
                <textarea id="set-footer" rows="2" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:border-teal-600">${escapeHtml(state.settings.officialFooter)}</textarea>
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">رابط منصة راتبي (يظهر لجميع الموظفين والمدارس)</label>
                <input id="set-ratibi-url" type="url" dir="ltr" value="${escapeHtml(state.settings.ratibiUrl || '')}" placeholder="https://..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono outline-none focus:border-teal-600" />
              </div>
              <button type="submit" class="px-5 py-2.5 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold">حفظ الإعدادات</button>
            </form>
          </div>

          <div class="glass-card rounded-2xl p-6">
            <h3 class="text-base font-extrabold text-slate-900 mb-4 flex items-center gap-2">
              <i data-lucide="stamp" class="w-4 h-4 text-amber-600"></i>
              <span>إدارة صيغ التهميش الجاهزة (بضغطة زر)</span>
            </h3>
            <div class="space-y-2 mb-4">
              ${state.quickStamps.map((st, idx) => `
                <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-teal-50/70 border border-teal-200 text-xs font-bold text-teal-900">
                  <span>«${escapeHtml(st)}»</span>
                  <button type="button" onclick="removeQuickStamp(${idx})" class="text-rose-600 hover:bg-rose-100 p-1 rounded-lg"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
                </div>
              `).join('')}
            </div>
            <form id="add-stamp-form" class="flex gap-2">
              <input id="new-stamp-text" type="text" required placeholder="أضف صيغة تهميش جديدة..." class="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:border-teal-600" />
              <button type="submit" class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shrink-0">إضافة</button>
            </form>
          </div>
        </div>
      `;

      const backupInfo = getBackupStatusInfo();
      const backupBadge = backupInfo.intervalDays === 0
        ? '<span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600">التذكير متوقف</span>'
        : backupInfo.isDue
          ? '<span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">مطلوب تنزيل نسخة</span>'
          : `<span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">مُحدّث (التذكير بعد ${backupInfo.daysLeft} يوم)</span>`;
      const backupSection = document.createElement('div');
      backupSection.className = 'glass-card rounded-2xl p-6 mt-6';
      backupSection.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h3 class="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <i data-lucide="hard-drive-download" class="w-4 h-4 text-[#0f2942]"></i>
            <span>النسخ الاحتياطي الكامل والاستعادة (JSON Backup)</span>
          </h3>
          ${backupBadge}
        </div>
        <p class="text-xs text-slate-500 mb-3">احفظ نسخة كاملة من جميع الكتب والمدارس والشُعب والصلاحيات وسجل الرقابة أو استعدها في أي وقت.</p>
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 mb-4 text-xs">
          <div class="text-slate-700">
            <span class="font-bold">آخر نسخة احتياطية:</span> ${backupInfo.lastFormatted}
          </div>
          <label class="flex items-center gap-2 text-slate-700 font-bold">
            <span>التذكير التلقائي للمدير:</span>
            <select id="select-backup-interval" class="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800">
              <option value="7" ${backupInfo.intervalDays === 7 ? 'selected' : ''}>كل 7 أيام (أسبوعياً)</option>
              <option value="3" ${backupInfo.intervalDays === 3 ? 'selected' : ''}>كل 3 أيام</option>
              <option value="14" ${backupInfo.intervalDays === 14 ? 'selected' : ''}>كل 14 يوماً</option>
              <option value="30" ${backupInfo.intervalDays === 30 ? 'selected' : ''}>كل 30 يوماً (شهرياً)</option>
              <option value="0" ${backupInfo.intervalDays === 0 ? 'selected' : ''}>إيقاف التذكير</option>
            </select>
          </label>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <button type="button" id="btn-backup-json" class="px-4 py-2.5 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold flex items-center gap-1.5">
            <i data-lucide="download" class="w-4 h-4"></i><span>تحميل نسخة احتياطية JSON</span>
          </button>
          <button type="button" onclick="exportAllUsersCSV()" class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5">
            <i data-lucide="file-spreadsheet" class="w-4 h-4"></i><span>تصدير قائمة اليوزرات والمسجلين (Excel / CSV)</span>
          </button>
          <label class="px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer">
            <i data-lucide="upload" class="w-4 h-4"></i><span>استعادة من ملف JSON</span>
            <input id="input-restore-json" type="file" accept=".json" class="hidden" />
          </label>
        </div>
      `;
      container.appendChild(backupSection);
      document.getElementById('btn-backup-json').addEventListener('click', () => downloadJSONBackup(false));
      document.getElementById('input-restore-json').addEventListener('change', handleJSONRestore);
      document.getElementById('select-backup-interval').addEventListener('change', e => {
        state.settings.backupReminderDays = Number(e.target.value);
        saveState();
        renderSettingsView(container);
        showToast('تم تحديث مدة تذكير النسخ الاحتياطي');
      });
      if (window.lucide) lucide.createIcons();

      document.getElementById('settings-form').addEventListener('submit', e => {
        e.preventDefault();
        state.settings.ministryLine = document.getElementById('set-ministry').value.trim();
        state.settings.departmentName = document.getElementById('set-dept').value.trim();
        state.settings.managerName = document.getElementById('set-manager').value.trim();
        state.settings.officialFooter = document.getElementById('set-footer').value.trim();
        state.settings.ratibiUrl = document.getElementById('set-ratibi-url').value.trim();
        addAudit('تحديث إعدادات القسم', `تعديل الترويسة الرسمية إلى: ${state.settings.ministryLine} / ${state.settings.departmentName}`);
        saveState();
        syncBranding();
        renderSidebar();
        showToast('تم حفظ إعدادات الترويسة الرسمية بنجاح');
      });

      document.getElementById('add-stamp-form').addEventListener('submit', e => {
        e.preventDefault();
        const txt = document.getElementById('new-stamp-text').value.trim();
        if (!txt) return;
        state.quickStamps.push(txt);
        addAudit('إضافة ختم تهميش', `إضافة صيغة: ${txt}`);
        saveState();
        renderSettingsView(container);
        if (window.lucide) lucide.createIcons();
        showToast('تمت إضافة صيغة التهميش');
      });
    }

    function removeQuickStamp(idx) {
      if (state.quickStamps.length <= 1) {
        showToast('يجب الإبقاء على صيغة تهميش واحدة على الأقل', 'warning');
        return;
      }
      state.quickStamps.splice(idx, 1);
      saveState();
      renderCurrentTab();
      showToast('تم حذف صيغة التهميش', 'info');
    }

    function renderSchoolInbox(container) {
      const list = state.letters.filter(l => l.direction === 'outgoing' && (letterMatchesEntity(l, currentUser.entityId) || l.toEntityId === 'ALL' || (currentUser.name && l.toName === currentUser.name)));
      const mySent = state.letters.filter(l => l.direction === 'incoming' && l.fromEntityId === currentUser.entityId);
      const returnedCount = mySent.filter(l => l.status === 'returned').length;
      container.innerHTML = `
        ${list.filter(l => !l.schoolAcknowledged).length > 0 ? `
          <div class="glass-card rounded-2xl p-4 border-r-4 border-r-amber-500 bg-amber-50/70 flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-2.5 text-amber-900">
              <i data-lucide="bell-ring" class="w-5 h-5 text-amber-600 shrink-0"></i>
              <div class="text-xs sm:text-sm font-extrabold">لديكم (${list.filter(l => !l.schoolAcknowledged).length}) كتاب وارد جديد بانتظار تأكيد الاستلام!</div>
            </div>
            <button type="button" onclick="document.getElementById('school-incoming-list')?.scrollIntoView({behavior:'smooth'})" class="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold">مراجعة واستلام الآن</button>
          </div>
        ` : ''}

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="glass-card rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p class="text-xs font-bold text-slate-500">كتب صادرة لمدرستكم</p>
              <p class="text-3xl font-extrabold text-[#0f2942] mt-1">${list.length}</p>
            </div>
            <div class="w-11 h-11 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center"><i data-lucide="mail-open" class="w-5 h-5"></i></div>
          </div>
          <div class="glass-card rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p class="text-xs font-bold text-slate-500">كتب مرفوعة للقسم</p>
              <p class="text-3xl font-extrabold text-teal-700 mt-1">${mySent.length}</p>
            </div>
            <div class="w-11 h-11 rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center"><i data-lucide="upload-cloud" class="w-5 h-5"></i></div>
          </div>
          <div class="glass-card rounded-2xl p-5 flex items-center justify-between ${returnedCount > 0 ? 'border-r-4 border-r-rose-500' : ''}">
            <div>
              <p class="text-xs font-bold text-slate-500">مُرجَعة للاستيفاء</p>
              <p class="text-3xl font-extrabold ${returnedCount > 0 ? 'text-rose-600' : 'text-slate-700'} mt-1">${returnedCount}</p>
            </div>
            <div class="w-11 h-11 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center"><i data-lucide="rotate-ccw" class="w-5 h-5"></i></div>
          </div>
        </div>

        <div class="glass-card rounded-2xl p-5">
          <h3 id="school-incoming-list" class="text-base font-extrabold text-slate-900 mb-4">الكتب الرسمية الواردة من إدارة القسم</h3>
          <div class="space-y-3">
            ${list.length === 0 ? '<p class="text-sm text-slate-400 text-center py-6">لا توجد كتب واردة حالياً.</p>' : list.map(l => `
              <div class="p-4 rounded-xl border ${l.schoolAcknowledged ? 'border-slate-200 bg-white' : 'border-sky-300 bg-sky-50/40'} flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div class="flex flex-wrap items-center gap-2 mb-1">
                    <span class="font-mono text-xs font-bold text-slate-700">صادر ${escapeHtml(l.bookNo)}</span>
                    ${priorityBadge(l.priority)}
                    ${statusBadge(l)}
                  </div>
                  <h4 class="text-sm font-extrabold text-slate-900">${escapeHtml(l.subject)}</h4>
                  <p class="text-xs text-slate-500 mt-0.5">${escapeHtml(l.bookDate)} • ${escapeHtml(l.attachmentName || 'بدون مرفق')}</p>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  ${!l.schoolAcknowledged ? `
                    <button onclick="acknowledgeSchoolLetter('${l.id}')" class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1">
                      <i data-lucide="check-check" class="w-3.5 h-3.5"></i><span>تأكيد الاستلام</span>
                    </button>
                  ` : ''}
                  <button onclick="startReplyToLetter('${l.id}')" class="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold">رد رسمي</button>
                  <button onclick="openLetterDetail('${l.id}')" class="px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold">فتح الكتاب</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="glass-card rounded-2xl p-5">
          <h3 class="text-base font-extrabold text-slate-900 mb-4">متابعة الكتب التي رفعتها المدرسة للقسم</h3>
          <div class="space-y-2.5">
            ${mySent.length === 0 ? '<p class="text-sm text-slate-400 text-center py-4">لم ترفع المدرسة كتباً بعد.</p>' : mySent.map(l => `
              <div class="p-3.5 rounded-xl border ${l.status === 'returned' ? 'border-rose-300 bg-rose-50/40' : 'border-slate-200'} flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span class="font-mono text-xs font-bold text-slate-600">كتاب ${escapeHtml(l.bookNo)}</span>
                  <span class="mx-1 text-slate-300">|</span>
                  <span class="text-sm font-bold text-slate-900">${escapeHtml(l.subject)}</span>
                  <p class="text-xs text-slate-500 mt-0.5">موجه إلى: ${escapeHtml(l.toName)}</p>
                  ${l.endorsementText ? `<p class="text-xs font-bold text-teal-700 mt-1">تهميش المدير: «${escapeHtml(l.endorsementText)}»</p>` : ''}
                  ${l.divisionNote ? `<p class="text-xs font-semibold text-sky-700 mt-0.5">موقف الشعبة: ${escapeHtml(l.divisionNote)}</p>` : ''}
                  ${l.returnReason ? `<p class="text-xs font-bold text-rose-700 mt-0.5">سبب الإرجاع للاستيفاء: ${escapeHtml(l.returnReason)}</p>` : ''}
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  ${l.status === 'returned' ? `<button onclick="resubmitSchoolLetter('${l.id}')" class="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold">إعادة إرسال</button>` : ''}
                  ${statusBadge(l)}
                  <button onclick="openLetterDetail('${l.id}')" class="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-700">عرض</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    window.__pendingReplyToLetter = null;
    function startReplyToLetter(letterId) {
      const l = (state.letters || []).find(x => x.id === letterId);
      if (!l) return;
      window.__pendingReplyToLetter = { id: l.id, bookNo: l.bookNo, bookDate: l.bookDate, subject: l.subject };
      closeModal();
      activeTab = 'school_upload';
      renderSidebar();
      renderCurrentTab();
      setTimeout(() => {
        const subj = document.getElementById('up-subject');
        const body = document.getElementById('up-body');
        if (subj && !subj.value) subj.value = `رد على كتابكم المرقم ${l.bookNo} (${l.subject})`;
        if (body && !body.value) body.value = `إشارة إلى كتابكم المرقم (${l.bookNo}) في ${l.bookDate}، نود إعلامكم بالتالي:\n`;
        showToast(`تم ربط الرد بالكتاب المرقم ${l.bookNo}`);
      }, 60);
    }

    function renderSchoolUpload(container) {
      container.innerHTML = `
        <div class="glass-card rounded-2xl p-6 max-w-3xl">
          <form id="school-upload-form" class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">رقم الكتاب الرسمي</label>
                <input id="up-bookno" type="text" required placeholder="مثال: 518" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600" />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">تاريخ الكتاب</label>
                <input id="up-bookdate" type="date" required value="${todayDateStr()}" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600" />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">توجيه إلى الشعبة أو الوحدة</label>
                <select id="up-division" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white outline-none focus:border-teal-600">
                  ${state.divisions.map(d => `<option value="${d.id}">${escapeHtml(d.name)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">درجة الأهمية</label>
                <select id="up-priority" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white outline-none focus:border-teal-600">
                  <option value="normal">عادي</option>
                  <option value="urgent">عاجل</option>
                  <option value="secret">سري ومحدود</option>
                </select>
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">موضوع الكتاب</label>
              <input id="up-subject" type="text" required placeholder="اكتب موضوع الكتاب الرسمي بوضوح..." class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600" />
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">متن الكتاب / الملاحظات</label>
              <textarea id="up-body" rows="4" required placeholder="اكتب تفاصيل الكتاب أو التوضيح المختصر لحين وصول النسخة الورقية الرسمية..." class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600"></textarea>
            </div>

            <div class="space-y-3">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">رفع صور وملفات متعددة (JPG, PNG, PDF, Word, Excel)</label>
                  <label class="flex flex-col items-center justify-center gap-1.5 p-4 rounded-xl border-2 border-dashed border-teal-400 bg-teal-50/40 hover:bg-teal-50 cursor-pointer transition text-center">
                    <i data-lucide="image-plus" class="w-6 h-6 text-teal-600"></i>
                    <span class="text-xs font-bold text-teal-900">اضغط لاختيار صور أو ملفات (يمكن أكثر من ملف)</span>
                    <span class="text-[10px] text-slate-500">الحد التجريبي للمعاينة: 2 MB لكل ملف</span>
                    <input id="up-file" type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt" class="hidden" />
                  </label>
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">أو رابط Google Drive للملفات الكبيرة</label>
                  <input id="up-drive-url" type="url" placeholder="https://drive.google.com/..." class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs outline-none focus:border-teal-600" />
                  <p class="text-[11px] text-slate-400 mt-1.5">يمكنك إرفاق صور الكتب الممسوحة ضوئياً مباشرة وستظهر كمعرض قابل للتكبير والتحميل داخل الكتاب.</p>
                </div>
              </div>
              <div id="up-file-previews" class="grid grid-cols-1 sm:grid-cols-2 gap-2"></div>
            </div>

            <button type="submit" class="w-full sm:w-auto px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm">
              <i data-lucide="upload-cloud" class="w-4 h-4"></i>
              <span>رفع الكتاب وإحالته للتهميش الفوري</span>
            </button>
          </form>
        </div>
      `;

      pendingUploadAttachments = [];
      document.getElementById('up-file').addEventListener('change', e => {
        readFilesAsAttachments(e.target.files, pendingUploadAttachments, () => {
          renderPendingChips(pendingUploadAttachments, 'up-file-previews', 'removePendingUpload');
          e.target.value = '';
        });
      });

      document.getElementById('school-upload-form').addEventListener('submit', e => {
        e.preventDefault();
        const divId = document.getElementById('up-division').value;
        const divObj = state.divisions.find(d => d.id === divId);
        const driveUrl = document.getElementById('up-drive-url').value.trim();
        const d = new Date();
        d.setDate(d.getDate() + 3);
        const pad = n => String(n).padStart(2, '0');
        const dueDate = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

        const newLetter = {
          id: 'LTR-' + Date.now(),
          direction: 'incoming',
          replyToLetterId: window.__pendingReplyToLetter ? window.__pendingReplyToLetter.id : '',
          replyToBookNo: window.__pendingReplyToLetter ? window.__pendingReplyToLetter.bookNo : '',
          bookNo: document.getElementById('up-bookno').value.trim(),
          bookDate: document.getElementById('up-bookdate').value,
          dueDate,
          subject: document.getElementById('up-subject').value.trim(),
          body: document.getElementById('up-body').value.trim(),
          priority: document.getElementById('up-priority').value,
          fromEntityId: currentUser.entityId,
          fromName: currentUser.name,
          toEntityId: divObj.id,
          toName: divObj.name,
          attachments: pendingUploadAttachments.slice(),
          attachmentName: pendingUploadAttachments.length
            ? (pendingUploadAttachments.length === 1 ? pendingUploadAttachments[0].name : `${pendingUploadAttachments.length} مرفقات (صور/ملفات)`)
            : (driveUrl ? 'رابط Google Drive مرفق' : 'بدون مرفق'),
          attachmentSize: pendingUploadAttachments.length === 1
            ? pendingUploadAttachments[0].size
            : (pendingUploadAttachments.length > 1 ? `${pendingUploadAttachments.length} ملفات` : (driveUrl ? 'سحابي' : '—')),
          attachmentUrl: driveUrl,
          status: 'pending_endorsement',
          endorsementText: '',
          endorsedBy: '',
          endorsedAt: '',
          divisionNote: '',
          returnReason: '',
          originalReceived: false,
          schoolAcknowledged: true,
          createdAt: nowStr(),
          history: [
            { time: nowStr(), actor: currentUser.name, note: `تم رفع الكتاب وتوجيهه إلى ${divObj.name}` }
          ]
        };
        state.letters.unshift(newLetter);
        pendingUploadAttachments = [];
        addAudit('رفع كتاب وارد', `رفعت ${currentUser.name} الكتاب ${newLetter.bookNo} وتوجه إلى ${divObj.name}`);
        saveState();
        showToast('تم رفع الكتاب بنجاح وإصدار وصل الاستلام الإلكتروني');
        activeTab = ['teacher', 'instructor', 'staff'].includes(currentUser.role) ? 'tracker' : 'school_inbox';
        renderSidebar();
        renderCurrentTab();
        openUploadReceipt(newLetter.id);
      });
    }

    function renderPermissionsView(container) {
      const manageableUsers = state.users.filter(u => u.role !== 'manager');
      const deputyCandidates = state.users.filter(u => u.role === 'deputy' || u.role === 'division');
      container.innerHTML = `
        <div class="glass-card rounded-2xl p-5 border-r-4 border-r-amber-500">
          <h3 class="text-base font-extrabold text-slate-900 mb-3 flex items-center gap-2">
            <i data-lucide="user-check" class="w-4 h-4 text-amber-600"></i>
            <span>التفويض الإداري المؤقت بالنيابة (صلاحية التهميش)</span>
          </h3>
          <form id="delegation-form" class="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div class="md:col-span-4">
              <label class="block text-xs font-bold text-slate-700 mb-1">المفوَّض بالنيابة</label>
              <select id="del-user" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none">
                ${deputyCandidates.length ? deputyCandidates.map(u => `<option value="${u.id}" ${state.delegation.toUserId === u.id ? 'selected' : ''}>${escapeHtml(u.name)} (${escapeHtml(u.roleLabel)})</option>`).join('') : '<option value="">لا توجد حسابات شعب أو معاونين بعد</option>'}
              </select>
            </div>
            <div class="md:col-span-3">
              <label class="block text-xs font-bold text-slate-700 mb-1">ينتهي بتاريخ</label>
              <input id="del-until" type="date" required value="${escapeHtml(state.delegation.untilDate || todayDateStr())}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
            </div>
            <div class="md:col-span-3">
              <label class="block text-xs font-bold text-slate-700 mb-1">سبب التفويض</label>
              <input id="del-reason" type="text" placeholder="مثال: إجازة رسمية / إيفاد" value="${escapeHtml(state.delegation.reason || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
            </div>
            <div class="md:col-span-2 flex gap-1.5">
              <button type="submit" class="w-full py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold">${state.delegation.active ? 'تحديث' : 'تفعيل'}</button>
              ${state.delegation.active ? `<button type="button" onclick="cancelDelegation()" class="px-2.5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold">إيقاف</button>` : ''}
            </div>
          </form>
        </div>

        <div class="glass-card rounded-2xl overflow-hidden border-r-4 border-r-[#0f2942]">
          <div class="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <i data-lucide="layout-grid" class="w-4 h-4 text-[#0f2942]"></i>
                <span>إطفاء وإظهار النوافذ للشُعب والوحدات</span>
              </h3>
              <p class="text-[11px] text-slate-500 mt-0.5">تحكم بالإعداد الافتراضي للجميع أو خصص النوافذ لكل شعبة ووحدة على حدة (يتم الحفظ فوراً)</p>
            </div>
          </div>
          <div class="p-4 border-b border-slate-200 bg-white">
            <div class="text-xs font-extrabold text-slate-700 mb-2.5">الوضع الافتراضي لجميع الشُعب والوحدات:</div>
            <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
              ${DIVISION_WINDOW_DEFS.map(w => {
                const isDefOn = getDefaultTabVisibleForDivision(w.id, '');
                return `
                  <label class="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border ${isDefOn ? 'border-teal-300 bg-teal-50/60 text-teal-900' : 'border-slate-200 bg-slate-50 text-slate-500'} cursor-pointer text-[11px] font-bold transition">
                    <span class="flex items-center gap-1.5 truncate">
                      <i data-lucide="${w.icon}" class="w-3.5 h-3.5 shrink-0"></i>
                      <span class="truncate">${escapeHtml(w.shortLabel)}</span>
                    </span>
                    <input type="checkbox" ${isDefOn ? 'checked' : ''} onchange="toggleDivisionGlobalTab('${w.id}', this.checked)"
                      class="w-3.5 h-3.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500 cursor-pointer shrink-0" />
                  </label>
                `;
              }).join('')}
            </div>
            <div class="mt-4 pt-3 border-t border-slate-100">
              <div class="text-xs font-extrabold text-slate-700 mb-2">نوافذ إدارات المدارس:</div>
              <div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                ${SCHOOL_WINDOW_DEFS.map(w => {
                  const isOn = isTabVisibleForSchool(w.id);
                  return `<label class="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl border ${isOn ? 'border-sky-300 bg-sky-50/70 text-sky-900' : 'border-slate-200 bg-slate-50 text-slate-500'} cursor-pointer text-[11px] font-bold">
                    <span class="truncate">${escapeHtml(w.shortLabel)}</span>
                    <input type="checkbox" ${isOn ? 'checked' : ''} onchange="toggleSchoolGlobalTab('${w.id}', this.checked)" class="w-3.5 h-3.5 rounded text-sky-600 cursor-pointer shrink-0" />
                  </label>`;
                }).join('')}
              </div>
            </div>
            <div class="mt-3 pt-3 border-t border-slate-100">
              <div class="text-xs font-extrabold text-slate-700 mb-2">نوافذ المعلمين والمدرسين والموظفين:</div>
              <div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                ${STAFF_WINDOW_DEFS.map(w => {
                  const isOn = isTabVisibleForStaff(w.id);
                  return `<label class="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl border ${isOn ? 'border-violet-300 bg-violet-50/70 text-violet-900' : 'border-slate-200 bg-slate-50 text-slate-500'} cursor-pointer text-[11px] font-bold">
                    <span class="truncate">${escapeHtml(w.shortLabel)}</span>
                    <input type="checkbox" ${isOn ? 'checked' : ''} onchange="toggleStaffGlobalTab('${w.id}', this.checked)" class="w-3.5 h-3.5 rounded text-violet-600 cursor-pointer shrink-0" />
                  </label>`;
                }).join('')}
              </div>
            </div>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-right text-xs">
              <thead class="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th class="px-3 py-3 font-bold sticky right-0 bg-slate-50 min-w-[180px]">الشعبة / الوحدة</th>
                  ${DIVISION_WINDOW_DEFS.map(w => `<th class="px-2 py-3 font-bold text-center whitespace-nowrap" title="${escapeHtml(w.label)}">${escapeHtml(w.shortLabel)}</th>`).join('')}
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${(() => {
                  const allDivs = state.divisions || [];
                  if (allDivs.length === 0) return '<tr><td colspan="25" class="text-center py-6 text-slate-400">لا توجد شُعب أو وحدات مضافة بعد.</td></tr>';
                  const mainDivs = allDivs.filter(d => getDivKind(d) === 'شعبة' && !d.parentDivisionId);
                  const ordered = [];
                  mainDivs.forEach(d => {
                    ordered.push({ div: d, level: 'main' });
                    allDivs.filter(u => u.parentDivisionId === d.id).forEach(u => ordered.push({ div: u, level: 'sub' }));
                  });
                  allDivs.filter(d => !(getDivKind(d) === 'شعبة' && !d.parentDivisionId) && !(d.parentDivisionId && allDivs.some(p => p.id === d.parentDivisionId))).forEach(u => ordered.push({ div: u, level: 'standalone' }));
                  return ordered.map(({ div, level }) => `
                    <tr class="hover:bg-slate-50/70">
                      <td class="px-3 py-2.5 whitespace-nowrap sticky right-0 bg-white">
                        <div class="flex items-center gap-1.5 ${level === 'sub' ? 'pr-4' : ''}">
                          ${level === 'sub' ? '<span class="text-teal-500 font-bold">↳</span>' : ''}
                          <span class="font-bold text-slate-900">${escapeHtml(div.name)}</span>
                        </div>
                        <div class="text-[10px] ${level === 'sub' ? 'pr-6' : ''} text-slate-400">${level === 'main' ? 'شعبة رئيسية' : (level === 'sub' ? 'وحدة فرعية' : 'وحدة مستقلة')}</div>
                      </td>
                      ${DIVISION_WINDOW_DEFS.map(w => `
                        <td class="px-2 py-2.5 text-center">
                          <input type="checkbox" ${isTabVisibleForDivision(w.id, div.id) ? 'checked' : ''} onchange="toggleDivisionTab('${div.id}', '${w.id}', this.checked, false)"
                            class="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500 cursor-pointer" />
                        </td>
                      `).join('')}
                    </tr>
                  `).join('');
                })()}
              </tbody>
            </table>
          </div>
        </div>

        <div class="glass-card rounded-2xl overflow-hidden">
          <div class="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-sm font-extrabold text-slate-900">مصفوفة الصلاحيات الدقيقة لكل حساب (RBAC Matrix)</h3>
            <span class="text-[11px] text-slate-500">يتم الحفظ والتطبيق فوراً عند التغيير</span>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-right text-xs">
              <thead class="bg-white border-b border-slate-200 text-slate-600">
                <tr>
                  <th class="px-3 py-3 font-bold sticky right-0 bg-white">المستخدم والدور</th>
                  ${PERM_DEFS.map(p => `<th class="px-2 py-3 font-bold text-center whitespace-nowrap">${escapeHtml(p.label)}</th>`).join('')}
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${manageableUsers.length === 0 ? '<tr><td colspan="10" class="text-center py-6 text-slate-400">أضف مدارس أو شعب ووحدات أولاً لتخصيص صلاحيات حساباتها.</td></tr>' : manageableUsers.map(u => {
                  const perms = u.permissions || defaultPermsForRole(u.role);
                  return `
                    <tr class="hover:bg-slate-50/70">
                      <td class="px-3 py-2.5 whitespace-nowrap sticky right-0 bg-white">
                        <div class="font-bold text-slate-900">${escapeHtml(u.name)}</div>
                        <div class="text-[10px] text-slate-500">${escapeHtml(u.roleLabel)} • <code class="font-mono">${escapeHtml(u.username)}</code></div>
                      </td>
                      ${PERM_DEFS.map(p => `
                        <td class="px-2 py-2.5 text-center">
                          <input type="checkbox" ${perms[p.key] ? 'checked' : ''} onchange="toggleUserPerm('${u.id}', '${p.key}', this.checked)"
                            class="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500 cursor-pointer" />
                        </td>
                      `).join('')}
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      document.getElementById('delegation-form').addEventListener('submit', e => {
        e.preventDefault();
        const uid = document.getElementById('del-user').value;
        const uObj = state.users.find(x => x.id === uid);
        state.delegation = {
          active: true,
          toUserId: uid,
          toUserName: uObj ? `${uObj.name} (${uObj.roleLabel})` : uid,
          untilDate: document.getElementById('del-until').value,
          reason: document.getElementById('del-reason').value.trim()
        };
        addAudit('تفعيل تفويض إداري', `تفويض صلاحية التهميش إلى ${state.delegation.toUserName} حتى ${state.delegation.untilDate}`);
        saveState();
        renderCurrentTab();
        showToast('تم تفعيل التفويض الإداري المؤقت بنجاح');
      });
    }

    function toggleUserPerm(userId, permKey, checked) {
      const u = state.users.find(x => x.id === userId);
      if (!u) return;
      if (!u.permissions) u.permissions = defaultPermsForRole(u.role);
      u.permissions[permKey] = Boolean(checked);
      const permLabel = (PERM_DEFS.find(p => p.key === permKey) || {}).label || permKey;
      addAudit('تعديل صلاحيات', `${checked ? 'منح' : 'سحب'} صلاحية «${permLabel}» للحساب ${u.username}`);
      saveState();
      showToast(`تم ${checked ? 'منح' : 'سحب'} صلاحية ${permLabel} لـ ${u.name}`, 'info');
    }

    function cancelDelegation() {
      state.delegation.active = false;
      addAudit('إلغاء تفويض إداري', `تم إلغاء التفويض الممنوح إلى ${state.delegation.toUserName}`);
      saveState();
      renderCurrentTab();
      showToast('تم إلغاء التفويض الإداري', 'info');
    }

    function archiveLetter(letterId) {
      const l = state.letters.find(x => x.id === letterId);
      if (!l) return;
      l.status = 'archived';
      pushHistory(l, 'تم نقل المعاملة إلى الأرشيف الرسمي الدائم');
      addAudit('أرشفة معاملة', `أرشفة الكتاب رقم ${l.bookNo}`);
      saveState();
      renderSidebar();
      renderCurrentTab();
      showToast('تمت أرشفة المعاملة بنجاح');
    }

    function getBackupStatusInfo() {
      const rawDays = state.settings && state.settings.backupReminderDays !== undefined
        ? Number(state.settings.backupReminderDays)
        : 7;
      const intervalDays = Number.isFinite(rawDays) && rawDays >= 0 ? rawDays : 7;
      const lastAt = state.settings && state.settings.lastBackupAt ? state.settings.lastBackupAt : '';
      let daysSince = null;
      let lastFormatted = 'لم يتم تنزيل أي نسخة بعد';
      if (lastAt) {
        const dt = new Date(lastAt);
        if (!Number.isNaN(dt.getTime())) {
          daysSince = Math.max(0, Math.floor((Date.now() - dt.getTime()) / (1000 * 60 * 60 * 24)));
          lastFormatted = dt.toLocaleDateString('ar-IQ', { year: 'numeric', month: '2-digit', day: '2-digit' });
        }
      }
      const isDue = intervalDays > 0 && (daysSince === null || daysSince >= intervalDays);
      const daysLeft = intervalDays > 0 && daysSince !== null ? Math.max(0, intervalDays - daysSince) : 0;
      return { lastAt, intervalDays, daysSince, isDue, daysLeft, lastFormatted };
    }

    function snoozeWeeklyBackupToday() {
      try { localStorage.setItem('hajjaj_backup_snooze_date', todayDateStr()); } catch (_) {}
      closeModal();
      showToast('سيتم تذكيرك بالنسخة الاحتياطية غداً إن شاء الله', 'info');
    }

    function openWeeklyBackupModal() {
      const info = getBackupStatusInfo();
      const lettersCount = (state.letters || []).length;
      const schoolsCount = (state.schools || []).length;
      const divsCount = (state.divisions || []).length;
      const usersCount = (state.users || []).length;
      const statusText = info.daysSince === null
        ? 'لم يتم تنزيل أي نسخة احتياطية من النظام بعد.'
        : `مرّ <strong>${info.daysSince}</strong> يوم منذ آخر نسخة احتياطية (${info.lastFormatted}).`;
      openModal('تذكير النسخة الاحتياطية الأسبوعية', `
        <div class="space-y-4">
          <div class="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
            <div class="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <i data-lucide="hard-drive-download" class="w-5 h-5"></i>
            </div>
            <div class="text-xs leading-6 text-amber-900">
              <div class="font-extrabold text-sm mb-1">حان وقت حفظ نسخة احتياطية من البيانات</div>
              <div>${statusText} يُنصح بتنزيل ملف JSON وحفظه على جهازك لأن الخطة المجانية لا تقوم بنسخ احتياطي تلقائي.</div>
            </div>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div class="text-base font-extrabold text-[#0f2942]">${lettersCount}</div>
              <div class="text-[11px] text-slate-500">كتاب ومعاملة</div>
            </div>
            <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div class="text-base font-extrabold text-[#0f2942]">${schoolsCount}</div>
              <div class="text-[11px] text-slate-500">مدرسة</div>
            </div>
            <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div class="text-base font-extrabold text-[#0f2942]">${divsCount}</div>
              <div class="text-[11px] text-slate-500">شعبة ووحدة</div>
            </div>
            <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div class="text-base font-extrabold text-[#0f2942]">${usersCount}</div>
              <div class="text-[11px] text-slate-500">حساب مستخدم</div>
            </div>
          </div>
          <div class="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" onclick="snoozeWeeklyBackupToday()" class="px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold">
              تذكيري غداً
            </button>
            <button type="button" onclick="downloadJSONBackup(true)" class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5">
              <i data-lucide="download" class="w-4 h-4"></i>
              <span>تنزيل النسخة الاحتياطية الآن (JSON)</span>
            </button>
          </div>
        </div>
      `);
      if (window.lucide) lucide.createIcons();
    }

    function maybePromptWeeklyBackup() {
      if (!currentUser || currentUser.role !== 'manager' || currentUser.mustChangePassword) return;
      const info = getBackupStatusInfo();
      if (!info.isDue) return;
      try {
        if (localStorage.getItem('hajjaj_backup_snooze_date') === todayDateStr()) return;
      } catch (_) {}
      openWeeklyBackupModal();
    }

    function downloadJSONBackup(fromModal = false) {
      if (!state.settings) state.settings = {};
      state.settings.lastBackupAt = new Date().toISOString();
      try { localStorage.removeItem('hajjaj_backup_snooze_date'); } catch (_) {}
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hajjaj_edu_backup_${todayDateStr()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      addAudit('نسخة احتياطية', 'تصدير نسخة احتياطية كاملة بصيغة JSON');
      saveState();
      if (fromModal) closeModal();
      if (typeof activeTab !== 'undefined' && activeTab === 'settings') {
        renderCurrentTab();
      }
      showToast('تم تحميل النسخة الاحتياطية وتحديث تاريخ آخر نسخة بنجاح');
    }

    function handleJSONRestore(e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        try {
          const parsed = JSON.parse(ev.target.result);
          if (!parsed.users || !parsed.letters || !parsed.schools) throw new Error('invalid');
          state = parsed;
          saveState();
          addAudit('استعادة نسخة احتياطية', `استعادة البيانات من الملف ${file.name}`);
          saveState();
          renderCurrentTab();
          showToast('تمت استعادة النسخة الاحتياطية بنجاح');
        } catch (err) {
          showToast('ملف النسخة الاحتياطية غير صالح', 'error');
        }
      };
      reader.readAsText(file);
    }

    function approvePendingUser(userId) {
      const u = state.users.find(x => x.id === userId);
      if (!u) return;
      u.active = true;
      u.pendingApproval = false;
      addAudit('اعتماد حساب جديد', `موافقة وتفعيل حساب ${u.name} (${u.username}) — ${u.jobTitle || u.roleLabel}`);
      saveState();
      renderSidebar();
      renderCurrentTab();
      showToast(`تم اعتماد وتفعيل حساب ${u.name}`);
    }

    function rejectPendingUser(userId) {
      const u = state.users.find(x => x.id === userId);
      if (!u) return;
      confirmAction('رفض وحذف الطلب', `هل تريد رفض وحذف طلب إنشاء حساب "${u.name}" (${u.username})؟`, 'رفض وحذف', () => {
        state.users = state.users.filter(x => x.id !== userId);
        addAudit('رفض طلب تسجيل', `رفض وحذف طلب حساب ${u.name} (${u.username})`);
        saveState();
        renderSidebar();
        renderCurrentTab();
        showToast('تم رفض الطلب وحذفه', 'info');
      });
    }

    function renderStaffAccountsView(container) {
      const pendingList = state.users.filter(u => u.pendingApproval);
      const resetList = (state.passwordResetRequests || []).filter(r => r.status === 'pending');
      const list = state.users.filter(u => ['teacher', 'instructor', 'staff', 'deputy', 'clerk'].includes(u.role) && !u.pendingApproval);
      const roleText = r => ({ teacher: 'معلم', instructor: 'مدرس', staff: 'موظف', deputy: 'معاون مدير القسم', clerk: 'موظف وارد وأرشيف' }[r] || r);
      container.innerHTML = `
        ${resetList.length > 0 ? `
          <div class="rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-2.5">
            <div class="flex items-center gap-2 text-amber-900 font-extrabold text-sm">
              <i data-lucide="key-round" class="w-4 h-4"></i>
              <span>طلبات إعادة تعيين كلمة المرور (${resetList.length})</span>
            </div>
            <div class="space-y-2">
              ${resetList.map(r => `
                <div class="bg-white border border-amber-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <p class="font-bold text-slate-900">المستخدم: <span class="font-mono text-[#0f2942]">${escapeHtml(r.username)}</span> ${r.matchedName ? `— ${escapeHtml(r.matchedName)}` : '<span class="text-rose-600">(غير مطابق لحساب مسجّل)</span>'}</p>
                    <p class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(r.note || 'بدون ملاحظة')}${r.phone ? ` • هاتف: ${escapeHtml(r.phone)}` : ''} • ${escapeHtml(r.createdAt)}</p>
                  </div>
                  <div class="flex items-center gap-1.5">
                    ${r.matchedUserId ? `<button type="button" onclick="openApproveResetModal('${r.id}')" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px]">تعيين كلمة مرور جديدة</button>` : ''}
                    <button type="button" onclick="rejectResetRequest('${r.id}')" class="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[11px]">إغلاق / رفض</button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        ${pendingList.length > 0 ? `
          <div class="rounded-2xl border border-teal-300 bg-teal-50 p-4 space-y-2.5">
            <div class="flex items-center gap-2 text-teal-900 font-extrabold text-sm">
              <i data-lucide="user-check" class="w-4 h-4"></i>
              <span>طلبات تسجيل حسابات جديدة بانتظار الموافقة (${pendingList.length})</span>
            </div>
            <div class="space-y-2">
              ${pendingList.map(u => `
                <div class="bg-white border border-teal-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <p class="font-bold text-slate-900">${escapeHtml(u.name)} <span class="font-mono text-[#0f2942]">(${escapeHtml(u.username)})</span></p>
                    <p class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(roleText(u.role))} — ${escapeHtml(u.jobTitle || '')} • ${escapeHtml(u.workplace || '—')}${u.phone ? ` • ${escapeHtml(u.phone)}` : ''}</p>
                  </div>
                  <div class="flex items-center gap-1.5">
                    <button type="button" onclick="approvePendingUser('${u.id}')" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px]">اعتماد وتفعيل</button>
                    <button type="button" onclick="rejectPendingUser('${u.id}')" class="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[11px]">رفض وحذف</button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="text-xs text-slate-600 font-bold">إجمالي كل الحسابات المسجّلة بالنظام (بضمنها المدارس والشُعب وطلبات الموافقة): <span class="text-[#0f2942] font-extrabold">${state.users.length}</span></p>
          <button type="button" onclick="exportAllUsersCSV()" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm">
            <i data-lucide="file-spreadsheet" class="w-4 h-4"></i>
            <span>سحب قائمة كل اليوزرات والمسجلين (Excel / CSV)</span>
          </button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="glass-card rounded-2xl p-4 flex items-center justify-between">
            <div><p class="text-xs font-bold text-slate-500">المعلمين</p><p class="text-2xl font-extrabold text-teal-700 mt-0.5">${state.users.filter(u => u.role === 'teacher').length}</p></div>
            <div class="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center"><i data-lucide="book-open" class="w-5 h-5"></i></div>
          </div>
          <div class="glass-card rounded-2xl p-4 flex items-center justify-between">
            <div><p class="text-xs font-bold text-slate-500">المدرسين</p><p class="text-2xl font-extrabold text-sky-700 mt-0.5">${state.users.filter(u => u.role === 'instructor').length}</p></div>
            <div class="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center"><i data-lucide="graduation-cap" class="w-5 h-5"></i></div>
          </div>
          <div class="glass-card rounded-2xl p-4 flex items-center justify-between">
            <div><p class="text-xs font-bold text-slate-500">الموظفين والكادر</p><p class="text-2xl font-extrabold text-[#0f2942] mt-0.5">${state.users.filter(u => ['staff', 'deputy', 'clerk'].includes(u.role)).length}</p></div>
            <div class="w-10 h-10 rounded-xl bg-slate-200 text-slate-800 flex items-center justify-center"><i data-lucide="briefcase" class="w-5 h-5"></i></div>
          </div>
        </div>

        <div class="glass-card rounded-2xl overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-right text-xs">
              <thead class="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th class="px-4 py-3 font-bold">الاسم الكامل</th>
                  <th class="px-4 py-3 font-bold">الفئة ونوع العمل</th>
                  <th class="px-4 py-3 font-bold">المدرسة / المكان والاختصاص</th>
                  <th class="px-4 py-3 font-bold">بيانات الدخول</th>
                  <th class="px-4 py-3 font-bold">الحالة والإجراءات</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${list.length === 0 ? `<tr><td colspan="5" class="text-center py-8 text-slate-400">لا توجد حسابات معلمين أو مدرسين أو موظفين مضافة بعد. اضغط «إضافة حساب جديد».</td></tr>` : list.map(u => `
                  <tr class="hover:bg-slate-50/70">
                    <td class="px-4 py-3 font-bold text-slate-900">${escapeHtml(u.name)}${u.phone ? `<div class="text-[10px] text-slate-400 font-normal">${escapeHtml(u.phone)}</div>` : ''}</td>
                    <td class="px-4 py-3"><span class="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 font-bold text-[10px]">${escapeHtml(roleText(u.role))}</span><div class="text-[11px] text-slate-600 mt-0.5">${escapeHtml(u.jobTitle || u.roleLabel || '')}</div></td>
                    <td class="px-4 py-3 text-slate-600">${escapeHtml(u.workplace || '—')}${u.specialty ? `<div class="text-[10px] text-slate-400">الاختصاص: ${escapeHtml(u.specialty)}</div>` : ''}</td>
                    <td class="px-4 py-3 font-mono text-[11px] text-[#0f2942]">
                      User: <strong>${escapeHtml(u.username)}</strong><br/>
                      Pass: <strong id="pw-mask-${u.id}" data-shown="0" data-pw="${escapeHtml(u.password)}">••••••••</strong>
                      <button type="button" onclick="toggleShowUserPw('${u.id}')" class="mr-1 text-slate-400 hover:text-teal-700 align-middle" title="إظهار / إخفاء كلمة المرور"><i data-lucide="eye" class="w-3 h-3 inline"></i></button>
                    </td>
                    <td class="px-4 py-3 whitespace-nowrap">
                      <div class="flex items-center gap-1.5">
                        <button type="button" onclick="copyText('اسم المستخدم: ${escapeHtml(u.username)}\nكلمة المرور: ${escapeHtml(u.password)}')" class="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-teal-50 text-teal-700" title="نسخ البيانات"><i data-lucide="copy" class="w-3.5 h-3.5"></i></button>
                        <button type="button" onclick="flagForcePasswordChange('${u.id}')" class="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-amber-50 text-amber-700" title="إجبار تغيير كلمة المرور عند الدخول القادم"><i data-lucide="key-round" class="w-3.5 h-3.5"></i></button>
                        <button type="button" onclick="toggleSingleUserActive('${u.id}')" class="px-2 py-1 rounded-lg text-[10px] font-bold ${u.active === false ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}">${u.active === false ? 'تفعيل' : 'تعطيل'}</button>
                        <button type="button" onclick="deleteSingleUser('${u.id}')" class="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100" title="حذف"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    function openAddStaffUserModal() {
      openModal('إضافة حساب (معلم / مدرس / موظف)', `
        <form id="add-staff-form" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">الفئة الوظيفية</label>
              <select id="st-role" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none">
                <option value="teacher">معلم</option>
                <option value="instructor">مدرس</option>
                <option value="staff">موظف إداري / فني / خدمات</option>
                <option value="deputy">معاون مدير القسم</option>
                <option value="clerk">موظف الوارد والصادر / الأرشيف</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">الاسم الكامل</label>
              <input id="st-name" type="text" required placeholder="الاسم الثلاثي" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">نوع العمل / العنوان الوظيفي</label>
              <input id="st-job" type="text" required placeholder="مثال: معلم صف / محاسب / كاتب / حارس" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">الاختصاص (للمعلمين والمدرسين)</label>
              <input id="st-spec" type="text" placeholder="مثال: لغة عربية / رياضيات / فيزياء" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">المدرسة / مكان العمل</label>
              <input id="st-work" type="text" placeholder="مثال: إعدادية النور أو مقر القسم" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">رقم الهاتف</label>
              <input id="st-phone" type="text" placeholder="0770-..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">اسم المستخدم (User)</label>
              <input id="st-user" type="text" required placeholder="مثال: emp101" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono outline-none" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">كلمة المرور</label>
              <input id="st-pass" type="text" required value="1234" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono outline-none" />
            </div>
          </div>
          <button type="submit" class="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold">إنشاء الحساب ومنح الصلاحيات الافتراضية</button>
        </form>
      `);
      document.getElementById('add-staff-form').addEventListener('submit', e => {
        e.preventDefault();
        const username = document.getElementById('st-user').value.trim();
        if (state.users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
          showToast('اسم المستخدم موجود مسبقاً', 'error');
          return;
        }
        const role = document.getElementById('st-role').value;
        const jobTitle = document.getElementById('st-job').value.trim();
        const name = document.getElementById('st-name').value.trim();
        state.users.push({
          id: 'u_st_' + Date.now(),
          username,
          password: document.getElementById('st-pass').value.trim(),
          role,
          roleLabel: jobTitle,
          jobTitle,
          specialty: document.getElementById('st-spec').value.trim(),
          workplace: document.getElementById('st-work').value.trim(),
          phone: document.getElementById('st-phone').value.trim(),
          name,
          entityId: 'user_' + username,
          active: true,
          permissions: defaultPermsForRole(role)
        });
        addAudit('إضافة حساب كادر', `إضافة ${name} (${jobTitle}) باسم المستخدم ${username}`);
        saveState();
        closeModal();
        renderCurrentTab();
        showToast(`تم إنشاء حساب ${name} (${username})`);
      });
    }

    function renderStaffHomeView(container) {
      const perms = currentUser.permissions || defaultPermsForRole(currentUser.role);
      const allowedLabels = PERM_DEFS.filter(p => perms[p.key]).map(p => p.label);
      const myLetters = state.letters.filter(l => l.fromEntityId === currentUser.entityId);
      container.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="glass-card rounded-2xl p-5 space-y-2.5 text-xs">
            <h3 class="text-sm font-extrabold text-slate-900 flex items-center gap-2 mb-2"><i data-lucide="id-card" class="w-4 h-4 text-teal-600"></i><span>بطاقة المعلومات الوظيفية</span></h3>
            <p><span class="text-slate-500">الاسم الكامل:</span> <strong class="text-slate-900">${escapeHtml(currentUser.name)}</strong></p>
            <p><span class="text-slate-500">نوع العمل / الصفة:</span> <strong class="text-teal-800">${escapeHtml(currentUser.jobTitle || currentUser.roleLabel)}</strong></p>
            ${currentUser.specialty ? `<p><span class="text-slate-500">الاختصاص:</span> <strong>${escapeHtml(currentUser.specialty)}</strong></p>` : ''}
            ${currentUser.workplace ? `<p><span class="text-slate-500">مكان العمل:</span> <strong>${escapeHtml(currentUser.workplace)}</strong></p>` : ''}
            ${currentUser.phone ? `<p><span class="text-slate-500">الهاتف:</span> <strong dir="ltr">${escapeHtml(currentUser.phone)}</strong></p>` : ''}
          </div>
          <div class="glass-card rounded-2xl p-5 space-y-2.5 text-xs">
            <h3 class="text-sm font-extrabold text-slate-900 flex items-center gap-2 mb-2"><i data-lucide="shield-check" class="w-4 h-4 text-[#0f2942]"></i><span>الصلاحيات الممنوحة</span></h3>
            <div class="flex flex-wrap gap-1.5">
              ${allowedLabels.length ? allowedLabels.map(l => `<span class="px-2.5 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 font-bold text-[11px]">${escapeHtml(l)}</span>`).join('') : '<span class="text-slate-500">صلاحيات أساسية: الاطلاع على التعميمات، رفع الطلبات والكتب، ومنصة راتبي.</span>'}
            </div>
          </div>
        </div>
        <div class="glass-card rounded-2xl p-5">
          <h3 class="text-sm font-extrabold text-slate-900 mb-3">طلباتي وكتبي المرفوعة للقسم (${myLetters.length})</h3>
          ${myLetters.length === 0 ? '<p class="text-xs text-slate-400 text-center py-6">لم ترفع أي طلبات بعد.</p>' : `<div class="space-y-2">${myLetters.map(l => `<div class="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2 text-xs"><div><strong>${escapeHtml(l.subject)}</strong><p class="text-slate-500">إلى: ${escapeHtml(l.toName)} • ${escapeHtml(l.bookDate)}</p></div>${statusBadge(l)}</div>`).join('')}</div>`}
        </div>
      `;
    }

    function renderRatibiView(container) {
      const url = (state.settings.ratibiUrl || 'https://sd-ratiby.icc.edu.egov.iq').trim();
      const isValidUrl = /^https?:\/\//i.test(url);
      container.innerHTML = `
        <div class="glass-card rounded-3xl overflow-hidden max-w-2xl mx-auto">
          <div class="bg-[#0f2942] text-white p-6 sm:p-8 text-center space-y-3">
            <div class="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 mx-auto flex items-center justify-center">
              <i data-lucide="wallet" class="w-8 h-8 text-emerald-300"></i>
            </div>
            <h3 class="text-xl sm:text-2xl font-extrabold">منصة راتبي الرسمية</h3>
            <p class="text-xs sm:text-sm text-slate-300 leading-6 max-w-md mx-auto">
              البوابة الإلكترونية الرسمية للاستعلام عن الراتب والعلاوات والترفيعات والاستقطاعات في المديرية العامة للتربية.
            </p>
          </div>
          <div class="p-6 sm:p-8 space-y-4 bg-white text-center">
            ${isValidUrl ? `
              <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer"
                class="w-full py-4 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm sm:text-base transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20">
                <i data-lucide="external-link" class="w-5 h-5"></i>
                <span>فتح منصة راتبي مباشرة</span>
              </a>
              <div class="flex flex-wrap items-center justify-center gap-2 pt-2">
                <span class="font-mono text-[11px] text-slate-500 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">${escapeHtml(url)}</span>
                <button type="button" onclick="copyText('${escapeHtml(url)}')" class="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1">
                  <i data-lucide="copy" class="w-3.5 h-3.5"></i><span>نسخ الرابط</span>
                </button>
              </div>
              <p class="text-[11px] text-slate-400 leading-5 pt-1">
                تفتح المنصة الرسمية مباشرة بشكل آمن لحماية بيانات الحسابات والرواتب.
              </p>
            ` : `
              <div class="p-6 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">يرجى ضبط رابط منصة راتبي من الإعدادات.</div>
            `}
          </div>
        </div>
      `;
      if (window.lucide) lucide.createIcons();
    }

    function renderSomeeGuide(container) {
      const tomlText = `[build]
  publish = "."

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200`;

      container.innerHTML = `
        <div class="glass-card rounded-2xl p-6 border-r-4 border-r-teal-600 bg-teal-50/40">
          <h3 class="text-base font-extrabold text-slate-900 mb-3 flex items-center gap-2">
            <i data-lucide="cloud-upload" class="w-5 h-5 text-teal-600"></i>
            <span>خطوات نشر التطبيق مجاناً على Netlify (خلال دقيقة واحدة)</span>
          </h3>
          <ol class="text-xs sm:text-sm text-slate-700 leading-8 list-decimal pr-5 space-y-1.5">
            <li>فكّ الضغط عن ملف <strong>hajaj_education_netlify.zip</strong> في مجلد على جهازك (يحتوي على <code>index.html</code> و<code>netlify.toml</code> و<code>_redirects</code>).</li>
            <li>افتح موقع <strong>app.netlify.com/drop</strong> وسجّل الدخول بحسابك المجاني.</li>
            <li>اسحب المجلد وأفلته داخل الصفحة ليمنحك Netlify فوراً رابطاً آمناً بصيغة <code>https://your-site.netlify.app</code>.</li>
            <li>لتغيير اسم الرابط، افتح <strong>Site configuration → Change site name</strong> واكتب اسماً مناسباً مثل <code>hajaj-edu</code>.</li>
          </ol>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="glass-card rounded-2xl p-5">
            <h4 class="text-sm font-extrabold text-slate-900 mb-2">ملاحظة مهمة حول البيانات بين المدارس</h4>
            <p class="text-xs text-slate-600 leading-7">
              استضافة <strong>Netlify</strong> تستضيف الواجهة الأمامية بسرعة عالية وبشهادة SSL مجانية، لكنها لا تحتوي على قاعدة بيانات مدمجة. في هذه النسخة تُحفظ البيانات داخل متصفح الجهاز الحالي (<code>localStorage</code>). ولمزامنة الكتب واليوزرات فعلياً بين جميع المدارس ومدير القسم عبر الإنترنت، يُنصح بربطها لاحقاً بقاعدة بيانات سحابية مجانية مثل <strong>Firebase Firestore</strong> أو <strong>Supabase</strong>.
            </p>
          </div>
          <div class="glass-card rounded-2xl p-5">
            <div class="flex items-center justify-between mb-2">
              <h4 class="text-sm font-extrabold text-slate-900">ملف netlify.toml المرفق</h4>
              <button type="button" id="copy-toml-btn" class="px-2.5 py-1 rounded-lg bg-[#0f2942] text-white text-[11px] font-bold">نسخ</button>
            </div>
            <pre dir="ltr" class="bg-slate-900 text-teal-200 p-3 rounded-xl text-xs overflow-x-auto leading-6"><code>${escapeHtml(tomlText)}</code></pre>
          </div>
        </div>
      `;

      document.getElementById('copy-toml-btn').addEventListener('click', () => copyText(tomlText));
    }


// ==================== MODULE: actions.js ====================
// === ACTIONS & MODALS ===
    function quickEndorse(letterId) {
      const letter = state.letters.find(l => l.id === letterId);
      if (!letter) return;
      openModal('تهميش فوري بضغطة زر وتحديد مهلة الإنجاز', `
        <p class="text-xs text-slate-600 mb-3">الكتاب رقم <strong class="font-mono">${escapeHtml(letter.bookNo)}</strong>: ${escapeHtml(letter.subject)}</p>
        <div class="mb-4">
          <label class="block text-xs font-bold text-slate-700 mb-1">مهلة إنجاز الشعبة (SLA)</label>
          <input id="endorse-due" type="date" value="${escapeHtml(letter.dueDate || todayDateStr())}" class="w-full sm:w-56 px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
        </div>
        <p class="text-xs font-bold text-slate-700 mb-2">اختر صيغة تهميش جاهزة (تُعتمد فوراً بضغطة واحدة):</p>
        <div class="grid grid-cols-1 gap-2 mb-4">
          ${state.quickStamps.map((st, idx) => `
            <button type="button" onclick="applyEndorsement('${letter.id}', state.quickStamps[${idx}])" class="text-right p-3 rounded-xl border border-teal-200 bg-teal-50/70 hover:bg-teal-100 text-teal-900 text-xs font-bold flex items-center justify-between gap-2 transition">
              <span>«${escapeHtml(st)}»</span>
              <i data-lucide="stamp" class="w-4 h-4 shrink-0"></i>
            </button>
          `).join('')}
        </div>
        <div class="pt-3 border-t border-slate-200">
          <label class="block text-xs font-bold text-slate-700 mb-1.5">أو اكتب تهميشاً مخصصاً:</label>
          <div class="flex gap-2">
            <input id="custom-stamp" type="text" placeholder="اكتب التهميش الإداري..." class="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:border-teal-600" />
            <button type="button" onclick="applyEndorsement('${letter.id}', document.getElementById('custom-stamp').value)" class="px-4 py-2 rounded-xl bg-[#0f2942] text-white text-xs font-bold shrink-0">اعتماد</button>
          </div>
        </div>
      `);
    }

    function applyEndorsement(letterId, text) {
      const letter = state.letters.find(l => l.id === letterId);
      if (!letter || !String(text || '').trim()) {
        showToast('يرجى كتابة نص التهميش', 'warning');
        return;
      }
      const dueEl = document.getElementById('endorse-due');
      if (dueEl && dueEl.value) letter.dueDate = dueEl.value;
      letter.endorsementText = text.trim();
      letter.endorsedBy = currentUser.name;
      letter.endorsedAt = nowStr();
      letter.status = 'endorsed_waiting_original';
      letter.returnReason = '';
      pushHistory(letter, `تهميش مدير القسم: «${letter.endorsementText}»`);
      addAudit('تهميش بضغطة زر', `تهميش الكتاب ${letter.bookNo} (${letter.toName}): ${letter.endorsementText}`);
      saveState();
      closeModal();
      renderSidebar();
      renderCurrentTab();
      showToast('تم تهميش الكتاب وإشعار الشعبة والمدرسة');
    }

    function openRedirectModal(letterId) {
      const letter = state.letters.find(l => l.id === letterId);
      if (!letter) return;
      openModal(`إعادة توجيه / إحالة الكتاب ${letter.bookNo}`, `
        <form id="redirect-form" class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">الشعبة / الوحدة الجديدة</label>
            <select id="redir-div" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white outline-none">
              ${state.divisions.map(d => `<option value="${d.id}" ${d.id === letter.toEntityId ? 'selected' : ''}>${escapeHtml(d.name)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">سبب الإحالة أو التوجيه</label>
            <input id="redir-note" type="text" required placeholder="مثال: للاختصاص وإعداد الموقف" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
          </div>
          <button type="submit" class="w-full py-2.5 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold">تأكيد إعادة التوجيه</button>
        </form>
      `);
      document.getElementById('redirect-form').addEventListener('submit', e => {
        e.preventDefault();
        const divObj = state.divisions.find(d => d.id === document.getElementById('redir-div').value);
        const note = document.getElementById('redir-note').value.trim();
        letter.toEntityId = divObj.id;
        letter.toName = divObj.name;
        pushHistory(letter, `إعادة إحالة إلى ${divObj.name}: ${note}`);
        addAudit('إعادة إحالة كتاب', `تحويل الكتاب ${letter.bookNo} إلى ${divObj.name} (${note})`);
        saveState();
        closeModal();
        renderSidebar();
        renderCurrentTab();
        showToast(`تمت إحالة الكتاب إلى ${divObj.name}`);
      });
    }

    function openReturnLetterModal(letterId) {
      const letter = state.letters.find(l => l.id === letterId);
      if (!letter) return;
      openModal(`إرجاع الكتاب ${letter.bookNo} للمدرسة للاستيفاء`, `
        <form id="return-form" class="space-y-4">
          <p class="text-xs text-slate-600">سيصل إشعار فوري إلى حساب <strong>${escapeHtml(letter.fromName)}</strong> لتصحيح الملاحظة وإعادة إرسال الكتاب.</p>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">سبب الإرجاع</label>
            <textarea id="ret-reason" rows="3" required placeholder="مثال: ينقصه توقيع مدير المدرسة أو المرفق غير واضح..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"></textarea>
          </div>
          <button type="submit" class="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold">تأكيد الإرجاع للاستيفاء</button>
        </form>
      `);
      document.getElementById('return-form').addEventListener('submit', e => {
        e.preventDefault();
        const reason = document.getElementById('ret-reason').value.trim();
        letter.status = 'returned';
        letter.returnReason = reason;
        pushHistory(letter, `إرجاع للمدرسة للاستيفاء: ${reason}`);
        addAudit('إرجاع للاستيفاء', `إرجاع الكتاب ${letter.bookNo} إلى ${letter.fromName}: ${reason}`);
        saveState();
        closeModal();
        renderSidebar();
        renderCurrentTab();
        showToast('تم إرجاع الكتاب للمدرسة مع بيان السبب', 'warning');
      });
    }

    function resubmitSchoolLetter(letterId) {
      const letter = state.letters.find(l => l.id === letterId);
      if (!letter) return;
      letter.status = 'pending_endorsement';
      letter.returnReason = '';
      pushHistory(letter, 'تم استيفاء الملاحظة وإعادة إرسال الكتاب للقسم');
      addAudit('إعادة إرسال كتاب', `أعادت ${currentUser.name} إرسال الكتاب ${letter.bookNo} بعد الاستيفاء`);
      saveState();
      renderSidebar();
      renderCurrentTab();
      showToast('تمت إعادة إرسال الكتاب إلى مدير القسم');
    }

    function openDivisionActionModal(letterId) {
      const letter = state.letters.find(l => l.id === letterId);
      if (!letter) return;
      openModal(`تحديث موقف الشعبة للكتاب ${letter.bookNo}`, `
        <form id="div-action-form" class="space-y-4">
          <div class="p-3 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-900">
            <strong>تهميش مدير القسم:</strong> «${escapeHtml(letter.endorsementText || 'لا يوجد')}»
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">حالة التنفيذ الجديدة</label>
            <select id="da-status" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none">
              <option value="in_progress" ${letter.status === 'in_progress' ? 'selected' : ''}>قيد التنفيذ والمتابعة</option>
              <option value="completed_by_division">مُنجز — مرفوع لمدير القسم / جاهز للإغلاق</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">ملاحظة / موقف الشعبة الرسمي</label>
            <textarea id="da-note" rows="3" required placeholder="اكتب الإجراء المتخذ أو خلاصة التدقيق..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none">${escapeHtml(letter.divisionNote || '')}</textarea>
          </div>
          <button type="submit" class="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold">حفظ التحديث وإشعار المدير</button>
        </form>
      `);
      document.getElementById('div-action-form').addEventListener('submit', e => {
        e.preventDefault();
        const st = document.getElementById('da-status').value;
        const note = document.getElementById('da-note').value.trim();
        letter.status = st;
        letter.divisionNote = note;
        pushHistory(letter, `${st === 'completed_by_division' ? 'تم الإنجاز' : 'قيد التنفيذ'}: ${note}`);
        addAudit('تحديث موقف شعبة', `تحديث الكتاب ${letter.bookNo} من قبل ${currentUser.name}: ${note}`);
        saveState();
        closeModal();
        renderSidebar();
        renderCurrentTab();
        showToast('تم تحديث موقف الشعبة وإرسال إشعار لمدير القسم');
      });
    }

    function markOriginalReceived(letterId) {
      const letter = state.letters.find(l => l.id === letterId);
      if (!letter) return;
      letter.originalReceived = true;
      letter.status = 'original_received';
      pushHistory(letter, 'تم تأكيد استلام الكتاب الورقي الرسمي وإغلاق حلقة المتابعة');
      addAudit('تأكيد وصول الأصل', `استلام النسخة الرسمية للكتاب ${letter.bookNo} من ${letter.fromName}`);
      saveState();
      renderSidebar();
      renderCurrentTab();
      showToast('تم تأكيد وصول الكتاب الورقي الرسمي وإغلاق المعاملة');
    }

    function acknowledgeSchoolLetter(letterId) {
      const letter = state.letters.find(l => l.id === letterId);
      if (!letter) return;
      letter.schoolAcknowledged = true;
      pushHistory(letter, 'تم تأكيد الاستلام والاطلاع من إدارة المدرسة');
      addAudit('تأكيد استلام مدرسة', `أكّدت ${currentUser.name} استلام الكتاب الصادر ${letter.bookNo}`);
      saveState();
      renderSidebar();
      renderCurrentTab();
      showToast('تم تسجيل استلام المدرسة في سجل الحوكمة');
    }

    function openLetterDetail(letterId) {
      const l = state.letters.find(x => x.id === letterId);
      if (!l) return;
      const history = l.history || [];
      openModal(`معاينة الكتاب رقم ${l.bookNo}`, `
        <div id="print-area" class="official-letter rounded-xl p-6 space-y-5">
          <div class="flex items-start justify-between border-b-2 border-[#0f2942] pb-4 gap-3">
            <div>
              <p class="text-xs font-bold text-slate-500">${escapeHtml(state.settings.ministryLine)}</p>
              <h4 class="text-lg font-extrabold text-[#0f2942] mt-0.5">${escapeHtml(state.settings.departmentName)}</h4>
              <p class="text-xs font-bold text-teal-700 mt-0.5">${l.direction === 'outgoing' ? 'كتاب رسمي صادر' : 'كتاب وارد عبر البوابة الإلكترونية'}</p>
            </div>
            <div class="text-left text-xs font-mono text-slate-700 space-y-1 shrink-0">
              <p>العدد: <strong>${escapeHtml(l.bookNo)}</strong></p>
              <p>التاريخ: <strong>${escapeHtml(l.bookDate)}</strong></p>
              ${l.dueDate ? `<p>المهلة: <strong>${escapeHtml(l.dueDate)}</strong></p>` : ''}
            </div>
          </div>

          ${renderLetterTimeline(l)}

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <p><span class="text-slate-500">الجهة المرسلة:</span> <strong class="text-slate-900">${escapeHtml(l.fromName)}</strong></p>
            <p><span class="text-slate-500">الجهة المستلمة:</span> <strong class="text-slate-900">${escapeHtml(l.toName)}</strong></p>
            <p><span class="text-slate-500">المرفق:</span> <strong>${escapeHtml(l.attachmentName)} (${escapeHtml(l.attachmentSize)})</strong></p>
            <p><span class="text-slate-500">الحالة:</span> ${statusBadge(l)}</p>
          </div>

          ${l.attachmentUrl ? `<p class="text-xs no-print"><a href="${escapeHtml(l.attachmentUrl)}" target="_blank" rel="noopener" class="text-teal-700 font-bold underline">فتح المرفق السحابي (Google Drive)</a></p>` : ''}

          <div class="pt-3 border-t border-slate-200 space-y-2.5 no-print">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <p class="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                <i data-lucide="paperclip" class="w-4 h-4 text-teal-600"></i>
                <span>الصور والملفات المرفقة (${(l.attachments || []).length})</span>
              </p>
              <label class="px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 text-[11px] font-bold cursor-pointer flex items-center gap-1">
                <i data-lucide="upload" class="w-3.5 h-3.5"></i><span>إرفاق صور/ملفات إضافية</span>
                <input type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt" class="hidden" onchange="addAttachmentsToExistingLetter('${l.id}', this.files)" />
              </label>
            </div>
            ${(l.attachments || []).length === 0 ? `<p class="text-[11px] text-slate-400">لا توجد صور أو ملفات مرفوعة مباشرة على هذا الكتاب بعد.</p>` : `
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                ${(l.attachments || []).map(att => {
                  const isImg = (att.type || '').startsWith('image/');
                  return isImg ? `
                    <div class="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                      <button type="button" onclick="openImageLightbox('${l.id}', '${att.id}')" class="block w-full h-36 overflow-hidden bg-slate-900/5">
                        <img src="${att.dataUrl}" alt="${escapeHtml(att.name)}" class="w-full h-full object-cover hover:scale-105 transition" />
                      </button>
                      <div class="p-2 flex items-center justify-between gap-2 text-[11px]">
                        <span class="font-bold text-slate-800 truncate">${escapeHtml(att.name)}</span>
                        <a href="${att.dataUrl}" download="${escapeHtml(att.name)}" class="text-teal-700 font-bold shrink-0 hover:underline">تحميل</a>
                      </div>
                    </div>
                  ` : `
                    <div class="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                      <div class="flex items-center gap-2 min-w-0">
                        <div class="w-9 h-9 rounded-lg bg-white border border-slate-200 text-[#0f2942] flex items-center justify-center shrink-0"><i data-lucide="file-text" class="w-4 h-4"></i></div>
                        <div class="min-w-0">
                          <p class="text-xs font-bold text-slate-900 truncate">${escapeHtml(att.name)}</p>
                          <p class="text-[10px] text-slate-400">${escapeHtml(att.size)}</p>
                        </div>
                      </div>
                      <a href="${att.dataUrl}" download="${escapeHtml(att.name)}" class="px-2.5 py-1.5 rounded-lg bg-[#0f2942] hover:bg-[#1a3f63] text-white text-[11px] font-bold shrink-0">تحميل</a>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>

          <div>
            <p class="text-xs font-bold text-slate-500 mb-1">الموضوع:</p>
            <p class="text-base font-extrabold text-slate-900 underline decoration-teal-500 underline-offset-4">${escapeHtml(l.subject)}</p>
          </div>

          <p class="text-sm leading-8 text-slate-800 whitespace-pre-line">${escapeHtml(l.body)}</p>

          ${l.endorsementText ? `
            <div class="stamp-badge rounded-xl p-4 mt-4">
              <p class="text-xs font-extrabold">التهميش الإلكتروني المعتمد:</p>
              <p class="text-sm font-bold mt-1">«${escapeHtml(l.endorsementText)}»</p>
              <p class="text-[11px] mt-2 opacity-80">الموقّع: ${escapeHtml(l.endorsedBy)} • ${escapeHtml(l.endorsedAt)}</p>
            </div>
          ` : ''}

          ${l.divisionNote ? `
            <div class="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900">
              <p class="font-extrabold">موقف الشعبة / الوحدة المعنية:</p>
              <p class="mt-1">${escapeHtml(l.divisionNote)}</p>
            </div>
          ` : ''}

          ${l.returnReason ? `
            <div class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900">
              <p class="font-extrabold">ملاحظة الإرجاع للاستيفاء:</p>
              <p class="mt-1">${escapeHtml(l.returnReason)}</p>
            </div>
          ` : ''}

          <div class="pt-4 border-t border-slate-200 flex items-end justify-between gap-4 text-xs text-slate-600">
            <div class="flex items-center gap-3">
              <div id="letter-qr-box" class="w-[74px] h-[74px] p-1 bg-white border border-slate-300 rounded-lg shrink-0 flex items-center justify-center"></div>
              <div class="space-y-0.5">
                <p class="text-[10px] font-extrabold text-[#0f2942]">رمز التحقق الإلكتروني (QR)</p>
                <p class="max-w-xs text-[10px] leading-4 text-slate-400">${escapeHtml(state.settings.officialFooter)}</p>
              </div>
            </div>
            <div class="text-center shrink-0">
              <p class="font-bold text-slate-900">${escapeHtml(state.settings.managerName)}</p>
              <p class="text-[11px] text-slate-500">مدير القسم</p>
            </div>
          </div>
        </div>

        ${history.length > 0 ? `
          <div class="mt-4 pt-4 border-t border-slate-200 no-print">
            <p class="text-xs font-extrabold text-slate-800 mb-2">التسلسل الزمني للمعاملة:</p>
            <div class="space-y-1.5">
              ${history.map(h => `
                <div class="text-[11px] flex items-start gap-2 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                  <span class="font-mono text-slate-400 shrink-0">${escapeHtml(h.time)}</span>
                  <span class="font-bold text-slate-800 shrink-0">${escapeHtml(h.actor)}:</span>
                  <span class="text-slate-600">${escapeHtml(h.note)}</span>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        ${l.direction === 'outgoing' ? (() => {
          const sameBook = (state.letters || []).filter(x => x.direction === 'outgoing' && x.bookNo === l.bookNo);
          const replies = (state.letters || []).filter(x => x.direction === 'incoming' && (x.replyToLetterId === l.id || x.replyToBookNo === l.bookNo || String(x.subject || '').includes(l.bookNo)));
          const waText = encodeURIComponent(`تحية طيبة من قسم تربية الحجاج، نود التذكير بالاطلاع وتأكيد استلام الكتاب الصادر رقم (${l.bookNo}) بتاريخ ${l.bookDate} — الموضوع: ${l.subject}`);
          return `
            <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs no-print">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <p class="font-extrabold text-[#0f2942]">متابعة الاستلام والردود المرتبطة</p>
                <a href="https://wa.me/?text=${waText}" target="_blank" rel="noopener" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold">تذكير عبر واتساب</a>
              </div>
              <div class="flex flex-wrap gap-1.5">
                ${sameBook.map(b => `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${b.schoolAcknowledged ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">${escapeHtml(b.toName)}: ${b.schoolAcknowledged ? 'تم الاستلام ✓' : 'بانتظار الاستلام'}</span>`).join('')}
              </div>
              ${replies.length > 0 ? `<div class="pt-1 border-t border-slate-200 space-y-1"><p class="text-[11px] font-bold text-teal-800">الردود الواردة (${replies.length}):</p>${replies.map(r => `<button type="button" onclick="openLetterDetail('${r.id}')" class="block text-right text-[11px] text-sky-700 hover:underline font-bold">• كتاب ${escapeHtml(r.bookNo)} من ${escapeHtml(r.fromName)} — ${escapeHtml(r.subject)}</button>`).join('')}</div>` : `<p class="text-[11px] text-slate-400">لا توجد ردود واردة مرتبطة بهذا الكتاب بعد.</p>`}
            </div>`;
        })() : ''}

        <div class="flex flex-wrap justify-end gap-2 mt-4 no-print">
          ${(currentUser && (currentUser.role === 'manager' || hasPerm('canIssueLetters'))) ? `
            <button type="button" onclick="openEditLetterModal('${l.id}')" class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center gap-1.5">
              <i data-lucide="pencil" class="w-4 h-4"></i><span>تعديل الكتاب</span>
            </button>
            <button type="button" onclick="deleteLetterById('${l.id}')" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5">
              <i data-lucide="trash-2" class="w-4 h-4"></i><span>حذف الكتاب</span>
            </button>
          ` : ''}
          <button type="button" onclick="openUploadReceipt('${l.id}')" class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5">
            <i data-lucide="receipt" class="w-4 h-4"></i><span>وصل الرفع الإلكتروني</span>
          </button>
          ${l.direction === 'outgoing' ? `
            <button type="button" onclick="printOfficialLetterById('${l.id}')" class="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5">
              <i data-lucide="file-text" class="w-4 h-4"></i><span>طباعة رسمية (A4)</span>
            </button>
          ` : ''}
          <button type="button" onclick="window.print()" class="px-4 py-2 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold flex items-center gap-1.5">
            <i data-lucide="printer" class="w-4 h-4"></i><span>طباعة / حفظ PDF</span>
          </button>
          <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold">إغلاق</button>
        </div>
      `);
      renderQR('letter-qr-box', ensureLetterVerifyCode(l), 74);
    }


    function purgeExpiredTrashLetters() {
      if (!Array.isArray(state.settings.trashLetters)) state.settings.trashLetters = [];
      const nowMs = Date.now();
      const maxAgeMs = 30 * 24 * 60 * 60 * 1000;
      state.settings.trashLetters = state.settings.trashLetters.filter(item => {
        const deletedMs = Number(item.deletedAtMs || nowMs);
        return (nowMs - deletedMs) < maxAgeMs;
      });
    }

    function deleteLetterById(letterId, _confirmed = false) {
      const l = (state.letters || []).find(x => x.id === letterId);
      if (!l) return;
      if (!currentUser || (currentUser.role !== 'manager' && !hasPerm('canIssueLetters'))) {
        showToast('ليست لديك صلاحية حذف الكتب', 'error');
        return;
      }
      if (typeof appConfirm === 'function' && !_confirmed) { appConfirm(`نقل الكتاب رقم (${l.bookNo}) إلى سلة المحذوفات لمدة 30 يوماً؟\nالموضوع: ${l.subject}\n(يمكنك استعادته في أي وقت خلال 30 يوماً)`, () => deleteLetterById(letterId, true), 'نقل إلى سلة المحذوفات', 'نعم، نقل'); return; }
      purgeExpiredTrashLetters();
      state.settings.trashLetters.unshift({
        letter: l,
        deletedAt: nowStr(),
        deletedAtMs: Date.now(),
        deletedBy: currentUser.name || 'الإدارة'
      });
      state.letters = state.letters.filter(x => x.id !== letterId);
      addAudit('نقل كتاب إلى سلة المحذوفات', `الكتاب رقم ${l.bookNo}: ${l.subject}`);
      saveState();
      closeModal();
      renderSidebar();
      renderCurrentTab();
      showToast(`تم نقل الكتاب رقم ${l.bookNo} إلى سلة المحذوفات (30 يوماً)`);
    }

    function restoreTrashedLetter(idx) {
      purgeExpiredTrashLetters();
      const item = state.settings.trashLetters[idx];
      if (!item || !item.letter) return;
      state.letters.unshift(item.letter);
      state.settings.trashLetters.splice(idx, 1);
      addAudit('استعادة كتاب من سلة المحذوفات', `استعادة الكتاب رقم ${item.letter.bookNo}: ${item.letter.subject}`);
      saveState();
      renderSidebar();
      renderCurrentTab();
      showToast(`تمت استعادة الكتاب رقم ${item.letter.bookNo}`);
      openTrashLettersModal();
    }

    function permanentlyDeleteTrashedLetter(idx) {
      if (!currentUser || currentUser.role !== 'manager') {
        showToast('الحذف النهائي متاح لمدير القسم فقط', 'error');
        return;
      }
      const item = state.settings.trashLetters[idx];
      if (!item || !item.letter) return;
      if (typeof appConfirm === 'function' && !_confirmed) { appConfirm(`حذف نهائي لا يمكن التراجع عنه للكتاب رقم (${item.letter.bookNo})؟`, () => permanentlyDeleteTrashedLetter(letterId, true), 'حذف نهائي', 'حذف نهائياً'); return; }
      state.settings.trashLetters.splice(idx, 1);
      addAudit('حذف نهائي لكتاب', `الكتاب رقم ${item.letter.bookNo}: ${item.letter.subject}`);
      saveState();
      showToast('تم الحذف النهائي للكتاب');
      openTrashLettersModal();
    }

    function openTrashLettersModal() {
      purgeExpiredTrashLetters();
      const list = state.settings.trashLetters || [];
      const isMgr = currentUser && currentUser.role === 'manager';
      openModal(`سلة المحذوفات (${list.length}) — الحفظ التلقائي 30 يوماً`, `
        <div class="space-y-3">
          ${list.length === 0 ? `
            <div class="p-8 text-center text-slate-400 text-sm font-bold">سلة المحذوفات فارغة حالياً.</div>
          ` : list.map((item, idx) => {
            const l = item.letter || {};
            const daysLeft = Math.max(0, 30 - Math.floor((Date.now() - Number(item.deletedAtMs || Date.now())) / (24 * 60 * 60 * 1000)));
            return `
              <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div class="space-y-0.5">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="font-mono font-bold bg-white px-2 py-0.5 rounded border border-slate-200">كتاب ${escapeHtml(l.bookNo || '-')}</span>
                    <span class="text-slate-500">${l.direction === 'outgoing' ? 'صادر' : 'وارد'}</span>
                    <span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">متبقي ${daysLeft} يوم</span>
                  </div>
                  <div class="font-extrabold text-slate-900">${escapeHtml(l.subject || '-')}</div>
                  <div class="text-[11px] text-slate-500">حُذف بواسطة: ${escapeHtml(item.deletedBy || '-')} • ${escapeHtml(item.deletedAt || '-')}</div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <button type="button" onclick="restoreTrashedLetter(${idx})" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold">استعادة</button>
                  ${isMgr ? `<button type="button" onclick="permanentlyDeleteTrashedLetter(${idx})" class="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold">حذف نهائي</button>` : ''}
                </div>
              </div>
            `;
          }).join('')}
          <div class="flex justify-end pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold">إغلاق</button>
          </div>
        </div>
      `);
    }

    function openEditLetterModal(letterId) {
      const l = state.letters.find(x => x.id === letterId);
      if (!l) return;
      if (!currentUser || (currentUser.role !== 'manager' && !hasPerm('canIssueLetters'))) {
        showToast('ليست لديك صلاحية تعديل الكتب', 'error');
        return;
      }
      openModal(`تعديل بيانات الكتاب رقم ${escapeHtml(l.bookNo)}`, `
        <form id="edit-letter-form" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">العدد (رقم الكتاب)</label>
              <input id="el-bookno" type="text" required value="${escapeHtml(l.bookNo || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none font-mono" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">التاريخ</label>
              <input id="el-date" type="date" required value="${escapeHtml(l.bookDate || todayDateStr())}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">الجهة المستلمة</label>
              <input id="el-toname" type="text" required value="${escapeHtml(l.toName || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">الأولوية</label>
              <select id="el-priority" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none">
                <option value="normal" ${l.priority === 'normal' ? 'selected' : ''}>عادي</option>
                <option value="urgent" ${l.priority === 'urgent' ? 'selected' : ''}>عاجل</option>
                <option value="secret" ${l.priority === 'secret' ? 'selected' : ''}>سري</option>
              </select>
            </div>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">موضوع الكتاب</label>
            <input id="el-subject" type="text" required value="${escapeHtml(l.subject || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">نص الكتاب الرسمي</label>
            <textarea id="el-body" rows="6" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm leading-7 outline-none">${escapeHtml(l.body || '')}</textarea>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="openLetterDetail('${l.id}')" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold">إلغاء</button>
            <button type="submit" class="px-5 py-2 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold">حفظ التعديلات</button>
          </div>
        </form>
      `);
      document.getElementById('edit-letter-form').addEventListener('submit', e => {
        e.preventDefault();
        l.bookNo = document.getElementById('el-bookno').value.trim();
        l.bookDate = document.getElementById('el-date').value;
        l.toName = document.getElementById('el-toname').value.trim();
        l.priority = document.getElementById('el-priority').value;
        l.subject = document.getElementById('el-subject').value.trim();
        l.body = document.getElementById('el-body').value;
        l.updatedAt = nowStr();
        if (!Array.isArray(l.history)) l.history = [];
        l.history.push({ time: nowStr(), actor: currentUser.name, note: 'تعديل بيانات/نص الكتاب' });
        addAudit('تعديل كتاب رسمي', `تعديل الكتاب رقم ${l.bookNo}: ${l.subject}`);
        saveState();
        showToast('تم حفظ تعديلات الكتاب بنجاح');
        openLetterDetail(l.id);
      });
    }

    function openIssueLetterModal(preselectedSchoolId = '') {
      const nextNo = state.settings.nextOutgoingNo || (1550 + state.letters.filter(l => l.direction === 'outgoing').length);
      openModal('تصدير كتاب رسمي جديد وتوجيهه لمدرسة', `
        <form id="issue-letter-form" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">رقم الصادر</label>
              <input id="out-no" type="text" required value="${nextNo}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">التاريخ</label>
              <input id="out-date" type="date" required value="${todayDateStr()}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">توجيه الكتاب إلى:</label>
              <select id="out-target" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none">
                <option value="ALL">تعميم إلى جميع المدارس النشطة</option>
                <option value="STAGE_ابتدائية">كل المدارس الابتدائية فقط</option>
                <option value="STAGE_متوسطة">كل المدارس المتوسطة فقط</option>
                <option value="STAGE_ثانوية">كل المدارس الثانوية فقط</option>
                <option value="MULTI">اختيار عدة مدارس محددة...</option>
                ${state.schools.filter(s => s.active !== false).map(s => `<option value="${s.id}" ${s.id === preselectedSchoolId ? 'selected' : ''}>${escapeHtml(s.name)} (${escapeHtml(s.username)})</option>`).join('')}
              </select>
              <div id="out-multi-wrap" class="hidden mt-2 max-h-36 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2 space-y-1 text-xs">
                ${state.schools.filter(s => s.active !== false).map(s => `<label class="flex items-center gap-2 cursor-pointer"><input type="checkbox" class="out-multi-chk rounded" value="${s.id}"><span>${escapeHtml(s.name)}</span></label>`).join('')}
              </div>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">الأولوية</label>
              <select id="out-priority" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none">
                <option value="normal">عادي</option>
                <option value="urgent">عاجل</option>
                <option value="secret">سري</option>
              </select>
            </div>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">موضوع الكتاب</label>
            <input id="out-subject" type="text" required placeholder="موضوع الكتاب الرسمي الصادر..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">نص الكتاب الرسمي</label>
            <textarea id="out-body" rows="4" required placeholder="تحية طيبة... يُرجى العمل بموجب..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"></textarea>
          </div>
          <div class="space-y-2">
            <label class="block text-xs font-bold text-slate-700">إرفاق صور أو ملفات مع الكتاب الصادر (اختياري)</label>
            <label class="flex items-center justify-center gap-2 p-3 rounded-xl border-2 border-dashed border-slate-300 hover:border-teal-500 bg-slate-50 cursor-pointer text-xs font-bold text-slate-700">
              <i data-lucide="image-plus" class="w-4 h-4 text-teal-600"></i>
              <span>اختر صور أو ملفات PDF / Word / Excel</span>
              <input id="out-files" type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt" class="hidden" />
            </label>
            <div id="out-file-previews" class="grid grid-cols-1 sm:grid-cols-2 gap-2"></div>
          </div>
          <button type="submit" class="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm flex items-center justify-center gap-2">
            <i data-lucide="send" class="w-4 h-4"></i><span>تصدير وإرسال إلى يوزر المدرسة</span>
          </button>
        </form>
      `);

      pendingOutgoingAttachments = [];
      document.getElementById('out-files').addEventListener('change', e => {
        readFilesAsAttachments(e.target.files, pendingOutgoingAttachments, () => {
          renderPendingChips(pendingOutgoingAttachments, 'out-file-previews', 'removePendingOutgoing');
          e.target.value = '';
        });
      });

      document.getElementById('out-target').addEventListener('change', ev => {
        document.getElementById('out-multi-wrap')?.classList.toggle('hidden', ev.target.value !== 'MULTI');
      });
      document.getElementById('issue-letter-form').addEventListener('submit', e => {
        e.preventDefault();
        const target = document.getElementById('out-target').value;
        const activeSchools = state.schools.filter(s => s.active !== false);
        let targets = [];
        if (target === 'ALL') targets = activeSchools;
        else if (target.startsWith('STAGE_')) targets = activeSchools.filter(s => s.stage === target.replace('STAGE_', ''));
        else if (target === 'MULTI') {
          const picked = Array.from(document.querySelectorAll('.out-multi-chk:checked')).map(c => c.value);
          targets = activeSchools.filter(s => picked.includes(s.id));
        } else targets = activeSchools.filter(s => s.id === target);
        if (targets.length === 0) {
          showToast('لا توجد مدارس نشطة مستهدفة', 'warning');
          return;
        }
        const bookNo = document.getElementById('out-no').value.trim();
        const bookDate = document.getElementById('out-date').value;
        const subject = document.getElementById('out-subject').value.trim();
        const body = document.getElementById('out-body').value.trim();
        const priority = document.getElementById('out-priority').value;

        targets.forEach(s => {
          state.letters.unshift({
            id: 'LTR-OUT-' + Date.now() + '-' + s.id,
            verifyCode: `HJ-${String(bookDate || todayDateStr()).slice(0,4)}-${String(bookNo).replace(/\s+/g,'')}-${Math.random().toString(16).slice(2,6).toUpperCase()}`,
            direction: 'outgoing',
            bookNo,
            bookDate,
            dueDate: '',
            subject,
            body,
            priority,
            fromEntityId: currentUser.entityId,
            fromName: currentUser.name,
            toEntityId: s.id,
            toName: s.name,
            attachments: pendingOutgoingAttachments.slice(),
            attachmentName: pendingOutgoingAttachments.length
              ? (pendingOutgoingAttachments.length === 1 ? pendingOutgoingAttachments[0].name : `${pendingOutgoingAttachments.length} مرفقات (صور/ملفات)`)
              : 'بدون مرفق',
            attachmentSize: pendingOutgoingAttachments.length === 1 ? pendingOutgoingAttachments[0].size : (pendingOutgoingAttachments.length > 1 ? `${pendingOutgoingAttachments.length} ملفات` : '—'),
            attachmentUrl: '',
            status: 'issued',
            endorsementText: `صادر ومعتمد إلكترونياً من ${currentUser.name}`,
            endorsedBy: currentUser.name,
            endorsedAt: nowStr(),
            divisionNote: '',
            returnReason: '',
            originalReceived: true,
            schoolAcknowledged: false,
            createdAt: nowStr(),
            history: [{ time: nowStr(), actor: currentUser.name, note: `تصدير الكتاب وتوجيهه إلى ${s.name}` }]
          });
        });
        pendingOutgoingAttachments = [];
        state.settings.nextOutgoingNo = (parseInt(bookNo, 10) || 1550) + 1;
        addAudit('تصدير كتاب رسمي', `تصدير الكتاب ${bookNo} إلى ${target === 'ALL' ? `جميع المدارس (${targets.length})` : targets[0].name}`);
        saveState();
        closeModal();
        renderSidebar();
        renderCurrentTab();
        showToast(target === 'ALL' ? 'تم تصدير التعميم لجميع المدارس النشطة' : `تم تصدير الكتاب إلى ${targets[0].name}`);
      });
    }

    // Division CRUD
    function openAddEntityUserModal(role, entityId, entityName) {
      const roleHint = role === 'school' ? 'مثال: مدير المدرسة / معاون / موظف بريد' : 'مثال: مسؤول الشعبة / مدقق / متابعة';
      const suggestedPrefix = role === 'school' ? entityId + '_u' : 'div_u';
      const count = state.users.filter(x => x.entityId === entityId).length + 1;
      openModal(`إضافة يوزر دخول جديد لـ ${entityName}`, `
        <form id="add-entity-user-form" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">اسم الموظف / الحساب</label>
              <input id="eu-name" type="text" required placeholder="الاسم الكامل" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">الصفة الإدارية</label>
              <input id="eu-label" type="text" required placeholder="${roleHint}" value="${role === 'school' ? 'موظف إدارة مدرسة' : 'موظف شعبة / وحدة'}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">اسم المستخدم (User)</label>
              <input id="eu-user" type="text" required value="${escapeHtml(suggestedPrefix + count)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono outline-none" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">كلمة المرور</label>
              <input id="eu-pass" type="text" required value="1234" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono outline-none" />
            </div>
          </div>
          <button type="submit" class="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold">إنشاء اليوزر وربطه فوراً</button>
        </form>
      `);
      document.getElementById('add-entity-user-form').addEventListener('submit', e => {
        e.preventDefault();
        const username = document.getElementById('eu-user').value.trim();
        if (state.users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
          showToast('اسم المستخدم موجود مسبقاً، اختر اسماً آخر', 'error');
          return;
        }
        const displayName = document.getElementById('eu-name').value.trim();
        state.users.push({
          id: 'u_' + Date.now(),
          username,
          password: document.getElementById('eu-pass').value.trim(),
          role,
          roleLabel: document.getElementById('eu-label').value.trim(),
          name: displayName,
          entityId,
          active: true,
          permissions: defaultPermsForRole(role)
        });
        addAudit('إضافة يوزر جديد', `إنشاء اليوزر ${username} (${displayName}) ضمن ${entityName}`);
        saveState();
        closeModal();
        renderCurrentTab();
        showToast(`تم إنشاء اليوزر ${username} وربطه بـ ${entityName}`);
      });
    }

    function toggleSingleUserActive(userId) {
      const u = state.users.find(x => x.id === userId);
      if (!u) return;
      u.active = u.active === false;
      addAudit(u.active ? 'تفعيل يوزر' : 'تعطيل يوزر', `${u.active ? 'تفعيل' : 'تعطيل'} الحساب ${u.username}`);
      saveState();
      renderCurrentTab();
      showToast(u.active ? `تم تفعيل ${u.username}` : `تم تعطيل ${u.username}`, 'info');
    }

    function deleteSingleUser(userId) {
      const u = state.users.find(x => x.id === userId);
      if (!u) return;
      confirmAction('حذف حساب الدخول', `هل أنت متأكد من حذف اليوزر "${u.username}" (${u.name})؟`, 'حذف اليوزر', () => {
        state.users = state.users.filter(x => x.id !== userId);
        addAudit('حذف يوزر', `حذف الحساب ${u.username} (${u.name})`);
        saveState();
        renderCurrentTab();
        showToast(`تم حذف اليوزر ${u.username}`, 'info');
      });
    }

    function openAddDivisionModal(preselectedParentId = '') {
      const parentOptions = (state.divisions || []).filter(x => getDivKind(x) === 'شعبة' && !x.parentDivisionId);
      const isSubUnit = Boolean(preselectedParentId);
      openModal(isSubUnit ? 'إضافة وحدة فرعية داخل شعبة' : 'إضافة شعبة أو وحدة جديدة', `
        <form id="add-div-form" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">النوع</label>
              <select id="nd-type" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none">
                <option value="شعبة" ${!isSubUnit ? 'selected' : ''}>شعبة</option>
                <option value="وحدة" ${isSubUnit ? 'selected' : ''}>وحدة</option>
              </select>
            </div>
            <div class="sm:col-span-2">
              <label class="block text-xs font-bold text-slate-700 mb-1">اسم الشعبة / الوحدة</label>
              <input id="nd-name" type="text" required placeholder="مثال: وحدة الإحصاء والمعلومات" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
            </div>
          </div>
          <div id="nd-parent-wrap" class="${isSubUnit ? '' : 'hidden'}">
            <label class="block text-xs font-bold text-slate-700 mb-1">تابعة إلى شعبة (اختياري — اتركها «مستقلة» للوحدات الأخرى)</label>
            <select id="nd-parent" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none">
              <option value="">بدون (وحدة مستقلة / أخرى)</option>
              ${parentOptions.map(p => `<option value="${p.id}" ${p.id === preselectedParentId ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">اسم المسؤول</label>
            <input id="nd-head" type="text" required placeholder="مثال: أ. علي حسين" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">اسم المستخدم (User)</label>
              <input id="nd-user" type="text" required placeholder="مثال: stats" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono outline-none" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">كلمة المرور</label>
              <input id="nd-pass" type="text" required value="1234" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono outline-none" />
            </div>
          </div>
          <button type="submit" class="w-full py-2.5 rounded-xl bg-[#0f2942] text-white text-xs font-bold">إنشاء وحساب الدخول</button>
        </form>
      `);
      document.getElementById('nd-type').addEventListener('change', ev => {
        document.getElementById('nd-parent-wrap')?.classList.toggle('hidden', ev.target.value !== 'وحدة');
      });
      document.getElementById('add-div-form').addEventListener('submit', e => {
        e.preventDefault();
        const username = document.getElementById('nd-user').value.trim();
        if (state.users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
          showToast('اسم المستخدم موجود مسبقاً', 'error');
          return;
        }
        const id = 'div_' + Date.now();
        const name = document.getElementById('nd-name').value.trim();
        const type = document.getElementById('nd-type').value;
        const parentDivisionId = type === 'وحدة' ? (document.getElementById('nd-parent').value || '') : '';
        state.divisions.push({ id, name, type, parentDivisionId, head: document.getElementById('nd-head').value.trim(), username, phone: '' });
        state.users.push({ id: 'u_' + id, username, password: document.getElementById('nd-pass').value.trim(), role: 'division', roleLabel: 'مسؤول شعبة / وحدة', name, entityId: id, active: true });
        addAudit('إضافة شعبة/وحدة', `إنشاء ${name} بيوزر ${username}`);
        saveState();
        closeModal();
        renderCurrentTab();
        showToast(`تمت إضافة ${name} بنجاح`);
      });
    }

    function openEditDivisionModal(divId) {
      const d = state.divisions.find(x => x.id === divId);
      const u = state.users.find(x => x.entityId === divId);
      if (!d) return;
      const curKind = getDivKind(d);
      const parentOptions = (state.divisions || []).filter(x => x.id !== divId && getDivKind(x) === 'شعبة' && !x.parentDivisionId);
      openModal(`تعديل ${d.name}`, `
        <form id="edit-div-form" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">النوع</label>
              <select id="ed-type" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none">
                <option value="شعبة" ${curKind === 'شعبة' ? 'selected' : ''}>شعبة</option>
                <option value="وحدة" ${curKind === 'وحدة' ? 'selected' : ''}>وحدة</option>
              </select>
            </div>
            <div class="sm:col-span-2">
              <label class="block text-xs font-bold text-slate-700 mb-1">اسم الشعبة / الوحدة</label>
              <input id="ed-name" type="text" required value="${escapeHtml(d.name)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
            </div>
          </div>
          <div id="ed-parent-wrap" class="${curKind === 'وحدة' ? '' : 'hidden'}">
            <label class="block text-xs font-bold text-slate-700 mb-1">تابعة إلى شعبة (أو اتركها مستقلة)</label>
            <select id="ed-parent" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none">
              <option value="">بدون (وحدة مستقلة / أخرى)</option>
              ${parentOptions.map(p => `<option value="${p.id}" ${p.id === d.parentDivisionId ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">اسم المسؤول</label>
            <input id="ed-head" type="text" required value="${escapeHtml(d.head)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">كلمة المرور</label>
            <input id="ed-pass" type="text" required value="${escapeHtml(u ? u.password : '1234')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono outline-none" />
          </div>
          <button type="submit" class="w-full py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold">حفظ التعديلات</button>
        </form>
      `);
      document.getElementById('ed-type').addEventListener('change', ev => {
        document.getElementById('ed-parent-wrap')?.classList.toggle('hidden', ev.target.value !== 'وحدة');
      });
      document.getElementById('edit-div-form').addEventListener('submit', e => {
        e.preventDefault();
        const newName = document.getElementById('ed-name').value.trim();
        const newType = document.getElementById('ed-type').value;
        d.name = newName;
        d.type = newType;
        d.parentDivisionId = newType === 'وحدة' ? (document.getElementById('ed-parent').value || '') : '';
        d.head = document.getElementById('ed-head').value.trim();
        if (u) {
          u.name = newName;
          u.password = document.getElementById('ed-pass').value.trim();
        }
        state.letters.forEach(l => { if (l.toEntityId === d.id) l.toName = newName; });
        addAudit('تعديل شعبة/وحدة', `تحديث بيانات ${newName}`);
        saveState();
        closeModal();
        renderCurrentTab();
        showToast('تم حفظ البيانات بنجاح');
      });
    }

    function deleteDivision(divId) {
      const d = state.divisions.find(x => x.id === divId);
      if (!d) return;
      if (state.divisions.length <= 1) {
        showToast('يجب الإبقاء على شعبة واحدة على الأقل', 'warning');
        return;
      }
      confirmAction('تأكيد الحذف', `هل أنت متأكد من حذف "${d.name}" وإلغاء حساب دخولها؟`, 'حذف', () => {
        state.divisions.forEach(x => { if (x.parentDivisionId === divId) x.parentDivisionId = ''; });
        state.divisions = state.divisions.filter(x => x.id !== divId);
        state.users = state.users.filter(u => u.entityId !== divId);
        addAudit('حذف شعبة/وحدة', `حذف ${d.name}`);
        saveState();
        renderCurrentTab();
        showToast('تم الحذف بنجاح', 'info');
      });
    }

    // School CRUD
    function openAddSchoolModal() {
      const nextNum = 101 + state.schools.length;
      openModal('إضافة مدرسة وحساب دخول جديد', `
        <form id="add-school-form" class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">اسم المدرسة</label>
            <input id="ns-name" type="text" required placeholder="مثال: ثانوية الأمل للمتفوقين" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">المرحلة</label>
              <select id="ns-stage" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none">
                <option>ابتدائي</option><option>متوسط</option><option>إعدادي</option><option>ثانوي</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">اسم مدير المدرسة</label>
              <input id="ns-principal" type="text" required placeholder="الاسم الكامل" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">اليوزر (User)</label>
              <input id="ns-user" type="text" required value="sch${nextNum}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono outline-none" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">كلمة المرور</label>
              <input id="ns-pass" type="text" required value="1234" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono outline-none" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">الهاتف</label>
              <input id="ns-phone" type="text" placeholder="0770-..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
            </div>
          </div>
          <button type="submit" class="w-full py-2.5 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white font-bold text-sm">إنشاء حساب المدرسة</button>
        </form>
      `);
      document.getElementById('add-school-form').addEventListener('submit', e => {
        e.preventDefault();
        const username = document.getElementById('ns-user').value.trim();
        if (state.users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
          showToast('اسم المستخدم موجود مسبقاً، اختر اسماً آخر', 'error');
          return;
        }
        const id = username;
        const name = document.getElementById('ns-name').value.trim();
        state.schools.push({
          id, name,
          stage: document.getElementById('ns-stage').value,
          principal: document.getElementById('ns-principal').value.trim(),
          code: username.toUpperCase(),
          username,
          phone: document.getElementById('ns-phone').value.trim(),
          active: true
        });
        state.users.push({
          id: 'u_' + id, username,
          password: document.getElementById('ns-pass').value.trim(),
          role: 'school', roleLabel: 'إدارة مدرسة', name, entityId: id, active: true
        });
        addAudit('إنشاء حساب مدرسة', `إضافة ${name} باسم المستخدم ${username}`);
        saveState();
        closeModal();
        renderCurrentTab();
        showToast(`تم إنشاء يوزر مستقل للمدرسة: ${username}`);
      });
    }

    function openEditSchoolModal(schoolId) {
      const s = state.schools.find(x => x.id === schoolId);
      const u = state.users.find(x => x.entityId === schoolId);
      if (!s) return;
      openModal(`تعديل بيانات ${s.name}`, `
        <form id="edit-school-form" class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">اسم المدرسة</label>
            <input id="es-name" type="text" required value="${escapeHtml(s.name)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">المرحلة</label>
              <select id="es-stage" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none">
                ${['ابتدائي', 'متوسط', 'إعدادي', 'ثانوي'].map(st => `<option ${s.stage === st ? 'selected' : ''}>${st}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">اسم المدير</label>
              <input id="es-principal" type="text" required value="${escapeHtml(s.principal)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">الهاتف</label>
              <input id="es-phone" type="text" value="${escapeHtml(s.phone || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">إعادة تعيين كلمة المرور</label>
              <input id="es-pass" type="text" required value="${escapeHtml(u ? u.password : '1234')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono outline-none" />
            </div>
          </div>
          <button type="submit" class="w-full py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold">حفظ التعديلات</button>
        </form>
      `);
      document.getElementById('edit-school-form').addEventListener('submit', e => {
        e.preventDefault();
        const newName = document.getElementById('es-name').value.trim();
        s.name = newName;
        s.stage = document.getElementById('es-stage').value;
        s.principal = document.getElementById('es-principal').value.trim();
        s.phone = document.getElementById('es-phone').value.trim();
        if (u) {
          u.name = newName;
          u.password = document.getElementById('es-pass').value.trim();
        }
        state.letters.forEach(l => {
          if (l.fromEntityId === s.id) l.fromName = newName;
          if (l.toEntityId === s.id) l.toName = newName;
        });
        addAudit('تعديل بيانات مدرسة', `تحديث بيانات ${newName}`);
        saveState();
        closeModal();
        renderCurrentTab();
        showToast('تم حفظ بيانات المدرسة بنجاح');
      });
    }

    function toggleSchoolActive(schoolId) {
      const s = state.schools.find(x => x.id === schoolId);
      const u = state.users.find(x => x.entityId === schoolId);
      if (!s) return;
      s.active = s.active === false;
      if (u) u.active = s.active;
      addAudit(s.active ? 'تفعيل مدرسة' : 'تعطيل مدرسة', `${s.active ? 'تفعيل' : 'تعطيل'} حساب ${s.name}`);
      saveState();
      renderCurrentTab();
      showToast(s.active ? `تم تفعيل حساب ${s.name}` : `تم تعطيل حساب ${s.name}`, 'info');
    }

    function deleteSchool(schoolId) {
      const s = state.schools.find(x => x.id === schoolId);
      if (!s) return;
      confirmAction('تأكيد حذف المدرسة', `هل أنت متأكد من حذف "${s.name}" وإلغاء يوزر الدخول الخاص بها؟`, 'حذف المدرسة', () => {
        state.schools = state.schools.filter(x => x.id !== schoolId);
        state.users = state.users.filter(u => u.entityId !== schoolId);
        addAudit('حذف مدرسة', `حذف حساب ${s.name}`);
        saveState();
        renderCurrentTab();
        showToast('تم حذف المدرسة بنجاح', 'info');
      });
    }

    function openAddCircularModal() {
      pendingCircularAttachments = [];
      openModal('نشر تعميم أو تبليغ إداري جديد', `
        <form id="add-circular-form" class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">عنوان التعميم</label>
            <input id="cir-title" type="text" required placeholder="اكتب عنوان التعميم..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">الفئة المستهدفة</label>
            <select id="cir-target" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none">
              <option>جميع المدارس والشُعب</option>
              <option>المدارس الثانوية والإعدادية</option>
              <option>المدارس الابتدائية</option>
              <option>الشُعب والوحدات الداخلية</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">نص التعميم</label>
            <textarea id="cir-body" rows="3" required placeholder="اكتب تفاصيل التعميم..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600"></textarea>
          </div>
          <div class="space-y-2">
            <label class="flex items-center justify-center gap-2 p-3 rounded-xl border-2 border-dashed border-slate-300 hover:border-teal-500 bg-slate-50 cursor-pointer text-xs font-bold text-slate-700">
              <i data-lucide="paperclip" class="w-4 h-4 text-teal-600"></i>
              <span>إرفاق صور أو ملفات (PDF, Word, Excel, JPG, PNG)</span>
              <input id="cir-files" type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt" class="hidden" />
            </label>
            <div id="cir-file-previews" class="grid grid-cols-1 sm:grid-cols-2 gap-2"></div>
          </div>
          <label class="inline-flex items-center gap-2 text-xs font-bold text-slate-700">
            <input id="cir-urgent" type="checkbox" class="rounded border-slate-300" />
            <span>تمييز كتعميم عاجل</span>
          </label>
          <button type="submit" class="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm">نشر التعميم</button>
        </form>
      `);
      document.getElementById('cir-files').addEventListener('change', e => {
        readFilesAsAttachments(e.target.files, pendingCircularAttachments, () => {
          renderPendingChips(pendingCircularAttachments, 'cir-file-previews', 'removePendingCircularAtt');
          e.target.value = '';
        });
      });
      document.getElementById('add-circular-form').addEventListener('submit', e => {
        e.preventDefault();
        const attCount = pendingCircularAttachments.length;
        state.circulars.unshift({
          id: 'CIR-' + Date.now(),
          title: document.getElementById('cir-title').value.trim(),
          body: document.getElementById('cir-body').value.trim(),
          author: currentUser.name,
          date: nowStr(),
          target: document.getElementById('cir-target').value,
          urgent: document.getElementById('cir-urgent').checked,
          attachments: pendingCircularAttachments.slice()
        });
        pendingCircularAttachments = [];
        addAudit('نشر تعميم', `نشر التعميم: ${document.getElementById('cir-title').value.trim()}${attCount ? ` مع ${attCount} مرفق` : ''}`);
        saveState();
        closeModal();
        renderCurrentTab();
        showToast('تم نشر التعميم في بوابة التواصل');
      });
    }

    function deleteCircular(id) {
      confirmAction('حذف التعميم', 'هل تريد حذف هذا التعميم من بوابة التواصل؟', 'حذف', () => {
        state.circulars = state.circulars.filter(c => c.id !== id);
        addAudit('حذف تعميم', `حذف التعميم ${id}`);
        saveState();
        renderCurrentTab();
        showToast('تم حذف التعميم', 'info');
      });
    }

    function openEditCircularModal(id) {
      const c = (state.circulars || []).find(x => x.id === id);
      if (!c) return;
      const targets = [
        'جميع المدارس والشُعب',
        'المدارس الثانوية والإعدادية',
        'المدارس الابتدائية',
        'الشُعب والوحدات الداخلية'
      ];
      if (c.target && !targets.includes(c.target)) targets.unshift(c.target);
      openModal('تعديل التعميم', `
        <form id="edit-circular-form" class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">عنوان التعميم</label>
            <input id="ecir-title" type="text" required value="${escapeHtml(c.title || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">الفئة المستهدفة</label>
            <select id="ecir-target" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none">
              ${targets.map(t => `<option value="${escapeHtml(t)}" ${c.target === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">نص التعميم</label>
            <textarea id="ecir-body" rows="4" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600">${escapeHtml(c.body || '')}</textarea>
          </div>
          <label class="flex items-center gap-2 text-xs font-bold text-rose-700 cursor-pointer">
            <input id="ecir-urgent" type="checkbox" ${c.urgent ? 'checked' : ''} class="rounded border-slate-300" />
            <span>تمييز هذا التعميم كـ (عاجل)</span>
          </label>
          <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold">إلغاء</button>
            <button type="submit" class="px-5 py-2 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold">حفظ التعديلات</button>
          </div>
        </form>
      `);
      document.getElementById('edit-circular-form').addEventListener('submit', e => {
        e.preventDefault();
        c.title = document.getElementById('ecir-title').value.trim();
        c.target = document.getElementById('ecir-target').value;
        c.body = document.getElementById('ecir-body').value.trim();
        c.urgent = document.getElementById('ecir-urgent').checked;
        c.updatedAt = nowStr();
        addAudit('تعديل تعميم', `تعديل التعميم: ${c.title}`);
        saveState();
        closeModal();
        renderCurrentTab();
        showToast('تم تعديل التعميم بنجاح');
      });
    }

    function openEditMessageModal(id) {
      const m = (state.messages || []).find(x => x.id === id);
      if (!m) return;
      const opts = ['إدارة القسم', ...state.divisions.map(d => d.name), ...state.schools.map(s => s.name)];
      if (m.recipient && !opts.includes(m.recipient)) opts.unshift(m.recipient);
      openModal('تعديل الرسالة', `
        <form id="edit-message-form" class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">المستلِم</label>
            <select id="emsg-recipient" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none">
              ${opts.map(r => `<option value="${escapeHtml(r)}" ${m.recipient === r ? 'selected' : ''}>${escapeHtml(r)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">نص الرسالة</label>
            <textarea id="emsg-text" rows="4" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600" placeholder="اكتب نص الرسالة...">${escapeHtml(m.text || '')}</textarea>
          </div>
          <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold">إلغاء</button>
            <button type="submit" class="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold">حفظ التعديل</button>
          </div>
        </form>
      `);
      document.getElementById('edit-message-form').addEventListener('submit', e => {
        e.preventDefault();
        const nextText = document.getElementById('emsg-text').value.trim();
        if (!nextText && (!m.attachments || m.attachments.length === 0)) {
          showToast('لا يمكن حفظ رسالة فارغة بدون مرفقات', 'error');
          return;
        }
        m.recipient = document.getElementById('emsg-recipient').value;
        m.text = nextText;
        m.edited = true;
        m.updatedAt = nowStr();
        addAudit('تعديل رسالة', `تعديل رسالة مرسلة إلى ${m.recipient}`);
        saveState();
        closeModal();
        renderCurrentTab();
        showToast('تم تعديل الرسالة بنجاح');
      });
    }

    function deleteMessage(id) {
      confirmAction('حذف الرسالة', 'هل تريد حذف هذه الرسالة من بوابة المراسلات السريعة؟', 'حذف', () => {
        state.messages = (state.messages || []).filter(m => m.id !== id);
        addAudit('حذف رسالة', `حذف الرسالة ${id}`);
        saveState();
        renderCurrentTab();
        showToast('تم حذف الرسالة', 'info');
      });
    }

    function openChangePasswordModal() {
      openModal('تغيير كلمة المرور للحساب الحالي', `
        <form id="change-pass-form" class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">كلمة المرور الحالية</label>
            <input id="cp-old" type="password" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">كلمة المرور الجديدة</label>
            <input id="cp-new" type="password" required minlength="4" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
          </div>
          <button type="submit" class="w-full py-2.5 rounded-xl bg-[#0f2942] text-white text-xs font-bold">تحديث كلمة المرور</button>
        </form>
      `);
      document.getElementById('change-pass-form').addEventListener('submit', async e => {
        e.preventDefault();
        const oldP = document.getElementById('cp-old').value;
        const newP = document.getElementById('cp-new').value;
        const check = await verifyPassword(oldP, currentUser.password);
        if (!check.ok) {
          showToast('كلمة المرور الحالية غير صحيحة', 'error');
          return;
        }
        const nextStored = await hashPassword(newP);
        const realUser = state.users.find(u => u.id === currentUser.id);
        if (realUser) {
          realUser.password = nextStored;
          realUser.pwHardened = isHashedPassword(nextStored);
          realUser.mustChangePassword = false;
        }
        currentUser.password = nextStored;
        currentUser.pwHardened = isHashedPassword(nextStored);
        addAudit('تغيير كلمة مرور', `غيّر ${currentUser.name} كلمة المرور الخاصة بحسابه`);
        saveState();
        closeModal();
        showToast('تم تحديث كلمة المرور بنجاح');
      });
    }

    function exportIncomingCSV() {
      const headers = ['رقم الكتاب', 'التاريخ', 'المهلة', 'الجهة المرسلة', 'الشعبة المحال إليها', 'الأولوية', 'الموضوع', 'الحالة', 'التهميش', 'ملاحظة الشعبة'];
      const rows = getFilteredIncoming().map(l => [l.bookNo, l.bookDate, l.dueDate || '', l.fromName, l.toName, l.priority, l.subject, l.status, l.endorsementText || '', l.divisionNote || '']);
      exportCSV('سجل_الكتب_الواردة.csv', headers, rows);
    }

    function exportOutgoingCSV() {
      const headers = ['رقم الصادر', 'التاريخ', 'المُصدِر', 'المدرسة المستلمة', 'الأولوية', 'الموضوع', 'تأكيد الاستلام'];
      const rows = state.letters.filter(l => l.direction === 'outgoing').map(l => [l.bookNo, l.bookDate, l.fromName, l.toName, l.priority, l.subject, l.schoolAcknowledged ? 'نعم' : 'بانتظار الاستلام']);
      exportCSV('سجل_الكتب_الصادرة.csv', headers, rows);
    }

    function exportAuditCSV() {
      const headers = ['الوقت والتاريخ', 'المنفّذ', 'الإجراء', 'التفاصيل'];
      const rows = state.auditLogs.map(a => [a.time, a.actor, a.action, a.detail]);
      exportCSV('سجل_الرقابة_والحوكمة.csv', headers, rows);
    }

    function openMobileSidebar() {
      document.getElementById('sidebar').classList.remove('translate-x-full');
      document.getElementById('sidebar-backdrop').classList.remove('hidden');
    }

    function closeMobileSidebar() {
      document.getElementById('sidebar').classList.add('translate-x-full');
      document.getElementById('sidebar-backdrop').classList.add('hidden');
    }

    // Global Listeners
    document.getElementById('login-form').addEventListener('submit', e => {
      e.preventDefault();
      attemptLogin(document.getElementById('login-username').value, document.getElementById('login-password').value);
    });
    document.getElementById('btn-logout').addEventListener('click', logout);
    document.getElementById('mobile-logout-btn').addEventListener('click', logout);
    document.getElementById('modal-close').addEventListener('click', closeModal);
    document.getElementById('modal-overlay').addEventListener('click', e => { if (e.target.id === 'modal-overlay') closeModal(); });
    document.getElementById('mobile-menu-btn').addEventListener('click', openMobileSidebar);
    document.getElementById('sidebar-backdrop').addEventListener('click', closeMobileSidebar);
    document.getElementById('desktop-notif-btn').addEventListener('click', openNotificationsModal);
    document.getElementById('mobile-notif-btn').addEventListener('click', openNotificationsModal);
    document.getElementById('btn-change-pass').addEventListener('click', openChangePasswordModal);
    document.getElementById('btn-reset-demo').addEventListener('click', () => {
      if (!currentUser || currentUser.role !== 'manager') {
        showToast('هذه الصلاحية محصورة بمدير القسم فقط', 'error');
        return;
      }
      openModal('تأكيد تصفير النظام ومسح البيانات', `
        <form id="reset-system-form" class="space-y-4">
          <div class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 leading-6">
            <strong>تحذير أمني:</strong> سيؤدي هذا الإجراء إلى مسح جميع المدارس والشُعب والكتب والتعميمات والرسائل وسجل الرقابة نهائياً، وإرجاع النظام إلى حالته الفارغة.
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1.5" for="reset-admin-pass">أدخل كلمة مرور مدير القسم للتأكيد:</label>
            <input id="reset-admin-pass" type="password" required autocomplete="off" placeholder="••••••••"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 text-sm outline-none" />
            <p id="reset-pass-error" class="hidden text-xs font-bold text-rose-600 mt-1.5">كلمة المرور غير صحيحة — تم إلغاء التصفير.</p>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold">إلغاء</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5">
              <i data-lucide="shield-alert" class="w-4 h-4"></i><span>تأكيد التصفير والمسح</span>
            </button>
          </div>
        </form>
      `);
      document.getElementById('reset-system-form').addEventListener('submit', async e => {
        e.preventDefault();
        const entered = document.getElementById('reset-admin-pass').value;
        const mgr = state.users.find(u => u.id === currentUser.id) || state.users.find(u => u.role === 'manager');
        const check = mgr ? await verifyPassword(entered, mgr.password) : { ok: false };
        if (!mgr || !check.ok) {
          document.getElementById('reset-pass-error').classList.remove('hidden');
          document.getElementById('reset-admin-pass').value = '';
          document.getElementById('reset-admin-pass').focus();
          return;
        }
        state = getSeedState();
        saveState();
        closeModal();
        logout();
        showToast('تم تصفير النظام ومسح البيانات بنجاح', 'info');
      });
    });

    const OFFICIAL_LOGO_URI = 'data:image/jpeg;base64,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';
    document.querySelectorAll('img[data-dept-logo="1"]').forEach(el => { el.src = OFFICIAL_LOGO_URI; });

    let selectedRegKind = 'teacher';

    function switchAuthTab(tab) {
      const loginForm = document.getElementById('login-form');
      const regForm = document.getElementById('register-form');
      const tabLogin = document.getElementById('auth-tab-login');
      const tabReg = document.getElementById('auth-tab-register');
      const heading = document.getElementById('auth-heading');
      const sub = document.getElementById('auth-subheading');
      const fb = document.getElementById('reg-feedback');
      if (fb) fb.classList.add('hidden');
      if (tab === 'register') {
        loginForm.classList.add('hidden');
        regForm.classList.remove('hidden');
        tabReg.className = 'px-4 py-2 rounded-lg text-xs font-bold bg-white text-[#0f2942] shadow-sm transition';
        tabLogin.className = 'px-4 py-2 rounded-lg text-xs font-bold text-slate-600 hover:text-slate-900 transition';
        heading.textContent = 'إنشاء حساب جديد';
        sub.textContent = 'سجّل بياناتك ليتم اعتماد حسابك وتفعيله من قبل مدير القسم.';
      } else {
        regForm.classList.add('hidden');
        loginForm.classList.remove('hidden');
        tabLogin.className = 'px-4 py-2 rounded-lg text-xs font-bold bg-white text-[#0f2942] shadow-sm transition';
        tabReg.className = 'px-4 py-2 rounded-lg text-xs font-bold text-slate-600 hover:text-slate-900 transition';
        heading.textContent = 'تسجيل الدخول';
        sub.textContent = 'أدخل اسم المستخدم وكلمة المرور الخاصة بك للدخول إلى النظام.';
      }
      if (window.lucide) lucide.createIcons();
    }

    document.querySelectorAll('.reg-kind-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedRegKind = btn.getAttribute('data-reg-kind');
        document.querySelectorAll('.reg-kind-btn').forEach(b => {
          const active = b.getAttribute('data-reg-kind') === selectedRegKind;
          b.className = active
            ? 'reg-kind-btn py-2 px-2 rounded-xl border-2 border-[#0f2942] bg-[#0f2942] text-white text-xs font-bold transition'
            : 'reg-kind-btn py-2 px-2 rounded-xl border-2 border-slate-200 bg-slate-50 text-slate-700 text-xs font-bold transition hover:border-teal-500';
        });
        const lbl = document.getElementById('reg-job-label');
        const inp = document.getElementById('reg-job');
        if (selectedRegKind === 'staff') {
          lbl.textContent = 'نوع العمل / العنوان الوظيفي';
          inp.placeholder = 'مثال: محاسب / كاتب / إداري / فني / حارس';
        } else {
          lbl.textContent = 'الاختصاص';
          inp.placeholder = 'مثال: لغة عربية / رياضيات / فيزياء';
        }
      });
    });

    document.getElementById('register-form').addEventListener('submit', e => {
      e.preventDefault();
      const fb = document.getElementById('reg-feedback');
      const username = document.getElementById('reg-username').value.trim();
      const p1 = document.getElementById('reg-password').value;
      const p2 = document.getElementById('reg-password2').value;
      const showFb = (msg, ok) => {
        fb.textContent = msg;
        fb.className = `text-xs font-semibold rounded-lg px-3 py-2 border ${ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-700'}`;
      };
      if (p1 !== p2) return showFb('كلمتا المرور غير متطابقتين.', false);
      if (state.users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
        return showFb('اسم المستخدم محجوز مسبقاً، اختر اسماً آخر.', false);
      }
      const name = document.getElementById('reg-name').value.trim();
      const job = document.getElementById('reg-job').value.trim();
      const workplace = document.getElementById('reg-workplace').value.trim();
      const phone = document.getElementById('reg-phone').value.trim();
      const roleLabel = selectedRegKind === 'teacher' ? 'معلم' : (selectedRegKind === 'instructor' ? 'مدرس' : job);

      state.users.push({
        id: 'u_reg_' + Date.now(),
        username,
        password: p1,
        role: selectedRegKind,
        roleLabel,
        jobTitle: job,
        specialty: selectedRegKind === 'staff' ? '' : job,
        workplace,
        phone,
        name,
        entityId: 'user_' + username,
        active: false,
        pendingApproval: true,
        permissions: defaultPermsForRole(selectedRegKind)
      });
      addAudit('طلب تسجيل ذاتي', `طلب حساب جديد من ${name} (${username}) — ${roleLabel}`);
      saveState();
      e.target.reset();
      showFb('تم إرسال طلب إنشاء حسابك بنجاح! يمكنك تسجيل الدخول فور اعتماد الحساب من قبل مدير القسم.', true);
    });


// ==================== MODULE: suite.js ====================
// =========================================================================
    // V4: Employee Practical Suite
    // 1. Visual Timeline Tracker («وين وصل كتابي؟»)
    // 2. Printable Electronic Upload Receipt
    // 3. One-Click Ready Request Templates
    // 4. Official Forms & Regulations Library
    // 5. Administrative Calendar & Key Dates
    // 6. Password Reset Request («نسيت كلمة المرور؟»)
    // =========================================================================

    function getLetterStageIndex(l) {
      if (l.direction === 'outgoing') return 4;
      if (l.status === 'returned') return 1;
      if (l.status === 'pending_endorsement') return 1;
      if (l.status === 'endorsed_waiting_original') return 2;
      if (l.status === 'in_progress') return 3;
      if (l.status === 'completed' || l.status === 'archived') return 4;
      return 1;
    }

    function renderLetterTimeline(l) {
      const steps = l.direction === 'outgoing'
        ? ['إعداد الصادر', 'معتمد وموقّع', 'مرسل للجهة', 'واصل للمستلم', l.schoolAcknowledged ? 'تم الاطلاع والاستلام' : 'بانتظار الاستلام']
        : ['مرفوع إلكترونياً', 'عند مدير القسم', 'محال للشعبة', 'قيد الإنجاز', 'منجز ومغلق'];
      const curIdx = getLetterStageIndex(l);
      const isReturned = l.status === 'returned';
      return `
        <div class="rounded-xl border ${isReturned ? 'border-rose-200 bg-rose-50/60' : 'border-slate-200 bg-white'} p-3.5 no-print">
          <div class="flex items-center justify-between gap-2 mb-2.5">
            <p class="text-[11px] font-extrabold ${isReturned ? 'text-rose-800' : 'text-slate-700'} flex items-center gap-1.5">
              <i data-lucide="git-commit-horizontal" class="w-4 h-4 ${isReturned ? 'text-rose-600' : 'text-teal-600'}"></i>
              <span>${isReturned ? 'حالة المعاملة: مُرجَعة للاستيفاء والتعديل' : 'مسار المعاملة (وين وصل كتابي؟)'}</span>
            </p>
            <div class="flex flex-wrap items-center gap-2 text-[10px]">
              ${l.direction === 'outgoing' && l.toName ? `<span class="px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-sky-900 font-bold">المستلم: ${escapeHtml(l.toName)}</span>` : ''}
              <span class="font-mono text-slate-400">العدد: ${escapeHtml(l.bookNo)}</span>
            </div>
          </div>
          <div class="grid grid-cols-5 gap-1.5">
            ${steps.map((label, idx) => {
              const done = !isReturned && idx < curIdx;
              const active = idx === curIdx;
              const cls = isReturned && active
                ? 'bg-rose-600 text-white border-rose-600'
                : active
                  ? 'bg-[#0f2942] text-white border-[#0f2942] ring-2 ring-teal-500/30'
                  : done
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 text-slate-400 border-slate-200';
              return `
                <div class="flex flex-col items-center text-center gap-1">
                  <div class="w-7 h-7 rounded-full border text-[11px] font-extrabold flex items-center justify-center ${cls}">
                    ${done ? '✓' : (idx + 1)}
                  </div>
                  <span class="text-[10px] font-bold leading-tight ${active ? (isReturned ? 'text-rose-700' : 'text-[#0f2942]') : (done ? 'text-emerald-700' : 'text-slate-400')}">${label}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    function openUploadReceipt(letterId) {
      const l = state.letters.find(x => x.id === letterId);
      if (!l) return;
      const rcNo = l.receiptNo || (`RC-${(l.bookDate || todayDateStr()).slice(0,4)}-${String(l.bookNo || '0').replace(/[^0-9A-Za-z]/g, '').slice(-5) || '1'}`);
      openModal(`وصل رفع إلكتروني — ${l.bookNo}`, `
        <div id="print-area" class="official-letter rounded-xl p-6 space-y-5 bg-white border-2 border-[#0f2942]/20">
          <div class="flex items-start justify-between gap-3 border-b-2 border-[#0f2942] pb-4">
            <div class="flex items-center gap-3">
              <div class="w-12 h-12 rounded-xl bg-[#f6f6f6] p-1 border border-slate-200 shrink-0 flex items-center justify-center">
                <img src="${OFFICIAL_LOGO_URI}" alt="شعار القسم" class="w-full h-full object-contain" />
              </div>
              <div>
                <p class="text-[11px] font-bold text-slate-500">${escapeHtml(state.settings.ministryLine)}</p>
                <h4 class="text-base font-extrabold text-[#0f2942]">${escapeHtml(state.settings.departmentName)}</h4>
                <p class="text-[11px] font-extrabold text-teal-700 mt-0.5">وصل استلام ورفع إلكتروني رسمي</p>
              </div>
            </div>
            <div class="text-left text-[11px] font-mono text-slate-700 space-y-0.5 shrink-0">
              <p>رقم الوصل: <strong class="text-[#0f2942]">${escapeHtml(rcNo)}</strong></p>
              <p>تاريخ الرفع: <strong>${escapeHtml(l.bookDate || todayDateStr())}</strong></p>
              <p>الوقت: <strong>${escapeHtml(l.createdAt || nowStr())}</strong></p>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
            <p><span class="text-slate-500">رقم الكتاب / الطلب:</span> <strong class="font-mono text-slate-900">${escapeHtml(l.bookNo)}</strong></p>
            <p><span class="text-slate-500">نوع المعاملة:</span> <strong class="text-slate-900">${escapeHtml(l.direction === 'outgoing' ? 'كتاب صادر' : (l.templateLabel || 'كتاب وارد / طلب'))}</strong></p>
            <p><span class="text-slate-500">الجهة / الموظف المرسل:</span> <strong class="text-slate-900">${escapeHtml(l.fromName)}</strong></p>
            <p><span class="text-slate-500">الجهة المحال إليها:</span> <strong class="text-slate-900">${escapeHtml(l.toName)}</strong></p>
            <p class="sm:col-span-2"><span class="text-slate-500">الموضوع:</span> <strong class="text-slate-900">${escapeHtml(l.subject)}</strong></p>
            <p><span class="text-slate-500">عدد المرفقات:</span> <strong>${(l.attachments || []).length} مرفق ${l.attachmentUrl ? '+ رابط سحابي' : ''}</strong></p>
            <p><span class="text-slate-500">الحالة الحالية:</span> ${statusBadge(l)}</p>
          </div>

          <div class="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
            <i data-lucide="badge-check" class="w-5 h-5 text-emerald-600 shrink-0"></i>
            <p class="font-semibold">يثبت هذا الوصل استلام المعاملة إلكترونياً داخل نظام الحوكمة الإدارية لحين وصول النسخة الورقية الرسمية ومطابقتها.</p>
          </div>

          <div class="pt-3 border-t border-slate-200 flex items-center justify-between gap-3 text-[11px] text-slate-500">
            <div class="flex items-center gap-3">
              <div id="receipt-qr-box" class="w-[68px] h-[68px] p-1 bg-white border border-slate-300 rounded-lg shrink-0 flex items-center justify-center"></div>
              <div>
                <p class="font-extrabold text-[#0f2942] text-[10px]">تحقق إلكتروني من الوصل</p>
                <p>صادر آلياً عبر ${escapeHtml(state.settings.departmentName)}</p>
              </div>
            </div>
            <span class="font-mono font-bold text-[#0f2942]">${escapeHtml(rcNo)}</span>
          </div>
        </div>

        <div class="flex flex-wrap justify-end gap-2 mt-4 no-print">
          <button type="button" onclick="copyText('وصل رفع إلكتروني | رقم الوصل: ${escapeHtml(rcNo)} | الكتاب: ${escapeHtml(l.bookNo)} | الموضوع: ${escapeHtml(l.subject)} | التاريخ: ${escapeHtml(l.createdAt || nowStr())}')" class="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5">
            <i data-lucide="copy" class="w-4 h-4"></i><span>نسخ بيانات الوصل</span>
          </button>
          <button type="button" onclick="window.print()" class="px-4 py-2 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold flex items-center gap-1.5">
            <i data-lucide="printer" class="w-4 h-4"></i><span>طباعة الوصل / PDF</span>
          </button>
          <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold">إغلاق</button>
        </div>
      `);
      renderQR('receipt-qr-box', `${state.settings.departmentName} | وصل: ${rcNo} | كتاب: ${l.bookNo} | التاريخ: ${l.bookDate} | المرسل: ${l.fromName}`);
    }

    let trackerSearchQuery = '';
    window.__trackerFilter = window.__trackerFilter || 'all';
    window.__trackerSort = window.__trackerSort || 'newest';

    function trackerElapsedLabel(l) {
      const dStr = l.bookDate || l.createdAt || '';
      const d = new Date(String(dStr).slice(0, 10));
      if (isNaN(d.getTime())) return '';
      const days = Math.max(0, Math.floor((Date.now() - d.getTime()) / (24 * 60 * 60 * 1000)));
      if (days === 0) return 'اليوم';
      if (days === 1) return 'منذ يوم واحد';
      if (days === 2) return 'منذ يومين';
      if (days <= 10) return `منذ ${days} أيام`;
      return `منذ ${days} يوماً`;
    }

    function trackerStageText(l) {
      if (l.direction === 'outgoing') return l.schoolAcknowledged ? 'تم الاطلاع والاستلام' : 'صادر — بانتظار الاستلام';
      const map = {
        pending_endorsement: 'بانتظار التهميش',
        endorsed_waiting_original: 'مهمّش — بانتظار الأصل',
        in_progress: 'قيد التنفيذ بالشعبة',
        completed_by_division: 'مُنجز ومرفوع للمدير',
        returned: 'مُرجَع للاستيفاء',
        original_received: 'منجز ومغلق',
        archived: 'مؤرشف'
      };
      return map[l.status] || 'قيد المتابعة';
    }

    function buildTrackerWhatsAppUrl(l) {
      const vCode = ensureLetterVerifyCode(l);
      const url = buildQrVerifyUrl(vCode);
      const stage = trackerStageText(l);
      const lastNote = (l.history && l.history.length) ? l.history[l.history.length - 1].note : '—';
      const msg = [
        `متابعة معاملة رسمية — ${state.settings.departmentName || 'قسم تربية الحجاج'}`,
        `العدد: ${l.bookNo} | التاريخ: ${l.bookDate || ''}`,
        `الموضوع: ${l.subject}`,
        `الحالة الحالية: ${stage}`,
        `آخر تحديث: ${lastNote}`,
        `رابط التحقق الإلكتروني: ${url}`
      ].join('\n');
      return `https://wa.me/?text=${encodeURIComponent(msg)}`;
    }

    function addTrackerQuickNote(letterId) {
      const l = (state.letters || []).find(x => x.id === letterId);
      if (!l) return;
      const note = prompt(`إضافة تحديث / ملاحظة متابعة على الكتاب رقم (${l.bookNo}):`);
      if (!note || !note.trim()) return;
      if (!Array.isArray(l.history)) l.history = [];
      l.history.push({ time: nowStr(), actor: currentUser ? currentUser.name : 'المستخدم', note: note.trim() });
      l.updatedAt = nowStr();
      addAudit('تحديث متابعة كتاب', `الكتاب رقم ${l.bookNo}: ${note.trim()}`);
      saveState();
      showToast('تمت إضافة تحديث المتابعة وحفظه سحابياً');
      renderTrackerResultsOnly();
    }

    function getTrackerAccessibleLetters() {
      return (state.letters || []).filter(l => {
        if (!canViewLetter(l)) return false;
        if (currentUser.role === 'manager' || currentUser.role === 'deputy' || currentUser.role === 'clerk') return true;
        if (currentUser.role === 'division') return letterMatchesEntity(l, currentUser.entityId) || l.fromEntityId === currentUser.entityId;
        return l.fromEntityId === currentUser.entityId || letterMatchesEntity(l, currentUser.entityId) || l.fromName === currentUser.name;
      });
    }

    function filterTrackerList(accessible, filterKey, qRaw) {
      let list = accessible.slice();
      if (filterKey === 'incoming') list = list.filter(l => l.direction === 'incoming');
      else if (filterKey === 'outgoing') list = list.filter(l => l.direction === 'outgoing');
      else if (filterKey === 'waiting') list = list.filter(l => (l.direction === 'outgoing' && !l.schoolAcknowledged) || l.status === 'pending_endorsement' || l.status === 'returned');
      else if (filterKey === 'in_progress') list = list.filter(l => l.status === 'in_progress' || l.status === 'endorsed_waiting_original' || l.status === 'completed_by_division');
      else if (filterKey === 'done') list = list.filter(l => l.status === 'original_received' || l.status === 'archived' || (l.direction === 'outgoing' && l.schoolAcknowledged));
      else if (filterKey === 'overdue') list = list.filter(l => isOverdue(l));

      const q = String(qRaw || '').trim().toLowerCase();
      if (q) {
        list = list.filter(l => {
          const lastNote = (l.history && l.history.length) ? String(l.history[l.history.length - 1].note || '') : '';
          return (
            String(l.bookNo || '').toLowerCase().includes(q) ||
            String(l.verifyCode || '').toLowerCase().includes(q) ||
            String(l.subject || '').toLowerCase().includes(q) ||
            String(l.fromName || '').toLowerCase().includes(q) ||
            String(l.toName || '').toLowerCase().includes(q) ||
            String(l.receiptNo || '').toLowerCase().includes(q) ||
            lastNote.toLowerCase().includes(q)
          );
        });
      }

      if (window.__trackerSort === 'oldest') list.reverse();
      return list;
    }

    function renderTrackerResultsOnly() {
      const box = document.getElementById('tracker-results');
      const countEl = document.getElementById('tracker-shown-count');
      if (!box) return;
      const accessible = getTrackerAccessibleLetters();
      const filtered = filterTrackerList(accessible, window.__trackerFilter, trackerSearchQuery);
      if (countEl) countEl.textContent = String(filtered.length);

      if (filtered.length === 0) {
        box.innerHTML = `
          <div class="text-center py-12 text-slate-400 space-y-2">
            <i data-lucide="inbox" class="w-10 h-10 mx-auto opacity-40"></i>
            <p class="text-sm font-bold text-slate-500">لا توجد معاملات مطابقة حالياً</p>
            <p class="text-xs">جرّب تغيير الفلتر أو البحث برقم الكتاب، رمز التوثيق، اسم المدرسة، أو الموضوع.</p>
          </div>`;
        if (window.lucide) lucide.createIcons();
        return;
      }

      const canNote = currentUser && (currentUser.role === 'manager' || currentUser.role === 'deputy' || currentUser.role === 'division' || hasPerm('canIssueLetters'));
      box.innerHTML = filtered.map(l => {
        const vCode = ensureLetterVerifyCode(l);
        const elapsed = trackerElapsedLabel(l);
        const over = isOverdue(l);
        const hist = Array.isArray(l.history) ? l.history : [];
        return `
          <div class="rounded-2xl border ${over ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200 bg-white'} p-4 space-y-3 shadow-sm hover:shadow-md transition">
            <div class="flex flex-wrap items-start justify-between gap-2.5">
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="font-mono text-xs font-extrabold text-[#0f2942] bg-slate-100 px-2.5 py-0.5 rounded-lg border border-slate-200">${l.direction === 'outgoing' ? 'صادر' : 'وارد'} ${escapeHtml(l.bookNo)}</span>
                  ${statusBadge(l)}
                  ${over ? `<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-600 text-white">متجاوز للمهلة</span>` : ''}
                  ${elapsed ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">${elapsed}</span>` : ''}
                  <span class="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">${escapeHtml(vCode)}</span>
                </div>
                <h4 class="text-sm font-extrabold text-slate-900 mt-1.5 leading-6">${escapeHtml(l.subject)}</h4>
                <p class="text-[11px] text-slate-600 mt-0.5">من: <strong>${escapeHtml(l.fromName)}</strong> ← إلى: <strong class="text-[#0f2942]">${escapeHtml(l.toName)}</strong> • <span dir="ltr">${escapeHtml(formatSlashDate(l.bookDate || ''))}</span></p>
              </div>
              <div class="flex flex-wrap items-center gap-1.5 shrink-0">
                <button type="button" onclick="copyVerifyLink('${escapeHtml(vCode)}')" title="نسخ رابط المتابعة" class="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1">
                  <i data-lucide="link" class="w-3.5 h-3.5"></i><span>نسخ الرابط</span>
                </button>
                <a href="${buildTrackerWhatsAppUrl(l)}" target="_blank" rel="noopener" class="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1">
                  <i data-lucide="message-circle" class="w-3.5 h-3.5"></i><span>واتساب</span>
                </a>
                ${canNote ? `
                  <button type="button" onclick="addTrackerQuickNote('${l.id}')" class="px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-[11px] font-bold">+ تحديث</button>
                ` : ''}
                <button type="button" onclick="openUploadReceipt('${l.id}')" class="px-2.5 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 text-[11px] font-bold flex items-center gap-1">
                  <i data-lucide="receipt" class="w-3.5 h-3.5"></i><span>الوصل</span>
                </button>
                ${l.direction === 'outgoing' ? `
                  <button type="button" onclick="printOfficialLetterById('${l.id}')" class="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold">طباعة A4</button>
                ` : ''}
                <button type="button" onclick="openLetterDetail('${l.id}')" class="px-3 py-1.5 rounded-lg bg-[#0f2942] hover:bg-[#1a3f63] text-white text-[11px] font-bold flex items-center gap-1">
                  <i data-lucide="eye" class="w-3.5 h-3.5"></i><span>التفاصيل</span>
                </button>
              </div>
            </div>

            ${renderLetterTimeline(l)}

            ${hist.length > 0 ? `
              <details class="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-[11px]">
                <summary class="cursor-pointer font-bold text-slate-700 flex items-center justify-between gap-2 select-none">
                  <span><strong>آخر تحديث:</strong> ${escapeHtml(hist[hist.length - 1].note)} <span class="text-slate-400 font-mono mr-1">(${escapeHtml(hist[hist.length - 1].time)})</span></span>
                  <span class="text-teal-700 shrink-0 font-extrabold">السجل الكامل (${hist.length})</span>
                </summary>
                <div class="mt-2 pt-2 border-t border-slate-200 space-y-1.5">
                  ${hist.slice().reverse().map(h => `
                    <div class="flex flex-wrap items-center gap-1.5 bg-white px-2.5 py-1.5 rounded-lg border border-slate-100">
                      <span class="font-mono text-[10px] text-slate-400 shrink-0">${escapeHtml(h.time)}</span>
                      <span class="font-bold text-[#0f2942] shrink-0">${escapeHtml(h.actor)}:</span>
                      <span class="text-slate-700">${escapeHtml(h.note)}</span>
                    </div>
                  `).join('')}
                </div>
              </details>
            ` : ''}
          </div>
        `;
      }).join('');
      if (window.lucide) lucide.createIcons();
    }

    function renderTrackerView(container) {
      const accessible = getTrackerAccessibleLetters();
      const counts = {
        all: accessible.length,
        incoming: filterTrackerList(accessible, 'incoming', '').length,
        outgoing: filterTrackerList(accessible, 'outgoing', '').length,
        waiting: filterTrackerList(accessible, 'waiting', '').length,
        in_progress: filterTrackerList(accessible, 'in_progress', '').length,
        done: filterTrackerList(accessible, 'done', '').length,
        overdue: filterTrackerList(accessible, 'overdue', '').length
      };
      const f = window.__trackerFilter || 'all';
      const pills = [
        { k: 'all', lbl: 'الكل', c: counts.all, cls: 'bg-[#0f2942] text-white' },
        { k: 'waiting', lbl: 'بانتظار إجراء/استلام', c: counts.waiting, cls: 'bg-amber-600 text-white' },
        { k: 'in_progress', lbl: 'قيد التنفيذ', c: counts.in_progress, cls: 'bg-sky-600 text-white' },
        { k: 'done', lbl: 'منجز / مستلم', c: counts.done, cls: 'bg-emerald-600 text-white' },
        { k: 'overdue', lbl: 'متأخر', c: counts.overdue, cls: 'bg-rose-600 text-white' },
        { k: 'incoming', lbl: 'وارد فقط', c: counts.incoming, cls: 'bg-teal-600 text-white' },
        { k: 'outgoing', lbl: 'صادر فقط', c: counts.outgoing, cls: 'bg-indigo-600 text-white' }
      ];

      container.innerHTML = `
        <div class="glass-card rounded-2xl p-4 sm:p-5 space-y-4">
          <div class="flex flex-col lg:flex-row gap-2.5 items-stretch lg:items-center">
            <div class="relative flex-1">
              <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute right-3.5 top-3"></i>
              <input id="tracker-search-input" type="search" value="${escapeHtml(trackerSearchQuery)}"
                placeholder="بحث فوري: رقم الكتاب، رمز التوثيق (HJ-...)، الموضوع، اسم المدرسة، أو آخر ملاحظة..."
                class="w-full pr-10 pl-4 py-2.5 rounded-xl border border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 outline-none text-xs bg-white" />
            </div>
            <div class="flex flex-wrap items-center gap-2 shrink-0">
              <select id="tracker-sort-sel" class="px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold outline-none">
                <option value="newest" ${window.__trackerSort === 'newest' ? 'selected' : ''}>الأحدث أولاً</option>
                <option value="oldest" ${window.__trackerSort === 'oldest' ? 'selected' : ''}>الأقدم أولاً</option>
              </select>
              <button type="button" onclick="manualCloudSync().then(() => renderTrackerView(document.getElementById('main-content')))" class="px-3 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1">
                <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i><span>تحديث فوري</span>
              </button>
              <div class="text-xs font-bold text-slate-500 px-3 py-2.5 rounded-xl bg-slate-100 text-center">
                المعروض: <span id="tracker-shown-count" class="text-[#0f2942] font-extrabold">0</span>
              </div>
            </div>
          </div>

          <div class="flex flex-wrap gap-1.5">
            ${pills.map(p => `
              <button type="button" onclick="window.__trackerFilter='${p.k}'; renderTrackerView(document.getElementById('main-content'));"
                class="px-3 py-1.5 rounded-full text-[11px] font-bold transition flex items-center gap-1.5 ${f === p.k ? p.cls + ' shadow-sm' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}">
                <span>${p.lbl}</span>
                <span class="px-1.5 py-0.2 rounded-full ${f === p.k ? 'bg-white/25 text-white' : 'bg-white text-slate-600'} text-[10px]">${p.c}</span>
              </button>
            `).join('')}
          </div>

          <div id="tracker-results" class="space-y-4"></div>
        </div>
      `;

      const inp = document.getElementById('tracker-search-input');
      if (inp) {
        let deb = null;
        inp.addEventListener('input', e => {
          trackerSearchQuery = e.target.value;
          clearTimeout(deb);
          deb = setTimeout(renderTrackerResultsOnly, 60);
        });
      }
      const sortSel = document.getElementById('tracker-sort-sel');
      if (sortSel) {
        sortSel.addEventListener('change', e => {
          window.__trackerSort = e.target.value;
          renderTrackerResultsOnly();
        });
      }
      renderTrackerResultsOnly();
      if (window.lucide) lucide.createIcons();
    }

    // 3. One-Click Ready Request Templates
    const REQUEST_TEMPLATES = [
      {
        id: 'leave_regular',
        title: 'طلب إجازة اعتيادية',
        icon: 'calendar-check',
        color: 'teal',
        desc: 'طلب إجازة اعتيادية براتب أو بدون راتب حسب الأصول.',
        fields: [
          { key: 'days', label: 'عدد الأيام المطلوبة', type: 'number', placeholder: 'مثال: 3', required: true },
          { key: 'startDate', label: 'تاريخ بدء الإجازة', type: 'date', required: true },
          { key: 'reason', label: 'سبب الإجازة / ملاحظات', type: 'text', placeholder: 'مثال: ظروف عائلية طارئة', required: true }
        ],
        buildSubject: f => `طلب إجازة اعتيادية لمدة (${f.days}) يوم`,
        buildBody: (f, u) => `السيد مدير ${state.settings.departmentName} المحترم\nتحية طيبة...\n\nأرجو التفضل بالموافقة على منحي إجازة اعتيادية لمدة (${f.days}) يوم اعتباراً من تاريخ (${f.startDate})، وذلك بسبب: ${f.reason}.\n\nولكم فائق الشكر والتقدير.\n\nمقدم الطلب: ${u.name}\nالصفة / الوظيفة: ${u.jobTitle || u.roleLabel || ''}\nمحل العمل: ${u.workplace || '—'}${u.phone ? `\nرقم الهاتف: ${u.phone}` : ''}`
      },
      {
        id: 'leave_sick',
        title: 'طلب إجازة مرضية',
        icon: 'stethoscope',
        color: 'rose',
        desc: 'رفع طلب إجازة مرضية مع إرفاق التقرير الطبي.',
        fields: [
          { key: 'days', label: 'عدد الأيام الموصى بها', type: 'number', placeholder: 'مثال: 5', required: true },
          { key: 'startDate', label: 'تاريخ بدء الإجازة', type: 'date', required: true },
          { key: 'clinic', label: 'الجهة الصحية / المستشفى', type: 'text', placeholder: 'مثال: مستشفى الحجاج / المركز الصحي', required: true }
        ],
        buildSubject: f => `طلب إجازة مرضية لمدة (${f.days}) يوم`,
        buildBody: (f, u) => `السيد مدير ${state.settings.departmentName} المحترم\nتحية طيبة...\n\nأرجو التفضل بالموافقة على احتساب إجازة مرضية لي لمدة (${f.days}) يوم اعتباراً من تاريخ (${f.startDate}) استناداً إلى التقرير الطبي الصادر عن (${f.clinic}).\n\nولكم فائق الشكر والتقدير.\n\nمقدم الطلب: ${u.name}\nالصفة / الوظيفة: ${u.jobTitle || u.roleLabel || ''}\nمحل العمل: ${u.workplace || '—'}${u.phone ? `\nرقم الهاتف: ${u.phone}` : ''}`
      },
      {
        id: 'service_confirm',
        title: 'تأييد استمرار بالخدمة',
        icon: 'badge-check',
        color: 'sky',
        desc: 'إصدار تأييد استمرار بالخدمة لمراجعة المصارف أو الدوائر.',
        fields: [
          { key: 'targetEntity', label: 'الجهة الموجه لها التأييد', type: 'text', placeholder: 'مثال: مصرف الرافدين / دائرة التقاعد', required: true },
          { key: 'purpose', label: 'الغرض من التأييد', type: 'text', placeholder: 'مثال: كفالة / سلفة / معاملة رسمية', required: true }
        ],
        buildSubject: f => `طلب تأييد استمرار بالخدمة موجه إلى (${f.targetEntity})`,
        buildBody: (f, u) => `السيد مدير ${state.settings.departmentName} المحترم\nتحية طيبة...\n\nأرجو التفضل بتزويدي بتأييد استمرار بالخدمة موجه إلى (${f.targetEntity}) وذلك لغرض (${f.purpose}).\n\nولكم فائق الشكر والتقدير.\n\nمقدم الطلب: ${u.name}\nالصفة / الوظيفة: ${u.jobTitle || u.roleLabel || ''}\nمحل العمل: ${u.workplace || '—'}${u.phone ? `\nرقم الهاتف: ${u.phone}` : ''}`
      },
      {
        id: 'transfer',
        title: 'طلب نقل أو تنسيب',
        icon: 'arrow-left-right',
        color: 'amber',
        desc: 'تقديم طلب نقل أو تنسيب بين المدارس أو الوحدات.',
        fields: [
          { key: 'currentPlace', label: 'المدرسة / الجهة الحالية', type: 'text', placeholder: 'اسم المدرسة أو الوحدة الحالية', required: true },
          { key: 'targetPlace', label: 'المدرسة / الجهة المطلوبة', type: 'text', placeholder: 'اسم المدرسة أو الوحدة المطلوبة', required: true },
          { key: 'reason', label: 'الأسباب والمبررات', type: 'text', placeholder: 'مثال: بعد السكن / ظرف عائلي / شاغر', required: true }
        ],
        buildSubject: f => `طلب نقل / تنسيب من (${f.currentPlace}) إلى (${f.targetPlace})`,
        buildBody: (f, u) => `السيد مدير ${state.settings.departmentName} المحترم\nتحية طيبة...\n\nأرجو التفضل بالنظر في طلبي لنقلي أو تنسيبي من (${f.currentPlace}) إلى (${f.targetPlace}) وذلك للأسباب الآتية:\n${f.reason}\n\nولكم فائق الشكر والتقدير.\n\nمقدم الطلب: ${u.name}\nالصفة / الوظيفة: ${u.jobTitle || u.roleLabel || ''}${u.specialty ? `\nالاختصاص: ${u.specialty}` : ''}${u.phone ? `\nرقم الهاتف: ${u.phone}` : ''}`
      },
      {
        id: 'salary_inquiry',
        title: 'استفسار / اعتراض راتب',
        icon: 'banknote',
        color: 'emerald',
        desc: 'رفع ملاحظة أو استفسار حول الراتب أو المخصصات أو الاستقطاع.',
        fields: [
          { key: 'month', label: 'الشهر / السنة', type: 'text', placeholder: 'مثال: كانون الأول 2026', required: true },
          { key: 'issueType', label: 'نوع الملاحظة', type: 'text', placeholder: 'مثال: فرق علاوة / استقطاع غير واضح / مخصصات', required: true },
          { key: 'details', label: 'تفاصيل الاستفسار', type: 'text', placeholder: 'اشرح الملاحظة باختصار ووضوح', required: true }
        ],
        buildSubject: f => `استفسار راتب (${f.month}) — ${f.issueType}`,
        buildBody: (f, u) => `السيد مدير ${state.settings.departmentName} المحترم\nتحية طيبة...\n\nأرجو التفضل بتوجيه شعبة الحسابات لتدقيق استفساري بخصوص راتب شهر (${f.month}) — (${f.issueType}).\nالتفاصيل: ${f.details}\n\nولكم فائق الشكر والتقدير.\n\nمقدم الطلب: ${u.name}\nالصفة / الوظيفة: ${u.jobTitle || u.roleLabel || ''}\nمحل العمل: ${u.workplace || '—'}${u.phone ? `\nرقم الهاتف: ${u.phone}` : ''}`
      }
    ];

    let pendingReqAttachments = [];
    function removePendingReqAtt(idx) {
      pendingReqAttachments.splice(idx, 1);
      renderPendingChips(pendingReqAttachments, 'req-att-chips', 'removePendingReqAtt');
    }

    function renderRequestsView(container) {
      const colorMap = {
        teal: 'bg-teal-50 text-teal-700 border-teal-200',
        rose: 'bg-rose-50 text-rose-700 border-rose-200',
        sky: 'bg-sky-50 text-sky-700 border-sky-200',
        amber: 'bg-amber-50 text-amber-800 border-amber-200',
        emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200'
      };
      container.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          ${REQUEST_TEMPLATES.map(t => `
            <div class="glass-card rounded-2xl p-5 flex flex-col justify-between gap-4 hover:shadow-md transition">
              <div class="space-y-2.5">
                <div class="w-11 h-11 rounded-xl border flex items-center justify-center ${colorMap[t.color] || colorMap.teal}">
                  <i data-lucide="${t.icon}" class="w-5 h-5"></i>
                </div>
                <h4 class="text-sm font-extrabold text-slate-900">${escapeHtml(t.title)}</h4>
                <p class="text-xs text-slate-500 leading-5">${escapeHtml(t.desc)}</p>
              </div>
              <button type="button" onclick="openRequestTemplateModal('${t.id}')" class="w-full py-2.5 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition">
                <i data-lucide="send" class="w-3.5 h-3.5"></i><span>تعبئة ورفع الطلب الآن</span>
              </button>
            </div>
          `).join('')}
        </div>
      `;
      if (window.lucide) lucide.createIcons();
    }

    function openRequestTemplateModal(templateId) {
      const tpl = REQUEST_TEMPLATES.find(t => t.id === templateId);
      if (!tpl) return;
      pendingReqAttachments = [];
      const divOptions = (state.divisions || []).length
        ? state.divisions.map(d => `<option value="${d.id}">${escapeHtml(d.name)}</option>`).join('')
        : `<option value="dept">مكتب مدير القسم مباشرة</option>`;
      openModal(tpl.title, `
        <form id="tpl-request-form" class="space-y-4">
          <div class="p-3 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-900">
            املأ الحقول التالية وسيتم صياغة الكتاب الرسمي تلقائياً ورفعه مباشرة للقسم مع إصدار <strong>وصل رفع إلكتروني قابل للطباعة</strong>.
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            ${tpl.fields.map(f => `
              <div class="${f.type === 'text' && tpl.fields.length === 3 && f.key !== 'currentPlace' && f.key !== 'targetPlace' ? 'sm:col-span-2' : ''}">
                <label class="block text-xs font-bold text-slate-700 mb-1">${escapeHtml(f.label)}</label>
                <input id="tpl-f-${f.key}" type="${f.type}" ${f.required ? 'required' : ''} placeholder="${escapeHtml(f.placeholder || '')}"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-teal-600 outline-none text-xs" />
              </div>
            `).join('')}
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">الجهة المحال إليها</label>
            <select id="tpl-to-div" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold">
              ${divOptions}
            </select>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">إرفاق صور أو مستندات (اختياري — تقرير طبي، مستمسكات، PDF)</label>
            <label class="flex items-center justify-center gap-2 p-3 rounded-xl border-2 border-dashed border-slate-300 hover:border-teal-500 bg-slate-50 cursor-pointer text-xs font-bold text-slate-600">
              <i data-lucide="paperclip" class="w-4 h-4 text-teal-600"></i>
              <span>اضغط لاختيار ملفات أو صور</span>
              <input id="tpl-file-input" type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt" class="hidden" />
            </label>
            <div id="req-att-chips" class="flex flex-wrap gap-2 mt-2"></div>
          </div>

          <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold">إلغاء</button>
            <button type="submit" class="px-5 py-2 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold flex items-center gap-1.5">
              <i data-lucide="send" class="w-4 h-4"></i><span>رفع الطلب وإصدار الوصل</span>
            </button>
          </div>
        </form>
      `);

      const fileInp = document.getElementById('tpl-file-input');
      if (fileInp) {
        fileInp.addEventListener('change', e => {
          readFilesAsAttachments(e.target.files, pendingReqAttachments, () => {
            renderPendingChips(pendingReqAttachments, 'req-att-chips', 'removePendingReqAtt');
          });
          e.target.value = '';
        });
      }

      document.getElementById('tpl-request-form').addEventListener('submit', e => {
        e.preventDefault();
        const vals = {};
        tpl.fields.forEach(f => { vals[f.key] = (document.getElementById('tpl-f-' + f.key)?.value || '').trim(); });
        const toId = document.getElementById('tpl-to-div').value;
        const divObj = (state.divisions || []).find(d => d.id === toId);
        const toName = divObj ? divObj.name : 'مكتب مدير القسم';
        const seq = state.settings.nextIncomingNo || (state.letters.filter(x => x.direction === 'incoming').length + 1);
        state.settings.nextIncomingNo = seq + 1;
        const bookNo = `REQ-${todayDateStr().slice(0,4)}-${String(seq).padStart(3, '0')}`;
        const rcNo = `RC-${todayDateStr().slice(0,4)}-${String(seq).padStart(4, '0')}`;

        const newLetter = {
          id: 'ltr_' + Date.now(),
          direction: 'incoming',
          bookNo,
          receiptNo: rcNo,
          templateLabel: tpl.title,
          bookDate: todayDateStr(),
          dueDate: '',
          subject: tpl.buildSubject(vals),
          body: tpl.buildBody(vals, currentUser),
          priority: tpl.id === 'leave_sick' ? 'urgent' : 'normal',
          fromEntityId: currentUser.entityId,
          fromName: currentUser.name,
          toEntityId: toId,
          toName,
          attachments: pendingReqAttachments.slice(),
          attachmentName: pendingReqAttachments.length ? `${pendingReqAttachments.length} مرفق` : 'نموذج إلكتروني جاهز',
          attachmentSize: pendingReqAttachments.length ? `${pendingReqAttachments.length} ملفات` : '—',
          attachmentUrl: '',
          status: 'pending_endorsement',
          endorsementText: '',
          endorsedBy: '',
          endorsedAt: '',
          divisionNote: '',
          returnReason: '',
          originalReceived: false,
          schoolAcknowledged: true,
          createdAt: nowStr(),
          history: [
            { time: nowStr(), actor: currentUser.name, note: `تم رفع (${tpl.title}) وتوجيهه إلى ${toName}` }
          ]
        };
        state.letters.unshift(newLetter);
        pendingReqAttachments = [];
        addAudit('رفع طلب جاهز', `رفع ${currentUser.name} ${tpl.title} برقم ${bookNo}`);
        saveState();
        closeModal();
        showToast('تم رفع الطلب بنجاح وإصدار وصل الاستلام الإلكتروني');
        renderSidebar();
        openUploadReceipt(newLetter.id);
      });
    }

    // 4. Official Forms & Regulations Library
    let formsSearchQuery = '';
    let formsCatFilter = 'all';
    let pendingFormFile = null;

    function renderFormsLibraryView(container) {
      const canManage = currentUser && (currentUser.role === 'manager' || currentUser.role === 'deputy');
      const cats = ['all', 'استمارة رسمية', 'ضوابط وتعليمات', 'كتاب وزاري', 'تعميم مرجعي'];
      const q = formsSearchQuery.trim().toLowerCase();
      const items = (state.forms || []).filter(f => {
        if (formsCatFilter !== 'all' && f.category !== formsCatFilter) return false;
        if (q && !(f.title || '').toLowerCase().includes(q) && !(f.description || '').toLowerCase().includes(q)) return false;
        return true;
      });

      container.innerHTML = `
        <div class="glass-card rounded-2xl p-4 sm:p-5 space-y-4">
          <div class="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div class="relative flex-1">
              <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute right-3.5 top-3"></i>
              <input id="forms-search-inp" type="text" value="${escapeHtml(formsSearchQuery)}" placeholder="ابحث عن استمارة أو ضوابط..."
                class="w-full pr-10 pl-4 py-2.5 rounded-xl border border-slate-300 focus:border-teal-600 outline-none text-xs" />
            </div>
            <div class="flex flex-wrap gap-1.5">
              ${cats.map(c => `
                <button type="button" onclick="setFormsCat('${c}')" class="px-3 py-1.5 rounded-lg text-[11px] font-bold border transition ${formsCatFilter === c ? 'bg-[#0f2942] text-white border-[#0f2942]' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}">
                  ${c === 'all' ? 'الكل' : c}
                </button>
              `).join('')}
            </div>
          </div>

          ${items.length === 0 ? `
            <div class="text-center py-12 text-slate-400 space-y-2">
              <i data-lucide="folder-open" class="w-10 h-10 mx-auto opacity-40"></i>
              <p class="text-sm font-bold text-slate-500">لا توجد استمارات أو ضوابط مضافة بعد</p>
              <p class="text-xs">${canManage ? 'اضغط «إضافة استمارة / ضوابط» أعلى الصفحة لرفع الملفات الرسمية المتكررة.' : 'عند رفع القسم لأي استمارات أو ضوابط ستظهر هنا للتحميل المباشر.'}</p>
            </div>
          ` : `
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              ${items.map(f => `
                <div class="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-3 hover:shadow-sm transition">
                  <div class="space-y-2">
                    <div class="flex items-start justify-between gap-2">
                      <span class="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-[10px] font-bold">${escapeHtml(f.category)}</span>
                      <span class="text-[10px] font-mono text-slate-400">${escapeHtml(f.createdAt)}</span>
                    </div>
                    <h4 class="text-sm font-extrabold text-slate-900">${escapeHtml(f.title)}</h4>
                    ${f.description ? `<p class="text-xs text-slate-500 leading-5">${escapeHtml(f.description)}</p>` : ''}
                  </div>
                  <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <div class="flex items-center gap-1.5">
                      ${f.fileData ? `<a href="${f.fileData}" download="${escapeHtml(f.fileName || 'form')}" class="px-3 py-1.5 rounded-lg bg-[#0f2942] hover:bg-[#1a3f63] text-white text-[11px] font-bold flex items-center gap-1"><i data-lucide="download" class="w-3.5 h-3.5"></i><span>تحميل الملف</span></a>` : ''}
                      ${f.externalUrl ? `<a href="${escapeHtml(f.externalUrl)}" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-[11px] font-bold flex items-center gap-1"><i data-lucide="external-link" class="w-3.5 h-3.5"></i><span>فتح الرابط</span></a>` : ''}
                    </div>
                    ${canManage ? `<button type="button" onclick="deleteFormItem('${f.id}')" class="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100" title="حذف"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      `;
      const inp = document.getElementById('forms-search-inp');
      if (inp) {
        inp.addEventListener('input', e => {
          formsSearchQuery = e.target.value;
          const pos = e.target.selectionStart;
          renderFormsLibraryView(container);
          const inp2 = document.getElementById('forms-search-inp');
          if (inp2) { inp2.focus(); try { inp2.setSelectionRange(pos, pos); } catch (_) {} }
        });
      }
      if (window.lucide) lucide.createIcons();
    }

    function setFormsCat(cat) {
      formsCatFilter = cat;
      renderCurrentTab();
    }

    function openAddFormModal() {
      pendingFormFile = null;
      openModal('إضافة استمارة أو ضوابط جديدة', `
        <form id="add-form-lib" class="space-y-3.5">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">عنوان الاستمارة / الضوابط</label>
            <input id="fl-title" type="text" required placeholder="مثال: استمارة الترقية / ضوابط الإجازات 2026" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">التصنيف</label>
            <select id="fl-cat" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold">
              <option value="استمارة رسمية">استمارة رسمية</option>
              <option value="ضوابط وتعليمات">ضوابط وتعليمات</option>
              <option value="كتاب وزاري">كتاب وزاري</option>
              <option value="تعميم مرجعي">تعميم مرجعي</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">وصف مختصر (اختياري)</label>
            <textarea id="fl-desc" rows="2" placeholder="شرح موجز لمحتوى الملف ومن يستخدمه..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"></textarea>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">رفع ملف مباشر (PDF / صورة / Word / Excel — حد 2 ميجابايت)</label>
            <input id="fl-file" type="file" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt" class="w-full text-xs border border-slate-300 rounded-xl p-2 bg-slate-50" />
            <p id="fl-file-status" class="text-[11px] text-teal-700 font-semibold mt-1 hidden"></p>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">أو رابط سحابي (Google Drive — اختياري)</label>
            <input id="fl-url" type="url" placeholder="https://drive.google.com/..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs" />
          </div>
          <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold">إلغاء</button>
            <button type="submit" class="px-5 py-2 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold">حفظ ونشر</button>
          </div>
        </form>
      `);

      document.getElementById('fl-file').addEventListener('change', e => {
        const file = e.target.files[0];
        const st = document.getElementById('fl-file-status');
        if (!file) { pendingFormFile = null; st.classList.add('hidden'); return; }
        if (file.size > 2 * 1024 * 1024) {
          showToast('حجم الملف يتجاوز 2 ميجابايت، استخدم رابط Google Drive للملفات الكبيرة', 'error');
          e.target.value = '';
          return;
        }
        const reader = new FileReader();
        reader.onload = ev => {
          pendingFormFile = { name: file.name, type: file.type, dataUrl: ev.target.result };
          st.textContent = `تم تجهيز الملف: ${file.name} (${formatBytes(file.size)})`;
          st.classList.remove('hidden');
        };
        reader.readAsDataURL(file);
      });

      document.getElementById('add-form-lib').addEventListener('submit', e => {
        e.preventDefault();
        const url = document.getElementById('fl-url').value.trim();
        if (!pendingFormFile && !url) {
          showToast('يرجى رفع ملف أو وضع رابط خارجي واحد على الأقل', 'error');
          return;
        }
        state.forms.unshift({
          id: 'frm_' + Date.now(),
          title: document.getElementById('fl-title').value.trim(),
          category: document.getElementById('fl-cat').value,
          description: document.getElementById('fl-desc').value.trim(),
          fileName: pendingFormFile ? pendingFormFile.name : '',
          fileData: pendingFormFile ? pendingFormFile.dataUrl : '',
          externalUrl: url,
          createdAt: todayDateStr()
        });
        addAudit('إضافة استمارة/ضوابط', `تمت إضافة: ${document.getElementById('fl-title').value.trim()}`);
        saveState();
        pendingFormFile = null;
        closeModal();
        renderCurrentTab();
        showToast('تمت إضافة الاستمارة بنجاح إلى المركز');
      });
    }

    function deleteFormItem(id) {
      confirmAction('حذف الاستمارة', 'هل تريد حذف هذا الملف من مركز الاستمارات والضوابط؟', 'نعم، حذف', () => {
        state.forms = (state.forms || []).filter(f => f.id !== id);
        saveState();
        renderCurrentTab();
        showToast('تم حذف الملف', 'info');
      });
    }

    // 5. Administrative Calendar & Key Dates
    function calendarDaysBadge(dateStr) {
      const today = new Date(); today.setHours(0,0,0,0);
      const target = new Date(dateStr + 'T00:00:00');
      const diff = Math.round((target - today) / (1000 * 60 * 60 * 24));
      if (isNaN(diff)) return '';
      if (diff === 0) return `<span class="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">اليوم!</span>`;
      if (diff > 0 && diff <= 3) return `<span class="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold">بعد ${diff} يوم</span>`;
      if (diff > 3) return `<span class="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-[10px] font-bold">بعد ${diff} يوم</span>`;
      return `<span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold">انتهى</span>`;
    }

    function renderAdminCalendarView(container) {
      const canManage = currentUser && (currentUser.role === 'manager' || currentUser.role === 'deputy');
      const events = (state.calendarEvents || []).slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));
      const catStyle = {
        'امتحانات': 'border-r-rose-500 bg-rose-50/40',
        'آخر موعد رفع': 'border-r-amber-500 bg-amber-50/40',
        'علاوات وترفيعات': 'border-r-emerald-500 bg-emerald-50/40',
        'تقارير شهرية': 'border-r-sky-500 bg-sky-50/40',
        'اجتماع': 'border-r-[#0f2942] bg-slate-50',
        'إجازة أو مناسبة': 'border-r-teal-500 bg-teal-50/40'
      };
      container.innerHTML = `
        <div class="glass-card rounded-2xl p-4 sm:p-5 space-y-4">
          ${events.length === 0 ? `
            <div class="text-center py-12 text-slate-400 space-y-2">
              <i data-lucide="calendar-days" class="w-10 h-10 mx-auto opacity-40"></i>
              <p class="text-sm font-bold text-slate-500">لا توجد مواعيد مسجلة في التقويم الإداري بعد</p>
              <p class="text-xs">${canManage ? 'اضغط «إضافة موعد جديد» لإدراج مواعيد الامتحانات، العلاوات، أو آخر يوم لرفع الجداول.' : 'ستظهر هنا المواعيد الإدارية المهمة فور إضافتها من قبل إدارة القسم.'}</p>
            </div>
          ` : `
            <div class="space-y-3">
              ${events.map(ev => `
                <div class="rounded-xl border border-slate-200 border-r-4 ${catStyle[ev.category] || 'border-r-teal-500 bg-white'} p-4 flex flex-wrap items-start justify-between gap-3">
                  <div class="space-y-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="font-mono text-xs font-extrabold text-[#0f2942] bg-white px-2.5 py-0.5 rounded-lg border border-slate-200">${escapeHtml(ev.date)}</span>
                      ${calendarDaysBadge(ev.date)}
                      <span class="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700 text-[10px] font-bold">${escapeHtml(ev.category)}</span>
                      <span class="text-[10px] font-bold text-slate-500">الفئة: ${escapeHtml(ev.audience || 'الجميع')}</span>
                    </div>
                    <h4 class="text-sm font-extrabold text-slate-900 mt-1">${escapeHtml(ev.title)}</h4>
                    ${ev.notes ? `<p class="text-xs text-slate-600">${escapeHtml(ev.notes)}</p>` : ''}
                  </div>
                  ${canManage ? `<button type="button" onclick="deleteCalendarEvent('${ev.id}')" class="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 shrink-0" title="حذف الموعد"><i data-lucide="trash-2" class="w-4 h-4"></i></button>` : ''}
                </div>
              `).join('')}
            </div>
          `}
        </div>
      `;
      if (window.lucide) lucide.createIcons();
    }

    function openAddCalendarEventModal() {
      openModal('إضافة موعد إلى التقويم الإداري', `
        <form id="add-cal-form" class="space-y-3.5">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">عنوان الموعد</label>
            <input id="cal-title" type="text" required placeholder="مثال: آخر موعد لرفع قوائم العلاوات السنوية" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs" />
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">التاريخ</label>
              <input id="cal-date" type="date" required value="${todayDateStr()}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">النوع</label>
              <select id="cal-cat" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold">
                <option value="آخر موعد رفع">آخر موعد رفع</option>
                <option value="امتحانات">امتحانات</option>
                <option value="علاوات وترفيعات">علاوات وترفيعات</option>
                <option value="تقارير شهرية">تقارير شهرية</option>
                <option value="اجتماع">اجتماع</option>
                <option value="إجازة أو مناسبة">إجازة أو مناسبة</option>
              </select>
            </div>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">الجهة المعنية</label>
            <select id="cal-audience" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold">
              <option value="الجميع">الجميع</option>
              <option value="المدارس">المدارس</option>
              <option value="الشعب والوحدات">الشعب والوحدات</option>
              <option value="المعلمين والمدرسين">المعلمين والمدرسين</option>
              <option value="الموظفين">الموظفين</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">تفاصيل وملاحظات (اختياري)</label>
            <textarea id="cal-notes" rows="2" placeholder="أي تعليمات إضافية..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"></textarea>
          </div>
          <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold">إلغاء</button>
            <button type="submit" class="px-5 py-2 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold">حفظ الموعد</button>
          </div>
        </form>
      `);
      document.getElementById('add-cal-form').addEventListener('submit', e => {
        e.preventDefault();
        state.calendarEvents.push({
          id: 'ev_' + Date.now(),
          title: document.getElementById('cal-title').value.trim(),
          date: document.getElementById('cal-date').value,
          category: document.getElementById('cal-cat').value,
          audience: document.getElementById('cal-audience').value,
          notes: document.getElementById('cal-notes').value.trim()
        });
        addAudit('إضافة موعد إداري', `تمت إضافة: ${document.getElementById('cal-title').value.trim()}`);
        saveState();
        closeModal();
        renderCurrentTab();
        showToast('تمت إضافة الموعد إلى التقويم الإداري');
      });
    }

    function deleteCalendarEvent(id) {
      confirmAction('حذف الموعد', 'هل تريد حذف هذا الموعد من التقويم الإداري؟', 'نعم، حذف', () => {
        state.calendarEvents = (state.calendarEvents || []).filter(e => e.id !== id);
        saveState();
        renderCurrentTab();
        showToast('تم حذف الموعد', 'info');
      });
    }

    // 6. Password Reset Request («نسيت كلمة المرور؟»)
    function openForgotPasswordModal() {
      openModal('طلب إعادة تعيين كلمة المرور', `
        <form id="forgot-pass-form" class="space-y-3.5">
          <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            أدخل اسم المستخدم الخاص بك وسيُرسل طلب فوري إلى <strong>مدير القسم</strong> لإعادة تعيين كلمة المرور.
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">اسم المستخدم (User)</label>
            <input id="fp-username" type="text" required placeholder="أدخل اسم المستخدم الخاص بك" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">رقم الهاتف للتواصل (اختياري)</label>
            <input id="fp-phone" type="text" placeholder="07XXXXXXXXX" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">ملاحظة / الاسم أو المدرسة (اختياري)</label>
            <input id="fp-note" type="text" placeholder="مثال: نسيت كلمة المرور — مدرسة ..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs" />
          </div>
          <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold">إلغاء</button>
            <button type="submit" class="px-5 py-2 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold">إرسال الطلب لمدير القسم</button>
          </div>
        </form>
      `);
      document.getElementById('forgot-pass-form').addEventListener('submit', e => {
        e.preventDefault();
        const username = document.getElementById('fp-username').value.trim();
        const matched = state.users.find(u => u.username.toLowerCase() === username.toLowerCase());
        state.passwordResetRequests.unshift({
          id: 'rst_' + Date.now(),
          username,
          matchedUserId: matched ? matched.id : '',
          matchedName: matched ? matched.name : '',
          phone: document.getElementById('fp-phone').value.trim(),
          note: document.getElementById('fp-note').value.trim(),
          status: 'pending',
          createdAt: nowStr()
        });
        addAudit('طلب إعادة تعيين كلمة مرور', `طلب من المستخدم (${username})`);
        saveState();
        closeModal();
        showToast('تم إرسال طلب إعادة التعيين إلى مدير القسم بنجاح');
      });
    }

    function openApproveResetModal(reqId) {
      const r = (state.passwordResetRequests || []).find(x => x.id === reqId);
      if (!r) return;
      const u = state.users.find(x => x.id === r.matchedUserId);
      if (!u) return showToast('الحساب غير موجود', 'error');
      openModal(`إعادة تعيين كلمة المرور — ${u.username}`, `
        <form id="approve-reset-form" class="space-y-3.5">
          <p class="text-xs text-slate-600">تعيين كلمة مرور جديدة للحساب <strong>${escapeHtml(u.name)}</strong> (<span class="font-mono">${escapeHtml(u.username)}</span>):</p>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">كلمة المرور الجديدة</label>
            <input id="ar-new-pass" type="text" required minlength="4" value="1234" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-sm" />
          </div>
          <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold">إلغاء</button>
            <button type="submit" class="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">حفظ وتحديث كلمة المرور</button>
          </div>
        </form>
      `);
      document.getElementById('approve-reset-form').addEventListener('submit', e => {
        e.preventDefault();
        const np = document.getElementById('ar-new-pass').value.trim();
        u.password = np;
        r.status = 'done';
        addAudit('إعادة تعيين كلمة مرور', `تم تحديث كلمة مرور (${u.username}) بواسطة مدير القسم`);
        saveState();
        closeModal();
        renderSidebar();
        renderCurrentTab();
        showToast(`تم تحديث كلمة مرور (${u.username}) بنجاح`);
      });
    }

    function rejectResetRequest(reqId) {
      const r = (state.passwordResetRequests || []).find(x => x.id === reqId);
      if (r) r.status = 'rejected';
      saveState();
      renderSidebar();
      renderCurrentTab();
      showToast('تم إغلاق الطلب', 'info');
    }


// ==================== MODULE: cloud.js ====================
// =========================================================================
    // SUPABASE CLOUD SYNC ENGINE (Row-level diff sync for 1,000+ concurrent users)
    // =========================================================================
    const SUPABASE_URL = 'https://vnifnwbigulzmpgxbyne.supabase.co';
    const SUPABASE_KEY = 'sb_publishable_L1xueuMv3Bc4smH7PAcZGA_dj7bAw4N';

    let _cloudReady = false;
    let _cloudBusy = false;
    let _cloudPushTimer = null;
    let _cloudSnapshot = {
      app_settings: '',
      divisions: {},
      schools: {},
      users: {},
      letters: {},
      circulars: {},
      messages: {},
      forms_library: {},
      calendar_events: {},
      password_reset_requests: {},
      auditLen: 0
    };

    function sbHeaders(prefer) {
      const h = {
        'apikey': SUPABASE_KEY,
        'Content-Type': 'application/json'
      };
      // Only send Authorization Bearer when key is a legacy JWT (eyJ...)
      if (SUPABASE_KEY && SUPABASE_KEY.startsWith('eyJ')) {
        h['Authorization'] = 'Bearer ' + SUPABASE_KEY;
      }
      if (prefer) h['Prefer'] = prefer;
      return h;
    }

    function setCloudStatus(mode, text) {
      const dot = document.getElementById('cloud-status-dot');
      const txt = document.getElementById('cloud-status-text');
      const loginSt = document.getElementById('login-cloud-status');
      const dotCls = mode === 'ok' ? 'bg-emerald-500' : (mode === 'sync' ? 'bg-amber-400 animate-pulse' : 'bg-rose-500');
      if (dot) dot.className = 'w-2 h-2 rounded-full ' + dotCls;
      if (txt) txt.textContent = text;
      if (loginSt) {
        loginSt.innerHTML = `<span class="w-2 h-2 rounded-full ${dotCls} inline-block"></span><span>${escapeHtml(text)}</span>`;
      }
    }

    async function sbGet(table, query = 'select=*') {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
        method: 'GET',
        headers: sbHeaders()
      });
      if (!res.ok) throw new Error(`${table} GET ${res.status}`);
      return await res.json();
    }

    async function sbUpsert(table, rows) {
      if (!rows || !rows.length) return;
      const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
        method: 'POST',
        headers: sbHeaders('resolution=merge-duplicates,return=minimal'),
        body: JSON.stringify(rows)
      });
      if (!res.ok) throw new Error(`${table} UPSERT ${res.status}`);
    }

    async function sbDelete(table, id) {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: sbHeaders('return=minimal')
      });
      if (!res.ok) throw new Error(`${table} DELETE ${res.status}`);
    }

    async function sbInsertAudit(entries) {
      if (!entries || !entries.length) return;
      const res = await fetch(`${SUPABASE_URL}/rest/v1/audit_logs`, {
        method: 'POST',
        headers: sbHeaders('return=minimal'),
        body: JSON.stringify(entries)
      });
      if (!res.ok) throw new Error(`audit_logs INSERT ${res.status}`);
    }

    async function sbDeleteAllAuditLogs() {
      try {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/audit_logs?id=not.is.null`, {
          method: 'DELETE',
          headers: sbHeaders('return=minimal')
        });
        if (!res.ok) {
          // Fallback if id is numeric/text with different filter
          await fetch(`${SUPABASE_URL}/rest/v1/audit_logs?time=not.is.null`, {
            method: 'DELETE',
            headers: sbHeaders('return=minimal')
          });
        }
      } catch (e) {}
    }

    async function sbDeleteSingleAuditLog(entry) {
      if (!entry) return;
      try {
        if (entry.id) {
          const res = await fetch(`${SUPABASE_URL}/rest/v1/audit_logs?id=eq.${encodeURIComponent(entry.id)}`, {
            method: 'DELETE',
            headers: sbHeaders('return=minimal')
          });
          if (res.ok) return;
        }
        if (entry.time) {
          await fetch(`${SUPABASE_URL}/rest/v1/audit_logs?time=eq.${encodeURIComponent(entry.time)}&action=eq.${encodeURIComponent(entry.action || '')}`, {
            method: 'DELETE',
            headers: sbHeaders('return=minimal')
          });
        }
      } catch (e) {}
    }

    function takeCloudSnapshot() {
      const snap = {
        app_settings: JSON.stringify({
          settings: state.settings,
          delegation: state.delegation,
          quickStamps: state.quickStamps
        }),
        divisions: {},
        schools: {},
        users: {},
        letters: {},
        circulars: {},
        messages: {},
        forms_library: {},
        calendar_events: {},
        password_reset_requests: {},
        auditLen: (state.auditLogs || []).length
      };
      (state.divisions || []).forEach(x => { if (x && x.id) snap.divisions[x.id] = JSON.stringify(x); });
      (state.schools || []).forEach(x => { if (x && x.id) snap.schools[x.id] = JSON.stringify(x); });
      (state.users || []).forEach(x => { if (x && x.id) snap.users[x.id] = JSON.stringify(x); });
      (state.letters || []).forEach(x => { if (x && x.id) snap.letters[x.id] = JSON.stringify(x); });
      (state.circulars || []).forEach(x => { if (x && x.id) snap.circulars[x.id] = JSON.stringify(x); });
      (state.messages || []).forEach(x => { if (x && x.id) snap.messages[x.id] = JSON.stringify(x); });
      (state.forms || []).forEach(x => { if (x && x.id) snap.forms_library[x.id] = JSON.stringify(x); });
      (state.calendarEvents || []).forEach(x => { if (x && x.id) snap.calendar_events[x.id] = JSON.stringify(x); });
      (state.passwordResetRequests || []).forEach(x => { if (x && x.id) snap.password_reset_requests[x.id] = JSON.stringify(x); });
      _cloudSnapshot = snap;
    }

    function scheduleCloudPush() {
      if (!_cloudReady) return;
      clearTimeout(_cloudPushTimer);
      _cloudPushTimer = setTimeout(() => { pushDiffToCloud(); }, 250);
    }

    function diffRows(table, arr, mapFn) {
      const prev = _cloudSnapshot[table] || {};
      const currIds = new Set();
      const upserts = [];
      (arr || []).forEach(item => {
        if (!item || !item.id) return;
        currIds.add(item.id);
        const s = JSON.stringify(item);
        if (prev[item.id] !== s) {
          upserts.push(mapFn(item));
        }
      });
      const deletes = [];
      Object.keys(prev).forEach(oldId => {
        if (!currIds.has(oldId)) deletes.push(oldId);
      });
      return { upserts, deletes };
    }

    async function pushDiffToCloud() {
      if (!_cloudReady || _cloudBusy) return;
      _cloudBusy = true;
      setCloudStatus('sync', 'جاري الحفظ بالسحابة...');
      try {
        const tasks = [];

        const settingsPayload = JSON.stringify({
          settings: state.settings,
          delegation: state.delegation,
          quickStamps: state.quickStamps
        });
        if (settingsPayload !== _cloudSnapshot.app_settings) {
          tasks.push(sbUpsert('app_settings', [{
            id: 'main',
            data: JSON.parse(settingsPayload),
            updated_at: new Date().toISOString()
          }]));
        }

        const specs = [
          ['divisions', state.divisions, d => ({ id: d.id, name: d.name || '', type: d.type || 'division', data: d })],
          ['schools', state.schools, s => ({ id: s.id, name: s.name || '', code: s.code || '', active: s.active !== false, data: s })],
          ['users', state.users, u => ({
            id: u.id,
            username: u.username,
            password: u.password,
            role: u.role,
            name: u.name || u.username,
            entity_id: u.entityId || '',
            active: u.active !== false,
            pending_approval: !!u.pendingApproval,
            data: u
          })],
          ['letters', state.letters, l => ({
            id: l.id,
            direction: l.direction || 'incoming',
            book_no: l.bookNo || '',
            receipt_no: l.receiptNo || '',
            status: l.status || 'pending_endorsement',
            from_entity_id: l.fromEntityId || '',
            to_entity_id: l.toEntityId || '',
            subject: l.subject || '',
            data: l,
            updated_at: new Date().toISOString()
          })],
          ['circulars', state.circulars, c => ({ id: c.id, data: c })],
          ['messages', state.messages, m => ({ id: m.id, data: m })],
          ['forms_library', state.forms, f => ({ id: f.id, title: f.title || '', category: f.category || '', data: f })],
          ['calendar_events', state.calendarEvents, e => ({ id: e.id, title: e.title || '', event_date: e.date || todayDateStr(), category: e.category || '', data: e })],
          ['password_reset_requests', state.passwordResetRequests, r => ({ id: r.id, username: r.username || '', status: r.status || 'pending', data: r })]
        ];

        for (const [table, arr, mapFn] of specs) {
          const { upserts, deletes } = diffRows(table, arr, mapFn);
          if (upserts.length) tasks.push(sbUpsert(table, upserts));
          for (const delId of deletes) tasks.push(sbDelete(table, delId));
        }

        const curAuditLen = (state.auditLogs || []).length;
        if (curAuditLen > _cloudSnapshot.auditLen) {
          const newLogs = state.auditLogs.slice(0, curAuditLen - _cloudSnapshot.auditLen).reverse();
          tasks.push(sbInsertAudit(newLogs.map(a => ({
            action: a.action || 'إجراء',
            detail: a.detail || '',
            actor: a.actor || (currentUser ? currentUser.name : 'النظام')
          }))));
        }

        if (tasks.length) {
          await Promise.all(tasks);
        }
        takeCloudSnapshot();
        setCloudStatus('ok', 'متصل بالسحابة');
      } catch (e) {
        console.warn('Cloud push error:', e);
        setCloudStatus('err', 'تعذّر الحفظ بالسحابة');
      } finally {
        _cloudBusy = false;
      }
    }

    async function seedCloudIfEmpty() {
      const seed = getSeedState();
      await sbUpsert('app_settings', [{
        id: 'main',
        data: { settings: seed.settings, delegation: seed.delegation, quickStamps: seed.quickStamps },
        updated_at: new Date().toISOString()
      }]);
      const admin = seed.users[0];
      await sbUpsert('users', [{
        id: admin.id,
        username: admin.username,
        password: admin.password,
        role: admin.role,
        name: admin.name,
        entity_id: admin.entityId,
        active: true,
        pending_approval: false,
        data: admin
      }]);
    }

    async function pullStateFromCloud(silent = false) {
      if (_cloudBusy) return;
      _cloudBusy = true;
      if (!silent) setCloudStatus('sync', 'جاري المزامنة...');
      try {
        const [
          settingsRows,
          divRows,
          schRows,
          userRows,
          letterRows,
          circRows,
          msgRows,
          formRows,
          calRows,
          rstRows,
          auditRows
        ] = await Promise.all([
          sbGet('app_settings', 'id=eq.main&select=*'),
          sbGet('divisions', 'select=data&order=created_at.asc'),
          sbGet('schools', 'select=data&order=created_at.asc'),
          sbGet('users', 'select=data&order=created_at.asc'),
          sbGet('letters', 'select=data&order=created_at.desc'),
          sbGet('circulars', 'select=data&order=created_at.desc'),
          sbGet('messages', 'select=data&order=created_at.asc'),
          sbGet('forms_library', 'select=data&order=created_at.desc'),
          sbGet('calendar_events', 'select=data&order=event_date.asc'),
          sbGet('password_reset_requests', 'select=data&order=created_at.desc'),
          sbGet('audit_logs', 'select=*&order=id.desc&limit=200')
        ]);

        if (!userRows || userRows.length === 0) {
          await seedCloudIfEmpty();
          const fresh = getSeedState();
          state = fresh;
          takeCloudSnapshot();
          saveState(true);
          _cloudReady = true;
          syncBranding();
          setCloudStatus('ok', 'متصل بالسحابة');
          return;
        }

        const seed = getSeedState();
        const sObj = (settingsRows && settingsRows[0] && settingsRows[0].data) ? settingsRows[0].data : {};
        state.settings = sObj.settings ? Object.assign({}, seed.settings, sObj.settings) : seed.settings;
        state.delegation = sObj.delegation || seed.delegation;
        state.quickStamps = sObj.quickStamps || seed.quickStamps;
        state.divisions = (divRows || []).map(r => r.data).filter(Boolean);
        state.schools = (schRows || []).map(r => r.data).filter(Boolean);
        state.users = (userRows || []).map(r => {
          const u = r.data || {};
          if (!u.permissions) u.permissions = defaultPermsForRole(u.role);
          return u;
        }).filter(Boolean);
        const _prevLettersSnap = state.letters ? state.letters.slice() : [];
        state.letters = (letterRows || []).map(r => r.data).filter(Boolean);
        if (typeof notifyOnNewCloudLetters === 'function') notifyOnNewCloudLetters(_prevLettersSnap, state.letters);
        if (typeof v9PullAllOpsTables === 'function') { await v9PullAllOpsTables().catch(() => {}); }
        state.circulars = (circRows || []).map(r => r.data).filter(Boolean);
        state.messages = (msgRows || []).map(r => r.data).filter(Boolean);
        state.forms = (formRows || []).map(r => r.data).filter(Boolean);
        state.calendarEvents = (calRows || []).map(r => r.data).filter(Boolean);
        state.passwordResetRequests = (rstRows || []).map(r => r.data).filter(Boolean);
        state.auditLogs = (auditRows || []).map(r => ({
          time: (r.created_at || '').slice(0, 16).replace('T', ' '),
          actor: r.actor || 'النظام',
          action: r.action || '',
          detail: r.detail || ''
        }));

        if (currentUser) {
          const refreshed = state.users.find(u => u.id === currentUser.id);
          if (refreshed) currentUser = refreshed;
        }

        const _nextHash = JSON.stringify({
          s: state.settings, d: state.divisions.length, sc: state.schools.length,
          u: state.users.length, l: state.letters.length, c: state.circulars.length,
          m: state.messages.length, f: state.forms.length, cal: state.calendarEvents.length,
          r: state.passwordResetRequests.length, a: state.auditLogs.length,
          lu: (state.letters[0] && state.letters[0].id) || '',
          lt: JSON.stringify(state.letters.map(x => [x.id, x.status, x.updatedAt || ''])),
          mt: (state.messages[state.messages.length - 1] && state.messages[state.messages.length - 1].id) || ''
        });
        const _dataChanged = (_nextHash !== window.__lastCloudRenderHash) || !silent;
        window.__lastCloudRenderHash = _nextHash;

        _cloudReady = true;
        takeCloudSnapshot();
        saveState(true);
        syncBranding();
        setCloudStatus('ok', 'متصل بالسحابة');

        // Update QR verification view live if user opened ?verify=BOOK_NO
        if (window.__activeQrVerifyCode && typeof renderQrVerifyView === 'function') {
          renderQrVerifyView(window.__activeQrVerifyCode);
        }

        const modalOpen = !document.getElementById('modal-overlay')?.classList.contains('hidden');
        const activeTag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
        const isTyping = ['input', 'textarea', 'select'].includes(activeTag);
        if (currentUser && _dataChanged && !modalOpen && !isTyping) {
          renderSidebar();
          renderCurrentTab();
          updateNotifBadges();
        }
      } catch (e) {
        console.warn('Cloud pull error:', e);
        setCloudStatus('err', 'وضع محلي: ' + (e && e.message ? e.message : 'تحقق من الاتصال'));
      } finally {
        _cloudBusy = false;
      }
    }

    async function manualCloudSync() {
      await pushDiffToCloud();
      await pullStateFromCloud(false);
      if (currentUser) {
        renderSidebar();
        renderCurrentTab();
        updateNotifBadges();
      }
      showToast('تمت المزامنة مع قاعدة البيانات السحابية بنجاح');
    }

    function initCloudSync() {
      pullStateFromCloud(false);
      setInterval(() => {
        if (currentUser && document.visibilityState === 'visible') {
          pullStateFromCloud(true);
        }
      }, 30000);
      document.addEventListener('visibilitychange', () => {
        if (currentUser && document.visibilityState === 'visible') {
          pullStateFromCloud(true);
        }
      });
    }


// ==================== MODULE: v6-features.js ====================
// =========================================================================
    // V5: QR Verification + Password Hardening + Bulk CSV Import + PWA SW
    // =========================================================================
    function ensureLetterVerifyCode(l) {
      if (!l) return '';
      if (!l.verifyCode) {
        const yr = String((l.bookDate || todayDateStr()).slice(0, 4) || '2026');
        const no = String(l.bookNo || '0').replace(/\s+/g, '');
        const hash = computeQrIntegrityHash(l).slice(0, 4);
        l.verifyCode = `HJ-${yr}-${no}-${hash}`;
      }
      return l.verifyCode;
    }

    function computeQrIntegrityHash(l) {
      const raw = `${l.bookNo || ''}|${l.bookDate || ''}|${l.fromName || ''}|${l.toName || ''}|${l.subject || ''}`;
      let h = 2166136261;
      for (let i = 0; i < raw.length; i++) {
        h ^= raw.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return (h >>> 0).toString(16).toUpperCase().padStart(8, '0');
    }

    function extractQrLookupCode(rawText) {
      const s = String(rawText || '').trim();
      if (!s) return '';
      // If full URL with ?verify=...
      const mUrl = s.match(/[?&]verify=([^&#]+)/i);
      if (mUrl) {
        try { return extractQrLookupCode(decodeURIComponent(mUrl[1])); } catch (e) {}
      }
      // If legacy descriptive string containing "كتاب: XXXX"
      const mBook = s.match(/كتاب\s*:\s*([^|\s]+)/);
      if (mBook) return mBook[1].trim();
      // If HJ-YYYY-NO-HASH
      const mHj = s.match(/(HJ-\d{4}-[^|\s]+)/i);
      if (mHj) return mHj[1].trim();
      return s;
    }

    function buildQrVerifyUrl(rawText) {
      const s = String(rawText || '').trim();
      if (!s || /^https?:\/\//i.test(s)) return s;
      const cleanCode = extractQrLookupCode(s);
      try {
        const base = window.location.origin + window.location.pathname;
        return `${base}?verify=${encodeURIComponent(cleanCode)}`;
      } catch (e) {
        return cleanCode;
      }
    }

    function renderQR(containerId, text, size = 68) {
      const el = document.getElementById(containerId);
      if (!el) return;
      el.innerHTML = '';
      const qrPayload = buildQrVerifyUrl(text);
      if (window.QRCode) {
        try {
          new QRCode(el, {
            text: qrPayload,
            width: size,
            height: size,
            colorDark: '#0f2942',
            colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel.H
          });
          return;
        } catch (e) {}
      }
      el.innerHTML = `<span class="text-[9px] font-mono text-slate-500 text-center leading-tight">QR</span>`;
    }

    function toggleShowUserPw(userId) {
      const el = document.getElementById('pw-mask-' + userId);
      if (!el) return;
      const shown = el.getAttribute('data-shown') === '1';
      if (shown) {
        el.textContent = '••••••••';
        el.setAttribute('data-shown', '0');
      } else {
        el.textContent = el.getAttribute('data-pw') || '';
        el.setAttribute('data-shown', '1');
      }
    }

    function flagForcePasswordChange(userId) {
      const u = state.users.find(x => x.id === userId);
      if (!u) return;
      u.mustChangePassword = true;
      addAudit('تفعيل تغيير كلمة مرور إجباري', `سيُطلب من (${u.username}) تغيير كلمة المرور عند الدخول القادم`);
      saveState();
      showToast(`سيُجبر (${u.username}) على تغيير كلمة المرور عند دخوله القادم`);
    }

    function openForcedPasswordChangeModal() {
      if (!currentUser) return;
      openModal('تغيير كلمة المرور (إجباري عند أول دخول)', `
        <form id="forced-pw-form" class="space-y-4">
          <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            حفاظاً على أمان حسابك <strong>${escapeHtml(currentUser.username)}</strong>، يرجى تعيين كلمة مرور جديدة خاصة بك الآن قبل متابعة العمل.
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">كلمة المرور الجديدة (4 أحرف أو أرقام على الأقل)</label>
            <input id="fpw-1" type="password" required minlength="4" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">تأكيد كلمة المرور الجديدة</label>
            <input id="fpw-2" type="password" required minlength="4" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div class="flex justify-end pt-2 border-t border-slate-100">
            <button type="submit" class="px-5 py-2.5 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold">حفظ ومتابعة</button>
          </div>
        </form>
      `);
      document.getElementById('forced-pw-form').addEventListener('submit', e => {
        e.preventDefault();
        const p1 = document.getElementById('fpw-1').value;
        const p2 = document.getElementById('fpw-2').value;
        if (p1 !== p2) return showToast('كلمتا المرور غير متطابقتين', 'error');
        if (p1 === '1234') return showToast('اختر كلمة مرور أقوى من 1234', 'error');
        currentUser.password = p1;
        currentUser.mustChangePassword = false;
        addAudit('تغيير كلمة المرور', `قام (${currentUser.username}) بتغيير كلمة المرور`);
        saveState();
        closeModal();
        showToast('تم تحديث كلمة المرور بنجاح وحفظها بالسحابة');
      });
    }

    function parseCSVLines(text) {
      const cleaned = (text || '').replace(/^\uFEFF/, '');
      const lines = cleaned.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      return lines.map(line => {
        const out = [];
        let cur = '', inQ = false;
        for (let i = 0; i < line.length; i++) {
          const ch = line[i];
          if (ch === '"') { inQ = !inQ; continue; }
          if ((ch === ',' || ch === ';') && !inQ) { out.push(cur.trim()); cur = ''; continue; }
          cur += ch;
        }
        out.push(cur.trim());
        return out;
      });
    }

    function downloadCSVTemplate(filename, headers, sampleRow) {
      exportCSV(filename, headers, [sampleRow]);
    }

    function openBulkImportSchoolsModal() {
      let parsedRows = [];
      openModal('استيراد المدارس دفعة واحدة (Excel / CSV)', `
        <div class="space-y-4">
          <div class="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-900 space-y-2 leading-6">
            <p>ارفع ملف <strong>CSV</strong> (من Excel: Save As → CSV UTF-8) بالأعمدة التالية بالترتيب:</p>
            <p class="font-mono text-[11px] bg-white px-2.5 py-1.5 rounded-lg border border-teal-200">اسم المدرسة, المرحلة, اسم المدير, رقم الهاتف, اسم المستخدم, كلمة المرور</p>
            <button type="button" onclick="downloadCSVTemplate('قالب_استيراد_المدارس.csv', ['اسم المدرسة','المرحلة','اسم المدير','رقم الهاتف','اسم المستخدم','كلمة المرور'], ['مدرسة الأمل الابتدائية','ابتدائية','فلان الفلاني','07700000000','sch101','123456'])"
              class="px-3 py-1.5 rounded-lg bg-white border border-teal-300 text-teal-800 text-[11px] font-bold hover:bg-teal-100">
              تحميل قالب Excel / CSV جاهز
            </button>
          </div>
          <input id="bulk-sch-file" type="file" accept=".csv,text/csv" class="w-full text-xs border border-slate-300 rounded-xl p-2.5 bg-slate-50" />
          <p id="bulk-sch-preview" class="text-xs font-bold text-slate-600 hidden"></p>
          <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold">إلغاء</button>
            <button type="button" id="btn-do-import-sch" disabled class="px-5 py-2 rounded-xl bg-[#0f2942] disabled:opacity-40 text-white text-xs font-bold">استيراد وحفظ الجميع</button>
          </div>
        </div>
      `);
      document.getElementById('bulk-sch-file').addEventListener('change', e => {
        const f = e.target.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = ev => {
          const all = parseCSVLines(ev.target.result);
          parsedRows = all.slice(all[0] && all[0][0].includes('اسم المدرسة') ? 1 : 0).filter(r => r[0]);
          const pv = document.getElementById('bulk-sch-preview');
          pv.textContent = `تمت قراءة ${parsedRows.length} مدرسة جاهزة للاستيراد.`;
          pv.classList.remove('hidden');
          document.getElementById('btn-do-import-sch').disabled = parsedRows.length === 0;
        };
        reader.readAsText(f, 'UTF-8');
      });
      document.getElementById('btn-do-import-sch').addEventListener('click', () => {
        let added = 0;
        parsedRows.forEach((r, idx) => {
          const name = r[0];
          const stage = r[1] || 'ابتدائية';
          const principal = r[2] || 'مدير المدرسة';
          const phone = r[3] || '';
          const username = (r[4] || ('sch_' + Date.now().toString().slice(-4) + idx)).trim();
          const password = (r[5] || '123456').trim();
          const schId = 'sch_' + Date.now() + '_' + idx;
          state.schools.push({ id: schId, name, stage, principal, phone, code: username, active: true });
          if (!state.users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
            state.users.push({
              id: 'u_' + schId,
              username,
              password,
              role: 'school',
              roleLabel: 'إدارة مدرسة',
              name,
              entityId: schId,
              active: true,
              mustChangePassword: true,
              permissions: defaultPermsForRole('school')
            });
          }
          added++;
        });
        addAudit('استيراد مدارس دفعة واحدة', `تم استيراد ${added} مدرسة مع حساباتها`);
        saveState();
        closeModal();
        renderSidebar();
        renderCurrentTab();
        showToast(`تم استيراد ${added} مدرسة بنجاح ومزامنتها مع السحابة`);
      });
    }

    function openBulkImportStaffModal() {
      let parsedRows = [];
      openModal('استيراد المعلمين والمدرسين والموظفين (Excel / CSV)', `
        <div class="space-y-4">
          <div class="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-900 space-y-2 leading-6">
            <p>ارفع ملف <strong>CSV</strong> (من Excel: Save As → CSV UTF-8) بالأعمدة التالية بالترتيب:</p>
            <p class="font-mono text-[11px] bg-white px-2.5 py-1.5 rounded-lg border border-teal-200">الاسم الكامل, الفئة (معلم/مدرس/موظف), الاختصاص أو نوع العمل, مكان العمل, رقم الهاتف, اسم المستخدم, كلمة المرور</p>
            <button type="button" onclick="downloadCSVTemplate('قالب_استيراد_الموظفين.csv', ['الاسم الكامل','الفئة','الاختصاص أو نوع العمل','مكان العمل','رقم الهاتف','اسم المستخدم','كلمة المرور'], ['أحمد علي محمد','معلم','لغة عربية','مدرسة الأمل','07700000000','ahmad101','123456'])"
              class="px-3 py-1.5 rounded-lg bg-white border border-teal-300 text-teal-800 text-[11px] font-bold hover:bg-teal-100">
              تحميل قالب Excel / CSV جاهز
            </button>
          </div>
          <input id="bulk-stf-file" type="file" accept=".csv,text/csv" class="w-full text-xs border border-slate-300 rounded-xl p-2.5 bg-slate-50" />
          <p id="bulk-stf-preview" class="text-xs font-bold text-slate-600 hidden"></p>
          <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold">إلغاء</button>
            <button type="button" id="btn-do-import-stf" disabled class="px-5 py-2 rounded-xl bg-[#0f2942] disabled:opacity-40 text-white text-xs font-bold">استيراد وحفظ الجميع</button>
          </div>
        </div>
      `);
      document.getElementById('bulk-stf-file').addEventListener('change', e => {
        const f = e.target.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = ev => {
          const all = parseCSVLines(ev.target.result);
          parsedRows = all.slice(all[0] && all[0][0].includes('الاسم') ? 1 : 0).filter(r => r[0]);
          const pv = document.getElementById('bulk-stf-preview');
          pv.textContent = `تمت قراءة ${parsedRows.length} حساب جاهز للاستيراد.`;
          pv.classList.remove('hidden');
          document.getElementById('btn-do-import-stf').disabled = parsedRows.length === 0;
        };
        reader.readAsText(f, 'UTF-8');
      });
      document.getElementById('btn-do-import-stf').addEventListener('click', () => {
        let added = 0;
        parsedRows.forEach((r, idx) => {
          const name = r[0];
          const rawCat = (r[1] || 'موظف').trim();
          const role = rawCat.includes('معلم') ? 'teacher' : (rawCat.includes('مدرس') ? 'instructor' : 'staff');
          const job = r[2] || rawCat;
          const workplace = r[3] || '';
          const phone = r[4] || '';
          const username = (r[5] || ('u_' + Date.now().toString().slice(-4) + idx)).trim();
          const password = (r[6] || '123456').trim();
          if (state.users.some(u => u.username.toLowerCase() === username.toLowerCase())) return;
          state.users.push({
            id: 'u_imp_' + Date.now() + '_' + idx,
            username,
            password,
            role,
            roleLabel: rawCat,
            jobTitle: job,
            specialty: role === 'staff' ? '' : job,
            workplace,
            phone,
            name,
            entityId: 'user_' + username,
            active: true,
            mustChangePassword: true,
            permissions: defaultPermsForRole(role)
          });
          added++;
        });
        addAudit('استيراد موظفين دفعة واحدة', `تم استيراد ${added} حساب معلم/مدرس/موظف`);
        saveState();
        closeModal();
        renderSidebar();
        renderCurrentTab();
        showToast(`تم استيراد ${added} حساب بنجاح ومزامنتها مع السحابة`);
      });
    }



    // =========================================================================
    // V6: Dark Mode Manager + Real QR Verification View + PWA Boot
    // =========================================================================
    const THEME_KEY = 'hajjaj_theme';

    function applyTheme(mode) {
      const isDark = mode === 'dark';
      document.documentElement.classList.toggle('dark', isDark);
      document.querySelectorAll('[data-theme-icon]').forEach(el => {
        el.setAttribute('data-lucide', isDark ? 'sun' : 'moon');
      });
      document.querySelectorAll('[data-theme-label]').forEach(el => {
        el.textContent = isDark ? 'نهاري' : 'ليلي';
      });
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) metaTheme.setAttribute('content', isDark ? '#0b1220' : '#0f2942');
      if (window.lucide) lucide.createIcons();
    }

    function toggleDarkMode() {
      const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      applyTheme(next);
    }

    function getQrVerifyParam() {
      try {
        const params = new URLSearchParams(window.location.search);
        return (params.get('verify') || '').trim();
      } catch (e) {
        return '';
      }
    }

    function exitQrVerifyView() {
      window.__activeQrVerifyCode = '';
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete('verify');
        window.history.replaceState({}, '', url.pathname + url.search);
      } catch (e) {}
      const qv = document.getElementById('qr-verify-view');
      const lv = document.getElementById('login-view');
      const av = document.getElementById('app-view');
      if (qv) qv.classList.add('hidden');
      if (currentUser) {
        if (av) av.classList.remove('hidden');
        if (typeof renderCurrentTab === 'function') renderCurrentTab();
      } else {
        if (lv) lv.classList.remove('hidden');
      }
      if (window.lucide) lucide.createIcons();
    }

    window.__qrRpcCache = {};
    async function verifyLetterDirectRpc(code) {
      const clean = extractQrLookupCode(code);
      if (!clean || typeof SUPABASE_URL === 'undefined' || typeof SUPABASE_KEY === 'undefined') return null;
      try {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/verify_letter`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': SUPABASE_KEY,
            'Authorization': `Bearer ${SUPABASE_KEY}`
          },
          body: JSON.stringify({ p_code: clean })
        });
        if (!res.ok) return null;
        const data = await res.json();
        const row = Array.isArray(data) ? data[0] : data;
        if (row && typeof row === 'object' && row.bookNo) return row;
        return null;
      } catch (e) {
        return null;
      }
    }

    window.__qrAutoSyncedOnce = false;
    function findLetterByQrCode(code) {
      const clean = extractQrLookupCode(code);
      const norm = String(clean || '').trim().toLowerCase();
      if (!norm) return null;
      const letters = state.letters || [];
      return letters.find(l =>
        String(l.verifyCode || '').trim().toLowerCase() === norm ||
        String(l.bookNo || '').trim().toLowerCase() === norm ||
        String(l.id || '').trim().toLowerCase() === norm
      ) || letters.find(l =>
        norm.startsWith('hj-') && String(l.bookNo || '') && norm.includes(`-${String(l.bookNo).trim().toLowerCase()}-`)
      ) || null;
    }

    function copyVerifyLink(verifyCode) {
      const url = buildQrVerifyUrl(verifyCode);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(() => showToast('تم نسخ رابط التحقق الرسمي'));
      } else {
        prompt('انسخ رابط التحقق:', url);
      }
    }

    function renderQrVerifyView(code) {
      const qv = document.getElementById('qr-verify-view');
      const lv = document.getElementById('login-view');
      const av = document.getElementById('app-view');
      if (!qv) return;
      if (lv) lv.classList.add('hidden');
      if (av) av.classList.add('hidden');
      qv.classList.remove('hidden');

      const cleanKey = extractQrLookupCode(code).toLowerCase();
      const letter = window.__qrRpcCache[cleanKey] || findLetterByQrCode(code);

      if (!letter && !window.__qrAutoSyncedOnce) {
        window.__qrAutoSyncedOnce = true;
        qv.innerHTML = `
          <div class="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-[#0f2942] via-[#133658] to-[#0b1f33]">
            <div class="glass-card rounded-3xl max-w-md w-full p-8 text-center space-y-3">
              <div class="w-12 h-12 mx-auto rounded-full border-4 border-teal-500 border-t-transparent animate-spin"></div>
              <h1 class="text-lg font-extrabold text-slate-900">جاري التحقق الفوري من السجل الرسمي...</h1>
              <p class="text-xs text-slate-500">يتم الآن مطابقة الرمز المرجعي مباشرةً مع قاعدة بيانات قسم تربية الحجاج</p>
            </div>
          </div>`;
        verifyLetterDirectRpc(code).then(rpcRow => {
          if (rpcRow) {
            window.__qrRpcCache[cleanKey] = rpcRow;
            renderQrVerifyView(code);
          } else if (typeof pullStateFromCloud === 'function') {
            Promise.resolve(pullStateFromCloud(true)).finally(() => renderQrVerifyView(code));
          } else {
            renderQrVerifyView(code);
          }
        });
        return;
      }

      if (!letter) {
        qv.innerHTML = `
          <div class="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-[#0f2942] via-[#133658] to-[#0b1f33]">
            <div class="glass-card rounded-3xl max-w-lg w-full p-8 text-center space-y-4">
              <div class="w-16 h-16 mx-auto rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
                <i data-lucide="shield-alert" class="w-8 h-8"></i>
              </div>
              <h1 class="text-xl font-extrabold text-slate-900">تعذر العثور على الكتاب</h1>
              <p class="text-sm text-slate-600">الرقم المرجعي <span class="font-mono font-bold">${escapeHtml(extractQrLookupCode(code))}</span> غير مطابق لأي كتاب رسمي مسجل في النظام أو لم تكتمل المزامنة بعد.</p>
              <button type="button" onclick="window.__qrAutoSyncedOnce=false; renderQrVerifyView('${escapeHtml(code)}')" class="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold">إعادة التحقق من السحابة</button>
              <button type="button" onclick="exitQrVerifyView()" class="block w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">العودة إلى بوابة الدخول</button>
            </div>
          </div>`;
      } else {
        const dirLabel = letter.direction === 'outgoing' ? 'صادر رسمي' : 'وارد رسمي';
        const vCode = ensureLetterVerifyCode(letter);
        const integrity = computeQrIntegrityHash(letter);
        qv.innerHTML = `
          <div class="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-[#0f2942] via-[#133658] to-[#0b1f33]">
            <div class="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-6 sm:p-9 space-y-5 border-t-8 border-emerald-600">
              <div class="flex items-center justify-between gap-3 border-b-2 border-slate-200 pb-4">
                <img src="./saladin_emblem.png" alt="" class="w-12 h-12 object-contain shrink-0" />
                <div class="text-center">
                  <p class="text-[11px] font-bold text-slate-500">جمهورية العراق — وزارة التربية</p>
                  <p class="text-xs font-extrabold text-[#0f2942]">المديرية العامة لتربية صلاح الدين / قسم تربية الحجاج</p>
                  <h1 class="text-base sm:text-lg font-extrabold text-emerald-700 mt-1 flex items-center justify-center gap-1.5">
                    <i data-lucide="badge-check" class="w-5 h-5"></i>
                    <span>شهادة تحقق إلكتروني — وثيقة أصلية ومطابقة</span>
                  </h1>
                </div>
                <img src="./iraq_eagle.png" alt="" class="w-10 h-14 object-contain shrink-0" />
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div class="text-slate-500 mb-0.5">رقم الكتاب</div>
                  <div class="font-mono font-extrabold text-slate-900">${escapeHtml(letter.bookNo || '-')}</div>
                </div>
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div class="text-slate-500 mb-0.5">تاريخ الكتاب</div>
                  <div class="font-bold text-slate-900" dir="ltr">${escapeHtml(formatSlashDate(letter.bookDate || '-'))}</div>
                </div>
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div class="text-slate-500 mb-0.5">نوع المراسلة</div>
                  <div class="font-bold text-slate-900">${dirLabel}</div>
                </div>
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div class="text-slate-500 mb-0.5">الحالة</div>
                  <div>${statusBadge(letter)}</div>
                </div>
              </div>

              <div class="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-2 text-sm">
                <div><span class="text-slate-500 text-xs">الموضوع:</span> <strong class="text-slate-900">${escapeHtml(letter.subject || '-')}</strong></div>
                <div class="text-xs text-slate-700">الجهة المرسلة: <strong>${escapeHtml(letter.fromName || '-')}</strong></div>
                <div class="text-xs text-slate-700">الجهة المستلمة: <strong>${escapeHtml(letter.toName || '-')}</strong></div>
                ${letter.endorsement ? `<div class="text-xs text-emerald-800 font-bold">التصديق: ${escapeHtml(letter.endorsement)}</div>` : ''}
              </div>

              <div class="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-900 text-white text-[11px]">
                <div class="space-y-0.5">
                  <div>رمز التوثيق: <span class="font-mono font-bold text-emerald-300">${escapeHtml(vCode)}</span></div>
                  <div>بصمة النزاهة: <span class="font-mono font-bold text-amber-300">#${integrity}</span> • وقت التحقق: <span dir="ltr">${escapeHtml(nowStr())}</span></div>
                </div>
                <div id="qr-cert-mini" class="bg-white p-1.5 rounded-lg shrink-0"></div>
              </div>

              <p class="text-[11px] text-slate-500 text-center">تم التحقق آلياً من سجل قسم تربية الحجاج. لا يعرض هذا الإشعار أي مرفقات داخلية أو ملاحظات سرية.</p>
              <div class="flex flex-wrap gap-2 no-print">
                <button type="button" onclick="window.print()" class="flex-1 py-2.5 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold">طباعة الشهادة</button>
                <button type="button" onclick="copyVerifyLink('${escapeHtml(vCode)}')" class="flex-1 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold">نسخ رابط التحقق</button>
                <button type="button" onclick="exitQrVerifyView()" class="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">العودة للبوابة</button>
              </div>
            </div>
          </div>`;
        setTimeout(() => renderQR('qr-cert-mini', vCode, 54), 50);
      }
      if (window.lucide) lucide.createIcons();
    }

    function exitQrVerifyView() {
      window.__activeQrVerifyCode = '';
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete('verify');
        window.history.replaceState({}, '', url.pathname + url.search);
      } catch (e) {}
      const qv = document.getElementById('qr-verify-view');
      const lv = document.getElementById('login-view');
      const av = document.getElementById('app-view');
      if (qv) qv.classList.add('hidden');
      if (currentUser) {
        if (av) av.classList.remove('hidden');
        if (typeof renderCurrentTab === 'function') renderCurrentTab();
      } else {
        if (lv) lv.classList.remove('hidden');
      }
      if (window.lucide) lucide.createIcons();
    }

    function renderQrVerifyView(code) {
      const qv = document.getElementById('qr-verify-view');
      const lv = document.getElementById('login-view');
      const av = document.getElementById('app-view');
      if (!qv) return;
      if (lv) lv.classList.add('hidden');
      if (av) av.classList.add('hidden');
      qv.classList.remove('hidden');

      const norm = String(code || '').trim().toLowerCase();
      const letter = (state.letters || []).find(l =>
        String(l.bookNo || '').trim().toLowerCase() === norm ||
        String(l.id || '').trim().toLowerCase() === norm ||
        String(l.verifyCode || '').trim().toLowerCase() === norm
      );

      if (!letter) {
        qv.innerHTML = `
          <div class="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-[#0f2942] via-[#133658] to-[#0b1f33]">
            <div class="glass-card rounded-3xl max-w-lg w-full p-8 text-center space-y-4">
              <div class="w-16 h-16 mx-auto rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
                <i data-lucide="shield-alert" class="w-8 h-8"></i>
              </div>
              <h1 class="text-xl font-extrabold text-slate-900">تعذر العثور على الكتاب</h1>
              <p class="text-sm text-slate-600">الرقم المرجعي <span class="font-mono font-bold">${escapeHtml(code)}</span> غير مطابق لأي كتاب رسمي مسجل في النظام أو لم تكتمل المزامنة بعد.</p>
              <button type="button" onclick="manualCloudSync()" class="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold">إعادة التحقق من السحابة</button>
              <button type="button" onclick="exitQrVerifyView()" class="block w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">العودة إلى بوابة الدخول</button>
            </div>
          </div>`;
      } else {
        const dirLabel = letter.direction === 'outgoing' ? 'صادر رسمي' : 'وارد رسمي';
        qv.innerHTML = `
          <div class="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-[#0f2942] via-[#133658] to-[#0b1f33]">
            <div class="glass-card rounded-3xl max-w-xl w-full p-7 sm:p-9 space-y-5">
              <div class="flex items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <p class="text-[11px] font-bold text-teal-600">خدمة التحقق الإلكتروني الرسمي</p>
                  <h1 class="text-lg sm:text-xl font-extrabold text-slate-900">وثيقة موثقة ومطابقة للسجل</h1>
                </div>
                <div class="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <i data-lucide="badge-check" class="w-7 h-7"></i>
                </div>
              </div>
              <div class="grid grid-cols-2 gap-3 text-xs">
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div class="text-slate-500 mb-0.5">رقم الكتاب</div>
                  <div class="font-mono font-extrabold text-slate-900">${escapeHtml(letter.bookNo || '-')}</div>
                </div>
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div class="text-slate-500 mb-0.5">تاريخ الكتاب</div>
                  <div class="font-bold text-slate-900">${escapeHtml(letter.bookDate || '-')}</div>
                </div>
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div class="text-slate-500 mb-0.5">نوع المراسلة</div>
                  <div class="font-bold text-slate-900">${dirLabel}</div>
                </div>
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div class="text-slate-500 mb-0.5">الحالة الحالية</div>
                  <div>${statusBadge(letter)}</div>
                </div>
              </div>
              <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-sm">
                <div><span class="text-slate-500 text-xs">الموضوع:</span> <strong class="text-slate-900">${escapeHtml(letter.subject || '-')}</strong></div>
                <div class="text-xs text-slate-600">الجهة المرسلة: <strong>${escapeHtml(letter.fromName || '-')}</strong></div>
                <div class="text-xs text-slate-600">الجهة المستلمة: <strong>${escapeHtml(letter.toName || '-')}</strong></div>
              </div>
              <p class="text-[11px] text-slate-500 text-center">لا يعرض هذا الرابط أي مرفقات داخلية أو ملاحظات سرية حفاظاً على خصوصية المراسلات.</p>
              <div class="flex flex-wrap gap-2">
                <button type="button" onclick="window.print()" class="flex-1 py-2.5 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold">طباعة إشعار التحقق</button>
                <button type="button" onclick="exitQrVerifyView()" class="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">العودة للبوابة</button>
              </div>
            </div>
          </div>`;
      }
      if (window.lucide) lucide.createIcons();
    }

    // Register PWA Service Worker on HTTPS hosts (GitHub Pages / Netlify) and localhost
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }


    // =========================================================================
    // V6.2: In-App QR Camera Scanner (Live Camera + Image Upload + Manual Check)
    // =========================================================================
    let _activeHtml5Qr = null;

    function extractQrVerifyCode(decodedText) {
      const raw = String(decodedText || '').trim();
      if (!raw) return '';
      try {
        if (/^https?:\/\//i.test(raw)) {
          const u = new URL(raw);
          const v = u.searchParams.get('verify');
          if (v) return v.trim();
        }
      } catch (e) {}
      const m = raw.match(/[?&]verify=([^&#]+)/i);
      if (m && m[1]) {
        try { return decodeURIComponent(m[1]).trim(); } catch (e) { return m[1].trim(); }
      }
      return raw;
    }

    async function stopQrScanner() {
      if (_activeHtml5Qr) {
        const inst = _activeHtml5Qr;
        _activeHtml5Qr = null;
        try { await inst.stop(); } catch (e) {}
        try { await inst.clear(); } catch (e) {}
      }
    }

    function _handleQrVerifySuccess(rawText) {
      if (typeof window.handleAttendanceQrText === 'function' && window.handleAttendanceQrText(rawText)) {
        stopQrScanner().finally(() => closeModal());
        return;
      }
      const code = extractQrVerifyCode(rawText);
      if (!code) {
        showToast('تعذر قراءة رقم الكتاب من الكود', 'error');
        return;
      }
      stopQrScanner().finally(() => {
        closeModal();
        window.__activeQrVerifyCode = code;
        renderQrVerifyView(code);
        showToast('تم مسح الكود وعرض حالة الكتاب');
      });
    }

    async function startLiveQrCamera() {
      const statusEl = document.getElementById('qr-cam-status');
      const readerEl = document.getElementById('qr-reader-box');
      if (!readerEl) return;
      if (!window.Html5Qrcode) {
        if (statusEl) {
          statusEl.textContent = 'مكتبة الكاميرا لم تتحمل بعد — تحقق من اتصال الإنترنت أو استخدم رفع الصورة / الإدخال اليدوي.';
          statusEl.className = 'text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-2.5';
        }
        return;
      }
      await stopQrScanner();
      if (statusEl) {
        statusEl.textContent = 'جاري تشغيل الكاميرا الخلفية... وجّه الكاميرا نحو رمز QR.';
        statusEl.className = 'text-xs font-bold text-teal-700 bg-teal-50 border border-teal-200 rounded-xl p-2.5';
      }
      try {
        _activeHtml5Qr = new Html5Qrcode('qr-reader-box');
        await _activeHtml5Qr.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (decodedText) => _handleQrVerifySuccess(decodedText),
          () => {}
        );
      } catch (err) {
        _activeHtml5Qr = null;
        if (statusEl) {
          statusEl.textContent = 'تعذر فتح الكاميرا (تأكد من منح الإذن أو وجود كاميرا). يمكنك رفع صورة الكود أو إدخال رقم الكتاب يدوياً أدناه.';
          statusEl.className = 'text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-2.5';
        }
      }
    }

    function openQrScannerModal() {
      openModal('كاميرا التحقق من الكتب الرسمية (QR)', `
        <div class="space-y-4">
          <div id="qr-cam-status" class="text-xs font-bold text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-2.5">
            اضغط تشغيل الكاميرا أو ارفع صورة كود QR للتحقق الفوري من صحة الكتاب.
          </div>
          <div id="qr-reader-box" class="w-full rounded-2xl overflow-hidden bg-slate-900 min-h-[220px] flex items-center justify-center border border-slate-200"></div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button type="button" onclick="startLiveQrCamera()" class="py-2.5 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center justify-center gap-1.5">
              <i data-lucide="camera" class="w-4 h-4"></i><span>تشغيل الكاميرا</span>
            </button>
            <label class="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer">
              <i data-lucide="image-up" class="w-4 h-4"></i><span>رفع صورة QR</span>
              <input id="qr-file-input" type="file" accept="image/*" class="hidden" />
            </label>
          </div>
          <div class="border-t border-slate-200 pt-3">
            <label class="block text-xs font-bold text-slate-700 mb-1.5">أو التحقق يدوياً برقم الكتاب:</label>
            <form id="qr-manual-form" class="flex gap-2">
              <input id="qr-manual-input" type="text" placeholder="مثال: 105 أو 124/2026" class="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600" />
              <button type="submit" class="px-4 py-2 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold">تحقق</button>
            </form>
          </div>
        </div>
      `);
      if (window.lucide) lucide.createIcons();

      // Auto-start camera cleanly if available
      startLiveQrCamera();

      // Upload image fallback
      const fileInput = document.getElementById('qr-file-input');
      if (fileInput) {
        fileInput.addEventListener('change', async e => {
          const f = e.target.files && e.target.files[0];
          if (!f) return;
          if (!window.Html5Qrcode) {
            showToast('مكتبة قراءة QR غير متاحة حالياً', 'error');
            return;
          }
          await stopQrScanner();
          try {
            const tempQr = new Html5Qrcode('qr-reader-box');
            const decoded = await tempQr.scanFile(f, true);
            _handleQrVerifySuccess(decoded);
          } catch (err) {
            showToast('لم يتم العثور على رمز QR واضح داخل الصورة', 'error');
          }
        });
      }

      // Manual verify form
      const mForm = document.getElementById('qr-manual-form');
      if (mForm) {
        mForm.addEventListener('submit', e => {
          e.preventDefault();
          const val = (document.getElementById('qr-manual-input')?.value || '').trim();
          if (!val) return;
          _handleQrVerifySuccess(val);
        });
      }
    }

    // Ensure closing the modal always releases the webcam
    const _origCloseModalForQr = closeModal;
    closeModal = function() {
      stopQrScanner();
      return _origCloseModalForQr.apply(this, arguments);
    };


    // =========================================================================
    // V7.0: Complete Governance Expansion Suite (11 Features)
    // =========================================================================
    window.__archiveYearFilter = 'all';

    function setArchiveYearFilter(yr) {
      window.__archiveYearFilter = yr || 'all';
      incomingPage = 1;
      renderIncomingView(document.getElementById('main-content'));
      if (window.lucide) lucide.createIcons();
    }

    // --- Feature 1: Circular Read Receipts («قُرئ / تم الاطلاع») ---
    function acknowledgeCircular(id) {
      const c = (state.circulars || []).find(x => x.id === id);
      if (!c) return;
      if (!Array.isArray(c.readBy)) c.readBy = [];
      const key = currentUser.entityId || currentUser.name;
      if (!c.readBy.includes(key)) c.readBy.push(key);
      if (!c.readBy.includes(currentUser.name)) c.readBy.push(currentUser.name);
      addAudit('تأكيد اطلاع على تعميم', `أكدت ${currentUser.name} الاطلاع على التعميم: ${c.title}`);
      saveState();
      renderCurrentTab();
      showToast('تم تسجيل تأكيد الاطلاع بنجاح');
    }

    function openCircularReceiptsModal(id) {
      const c = (state.circulars || []).find(x => x.id === id);
      if (!c) return;
      const activeSch = (state.schools || []).filter(s => s.active !== false);
      const rb = Array.isArray(c.readBy) ? c.readBy : [];
      const readList = activeSch.filter(s => rb.includes(s.id) || rb.includes(s.name));
      const unreadList = activeSch.filter(s => !rb.includes(s.id) && !rb.includes(s.name));
      window.__lastUnreadCircularSchools = { title: c.title, unread: unreadList };

      openModal(`حالة الاطلاع على التعميم: ${escapeHtml(c.title)}`, `
        <div class="space-y-4">
          <div class="grid grid-cols-3 gap-2 text-center text-xs">
            <div class="p-3 rounded-xl bg-slate-50 border border-slate-200"><div class="text-slate-500">الإجمالي</div><div class="text-lg font-extrabold">${activeSch.length}</div></div>
            <div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200"><div class="text-emerald-700">اطّلعت</div><div class="text-lg font-extrabold text-emerald-700">${readList.length}</div></div>
            <div class="p-3 rounded-xl bg-rose-50 border border-rose-200"><div class="text-rose-700">لم تطّلع</div><div class="text-lg font-extrabold text-rose-700">${unreadList.length}</div></div>
          </div>
          ${unreadList.length > 0 ? `
            <div class="flex justify-end">
              <button type="button" onclick="exportUnreadCircularCSV()" class="px-3 py-1.5 rounded-lg bg-[#0f2942] text-white text-[11px] font-bold">تصدير كشف المتأخرين (CSV)</button>
            </div>
            <div class="max-h-60 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
              ${unreadList.map(s => `
                <div class="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div class="font-bold text-slate-900">${escapeHtml(s.name)}</div>
                    <div class="text-[10px] text-slate-400">${escapeHtml(s.phone || 'بدون هاتف مسجّل')}</div>
                  </div>
                  <button type="button" onclick="sendCircularWhatsApp('${escapeHtml(s.name)}','${escapeHtml(s.phone || '')}','${escapeHtml(c.title)}')" class="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[10px] font-bold">تذكير واتساب</button>
                </div>
              `).join('')}
            </div>
          ` : `<div class="p-4 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold text-center">ممتاز! جميع المدارس الفعّالة اطّلعت على هذا التعميم.</div>`}
        </div>
      `);
    }

    function exportUnreadCircularCSV() {
      const info = window.__lastUnreadCircularSchools;
      if (!info) return;
      exportCSV('المدارس_غير_المطلعة.csv', ['اسم المدرسة', 'المرحلة', 'المدير', 'رقم الهاتف'], info.unread.map(s => [s.name, s.stage || '', s.principal || '', s.phone || '']));
    }

    function sendCircularWhatsApp(schoolName, phone, title) {
      const cleanPhone = String(phone || '').replace(/[^0-9]/g, '');
      const normalized = cleanPhone.startsWith('0') ? ('964' + cleanPhone.slice(1)) : cleanPhone;
      const msg = `تحية طيبة إدارة ${schoolName}،\nنرجو التفضل بالاطلاع وتأكيد قراءة التعميم الرسمي: «${title}» عبر بوابة قسم تربية الحجاج الإلكترونية.`;
      const url = normalized ? `https://wa.me/${normalized}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;
      window.open(url, '_blank', 'noopener');
    }

    // --- Feature 2: Smart OCR Text Extraction Helper ---
    function openOcrHelperModal() {
      openModal('استخراج ذكي لبيانات الكتاب (OCR)', `
        <div class="space-y-4">
          <p class="text-xs text-slate-600 leading-6">الصق نص الكتاب (أو نصاً منسوخاً من صورة) ليستخرج النظام <strong>رقم الكتاب</strong> و<strong>تاريخه</strong> تلقائياً، أو ارفع صورة واضحة للتجربة عبر محرك القراءة الضوئية.</p>
          <textarea id="ocr-raw-text" rows="4" placeholder="مثال: العدد: 145/2026  التاريخ: 2026-12-24  الموضوع: مباشـرة..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600"></textarea>
          <div class="flex flex-wrap gap-2">
            <button type="button" onclick="parseOcrFields()" class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold">استخراج الحقول تلقائياً</button>
          </div>
          <div id="ocr-result-box" class="hidden p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5"></div>
        </div>
      `);
    }

    function parseOcrFields() {
      const txt = (document.getElementById('ocr-raw-text')?.value || '').trim();
      const box = document.getElementById('ocr-result-box');
      if (!box) return;
      const numMatch = txt.match(/(?:العدد|رقم\s*الكتاب|رقم)[:\s-]*([0-9]{1,6}(?:\/[0-9]{2,4})?)/i);
      const dateMatch = txt.match(/([0-9]{4}[\/-][0-9]{1,2}[\/-][0-9]{1,2}|[0-9]{1,2}[\/-][0-9]{1,2}[\/-][0-9]{4})/);
      const subjMatch = txt.match(/(?:الموضوع|م)[:\s\/-]+([^\n]{3,80})/i);
      box.innerHTML = `
        <div class="font-bold text-slate-900">البيانات المستخرجة:</div>
        <div>رقم الكتاب: <strong class="font-mono text-teal-700">${escapeHtml(numMatch ? numMatch[1] : 'غير واضح')}</strong></div>
        <div>التاريخ: <strong class="font-mono text-teal-700">${escapeHtml(dateMatch ? dateMatch[1] : 'غير واضح')}</strong></div>
        <div>الموضوع المقترح: <strong class="text-slate-800">${escapeHtml(subjMatch ? subjMatch[1].trim() : 'غير واضح')}</strong></div>
      `;
      box.classList.remove('hidden');
    }

    // --- Feature 3: 360° School Profile Modal ---
    function openSchoolProfileModal(schoolId) {
      const s = (state.schools || []).find(x => x.id === schoolId);
      if (!s) return;
      const letters = (state.letters || []).filter(l => l.fromEntityId === s.id || l.toEntityId === s.id || l.fromName === s.name || l.toName === s.name);
      const overdue = letters.filter(isOverdue);
      const unreadCir = (state.circulars || []).filter(c => !((c.readBy || []).includes(s.id) || (c.readBy || []).includes(s.name)));
      const visits = ((state.settings && state.settings.supervisorVisits) || []).filter(v => v.schoolId === s.id || v.schoolName === s.name);
      openModal(`سجل المدرسة الموحّد (360°): ${escapeHtml(s.name)}`, `
        <div id="print-area" class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <h4 class="text-base font-extrabold text-slate-900">${escapeHtml(s.name)}</h4>
              <p class="text-xs text-slate-500">المرحلة: ${escapeHtml(s.stage || '-')} • المدير: ${escapeHtml(s.principal || '-')} • الهاتف: ${escapeHtml(s.phone || '-')}</p>
            </div>
            <span class="px-2.5 py-1 rounded-full text-[11px] font-bold ${overdue.length > 0 ? 'bg-rose-100 text-rose-700' : (unreadCir.length > 0 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700')}">${overdue.length > 0 ? 'بحاجة متابعة عاجلة' : (unreadCir.length > 0 ? 'قيد المتابعة' : 'ملتزمة')}</span>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
            <div class="p-3 rounded-xl bg-slate-50 border border-slate-200"><div class="text-slate-500">إجمالي الكتب</div><div class="text-lg font-extrabold">${letters.length}</div></div>
            <div class="p-3 rounded-xl bg-rose-50 border border-rose-200"><div class="text-rose-700">كتب متأخرة</div><div class="text-lg font-extrabold text-rose-700">${overdue.length}</div></div>
            <div class="p-3 rounded-xl bg-amber-50 border border-amber-200"><div class="text-amber-800">تعميمات غير مقروءة</div><div class="text-lg font-extrabold text-amber-800">${unreadCir.length}</div></div>
            <div class="p-3 rounded-xl bg-teal-50 border border-teal-200"><div class="text-teal-700">زيارات مشرفين</div><div class="text-lg font-extrabold text-teal-700">${visits.length}</div></div>
          </div>
          <div>
            <h5 class="text-xs font-extrabold text-slate-700 mb-2">آخر الكتب المرتبطة بالمدرسة</h5>
            <div class="max-h-48 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl text-xs">
              ${letters.length === 0 ? '<p class="p-4 text-center text-slate-400">لا توجد كتب مسجلة لهذه المدرسة بعد.</p>' : letters.slice(0, 8).map(l => `
                <div class="px-3 py-2 flex items-center justify-between gap-2">
                  <div class="truncate"><strong>${escapeHtml(l.bookNo)}</strong> — ${escapeHtml(l.subject)}</div>
                  ${statusBadge(l)}
                </div>`).join('')}
            </div>
          </div>
          <div class="no-print flex flex-wrap gap-2 pt-2 border-t border-slate-100">
            <button type="button" onclick="window.print()" class="px-4 py-2 rounded-xl bg-[#0f2942] text-white text-xs font-bold">طباعة تقرير المدرسة</button>
            <button type="button" onclick="openIssueLetterModal('${s.id}')" class="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold">إصدار كتاب مباشر</button>
          </div>
        </div>
      `);
    }

    // --- Feature 4: WhatsApp Overdue Reminder ---
    function openWhatsAppReminder(letterId) {
      const l = (state.letters || []).find(x => x.id === letterId);
      if (!l) return;
      const sch = (state.schools || []).find(s => s.id === l.fromEntityId || s.id === l.toEntityId || s.name === l.toName || s.name === l.fromName);
      const rawPhone = String((sch && sch.phone) || '').replace(/[^0-9]/g, '');
      const phone = rawPhone.startsWith('0') ? ('964' + rawPhone.slice(1)) : rawPhone;
      const msg = `تحية طيبة،\nتذكير رسمي من قسم تربية الحجاج بخصوص الكتاب المرقم (${l.bookNo}) والمؤرخ (${l.bookDate})\nالموضوع: ${l.subject}\nيرجى استكمال الإجراء بأقرب وقت لتجاوز المهلة المحددة (${l.dueDate || '-'}).`;
      const url = phone ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;
      window.open(url, '_blank', 'noopener');
    }

    // --- Feature 5: Monthly Official PDF Performance Report ---
    function openMonthlyReportModal() {
      const incoming = (state.letters || []).filter(l => l.direction === 'incoming');
      const outgoing = (state.letters || []).filter(l => l.direction === 'outgoing');
      const done = incoming.filter(l => ['completed_by_division', 'original_received', 'archived'].includes(l.status));
      const overdue = incoming.filter(isOverdue);
      const rate = incoming.length > 0 ? Math.round((done.length / incoming.length) * 100) : 100;
      const divRows = (state.divisions || []).map(d => {
        const assigned = incoming.filter(l => l.toEntityId === d.id);
        const dDone = assigned.filter(l => ['completed_by_division', 'original_received', 'archived'].includes(l.status)).length;
        const dOver = assigned.filter(isOverdue).length;
        const dRate = assigned.length > 0 ? Math.round((dDone / assigned.length) * 100) : 100;
        return { name: d.name, total: assigned.length, done: dDone, over: dOver, rate: dRate };
      });
      const rptCode = 'RPT-' + todayDateStr().replace(/-/g, '');
      openModal('تقرير الأداء الشهري الرسمي (جاهز للطباعة / PDF)', `
        <div id="print-area" class="official-letter rounded-2xl p-6 space-y-5">
          <div class="flex items-center justify-between gap-3 border-b-2 border-[#0f2942] pb-4">
            <div>
              <p class="text-[11px] font-bold text-teal-700">${escapeHtml(state.settings.ministryLine)}</p>
              <h3 class="text-lg font-extrabold text-slate-900">${escapeHtml(state.settings.departmentName)}</h3>
              <p class="text-xs text-slate-500 mt-0.5">تقرير الأداء الإداري والالتزام بالمهل • تاريخ الإصدار: ${todayDateStr()}</p>
            </div>
            <div id="monthly-rpt-qr" class="shrink-0"></div>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
            <div class="p-3 rounded-xl bg-slate-50 border border-slate-200"><div class="text-slate-500">الوارد</div><div class="text-xl font-extrabold text-slate-900">${incoming.length}</div></div>
            <div class="p-3 rounded-xl bg-sky-50 border border-sky-200"><div class="text-sky-700">الصادر</div><div class="text-xl font-extrabold text-sky-700">${outgoing.length}</div></div>
            <div class="p-3 rounded-xl bg-rose-50 border border-rose-200"><div class="text-rose-700">المتأخر</div><div class="text-xl font-extrabold text-rose-700">${overdue.length}</div></div>
            <div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200"><div class="text-emerald-700">نسبة الإنجاز</div><div class="text-xl font-extrabold text-emerald-700">${rate}%</div></div>
          </div>
          <table class="w-full text-right text-xs border border-slate-200">
            <thead class="bg-slate-50 border-b border-slate-200">
              <tr><th class="px-3 py-2 font-bold">الشعبة / الوحدة</th><th class="px-3 py-2 font-bold">المحال</th><th class="px-3 py-2 font-bold">المنجز</th><th class="px-3 py-2 font-bold">المتأخر</th><th class="px-3 py-2 font-bold">الإنجاز</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${divRows.length === 0 ? '<tr><td colspan="5" class="p-3 text-center text-slate-400">لا توجد شعب مسجلة.</td></tr>' : divRows.map(r => `<tr><td class="px-3 py-2 font-bold">${escapeHtml(r.name)}</td><td class="px-3 py-2">${r.total}</td><td class="px-3 py-2 text-emerald-700 font-bold">${r.done}</td><td class="px-3 py-2 text-rose-600 font-bold">${r.over}</td><td class="px-3 py-2 font-extrabold">${r.rate}%</td></tr>`).join('')}
            </tbody>
          </table>
          <div class="flex items-center justify-between pt-4 border-t border-slate-200 text-xs">
            <span class="text-slate-500">رمز التقرير: <strong class="font-mono">${rptCode}</strong></span>
            <span class="font-extrabold text-[#0f2942]">توقيع مدير القسم: ${escapeHtml(state.settings.managerName || 'مدير القسم')}</span>
          </div>
          <div class="no-print flex justify-end gap-2 pt-2">
            <button type="button" onclick="window.print()" class="px-5 py-2.5 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold">طباعة / حفظ كـ PDF</button>
          </div>
        </div>
      `);
      setTimeout(() => renderQR('monthly-rpt-qr', rptCode), 100);
    }

    // --- Feature 6: Electronic Seal / Signature PIN Verification ---
    function openSetSealPinModal() {
      openModal('إعداد رمز PIN للتوقيع والختم الإلكتروني', `
        <form id="seal-pin-form" class="space-y-4">
          <p class="text-xs text-slate-600 leading-6">رمز PIN خاص بمدير القسم لتوقيع الكتب الرسمية إلكترونياً داخل النظام (يُحفظ مشفّراً بخوارزمية SHA-256).</p>
          <input id="seal-pin-input" type="password" minlength="4" maxlength="12" required placeholder="أدخل رمز PIN من 4 إلى 12 خانة" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm outline-none" />
          <button type="submit" class="w-full py-2.5 rounded-xl bg-[#0f2942] text-white text-xs font-bold">حفظ رمز التوقيع الإلكتروني</button>
        </form>
      `);
      document.getElementById('seal-pin-form').addEventListener('submit', async e => {
        e.preventDefault();
        const pin = document.getElementById('seal-pin-input').value.trim();
        state.settings.sealPinHash = await hashPassword(pin);
        addAudit('إعداد ختم إلكتروني', 'تم تحديث رمز PIN للتوقيع والختم الإلكتروني');
        saveState();
        closeModal();
        showToast('تم حفظ رمز التوقيع الإلكتروني بنجاح');
      });
    }

    // --- Feature 7: Smart Administrative Orders Generator («الأمر الإداري الذكي») ---
    const V7_SMART_TEMPLATES = [
      { id: 'start', title: 'أمر إداري بالمباشرة', subject: 'أمر إداري بالمباشرة بالدوام', body: (d) => `إشارةً إلى موافقة المديرية العامة للتربية، تقرر مباشرة الموظف/ة (${d.emp}) في (${d.place}) اعتباراً من تاريخ (${d.date}) وذلك لعدم وجود مانع قانوني أو إداري.\nيرجى اتخاذ ما يلزم وإعلامنا.` },
      { id: 'detach', title: 'أمر إداري بالانفكاك', subject: 'أمر إداري بالانفكاك', body: (d) => `استناداً إلى الأمر الإداري المرقم (${d.ref || '—'})، تقرر انفكاك الموظف/ة (${d.emp}) من (${d.place}) اعتباراً من تاريخ (${d.date}) وإحالته للجهة المعنية أصولياً.` },
      { id: 'service', title: 'تأييد استمرار بالخدمة', subject: 'تأييد استمرار بالخدمة', body: (d) => `نؤيد لكم أن الموظف/ة (${d.emp}) هو أحد منتسبي (${d.place}) ومستمر بالدوام الرسمي لغاية تاريخ (${d.date})، وقد أُعطي هذا التأييد بناءً على طلبه لتقديمه إلى (${d.ref || 'الجهة المعنية'}).` },
      { id: 'leave', title: 'منح إجازة اعتيادية', subject: 'منح إجازة اعتيادية', body: (d) => `نوافق على منح الموظف/ة (${d.emp}) من (${d.place}) إجازة اعتيادية براتب تام لمدة (${d.ref || '—'}) يوم اعتباراً من تاريخ (${d.date})، مع تأمين البديل أصولياً.` },
      { id: 'transfer', title: 'أمر إداري بالنقل', subject: 'أمر إداري بالنقل / التنسيب', body: (d) => `لمقتضيات مصلحة العمل واستناداً إلى الصلاحيات المخوّلة لنا، تقرر نقل الموظف/ة (${d.emp}) إلى (${d.place}) اعتباراً من تاريخ (${d.date}) مع تصفية الذمة أصولياً.` },
      { id: 'committee', title: 'تشكيل لجنة إدارية', subject: 'أمر إداري بتشكيل لجنة', body: (d) => `تقرر تشكيل لجنة في (${d.place}) برئاسة (${d.emp}) ومهمتها (${d.ref || 'تنفيذ المهام الموكلة'}) على أن تنجز أعمالها وترفع محضرها خلال المدة المقررة اعتباراً من (${d.date}).` }
    ];

    function getAllSmartTemplates() {
      const customs = Array.isArray(state.settings.customSmartTemplates) ? state.settings.customSmartTemplates : [];
      const mapped = customs.map(c => ({
        id: c.id,
        title: c.title,
        subject: c.subject,
        isCustom: true,
        rawBody: c.body || '',
        body: (d) => String(c.body || '')
          .replace(/\{emp\}/g, d.emp)
          .replace(/\{place\}/g, d.place)
          .replace(/\{date\}/g, d.date)
          .replace(/\{ref\}/g, d.ref || '—')
      }));
      return [...V7_SMART_TEMPLATES, ...mapped];
    }

    function insertPlaceholderIntoSoTpl(tag) {
      const ta = document.getElementById('cs-body');
      if (!ta) return;
      const start = ta.selectionStart || 0;
      const end = ta.selectionEnd || 0;
      ta.value = ta.value.slice(0, start) + tag + ta.value.slice(end);
      ta.focus();
      ta.selectionStart = ta.selectionEnd = start + tag.length;
    }

    function openSmartTemplateModal(editId = '') {
      if (!Array.isArray(state.settings.customSmartTemplates)) state.settings.customSmartTemplates = [];
      const existing = editId ? state.settings.customSmartTemplates.find(x => x.id === editId) : null;
      openModal(existing ? 'تعديل قالب أمر إداري' : 'إضافة قالب أمر إداري جديد', `
        <form id="custom-so-tpl-form" class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">اسم القالب (يظهر في القائمة)</label>
            <input id="cs-title" type="text" required value="${escapeHtml(existing ? existing.title : '')}" placeholder="مثال: أمر إداري بالتكليف" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">موضوع الكتاب (يظهر بعد م/)</label>
            <input id="cs-subject" type="text" required value="${escapeHtml(existing ? existing.subject : '')}" placeholder="مثال: أمر إداري بالتكليف بالمهام" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600" />
          </div>
          <div>
            <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label class="text-xs font-bold text-slate-700">نص صيغة الكتاب الرسمي</label>
              <div class="flex flex-wrap gap-1 text-[10px] font-bold">
                <button type="button" onclick="insertPlaceholderIntoSoTpl('{emp}')" class="px-2 py-0.5 rounded bg-teal-50 border border-teal-200 text-teal-800 hover:bg-teal-100">+ اسم الموظف</button>
                <button type="button" onclick="insertPlaceholderIntoSoTpl('{place}')" class="px-2 py-0.5 rounded bg-teal-50 border border-teal-200 text-teal-800 hover:bg-teal-100">+ المدرسة/الشعبة</button>
                <button type="button" onclick="insertPlaceholderIntoSoTpl('{date}')" class="px-2 py-0.5 rounded bg-teal-50 border border-teal-200 text-teal-800 hover:bg-teal-100">+ التاريخ</button>
                <button type="button" onclick="insertPlaceholderIntoSoTpl('{ref}')" class="px-2 py-0.5 rounded bg-teal-50 border border-teal-200 text-teal-800 hover:bg-teal-100">+ تفاصيل إضافية</button>
              </div>
            </div>
            <textarea id="cs-body" rows="5" required placeholder="اكتب الصيغة الرسمية واستخدم الأزرار أعلاه لإدراج اسم الموظف أو المدرسة أو التاريخ تلقائياً..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm leading-7 outline-none focus:border-teal-600">${escapeHtml(existing ? existing.body : '')}</textarea>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold">إلغاء</button>
            <button type="submit" class="px-5 py-2 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-bold">${existing ? 'حفظ تعديلات القالب' : 'حفظ القالب الجديد'}</button>
          </div>
        </form>
      `);
      document.getElementById('custom-so-tpl-form').addEventListener('submit', e => {
        e.preventDefault();
        const title = document.getElementById('cs-title').value.trim();
        const subject = document.getElementById('cs-subject').value.trim();
        const body = document.getElementById('cs-body').value.trim();
        if (existing) {
          existing.title = title;
          existing.subject = subject;
          existing.body = body;
          addAudit('تعديل قالب أمر إداري', title);
        } else {
          state.settings.customSmartTemplates.push({
            id: 'cs_' + Date.now(),
            title,
            subject,
            body
          });
          addAudit('إضافة قالب أمر إداري', title);
        }
        saveState();
        closeModal();
        showToast(existing ? 'تم تعديل القالب بنجاح' : 'تمت إضافة القالب الجديد بنجاح');
        renderSmartOrdersView(document.getElementById('main-content'));
      });
    }

    function deleteCustomSmartTemplate(tplId, _confirmed = false) {
      if (!Array.isArray(state.settings.customSmartTemplates)) return;
      const target = state.settings.customSmartTemplates.find(x => x.id === tplId);
      if (!target) return;
      if (typeof appConfirm === 'function' && !_confirmed) { appConfirm(`هل تريد حذف القالب «${target.title}»؟`, () => deleteCustomSmartTemplate(tplId, true), 'حذف قالب'); return; }
      state.settings.customSmartTemplates = state.settings.customSmartTemplates.filter(x => x.id !== tplId);
      addAudit('حذف قالب أمر إداري', target.title);
      saveState();
      showToast('تم حذف القالب');
      renderSmartOrdersView(document.getElementById('main-content'));
    }

    function applyMediumKashida(text) {
      if (!text) return '';
      const canConnect = 'بتثجحخسشصضطظعغفقكلمنهيئ';
      const arabicLetter = /[\u0621-\u064A]/;
      const lamAlefNext = 'اأإآ';
      return String(text).split(/(\s+)/).map(token => {
        if (/^\s+$/.test(token)) return token;
        const lettersOnly = token.replace(/[^\u0621-\u064A]/g, '');
        if (lettersOnly.length < 4) return token;
        const chars = Array.from(token);
        const candidates = [];
        for (let i = 0; i < chars.length - 1; i++) {
          const cur = chars[i];
          const nxt = chars[i + 1];
          if (!canConnect.includes(cur)) continue;
          if (!arabicLetter.test(nxt)) continue;
          if (cur === 'ل' && lamAlefNext.includes(nxt)) continue;
          if (cur === 'ـ' || nxt === 'ـ') continue;
          candidates.push(i);
        }
        if (candidates.length === 0) return token;
        // Choose middle connecting position for balanced medium kashida (1 tatweel per eligible word)
        const pick = candidates[Math.floor(candidates.length / 2)];
        chars.splice(pick + 1, 0, 'ـ');
        return chars.join('');
      }).join('');
    }

    function formatSlashDate(isoStr) {
      if (!isoStr) return '';
      const parts = String(isoStr).split('-');
      if (parts.length === 3) return `${parts[0]}/${parts[1]}/${parts[2]}`;
      return isoStr;
    }

    function buildOfficialNamesTableHtml(namesText) {
      const rows = String(namesText || '').split('\n').map(x => x.trim()).filter(Boolean);
      if (rows.length === 0) return '';
      return `
        <table class="names-tbl" style="width:100%;border-collapse:collapse;margin-top:14px;font-size:12.5px;border:1px solid #000;">
          <thead>
            <tr style="background:#f1f5f9;">
              <th style="border:1px solid #000;padding:5px 8px;width:42px;text-align:center;">ت</th>
              <th style="border:1px solid #000;padding:5px 8px;text-align:right;">الاسم</th>
              <th style="border:1px solid #000;padding:5px 8px;text-align:right;">الصفة / المدرسة / الملاحظة</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((r, i) => {
              const parts = r.split(/[-–|—]/);
              const name = (parts[0] || '').trim();
              const role = parts.slice(1).join(' - ').trim();
              return `<tr>
                <td style="border:1px solid #000;padding:4px 8px;text-align:center;">${i + 1}</td>
                <td style="border:1px solid #000;padding:4px 8px;font-weight:700;">${escapeHtml(name)}</td>
                <td style="border:1px solid #000;padding:4px 8px;">${escapeHtml(role)}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      `;
    }

    function openOfficialA4PrintWindow(innerHtml, titleText = 'أمر إداري - قسم تربية الحجاج') {
      const win = window.open('', '_blank', 'width=900,height=1100');
      if (!win) { window.print(); return; }
      const baseHref = window.location.href.replace(/[^/]*$/, '');
      win.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><base href="${baseHref}"><title>${escapeHtml(titleText)}</title>
        <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@600;700;800&display=swap" rel="stylesheet">
        <style>
          @page { size: A4; margin: 14mm; }
          body { font-family: 'Cairo', Arial, sans-serif; margin: 0; padding: 0; background: #fff; color: #000; direction: rtl; }
          .paper { position: relative; width: 100%; min-height: 265mm; display: flex; flex-direction: column; justify-content: space-between; }
          .wm { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 0; }
          .wm img { width: 340px; height: 340px; object-fit: contain; opacity: 0.14; }
          .layer { position: relative; z-index: 1; }
          .hdr { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 16px; padding-bottom: 10px; }
          .hdr-col { font-size: 12px; font-weight: 800; line-height: 1.9; }
          .hdr-right { justify-self: start; text-align: center; min-width: 140px; }
          .hdr-center { justify-self: center; display: flex; align-items: center; justify-content: center; }
          .hdr-left { justify-self: end; text-align: right; white-space: nowrap; }
          .hdr-meta { display: flex; gap: 6px; align-items: baseline; }
          .hdr-meta-lbl { display: inline-block; min-width: 46px; }
          .diamond-rule { display: flex; align-items: center; margin: 4px 0 18px; }
          .diamond-rule span:nth-child(2) { flex: 1; border-top: 2px solid #000; margin: 0 2px; }
          .recipient { font-size: 15px; font-weight: 800; margin-bottom: 18px; }
          .subj { text-align: center; font-size: 16px; font-weight: 800; text-decoration: underline; text-underline-offset: 5px; margin: 10px 0 18px; }
          .greet { font-size: 15px; font-weight: 700; margin-bottom: 12px; }
          .body-txt { font-size: 15px; font-weight: 600; line-height: 2.2; white-space: pre-line; text-align: justify; text-justify: kashida; text-align-last: center; padding: 0 8px; }
          .closing { text-align: center; font-size: 15px; font-weight: 800; margin-top: 36px; }
          .bottom { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; margin-top: 34px; }
          .bottom-right { font-size: 12.5px; line-height: 1.85; }
          .bottom-left { text-align: center; min-width: 190px; font-size: 15px; font-weight: 800; line-height: 1.9; }
          .att-title { font-weight: 800; text-decoration: underline; margin-bottom: 4px; }
          ul.clean-list { margin: 2px 0 0; padding-right: 18px; list-style: disc; font-weight: 700; }
        </style></head><body><div class="paper">${innerHtml.replace(/contenteditable="true"/g, '')}</div></body></html>`);
      win.document.close();
      win.focus();
      setTimeout(() => { win.print(); }, 450);
    }

    function printOfficialSmartOrder() {
      const box = document.getElementById('so-official-paper');
      if (!box) { window.print(); return; }
      openOfficialA4PrintWindow(box.innerHTML, 'أمر إداري - قسم تربية الحجاج');
    }

    function printOfficialLetterById(letterId) {
      const l = (state.letters || []).find(x => x.id === letterId);
      if (!l) return;
      const saved = state.settings.smartOrderDefaults || {};
      const m = l.officialMeta || {};
      const unitVal = m.unit || saved.unit || 'الشعبة الإدارية';
      const signerVal = m.signer || saved.signer || ((state.settings.managerName && state.settings.managerName !== 'مدير القسم') ? state.settings.managerName : 'جمال ناصر حسين');
      const signerTitleVal = m.signerTitle || saved.signerTitle || 'مدير قسم تربية الحجاج';
      const closingVal = m.closing || saved.closing || 'هذا ولكم الامر مع التقدير';
      const showWm = m.showWm !== undefined ? Boolean(m.showWm) : (saved.showWm !== undefined ? Boolean(saved.showWm) : true);
      const showGreet = m.showGreet !== undefined ? Boolean(m.showGreet) : (saved.showGreet !== undefined ? Boolean(saved.showGreet) : true);
      const useKashida = m.useKashida !== undefined ? Boolean(m.useKashida) : (saved.useKashida !== undefined ? Boolean(saved.useKashida) : true);
      const bookDateSlash = formatSlashDate(l.bookDate || todayDateStr());
      const sigDateSlash = formatSlashDate(m.sigDate || l.bookDate || todayDateStr());
      const recLine = m.recipient !== undefined ? m.recipient : '';
      const attLines = String(m.attachments || '').split('\n').map(x => x.trim()).filter(Boolean);
      const ccLines = String(m.cc !== undefined ? m.cc : (saved.cc || 'الأرشيف\nوحدة الأبنية المدرسية')).split('\n').map(x => x.trim()).filter(Boolean);
      const subjText = (l.subject || 'أمر إداري').startsWith('م/') ? l.subject : 'م/ ' + l.subject;
      const bodyText = useKashida ? applyMediumKashida(l.body || '') : (l.body || '');
      const namesHtml = buildOfficialNamesTableHtml(m.namesTable || '');

      const paperHtml = `
        ${showWm ? `<div class="wm"><img src="./saladin_emblem.png" alt="" /></div>` : ''}
        <div class="layer">
          <div class="hdr">
            <div class="hdr-col hdr-right">
              <div>جمهورية العراق</div>
              <div>وزارة التربية</div>
              <img src="./saladin_emblem.png" alt="" style="width:66px;height:66px;object-fit:contain;display:block;margin:4px auto 0;" />
            </div>
            <div class="hdr-col hdr-center">
              <img src="./iraq_eagle.png" alt="" style="width:62px;height:82px;object-fit:contain;" />
            </div>
            <div class="hdr-col hdr-left">
              <div>المديرية العامة لتربية محافظة صلاح الدين</div>
              <div>قسم تربية الحجاج</div>
              <div>${escapeHtml(unitVal)}</div>
              <div class="hdr-meta"><span class="hdr-meta-lbl">العدد:</span><span>${escapeHtml(l.bookNo || '')}</span></div>
              <div class="hdr-meta"><span class="hdr-meta-lbl">التاريخ:</span><span dir="ltr">${escapeHtml(bookDateSlash)}</span></div>
            </div>
          </div>
          <div class="diamond-rule"><span>◆</span><span></span><span>◆</span></div>
          ${recLine ? `<div class="recipient">${escapeHtml(recLine)}</div>` : ''}
          <div class="subj">${escapeHtml(subjText)}</div>
          ${showGreet ? `<div class="greet">تحية طيبة:</div>` : ''}
          <p class="body-txt">${escapeHtml(bodyText)}</p>
          ${namesHtml}
          ${showGreet ? `<div class="closing">${escapeHtml(closingVal)}</div>` : ''}
        </div>
        <div class="layer bottom">
          <div class="bottom-right">
            ${attLines.length > 0 ? `<div><div class="att-title">المرافقات</div><ul class="clean-list">${attLines.map(x => `<li>${escapeHtml(x)}</li>`).join('')}</ul></div>` : ''}
            ${ccLines.length > 0 ? `<div style="margin-top:8px;"><div style="font-weight:800;">صورة عنه إلى:</div><ul class="clean-list">${ccLines.map(x => `<li>${escapeHtml(x)}</li>`).join('')}</ul></div>` : ''}
          </div>
          <div class="bottom-left">
            <div>${escapeHtml(signerVal)}</div>
            <div>${escapeHtml(signerTitleVal)}</div>
            <div dir="ltr">${escapeHtml(sigDateSlash)}</div>
          </div>
        </div>`;
      openOfficialA4PrintWindow(paperHtml, `أمر إداري رقم ${l.bookNo || ''}`);
    }

    function renderSmartOrdersView(container) {
      const allTemplates = getAllSmartTemplates();
      const first = allTemplates[0];
      const saved = state.settings.smartOrderDefaults || {};
      const defaultBookNo = String(state.settings.nextOutgoingNo || 1);
      const defaultDept = state.settings.departmentName || 'قسم تربية الحجاج';
      const defaultManagerName = saved.signer || ((state.settings.managerName && state.settings.managerName !== 'مدير القسم')
        ? state.settings.managerName
        : 'جمال ناصر حسين');
      const defaultManagerTitle = saved.signerTitle || 'مدير قسم تربية الحجاج';
      const defaultUnit = saved.unit || 'الشعبة الإدارية';
      const defaultCC = saved.cc !== undefined ? saved.cc : 'الأرشيف\nوحدة الأبنية المدرسية';
      const defaultClosing = saved.closing || 'هذا ولكم الامر مع التقدير';
      const defaultShowWm = saved.showWm !== undefined ? Boolean(saved.showWm) : true;
      const defaultShowGreet = saved.showGreet !== undefined ? Boolean(saved.showGreet) : true;
      const defaultKashida = saved.useKashida !== undefined ? Boolean(saved.useKashida) : true;

      container.innerHTML = `
        <div class="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div class="xl:col-span-5 glass-card rounded-2xl p-5 space-y-3.5">
            <div class="flex items-center justify-between gap-2">
              <h3 class="text-sm font-extrabold text-slate-900">تعبئة بيانات الأمر الإداري</h3>
              <button type="button" id="so-reset-tpl-btn" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold">إعادة توليد من القالب</button>
            </div>
            <div>
              <div class="flex flex-wrap items-center justify-between gap-2 mb-1">
                <label class="text-xs font-bold text-slate-700">نوع القالب</label>
                <div class="flex items-center gap-1.5 text-[11px] font-bold">
                  <button type="button" onclick="openSmartTemplateModal()" class="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white">+ إضافة أمر جديد</button>
                  <button type="button" id="so-edit-tpl-btn" class="hidden px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800">تعديل</button>
                  <button type="button" id="so-del-tpl-btn" class="hidden px-2 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700">حذف</button>
                </div>
              </div>
              <select id="so-tpl" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none">
                ${allTemplates.map(t => `<option value="${t.id}">${escapeHtml(t.title)}${t.isCustom ? ' ★' : ''}</option>`).join('')}
              </select>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">العدد</label>
                <input id="so-bookno" type="text" value="${escapeHtml(defaultBookNo)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none font-mono" />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">تاريخ الكتاب</label>
                <input id="so-date" type="date" value="${todayDateStr()}" class="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">تاريخ التوقيع</label>
                <input id="so-sig-date" type="date" value="${todayDateStr()}" class="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs outline-none" />
              </div>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">الجهة الموجّه إليها (اختياري — اكتب «إلى» بنفسك إذا أردت)</label>
              <input id="so-recipient" type="text" value="" placeholder="اتركه فارغاً أو اكتب مثلاً: إلى // كافة المدارس..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600" />
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">اسم الموظف / رئيس اللجنة</label>
                <input id="so-emp" type="text" placeholder="الاسم الثلاثي" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600" />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">المدرسة / الشعبة</label>
                <input id="so-place" list="so-places-list" placeholder="اختر أو اكتب..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
                <datalist id="so-places-list">
                  ${(state.schools || []).map(s => `<option value="${escapeHtml(s.name)}">`).join('')}
                  ${(state.divisions || []).map(d => `<option value="${escapeHtml(d.name)}">`).join('')}
                </datalist>
              </div>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">تفاصيل إضافية (رقم كتاب / أيام / مهمة اللجنة)</label>
              <input id="so-ref" type="text" placeholder="اختياري..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
            </div>

            <div class="pt-2 border-t border-slate-200 space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-extrabold text-teal-800">تعديل نص الأمر الإداري بحرية</span>
                <span id="so-custom-badge" class="hidden px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">معدّل يدوياً</span>
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">الموضوع (م/ ...)</label>
                <input id="so-subject-edit" type="text" value="أمر إداري" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600" />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">نص الأمر الإداري</label>
                <textarea id="so-body-edit" rows="4" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm leading-7 outline-none focus:border-teal-600"></textarea>
              </div>
              <details class="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <summary class="text-xs font-bold text-slate-700 cursor-pointer select-none">جدول أسماء / أعضاء لجنة (اختياري)</summary>
                <div class="mt-2 space-y-1.5">
                  <p class="text-[11px] text-slate-500">اكتب كل اسم بسطر جديد بصيغة: <span class="font-bold">الاسم - الصفة/المدرسة</span></p>
                  <textarea id="so-names-table" rows="3" placeholder="أحمد علي محمد - رئيس اللجنة&#10;فهد جمال ناصر - عضو" class="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs outline-none bg-white"></textarea>
                </div>
              </details>
              <details class="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <summary class="text-xs font-bold text-slate-700 cursor-pointer select-none">تعديل الترويسة، المرافقات، صورة عنه، والتوقيع (يُحفظ تلقائياً)</summary>
                <div class="grid grid-cols-1 gap-2.5 mt-3">
                  <div>
                    <label class="block text-[11px] font-bold text-slate-600 mb-1">اسم الوحدة / الشعبة (تحت قسم تربية الحجاج)</label>
                    <input id="so-unit" type="text" value="${escapeHtml(defaultUnit)}" class="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs outline-none bg-white" />
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label class="block text-[11px] font-bold text-slate-600 mb-1">اسم المدير الموقّع</label>
                      <input id="so-signer" type="text" value="${escapeHtml(defaultManagerName)}" class="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs outline-none bg-white" />
                    </div>
                    <div>
                      <label class="block text-[11px] font-bold text-slate-600 mb-1">المنصب تحت الاسم</label>
                      <input id="so-signer-title" type="text" value="${escapeHtml(defaultManagerTitle)}" class="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs outline-none bg-white" />
                    </div>
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label class="block text-[11px] font-bold text-slate-600 mb-1">المرافقات (كل سطر نقطة، اختياري)</label>
                      <textarea id="so-attachments" rows="2" placeholder="جدول" class="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs outline-none bg-white"></textarea>
                    </div>
                    <div>
                      <label class="block text-[11px] font-bold text-slate-600 mb-1">صورة عنه إلى (كل سطر نقطة)</label>
                      <textarea id="so-cc" rows="2" class="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs outline-none bg-white">${escapeHtml(defaultCC)}</textarea>
                    </div>
                  </div>
                  <div>
                    <label class="block text-[11px] font-bold text-slate-600 mb-1">عبارة الخاتمة (قابلة للتعديل)</label>
                    <input id="so-closing-edit" type="text" value="${escapeHtml(defaultClosing)}" class="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs outline-none bg-white" />
                  </div>
                  <label class="flex items-center gap-2 text-[11px] font-bold text-slate-700 cursor-pointer">
                    <input id="so-show-wm" type="checkbox" ${defaultShowWm ? 'checked' : ''} class="rounded border-slate-300" />
                    <span>إظهار العلامة المائية لمديرية تربية صلاح الدين بالخلفية</span>
                  </label>
                  <label class="flex items-center gap-2 text-[11px] font-bold text-slate-700 cursor-pointer">
                    <input id="so-show-greet" type="checkbox" ${defaultShowGreet ? 'checked' : ''} class="rounded border-slate-300" />
                    <span>إظهار عبارة «تحية طيبة:» وعبارة الخاتمة</span>
                  </label>
                  <label class="flex items-center gap-2 text-[11px] font-bold text-slate-700 cursor-pointer">
                    <input id="so-kashida" type="checkbox" ${defaultKashida ? 'checked' : ''} class="rounded border-slate-300" />
                    <span>تنسيق نص الأمر الإداري بـ «كشدة متوسطة»</span>
                  </label>
                </div>
              </details>
            </div>

            <label class="flex items-center gap-2 text-xs font-bold text-teal-800 cursor-pointer">
              <input id="so-seal" type="checkbox" class="rounded border-slate-300" />
              <span>ختم وتوقيع إلكتروني عند الإصدار (يتطلب رمز PIN)</span>
            </label>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button type="button" id="so-issue-btn" class="w-full py-2.5 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-xs font-extrabold">اعتماد وإصدار كصادر رسمي</button>
              <button type="button" onclick="printOfficialSmartOrder()" class="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold">طباعة الأمر الإداري (A4)</button>
            </div>
            <button type="button" onclick="openSetSealPinModal()" class="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold">إعداد / تغيير رمز PIN للختم الإلكتروني</button>
          </div>

          <div class="xl:col-span-7">
            <div class="bg-white rounded-2xl shadow-lg border border-slate-300 p-6 sm:p-8 text-black relative overflow-hidden" style="min-height: 760px;">
              <div id="so-official-paper" class="relative flex flex-col justify-between" style="min-height: 700px;">
                <div id="so-pv-wm" class="wm pointer-events-none flex items-center justify-center" style="position:absolute;inset:0;z-index:0;">
                  <img src="./saladin_emblem.png" alt="" style="width:320px;height:320px;object-fit:contain;opacity:0.14;" />
                </div>

                <div class="layer relative z-10">
                  <div class="hdr grid items-center gap-3 pb-2" style="grid-template-columns:1fr auto 1fr;">
                    <div class="hdr-col hdr-right justify-self-start text-center text-[11px] font-extrabold leading-6 min-w-[115px]">
                      <div>جمهورية العراق</div>
                      <div>وزارة التربية</div>
                      <img src="./saladin_emblem.png" alt="شعار تربية صلاح الدين" class="mx-auto mt-1" style="width:62px;height:62px;object-fit:contain;" />
                    </div>
                    <div class="hdr-col hdr-center justify-self-center flex items-center justify-center px-2">
                      <img src="./iraq_eagle.png" alt="شعار جمهورية العراق" style="width:58px;height:78px;object-fit:contain;" />
                    </div>
                    <div class="hdr-col hdr-left justify-self-end text-right text-[10px] sm:text-[10.5px] font-extrabold leading-6">
                      <div class="whitespace-nowrap">المديرية العامة لتربية محافظة صلاح الدين</div>
                      <div class="whitespace-nowrap">قسم تربية الحجاج</div>
                      <div id="so-pv-unit" class="whitespace-nowrap">${escapeHtml(defaultUnit)}</div>
                      <div class="hdr-meta flex items-baseline gap-1.5"><span class="hdr-meta-lbl inline-block min-w-[42px]">العدد:</span><span id="so-pv-bookno" class="font-mono">${escapeHtml(defaultBookNo)}</span></div>
                      <div class="hdr-meta flex items-baseline gap-1.5"><span class="hdr-meta-lbl inline-block min-w-[42px]">التاريخ:</span><span id="so-pv-date" dir="ltr">${formatSlashDate(todayDateStr())}</span></div>
                    </div>
                  </div>

                  <div class="diamond-rule flex items-center my-3">
                    <span class="text-[11px] leading-none text-black">◆</span>
                    <span class="flex-1 border-t-2 border-black mx-0.5"></span>
                    <span class="text-[11px] leading-none text-black">◆</span>
                  </div>

                  <div id="so-pv-recipient-wrap" class="recipient hidden text-xs sm:text-sm font-extrabold mb-4 text-right">
                    <span id="so-pv-recipient"></span>
                  </div>

                  <div id="so-pv-subj" contenteditable="true" spellcheck="false" title="انقر هنا لتعديل العنوان مباشرة" class="subj text-center text-sm sm:text-base font-extrabold underline underline-offset-4 mb-5 px-2 py-0.5 rounded-lg outline-none hover:bg-amber-50/70 focus:bg-amber-50 focus:ring-2 focus:ring-amber-300 cursor-text">م/ أمر إداري</div>

                  <div id="so-pv-greet" class="greet text-xs sm:text-sm font-bold mb-3 text-right">تحية طيبة:</div>

                  <p id="so-pv-body" class="body-txt text-xs sm:text-sm font-semibold leading-8 whitespace-pre-line px-4" style="text-align:justify;text-align-last:center;"></p>

                  <div id="so-pv-names-wrap"></div>

                  <div id="so-pv-closing" contenteditable="true" spellcheck="false" title="انقر هنا لتعديل عبارة الخاتمة مباشرة" class="closing text-center text-xs sm:text-sm font-extrabold mt-8 px-2 py-0.5 rounded-lg outline-none hover:bg-amber-50/70 focus:bg-amber-50 focus:ring-2 focus:ring-amber-300 cursor-text">${escapeHtml(defaultClosing)}</div>
                </div>

                <div class="layer relative z-10 bottom flex items-end justify-between gap-4 mt-10 pt-4">
                  <div class="bottom-right text-[11px] leading-6 space-y-3">
                    <div id="so-pv-att-wrap" class="hidden">
                      <div class="att-title font-extrabold underline">المرافقات</div>
                      <ul id="so-pv-att-list" class="clean-list list-disc pr-4 font-bold"></ul>
                    </div>
                    <div id="so-pv-cc-wrap">
                      <div class="font-extrabold">صورة عنه إلى:</div>
                      <ul id="so-pv-cc-list" class="clean-list list-disc pr-4 font-bold"></ul>
                    </div>
                  </div>
                  <div id="so-pv-qr" class="shrink-0 opacity-90"></div>
                  <div class="bottom-left text-center text-xs sm:text-sm font-extrabold leading-7 min-w-[150px]">
                    <div id="so-pv-signer">${escapeHtml(defaultManagerName)}</div>
                    <div id="so-pv-signer-title">${escapeHtml(defaultManagerTitle)}</div>
                    <div id="so-pv-sig-date" dir="ltr">${formatSlashDate(todayDateStr())}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      let manualEdited = false;
      let sigDateManual = false;
      const setManualFlag = (flag) => {
        manualEdited = flag;
        const badge = document.getElementById('so-custom-badge');
        if (badge) badge.classList.toggle('hidden', !flag);
      };

      let saveDefaultsTimer = null;
      const persistSoDefaults = () => {
        clearTimeout(saveDefaultsTimer);
        saveDefaultsTimer = setTimeout(() => {
          state.settings.smartOrderDefaults = {
            unit: document.getElementById('so-unit')?.value.trim() || defaultUnit,
            signer: document.getElementById('so-signer')?.value.trim() || defaultManagerName,
            signerTitle: document.getElementById('so-signer-title')?.value.trim() || defaultManagerTitle,
            cc: document.getElementById('so-cc')?.value ?? defaultCC,
            closing: document.getElementById('so-closing-edit')?.value.trim() || defaultClosing,
            showWm: Boolean(document.getElementById('so-show-wm')?.checked),
            showGreet: Boolean(document.getElementById('so-show-greet')?.checked),
            useKashida: Boolean(document.getElementById('so-kashida')?.checked)
          };
          saveState();
        }, 450);
      };

      const renderListLines = (text, wrapId, listId) => {
        const lines = String(text || '').split('\n').map(x => x.trim()).filter(Boolean);
        const wrap = document.getElementById(wrapId);
        const ul = document.getElementById(listId);
        if (!wrap || !ul) return;
        wrap.classList.toggle('hidden', lines.length === 0);
        ul.innerHTML = lines.map(line => `<li>${escapeHtml(line)}</li>`).join('');
      };

      const renderPreviewOnly = () => {
        const bookNo = document.getElementById('so-bookno').value.trim() || defaultBookNo;
        const dateVal = document.getElementById('so-date').value || todayDateStr();
        const sigDateVal = document.getElementById('so-sig-date').value || dateVal;
        const slashDate = formatSlashDate(dateVal);
        const sigSlashDate = formatSlashDate(sigDateVal);
        const subjVal = document.getElementById('so-subject-edit').value.trim() || 'أمر إداري';
        const bodyVal = document.getElementById('so-body-edit').value;
        const unitVal = document.getElementById('so-unit').value.trim() || defaultUnit;
        const recVal = document.getElementById('so-recipient').value.trim();
        const signerVal = document.getElementById('so-signer').value.trim() || defaultManagerName;
        const signerTitleVal = document.getElementById('so-signer-title').value.trim() || defaultManagerTitle;
        const showWm = document.getElementById('so-show-wm').checked;
        const showGreet = document.getElementById('so-show-greet').checked;
        const useKashida = document.getElementById('so-kashida') ? document.getElementById('so-kashida').checked : true;

        document.getElementById('so-pv-bookno').textContent = bookNo;
        document.getElementById('so-pv-date').textContent = slashDate;
        document.getElementById('so-pv-sig-date').textContent = sigSlashDate;
        document.getElementById('so-pv-unit').textContent = unitVal;
        const recWrap = document.getElementById('so-pv-recipient-wrap');
        document.getElementById('so-pv-recipient').textContent = recVal;
        if (recWrap) recWrap.classList.toggle('hidden', !recVal);
        const pvSubjEl = document.getElementById('so-pv-subj');
        if (pvSubjEl && document.activeElement !== pvSubjEl) {
          pvSubjEl.textContent = subjVal.startsWith('م/') ? subjVal : 'م/ ' + subjVal;
        }
        const pvBodyEl = document.getElementById('so-pv-body');
        pvBodyEl.style.textJustify = useKashida ? 'kashida' : 'auto';
        pvBodyEl.textContent = useKashida ? applyMediumKashida(bodyVal) : bodyVal;
        document.getElementById('so-pv-names-wrap').innerHTML = buildOfficialNamesTableHtml(document.getElementById('so-names-table').value);
        document.getElementById('so-pv-signer').textContent = signerVal;
        document.getElementById('so-pv-signer-title').textContent = signerTitleVal;
        document.getElementById('so-pv-wm').style.display = showWm ? 'flex' : 'none';
        document.getElementById('so-pv-greet').style.display = showGreet ? 'block' : 'none';
        const pvClosingEl = document.getElementById('so-pv-closing');
        const closingField = document.getElementById('so-closing-edit');
        if (pvClosingEl) {
          pvClosingEl.style.display = showGreet ? 'block' : 'none';
          if (closingField && document.activeElement !== pvClosingEl) {
            pvClosingEl.textContent = closingField.value;
          }
        }
        renderListLines(document.getElementById('so-attachments').value, 'so-pv-att-wrap', 'so-pv-att-list');
        renderListLines(document.getElementById('so-cc').value, 'so-pv-cc-wrap', 'so-pv-cc-list');
        renderQR('so-pv-qr', bookNo);
      };

      const updateFromTemplate = (force = false) => {
        const tplId = document.getElementById('so-tpl').value;
        const tpl = allTemplates.find(t => t.id === tplId) || first;
        const editBtn = document.getElementById('so-edit-tpl-btn');
        const delBtn = document.getElementById('so-del-tpl-btn');
        if (editBtn && delBtn) {
          const showCustom = Boolean(tpl && tpl.isCustom);
          editBtn.classList.toggle('hidden', !showCustom);
          delBtn.classList.toggle('hidden', !showCustom);
          editBtn.onclick = () => openSmartTemplateModal(tpl.id);
          delBtn.onclick = () => deleteCustomSmartTemplate(tpl.id);
        }
        if (force || !manualEdited) {
          const d = {
            emp: document.getElementById('so-emp').value.trim() || '..................',
            place: document.getElementById('so-place').value.trim() || '..................',
            date: formatSlashDate(document.getElementById('so-date').value || todayDateStr()),
            ref: document.getElementById('so-ref').value.trim()
          };
          document.getElementById('so-subject-edit').value = tpl.subject || 'أمر إداري';
          document.getElementById('so-body-edit').value = tpl.body(d).replace(/\\n/g, '\n');
          if (force) setManualFlag(false);
        }
        renderPreviewOnly();
      };

      ['so-tpl', 'so-emp', 'so-place', 'so-date', 'so-ref'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', () => {
          if (id === 'so-date' && !sigDateManual) {
            document.getElementById('so-sig-date').value = el.value;
          }
          updateFromTemplate(id === 'so-tpl');
        });
      });
      document.getElementById('so-sig-date').addEventListener('input', () => {
        sigDateManual = true;
        renderPreviewOnly();
      });
      ['so-subject-edit', 'so-body-edit'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', () => {
          setManualFlag(true);
          renderPreviewOnly();
        });
      });
      ['so-bookno', 'so-recipient', 'so-attachments', 'so-names-table'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', renderPreviewOnly);
      });
      ['so-unit', 'so-signer', 'so-signer-title', 'so-cc', 'so-closing-edit', 'so-show-wm', 'so-show-greet', 'so-kashida'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.addEventListener('input', () => { renderPreviewOnly(); persistSoDefaults(); });
          el.addEventListener('change', () => { renderPreviewOnly(); persistSoDefaults(); });
        }
      });

      const pvClosingInput = document.getElementById('so-pv-closing');
      if (pvClosingInput) {
        pvClosingInput.addEventListener('input', () => {
          const closingField = document.getElementById('so-closing-edit');
          if (closingField) closingField.value = pvClosingInput.textContent.trim();
          persistSoDefaults();
        });
      }
      const pvSubjInput = document.getElementById('so-pv-subj');
      if (pvSubjInput) {
        pvSubjInput.addEventListener('input', () => {
          const clean = pvSubjInput.textContent.replace(/^م\s*\/\s*/, '').trim();
          const subjField = document.getElementById('so-subject-edit');
          if (subjField) subjField.value = clean;
          setManualFlag(true);
        });
      }

      document.getElementById('so-reset-tpl-btn').addEventListener('click', () => {
        updateFromTemplate(true);
        showToast('تمت إعادة توليد النص من القالب');
      });

      updateFromTemplate(true);

      document.getElementById('so-issue-btn').addEventListener('click', async () => {
        const emp = document.getElementById('so-emp').value.trim();
        const place = document.getElementById('so-place').value.trim();
        const customSubject = document.getElementById('so-subject-edit').value.trim();
        const customBody = document.getElementById('so-body-edit').value.trim();
        if (!customBody && (!emp || !place)) {
          showToast('يرجى إدخال اسم الموظف والمدرسة/الشعبة أو نص الأمر أولاً', 'error');
          return;
        }
        const wantSeal = document.getElementById('so-seal').checked;
        const signerName = document.getElementById('so-signer').value.trim() || defaultManagerName;
        let sealedNote = '';
        if (wantSeal) {
          if (!state.settings.sealPinHash) {
            showToast('اضبط رمز PIN للختم الإلكتروني أولاً', 'error');
            return;
          }
          const enteredPin = prompt('أدخل رمز PIN للتوقيع والختم الإلكتروني:');
          if (!enteredPin) return;
          const ok = await verifyPassword(enteredPin, state.settings.sealPinHash);
          if (!ok.ok) {
            showToast('رمز PIN غير صحيح — تم إلغاء الإصدار', 'error');
            return;
          }
          sealedNote = `\n[موقّع ومختوم إلكترونياً من قبل ${signerName} — ${nowStr()}]`;
        }
        const tpl = allTemplates.find(t => t.id === document.getElementById('so-tpl').value) || first;
        const autoNo = String(state.settings.nextOutgoingNo || 1);
        const bookNo = document.getElementById('so-bookno').value.trim() || autoNo;
        if (bookNo === autoNo) {
          state.settings.nextOutgoingNo = (Number(state.settings.nextOutgoingNo) || 1) + 1;
        }
        const d = { emp: emp || 'غير محدد', place: place || 'غير محدد', date: document.getElementById('so-date').value || todayDateStr(), ref: document.getElementById('so-ref').value.trim() };
        const finalSubject = customSubject || `${tpl.subject}${emp ? ' — ' + emp : ''}`;
        const finalBody = (customBody || tpl.body(d).replace(/\\n/g, '\n')) + sealedNote;
        const officialMeta = {
          unit: document.getElementById('so-unit').value.trim() || defaultUnit,
          recipient: document.getElementById('so-recipient').value.trim(),
          signer: signerName,
          signerTitle: document.getElementById('so-signer-title').value.trim() || defaultManagerTitle,
          sigDate: document.getElementById('so-sig-date').value || d.date,
          attachments: document.getElementById('so-attachments').value,
          cc: document.getElementById('so-cc').value,
          closing: document.getElementById('so-closing-edit').value.trim() || defaultClosing,
          namesTable: document.getElementById('so-names-table').value,
          showWm: Boolean(document.getElementById('so-show-wm').checked),
          showGreet: Boolean(document.getElementById('so-show-greet').checked),
          useKashida: Boolean(document.getElementById('so-kashida').checked)
        };
        const newLetter = {
          id: 'l_out_' + Date.now(),
          direction: 'outgoing',
          bookNo,
          bookDate: d.date,
          subject: emp && !manualEdited && !finalSubject.includes(emp) ? `${finalSubject} — ${emp}` : finalSubject,
          body: finalBody,
          fromEntityId: currentUser.entityId || 'dept',
          fromName: defaultDept,
          toEntityId: (() => {
            const matched = resolveSchoolEntityByName(officialMeta.recipient) || resolveSchoolEntityByName(place);
            return matched ? matched.id : 'external';
          })(),
          toName: officialMeta.recipient || place || 'الجهة المعنية',
          verifyCode: `HJ-${String(d.date || todayDateStr()).slice(0,4)}-${String(bookNo).replace(/\s+/g,'')}-${Math.random().toString(16).slice(2,6).toUpperCase()}`,
          schoolAcknowledged: false,
          priority: 'normal',
          status: 'original_received',
          endorsement: wantSeal ? 'موقّع ومختوم إلكترونياً' : '',
          officialMeta,
          attachments: [],
          history: [{ time: nowStr(), actor: currentUser.name, note: manualEdited ? 'إصدار أمر إداري (نموذج صلاح الدين/الحجاج — معدّل يدوياً)' : 'إصدار أمر إداري (نموذج صلاح الدين/الحجاج)' }],
          updatedAt: nowStr()
        };
        state.letters.unshift(newLetter);
        addAudit('إصدار أمر إداري ذكي', `أمر إداري رقم ${bookNo}: ${newLetter.subject}`);
        saveState();
        showToast(`تم إصدار الأمر الإداري رقم ${bookNo} بنجاح`);
        openLetterDetail(newLetter.id);
      });
    }

    // --- Feature 8: Interactive Schools Status Map («خريطة حالة المدارس») ---
    // Al-Hajjaj Subdistrict, Baiji District, Salah al-Din Governorate, Iraq
    const HAJJAJ_CENTER = [34.8386, 43.5325];
    // Flexible ~30 km radius around Al-Hajjaj center (34.8386, 43.5325)
    const HAJJAJ_BOUNDS = [[34.5686, 43.2025], [35.1086, 43.8625]];
    window.__mapStageFilter = window.__mapStageFilter || 'all';
    window.__mapSearchQuery = window.__mapSearchQuery || '';
    window.__mapOnlyUnpinned = Boolean(window.__mapOnlyUnpinned);

    function exportSchoolsCoordsCSV() {
      const headers = ['اسم المدرسة', 'المرحلة', 'خط العرض (lat)', 'خط الطول (lng)', 'الحالة'];
      const rows = (state.schools || []).filter(s => s.active !== false).map(s => [
        s.name || '',
        s.stage || '',
        typeof s.lat === 'number' ? s.lat : '',
        typeof s.lng === 'number' ? s.lng : '',
        (typeof s.lat === 'number' && typeof s.lng === 'number') ? 'مثبّتة' : 'غير مثبّتة'
      ]);
      exportCSV('إحداثيات_مدارس_الحجاج.csv', headers, rows);
      showToast('تم تصدير ملف إحداثيات المدارس بنجاح');
    }
    window.__mapPickingSchoolId = null;
    window.__hajjajMapInstance = null;

    function getSchoolPinColor(status) {
      if (status === 'red') return '#e11d48';
      if (status === 'amber') return '#f59e0b';
      return '#10b981';
    }

    function canEditSchoolLocation() {
      return Boolean(currentUser && (currentUser.role === 'manager' || hasPerm('canManageEntities') || isBuildingsUnitUser()));
    }

    function saveSchoolCoords(schoolId, lat, lng, rerender = false) {
      const s = (state.schools || []).find(x => x.id === schoolId);
      if (!s) return;
      s.lat = Number(Number(lat).toFixed(6));
      s.lng = Number(Number(lng).toFixed(6));
      s.locationUpdatedAt = nowStr();
      addAudit('تحديث موقع مدرسة على الخارطة', `${s.name}: ${s.lat}, ${s.lng}`);
      saveState();
      showToast(`تم تثبيت موقع «${s.name}» على الخارطة بنجاح`);
      if (rerender) renderSchoolsMapView(document.getElementById('main-content'));
    }

    function clearSchoolCoords(schoolId) {
      const s = (state.schools || []).find(x => x.id === schoolId);
      if (!s) return;
      delete s.lat;
      delete s.lng;
      addAudit('إزالة موقع مدرسة من الخارطة', `${s.name}`);
      saveState();
      showToast(`تم إلغاء تثبيت موقع «${s.name}»`);
      renderSchoolsMapView(document.getElementById('main-content'));
    }

    function startPickingSchoolLocation(schoolId) {
      if (!canEditSchoolLocation()) {
        showToast('تعديل مواقع المدارس متاح لمدير القسم أو من يملك صلاحية إدارة المدارس', 'error');
        return;
      }
      window.__mapPickingSchoolId = schoolId || null;
      const hint = document.getElementById('map-pick-hint');
      const s = (state.schools || []).find(x => x.id === schoolId);
      if (hint) {
        if (s) {
          hint.classList.remove('hidden');
          hint.innerHTML = `انقر الآن على موقع <strong>«${escapeHtml(s.name)}»</strong> على الخارطة لتثبيت الدبوس. <button type="button" onclick="cancelPickingSchoolLocation()" class="underline font-extrabold mr-2">إلغاء</button>`;
        } else {
          hint.classList.add('hidden');
        }
      }
      const sel = document.getElementById('map-pick-select');
      if (sel) sel.value = schoolId || '';
      const mapEl = document.getElementById('hajjaj-real-map');
      if (mapEl) mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    function cancelPickingSchoolLocation() {
      window.__mapPickingSchoolId = null;
      const hint = document.getElementById('map-pick-hint');
      if (hint) hint.classList.add('hidden');
    }

    function renderSchoolsMapView(container) {
      const stageF = window.__mapStageFilter || 'all';
      const mapQ = (window.__mapSearchQuery || '').trim().toLowerCase();
      const onlyUnpinned = Boolean(window.__mapOnlyUnpinned);
      const activeSch = (state.schools || []).filter(s => {
        if (s.active === false) return false;
        if (stageF !== 'all' && s.stage !== stageF) return false;
        if (mapQ && !String(s.name || '').toLowerCase().includes(mapQ)) return false;
        if (onlyUnpinned && typeof s.lat === 'number' && typeof s.lng === 'number') return false;
        return true;
      });
      const enriched = activeSch.map(s => {
        const letters = (state.letters || []).filter(l => l.fromEntityId === s.id || l.toEntityId === s.id);
        const overdue = letters.filter(isOverdue).length;
        const unread = (state.circulars || []).filter(c => !((c.readBy || []).includes(s.id) || (c.readBy || []).includes(s.name))).length;
        const status = overdue > 0 ? 'red' : (unread > 0 ? 'amber' : 'green');
        const hasCoords = typeof s.lat === 'number' && typeof s.lng === 'number' && !isNaN(s.lat) && !isNaN(s.lng);
        return { s, overdue, unread, status, hasCoords };
      });
      const counts = {
        green: enriched.filter(x => x.status === 'green').length,
        amber: enriched.filter(x => x.status === 'amber').length,
        red: enriched.filter(x => x.status === 'red').length,
        pinned: enriched.filter(x => x.hasCoords).length
      };
      const editable = canEditSchoolLocation();

      container.innerHTML = `
        <div class="glass-card rounded-2xl p-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span class="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800">ملتزمة: ${counts.green}</span>
              <span class="px-3 py-1 rounded-full bg-amber-100 text-amber-800">قيد المتابعة: ${counts.amber}</span>
              <span class="px-3 py-1 rounded-full bg-rose-100 text-rose-800">متأخرة: ${counts.red}</span>
              <span class="px-3 py-1 rounded-full bg-sky-100 text-sky-800">مثبّتة على الخارطة: ${counts.pinned}/${enriched.length}</span>
            </div>
            <div class="flex flex-wrap items-center gap-1.5 text-xs">
              <input id="map-search-input" type="search" value="${escapeHtml(window.__mapSearchQuery || '')}" placeholder="بحث باسم المدرسة..." onchange="window.__mapSearchQuery=this.value; renderSchoolsMapView(document.getElementById('main-content'));" class="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs outline-none w-[160px]" />
              <button type="button" onclick="window.__mapOnlyUnpinned=!window.__mapOnlyUnpinned; renderSchoolsMapView(document.getElementById('main-content'));" class="px-3 py-1.5 rounded-xl font-bold ${onlyUnpinned ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">غير المثبّتة فقط</button>
              <button type="button" onclick="exportSchoolsCoordsCSV()" class="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold">تصدير CSV</button>
              ${['all', 'ابتدائية', 'متوسطة', 'ثانوية'].map(st => `<button type="button" onclick="window.__mapStageFilter='${st}'; renderSchoolsMapView(document.getElementById('main-content'));" class="px-3 py-1.5 rounded-xl font-bold ${stageF === st ? 'bg-[#0f2942] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">${st === 'all' ? 'كل المراحل' : st}</button>`).join('')}
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 text-xs">
            <div class="text-slate-600 font-bold">
              نطاق الخارطة: <span class="text-[#0f2942]">نطاق مرن (30 كم حول ناحية الحجاج — قضاء بيجي، صلاح الدين)</span>
            </div>
            ${editable ? `
              <div class="flex flex-wrap items-center gap-2">
                <select id="map-pick-select" class="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold outline-none max-w-[240px]">
                  <option value="">اختر مدرسة لتثبيت موقعها...</option>
                  ${enriched.map(x => `<option value="${x.s.id}">${escapeHtml(x.s.name)} ${x.hasCoords ? '✓' : '(غير مثبّتة)'}</option>`).join('')}
                </select>
                <button type="button" onclick="startPickingSchoolLocation(document.getElementById('map-pick-select').value)" class="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold">تحديد الموقع بالنقر</button>
                <button type="button" id="map-toggle-layer-btn" class="px-3 py-1.5 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white font-bold">قمر صناعي</button>
              </div>
            ` : `
              <button type="button" id="map-toggle-layer-btn" class="px-3 py-1.5 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white font-bold">قمر صناعي</button>
            `}
          </div>

          <div id="map-pick-hint" class="hidden px-3 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold"></div>
        </div>

        <div class="glass-card rounded-2xl overflow-hidden border border-slate-200">
          <div id="hajjaj-real-map" class="w-full h-[460px] bg-slate-100 flex items-center justify-center text-slate-500 text-xs font-bold">
            جاري تحميل خارطة ناحية الحجاج...
          </div>
          <div class="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
            <span>${editable ? 'يمكنك اختيار أي مدرسة والنقر على الخارطة لتثبيتها، أو سحب الدبوس مباشرة إلى مكان المدرسة الصحيح (يُحفظ ويتزامن تلقائياً).' : 'اضغط على أي دبوس لعرض اسم المدرسة وملفها وتفاصيلها.'}</span>
            <span class="font-mono text-slate-400">34.8386°N, 43.5325°E</span>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
          ${enriched.length === 0 ? '<div class="col-span-full glass-card rounded-2xl p-8 text-center text-slate-400 text-sm">لا توجد مدارس فعّالة ضمن هذه الفئة.</div>' : enriched.map(item => `
            <div class="glass-card rounded-2xl p-4 hover:shadow-md transition border-r-4 ${item.status === 'red' ? 'border-r-rose-500' : (item.status === 'amber' ? 'border-r-amber-400' : 'border-r-emerald-500')} space-y-2">
              <div class="flex items-start justify-between gap-2">
                <button type="button" onclick="openSchoolProfileModal('${item.s.id}')" class="text-right font-extrabold text-xs text-slate-900 leading-5 hover:text-teal-700">${escapeHtml(item.s.name)}</button>
                <span class="w-3 h-3 rounded-full shrink-0 mt-1 ${item.status === 'red' ? 'bg-rose-500' : (item.status === 'amber' ? 'bg-amber-400' : 'bg-emerald-500')}"></span>
              </div>
              <div class="flex items-center justify-between text-[11px] text-slate-500">
                <span>${escapeHtml(item.s.stage || '')}</span>
                ${item.hasCoords ? `<span class="text-emerald-700 font-bold">مثبّتة ✓</span>` : `<span class="text-slate-400">بدون موقع</span>`}
              </div>
              <div class="flex flex-wrap gap-1.5 text-[10px] font-bold">
                ${item.overdue > 0 ? `<span class="px-2 py-0.5 rounded bg-rose-50 text-rose-700">متأخر: ${item.overdue}</span>` : ''}
                ${item.unread > 0 ? `<span class="px-2 py-0.5 rounded bg-amber-50 text-amber-800">تعميم غير مقروء: ${item.unread}</span>` : ''}
                ${item.overdue === 0 && item.unread === 0 ? `<span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">مكتملة المتابعة</span>` : ''}
              </div>
              <div class="flex flex-wrap gap-1.5 pt-1 border-t border-slate-100 text-[10px] font-bold">
                ${editable ? `<button type="button" onclick="startPickingSchoolLocation('${item.s.id}')" class="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800">${item.hasCoords ? 'نقل الموقع' : 'تحديد على الخارطة'}</button>` : ''}
                ${item.hasCoords ? `<button type="button" onclick="focusSchoolOnMap('${item.s.id}')" class="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800">عرض على الخارطة</button>` : ''}
                ${editable && item.hasCoords ? `<button type="button" onclick="clearSchoolCoords('${item.s.id}')" class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700">إزالة</button>` : ''}
              </div>
            </div>`).join('')}
        </div>
      `;

      setTimeout(() => initHajjajRealMap(enriched, editable), 60);
    }

    function focusSchoolOnMap(schoolId) {
      const s = (state.schools || []).find(x => x.id === schoolId);
      if (!s || typeof s.lat !== 'number' || typeof s.lng !== 'number') return;
      const mapEl = document.getElementById('hajjaj-real-map');
      if (mapEl) mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (window.__hajjajMapInstance) {
        window.__hajjajMapInstance.setView([s.lat, s.lng], 16, { animate: true });
      }
    }

    function initHajjajRealMap(enriched, editable) {
      const mapEl = document.getElementById('hajjaj-real-map');
      if (!mapEl) return;
      if (typeof L === 'undefined') {
        mapEl.innerHTML = 'تعذر تحميل خريطة OpenStreetMap — تأكد من الاتصال بالإنترنت وأعد المحاولة.';
        return;
      }
      if (window.__hajjajMapInstance) {
        try { window.__hajjajMapInstance.remove(); } catch (e) {}
        window.__hajjajMapInstance = null;
      }
      mapEl.innerHTML = '';

      const map = L.map('hajjaj-real-map', {
        center: HAJJAJ_CENTER,
        zoom: 12,
        minZoom: 10,
        maxZoom: 19,
        maxBounds: HAJJAJ_BOUNDS,
        maxBoundsViscosity: 0.3
      });
      window.__hajjajMapInstance = map;

      const streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap'
      });
      const satLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19,
        attribution: '© Esri World Imagery'
      });

      let usingSat = false;
      streetLayer.addTo(map);
      const toggleBtn = document.getElementById('map-toggle-layer-btn');
      if (toggleBtn) {
        toggleBtn.onclick = () => {
          usingSat = !usingSat;
          if (usingSat) {
            map.removeLayer(streetLayer);
            satLayer.addTo(map);
            toggleBtn.textContent = 'خريطة شوارع';
          } else {
            map.removeLayer(satLayer);
            streetLayer.addTo(map);
            toggleBtn.textContent = 'قمر صناعي';
          }
        };
      }

      // Mandatory subdistrict polygon removed — flexible 30 km range enabled.

      // === V9.4: الخريطة الذكية للأولويات (تلوين تلقائي حسب الصيانة والشواغر والإحصائية والكتب) ===
      const computeSmartPriority = (item) => {
        const s = item.s || {};
        const st = state.settings || {};
        const maint = (st.opsMaintenance || []).filter(m => (m.schoolId === s.id || m.schoolName === s.name) && m.status !== 'منجز' && m.status !== 'مرفوض');
        const urgentMaint = maint.filter(m => m.priority === 'عاجل');
        const staffing = (st.opsStaffing || []).filter(r => r.schoolId === s.id || r.schoolName === s.name);
        const shortage = staffing.reduce((a, r) => a + Math.max(0, (Number(r.needed) || 0) - (Number(r.available) || 0)), 0);
        const hasStats = (st.opsStats || []).some(r => r.schoolId === s.id || r.schoolName === s.name);
        const pendingInvReq = ((st.opsInventory && st.opsInventory.requests) || []).filter(r => (r.schoolId === s.id || r.schoolName === s.name) && r.status === 'قيد الانتظار').length;

        const reasons = [];
        if (urgentMaint.length) reasons.push(`صيانة عاجلة (${urgentMaint.length})`);
        else if (maint.length) reasons.push(`بلاغ صيانة مفتوح (${maint.length})`);
        if (shortage > 0) reasons.push(`شاغر ملاك (${shortage})`);
        if (item.overdue > 0) reasons.push(`كتب متأخرة (${item.overdue})`);
        if (pendingInvReq > 0) reasons.push(`طلب تجهيزات معلق (${pendingInvReq})`);
        if (!hasStats && (st.opsStats || []).length > 0) reasons.push('لم تسلّم الإحصائية');
        if (item.unread > 0) reasons.push(`كتب بانتظار القراءة (${item.unread})`);

        if (urgentMaint.length > 0 || shortage >= 3 || item.overdue > 0) {
          return { level: 'urgent', label: 'أولوية عاجلة', color: '#e11d48', bg: '#ffe4e6', text: '#be123c', reasons };
        }
        if (maint.length > 0 || shortage > 0 || pendingInvReq > 0 || (!hasStats && (st.opsStats || []).length > 0) || item.unread > 0) {
          return { level: 'watch', label: 'تحتاج متابعة', color: '#d97706', bg: '#fef3c7', text: '#92400e', reasons };
        }
        return { level: 'ok', label: 'مستقرة وممتازة', color: '#0d9488', bg: '#ccfbf1', text: '#0f766e', reasons: ['لا توجد بلاغات أو شواغر أو تأخير'] };
      };

      const priorityItems = enriched.filter(x => x.hasCoords).map(item => ({ item, pr: computeSmartPriority(item) }));
      const cntUrg = priorityItems.filter(x => x.pr.level === 'urgent').length;
      const cntWatch = priorityItems.filter(x => x.pr.level === 'watch').length;
      const cntOk = priorityItems.filter(x => x.pr.level === 'ok').length;

      // Render live legend & interactive filter bar right above the map
      const oldLegend = document.getElementById('v94-priority-legend');
      if (oldLegend) oldLegend.remove();
      const legendEl = document.createElement('div');
      legendEl.id = 'v94-priority-legend';
      legendEl.className = 'flex flex-wrap items-center justify-between gap-2 mb-2.5 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold';
      legendEl.innerHTML = `
        <span class="text-slate-700 flex items-center gap-1.5"><span>الخريطة الذكية للأولويات:</span></span>
        <div class="flex flex-wrap gap-1.5">
          <button type="button" data-pfilter="all" class="v94-pf px-2.5 py-1 rounded-full bg-[#0f2942] text-white text-[11px]">الكل (${priorityItems.length})</button>
          <button type="button" data-pfilter="urgent" class="v94-pf px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 border border-rose-200 text-[11px]">عاجلة (${cntUrg})</button>
          <button type="button" data-pfilter="watch" class="v94-pf px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-[11px]">متابعة (${cntWatch})</button>
          <button type="button" data-pfilter="ok" class="v94-pf px-2.5 py-1 rounded-full bg-teal-100 text-teal-800 border border-teal-200 text-[11px]">مستقرة (${cntOk})</button>
        </div>
        <div class="w-full pt-1.5 border-t border-slate-200 flex flex-wrap items-center gap-3 text-[11px] text-slate-600 font-semibold">
          <span class="font-extrabold text-slate-700">رموز المراحل:</span>
          <span class="inline-flex items-center gap-1"><span style="width:18px;height:18px;border-radius:9999px;background:#334155;display:inline-flex;align-items:center;justify-content:center;"><svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="#fff" stroke-width="2.4"><circle cx="12" cy="8" r="3"/><path d="M12 11v7M8 14c2-1 6-1 8 0"/></svg></span> رياض أطفال (دائرة)</span>
          <span class="inline-flex items-center gap-1"><span style="width:18px;height:18px;border-radius:6px;background:#334155;display:inline-flex;align-items:center;justify-content:center;"><svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="#fff" stroke-width="2.4"><path d="M3 11l9-7 9 7M5 10v10h14V10"/></svg></span> ابتدائية (بيت)</span>
          <span class="inline-flex items-center gap-1"><span style="width:18px;height:18px;border-radius:5px;background:#334155;display:inline-flex;align-items:center;justify-content:center;"><svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="#fff" stroke-width="2.4"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 9h1m4 0h1M9 13h1m4 0h1"/></svg></span> متوسطة (مبنى)</span>
          <span class="inline-flex items-center gap-1"><span style="width:18px;height:18px;clip-path:polygon(50% 0%,100% 25%,100% 75%,50% 100%,0% 75%,0% 25%);background:#334155;display:inline-flex;align-items:center;justify-content:center;"><svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="#fff" stroke-width="2.4"><path d="M22 10L12 5 2 10l10 5 10-5z"/></svg></span> ثانوية / إعدادية (قبعة تخرج)</span>
        </div>
      `;
      if (mapEl.parentNode) mapEl.parentNode.insertBefore(legendEl, mapEl);

      const allMarkerObjs = [];
      priorityItems.forEach(({ item, pr }) => {
        const color = pr.color;
        const pulse = pr.level === 'urgent' ? 'box-shadow:0 0 0 5px rgba(225,29,72,0.28),0 3px 8px rgba(0,0,0,0.35);' : 'box-shadow:0 2px 7px rgba(0,0,0,0.32);';
        const stageText = `${item.s.stage || ''} ${item.s.name || ''}`;
        const getStageIcon = (txt) => {
          if (/روض|رياض/.test(txt)) {
            return {
              kind: 'روضة أطفال',
              radius: '9999px',
              svg: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3"/><path d="M12 11v7"/><path d="M8 14c2-1 6-1 8 0"/><path d="M7 19h10"/></svg>'
            };
          }
          if (/ثانوي|إعدادي|اعدادي|مهني/.test(txt)) {
            return {
              kind: 'ثانوية / إعدادية',
              radius: '4px',
              extra: 'clip-path:polygon(50% 0%,100% 25%,100% 75%,50% 100%,0% 75%,0% 25%);',
              svg: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>'
            };
          }
          if (/متوسط/.test(txt)) {
            return {
              kind: 'متوسطة',
              radius: '7px',
              svg: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 8h1m4 0h1M9 12h1m4 0h1M10 20v-4h4v4"/></svg>'
            };
          }
          return {
            kind: 'ابتدائية',
            radius: '8px',
            svg: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></svg>'
          };
        };
        const stMeta = getStageIcon(stageText);
        const sz = pr.level === 'urgent' ? 30 : 27;
        const icon = L.divIcon({
          className: '',
          html: `<div title="${escapeHtml(stMeta.kind)}" style="width:${sz}px;height:${sz}px;border-radius:${stMeta.radius};${stMeta.extra || ''}background:${color};border:2.5px solid #fff;display:flex;align-items:center;justify-content:center;${pulse}">${stMeta.svg}</div>`,
          iconSize: [sz, sz],
          iconAnchor: [sz / 2, sz / 2]
        });
        const marker = L.marker([item.s.lat, item.s.lng], { icon, draggable: editable }).addTo(map);
        marker.bindTooltip(escapeHtml(item.s.name), {
          permanent: true,
          direction: 'top',
          offset: [0, -11],
          className: 'hajjaj-school-label'
        });
        marker.bindPopup(`
          <div style="min-width:215px;line-height:1.7;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
              <div style="font-weight:800;font-size:13px;color:#0f2942;">${escapeHtml(item.s.name)}</div>
              <span style="padding:2px 8px;border-radius:99px;font-size:10px;font-weight:800;background:${pr.bg};color:${pr.text};white-space:nowrap;">${pr.label}</span>
            </div>
            <div style="font-size:11px;color:#475569;margin-bottom:4px;">${escapeHtml(item.s.stage || '')}</div>
            <ul style="margin:4px 0 6px;padding-right:16px;font-size:11px;color:#1e293b;">
              ${pr.reasons.map(r => `<li>${escapeHtml(r)}</li>`).join('')}
            </ul>
            <div style="font-size:10px;color:#64748b;direction:ltr;text-align:right;">${item.s.lat.toFixed(5)}, ${item.s.lng.toFixed(5)}</div>
            <div style="display:flex;gap:5px;margin-top:8px;flex-wrap:wrap;">
              <button type="button" onclick="if(typeof opsSelectedSchoolId!=='undefined'){opsSelectedSchoolId='${item.s.id}';activeTab='ops_school_profile';renderSidebar();renderCurrentTab();}else{openSchoolProfileModal('${item.s.id}');}" style="background:#0f2942;color:#fff;padding:4px 8px;border-radius:8px;font-size:11px;font-weight:700;border:none;cursor:pointer;">ملف المدرسة الشامل</button>
              <a href="https://www.google.com/maps?q=${item.s.lat},${item.s.lng}" target="_blank" rel="noopener" style="background:#0d9488;color:#fff;padding:4px 8px;border-radius:8px;font-size:11px;font-weight:700;text-decoration:none;">خرائط Google</a>
            </div>
          </div>
        `);
        if (editable) {
          marker.on('dragend', ev => {
            const pos = ev.target.getLatLng();
            saveSchoolCoords(item.s.id, pos.lat, pos.lng, false);
          });
        }
        allMarkerObjs.push({ marker, level: pr.level });
      });

      legendEl.querySelectorAll('.v94-pf').forEach(btn => {
        btn.addEventListener('click', () => {
          const f = btn.getAttribute('data-pfilter');
          allMarkerObjs.forEach(({ marker, level }) => {
            if (f === 'all' || level === f) {
              if (!map.hasLayer(marker)) marker.addTo(map);
            } else {
              if (map.hasLayer(marker)) map.removeLayer(marker);
            }
          });
          legendEl.querySelectorAll('.v94-pf').forEach(b => b.classList.remove('ring-2', 'ring-offset-1', 'ring-[#0f2942]'));
          btn.classList.add('ring-2', 'ring-offset-1', 'ring-[#0f2942]');
        });
      });

      /* REPLACED BY V9.4 SMART PRIORITY LOOP */ if (false) enriched.filter(x => x.hasCoords).forEach(item => {
        const color = getSchoolPinColor(item.status);
        const icon = L.divIcon({
          className: '',
          html: `<div style="width:18px;height:18px;border-radius:9999px;background:${color};border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
          iconSize: [18, 18],
          iconAnchor: [9, 9]
        });
        const marker = L.marker([item.s.lat, item.s.lng], { icon, draggable: editable }).addTo(map);
        marker.bindTooltip(escapeHtml(item.s.name), {
          permanent: true,
          direction: 'top',
          offset: [0, -10],
          className: 'hajjaj-school-label'
        });
        marker.bindPopup(`
          <div style="min-width:190px;line-height:1.7;">
            <div style="font-weight:800;font-size:13px;color:#0f2942;">${escapeHtml(item.s.name)}</div>
            <div style="font-size:11px;color:#475569;">${escapeHtml(item.s.stage || '')} • ${item.overdue > 0 ? 'متأخرة (' + item.overdue + ')' : (item.unread > 0 ? 'قيد المتابعة' : 'ملتزمة')}</div>
            <div style="font-size:10px;color:#64748b;direction:ltr;text-align:right;margin-top:4px;">${item.s.lat.toFixed(5)}, ${item.s.lng.toFixed(5)}</div>
            <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;">
              <button type="button" onclick="openSchoolProfileModal('${item.s.id}')" style="background:#0f2942;color:#fff;padding:4px 8px;border-radius:8px;font-size:11px;font-weight:700;border:none;cursor:pointer;">ملف المدرسة</button>
              <a href="https://www.google.com/maps?q=${item.s.lat},${item.s.lng}" target="_blank" rel="noopener" style="background:#0d9488;color:#fff;padding:4px 8px;border-radius:8px;font-size:11px;font-weight:700;text-decoration:none;">خرائط Google</a>
            </div>
          </div>
        `);
        if (editable) {
          marker.on('dragend', ev => {
            const pos = ev.target.getLatLng();
            saveSchoolCoords(item.s.id, pos.lat, pos.lng, false);
          });
        }
      });

      map.on('click', ev => {
        if (!editable || !window.__mapPickingSchoolId) return;
        const targetId = window.__mapPickingSchoolId;
        window.__mapPickingSchoolId = null;
        saveSchoolCoords(targetId, ev.latlng.lat, ev.latlng.lng, true);
      });

      setTimeout(() => { try { map.invalidateSize(); } catch (e) {} }, 150);
    }

    // --- Feature 9: Supervisor Field Visits Log («دفتر زيارات المشرفين») ---
    function renderSupervisorVisitsView(container) {
      if (!state.settings.supervisorVisits) state.settings.supervisorVisits = [];
      const visits = state.settings.supervisorVisits;
      container.innerHTML = `
        <div class="space-y-3">
          ${visits.length === 0 ? `
            <div class="glass-card rounded-2xl p-10 text-center text-slate-400">
              <i data-lucide="clipboard-check" class="w-10 h-10 mx-auto mb-2 opacity-40"></i>
              <p class="text-sm font-bold">لا توجد زيارات ميدانية مسجلة بعد.</p>
            </div>
          ` : visits.map(v => `
            <div class="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div class="space-y-1">
                <div class="flex flex-wrap items-center gap-2 text-xs">
                  <span class="px-2.5 py-0.5 rounded-full font-bold ${v.rating === 'بحاجة متابعة' ? 'bg-rose-100 text-rose-700' : 'bg-teal-100 text-teal-800'}">${escapeHtml(v.rating)}</span>
                  <span class="text-slate-400 font-mono">${escapeHtml(v.date)}</span>
                  <span class="text-slate-600 font-bold">المشرف: ${escapeHtml(v.supervisor)}</span>
                </div>
                <h4 class="text-sm font-extrabold text-slate-900">${escapeHtml(v.schoolName)}</h4>
                <p class="text-xs text-slate-600 leading-6">${escapeHtml(v.notes)}</p>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <button type="button" onclick="convertVisitToLetter('${v.id}')" class="px-3 py-1.5 rounded-xl bg-[#0f2942] hover:bg-[#1a3f63] text-white text-[11px] font-bold">تحويل لكتاب متابعة</button>
                <button type="button" onclick="deleteSupervisorVisit('${v.id}')" class="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold">حذف</button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    function openAddVisitModal() {
      openModal('تسجيل زيارة إشرافية ميدانية', `
        <form id="add-visit-form" class="space-y-3.5">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">المدرسة</label>
            <select id="vis-school" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none">
              ${(state.schools || []).map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('')}
            </select>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">اسم المشرف التربوي</label>
              <input id="vis-sup" type="text" required value="${escapeHtml(currentUser.name || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">التقييم العام</label>
              <select id="vis-rating" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none">
                <option>ممتاز</option>
                <option>جيد جداً</option>
                <option>جيد</option>
                <option>بحاجة متابعة</option>
              </select>
            </div>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">ملاحظات الزيارة والتوصيات</label>
            <textarea id="vis-notes" rows="3" required placeholder="سجل الملاحظات أو الاحتياجات (صيانة، كتب، ملاك...)" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"></textarea>
          </div>
          <button type="submit" class="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold">حفظ الزيارة الميدانية</button>
        </form>
      `);
      document.getElementById('add-visit-form').addEventListener('submit', e => {
        e.preventDefault();
        const schId = document.getElementById('vis-school').value;
        const sch = (state.schools || []).find(s => s.id === schId);
        if (!state.settings.supervisorVisits) state.settings.supervisorVisits = [];
        state.settings.supervisorVisits.unshift({
          id: 'vis_' + Date.now(),
          schoolId: schId,
          schoolName: sch ? sch.name : 'مدرسة',
          supervisor: document.getElementById('vis-sup').value.trim(),
          rating: document.getElementById('vis-rating').value,
          notes: document.getElementById('vis-notes').value.trim(),
          date: todayDateStr()
        });
        addAudit('زيارة إشرافية', `تسجيل زيارة لمدرسة ${sch ? sch.name : ''}`);
        saveState();
        closeModal();
        renderCurrentTab();
        showToast('تم حفظ الزيارة الميدانية');
      });
    }

    function deleteSupervisorVisit(id) {
      confirmAction('حذف سجل الزيارة', 'هل تريد حذف هذا السجل؟', 'حذف', () => {
        state.settings.supervisorVisits = (state.settings.supervisorVisits || []).filter(v => v.id !== id);
        saveState();
        renderCurrentTab();
        showToast('تم حذف سجل الزيارة', 'info');
      });
    }

    function convertVisitToLetter(id) {
      const v = (state.settings.supervisorVisits || []).find(x => x.id === id);
      if (!v) return;
      const bookNo = 'V-' + String(state.settings.nextIncomingNo || 1);
      state.settings.nextIncomingNo = (Number(state.settings.nextIncomingNo) || 1) + 1;
      state.letters.unshift({
        id: 'l_vis_' + Date.now(),
        direction: 'incoming',
        bookNo,
        bookDate: todayDateStr(),
        dueDate: todayDateStr(),
        subject: `متابعة تقرير زيارة إشرافية — ${v.schoolName}`,
        body: `المشرف: ${v.supervisor}\nالتقييم: ${v.rating}\nالملاحظات: ${v.notes}`,
        fromEntityId: v.schoolId,
        fromName: v.schoolName,
        toEntityId: 'dept',
        toName: state.settings.departmentName,
        priority: v.rating === 'بحاجة متابعة' ? 'urgent' : 'normal',
        status: 'pending_endorsement',
        endorsement: '',
        attachments: [],
        history: [{ time: nowStr(), actor: currentUser.name, note: 'تحويل تلقائي من دفتر زيارات المشرفين' }],
        updatedAt: nowStr()
      });
      addAudit('تحويل زيارة لكتاب', `تم تحويل زيارة ${v.schoolName} إلى كتاب وارد ${bookNo}`);
      saveState();
      showToast(`تم إنشاء كتاب متابعة رقم ${bookNo}`);
    }

    // V6 App Bootstrap
    (function bootstrapV6() {
      try {
        if (typeof OFFICIAL_LOGO_URI === 'string' && OFFICIAL_LOGO_URI) {
          document.querySelectorAll('img[data-dept-logo="1"]').forEach(el => {
            if (!el.getAttribute('src')) el.src = OFFICIAL_LOGO_URI;
          });
        }
      } catch (e) {}
      try { syncBranding(); } catch (e) {}
      let savedTheme = 'light';
      try { savedTheme = localStorage.getItem(THEME_KEY) || 'light'; } catch (e) {}
      try { applyTheme(savedTheme); } catch (e) {}
      try { renderQuickLogins(); } catch (e) {}
      const verifyCode = getQrVerifyParam();
      if (verifyCode) {
        window.__activeQrVerifyCode = verifyCode;
        try { renderQrVerifyView(verifyCode); } catch (e) {}
      }
      try { if (window.lucide) lucide.createIcons(); } catch (e) {}
      try { initCloudSync(); } catch (e) {}
    })();

// === V8.5: التنقل السريع للجوال ووضع العرض الكامل ===
function v85UpdateBottomNav() {
  const bar = document.getElementById('v85-bottom-nav');
  if (!bar) return;
  if (!currentUser) { bar.classList.add('hidden'); return; }
  bar.classList.remove('hidden');
  const isHome = ['dashboard', 'school_inbox', 'staff_home'].includes(activeTab);
  const isMail = ['incoming', 'outgoing', 'school_upload'].includes(activeTab);
  const isTrk = activeTab === 'tracker';
  bar.querySelectorAll('.v85-bnav-btn').forEach(b => b.classList.remove('active'));
  if (isHome) bar.querySelector('[data-btab="home"]')?.classList.add('active');
  else if (isMail) bar.querySelector('[data-btab="mail"]')?.classList.add('active');
  else if (isTrk) bar.querySelector('[data-btab="tracker"]')?.classList.add('active');
}

function v85GoQuick(key) {
  if (!currentUser) return;
  if (key === 'home') {
    activeTab = currentUser.role === 'school' ? 'school_inbox' : (['teacher', 'instructor', 'staff'].includes(currentUser.role) ? 'staff_home' : 'dashboard');
  } else if (key === 'mail') {
    activeTab = currentUser.role === 'school' ? 'school_upload' : (['teacher', 'instructor', 'staff'].includes(currentUser.role) ? 'school_upload' : 'incoming');
  } else if (key === 'tracker') {
    activeTab = 'tracker';
  }
  if (typeof renderSidebar === 'function') renderSidebar();
  if (typeof renderCurrentTab === 'function') renderCurrentTab();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function v85ToggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
}

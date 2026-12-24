-- =====================================================================
-- خطوة أمان إضافية اختيارية لقاعدة بيانات Supabase (SQL Editor)
-- تساعدك على تفعيل RLS ومنع قراءة جدول users مباشرة من خارج التطبيق
-- ملاحظة: التطبيق V6 يعمل فوراً مع جدولك الحالي بتشفير SHA-256 للمستخدمين
-- شغّل هذا السكربت فقط عند انتقالك للمصادقة من الخادم (Server-Side RPC)
-- =====================================================================

-- 1. تفعيل فهارس الأداء لتسريع الاستعلامات
CREATE INDEX IF NOT EXISTS idx_letters_updated_at ON public.letters (updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_created_at ON public.audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON public.messages (created_at DESC);

-- 2. مثال لتفعيل Row Level Security (راجع السياسات قبل التطبيق على الإنتاج)
-- ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.letters ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 3. دالة تحقق آمنة من تسجيل الدخول على الخادم (بدون إرسال كلمات المرور للواجهة)
-- CREATE OR REPLACE FUNCTION public.verify_app_login(p_username text, p_password_hash text)
-- RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER AS $$
-- DECLARE v_user jsonb;
-- BEGIN
--   SELECT data - 'password' INTO v_user
--   FROM public.users
--   WHERE lower(data->>'username') = lower(trim(p_username))
--     AND data->>'password' = p_password_hash
--   LIMIT 1;
--   RETURN v_user;
-- END;
-- $$;

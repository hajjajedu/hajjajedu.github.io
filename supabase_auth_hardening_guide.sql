-- =====================================================================
-- قسم تربية الحجاج — دليل الإغلاق الأمني الكامل (Supabase Auth + RLS)
-- هذا الملف مرجعي: طبّقه بعد ما تنتهي من إنشاء حسابات Supabase Auth
-- للمدير ومسؤولي الوحدات والمدارس (لا تشغّله قبل نقل الدخول إلى Auth).
-- =====================================================================

-- 1. جدول ربط مستخدمي Supabase Auth بأدوار القسم
CREATE TABLE IF NOT EXISTS public.user_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('manager', 'division', 'school', 'teacher', 'instructor', 'staff')),
  entity_id text,
  display_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- 2. دالة مساعدة لمعرفة دور المستخدم الحالي
CREATE OR REPLACE FUNCTION public.current_app_role()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT role FROM public.user_profiles WHERE user_id = auth.uid();
$$;

-- 3. مثال على تشديد السياسات لمدير القسم والوحدات (بدل USING (true)):
-- DROP POLICY IF EXISTS "ops_inventory_all" ON public.ops_inventory;
-- CREATE POLICY "ops_inventory_auth_read" ON public.ops_inventory
--   FOR SELECT TO authenticated USING (true);
-- CREATE POLICY "ops_inventory_mgr_write" ON public.ops_inventory
--   FOR ALL TO authenticated
--   USING (public.current_app_role() IN ('manager', 'division'))
--   WITH CHECK (public.current_app_role() IN ('manager', 'division'));

-- 4. نفس المبدأ لـ Storage bucket (attachments):
-- اسمح فقط للمستخدمين المسجلين برفع وقراءة الصور والمرفقات.

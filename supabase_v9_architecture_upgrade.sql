-- =====================================================================
-- قسم تربية الحجاج — ترقية قاعدة البيانات لإصدار V9.0
-- شغّل هذا الملف مرة واحدة في: Supabase -> SQL Editor -> Run
-- الهدف: فصل بيانات العمليات (الملاك، الصيانة، الإجازات، الإحصاءات، التجهيزات)
-- عن صف settings لمنع تعارض الحفظ عند عمل أكثر من وحدة بنفس الوقت.
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.ops_staffing (
  id text PRIMARY KEY,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ops_maintenance (
  id text PRIMARY KEY,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ops_leaves (
  id text PRIMARY KEY,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ops_stats (
  id text PRIMARY KEY,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ops_inventory (
  id text PRIMARY KEY,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- تفعيل RLS على الجداول الجديدة
ALTER TABLE public.ops_staffing ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_maintenance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_leaves ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_inventory ENABLE ROW LEVEL SECURITY;

-- ملاحظة أمنية مهمة:
-- لإطلاق فوري متوافق مع الواجهة الحالية، يمكنك تفعيل سياسات القراءة/الكتابة المؤقتة
-- ثم تقييدها لاحقاً بعد الانتقال الكامل إلى Supabase Auth.
DROP POLICY IF EXISTS "ops_staffing_all" ON public.ops_staffing;
CREATE POLICY "ops_staffing_all" ON public.ops_staffing FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "ops_maintenance_all" ON public.ops_maintenance;
CREATE POLICY "ops_maintenance_all" ON public.ops_maintenance FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "ops_leaves_all" ON public.ops_leaves;
CREATE POLICY "ops_leaves_all" ON public.ops_leaves FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "ops_stats_all" ON public.ops_stats;
CREATE POLICY "ops_stats_all" ON public.ops_stats FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "ops_inventory_all" ON public.ops_inventory;
CREATE POLICY "ops_inventory_all" ON public.ops_inventory FOR ALL USING (true) WITH CHECK (true);

-- =====================================================================
-- قسم تربية الحجاج — ملف إعداد قاعدة البيانات الموحّد (V11.0)
-- شغّل هذا الملف مرة واحدة من: Supabase -> SQL Editor -> Run
-- جميع الأوامر آمنة وقابلة لإعادة التشغيل (idempotent) ولا تمسح بياناتك.
-- ملاحظة: لا يتغيّر الرمز السري لوحدة المتابعة إذا كان مضافاً مسبقاً.
-- (الدليل المرجعي للانتقال المستقبلي إلى Supabase Auth: supabase_auth_hardening_guide.sql)
-- =====================================================================

-- 1) فهارس الأداء للجداول الأساسية
CREATE INDEX IF NOT EXISTS idx_letters_updated_at ON public.letters (updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_created_at ON public.audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON public.messages (created_at DESC);

-- 2) جداول العمليات المنفصلة (الملاك، الصيانة، الإجازات، الإحصاءات، التجهيزات)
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

ALTER TABLE public.ops_staffing ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_maintenance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_leaves ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_inventory ENABLE ROW LEVEL SECURITY;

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

-- 3) دالة التحقق الإلكتروني الفوري من الكتب الرسمية عبر QR
CREATE OR REPLACE FUNCTION public.verify_letter(p_code text)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'id', l.id,
    'bookNo', COALESCE(l.data->>'bookNo', l.book_no),
    'bookDate', COALESCE(l.data->>'bookDate', ''),
    'direction', COALESCE(l.data->>'direction', l.direction),
    'status', COALESCE(l.data->>'status', ''),
    'subject', COALESCE(l.data->>'subject', ''),
    'fromName', COALESCE(l.data->>'fromName', ''),
    'toName', COALESCE(l.data->>'toName', ''),
    'endorsement', COALESCE(l.data->>'endorsement', ''),
    'verifyCode', COALESCE(l.data->>'verifyCode', '')
  )
  FROM public.letters l
  WHERE lower(trim(l.id)) = lower(trim(p_code))
     OR lower(trim(l.book_no)) = lower(trim(p_code))
     OR lower(trim(COALESCE(l.data->>'bookNo', ''))) = lower(trim(p_code))
     OR lower(trim(COALESCE(l.data->>'verifyCode', ''))) = lower(trim(p_code))
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.verify_letter(text) TO anon, authenticated;

-- 4) نظام الحضور والغياب لموظفي الديوان + QR الآمن
CREATE TABLE IF NOT EXISTS public.edu_attendance (
  day date NOT NULL,
  user_id text NOT NULL,
  name text NOT NULL,
  status text NOT NULL CHECK (status IN ('present','late','leave','absent')),
  note text,
  recorded_by text,
  PRIMARY KEY (day, user_id)
);

GRANT USAGE ON SCHEMA public TO anon;
GRANT SELECT ON public.edu_attendance TO anon;

CREATE TABLE IF NOT EXISTS public.edu_att_config (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  pin text NOT NULL,
  secret text NOT NULL DEFAULT gen_random_uuid()::text,
  late_after time NOT NULL DEFAULT '08:30'
);

-- تنبيه: إذا كنت قد غيّرت الرمز مسبقاً فلن يتأثر بفضل ON CONFLICT DO NOTHING.
-- لتثبيت رمز جديد أول مرة فقط، استبدل القيمة قبل التشغيل (8 خانات على الأقل).
INSERT INTO public.edu_att_config (pin) VALUES ('PUT-YOUR-STRONG-PIN-HERE')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.edu_att_devices (
  user_id text PRIMARY KEY,
  device text NOT NULL UNIQUE
);

ALTER TABLE public.edu_att_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.edu_att_devices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.edu_att_config, public.edu_att_devices FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.edu_attendance FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.att_check_pin(p_pin text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM edu_att_config WHERE pin = p_pin) THEN
    RAISE EXCEPTION 'BAD_PIN';
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.att_code(p_pin text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM att_check_pin(p_pin);
  RETURN (SELECT md5(secret || floor(extract(epoch FROM now()) / 30)::text) FROM edu_att_config);
END $$;

CREATE OR REPLACE FUNCTION public.att_checkin(p_code text, p_user text, p_name text, p_device text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c edu_att_config;
  w bigint := floor(extract(epoch FROM now()) / 30);
  local_now timestamp := now() AT TIME ZONE 'Asia/Baghdad';
  s text;
BEGIN
  SELECT * INTO c FROM edu_att_config;
  IF p_code IS NULL OR p_code NOT IN (md5(c.secret || w::text), md5(c.secret || (w - 1)::text)) THEN
    RAISE EXCEPTION 'EXPIRED';
  END IF;
  INSERT INTO edu_att_devices VALUES (p_user, p_device) ON CONFLICT DO NOTHING;
  IF NOT EXISTS (SELECT 1 FROM edu_att_devices WHERE user_id = p_user AND device = p_device) THEN
    RAISE EXCEPTION 'DEVICE';
  END IF;
  s := CASE WHEN local_now::time > c.late_after THEN 'late' ELSE 'present' END;
  INSERT INTO edu_attendance VALUES (local_now::date, p_user, p_name, s, 'QR ' || to_char(local_now, 'HH24:MI'), p_name)
  ON CONFLICT (day, user_id) DO NOTHING;
  IF NOT FOUND THEN RETURN 'exists'; END IF;
  RETURN s;
END $$;

CREATE OR REPLACE FUNCTION public.att_save(p_pin text, p_rows jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM att_check_pin(p_pin);
  INSERT INTO edu_attendance
  SELECT * FROM jsonb_populate_recordset(NULL::edu_attendance, p_rows)
  ON CONFLICT (day, user_id) DO UPDATE
    SET name = excluded.name, status = excluded.status, note = excluded.note, recorded_by = excluded.recorded_by;
END $$;

CREATE OR REPLACE FUNCTION public.att_reset_device(p_pin text, p_user text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM att_check_pin(p_pin);
  DELETE FROM edu_att_devices WHERE user_id = p_user;
END $$;

GRANT EXECUTE ON FUNCTION public.att_code(text), public.att_checkin(text, text, text, text), public.att_save(text, jsonb), public.att_reset_device(text, text) TO anon, authenticated;

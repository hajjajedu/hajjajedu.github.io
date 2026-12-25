-- دالة التحقق الإلكتروني الفوري من الكتب الرسمية عبر QR (قسم تربية الحجاج)
-- انسخ هذا الكود وشغّله مرة واحدة داخل Supabase -> SQL Editor -> Run
-- ترجّع الدالة فقط بيانات التحقق الأساسية (بدون مرفقات أو ملاحظات سرية)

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

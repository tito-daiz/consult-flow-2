ALTER TABLE public.students
ADD COLUMN IF NOT EXISTS graduation_report jsonb;

COMMENT ON COLUMN public.students.graduation_report IS
  'Graduation report (guidebook item 19): the auto-drafted before/after summary plus the CSM''s edited version, saved timestamp, and reviewed flag.';
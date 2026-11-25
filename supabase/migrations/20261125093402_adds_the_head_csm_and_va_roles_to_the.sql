ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'head_csm';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'va';

ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS va_tasks jsonb DEFAULT '[]'::jsonb;
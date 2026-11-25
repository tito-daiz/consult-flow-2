ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS approvals jsonb DEFAULT '[]'::jsonb;
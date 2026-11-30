ALTER TABLE public.homework
  ADD COLUMN IF NOT EXISTS feedback_edited_by text,
  ADD COLUMN IF NOT EXISTS feedback_edited_at timestamptz;
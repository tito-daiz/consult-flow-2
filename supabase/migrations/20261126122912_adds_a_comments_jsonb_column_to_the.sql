ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS comments jsonb;

COMMENT ON COLUMN public.students.comments IS
  'ClickUp-style profile comments (Step 5): array of {id, text, by, byName, byRole, at, target?}';
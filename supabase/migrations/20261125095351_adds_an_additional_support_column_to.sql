ALTER TABLE public.students
ADD COLUMN IF NOT EXISTS additional_support jsonb;

COMMENT ON COLUMN public.students.additional_support IS
  'Additional support (guidebook item 20): an eligibility pack for management review, then a 3-month tracking mode that keeps the private group and agreed access open while progress and outcomes continue to be tracked.';
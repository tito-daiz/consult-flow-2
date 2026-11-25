ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS closer_notes text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS onboarding_form_answers jsonb DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS instalments jsonb DEFAULT NULL;
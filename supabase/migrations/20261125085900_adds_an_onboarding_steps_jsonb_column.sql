ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS onboarding_steps jsonb DEFAULT NULL;

COMMENT ON COLUMN public.students.onboarding_steps IS
  'Six onboarding-tracker steps (guidebook section 03): key=step name, value=ISO timestamp when completed.';
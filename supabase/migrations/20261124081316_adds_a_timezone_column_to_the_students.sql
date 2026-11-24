ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS timezone text;
COMMENT ON COLUMN public.students.timezone IS 'The student''s IANA time zone (e.g. America/New_York), used for calendar booking and call-time display. Auto-detected on first login, editable in onboarding.';
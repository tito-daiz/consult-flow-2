ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS consent_growth jsonb DEFAULT NULL;

COMMENT ON COLUMN public.students.consent_growth IS
  'Consent and growth panel (guidebook item 22): consent records, growth signals (auto-blocked for Yellow/Red), and referrals with the 1.5% reward for Finance.';
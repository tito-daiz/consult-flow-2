ALTER TABLE public.students
ADD COLUMN IF NOT EXISTS offboarding_checklist jsonb;

COMMENT ON COLUMN public.students.offboarding_checklist IS
  'Offboarding checklist (guidebook item 21): the graduation checklist — steps, final status (graduated / graduated with additional support / unresolved and escalated), next owner, and final follow-up date.';
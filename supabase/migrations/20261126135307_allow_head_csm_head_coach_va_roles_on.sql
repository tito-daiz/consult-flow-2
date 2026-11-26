ALTER TABLE public.staff
  DROP CONSTRAINT IF EXISTS staff_role_check;

ALTER TABLE public.staff
  ADD CONSTRAINT staff_role_check
  CHECK (role = ANY (ARRAY['coach'::app_role, 'csm'::app_role, 'admin'::app_role, 'head_csm'::app_role, 'head_coach'::app_role, 'va'::app_role]));
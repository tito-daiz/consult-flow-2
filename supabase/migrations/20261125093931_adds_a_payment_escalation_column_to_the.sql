ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS payment_escalation jsonb DEFAULT NULL;
-- A19: Refund case files — one record per refund case holding chats,
--      recordings and notes. Stored as JSONB on the student.
ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS refund_cases jsonb DEFAULT '[]'::jsonb;

-- A21: Head Coach role — a senior coach who sees all coaches' students.
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'head_coach';

-- A23: Multi-program support — a program_key column so content and data can
--      be swapped for another program. Defaults to the current program.
ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS program_key text DEFAULT 'khallek_msaytar';
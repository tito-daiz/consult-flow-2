-- Stage 2-C: updated_at column for optimistic concurrency control on the
-- students table. Every UPDATE sets updated_at = now() via a trigger, so
-- persistStudentDiff can detect concurrent modifications by comparing the
-- loaded updated_at against the current DB value. If they differ, the write
-- is rejected and the handler re-fetches + re-applies.
ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS students_set_updated_at ON public.students;
CREATE TRIGGER students_set_updated_at
  BEFORE UPDATE ON public.students
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Stage 2-C: head roles can INSERT messages into student_messages (they can
-- reply in the thread for their team). The earlier migration created the
-- table with student/coach/csm insert policies; this adds head role inserts.
CREATE POLICY "messages head_csm insert"
  ON public.student_messages FOR INSERT TO authenticated
  WITH CHECK (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.csm_id
      WHERE st.role = 'csm'
    )
    AND public.has_role(auth.uid(), 'head_csm')
  );

CREATE POLICY "messages head_coach insert"
  ON public.student_messages FOR INSERT TO authenticated
  WITH CHECK (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.coach_id
      WHERE st.role = 'coach'
    )
    AND public.has_role(auth.uid(), 'head_coach')
  );
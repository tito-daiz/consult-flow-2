-- Coaches, CSMs, and admins upsert homework rows (e.g. when adding coach
-- feedback to a student's existing submission). PostgREST runs an upsert as
-- INSERT ... ON CONFLICT, which evaluates the INSERT policy's WITH CHECK —
-- not the UPDATE policy. The existing student-only INSERT policy blocked
-- coaches with "new row violates row-level security policy". These policies
-- let staff upsert homework for their assigned students.

CREATE POLICY "homework coach insert"
  ON public.homework
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id IN (
      SELECT s.id
      FROM students s
      JOIN staff st ON st.id = s.coach_id
      WHERE st.user_id = auth.uid()
    )
  );

CREATE POLICY "homework csm insert"
  ON public.homework
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id IN (
      SELECT s.id
      FROM students s
      JOIN staff st ON st.id = s.csm_id
      WHERE st.user_id = auth.uid()
    )
  );

CREATE POLICY "homework admin insert"
  ON public.homework
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
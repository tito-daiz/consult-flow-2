-- 1. HEADS ARE VIEW-ONLY ON HOMEWORK: drop the head_coach UPDATE policy.
--    Heads (Head Coach, Head of CSMs) can read homework but must not edit it
--    (per Rana). The head_csm never had an update policy; head_coach did — remove it.
DROP POLICY IF EXISTS "homework head_coach update" ON public.homework;

-- 2. CSMs LOG SESSION NOTES: logSessionNote is a STAFF_MUTATION used by both
--    coaches and CSMs (call-workspace / profile-actions). Coaches already had
--    a session_notes INSERT policy; CSMs did not — so a CSM saving a session
--    note hit "new row violates row-level security policy". Add it.
CREATE POLICY "session_notes csm insert"
  ON public.session_notes
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id IN (
      SELECT s.id
      FROM students s
      JOIN staff st ON st.id = s.csm_id
      WHERE st.user_id = auth.uid()
    )
  );

-- 3. STAFF ADD WINS: addWin is a STUDENT_MUTATION (students log their own wins)
--    but staff may also add wins for assigned students. The wins table only had
--    a student INSERT policy — a coach/CSM adding a win for a student would be
--    rejected. Add coach, csm, and admin INSERT policies.
CREATE POLICY "wins coach insert"
  ON public.wins
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id IN (
      SELECT s.id
      FROM students s
      JOIN staff st ON st.id = s.coach_id
      WHERE st.user_id = auth.uid()
    )
  );

CREATE POLICY "wins csm insert"
  ON public.wins
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id IN (
      SELECT s.id
      FROM students s
      JOIN staff st ON st.id = s.csm_id
      WHERE st.user_id = auth.uid()
    )
  );

CREATE POLICY "wins admin insert"
  ON public.wins
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- 4. COACHES READ TIME REQUESTS: a coach's student can request a coaching-time
--    change; the coach needs to see it. The time_requests table had no coach
--    read policy — only student, csm, head, and admin. Add it.
CREATE POLICY "time_requests coach read"
  ON public.time_requests
  FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id
      FROM students s
      JOIN staff st ON st.id = s.coach_id
      WHERE st.user_id = auth.uid()
    )
  );
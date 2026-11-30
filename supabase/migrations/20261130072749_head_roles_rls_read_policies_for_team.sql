-- Add head_csm and head_coach to the app_role enum (head_coach not yet present).
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'head_coach';

-- ---------- Students: head_csm sees CSM-team students; head_coach sees coach-team students ----------
-- Head of CSMs: all students whose CSM is a CSM they oversee. For the pilot,
-- every head_csm can read all students assigned to any CSM (team membership
-- is not yet modelled per-head). This keeps CSM-team data visible to both heads.
CREATE POLICY "students head_csm read"
  ON public.students FOR SELECT TO authenticated
  USING (
    csm_id IN (SELECT id FROM public.staff WHERE role = 'csm')
    AND public.has_role(auth.uid(), 'head_csm')
  );

-- Head Coach: all students whose coach is a coach they oversee. For the pilot,
-- every head_coach can read all students assigned to any coach.
CREATE POLICY "students head_coach read"
  ON public.students FOR SELECT TO authenticated
  USING (
    coach_id IN (SELECT id FROM public.staff WHERE role = 'coach')
    AND public.has_role(auth.uid(), 'head_coach')
  );

-- Head of CSMs can update CSM-team students (reassign, approvals, comments).
CREATE POLICY "students head_csm update"
  ON public.students FOR UPDATE TO authenticated
  USING (
    csm_id IN (SELECT id FROM public.staff WHERE role = 'csm')
    AND public.has_role(auth.uid(), 'head_csm')
  )
  WITH CHECK (
    csm_id IN (SELECT id FROM public.staff WHERE role = 'csm')
    AND public.has_role(auth.uid(), 'head_csm')
  );

-- Head Coach can update coach-team students.
CREATE POLICY "students head_coach update"
  ON public.students FOR UPDATE TO authenticated
  USING (
    coach_id IN (SELECT id FROM public.staff WHERE role = 'coach')
    AND public.has_role(auth.uid(), 'head_coach')
  )
  WITH CHECK (
    coach_id IN (SELECT id FROM public.staff WHERE role = 'coach')
    AND public.has_role(auth.uid(), 'head_coach')
  );

-- ---------- Homework: heads read their team's students' homework ----------
CREATE POLICY "homework head_csm read"
  ON public.homework FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.csm_id
      WHERE st.role = 'csm'
    )
    AND public.has_role(auth.uid(), 'head_csm')
  );

CREATE POLICY "homework head_coach read"
  ON public.homework FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.coach_id
      WHERE st.role = 'coach'
    )
    AND public.has_role(auth.uid(), 'head_coach')
  );

-- Head Coach can edit homework reviews (approve/edit feedback) for their team.
CREATE POLICY "homework head_coach update"
  ON public.homework FOR UPDATE TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.coach_id
      WHERE st.role = 'coach'
    )
    AND public.has_role(auth.uid(), 'head_coach')
  );

-- ---------- Session notes: heads read their team's notes ----------
CREATE POLICY "session_notes head_csm read"
  ON public.session_notes FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.csm_id
      WHERE st.role = 'csm'
    )
    AND public.has_role(auth.uid(), 'head_csm')
  );

CREATE POLICY "session_notes head_coach read"
  ON public.session_notes FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.coach_id
      WHERE st.role = 'coach'
    )
    AND public.has_role(auth.uid(), 'head_coach')
  );

-- ---------- Interventions: heads read their team's interventions ----------
CREATE POLICY "interventions head_csm read"
  ON public.interventions FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.csm_id
      WHERE st.role = 'csm'
    )
    AND public.has_role(auth.uid(), 'head_csm')
  );

CREATE POLICY "interventions head_coach read"
  ON public.interventions FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.coach_id
      WHERE st.role = 'coach'
    )
    AND public.has_role(auth.uid(), 'head_coach')
  );

-- ---------- Wins: heads read their team's wins ----------
CREATE POLICY "wins head_csm read"
  ON public.wins FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.csm_id
      WHERE st.role = 'csm'
    )
    AND public.has_role(auth.uid(), 'head_csm')
  );

CREATE POLICY "wins head_coach read"
  ON public.wins FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.coach_id
      WHERE st.role = 'coach'
    )
    AND public.has_role(auth.uid(), 'head_coach')
  );

-- ---------- Feedback ratings: heads read their team's ratings ----------
CREATE POLICY "feedback head_csm read"
  ON public.feedback_ratings FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.csm_id
      WHERE st.role = 'csm'
    )
    AND public.has_role(auth.uid(), 'head_csm')
  );

CREATE POLICY "feedback head_coach read"
  ON public.feedback_ratings FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.coach_id
      WHERE st.role = 'coach'
    )
    AND public.has_role(auth.uid(), 'head_coach')
  );

-- ---------- Time requests: heads read their team's time requests ----------
CREATE POLICY "time_requests head_csm read"
  ON public.time_requests FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.csm_id
      WHERE st.role = 'csm'
    )
    AND public.has_role(auth.uid(), 'head_csm')
  );

CREATE POLICY "time_requests head_coach read"
  ON public.time_requests FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.coach_id
      WHERE st.role = 'coach'
    )
    AND public.has_role(auth.uid(), 'head_coach')
  );
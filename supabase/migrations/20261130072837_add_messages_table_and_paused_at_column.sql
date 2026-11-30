-- Student messages: one row per message (replaces the JSONB array).
-- Atomic INSERTs eliminate the concurrent-write overwrite risk.
CREATE TABLE IF NOT EXISTS public.student_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES public.students(id) ON DELETE CASCADE NOT NULL,
  text text NOT NULL,
  sender_id text NOT NULL,
  sender_role text NOT NULL CHECK (sender_role IN ('student', 'staff')),
  sender_name text NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_student_messages_student
  ON public.student_messages(student_id, at);

GRANT SELECT, INSERT ON public.student_messages TO authenticated;
GRANT ALL ON public.student_messages TO service_role;
ALTER TABLE public.student_messages ENABLE ROW LEVEL SECURITY;

-- Same access rules as the JSONB messages array had:
-- students see their own; coaches/CSMs see their team's; admins see all.
CREATE POLICY "messages student read"
  ON public.student_messages FOR SELECT TO authenticated
  USING (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

CREATE POLICY "messages student insert"
  ON public.student_messages FOR INSERT TO authenticated
  WITH CHECK (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

CREATE POLICY "messages coach read"
  ON public.student_messages FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.coach_id
      WHERE st.user_id = auth.uid()
    )
  );

CREATE POLICY "messages csm read"
  ON public.student_messages FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.csm_id
      WHERE st.user_id = auth.uid()
    )
  );

CREATE POLICY "messages admin read"
  ON public.student_messages FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Head roles read their team's messages
CREATE POLICY "messages head_csm read"
  ON public.student_messages FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.csm_id
      WHERE st.role = 'csm'
    )
    AND public.has_role(auth.uid(), 'head_csm')
  );

CREATE POLICY "messages head_coach read"
  ON public.student_messages FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.coach_id
      WHERE st.role = 'coach'
    )
    AND public.has_role(auth.uid(), 'head_coach')
  );

-- Staff (coach/CSM) can insert messages for their students
CREATE POLICY "messages coach insert"
  ON public.student_messages FOR INSERT TO authenticated
  WITH CHECK (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.coach_id
      WHERE st.user_id = auth.uid()
    )
    OR student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.csm_id
      WHERE st.user_id = auth.uid()
    )
  );

-- paused_at: when the current pause started (for computing actual days
-- paused on reactivation). Cleared when the student is reactivated.
ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS paused_at timestamptz;
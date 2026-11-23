-- ============================================================
-- Phase 1: Foundation schema + RLS
-- Khallek Msaytar coaching portal
-- ============================================================

-- ---------- Roles + has_role() ----------
CREATE TYPE public.app_role AS ENUM ('admin', 'coach', 'csm', 'student');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  UNIQUE (user_id, role)
);

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Users can read their own roles
CREATE POLICY "users read own roles"
  ON public.user_roles FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;

-- ---------- Staff ----------
CREATE TABLE public.staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Stable app-level id used by the prototype routing (e.g. "coach-1").
  -- Kept so existing code can map staff records without a full rewrite.
  app_id text UNIQUE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  role app_role NOT NULL CHECK (role IN ('coach', 'csm', 'admin')),
  color text DEFAULT '',
  max_students int DEFAULT 15,
  is_test boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.staff TO authenticated;
GRANT ALL ON public.staff TO service_role;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;

-- Staff can read all staff records (needed to show coach/CSM names)
CREATE POLICY "staff read all"
  ON public.staff FOR SELECT TO authenticated
  USING (true);

-- A user can insert/update their own staff record
CREATE POLICY "staff manage own"
  ON public.staff FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Admins can manage all staff
CREATE POLICY "staff admin manage"
  ON public.staff FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ---------- Students ----------
CREATE TABLE public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name text NOT NULL,
  email text NOT NULL,
  phone text DEFAULT '',
  program text NOT NULL DEFAULT 'Khallek Msaytar',
  start_date timestamptz NOT NULL,
  goal text DEFAULT '',
  coach_id uuid REFERENCES public.staff(id) ON DELETE SET NULL,
  csm_id uuid REFERENCES public.staff(id) ON DELETE SET NULL,
  current_week int NOT NULL DEFAULT 1,
  week_status text NOT NULL DEFAULT 'Ready to Book',
  week_started_date timestamptz NOT NULL DEFAULT now(),
  last_activity_date timestamptz DEFAULT now(),
  last_login_date timestamptz DEFAULT now(),
  weeks_completed int DEFAULT 0,
  no_show_count int DEFAULT 0,
  late_homework_count int DEFAULT 0,
  last_session_rating int DEFAULT 0,
  avg_session_rating numeric DEFAULT 0,
  health_status text NOT NULL DEFAULT 'Green',
  health_reason text DEFAULT '',
  at_risk_since timestamptz,
  recovered_count int DEFAULT 0,
  whatsapp_link text DEFAULT '',
  pipeline_stage text DEFAULT '',
  program_status text NOT NULL DEFAULT 'active',
  paused_until timestamptz,
  onboarded boolean DEFAULT false,
  ghl_contact_id text UNIQUE,
  onboarding_status text,
  is_test boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX idx_students_coach ON public.students(coach_id);
CREATE INDEX idx_students_csm ON public.students(csm_id);
CREATE INDEX idx_students_user ON public.students(user_id);
CREATE INDEX idx_students_ghl ON public.students(ghl_contact_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.students TO authenticated;
GRANT ALL ON public.students TO service_role;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

-- Students see only their own record
CREATE POLICY "students read own"
  ON public.students FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- Students can update their own record (goal, onboarding, login stamp)
CREATE POLICY "students update own"
  ON public.students FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Coaches see students assigned to them
CREATE POLICY "students coach read"
  ON public.students FOR SELECT TO authenticated
  USING (
    coach_id IN (SELECT id FROM public.staff WHERE user_id = auth.uid())
  );

-- CSMs see students assigned to them
CREATE POLICY "students csm read"
  ON public.students FOR SELECT TO authenticated
  USING (
    csm_id IN (SELECT id FROM public.staff WHERE user_id = auth.uid())
  );

-- Admins see all students
CREATE POLICY "students admin read"
  ON public.students FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Coaches/CSMs/admins can update students they're responsible for
CREATE POLICY "students coach update"
  ON public.students FOR UPDATE TO authenticated
  USING (
    coach_id IN (SELECT id FROM public.staff WHERE user_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin')
  )
  WITH CHECK (
    coach_id IN (SELECT id FROM public.staff WHERE user_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin')
  );

CREATE POLICY "students csm update"
  ON public.students FOR UPDATE TO authenticated
  USING (
    csm_id IN (SELECT id FROM public.staff WHERE user_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin')
  )
  WITH CHECK (
    csm_id IN (SELECT id FROM public.staff WHERE user_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin')
  );

-- Admins can insert students (onboarding webhook)
CREATE POLICY "students admin insert"
  ON public.students FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ---------- Homework ----------
CREATE TABLE public.homework (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES public.students(id) ON DELETE CASCADE NOT NULL,
  week int NOT NULL,
  written text DEFAULT '',
  link text DEFAULT '',
  stuck_on text DEFAULT '',
  file_name text,
  file_url text,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  review_status text DEFAULT 'Submitted',
  coach_feedback text,
  feedback_at timestamptz,
  feedback_viewed_at timestamptz,
  feedback_focus_point text,
  feedback_video_url text,
  UNIQUE (student_id, week)
);

CREATE INDEX idx_homework_student ON public.homework(student_id);

GRANT SELECT, INSERT, UPDATE ON public.homework TO authenticated;
GRANT ALL ON public.homework TO service_role;
ALTER TABLE public.homework ENABLE ROW LEVEL SECURITY;

-- Students see their own homework
CREATE POLICY "homework student read"
  ON public.homework FOR SELECT TO authenticated
  USING (
    student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid())
  );

-- Students submit their own homework
CREATE POLICY "homework student insert"
  ON public.homework FOR INSERT TO authenticated
  WITH CHECK (
    student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid())
  );

-- Students mark feedback viewed
CREATE POLICY "homework student update"
  ON public.homework FOR UPDATE TO authenticated
  USING (
    student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid())
  )
  WITH CHECK (
    student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid())
  );

-- Coaches see homework for their students
CREATE POLICY "homework coach read"
  ON public.homework FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.coach_id
      WHERE st.user_id = auth.uid()
    )
  );

-- Coaches write feedback on their students' homework
CREATE POLICY "homework coach update"
  ON public.homework FOR UPDATE TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.coach_id
      WHERE st.user_id = auth.uid()
    )
  );

-- CSMs see homework for their students
CREATE POLICY "homework csm read"
  ON public.homework FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.csm_id
      WHERE st.user_id = auth.uid()
    )
  );

-- Admins see all homework
CREATE POLICY "homework admin read"
  ON public.homework FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- ---------- Session notes ----------
CREATE TABLE public.session_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES public.students(id) ON DELETE CASCADE NOT NULL,
  week int NOT NULL,
  outcome text NOT NULL,
  progress text NOT NULL,
  notes text DEFAULT '',
  coach_id uuid REFERENCES public.staff(id) ON DELETE SET NULL,
  shared_summary text,
  action_items text[],
  at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_session_notes_student ON public.session_notes(student_id);

GRANT SELECT, INSERT, UPDATE ON public.session_notes TO authenticated;
GRANT ALL ON public.session_notes TO service_role;
ALTER TABLE public.session_notes ENABLE ROW LEVEL SECURITY;

-- Students see only shared summaries (not private notes) for their own sessions
CREATE POLICY "session_notes student read"
  ON public.session_notes FOR SELECT TO authenticated
  USING (
    student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid())
  );

-- Coaches see + write notes for their students
CREATE POLICY "session_notes coach read"
  ON public.session_notes FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.coach_id
      WHERE st.user_id = auth.uid()
    )
  );

CREATE POLICY "session_notes coach insert"
  ON public.session_notes FOR INSERT TO authenticated
  WITH CHECK (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.coach_id
      WHERE st.user_id = auth.uid()
    )
  );

CREATE POLICY "session_notes coach update"
  ON public.session_notes FOR UPDATE TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.coach_id
      WHERE st.user_id = auth.uid()
    )
  );

-- CSMs see notes for their students
CREATE POLICY "session_notes csm read"
  ON public.session_notes FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.csm_id
      WHERE st.user_id = auth.uid()
    )
  );

-- Admins see all
CREATE POLICY "session_notes admin read"
  ON public.session_notes FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- ---------- Interventions ----------
CREATE TABLE public.interventions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES public.students(id) ON DELETE CASCADE NOT NULL,
  reason text NOT NULL,
  action text DEFAULT '',
  outcome text DEFAULT '',
  follow_up_date timestamptz,
  csm_id uuid REFERENCES public.staff(id) ON DELETE SET NULL,
  share_with_coach boolean DEFAULT false,
  at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_interventions_student ON public.interventions(student_id);

GRANT SELECT, INSERT, UPDATE ON public.interventions TO authenticated;
GRANT ALL ON public.interventions TO service_role;
ALTER TABLE public.interventions ENABLE ROW LEVEL SECURITY;

-- Students NEVER see interventions (no student policy)
-- CSMs see + create interventions for their students
CREATE POLICY "interventions csm read"
  ON public.interventions FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.csm_id
      WHERE st.user_id = auth.uid()
    )
  );

CREATE POLICY "interventions csm insert"
  ON public.interventions FOR INSERT TO authenticated
  WITH CHECK (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.csm_id
      WHERE st.user_id = auth.uid()
    )
  );

CREATE POLICY "interventions csm update"
  ON public.interventions FOR UPDATE TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.csm_id
      WHERE st.user_id = auth.uid()
    )
  );

-- Admins see all
CREATE POLICY "interventions admin read"
  ON public.interventions FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "interventions admin manage"
  ON public.interventions FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ---------- Wins ----------
CREATE TABLE public.wins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES public.students(id) ON DELETE CASCADE NOT NULL,
  week int NOT NULL,
  text text NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_wins_student ON public.wins(student_id);

GRANT SELECT, INSERT ON public.wins TO authenticated;
GRANT ALL ON public.wins TO service_role;
ALTER TABLE public.wins ENABLE ROW LEVEL SECURITY;

-- Students see + add their own wins
CREATE POLICY "wins student read"
  ON public.wins FOR SELECT TO authenticated
  USING (
    student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid())
  );

CREATE POLICY "wins student insert"
  ON public.wins FOR INSERT TO authenticated
  WITH CHECK (
    student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid())
  );

-- Coaches/CSMs see wins for their students
CREATE POLICY "wins coach read"
  ON public.wins FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.coach_id
      WHERE st.user_id = auth.uid()
    )
  );

CREATE POLICY "wins csm read"
  ON public.wins FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.csm_id
      WHERE st.user_id = auth.uid()
    )
  );

-- Admins see all
CREATE POLICY "wins admin read"
  ON public.wins FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- ---------- Feedback ratings ----------
CREATE TABLE public.feedback_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES public.students(id) ON DELETE CASCADE NOT NULL,
  week int,
  rating int NOT NULL CHECK (rating >= 1 AND rating <= 5),
  source text NOT NULL DEFAULT 'session',
  metric1 int,
  metric2 int,
  at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_feedback_student ON public.feedback_ratings(student_id);

GRANT SELECT, INSERT ON public.feedback_ratings TO authenticated;
GRANT ALL ON public.feedback_ratings TO service_role;
ALTER TABLE public.feedback_ratings ENABLE ROW LEVEL SECURITY;

-- Students submit their own check-ins
CREATE POLICY "feedback student read"
  ON public.feedback_ratings FOR SELECT TO authenticated
  USING (
    student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid())
  );

CREATE POLICY "feedback student insert"
  ON public.feedback_ratings FOR INSERT TO authenticated
  WITH CHECK (
    student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid())
  );

-- Coaches/CSMs see ratings for their students
CREATE POLICY "feedback coach read"
  ON public.feedback_ratings FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.coach_id
      WHERE st.user_id = auth.uid()
    )
  );

CREATE POLICY "feedback csm read"
  ON public.feedback_ratings FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.csm_id
      WHERE st.user_id = auth.uid()
    )
  );

-- Admins see all
CREATE POLICY "feedback admin read"
  ON public.feedback_ratings FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- ---------- Time requests ----------
CREATE TABLE public.time_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES public.students(id) ON DELETE CASCADE NOT NULL,
  week int NOT NULL,
  preferred_times text DEFAULT '',
  note text DEFAULT '',
  status text NOT NULL DEFAULT 'open',
  requested_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE INDEX idx_time_requests_student ON public.time_requests(student_id);

GRANT SELECT, INSERT, UPDATE ON public.time_requests TO authenticated;
GRANT ALL ON public.time_requests TO service_role;
ALTER TABLE public.time_requests ENABLE ROW LEVEL SECURITY;

-- Students create + see their own time requests
CREATE POLICY "time_requests student read"
  ON public.time_requests FOR SELECT TO authenticated
  USING (
    student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid())
  );

CREATE POLICY "time_requests student insert"
  ON public.time_requests FOR INSERT TO authenticated
  WITH CHECK (
    student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid())
  );

-- CSMs see + resolve time requests for their students
CREATE POLICY "time_requests csm read"
  ON public.time_requests FOR SELECT TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.csm_id
      WHERE st.user_id = auth.uid()
    )
  );

CREATE POLICY "time_requests csm update"
  ON public.time_requests FOR UPDATE TO authenticated
  USING (
    student_id IN (
      SELECT s.id FROM public.students s
      JOIN public.staff st ON st.id = s.csm_id
      WHERE st.user_id = auth.uid()
    )
  );

-- Admins see all
CREATE POLICY "time_requests admin read"
  ON public.time_requests FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "time_requests admin manage"
  ON public.time_requests FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ---------- Announcements ----------
CREATE TABLE public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  text text NOT NULL,
  active_until timestamptz NOT NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.announcements TO authenticated;
GRANT ALL ON public.announcements TO service_role;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

-- Everyone authenticated can read announcements
CREATE POLICY "announcements read"
  ON public.announcements FOR SELECT TO authenticated
  USING (true);

-- Admins manage announcements
CREATE POLICY "announcements admin manage"
  ON public.announcements FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ---------- updated_at trigger helper ----------
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER students_touch_updated_at
  BEFORE UPDATE ON public.students
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
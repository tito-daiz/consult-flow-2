CREATE TABLE public.evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES public.students(id) ON DELETE SET NULL,
  target_staff_id uuid REFERENCES public.staff(id) ON DELETE SET NULL,
  target text NOT NULL CHECK (target IN ('coach','csm','program','materials','group_call')),
  rating smallint NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text,
  student_email text NOT NULL,
  student_name text NOT NULL DEFAULT '',
  submitted_at timestamptz NOT NULL DEFAULT now(),
  referral text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.evaluations TO authenticated;
GRANT ALL ON public.evaluations TO service_role;

ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Operations sees all evaluations"
  ON public.evaluations FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Head Coach sees coach evaluations"
  ON public.evaluations FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'head_coach') AND evaluations.target = 'coach');

CREATE POLICY "Head of CSMs sees CSM evaluations"
  ON public.evaluations FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'head_csm') AND evaluations.target = 'csm');

CREATE INDEX idx_evaluations_student_id ON public.evaluations (student_id);
CREATE INDEX idx_evaluations_target_staff_id ON public.evaluations (target_staff_id);
CREATE INDEX idx_evaluations_target ON public.evaluations (target);
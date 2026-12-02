-- Leadership (admin) can send messages to any student (they have
-- read-all access already; this closes the INSERT gap that blocked
-- ops leads from using the chat).
CREATE POLICY "messages admin insert"
  ON public.student_messages FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
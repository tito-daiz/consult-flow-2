-- Hard backstop: prevent duplicate student rows for the same email.
-- The app dedups on email before insert, but this guarantees data integrity
-- at the database level too. Lowercase comparison is handled in the app.
ALTER TABLE public.students
  ADD CONSTRAINT students_email_unique UNIQUE (email);
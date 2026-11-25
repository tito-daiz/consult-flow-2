ALTER TABLE public.students ADD COLUMN IF NOT EXISTS group_sessions jsonb DEFAULT NULL;

-- Add comment documenting the column
COMMENT ON COLUMN public.students.group_sessions IS 'Weekly live group session attendance (Ahmed Al-Qahtani). Array of { week, date, attendees: [studentId], loggedBy, loggedAt }. Stored as JSONB on the student. Counts toward the 80% attendance threshold when configured to include group sessions.';
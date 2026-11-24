-- Step 1a: complete the students schema with the nested single-valued
-- objects the app uses (bookedCall, coachFlag, manualUnlock, pauseRequest).
-- Stored as JSONB on the students row so RLS on students covers them with
-- no extra tables or policies. timeRequest already has its own table.

ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS booked_call jsonb,
  ADD COLUMN IF NOT EXISTS coach_flag jsonb,
  ADD COLUMN IF NOT EXISTS manual_unlock jsonb,
  ADD COLUMN IF NOT EXISTS pause_request jsonb;

-- backfill nulls are fine; these are optional per student.
-- Coach-confirmed program milestones (guidebook section 06, item 16).
-- The coach confirms CV and LinkedIn completion with a date from their
-- session notes. Stored as JSONB on the students table.
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS milestones jsonb DEFAULT NULL;
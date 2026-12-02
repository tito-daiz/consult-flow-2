-- Drop the CSM homework INSERT policy — CSMs don't write homework.
-- Feedback belongs to coaches only; CSMs keep read access.
-- (homework csm insert was unnecessary defensive padding.)
DROP POLICY IF EXISTS "homework csm insert" ON public.homework;
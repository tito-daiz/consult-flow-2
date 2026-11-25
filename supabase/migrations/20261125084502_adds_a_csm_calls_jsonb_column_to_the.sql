alter table public.students
  add column if not exists csm_calls jsonb default null;

comment on column public.students.csm_calls is
  'The six mandatory CSM calls (guidebook section 04), keyed by week (0, 2, 4, 7, 10, 12). Each call: { week, status: due|booked|done|late, slot?, bookedAt?, completedAt?, onTime? }.';
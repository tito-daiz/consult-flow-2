alter table public.students
  add column if not exists health_signals jsonb default null;

comment on column public.students.health_signals is
  'Seven guidebook health signals (communication, booking, attendance, homework, sentiment, payment, delivery) as JSONB. Each signal: { level: green|yellow|red|not_tracked, reason, at }.';
alter table public.students
  add column if not exists followups jsonb default null;

comment on column public.students.followups is
  'Twice-weekly CSM follow-ups (guidebook section 05). Array of: { id, kind: after_session|before_next, week, sessionWeek, status: draft|sent|replied|no_reply, draft, createdAt, sentAt?, repliedAt?, note? }. The 48-hour reply tracker feeds the communication health signal.';
import { useMemo, useState } from "react";
import {
  Users,
  Star,
  TrendingUp,
  CheckCircle2,
  X,
  ArrowRight,
  ChevronRight,
  Paperclip,
  FileText,
  Video,
  Flag,
  MessageSquare,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { studentsByCoach, coachMetrics } from "@/lib/metrics";
import { getWeekContent, TOTAL_WEEKS } from "@/lib/program-data";
import { daysSince } from "@/lib/demo-store";
import { HealthBadge, WeekStatusBadge } from "@/components/status";
import { cn } from "@/lib/utils";
import type { Student, CallOutcome, ProgressRating } from "@/lib/types";

const inputCls =
  "block w-full rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2";

export function CoachWorkspace({ staffId }: { staffId: string }) {
  const { state } = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"week" | "health">("week");

  const coach = state.staff.find((s) => s.id === staffId);
  const myStudents = useMemo(
    () => studentsByCoach(state.students, staffId),
    [state.students, staffId],
  );
  const metrics = useMemo(
    () => (coach ? coachMetrics(coach, myStudents, state.students) : null),
    [coach, myStudents, state.students],
  );

  const sorted = useMemo(() => {
    const order: Record<string, number> = { Red: 0, Yellow: 1, Green: 2 };
    return [...myStudents].sort((a, b) => {
      if (sortBy === "week") return a.currentWeek - b.currentWeek;
      return (order[a.healthStatus] ?? 0) - (order[b.healthStatus] ?? 0);
    });
  }, [myStudents, sortBy]);

  const upNext = myStudents.filter((s) => s.weekStatus === "Call Booked");
  const selected = selectedId ? state.students.find((s) => s.id === selectedId) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground">
          My Students
        </h1>
        <p className="mt-1 text-[15px] text-muted-foreground">
          You're coaching {myStudents.length} {myStudents.length === 1 ? "student" : "students"}.
        </p>
      </div>

      {metrics && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard
            label="Active students"
            value={String(metrics.activeStudents)}
            icon={<Users className="h-4 w-4" strokeWidth={1.75} />}
          />
          <StatCard
            label="Green health"
            value={`${metrics.greenPct}%`}
            icon={<CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />}
          />
          <StatCard
            label="Show rate"
            value={`${metrics.showRate}%`}
            icon={<TrendingUp className="h-4 w-4" strokeWidth={1.75} />}
          />
          <StatCard
            label="Avg rating"
            value={`${metrics.avgRating || "—"}/5`}
            icon={<Star className="h-4 w-4" strokeWidth={1.75} />}
          />
        </div>
      )}

      <Panel title="Your roster" action={<SortToggle sortBy={sortBy} setSortBy={setSortBy} />}>
        {sorted.length === 0 ? (
          <Empty text="No students assigned to you yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Student</th>
                  <th className="py-2 pr-3 font-medium">Week</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 pr-3 font-medium">Health</th>
                  <th className="py-2 pr-3 font-medium">Last activity</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => setSelectedId(s.id)}
                    className="cursor-pointer border-b border-border/60 transition-colors hover:bg-secondary/40"
                  >
                    <td className="py-3 pr-3 font-medium text-foreground">{s.name}</td>
                    <td className="py-3 pr-3 tabular-nums text-muted-foreground">
                      {s.currentWeek} / {TOTAL_WEEKS}
                    </td>
                    <td className="py-3 pr-3">
                      <WeekStatusBadge status={s.weekStatus} />
                    </td>
                    <td className="py-3 pr-3">
                      <HealthBadge status={s.healthStatus} size="sm" />
                    </td>
                    <td className="py-3 pr-3 tabular-nums text-muted-foreground">
                      {daysSince(s.lastActivityDate)}d ago
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {upNext.length > 0 && (
        <Panel title="Up next" subtitle="Students with a booked coaching call">
          <div className="space-y-2">
            {upNext.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-lg border border-border bg-secondary/30 px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <HealthBadge status={s.healthStatus} size="sm" />
                  <div>
                    <div className="text-sm font-medium text-foreground">{s.name}</div>
                    <div className="text-xs text-muted-foreground">Week {s.currentWeek}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {s.bookedCall && (
                    <a
                      href={s.bookedCall.videoLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-[13px] font-medium text-foreground transition-colors hover:opacity-70"
                    >
                      <Video className="h-4 w-4" strokeWidth={1.75} />
                      Join
                    </a>
                  )}
                  <button
                    onClick={() => setSelectedId(s.id)}
                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-foreground transition-colors hover:opacity-70"
                  >
                    Log outcome
                    <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {selected && <StudentDetailModal student={selected} onClose={() => setSelectedId(null)} />}
    </div>
  );
}

/* ---------- Student detail modal ---------- */

function StudentDetailModal({ student, onClose }: { student: Student; onClose: () => void }) {
  const { logSessionNote, addCoachFeedback, setCoachFlag, state } = useStore();
  const [outcome, setOutcome] = useState<CallOutcome>("Showed");
  const [progress, setProgress] = useState<ProgressRating>("On Track");
  const [notes, setNotes] = useState("");
  const [justLogged, setJustLogged] = useState(false);
  const [feedbackWeek, setFeedbackWeek] = useState<number | null>(null);
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackSaved, setFeedbackSaved] = useState<number | null>(null);
  const [flagOpen, setFlagOpen] = useState(false);
  const [flagNote, setFlagNote] = useState("");
  const [flagSent, setFlagSent] = useState(false);

  const weekContent = getWeekContent(student.currentWeek);
  const homeworks = Object.values(student.homework).sort((a, b) => b.week - a.week);
  const recentNotes = [...student.sessionNotes]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 5);
  const csm = state.staff.find((s) => s.id === student.csmId);
  const flagActive = student.coachFlag && !student.coachFlag.resolvedAt;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    logSessionNote(student.id, student.currentWeek, outcome, progress, notes.trim());
    setOutcome("Showed");
    setProgress("On Track");
    setNotes("");
    setJustLogged(true);
    setTimeout(() => setJustLogged(false), 2500);
  };

  const handleSaveFeedback = (week: number) => {
    if (!feedbackText.trim()) return;
    addCoachFeedback(student.id, week, feedbackText.trim());
    setFeedbackSaved(week);
    setFeedbackText("");
    setFeedbackWeek(null);
    setTimeout(() => setFeedbackSaved(null), 2500);
  };

  const handleSendFlag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!flagNote.trim()) return;
    setCoachFlag(student.id, flagNote.trim(), student.coachId);
    setFlagNote("");
    setFlagSent(true);
    setFlagOpen(false);
    setTimeout(() => setFlagSent(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-foreground/40 p-5 py-10">
      <div className="card-shadow w-full max-w-[600px] rounded-[14px] border border-border bg-card p-6 sm:p-8">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <HealthBadge status={student.healthStatus} size="sm" />
              <span className="text-[13px] text-muted-foreground">
                Week {student.currentWeek} of {TOTAL_WEEKS} · {student.weekStatus}
              </span>
            </div>
            <h2 className="mt-1.5 font-display text-[24px] font-extrabold leading-tight text-foreground">
              {student.name}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-[6px] border border-border p-2 text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
            aria-label="Close"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Coach handoff flag */}
        <div className="mt-5">
          {flagActive ? (
            <div className="rounded-[8px] border border-border bg-secondary/40 p-4">
              <div className="flex items-start gap-2">
                <Flag
                  className="mt-0.5 h-[18px] w-[18px] flex-none text-foreground"
                  strokeWidth={1.75}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-foreground">
                    Flagged to {csm?.name.split(" ")[0] ?? "CSM"}
                  </div>
                  <p className="mt-1 text-[14px] leading-relaxed text-foreground">
                    {student.coachFlag!.note}
                  </p>
                  <p className="mt-1 text-[12px] tabular-nums text-muted-foreground">
                    {daysSince(student.coachFlag!.flaggedAt)}d ago · awaiting CSM
                  </p>
                </div>
              </div>
            </div>
          ) : flagOpen ? (
            <form onSubmit={handleSendFlag} className="rounded-[8px] border border-border p-4">
              <div className="flex items-center gap-2">
                <Flag className="h-[18px] w-[18px] text-foreground" strokeWidth={1.75} />
                <span className="text-[13px] font-semibold text-foreground">
                  Flag a concern for {csm?.name.split(" ")[0] ?? "the CSM"}
                </span>
              </div>
              <textarea
                value={flagNote}
                onChange={(e) => setFlagNote(e.target.value)}
                placeholder="What's the concern? The CSM will see this immediately."
                rows={3}
                className={cn(inputCls, "mt-3 resize-none")}
                autoFocus
              />
              <div className="mt-3 flex gap-2">
                <button type="submit" className="btn-primary">
                  Send to CSM
                  <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => setFlagOpen(false)}
                  className="rounded-[6px] border border-border px-4 py-2.5 text-[14px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : flagSent ? (
            <div className="flex items-center gap-2 rounded-[8px] border border-success/30 bg-success/10 px-4 py-3 text-[13px] text-foreground">
              <CheckCircle2 className="h-4 w-4 text-success" strokeWidth={1.75} />
              Flag sent to {csm?.name.split(" ")[0] ?? "the CSM"}.
            </div>
          ) : (
            <button
              onClick={() => setFlagOpen(true)}
              className="inline-flex items-center gap-2 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <Flag className="h-4 w-4" strokeWidth={1.75} />
              Flag a concern for the CSM
            </button>
          )}
        </div>

        {/* This week */}
        <div className="mt-6 rounded-[8px] bg-secondary/40 p-4">
          <div className="section-label">This week</div>
          <h3 className="mt-1 font-display text-[18px] font-bold leading-tight text-foreground">
            Week {weekContent.week} · {weekContent.title}
          </h3>
          <p className="mt-1 text-[14px] text-muted-foreground">{weekContent.goal}</p>
          {student.bookedCall && (
            <a
              href={student.bookedCall.videoLink}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-2 rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
            >
              <Video className="h-[18px] w-[18px]" strokeWidth={1.75} />
              Join video call
              <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </a>
          )}
        </div>

        {/* Homework */}
        <div className="mt-6">
          <div className="section-label mb-3">Homework submissions</div>
          {homeworks.length === 0 ? (
            <p className="text-[14px] text-muted-foreground">No homework submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {homeworks.map((hw) => {
                const feedbackReady = hw.reviewStatus === "Feedback ready";
                return (
                  <div key={hw.week} className="rounded-[8px] border border-border p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-semibold text-foreground">
                        Week {hw.week}
                      </span>
                      <span className="text-[12px] tabular-nums text-muted-foreground">
                        {daysSince(hw.submittedAt)}d ago
                      </span>
                    </div>
                    {hw.written && (
                      <p className="mt-2 text-[14px] leading-relaxed text-foreground">
                        {hw.written}
                      </p>
                    )}
                    {hw.stuckOn && (
                      <div className="mt-2 rounded-[6px] bg-secondary/50 px-3 py-2">
                        <span className="text-[12px] font-medium text-muted-foreground">
                          Stuck on:{" "}
                        </span>
                        <span className="text-[13px] text-foreground">{hw.stuckOn}</span>
                      </div>
                    )}
                    {hw.link && (
                      <a
                        href={hw.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 flex items-center gap-1.5 text-[13px] text-foreground underline underline-offset-2"
                      >
                        <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Submitted link
                      </a>
                    )}
                    {hw.fileName && (
                      <div className="mt-2 flex items-center gap-1.5 text-[12px] text-muted-foreground">
                        <Paperclip className="h-3.5 w-3.5" strokeWidth={1.75} />
                        {hw.fileName}
                      </div>
                    )}

                    {/* Feedback status + write feedback */}
                    <div className="mt-3 border-t border-border pt-3">
                      {feedbackReady && hw.coachFeedback ? (
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: "var(--signal)" }}
                              aria-hidden
                            />
                            <span className="text-[13px] font-semibold text-foreground">
                              Feedback ready
                            </span>
                          </div>
                          <p className="mt-2 text-[14px] leading-relaxed text-foreground">
                            {hw.coachFeedback}
                          </p>
                          <button
                            onClick={() => {
                              setFeedbackWeek(hw.week);
                              setFeedbackText(hw.coachFeedback ?? "");
                            }}
                            className="mt-2 text-[12px] font-medium text-muted-foreground underline underline-offset-2 transition-colors hover:text-foreground"
                          >
                            Edit feedback
                          </button>
                        </div>
                      ) : feedbackWeek === hw.week ? (
                        <div>
                          <div className="flex items-center gap-2">
                            <MessageSquare
                              className="h-4 w-4 text-muted-foreground"
                              strokeWidth={1.75}
                            />
                            <span className="text-[13px] font-medium text-foreground">
                              Write feedback for Week {hw.week}
                            </span>
                          </div>
                          <textarea
                            value={feedbackText}
                            onChange={(e) => setFeedbackText(e.target.value)}
                            placeholder="Your feedback to the student…"
                            rows={3}
                            className={cn(inputCls, "mt-2 resize-none")}
                            autoFocus
                          />
                          <div className="mt-2 flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleSaveFeedback(hw.week)}
                              className="btn-primary"
                            >
                              Save feedback
                              <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setFeedbackWeek(null);
                                setFeedbackText("");
                              }}
                              className="rounded-[6px] border border-border px-4 py-2.5 text-[14px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : feedbackSaved === hw.week ? (
                        <div className="flex items-center gap-2 text-[13px] text-foreground">
                          <CheckCircle2 className="h-4 w-4 text-success" strokeWidth={1.75} />
                          Feedback sent to the student.
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setFeedbackWeek(hw.week);
                            setFeedbackText("");
                          }}
                          className="inline-flex items-center gap-2 text-[13px] font-medium text-foreground transition-colors hover:opacity-70"
                        >
                          <MessageSquare className="h-4 w-4" strokeWidth={1.75} />
                          {feedbackReady ? "Add feedback" : "Write feedback"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Session notes form */}
        <form onSubmit={handleSubmit} className="mt-6" noValidate>
          <div className="section-label mb-3">Log session notes</div>
          <div className="space-y-4">
            <div>
              <span className="mb-2 block text-[13px] font-medium text-foreground">
                Call outcome
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(["Showed", "No-Show", "Rescheduled"] as CallOutcome[]).map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => setOutcome(o)}
                    className={cn(
                      "rounded-[6px] border px-3 py-2.5 text-[14px] font-medium transition-colors",
                      outcome === o
                        ? "border-foreground bg-secondary text-foreground"
                        : "border-border text-muted-foreground hover:border-foreground",
                    )}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-2 block text-[13px] font-medium text-foreground">
                Progress rating
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(["On Track", "Needs Support", "Off Track"] as ProgressRating[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setProgress(p)}
                    className={cn(
                      "rounded-[6px] border px-3 py-2.5 text-[14px] font-medium transition-colors",
                      progress === p
                        ? "border-foreground bg-secondary text-foreground"
                        : "border-border text-muted-foreground hover:border-foreground",
                    )}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-[13px] font-medium text-foreground">Notes</span>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Session notes, observations, next steps…"
                rows={4}
                className={cn(inputCls, "resize-none")}
              />
            </div>

            {justLogged && (
              <div className="flex items-center gap-2 rounded-[6px] border border-success/30 bg-success/10 px-3.5 py-2.5 text-[13px] text-foreground">
                <CheckCircle2 className="h-4 w-4 text-success" strokeWidth={1.75} />
                Session logged.
              </div>
            )}

            <button type="submit" className="btn-primary w-full">
              Log session
              <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </button>
          </div>
        </form>

        {/* Recent notes */}
        {recentNotes.length > 0 && (
          <div className="mt-6">
            <div className="section-label mb-3">Recent notes</div>
            <div className="space-y-2">
              {recentNotes.map((n) => (
                <div key={n.id} className="rounded-[8px] border border-border p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-medium text-foreground">
                      Week {n.week} · {n.outcome} · {n.progress}
                    </span>
                    <span className="text-[11px] tabular-nums text-muted-foreground">
                      {daysSince(n.at)}d ago
                    </span>
                  </div>
                  {n.notes && <p className="mt-1.5 text-[13px] text-muted-foreground">{n.notes}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CSM context */}
        {csm && (
          <div className="mt-6 rounded-[8px] bg-secondary/40 p-3 text-[13px] text-muted-foreground">
            <span className="font-medium text-foreground">CSM:</span> {csm.name} · {csm.email}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- shared bits ---------- */

function StatCard({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-[14px] border border-border bg-card p-5">
      <div className="flex items-center gap-2 text-muted-foreground">
        {icon}
        <span className="text-[12px] font-medium uppercase tracking-[0.08em]">{label}</span>
      </div>
      <div className="mt-2 font-display text-[28px] font-extrabold leading-none tabular-nums text-foreground">
        {value}
      </div>
    </div>
  );
}

function Panel({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
            {title}
          </h2>
          {subtitle && <p className="text-[13px] text-muted-foreground">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

function SortToggle({
  sortBy,
  setSortBy,
}: {
  sortBy: "week" | "health";
  setSortBy: (s: "week" | "health") => void;
}) {
  return (
    <div className="flex items-center gap-1 rounded-[6px] border border-border p-1">
      <button
        onClick={() => setSortBy("week")}
        className={cn(
          "rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors",
          sortBy === "week"
            ? "bg-secondary text-foreground"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        By week
      </button>
      <button
        onClick={() => setSortBy("health")}
        className={cn(
          "rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors",
          sortBy === "health"
            ? "bg-secondary text-foreground"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        By health
      </button>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="py-6 text-center text-sm text-muted-foreground">{text}</div>;
}

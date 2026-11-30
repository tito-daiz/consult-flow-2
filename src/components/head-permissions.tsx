/**
 * Head permission panels (Step 5 of the leadership roles plan).
 *
 * Shown on the student profile when a Head of CSMs or Head Coach is viewing
 * a student in their team's caseload. Gives the head — for their own team
 * only — the ability to:
 *   1. Reassign the student between team members
 *   2. Approve and edit homework reviews (the coach's feedback)
 *   3. Add comments on the student record (ClickUp-style)
 *
 * "My Students" — heads can also handle their own caseload, so these panels
 * appear for any student the head is viewing, not just their team's.
 */
import { useState } from "react";
import { UserCog, ClipboardCheck, MessageSquarePlus, ArrowRight, CheckCircle2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { daysSince } from "@/lib/demo-store";
import type { Student, Staff, HomeworkSubmission } from "@/lib/types";

const inputCls =
  "block w-full rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[14px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2";

/** Reassignment panel — head can reassign the student's coach or CSM
 *  to another team member. */
export function HeadReassignPanel({
  student,
  staff,
  headRole,
}: {
  student: Student;
  staff: Staff[];
  headRole: "head_csm" | "head_coach";
}) {
  const { reassignStaff } = useStore();
  const { user } = useAuth();
  const [reassigning, setReassigning] = useState(false);
  const [newStaffId, setNewStaffId] = useState("");
  const [done, setDone] = useState(false);

  // head_csm reassigns CSMs; head_coach reassigns coaches.
  const role = headRole === "head_csm" ? "csm" : "coach";
  const teamMembers = staff.filter((s) => s.role === role || s.role === headRole);
  const currentStaff = staff.find(
    (s) => s.id === (role === "coach" ? student.coachId : student.csmId),
  );
  const label = role === "coach" ? "Coach" : "Customer Success Manager";

  const handleReassign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffId) return;
    void reassignStaff(student.id, role, newStaffId);
    setReassigning(false);
    setNewStaffId("");
    setDone(true);
    setTimeout(() => setDone(false), 2500);
  };

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="mb-3 flex items-center gap-2">
        <UserCog className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
        <div className="section-label">Reassign {label.toLowerCase()}</div>
      </div>
      <p className="text-[13px] text-muted-foreground">
        Current {label.toLowerCase()}:{" "}
        <span className="font-medium text-foreground">{currentStaff?.name ?? "Unassigned"}</span>
      </p>

      {done && (
        <p className="mt-3 flex items-center gap-1.5 text-[13px] text-foreground">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: "var(--signal)" }}
            aria-hidden
          />
          Reassigned.
        </p>
      )}

      {!reassigning ? (
        <button
          onClick={() => setReassigning(true)}
          className="mt-3 rounded-[6px] border border-border bg-card px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
        >
          Reassign to another team member
        </button>
      ) : (
        <form onSubmit={handleReassign} className="mt-3 space-y-3">
          <select
            value={newStaffId}
            onChange={(e) => setNewStaffId(e.target.value)}
            className={cn(inputCls, "cursor-pointer")}
          >
            <option value="">Select a {label.toLowerCase()}…</option>
            {teamMembers
              .filter((s) => s.id !== (role === "coach" ? student.coachId : student.csmId))
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
          </select>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary" disabled={!newStaffId}>
              Reassign
              <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => setReassigning(false)}
              className="rounded-[6px] border border-border px-4 py-2.5 text-[14px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

/** Homework review panel — head can see the coach's feedback on submitted
 *  homework and edit / approve it. */
export function HeadHomeworkReviewPanel({ student }: { student: Student }) {
  const { editHomeworkReview } = useStore();
  const { user } = useAuth();
  const [editingWeek, setEditingWeek] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");
  const [focusPoint, setFocusPoint] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [done, setDone] = useState<number | null>(null);

  const submitted = Object.values(student.homework)
    .filter((hw) => hw)
    .sort((a, b) => b.week - a.week) as HomeworkSubmission[];

  if (submitted.length === 0) {
    return null;
  }

  const startEdit = (hw: HomeworkSubmission) => {
    setEditingWeek(hw.week);
    setFeedback(hw.coachFeedback ?? "");
    setFocusPoint(hw.feedbackFocusPoint ?? "");
    setVideoUrl(hw.feedbackVideoUrl ?? "");
  };

  const handleSave = (e: React.FormEvent, week: number) => {
    e.preventDefault();
    void editHomeworkReview(
      student.id,
      week,
      {
        feedback: feedback.trim(),
        focusPoint: focusPoint.trim() || undefined,
        videoUrl: videoUrl.trim() || undefined,
      },
      user?.staffId ?? user?.id,
      user?.name,
    );
    setEditingWeek(null);
    setDone(week);
    setTimeout(() => setDone(null), 2500);
  };

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="mb-4 flex items-center gap-2">
        <ClipboardCheck className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
        <div className="section-label">Homework reviews</div>
      </div>
      <p className="mb-4 text-[13px] text-muted-foreground">
        Review, edit, or approve the coach's feedback on submitted homework.
      </p>
      <div className="space-y-3">
        {submitted.map((hw) => {
          const reviewed = !!hw.coachFeedback;
          return (
            <div
              key={hw.week}
              className="rounded-[8px] border border-border bg-background px-4 py-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-semibold text-foreground">
                      Week {hw.week}
                    </span>
                    {reviewed ? (
                      <span className="inline-flex items-center gap-1 text-[12px] text-muted-foreground">
                        <CheckCircle2
                          className="h-3.5 w-3.5"
                          style={{ color: "var(--signal)" }}
                          strokeWidth={1.75}
                        />
                        Feedback ready
                      </span>
                    ) : (
                      <span className="text-[12px] text-muted-foreground">Awaiting feedback</span>
                    )}
                  </div>
                  {hw.coachFeedback && editingWeek !== hw.week && (
                    <>
                      <p className="mt-1.5 text-[13px] text-foreground">{hw.coachFeedback}</p>
                      {hw.feedbackEditedByName && (
                        <p className="mt-1 text-[11px] italic text-muted-foreground">
                          Edited by {hw.feedbackEditedByName}
                        </p>
                      )}
                    </>
                  )}
                  {hw.feedbackFocusPoint && editingWeek !== hw.week && (
                    <p className="mt-1 text-[12px] text-muted-foreground">
                      <span className="font-medium">Focus:</span> {hw.feedbackFocusPoint}
                    </p>
                  )}
                </div>
                {editingWeek !== hw.week && (
                  <button
                    onClick={() => startEdit(hw)}
                    className="flex-none rounded-[6px] border border-border bg-card px-3 py-1.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
                  >
                    {reviewed ? "Edit" : "Review"}
                  </button>
                )}
              </div>

              {done === hw.week && (
                <p className="mt-2 flex items-center gap-1.5 text-[13px] text-foreground">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: "var(--signal)" }}
                    aria-hidden
                  />
                  Feedback saved & approved.
                </p>
              )}

              {editingWeek === hw.week && (
                <form onSubmit={(e) => handleSave(e, hw.week)} className="mt-3 space-y-3">
                  <div>
                    <label className="mb-1 block text-[13px] font-medium text-foreground">
                      Coach feedback
                    </label>
                    <textarea
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      rows={3}
                      className={cn(inputCls, "resize-none")}
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[13px] font-medium text-foreground">
                      One thing to focus on (optional)
                    </label>
                    <input
                      value={focusPoint}
                      onChange={(e) => setFocusPoint(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[13px] font-medium text-foreground">
                      Video feedback URL (optional)
                    </label>
                    <input
                      value={videoUrl}
                      onChange={(e) => setVideoUrl(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div className="flex gap-2">
                    <button type="submit" className="btn-primary" disabled={!feedback.trim()}>
                      <CheckCircle2 className="h-[16px] w-[16px]" strokeWidth={1.75} />
                      Save & approve
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingWeek(null)}
                      className="rounded-[6px] border border-border px-4 py-2.5 text-[14px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Comments panel — ClickUp-style comments on the student record. */
export function HeadCommentsPanel({ student }: { student: Student }) {
  const { addProfileComment } = useStore();
  const { user } = useAuth();
  const [text, setText] = useState("");
  const [posting, setPosting] = useState(false);

  const comments = student.comments ?? [];
  const sorted = [...comments].sort((a, b) => b.at.localeCompare(a.at));

  const handlePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !user) return;
    setPosting(true);
    void addProfileComment(
      student.id,
      text.trim(),
      user.staffId ?? user.id,
      user.name,
      user.role,
    ).then(() => {
      setText("");
      setPosting(false);
    });
  };

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="mb-4 flex items-center gap-2">
        <MessageSquarePlus className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
        <div className="section-label">Comments on this student</div>
      </div>

      {sorted.length > 0 && (
        <div className="mb-4 space-y-3">
          {sorted.map((c) => (
            <div key={c.id} className="rounded-[8px] border border-border bg-background px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-semibold text-foreground">{c.byName}</span>
                <span className="text-[12px] text-muted-foreground">{c.byRole}</span>
                <span className="text-[12px] tabular-nums text-muted-foreground">
                  · {daysSince(c.at)}d ago
                </span>
              </div>
              {c.target && <p className="mt-0.5 text-[12px] text-muted-foreground">{c.target}</p>}
              <p className="mt-1.5 text-[14px] text-foreground whitespace-pre-line">{c.text}</p>
            </div>
          ))}
        </div>
      )}

      {sorted.length === 0 && (
        <p className="mb-4 py-2 text-center text-[13px] text-muted-foreground">No comments yet.</p>
      )}

      <form onSubmit={handlePost} className="space-y-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a comment…"
          rows={2}
          className={cn(inputCls, "resize-none")}
        />
        <button type="submit" className="btn-primary" disabled={!text.trim() || posting}>
          <MessageSquarePlus className="h-[16px] w-[16px]" strokeWidth={1.75} />
          Post comment
        </button>
      </form>
    </div>
  );
}

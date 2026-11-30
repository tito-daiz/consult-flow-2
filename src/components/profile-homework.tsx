import { useState } from "react";
import { ArrowRight, MessageSquare, Paperclip, FileText } from "lucide-react";
import { useStore } from "@/lib/store";
import { daysSince } from "@/lib/demo-store";
import { cn } from "@/lib/utils";
import type { Student } from "@/lib/types";

const inputCls =
  "block w-full rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2";

export function HomeworkSection({ student, isCoach }: { student: Student; isCoach: boolean }) {
  const { addCoachFeedback } = useStore();
  const [feedbackWeek, setFeedbackWeek] = useState<number | null>(null);
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackSaved, setFeedbackSaved] = useState<number | null>(null);
  const homeworks = Object.values(student.homework).sort((a, b) => b.week - a.week);

  const handleSave = (week: number) => {
    if (!feedbackText.trim()) return;
    addCoachFeedback(student.id, week, feedbackText.trim());
    setFeedbackSaved(week);
    setFeedbackText("");
    setFeedbackWeek(null);
    setTimeout(() => setFeedbackSaved(null), 2500);
  };

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="section-label mb-3">Homework submissions</div>
      {homeworks.length === 0 ? (
        <p className="text-[14px] text-muted-foreground">No homework submitted yet.</p>
      ) : (
        <div className="space-y-3">
          {homeworks.map((hw) => {
            const feedbackReady = hw.reviewStatus === "Feedback ready";
            const checkin = student.feedbackRatings
              .filter((f) => f.source === "weekly_checkin" && f.week === hw.week)
              .sort((a, b) => b.at.localeCompare(a.at))[0];
            return (
              <div key={hw.week} className="rounded-[8px] border border-border p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-foreground">Week {hw.week}</span>
                  <span className="text-[12px] tabular-nums text-muted-foreground">
                    {daysSince(hw.submittedAt)}d ago
                  </span>
                </div>
                {hw.written && (
                  <p className="mt-2 text-[14px] leading-relaxed text-foreground">{hw.written}</p>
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
                <div className="mt-2 text-[12px] text-muted-foreground">
                  Check-in: {checkin ? `${checkin.rating}/5` : "No check-in"}
                </div>

                <div className="mt-3 border-t border-border pt-3">
                  {feedbackReady && hw.coachFeedback ? (
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: "var(--signal)" }}
                          aria-hidden
                        />
                        <span className="text-[13px] font-semibold text-foreground">
                          Feedback ready
                        </span>
                        {hw.feedbackViewedAt &&
                          hw.feedbackAt &&
                          hw.feedbackViewedAt >= hw.feedbackAt && (
                            <span className="text-[12px] tabular-nums text-muted-foreground">
                              Read {daysSince(hw.feedbackViewedAt)}d ago
                            </span>
                          )}
                        {(!hw.feedbackViewedAt ||
                          (hw.feedbackAt && hw.feedbackViewedAt < hw.feedbackAt)) && (
                          <span className="text-[12px] text-muted-foreground">Not yet opened</span>
                        )}
                      </div>
                      <p className="mt-2 text-[14px] leading-relaxed text-foreground">
                        {hw.coachFeedback}
                      </p>
                      {hw.feedbackEditedByName && (
                        <p className="mt-1 text-[11px] italic text-muted-foreground">
                          Edited by {hw.feedbackEditedByName}
                        </p>
                      )}
                      {isCoach && (
                        <button
                          onClick={() => {
                            setFeedbackWeek(hw.week);
                            setFeedbackText(hw.coachFeedback ?? "");
                          }}
                          className="mt-2 text-[12px] font-medium text-muted-foreground underline underline-offset-2 transition-colors hover:text-foreground"
                        >
                          Edit feedback
                        </button>
                      )}
                    </div>
                  ) : isCoach && feedbackWeek === hw.week ? (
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
                          onClick={() => handleSave(hw.week)}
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
                  ) : isCoach && feedbackSaved === hw.week ? (
                    <div className="flex items-center gap-2 text-[13px] text-foreground">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: "var(--signal)" }}
                        aria-hidden
                      />
                      Feedback sent to the student.
                    </div>
                  ) : isCoach ? (
                    <button
                      onClick={() => {
                        setFeedbackWeek(hw.week);
                        setFeedbackText("");
                      }}
                      className="inline-flex items-center gap-2 text-[13px] font-medium text-foreground transition-colors hover:opacity-70"
                    >
                      <MessageSquare className="h-4 w-4" strokeWidth={1.75} />
                      Write feedback
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: "var(--foreground)" }}
                        aria-hidden
                      />
                      Submitted. Your coach will review it within 48 hours.
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

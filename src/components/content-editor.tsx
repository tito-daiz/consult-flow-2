import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Plus, Trash2, Check, FileText, ExternalLink } from "lucide-react";
import { useStore } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { TOTAL_WEEKS, WEEK_CONTENT, getWeekContent, getWeekPdf } from "@/lib/program-data";
import { COACH_WEEK_CONTENT, hasCoachContent } from "@/lib/coach-content";
import { cn } from "@/lib/utils";
import type { CoachWeekContent } from "@/lib/types";

export function ContentEditor() {
  const { state, saveContentDraft, publishContent, discardContentDraft } = useStore();
  const navigate = useNavigate();
  const [selectedWeek, setSelectedWeek] = useState<number | null>(null);

  if (selectedWeek !== null) {
    return (
      <WeekEditor
        week={selectedWeek}
        onBack={() => setSelectedWeek(null)}
        draft={state.contentDrafts[selectedWeek]}
        saveDraft={saveContentDraft}
        publish={publishContent}
        discard={discardContentDraft}
      />
    );
  }

  return (
    <WeekList
      onSelect={setSelectedWeek}
      drafts={state.contentDrafts}
      onBack={() => void navigate({ to: "/ops" })}
    />
  );
}

function WeekList({
  onSelect,
  drafts,
  onBack,
}: {
  onSelect: (week: number) => void;
  drafts: Record<number, CoachWeekContent | null>;
  onBack: () => void;
}) {
  return (
    <div className="space-y-6">
      <div>
        <button
          onClick={onBack}
          className="mb-3 inline-flex items-center gap-1.5 text-[14px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={1.75} />
          Back to Command Center
        </button>
        <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground">
          Content editor
        </h1>
        <p className="mt-1 text-[15px] text-muted-foreground">
          Edit student and coach materials for each week. Changes save as drafts; publish to make
          them live.
        </p>
      </div>

      <div className="overflow-hidden rounded-[14px] border border-border bg-card">
        <div className="grid grid-cols-[auto_1fr_auto_auto] gap-x-4 border-b border-border bg-secondary/40 px-5 py-2.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          <span>Week</span>
          <span>Title</span>
          <span>Student</span>
          <span>Coach</span>
        </div>
        <div className="divide-y divide-border">
          {WEEK_CONTENT.map((w) => {
            const draft = drafts[w.week];
            const studentConfigured = Boolean(w.title && w.homeworkPrompt);
            const coachSeed = COACH_WEEK_CONTENT[w.week - 1];
            const coachConfigured = draft ? hasCoachContent(draft) : hasCoachContent(coachSeed);
            const hasDraft = draft !== undefined;
            return (
              <button
                key={w.week}
                onClick={() => onSelect(w.week)}
                className="grid w-full grid-cols-[auto_1fr_auto_auto] items-center gap-x-4 px-5 py-3.5 text-left transition-colors hover:bg-secondary/40"
              >
                <span className="tabular-nums text-[15px] font-semibold text-foreground">
                  {String(w.week).padStart(2, "0")}
                </span>
                <span className="text-[15px] text-foreground">{w.title}</span>
                <ConfigDot configured={studentConfigured} />
                <ConfigDot configured={coachConfigured} hasDraft={hasDraft} />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ConfigDot({ configured, hasDraft }: { configured: boolean; hasDraft?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px]">
      <span
        className={cn(
          "h-2 w-2 rounded-full",
          configured ? "bg-foreground" : "border border-muted-foreground",
        )}
        aria-hidden
      />
      {hasDraft && (
        <span className="rounded-[4px] bg-secondary px-1.5 text-[11px] font-medium text-muted-foreground">
          Draft
        </span>
      )}
    </span>
  );
}

function WeekEditor({
  week,
  onBack,
  draft,
  saveDraft,
  publish,
  discard,
}: {
  week: number;
  onBack: () => void;
  draft: CoachWeekContent | null | undefined;
  saveDraft: (week: number, content: CoachWeekContent) => void;
  publish: (week: number) => void;
  discard: (week: number) => void;
}) {
  const [tab, setTab] = useState<"student" | "coach">("student");
  const studentSeed = getWeekContent(week);
  const coachSeed = COACH_WEEK_CONTENT[week - 1] ?? { week };
  const effectiveCoach = draft ?? coachSeed;

  return (
    <div className="space-y-6">
      <div>
        <button
          onClick={onBack}
          className="mb-3 inline-flex items-center gap-1.5 text-[14px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={1.75} />
          Back to weeks
        </button>
        <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground">
          Week {week} · {studentSeed.title}
        </h1>
      </div>

      <div className="flex gap-1 border-b border-border">
        {(["student", "coach"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "border-b-2 px-3 py-2 text-sm font-medium capitalize transition-colors",
              tab === t
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t} content
          </button>
        ))}
      </div>

      {tab === "student" ? (
        <StudentContentEditor week={week} seed={studentSeed} />
      ) : (
        <CoachContentEditor
          week={week}
          seed={effectiveCoach}
          onSave={(c) => saveDraft(week, c)}
          onPublish={() => publish(week)}
          onDiscard={() => discard(week)}
        />
      )}
    </div>
  );
}

function StudentContentEditor({
  week,
  seed,
}: {
  week: number;
  seed: ReturnType<typeof getWeekContent>;
}) {
  // Student content is read-only in the prototype (seeded from program-data.ts).
  // Editing it requires the same draft/publish flow as coach content; left as a
  // read-only preview here to keep the prototype focused on coach materials.
  return (
    <div className="space-y-4 rounded-[14px] border border-border bg-card p-6">
      <div className="flex items-center justify-between">
        <div className="section-label">Student content · Week {week}</div>
        <span className="rounded-[4px] bg-secondary px-2 py-0.5 text-[12px] font-medium text-muted-foreground">
          Read-only preview
        </span>
      </div>
      <Field label="Title" value={seed.title} />
      <Field label="Goal" value={seed.goal} />
      {seed.intro && <Field label="Intro" value={seed.intro} multiline />}
      {seed.lesson && (
        <div>
          <div className="mb-1 text-[13px] font-medium text-muted-foreground">
            Lesson ({seed.lesson.type})
          </div>
          {seed.lesson.embedUrl && <Field label="Embed URL" value={seed.lesson.embedUrl} />}
          {seed.lesson.body && <Field label="Body" value={seed.lesson.body} multiline />}
        </div>
      )}
      <Field label="Homework prompt" value={seed.homeworkPrompt} multiline />
      {seed.materials && seed.materials.length > 0 && (
        <div>
          <div className="mb-1 text-[13px] font-medium text-muted-foreground">Materials</div>
          <ul className="space-y-1 text-[14px] text-foreground">
            {seed.materials.map((m, i) => (
              <li key={i}>
                {m.label} — <span className="text-muted-foreground">{m.url}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-[13px] text-muted-foreground">
        Student content is seeded from the program definition. Full editing arrives with the
        production content editor.
      </p>
    </div>
  );
}

function CoachContentEditor({
  week,
  seed,
  onSave,
  onPublish,
  onDiscard,
}: {
  week: number;
  seed: CoachWeekContent;
  onSave: (c: CoachWeekContent) => void;
  onPublish: () => void;
  onDiscard: () => void;
}) {
  const [slidesUrl, setSlidesUrl] = useState(seed.slidesUrl ?? "");
  const [teachingNotes, setTeachingNotes] = useState(seed.teachingNotes ?? "");
  const [answerKey, setAnswerKey] = useState(seed.answerKey ?? "");
  const [materials, setMaterials] = useState(seed.coachMaterials ?? []);
  const [saved, setSaved] = useState(false);

  const addMaterial = () => setMaterials((m) => [...m, { label: "", url: "" }]);
  const removeMaterial = (i: number) => setMaterials((m) => m.filter((_, idx) => idx !== i));

  const handleSave = () => {
    const slides = slidesUrl.trim();
    const notes = teachingNotes.trim();
    const key = answerKey.trim();
    const files = materials.filter((m) => m.label.trim() && m.url.trim());
    const payload: CoachWeekContent = {
      week,
      ...(slides ? { slidesUrl: slides } : {}),
      ...(notes ? { teachingNotes: notes } : {}),
      ...(key ? { answerKey: key } : {}),
      ...(files.length ? { coachMaterials: files } : {}),
    };
    onSave(payload);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-5 rounded-[14px] border border-border bg-card p-6">
      <div className="section-label">Coach content · Week {week}</div>

      {/* Official weekly program PDF — linked from the content editor (audit A14) */}
      <div className="flex items-center justify-between rounded-[8px] border border-border bg-secondary/30 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <FileText className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={1.75} />
          <div>
            <div className="text-[14px] font-medium text-foreground">Official week {week} PDF</div>
            <div className="text-[12px] text-muted-foreground">
              The student-facing program guide for this week — open to review before the call.
            </div>
          </div>
        </div>
        <a
          href={getWeekPdf(week)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-card px-3.5 py-2 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
        >
          Open PDF
          <ExternalLink className="h-4 w-4" strokeWidth={1.75} />
        </a>
      </div>

      <div>
        <label className="mb-1.5 block text-[13px] font-medium text-foreground">
          Presentation slides URL
        </label>
        <input
          type="url"
          value={slidesUrl}
          onChange={(e) => setSlidesUrl(e.target.value)}
          placeholder="https://docs.google.com/presentation/d/…"
          className="block w-full rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-[13px] font-medium text-foreground">
          Teaching notes
        </label>
        <textarea
          value={teachingNotes}
          onChange={(e) => setTeachingNotes(e.target.value)}
          rows={4}
          placeholder="What to cover on the call, what good looks like…"
          className="block w-full rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-[13px] font-medium text-foreground">Answer key</label>
        <textarea
          value={answerKey}
          onChange={(e) => setAnswerKey(e.target.value)}
          rows={4}
          placeholder="Exemplar answers / what a strong submission looks like…"
          className="block w-full rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2"
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-[13px] font-medium text-foreground">Coach materials</label>
          <button
            onClick={addMaterial}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-foreground transition-colors hover:opacity-70"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            Add file
          </button>
        </div>
        <div className="space-y-2">
          {materials.map((m, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                value={m.label}
                onChange={(e) =>
                  setMaterials((ms) =>
                    ms.map((x, idx) => (idx === i ? { ...x, label: e.target.value } : x)),
                  )
                }
                placeholder="Label"
                className="flex-1 rounded-[6px] border border-border bg-card px-3 py-2 text-[14px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none"
              />
              <input
                value={m.url}
                onChange={(e) =>
                  setMaterials((ms) =>
                    ms.map((x, idx) => (idx === i ? { ...x, url: e.target.value } : x)),
                  )
                }
                placeholder="https://…"
                className="flex-1 rounded-[6px] border border-border bg-card px-3 py-2 text-[14px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none"
              />
              <button
                onClick={() => removeMaterial(i)}
                className="text-muted-foreground transition-colors hover:text-foreground"
                aria-label="Remove file"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          ))}
          {materials.length === 0 && (
            <p className="text-[13px] text-muted-foreground">No extra coach files.</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 border-t border-border pt-4">
        <button onClick={handleSave} className="btn-primary">
          Save draft
        </button>
        <button
          onClick={onPublish}
          className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-card px-4 py-2.5 text-[15px] font-semibold text-foreground transition-colors hover:border-foreground"
        >
          <Check className="h-[18px] w-[18px]" strokeWidth={1.75} />
          Publish
        </button>
        <button
          onClick={onDiscard}
          className="text-[14px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          Discard draft
        </button>
        {saved && (
          <span className="inline-flex items-center gap-1.5 text-[13px] text-foreground">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: "var(--signal)" }}
              aria-hidden
            />
            Draft saved
          </span>
        )}
      </div>
    </div>
  );
}

function Field({ label, value, multiline }: { label: string; value: string; multiline?: boolean }) {
  return (
    <div>
      <div className="mb-1 text-[13px] font-medium text-muted-foreground">{label}</div>
      <p className={cn("text-[14px] text-foreground", multiline && "whitespace-pre-line")}>
        {value}
      </p>
    </div>
  );
}

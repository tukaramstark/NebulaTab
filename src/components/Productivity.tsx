import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  Pause,
  Pin,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Sparkles,
  StickyNote,
  Target,
  Trash2,
  X,
} from "lucide-react";
import type { Note, NoteColor, Task, TaskPriority } from "@/types";
import { useApp } from "@/context/AppContext";
import { cn } from "@/utils/cn";
import {
  noteAccentColors,
  noteGradients,
  pluralize,
  relativeTime,
  todayKey,
  uid,
} from "@/lib/utils";
import {
  Button,
  EmptyState,
  Field,
  IconButton,
  Modal,
  SearchInput,
  SectionHeading,
  Segmented,
  Textarea,
  Toggle,
} from "@/components/ui";

const priorityMeta: Record<TaskPriority, { label: string; color: string }> = {
  low: { label: "Low", color: "#10b981" },
  medium: { label: "Medium", color: "#f59e0b" },
  high: { label: "High", color: "#f43f5e" },
};

const noteColorKeys: NoteColor[] = ["violet", "sky", "emerald", "amber", "rose"];

/* ---------------------------------- Tasks --------------------------------- */
export function TasksWidget({
  expanded = false,
  embedded = false,
}: {
  expanded?: boolean;
  embedded?: boolean;
}) {
  const { data, update, toast, activeTaskId, setActiveTaskId } = useApp();
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [filter, setFilter] = useState<"open" | "today" | "done" | "all">("today");
  const today = todayKey();

  const visible = useMemo(() => {
    let list = [...data.tasks];
    if (!expanded) {
      list = list.filter((task) => !task.due || task.due === today);
    } else if (filter === "open") {
      list = list.filter((task) => !task.done);
    } else if (filter === "today") {
      list = list.filter((task) => !task.due || task.due === today);
    } else if (filter === "done") {
      list = list.filter((task) => task.done);
    }
    return list.sort((a, b) => Number(a.done) - Number(b.done) || a.createdAt - b.createdAt);
  }, [data.tasks, expanded, filter, today]);

  const openCount = data.tasks.filter((task) => !task.done).length;
  const completedToday = data.tasks.filter(
    (task) => task.done && (!task.due || task.due === today)
  ).length;
  const totalToday = data.tasks.filter((task) => !task.due || task.due === today).length;
  const progress = totalToday ? Math.round((completedToday / totalToday) * 100) : 0;

  const addTask = () => {
    const value = title.trim();
    if (!value) return;
    const task: Task = {
      id: uid("task"),
      title: value.slice(0, 140),
      done: false,
      priority,
      due: today,
      createdAt: Date.now(),
    };
    update("tasks", (prev) => [task, ...prev]);
    setTitle("");
    toast("Task added to today");
  };

  const toggleTask = (id: string) => {
    update("tasks", (prev) =>
      prev.map((task) => (task.id === id ? { ...task, done: !task.done } : task))
    );
  };

  const deleteTask = (task: Task) => {
    if (activeTaskId === task.id) setActiveTaskId(null);
    update("tasks", (prev) => prev.filter((item) => item.id !== task.id));
    toast("Task deleted", {
      action: {
        label: "Undo",
        run: () => update("tasks", (prev) => [task, ...prev]),
      },
    });
  };

  const clearCompleted = () => {
    const removed = data.tasks.filter((task) => task.done);
    if (!removed.length) return;
    update("tasks", (prev) => prev.filter((task) => !task.done));
    toast(`${pluralize(removed.length, "task")} cleared`, {
      action: {
        label: "Undo",
        run: () => update("tasks", (prev) => [...removed, ...prev]),
      },
    });
  };

  const ringRadius = 10;
  const ringCirc = 2 * Math.PI * ringRadius;

  return (
    <section
      className={cn(
        "flex h-full min-h-0 flex-col overflow-hidden",
        !embedded && "card"
      )}
      aria-label="Tasks"
    >
      {!embedded && (
        <div className="shrink-0">
          <SectionHeading
            title="Today’s focus"
            subtitle={
              openCount === 0
                ? "All clear for today"
                : `${openCount} open · ${completedToday} completed`
            }
            icon={<CheckCircle2 className="h-3.5 w-3.5" />}
            action={
              <div className="flex items-center gap-1.5">
                <span className="font-mono-tabular text-[11px] font-medium text-[var(--muted)]">
                  {progress}%
                </span>
                <svg
                  width="26"
                  height="26"
                  viewBox="0 0 26 26"
                  className="-rotate-90"
                  aria-hidden="true"
                >
                  <circle
                    cx="13"
                    cy="13"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--field-hover)"
                    strokeWidth="2.4"
                  />
                  <circle
                    cx="13"
                    cy="13"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringCirc * (1 - progress / 100)}
                    style={{ transition: "stroke-dashoffset 450ms cubic-bezier(0.22,1,0.36,1)" }}
                  />
                </svg>
              </div>
            }
          />
        </div>
      )}

      {expanded && (
        <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2">
          <Segmented
            size="sm"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "today", label: "Today" },
              { value: "open", label: "Open" },
              { value: "done", label: "Done" },
              { value: "all", label: "All" },
            ]}
          />
          <button
            type="button"
            onClick={clearCompleted}
            className="rounded-lg px-2 py-1 text-[11px] font-medium text-[var(--muted)] transition hover:bg-[var(--field)] hover:text-[var(--text)]"
          >
            Clear done
          </button>
        </div>
      )}

      {/* Quick add bar */}
      <div className="flex shrink-0 items-center gap-1.5">
        <div className="flex h-8.5 min-w-0 flex-1 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--field)] pl-3 pr-1.5 transition focus-within:border-[color-mix(in_srgb,var(--accent)_60%,transparent)] focus-within:bg-[var(--field-hover)]">
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") addTask();
            }}
            placeholder="Add a task and press Enter…"
            aria-label="New task title"
            className="h-full min-w-0 flex-1 bg-transparent text-xs text-[var(--text)] outline-none placeholder:text-[var(--muted)]"
          />
          <button
            type="button"
            onClick={() =>
              setPriority((prev) =>
                prev === "low" ? "medium" : prev === "medium" ? "high" : "low"
              )
            }
            title={`Priority: ${priorityMeta[priority].label} (click to cycle)`}
            aria-label={`Priority: ${priorityMeta[priority].label}`}
            className="inline-flex h-5.5 shrink-0 items-center gap-1 rounded-md px-1.5 text-[10px] font-semibold transition hover:bg-[var(--field-hover)]"
            style={{ color: priorityMeta[priority].color }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: priorityMeta[priority].color }}
            />
            {priorityMeta[priority].label}
          </button>
        </div>
        <button
          type="button"
          onClick={addTask}
          aria-label="Add task"
          className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl text-white shadow-sm transition hover:brightness-110 active:scale-95"
          style={{ background: "var(--accent)" }}
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* Internally scrollable task list */}
      <div className="mt-2.5 min-h-0 flex-1 space-y-1 overflow-y-auto pr-0.5 thin-scroll">
        <AnimatePresence initial={false}>
          {visible.map((task) => {
            const isFocused = activeTaskId === task.id && !task.done;
            return (
              <motion.div
                key={task.id}
                layout
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.16 }}
                className={cn(
                  "group flex items-start gap-2 rounded-xl px-2 py-1.5 transition",
                  isFocused
                    ? "border border-[var(--accent-border)] bg-[var(--accent-bg)]"
                    : "border border-transparent hover:bg-[var(--field)]"
                )}
              >
                <button
                  type="button"
                  onClick={() => toggleTask(task.id)}
                  aria-label={
                    task.done ? `Mark ${task.title} incomplete` : `Complete ${task.title}`
                  }
                  className={cn(
                    "mt-0.5 flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-full border transition-all duration-150",
                    task.done
                      ? "border-transparent text-white"
                      : "border-[var(--border-strong)] bg-transparent text-transparent hover:border-[var(--accent)]"
                  )}
                  style={task.done ? { background: "var(--accent)" } : undefined}
                >
                  {task.done && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                </button>
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "text-[12.5px] leading-snug transition-colors",
                      task.done
                        ? "text-[var(--muted)] line-through"
                        : "font-medium text-[var(--text)]"
                    )}
                  >
                    {task.title}
                  </p>
                  <span className="mt-0.5 flex items-center gap-1.5 text-[10px] text-[var(--muted)]">
                    <span
                      className="inline-block h-1.5 w-1.5 rounded-full"
                      style={{ background: priorityMeta[task.priority].color }}
                    />
                    {priorityMeta[task.priority].label}
                    {task.due && <span>· {task.due === today ? "Today" : task.due}</span>}
                    {isFocused && (
                      <span className="font-semibold text-[var(--accent-ink)]">· Pinned</span>
                    )}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
                  {!task.done && (
                    <button
                      type="button"
                      onClick={() => setActiveTaskId(isFocused ? null : task.id)}
                      title={isFocused ? "Unpin from timer" : "Pin to timer"}
                      aria-label={`Pin ${task.title} to timer`}
                      className={cn(
                        "rounded-md p-1 transition hover:bg-[var(--field-hover)]",
                        isFocused
                          ? "text-[var(--accent-ink)]"
                          : "text-[var(--muted)] hover:text-[var(--accent-ink)]"
                      )}
                    >
                      <Target className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteTask(task)}
                    aria-label="Delete task"
                    className="rounded-md p-1 text-[var(--muted)] transition hover:bg-[var(--danger-bg)] hover:text-[var(--danger-ink)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {visible.length === 0 && (
          <EmptyState
            compact
            icon={<Target className="h-4 w-4" />}
            title={filter === "done" ? "Nothing completed yet" : "A clear runway"}
            description="Add your next priority above."
          />
        )}
      </div>
    </section>
  );
}

/* ---------------------------------- Notes --------------------------------- */
export function NoteEditorModal({
  open,
  onClose,
  note,
}: {
  open: boolean;
  onClose: () => void;
  note?: Note | null;
}) {
  const { update, toast } = useApp();
  const [title, setTitle] = useState(note?.title ?? "");
  const [body, setBody] = useState(note?.body ?? "");
  const [color, setColor] = useState<NoteColor>(note?.color ?? "violet");
  const [pinned, setPinned] = useState(note?.pinned ?? false);

  useEffect(() => {
    if (!open) return;
    setTitle(note?.title ?? "");
    setBody(note?.body ?? "");
    setColor(note?.color ?? "violet");
    setPinned(note?.pinned ?? false);
  }, [open, note]);

  const save = () => {
    const cleanTitle = title.trim() || "Untitled note";
    if (note) {
      update("notes", (prev) =>
        prev.map((item) =>
          item.id === note.id
            ? { ...item, title: cleanTitle, body, color, pinned, updatedAt: Date.now() }
            : item
        )
      );
      toast("Note updated");
    } else {
      const next: Note = {
        id: uid("note"),
        title: cleanTitle,
        body,
        color,
        pinned,
        updatedAt: Date.now(),
      };
      update("notes", (prev) => [next, ...prev]);
      toast("Note captured");
    }
    onClose();
  };

  const remove = () => {
    if (!note) return;
    update("notes", (prev) => prev.filter((item) => item.id !== note.id));
    toast("Note deleted", {
      action: { label: "Undo", run: () => update("notes", (prev) => [note, ...prev]) },
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={note ? "Edit note" : "New note"}
      description="Capture ideas, checklists, and snippets privately in your browser."
      size="lg"
      footer={
        <>
          {note && (
            <Button variant="danger" size="sm" className="mr-auto" onClick={remove}>
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={save}>
            <Check className="h-3.5 w-3.5" /> Save note
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field
          label="Title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Give this thought a name"
          maxLength={100}
        />
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-[var(--soft)]">Note</span>
          <Textarea
            rows={7}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Write freely…"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--field)] px-3.5 py-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[var(--muted)]">Tint</span>
            <div className="flex items-center gap-1.5">
              {noteColorKeys.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setColor(key)}
                  aria-label={`${key} note color`}
                  aria-pressed={color === key}
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full border-2 transition",
                    color === key
                      ? "scale-110 border-[var(--text)]"
                      : "border-transparent hover:scale-105"
                  )}
                  style={{ background: noteAccentColors[key] }}
                >
                  {color === key && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
                </button>
              ))}
            </div>
          </div>
          <Toggle compact checked={pinned} onChange={setPinned} label="Pin to top" />
        </div>
      </div>
    </Modal>
  );
}

function NoteCard({ note, onOpen }: { note: Note; onOpen: () => void }) {
  return (
    <motion.button
      type="button"
      layout
      onClick={onOpen}
      whileHover={{ y: -1 }}
      transition={{ duration: 0.16 }}
      className="group relative flex h-full min-h-[108px] w-full flex-col overflow-hidden rounded-2xl border border-[var(--border)] p-3 text-left transition-colors hover:border-[var(--border-strong)]"
      style={{ background: noteGradients[note.color] }}
    >
      <span
        className="absolute inset-x-3 top-0 h-[2px] rounded-b-full opacity-75"
        style={{ background: noteAccentColors[note.color] }}
      />
      <div className="flex shrink-0 items-start justify-between gap-1.5">
        <p className="line-clamp-1 text-[12px] font-semibold text-[var(--text)]">
          {note.title}
        </p>
        {note.pinned && <Pin className="h-3 w-3 shrink-0 text-[var(--accent-ink)]" />}
      </div>
      <p className="mt-1 line-clamp-3 min-h-0 flex-1 whitespace-pre-line text-[10.5px] leading-relaxed text-[var(--soft)] [@media(min-height:840px)]:line-clamp-4">
        {note.body || "Empty note"}
      </p>
      <span className="mt-auto shrink-0 pt-1.5 font-mono-tabular text-[9.5px] text-[var(--muted)]">
        {relativeTime(note.updatedAt)}
      </span>
    </motion.button>
  );
}

function sortNotes(notes: Note[]) {
  return [...notes].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt
  );
}

export function NotesWidget({ onViewAll }: { onViewAll?: () => void }) {
  const { data } = useApp();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);
  const recent = sortNotes(data.notes).slice(0, 2);

  return (
    <section className="card flex h-full min-h-0 flex-col overflow-hidden" aria-label="Notes">
      <div className="mb-2.5 flex shrink-0 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--field)] text-[var(--accent-ink)]">
            <StickyNote className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-[13px] font-semibold tracking-[-0.008em] text-[var(--text)]">
              Quick notes
            </h2>
          </div>
          <span className="font-mono-tabular text-[10px] text-[var(--muted)]">
            {data.notes.length}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="inline-flex h-6.5 items-center gap-0.5 rounded-lg px-2 text-[10.5px] font-medium text-[var(--muted)] transition hover:bg-[var(--field)] hover:text-[var(--text)]"
            >
              <span>All</span>
              <ChevronRight className="h-3 w-3" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setEditorOpen(true);
            }}
            className="flex h-6.5 w-6.5 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--field)] text-[var(--soft)] transition hover:bg-[var(--field-hover)] hover:text-[var(--text)]"
            aria-label="New note"
            title="New note"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pr-0.5 thin-scroll">
        {recent.length === 0 ? (
          <EmptyState
            compact
            icon={<Sparkles className="h-4 w-4" />}
            title="A quiet canvas"
            description="Capture your first thought."
          />
        ) : (
          <div className="grid h-full grid-cols-1 gap-2 sm:grid-cols-2">
            {recent.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                onOpen={() => {
                  setEditing(note);
                  setEditorOpen(true);
                }}
              />
            ))}
          </div>
        )}
      </div>
      <NoteEditorModal open={editorOpen} onClose={() => setEditorOpen(false)} note={editing} />
    </section>
  );
}

export function NotesBrowser() {
  const { data } = useApp();
  const [query, setQuery] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);

  const notes = sortNotes(data.notes).filter((note) => {
    const term = query.trim().toLowerCase();
    return (
      !term ||
      note.title.toLowerCase().includes(term) ||
      note.body.toLowerCase().includes(term)
    );
  });

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="mb-3.5 flex shrink-0 flex-wrap items-center gap-2">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search your notes…"
          className="min-w-[200px] flex-1"
        />
        <Button
          variant="primary"
          size="md"
          onClick={() => {
            setEditing(null);
            setEditorOpen(true);
          }}
        >
          <Plus className="h-3.5 w-3.5" /> New note
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pr-1 thin-scroll">
        {notes.length === 0 ? (
          <EmptyState
            icon={<Sparkles className="h-5 w-5" />}
            title={query ? "No notes match that search" : "Your notebook is empty"}
            description={
              query
                ? "Try a different keyword or create a new note."
                : "Capture ideas, meeting notes, and quick thoughts before they fade."
            }
            action={
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setEditing(null);
                  setEditorOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" /> Write a note
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 pb-1 sm:grid-cols-2 xl:grid-cols-3">
            {notes.map((note) => (
              <motion.div key={note.id} layout className="h-44">
                <NoteCard
                  note={note}
                  onOpen={() => {
                    setEditing(note);
                    setEditorOpen(true);
                  }}
                />
              </motion.div>
            ))}
          </div>
        )}
      </div>
      <NoteEditorModal open={editorOpen} onClose={() => setEditorOpen(false)} note={editing} />
    </div>
  );
}

/* --------------------------------- Habits --------------------------------- */
const habitEmojis = ["🌱", "📖", "🏃", "🧘", "💧", "🎯", "🌙", "✍️"];

function streakFor(history: string[]) {
  let streak = 0;
  const cursor = new Date();
  if (!history.includes(todayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  while (history.includes(todayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function HabitsWidget({
  expanded = false,
  embedded = false,
}: {
  expanded?: boolean;
  embedded?: boolean;
}) {
  const { data, update, toast } = useApp();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const date = new Date();
        date.setDate(date.getDate() - (6 - index));
        return {
          key: todayKey(date),
          label: new Intl.DateTimeFormat("en-US", { weekday: "narrow" }).format(date),
          isToday: index === 6,
        };
      }),
    []
  );
  const today = todayKey();

  const addHabit = () => {
    const value = name.trim();
    if (!value) return;
    update("habits", (prev) => [
      ...prev,
      {
        id: uid("habit"),
        name: value.slice(0, 60),
        emoji: habitEmojis[prev.length % habitEmojis.length],
        color: ["#8b7cf6", "#10b981", "#0ea5e9", "#f59e0b", "#f43f5e"][prev.length % 5],
        history: [],
      },
    ]);
    setName("");
    setAdding(false);
    toast("Habit added — day one starts now");
  };

  const toggle = (habitId: string, key: string) => {
    update("habits", (prev) =>
      prev.map((habit) => {
        if (habit.id !== habitId) return habit;
        const has = habit.history.includes(key);
        return {
          ...habit,
          history: has ? habit.history.filter((entry) => entry !== key) : [...habit.history, key],
        };
      })
    );
  };

  const doneToday = data.habits.filter((habit) => habit.history.includes(today)).length;

  return (
    <section
      className={cn(
        "flex h-full min-h-0 flex-col overflow-hidden",
        !embedded && "card"
      )}
      aria-label="Habits"
    >
      {!embedded && (
        <div className="shrink-0">
          <SectionHeading
            title="Habit rhythm"
            subtitle={`${doneToday} of ${pluralize(data.habits.length, "habit")} kept today`}
            icon={<Flame className="h-3.5 w-3.5" />}
            action={
              <button
                type="button"
                aria-label="Add habit"
                title="Add habit"
                onClick={() => setAdding((prev) => !prev)}
                className="flex h-7 w-7 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--field)] text-[var(--soft)] transition hover:bg-[var(--field-hover)] hover:text-[var(--text)]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            }
          />
        </div>
      )}

      {embedded ? (
        <div className="mb-2.5 flex shrink-0 gap-1.5">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") addHabit();
            }}
            placeholder="Add a daily habit…"
            aria-label="New habit name"
            className="h-8.5 min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 text-xs text-[var(--text)] outline-none focus:border-[var(--accent)]"
          />
          <button
            type="button"
            onClick={addHabit}
            aria-label="Add habit"
            className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--field)] text-[var(--soft)] transition hover:bg-[var(--field-hover)] hover:text-[var(--text)]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <AnimatePresence>
          {adding && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-3 flex shrink-0 gap-1.5 overflow-hidden"
            >
              <input
                autoFocus
                value={name}
                onChange={(event) => setName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") addHabit();
                  if (event.key === "Escape") setAdding(false);
                }}
                placeholder="e.g. Meditate 10 min"
                className="h-8 min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--field)] px-2.5 text-xs text-[var(--text)] outline-none focus:border-[var(--accent)]"
              />
              <Button size="sm" variant="primary" onClick={addHabit}>
                Add
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {data.habits.length > 0 && (
        <div className="mb-1 flex shrink-0 items-center gap-2 px-1.5">
          <div className="min-w-0 flex-1 text-[10px] font-medium text-[var(--subtle)]">
            {doneToday}/{data.habits.length} today
          </div>
          <div className={cn("flex shrink-0 items-center", expanded ? "gap-1.5 pr-6" : "gap-1")}>
            {days.map((day) => (
              <span
                key={day.key}
                className={cn(
                  "text-center text-[9px] font-semibold uppercase",
                  expanded ? "w-6" : "w-[18px]",
                  day.isToday ? "text-[var(--accent-ink)]" : "text-[var(--subtle)]"
                )}
              >
                {day.label}
              </span>
            ))}
          </div>
        </div>
      )}

      <div
        className={cn(
          "min-h-0 flex-1 space-y-1 overflow-y-auto pr-0.5 thin-scroll",
          expanded && "space-y-1.5"
        )}
      >
        {data.habits.map((habit) => {
          const streak = streakFor(habit.history);
          return (
            <div
              key={habit.id}
              className="group flex items-center gap-2 rounded-xl px-1.5 py-1.5 transition hover:bg-[var(--field)]"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--field)] text-sm">
                {habit.emoji}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-[var(--text)]">{habit.name}</p>
                <span className="flex items-center gap-1 text-[10px] text-[var(--muted)]">
                  <Flame className="h-2.5 w-2.5 shrink-0" style={{ color: habit.color }} />
                  {streak ? `${streak}d streak` : "Start today"}
                </span>
              </div>
              <div className={cn("flex shrink-0 items-center", expanded ? "gap-1.5" : "gap-1")}>
                {days.map((day) => {
                  const active = habit.history.includes(day.key);
                  return (
                    <button
                      key={day.key}
                      type="button"
                      onClick={() => toggle(habit.id, day.key)}
                      aria-label={`${habit.name} on ${day.key}${
                        active ? ", completed" : ", not completed"
                      }`}
                      title={day.key}
                      className={cn(
                        "flex items-center justify-center rounded-full transition-all duration-150 active:scale-90",
                        expanded ? "h-6 w-6" : "h-[18px] w-[18px]",
                        active
                          ? "text-white"
                          : "border border-[var(--border-strong)] bg-transparent hover:border-[var(--accent)]",
                        day.isToday && !active && "ring-1 ring-[var(--accent-border)]"
                      )}
                      style={
                        active
                          ? {
                              background: habit.color,
                              boxShadow: `0 2px 8px -2px ${habit.color}`,
                            }
                          : undefined
                      }
                    >
                      {active && (
                        <Check
                          className={expanded ? "h-3 w-3" : "h-2.5 w-2.5"}
                          strokeWidth={3}
                        />
                      )}
                    </button>
                  );
                })}
                {expanded && (
                  <button
                    type="button"
                    onClick={() => {
                      update("habits", (prev) => prev.filter((item) => item.id !== habit.id));
                      toast("Habit removed");
                    }}
                    aria-label={`Delete ${habit.name}`}
                    className="ml-0.5 rounded-md p-1 text-[var(--muted)] opacity-0 transition group-hover:opacity-100 hover:bg-[var(--danger-bg)] hover:text-[var(--danger-ink)]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {data.habits.length === 0 && (
          <EmptyState
            compact
            icon={<Flame className="h-4 w-4" />}
            title="Build a gentle rhythm"
            description="Small habits, repeated consistently."
          />
        )}
      </div>
    </section>
  );
}

/* --------------------------------- Planner -------------------------------- */
export function PlannerWidget({
  expanded = false,
  embedded = false,
}: {
  expanded?: boolean;
  embedded?: boolean;
}) {
  const { data, update, toast } = useApp();
  const today = todayKey();
  const [title, setTitle] = useState("");
  const [time, setTime] = useState(() => {
    const next = new Date(Date.now() + 60 * 60 * 1000);
    return `${String(next.getHours()).padStart(2, "0")}:00`;
  });

  const items = data.planner
    .filter((item) => item.date === today)
    .sort((a, b) => a.time.localeCompare(b.time));
  const nextId = items.find((item) => !item.done)?.id;

  const add = () => {
    const value = title.trim();
    if (!value) return;
    update("planner", (prev) => [
      ...prev,
      { id: uid("plan"), time, title: value.slice(0, 120), done: false, date: today },
    ]);
    setTitle("");
    toast("Added to daily plan");
  };

  return (
    <section
      className={cn(
        "flex h-full min-h-0 flex-col overflow-hidden",
        !embedded && "card"
      )}
      aria-label="Daily planner"
    >
      {!embedded && (
        <div className="shrink-0">
          <SectionHeading
            title="Daily plan"
            subtitle={`${items.filter((item) => item.done).length} of ${pluralize(
              items.length,
              "block"
            )} done`}
            icon={<CalendarClock className="h-3.5 w-3.5" />}
            action={
              <span className="rounded-lg border border-[var(--border)] bg-[var(--field)] px-2 py-0.5 text-[10px] font-medium text-[var(--muted)]">
                {new Intl.DateTimeFormat("en-US", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                }).format(new Date())}
              </span>
            }
          />
        </div>
      )}

      <div className="mb-2.5 flex shrink-0 items-center gap-1.5">
        <input
          type="time"
          value={time}
          onChange={(event) => setTime(event.target.value)}
          aria-label="Planner time"
          className="h-8.5 w-[86px] shrink-0 rounded-xl border border-[var(--border)] bg-[var(--field)] px-2 font-mono-tabular text-[11px] text-[var(--text)] outline-none focus:border-[var(--accent)]"
        />
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") add();
          }}
          placeholder="Add a time block…"
          aria-label="Planner item title"
          className="h-8.5 min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--field)] px-2.5 text-xs text-[var(--text)] outline-none transition focus:border-[var(--accent)] focus:bg-[var(--field-hover)]"
        />
        <button
          type="button"
          onClick={add}
          aria-label="Add plan item"
          className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--field)] text-[var(--soft)] transition hover:bg-[var(--field-hover)] hover:text-[var(--text)]"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      <div
        className={cn(
          "min-h-0 flex-1 space-y-1 overflow-y-auto pr-0.5 thin-scroll",
          expanded && "space-y-1.5"
        )}
      >
        {items.map((item, idx) => {
          const isNext = item.id === nextId;
          return (
            <div
              key={item.id}
              className={cn(
                "group relative flex items-center gap-2.5 rounded-xl px-2 py-2 transition",
                isNext ? "bg-[var(--accent-bg)]" : "hover:bg-[var(--field)]"
              )}
            >
              <span
                className={cn(
                  "w-10 shrink-0 font-mono-tabular text-[11px] font-medium",
                  isNext ? "text-[var(--accent-ink)]" : "text-[var(--muted)]"
                )}
              >
                {item.time}
              </span>
              <div className="relative flex w-3 shrink-0 items-center justify-center self-stretch">
                {idx < items.length - 1 && (
                  <span className="pointer-events-none absolute bottom-[-10px] top-1/2 w-px bg-[var(--border)]" />
                )}
                <span
                  className={cn(
                    "relative z-10 h-2 w-2 rounded-full transition",
                    item.done
                      ? "bg-[var(--accent)]"
                      : isNext
                        ? "bg-[var(--accent)] ring-4 ring-[color-mix(in_srgb,var(--accent)_24%,transparent)]"
                        : "border border-[var(--border-strong)] bg-[var(--surface-solid)]"
                  )}
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  update("planner", (prev) =>
                    prev.map((entry) =>
                      entry.id === item.id ? { ...entry, done: !entry.done } : entry
                    )
                  )
                }
                className={cn(
                  "min-w-0 flex-1 truncate text-left text-xs transition",
                  item.done
                    ? "text-[var(--muted)] line-through"
                    : "font-medium text-[var(--text)]"
                )}
              >
                {item.title}
              </button>
              {isNext && (
                <span className="shrink-0 rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[var(--accent-ink)]">
                  Next
                </span>
              )}
              {item.done && !isNext && (
                <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent-ink)]" />
              )}
              <button
                type="button"
                onClick={() => {
                  update("planner", (prev) => prev.filter((entry) => entry.id !== item.id));
                  toast("Removed from plan");
                }}
                aria-label="Remove planner item"
                className="shrink-0 rounded-md p-0.5 text-[var(--muted)] opacity-0 transition group-hover:opacity-100 hover:bg-[var(--danger-bg)] hover:text-[var(--danger-ink)]"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          );
        })}
        {items.length === 0 && (
          <EmptyState
            compact
            icon={<Clock className="h-4 w-4" />}
            title="Nothing scheduled"
            description="Give the day a calm structure."
          />
        )}
      </div>
    </section>
  );
}

/* ---------------------------------- Goals --------------------------------- */
export function GoalsWidget({
  expanded = false,
  embedded = false,
}: {
  expanded?: boolean;
  embedded?: boolean;
}) {
  const { data, update, toast } = useApp();
  const today = todayKey();
  const [text, setText] = useState("");
  const goals = data.goals.filter((goal) => goal.date === today);
  const done = goals.filter((goal) => goal.done).length;
  const progress = goals.length ? Math.round((done / goals.length) * 100) : 0;

  const add = () => {
    const value = text.trim();
    if (!value) return;
    update("goals", (prev) => [
      ...prev,
      { id: uid("goal"), text: value.slice(0, 120), done: false, date: today },
    ]);
    setText("");
    toast("Daily goal added");
  };

  return (
    <section
      className={cn(
        "flex h-full min-h-0 flex-col overflow-hidden",
        !embedded && "card"
      )}
      aria-label="Daily goals"
    >
      {!embedded && (
        <div className="shrink-0">
          <SectionHeading
            title="Daily goals"
            subtitle={`${done} of ${pluralize(goals.length, "goal")} achieved`}
            icon={<Target className="h-3.5 w-3.5" />}
            action={
              <span className="font-mono-tabular text-[11px] font-semibold text-[var(--accent-ink)]">
                {progress}%
              </span>
            }
          />
        </div>
      )}

      <div className="mb-2.5 flex shrink-0 items-center gap-1.5">
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") add();
          }}
          placeholder="Add a daily goal…"
          aria-label="Daily goal"
          className="h-8.5 min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 text-xs text-[var(--text)] outline-none transition focus:border-[var(--accent)] focus:bg-[var(--field-hover)]"
        />
        <button
          type="button"
          onClick={add}
          aria-label="Add goal"
          className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--field)] text-[var(--soft)] transition hover:bg-[var(--field-hover)] hover:text-[var(--text)]"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mb-2.5 h-1.5 shrink-0 overflow-hidden rounded-full bg-[var(--field)]">
        <motion.div
          className="h-full rounded-full"
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          style={{ background: "var(--accent)" }}
        />
      </div>

      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-0.5 thin-scroll">
        {goals.map((goal) => (
          <div
            key={goal.id}
            className="group flex items-center gap-2.5 rounded-xl px-2 py-2 transition hover:bg-[var(--field)]"
          >
            <button
              type="button"
              onClick={() =>
                update("goals", (prev) =>
                  prev.map((entry) =>
                    entry.id === goal.id ? { ...entry, done: !entry.done } : entry
                  )
                )
              }
              aria-label={goal.done ? "Mark goal incomplete" : "Complete goal"}
              className={cn(
                "flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md border transition",
                goal.done
                  ? "border-transparent text-white"
                  : "border-[var(--border-strong)] hover:border-[var(--accent)]"
              )}
              style={goal.done ? { background: "var(--accent)" } : undefined}
            >
              {goal.done && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
            </button>
            <span
              className={cn(
                "min-w-0 flex-1 truncate text-xs",
                goal.done ? "text-[var(--muted)] line-through" : "font-medium text-[var(--text)]"
              )}
            >
              {goal.text}
            </span>
            <button
              type="button"
              onClick={() =>
                update("goals", (prev) => prev.filter((entry) => entry.id !== goal.id))
              }
              aria-label="Delete goal"
              className="rounded-md p-0.5 text-[var(--muted)] opacity-0 transition group-hover:opacity-100 hover:bg-[var(--danger-bg)] hover:text-[var(--danger-ink)]"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
        {goals.length === 0 && (
          <p className="px-1 py-3 text-xs leading-relaxed text-[var(--muted)]">
            Pick one to three intentions that would make today feel complete.
          </p>
        )}
      </div>

      {expanded && (
        <p className="mt-3 shrink-0 border-t border-[var(--border-subtle)] pt-2.5 text-[11px] leading-relaxed text-[var(--muted)]">
          Goals refresh each morning while past entries remain safely stored locally.
        </p>
      )}
    </section>
  );
}

/* --------------------- Unified Productivity Hub Card ---------------------- */
type HubTab = "tasks" | "planner" | "habits" | "goals";

export function ProductivityHubCard({
  showTasks,
  showPlanner,
  showHabits,
  showGoals,
  onOpenFocusPage,
}: {
  showTasks: boolean;
  showPlanner: boolean;
  showHabits: boolean;
  showGoals: boolean;
  onOpenFocusPage?: (tab: "tasks" | "planner" | "habits" | "goals") => void;
}) {
  const { data } = useApp();
  const today = todayKey();
  const available = useMemo(() => {
    const list: { id: HubTab; label: string }[] = [];
    if (showTasks) list.push({ id: "tasks", label: "Tasks" });
    if (showPlanner) list.push({ id: "planner", label: "Plan" });
    if (showHabits) list.push({ id: "habits", label: "Habits" });
    if (showGoals) list.push({ id: "goals", label: "Goals" });
    return list;
  }, [showTasks, showPlanner, showHabits, showGoals]);

  const [tab, setTab] = useState<HubTab>("tasks");
  const activeTab = available.some((t) => t.id === tab) ? tab : available[0]?.id ?? "tasks";

  if (available.length === 0) return null;
  if (available.length === 1) {
    if (activeTab === "tasks") return <TasksWidget />;
    if (activeTab === "planner") return <PlannerWidget />;
    if (activeTab === "habits") return <HabitsWidget />;
    return <GoalsWidget />;
  }

  const openTasks = data.tasks.filter((t) => !t.done).length;
  const completedToday = data.tasks.filter(
    (t) => t.done && (!t.due || t.due === today)
  ).length;
  const totalToday = data.tasks.filter((t) => !t.due || t.due === today).length;
  const taskProgress = totalToday ? Math.round((completedToday / totalToday) * 100) : 0;
  const habitsDone = data.habits.filter((h) => h.history.includes(today)).length;
  const todayGoals = data.goals.filter((g) => g.date === today);
  const goalsDone = todayGoals.filter((g) => g.done).length;
  const planBlocks = data.planner.filter((p) => p.date === today);
  const nextPlan = planBlocks
    .filter((p) => !p.done)
    .sort((a, b) => a.time.localeCompare(b.time))[0];

  const ringRadius = 9.5;
  const ringCirc = 2 * Math.PI * ringRadius;

  return (
    <section
      className="card flex h-full min-h-0 flex-col overflow-hidden"
      aria-label="Daily workspace"
    >
      {/* Card header */}
      <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--field)] text-[var(--accent-ink)]">
            {activeTab === "tasks" ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : activeTab === "planner" ? (
              <CalendarClock className="h-3.5 w-3.5" />
            ) : activeTab === "habits" ? (
              <Flame className="h-3.5 w-3.5" />
            ) : (
              <Target className="h-3.5 w-3.5" />
            )}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-[13px] font-semibold tracking-[-0.008em] text-[var(--text)]">
              {activeTab === "tasks"
                ? "Today’s focus"
                : activeTab === "planner"
                  ? "Daily plan"
                  : activeTab === "habits"
                    ? "Habit rhythm"
                    : "Daily goals"}
            </h2>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {activeTab === "tasks" && (
            <div className="flex items-center gap-1.5">
              <span className="font-mono-tabular text-[10.5px] font-medium text-[var(--muted)]">
                {taskProgress}%
              </span>
              <svg width="24" height="24" viewBox="0 0 24 24" className="-rotate-90" aria-hidden="true">
                <circle
                  cx="12"
                  cy="12"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--field-hover)"
                  strokeWidth="2.3"
                />
                <circle
                  cx="12"
                  cy="12"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringCirc * (1 - taskProgress / 100)}
                  style={{ transition: "stroke-dashoffset 420ms cubic-bezier(0.22,1,0.36,1)" }}
                />
              </svg>
            </div>
          )}
          {activeTab === "planner" && (
            <span className="font-mono-tabular text-[10.5px] text-[var(--muted)]">
              {planBlocks.filter((p) => p.done).length}/{planBlocks.length}
            </span>
          )}
          {activeTab === "habits" && (
            <span className="font-mono-tabular text-[10.5px] text-[var(--muted)]">
              {habitsDone}/{data.habits.length}
            </span>
          )}
          {activeTab === "goals" && (
            <span className="font-mono-tabular text-[10.5px] text-[var(--muted)]">
              {goalsDone}/{todayGoals.length}
            </span>
          )}
        </div>
      </div>

      {/* Animated switcher strip */}
      <div className="mb-2 flex shrink-0 items-center gap-0.5 rounded-xl border border-[var(--border)] bg-[var(--field)] p-0.5">
        {available.map((item) => {
          const active = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-pressed={active}
              className={cn(
                "relative inline-flex h-6.5 flex-1 items-center justify-center rounded-lg px-2 text-[10.5px] font-medium transition-colors",
                active ? "text-white" : "text-[var(--soft)] hover:text-[var(--text)]"
              )}
            >
              {active && (
                <motion.span
                  layoutId="prod-hub-tab"
                  transition={{ type: "spring", stiffness: 500, damping: 36 }}
                  className="absolute inset-0 rounded-lg shadow-sm"
                  style={{ background: "var(--accent)" }}
                />
              )}
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active panel body */}
      <div className="min-h-0 flex-1 overflow-hidden">
        {activeTab === "tasks" && <TasksWidget embedded />}
        {activeTab === "planner" && <PlannerWidget embedded />}
        {activeTab === "habits" && <HabitsWidget embedded />}
        {activeTab === "goals" && <GoalsWidget embedded />}
      </div>

      {/* Subtle live summary footer */}
      <div className="mt-1.5 hidden shrink-0 items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-1.5 text-[10px] text-[var(--muted)] [@media(min-height:700px)]:flex">
        <span className="truncate">
          {nextPlan && activeTab !== "planner" ? (
            <>
              Next: <strong className="font-medium text-[var(--soft)]">{nextPlan.time}</strong>{" "}
              {nextPlan.title}
            </>
          ) : (
            `${openTasks} open · ${habitsDone}/${data.habits.length} habits · ${goalsDone}/${todayGoals.length} goals`
          )}
        </span>
        {onOpenFocusPage && (
          <button
            type="button"
            onClick={() => onOpenFocusPage(activeTab)}
            className="shrink-0 font-medium text-[var(--muted)] transition hover:text-[var(--accent-ink)]"
          >
            Expand →
          </button>
        )}
      </div>
    </section>
  );
}

/* ---------------------------------- Timer --------------------------------- */
export function FocusTimerCard({
  expanded = false,
  onOpenFocusPage,
}: {
  expanded?: boolean;
  onOpenFocusPage?: () => void;
}) {
  const {
    data,
    settings,
    timer,
    activeTaskId,
    setActiveTaskId,
    toggleTimer,
    resetTimer,
    skipTimer,
    setTimerMode,
    durationFor,
    sessionsToday,
  } = useApp();
  const duration = durationFor(timer.mode);
  const progress = Math.max(0, Math.min(1, timer.remaining / duration));
  const radius = expanded ? 78 : 42;
  const stroke = expanded ? 6 : 4.5;
  const circumference = 2 * Math.PI * radius;
  const minutes = Math.floor(timer.remaining / 60);
  const seconds = timer.remaining % 60;
  const modeLabel =
    timer.mode === "work" ? "Focus" : timer.mode === "short" ? "Short" : "Long";
  const openTasks = data.tasks.filter((t) => !t.done);
  const activeTask = activeTaskId ? openTasks.find((t) => t.id === activeTaskId) : null;

  return (
    <section
      className={cn(
        "card relative flex min-h-0 flex-col justify-between overflow-hidden",
        !expanded && "h-full"
      )}
      aria-label="Focus timer"
    >
      <div
        className={cn(
          "pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full blur-3xl transition-opacity duration-500",
          timer.running ? "opacity-55" : "opacity-24"
        )}
        style={{ background: "color-mix(in srgb, var(--accent) 60%, transparent)" }}
      />

      <div className="relative flex min-h-0 flex-1 flex-col justify-between">
        <div className="flex shrink-0 items-start justify-between gap-2">
          <div>
            <h2 className="text-[13px] font-semibold tracking-[-0.008em] text-[var(--text)]">
              Focus timer
            </h2>
            <p className="text-[10.5px] text-[var(--muted)]">
              {sessionsToday}/{settings.focus.sessions} sessions today
            </p>
          </div>
          <div className="flex items-center gap-1">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium",
                timer.running
                  ? "border-[var(--accent-border)] bg-[var(--accent-bg)] text-[var(--accent-ink)]"
                  : "border-[var(--border)] bg-[var(--field)] text-[var(--muted)]"
              )}
            >
              <span
                className={cn("h-1.5 w-1.5 rounded-full", timer.running && "animate-pulse")}
                style={{ background: timer.running ? "var(--accent)" : "var(--muted)" }}
              />
              {timer.running ? "Running" : "Ready"}
            </span>
            {onOpenFocusPage && (
              <IconButton
                label="Open timer workspace"
                onClick={onOpenFocusPage}
                className="h-6 w-6 rounded-lg"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </IconButton>
            )}
          </div>
        </div>

        <div
          className={cn(
            "flex min-h-0 flex-1 items-center",
            expanded
              ? "my-4 flex-col gap-6 sm:flex-row sm:gap-8"
              : "my-1 flex-row gap-2.5 [@media(min-height:700px)]:my-2 [@media(min-height:700px)]:gap-3 [@media(min-height:840px)]:flex-col [@media(min-height:840px)]:justify-center [@media(min-height:840px)]:gap-3"
          )}
        >
          <div
            className={cn(
              "relative shrink-0",
              expanded
                ? "h-44 w-44"
                : "h-[70px] w-[70px] [@media(min-height:700px)]:h-[86px] [@media(min-height:700px)]:w-[86px] [@media(min-height:840px)]:h-[118px] [@media(min-height:840px)]:w-[118px]"
            )}
          >
            {timer.running && (
              <div
                className="breathe pointer-events-none absolute inset-2 rounded-full blur-xl"
                style={{ background: "color-mix(in srgb, var(--accent) 28%, transparent)" }}
              />
            )}
            <svg
              viewBox={`0 0 ${radius * 2 + stroke * 2} ${radius * 2 + stroke * 2}`}
              className="relative h-full w-full -rotate-90"
            >
              <circle
                cx={radius + stroke}
                cy={radius + stroke}
                r={radius}
                fill="none"
                stroke="var(--field-hover)"
                strokeWidth={stroke}
              />
              <circle
                cx={radius + stroke}
                cy={radius + stroke}
                r={radius}
                fill="none"
                stroke="var(--accent)"
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - progress)}
                style={{ transition: "stroke-dashoffset .55s linear" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className={cn(
                  "clock-display font-medium text-[var(--text)]",
                  expanded
                    ? "text-[40px]"
                    : "text-[16px] [@media(min-height:700px)]:text-[19px] [@media(min-height:840px)]:text-[25px]"
                )}
              >
                {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
              </span>
              <span className="mt-0.5 text-[8.5px] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
                {modeLabel}
              </span>
            </div>
          </div>

          <div
            className={cn(
              "flex min-w-0 flex-1 flex-col gap-2",
              expanded ? "w-full items-center sm:items-start" : "w-full"
            )}
          >
            <Segmented
              size="sm"
              className="w-full [&>button]:min-w-0 [&>button]:px-1.5 [&>button]:text-[10.5px]"
              value={timer.mode}
              onChange={setTimerMode}
              options={[
                { value: "work", label: "Focus" },
                { value: "short", label: "Short" },
                { value: "long", label: "Long" },
              ]}
            />

            {expanded && openTasks.length > 0 && (
              <div className="w-full">
                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-[var(--muted)]">Focusing on</span>
                  <select
                    value={activeTaskId ?? ""}
                    onChange={(e) => setActiveTaskId(e.target.value || null)}
                    className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 text-xs text-[var(--text)] outline-none focus:border-[var(--accent)] [&>option]:bg-[var(--surface-solid)]"
                  >
                    <option value="">No specific task</option>
                    {openTasks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {!expanded && activeTask && (
              <div className="flex w-full items-center gap-1.5 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-bg)] px-2 py-0.5 text-[10.5px] text-[var(--accent-ink)]">
                <Target className="h-3 w-3 shrink-0" />
                <span className="min-w-0 flex-1 truncate font-medium">{activeTask.title}</span>
                <button
                  type="button"
                  onClick={() => setActiveTaskId(null)}
                  aria-label="Clear focused task"
                  className="shrink-0 opacity-70 hover:opacity-100"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </div>
            )}

            <div className="flex w-full items-center gap-1.5">
              <Button
                variant="primary"
                size={expanded ? "md" : "sm"}
                onClick={toggleTimer}
                className="flex-1"
              >
                {timer.running ? (
                  <Pause className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                {timer.running ? "Pause" : "Start"}
              </Button>
              <IconButton
                label="Reset timer"
                onClick={resetTimer}
                className={cn(
                  "border border-[var(--border)] bg-[var(--field)]",
                  expanded ? "h-9 w-9" : "h-8 w-8"
                )}
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </IconButton>
              <IconButton
                label="Skip to next session"
                onClick={skipTimer}
                className={cn(
                  "border border-[var(--border)] bg-[var(--field)]",
                  expanded ? "h-9 w-9" : "h-8 w-8"
                )}
              >
                <SkipForward className="h-3.5 w-3.5" />
              </IconButton>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 pt-1">
          {Array.from({ length: settings.focus.sessions }).map((_, index) => (
            <span
              key={index}
              className="h-1 flex-1 rounded-full transition-colors duration-300"
              style={{
                background: index < sessionsToday ? "var(--accent)" : "var(--field-hover)",
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------ HiTab 1×1 Sculptural Pomodoro Tile ------------------- */
export function FocusTimerTile({ onOpenPanel }: { onOpenPanel?: () => void }) {
  const { timer, toggleTimer, resetTimer, setTimerMode, durationFor, sessionsToday, settings } =
    useApp();
  const duration = durationFor(timer.mode);
  const progress = Math.max(0, Math.min(1, timer.remaining / duration));
  const radius = 38;
  const stroke = 4.2;
  const circumference = 2 * Math.PI * radius;
  const minutes = Math.floor(timer.remaining / 60);
  const seconds = timer.remaining % 60;

  return (
    <section
      aria-label="Focus timer"
      className="hitab-card relative flex h-full min-h-0 flex-col items-center justify-between overflow-hidden"
    >
      <div
        className={cn(
          "pointer-events-none absolute -top-10 h-28 w-28 rounded-full blur-2xl transition-opacity duration-500",
          timer.running ? "opacity-50" : "opacity-20"
        )}
        style={{ background: "color-mix(in srgb, var(--accent) 65%, transparent)" }}
      />

      <div className="relative flex w-full shrink-0 items-center justify-between gap-1">
        <div className="flex items-center gap-0.5 rounded-lg border border-[var(--border)] bg-[var(--field)] p-0.5">
          {(
            [
              ["work", "F", "Focus"],
              ["short", "S", "Short break"],
              ["long", "L", "Long break"],
            ] as const
          ).map(([mode, short, full]) => {
            const active = timer.mode === mode;
            return (
              <button
                key={mode}
                type="button"
                title={full}
                aria-label={full}
                onClick={() => setTimerMode(mode)}
                className={cn(
                  "h-5 w-5.5 rounded-md text-[9.5px] font-semibold transition",
                  active ? "text-white shadow-sm" : "text-[var(--muted)] hover:text-[var(--text)]"
                )}
                style={active ? { background: "var(--accent)" } : undefined}
              >
                {short}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-1">
          <span className="font-mono-tabular text-[9.5px] text-[var(--muted)]">
            {sessionsToday}/{settings.focus.sessions}
          </span>
          {onOpenPanel && (
            <button
              type="button"
              onClick={onOpenPanel}
              aria-label="Open timer panel"
              title="Open Timer in sidebar"
              className="flex h-6 w-6 items-center justify-center rounded-lg text-[var(--muted)] transition hover:bg-[var(--field-hover)] hover:text-[var(--text)]"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Ring dial */}
      <div className="relative my-auto flex h-[86px] w-[86px] shrink-0 items-center justify-center [@media(min-height:800px)]:h-[104px] [@media(min-height:800px)]:w-[104px]">
        {timer.running && (
          <div
            className="breathe pointer-events-none absolute inset-1.5 rounded-full blur-lg"
            style={{ background: "color-mix(in srgb, var(--accent) 30%, transparent)" }}
          />
        )}
        <svg
          viewBox={`0 0 ${radius * 2 + stroke * 2} ${radius * 2 + stroke * 2}`}
          className="relative h-full w-full -rotate-90"
        >
          <circle
            cx={radius + stroke}
            cy={radius + stroke}
            r={radius}
            fill="none"
            stroke="var(--field-hover)"
            strokeWidth={stroke}
          />
          <circle
            cx={radius + stroke}
            cy={radius + stroke}
            r={radius}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
            style={{ transition: "stroke-dashoffset .55s linear" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="clock-display text-[19px] font-medium text-[var(--text)] [@media(min-height:800px)]:text-[23px]">
            {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
          </span>
          <span className="mt-0.5 text-[8px] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
            {timer.mode === "work" ? "Focus" : timer.mode === "short" ? "Break" : "Rest"}
          </span>
        </div>
      </div>

      {/* Action pill row */}
      <div className="relative flex w-full shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={toggleTimer}
          className="inline-flex h-7 flex-1 items-center justify-center gap-1.5 rounded-xl text-[11px] font-semibold text-white shadow-sm transition hover:brightness-110 active:scale-[0.98]"
          style={{
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--accent) 92%, #fff), var(--accent))",
          }}
        >
          {timer.running ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          {timer.running ? "Pause" : "Start"}
        </button>
        <button
          type="button"
          onClick={resetTimer}
          aria-label="Reset timer"
          title="Reset timer"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--field)] text-[var(--soft)] transition hover:bg-[var(--field-hover)] hover:text-[var(--text)]"
        >
          <RotateCcw className="h-3 w-3" />
        </button>
      </div>
    </section>
  );
}

/* --------------------- HiTab 1×1 Tactile Quick Note Tile ------------------ */
export function QuickNoteTile({ onOpenPanel }: { onOpenPanel?: () => void }) {
  const { data } = useApp();
  const notes = sortNotes(data.notes);
  const [index, setIndex] = useState(0);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);
  const safeIdx = notes.length ? index % notes.length : 0;
  const active = notes[safeIdx] ?? null;

  return (
    <section
      aria-label="Notes"
      className="hitab-card relative flex h-full min-h-0 flex-col overflow-hidden"
      style={active ? { backgroundImage: noteGradients[active.color] } : undefined}
    >
      {active && (
        <span
          className="pointer-events-none absolute inset-x-5 top-0 h-[2.5px] rounded-b-full opacity-85"
          style={{ background: noteAccentColors[active.color] }}
        />
      )}

      <div className="mb-1.5 flex shrink-0 items-center justify-between gap-1">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--soft)]">
          <StickyNote className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
          Note
          {active?.pinned && <Pin className="h-2.5 w-2.5 text-[var(--accent-ink)]" />}
        </span>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setEditorOpen(true);
            }}
            aria-label="New note"
            title="New note"
            className="flex h-6 w-6 items-center justify-center rounded-lg text-[var(--muted)] transition hover:bg-[var(--field-hover)] hover:text-[var(--text)]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          {onOpenPanel && (
            <button
              type="button"
              onClick={onOpenPanel}
              aria-label="Open all notes"
              title="Open Notes in sidebar"
              className="flex h-6 w-6 items-center justify-center rounded-lg text-[var(--muted)] transition hover:bg-[var(--field-hover)] hover:text-[var(--text)]"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {active ? (
        <button
          type="button"
          onClick={() => {
            setEditing(active);
            setEditorOpen(true);
          }}
          className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl text-left transition hover:opacity-95"
        >
          <p className="line-clamp-1 shrink-0 text-[12.5px] font-semibold text-[var(--text)]">
            {active.title}
          </p>
          <p className="mt-1 line-clamp-4 min-h-0 flex-1 whitespace-pre-line text-[11px] leading-relaxed text-[var(--soft)] [@media(min-height:840px)]:line-clamp-5">
            {active.body || "Click to write…"}
          </p>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setEditorOpen(true);
          }}
          className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[var(--border-strong)] text-center text-[11px] text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--text)]"
        >
          <Plus className="h-4 w-4" />
          Capture a note
        </button>
      )}

      <div className="mt-2 flex shrink-0 items-center justify-between gap-2 pt-1">
        <span className="font-mono-tabular text-[9.5px] text-[var(--muted)]">
          {active ? relativeTime(active.updatedAt) : "0 notes"}
        </span>
        {notes.length > 1 && (
          <div className="flex items-center gap-1">
            {notes.slice(0, 5).map((n, i) => (
              <button
                key={n.id}
                type="button"
                aria-label={`View note ${i + 1}: ${n.title}`}
                onClick={() => setIndex(i)}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  i === safeIdx
                    ? "w-4 bg-[var(--accent)]"
                    : "w-1.5 bg-[var(--border-strong)] hover:bg-[var(--muted)]"
                )}
              />
            ))}
          </div>
        )}
      </div>

      <NoteEditorModal open={editorOpen} onClose={() => setEditorOpen(false)} note={editing} />
    </section>
  );
}

/* ------------------- Full Manganum Sidebar Timer Panel -------------------- */
export function TimerPanelView() {
  const { data, settings, updateSettings } = useApp();
  const today = todayKey();
  const minutesToday = data.focusLog
    .filter((entry) => todayKey(new Date(entry.completedAt)) === today)
    .reduce((sum, entry) => sum + entry.minutes, 0);

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto pr-0.5 thin-scroll">
      <div className="shrink-0">
        <FocusTimerCard expanded />
      </div>

      <div className="card-flat shrink-0 p-3.5">
        <p className="text-xs font-semibold text-[var(--text)]">Intervals (minutes)</p>
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          {(
            [
              ["work", "Focus", settings.focus.work],
              ["short", "Short", settings.focus.short],
              ["long", "Long", settings.focus.long],
            ] as const
          ).map(([key, label, value]) => (
            <label key={key} className="space-y-1">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                {label}
              </span>
              <input
                type="number"
                min={1}
                max={120}
                value={value}
                onChange={(event) =>
                  updateSettings((prev) => ({
                    ...prev,
                    focus: {
                      ...prev.focus,
                      [key]: Math.max(1, Math.min(120, Number(event.target.value) || 1)),
                    },
                  }))
                }
                className="h-8.5 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-2.5 font-mono-tabular text-xs text-[var(--text)] outline-none focus:border-[var(--accent)]"
              />
            </label>
          ))}
        </div>
        <div className="mt-2 border-t border-[var(--border-subtle)] pt-1">
          <Toggle
            compact
            checked={settings.focus.sound}
            onChange={(sound) =>
              updateSettings((prev) => ({ ...prev, focus: { ...prev.focus, sound } }))
            }
            label="Completion chime"
          />
          <Toggle
            compact
            checked={settings.focus.autoStart}
            onChange={(autoStart) =>
              updateSettings((prev) => ({ ...prev, focus: { ...prev.focus, autoStart } }))
            }
            label="Auto-start next block"
          />
        </div>
      </div>

      <div className="card-flat flex flex-col p-3.5">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-semibold text-[var(--text)]">Session log</p>
          <span className="font-mono-tabular text-[10px] text-[var(--muted)]">
            {minutesToday}m today
          </span>
        </div>
        {data.focusLog.length === 0 ? (
          <p className="py-3 text-center text-[11px] text-[var(--muted)]">
            Completed Pomodoro blocks appear here locally.
          </p>
        ) : (
          <div className="space-y-1">
            {[...data.focusLog]
              .sort((a, b) => b.completedAt - a.completedAt)
              .slice(0, 10)
              .map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-[var(--field-hover)]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--success-ink)]" />
                  <span className="min-w-0 flex-1 truncate text-xs text-[var(--text)]">
                    {entry.minutes}m {entry.mode === "work" ? "focus" : "break"}
                    {entry.taskTitle ? ` · ${entry.taskTitle}` : ""}
                  </span>
                  <span className="shrink-0 font-mono-tabular text-[10px] text-[var(--muted)]">
                    {relativeTime(entry.completedAt)}
                  </span>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}

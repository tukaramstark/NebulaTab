import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Bot,
  Code2,
  Image as ImageIcon,
  Pencil,
  PenLine,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Video,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { AITool } from "@/types";
import { useApp } from "@/context/AppContext";
import { useOpenLink } from "@/hooks/useOpenLink";
import { AI_CATEGORIES, DEFAULT_AI_TOOLS } from "@/lib/defaults";
import { hostOf, normalizeUrl, uid } from "@/lib/utils";
import { cn } from "@/utils/cn";
import {
  Button,
  EmptyState,
  Field,
  IconButton,
  IconTile,
  Modal,
  SearchInput,
  Select,
  Textarea,
} from "@/components/ui";

const categoryIcon: Record<string, LucideIcon> = {
  Chatbots: Bot,
  Coding: Code2,
  Image: ImageIcon,
  Video: Video,
  Writing: PenLine,
  Productivity: Zap,
};

const gradientChoices = [
  "linear-gradient(135deg,#8b5cf6,#ec4899)",
  "linear-gradient(135deg,#0ea5e9,#22d3ee)",
  "linear-gradient(135deg,#f59e0b,#ef4444)",
  "linear-gradient(135deg,#10b981,#14b8a6)",
  "linear-gradient(135deg,#6366f1,#1e293b)",
  "linear-gradient(135deg,#f97316,#facc15)",
];

interface ToolForm {
  name: string;
  url: string;
  category: string;
  description: string;
  gradient: string;
}

export function AIToolsPage({ embedded = false }: { embedded?: boolean }) {
  const { data, update, toast } = useApp();
  const openLink = useOpenLink();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AITool | null>(null);
  const [form, setForm] = useState<ToolForm>({
    name: "",
    url: "",
    category: "Chatbots",
    description: "",
    gradient: gradientChoices[0],
  });
  const [error, setError] = useState("");

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return data.aiTools.filter((tool) => {
      const inCategory = category === "All" || tool.category === category;
      const match =
        !term ||
        tool.name.toLowerCase().includes(term) ||
        tool.description.toLowerCase().includes(term) ||
        tool.category.toLowerCase().includes(term);
      return inCategory && match;
    });
  }, [data.aiTools, query, category]);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    data.aiTools.forEach((tool) => map.set(tool.category, (map.get(tool.category) ?? 0) + 1));
    return map;
  }, [data.aiTools]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: "",
      url: "",
      category: category === "All" ? "Chatbots" : category,
      description: "",
      gradient: gradientChoices[data.aiTools.length % gradientChoices.length],
    });
    setError("");
    setModalOpen(true);
  };

  const openEdit = (tool: AITool) => {
    setEditing(tool);
    setForm({
      name: tool.name,
      url: tool.url,
      category: tool.category,
      description: tool.description,
      gradient: tool.gradient,
    });
    setError("");
    setModalOpen(true);
  };

  const save = () => {
    const name = form.name.trim();
    const url = normalizeUrl(form.url);
    if (!name) {
      setError("Give this tool a name.");
      return;
    }
    if (!url) {
      setError("Enter a valid web address.");
      return;
    }
    if (editing) {
      update("aiTools", (prev) =>
        prev.map((tool) =>
          tool.id === editing.id
            ? {
                ...tool,
                name: name.slice(0, 40),
                url,
                category: form.category,
                description: form.description.trim().slice(0, 140),
                gradient: form.gradient,
              }
            : tool
        )
      );
      toast("AI tool updated");
    } else {
      update("aiTools", (prev) => [
        {
          id: uid("ai"),
          name: name.slice(0, 40),
          url,
          category: form.category,
          description: form.description.trim().slice(0, 140) || "Custom AI shortcut.",
          gradient: form.gradient,
          custom: true,
        },
        ...prev,
      ]);
      toast("AI tool added to your studio");
    }
    setModalOpen(false);
  };

  const remove = (tool: AITool) => {
    update("aiTools", (prev) => prev.filter((entry) => entry.id !== tool.id));
    toast(`${tool.name} removed`, {
      action: { label: "Undo", run: () => update("aiTools", (prev) => [tool, ...prev]) },
    });
  };

  const togglePin = (tool: AITool) => {
    const pinned = data.quickLinks.some((link) => link.url === tool.url);
    if (pinned) {
      update("quickLinks", (prev) => prev.filter((link) => link.url !== tool.url));
      toast(`${tool.name} unpinned from quick links`);
    } else {
      update("quickLinks", (prev) => [
        ...prev,
        { id: uid("ql"), title: tool.name.slice(0, 40), url: tool.url },
      ]);
      toast(`${tool.name} pinned to quick links`);
    }
  };

  const restoreDefaults = () => {
    const previous = data.aiTools;
    update("aiTools", (prev) => [
      ...DEFAULT_AI_TOOLS,
      ...prev.filter(
        (tool) => tool.custom && !DEFAULT_AI_TOOLS.some((entry) => entry.id === tool.id)
      ),
    ]);
    toast("Starter AI directory restored", {
      action: { label: "Undo", run: () => update("aiTools", previous) },
    });
  };

  return (
    <div
      className={cn(
        "flex h-full min-h-0 w-full flex-col overflow-hidden",
        embedded ? "p-3.5" : "mx-auto max-w-[1380px] px-3 pb-2.5 pt-2 sm:px-4 lg:px-5 lg:pb-3"
      )}
    >
      <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2.5">
        {embedded ? (
          <p className="text-xs text-[var(--muted)]">
            {data.aiTools.length} curated AI tools across six categories · click to launch or pin to
            Dock
          </p>
        ) : (
          <div>
            <h1
              className="text-xl font-bold tracking-tight text-[var(--hero-ink)] sm:text-2xl"
              style={{ textShadow: "var(--hero-text-shadow)" }}
            >
              AI Studio
            </h1>
            <p
              className="mt-0.5 text-xs text-[var(--hero-muted)]"
              style={{ textShadow: "var(--hero-text-shadow)" }}
            >
              {data.aiTools.length} curated tools across six focused categories
            </p>
          </div>
        )}
        <div className="flex items-center gap-2">
          <Button variant="glass" size="sm" onClick={restoreDefaults}>
            <RotateCcw className="h-3.5 w-3.5" /> Restore defaults
          </Button>
          <Button variant="primary" size="sm" onClick={openAdd}>
            <Plus className="h-3.5 w-3.5" /> Add AI tool
          </Button>
        </div>
      </div>

      {/* Filter bar */}
      <div className="card mb-3 shrink-0 p-2.5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search AI tools by name, task, or category…"
            className="min-w-0 flex-1"
          />
          <div className="flex gap-1 overflow-x-auto pb-0.5 no-scrollbar">
            {["All", ...AI_CATEGORIES].map((entry) => {
              const Icon = categoryIcon[entry] ?? Sparkles;
              const active = category === entry;
              return (
                <button
                  key={entry}
                  type="button"
                  onClick={() => setCategory(entry)}
                  className={cn(
                    "relative inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-[11px] font-medium transition-colors",
                    active
                      ? "text-white"
                      : "text-[var(--soft)] hover:bg-[var(--field)] hover:text-[var(--text)]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="ai-category-pill"
                      transition={{ type: "spring", stiffness: 500, damping: 36 }}
                      className="absolute inset-0 rounded-xl shadow-sm"
                      style={{ background: "var(--accent)" }}
                    />
                  )}
                  <Icon className="relative z-10 h-3 w-3" />
                  <span className="relative z-10">{entry}</span>
                  <span
                    className={cn(
                      "relative z-10 font-mono-tabular text-[10px]",
                      active ? "text-white/75" : "text-[var(--muted)]"
                    )}
                  >
                    {entry === "All" ? data.aiTools.length : counts.get(entry) ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pr-1 thin-scroll">
      {visible.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<Search className="h-5 w-5" />}
            title="No AI tools found"
            description={
              query
                ? "Try a broader query, or add your favorite platform to this collection."
                : "Add an AI shortcut to get started."
            }
            action={
              <Button variant="primary" size="sm" onClick={openAdd}>
                <Plus className="h-3.5 w-3.5" /> Add AI tool
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence initial={false}>
            {visible.map((tool) => {
              const Icon = categoryIcon[tool.category] ?? Sparkles;
              const pinned = data.quickLinks.some((link) => link.url === tool.url);
              return (
                <motion.div
                  key={tool.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.18 }}
                  className="group card relative flex flex-col overflow-hidden p-4 hover:-translate-y-0.5"
                >
                  <div
                    className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-18 blur-2xl transition-opacity duration-300 group-hover:opacity-35"
                    style={{ background: tool.gradient }}
                  />
                  <div className="relative flex items-start justify-between gap-2">
                    <IconTile
                      title={tool.name}
                      url={tool.url}
                      gradientOverride={tool.gradient}
                      size={42}
                    />
                    <div className="flex items-center gap-0.5 opacity-80 transition sm:opacity-0 sm:group-hover:opacity-100">
                      <IconButton
                        label={pinned ? `Unpin ${tool.name}` : `Pin ${tool.name} to quick links`}
                        onClick={() => togglePin(tool)}
                        className="h-7 w-7"
                      >
                        <Pin className={cn("h-3 w-3", pinned && "text-[var(--accent-ink)]")} />
                      </IconButton>
                      <IconButton
                        label={`Edit ${tool.name}`}
                        onClick={() => openEdit(tool)}
                        className="h-7 w-7"
                      >
                        <Pencil className="h-3 w-3" />
                      </IconButton>
                      <IconButton
                        label={`Remove ${tool.name}`}
                        onClick={() => remove(tool)}
                        className="h-7 w-7 hover:bg-[var(--danger-bg)] hover:text-[var(--danger-ink)]"
                      >
                        <Trash2 className="h-3 w-3" />
                      </IconButton>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openLink(tool.name, tool.url)}
                    className="relative mt-3.5 block flex-1 text-left"
                  >
                    <p className="flex items-center gap-1.5 text-[14px] font-semibold text-[var(--text)]">
                      <span className="truncate">{tool.name}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--muted)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent-ink)]" />
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--muted)]">
                      {tool.description}
                    </p>
                  </button>

                  <div className="relative mt-3.5 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                    <span className="inline-flex items-center gap-1 rounded-md bg-[var(--field)] px-2 py-0.5 text-[10px] font-medium text-[var(--soft)]">
                      <Icon className="h-2.5 w-2.5 text-[var(--accent-ink)]" /> {tool.category}
                    </span>
                    <span className="truncate text-[10px] text-[var(--muted)]">
                      {hostOf(tool.url)}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit AI tool" : "Add an AI tool"}
        description="Build a personal directory of the AI platforms you rely on."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={save}>
              {editing ? "Save changes" : "Add to studio"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field
            label="Tool name"
            value={form.name}
            onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
            placeholder="Perplexity"
            maxLength={40}
          />
          <Field
            label="Web address"
            value={form.url}
            onChange={(event) => setForm((prev) => ({ ...prev, url: event.target.value }))}
            placeholder="perplexity.ai"
            error={error}
          />
          <label className="block space-y-1.5">
            <span className="block text-xs font-medium text-[var(--soft)]">Category</span>
            <Select
              value={form.category}
              onChange={(event) => setForm((prev) => ({ ...prev, category: event.target.value }))}
            >
              {AI_CATEGORIES.map((entry) => (
                <option key={entry} value={entry}>
                  {entry}
                </option>
              ))}
            </Select>
          </label>
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[var(--soft)]">Short description</span>
            <Textarea
              rows={2}
              value={form.description}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, description: event.target.value }))
              }
              placeholder="What do you use it for?"
              maxLength={140}
            />
          </div>
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[var(--soft)]">Card glow</span>
            <div className="flex flex-wrap gap-2">
              {gradientChoices.map((gradient) => (
                <button
                  key={gradient}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, gradient }))}
                  aria-label="Choose tool gradient"
                  aria-pressed={form.gradient === gradient}
                  className={cn(
                    "h-8 w-8 rounded-xl border-2 transition",
                    form.gradient === gradient
                      ? "scale-110 border-[var(--text)]"
                      : "border-transparent hover:scale-105"
                  )}
                  style={{ background: gradient }}
                />
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

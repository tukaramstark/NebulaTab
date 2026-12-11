import { useCallback, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bookmark,
  Check,
  Image as ImageIcon,
  Maximize2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type { QuickLink, SidebarPanelId } from "@/types";
import { useApp } from "@/context/AppContext";
import { cn } from "@/utils/cn";
import { hostOf, normalizeUrl, uid } from "@/lib/utils";
import { Button, Field, IconTile, Modal } from "@/components/ui";

interface TooltipState {
  label: string;
  sublabel?: string;
  x: number;
}

export function Dock({
  activePanel,
  onOpenPanel,
  onOpenFocusMode,
  compact = false,
}: {
  activePanel?: SidebarPanelId;
  onOpenPanel: (panel: Exclude<SidebarPanelId, null>) => void;
  onOpenFocusMode: () => void;
  compact?: boolean;
}) {
  const { data, settings, update, recordVisit, toast } = useApp();
  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [editingMode, setEditingMode] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<QuickLink | null>(null);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const links = data.quickLinks;

  const showTooltip = useCallback(
    (el: HTMLElement | null, label: string, sublabel?: string) => {
      if (!el || !wrapperRef.current) return;
      const wrapperRect = wrapperRef.current.getBoundingClientRect();
      const itemRect = el.getBoundingClientRect();
      setTooltip({
        label,
        sublabel,
        x: itemRect.left - wrapperRect.left + itemRect.width / 2,
      });
    },
    []
  );

  const clearHover = useCallback(() => {
    setHoveredSlot(null);
    setTooltip(null);
  }, []);

  const motionFor = (slot: number) => {
    if (compact || editingMode || hoveredSlot === null || !settings.animations) {
      return { scale: 1, y: 0 };
    }
    const dist = Math.abs(hoveredSlot - slot);
    if (dist === 0) return { scale: 1.18, y: -7 };
    if (dist === 1) return { scale: 1.07, y: -2.5 };
    return { scale: 1, y: 0 };
  };

  const openCreate = () => {
    setEditingLink(null);
    setTitle("");
    setUrl("");
    setError("");
    setModalOpen(true);
    clearHover();
  };

  const openEdit = (link: QuickLink) => {
    setEditingLink(link);
    setTitle(link.title);
    setUrl(link.url);
    setError("");
    setModalOpen(true);
    clearHover();
  };

  const save = () => {
    const cleanTitle = title.trim();
    const target = normalizeUrl(url);
    if (!cleanTitle) {
      setError("Give the shortcut a title.");
      return;
    }
    if (!target) {
      setError("Enter a valid web address, such as linear.app.");
      return;
    }
    if (editingLink) {
      update("quickLinks", (prev) =>
        prev.map((item) =>
          item.id === editingLink.id
            ? { ...item, title: cleanTitle.slice(0, 40), url: target }
            : item
        )
      );
      toast(`Updated ${cleanTitle}`);
    } else {
      update("quickLinks", (prev) => [
        ...prev,
        { id: uid("ql"), title: cleanTitle.slice(0, 40), url: target },
      ]);
      toast(`${cleanTitle} added to Dock`);
    }
    setModalOpen(false);
  };

  const remove = (link: QuickLink) => {
    update("quickLinks", (prev) => prev.filter((entry) => entry.id !== link.id));
    toast(`${link.title} removed from Dock`, {
      action: { label: "Undo", run: () => update("quickLinks", (prev) => [...prev, link]) },
    });
  };

  const handleDrop = (targetId: string) => {
    setOverId(null);
    if (!dragId || dragId === targetId) {
      setDragId(null);
      return;
    }
    update("quickLinks", (prev) => {
      const next = [...prev];
      const from = next.findIndex((item) => item.id === dragId);
      const to = next.findIndex((item) => item.id === targetId);
      if (from < 0 || to < 0) return prev;
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setDragId(null);
  };

  const internalActions = [
    {
      id: "dock-bookmarks",
      panelId: "bookmarks" as const,
      label: "Bookmarks",
      sublabel: "Open collections",
      icon: Bookmark,
      gradient: "linear-gradient(135deg, #38bdf8, #2563eb)",
      onClick: () => {
        clearHover();
        onOpenPanel("bookmarks");
      },
    },
    {
      id: "dock-ai",
      panelId: "ai" as const,
      label: "AI Studio",
      sublabel: "Open AI tools",
      icon: Sparkles,
      gradient: "linear-gradient(135deg, #8b5cf6, #ec4899)",
      onClick: () => {
        clearHover();
        onOpenPanel("ai");
      },
    },
    {
      id: "dock-wallpapers",
      panelId: "wallpapers" as const,
      label: "Wallpapers",
      sublabel: "Change backdrop",
      icon: ImageIcon,
      gradient: "linear-gradient(135deg, #14b8a6, #0ea5e9)",
      onClick: () => {
        clearHover();
        onOpenPanel("wallpapers");
      },
    },
    {
      id: "dock-focus",
      panelId: null,
      label: "Focus Mode",
      sublabel: "Esc to exit",
      icon: Maximize2,
      gradient: "linear-gradient(135deg, #334155, #0f172a)",
      onClick: () => {
        clearHover();
        onOpenFocusMode();
      },
    },
  ];

  const baseActionSlot = links.length;
  const addSlot = baseActionSlot + internalActions.length;
  const editSlot = addSlot + 1;

  if (compact) {
    return (
      <section aria-label="Quick links" className="w-full">
        <div className="dock-surface mx-auto flex max-w-full items-center gap-2 overflow-x-auto rounded-[20px] px-2.5 py-1.5 no-scrollbar">
          {links.map((link) => (
            <a
              key={link.id}
              href={link.url}
              target={settings.openInNewTab ? "_blank" : "_self"}
              rel="noopener noreferrer"
              aria-label={link.title}
              title={link.title}
              onClick={() => recordVisit({ title: link.title, url: link.url })}
              className="flex shrink-0 flex-col items-center gap-0.5 active:scale-95"
            >
              <IconTile title={link.title} url={link.url} size={36} />
              <span className="max-w-[46px] truncate text-[9px] font-medium text-[var(--soft)]">
                {link.title}
              </span>
            </a>
          ))}
          <span className="mx-0.5 h-6 w-px shrink-0 bg-[var(--border-strong)]" />
          <button
            type="button"
            onClick={openCreate}
            aria-label="Add quick link"
            className="flex shrink-0 flex-col items-center gap-0.5 active:scale-95"
          >
            <span className="flex h-[36px] w-[36px] items-center justify-center rounded-[10px] border border-dashed border-[var(--border-strong)] bg-[var(--field)] text-[var(--soft)]">
              <Plus className="h-4 w-4" />
            </span>
            <span className="text-[9px] font-medium text-[var(--muted)]">Add</span>
          </button>
        </div>

        <DockShortcutModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          editingLink={editingLink}
          title={title}
          url={url}
          error={error}
          onChangeTitle={(v) => {
            setTitle(v);
            if (error) setError("");
          }}
          onChangeUrl={(v) => {
            setUrl(v);
            if (error) setError("");
          }}
          onSave={save}
          onRemove={(link) => {
            remove(link);
            setModalOpen(false);
          }}
        />
      </section>
    );
  }

  return (
    <section
      ref={wrapperRef}
      aria-label="Quick links"
      data-testid="desktop-dock"
      onMouseLeave={clearHover}
      className="relative z-20 inline-flex max-w-full flex-col items-center"
    >
      <AnimatePresence>
        {tooltip && (
          <motion.div
            key="dock-tooltip"
            role="tooltip"
            initial={{ opacity: 0, x: "-50%", y: 6, scale: 0.94, left: tooltip.x }}
            animate={{ opacity: 1, x: "-50%", y: 0, scale: 1, left: tooltip.x }}
            exit={{ opacity: 0, x: "-50%", y: 4, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 520, damping: 34, mass: 0.55 }}
            className="glass-popover pointer-events-none absolute -top-10 z-50 flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1 text-[11px] font-medium text-[var(--text)]"
          >
            <span>{tooltip.label}</span>
            {tooltip.sublabel && (
              <span className="text-[10px] font-normal text-[var(--muted)]">
                · {tooltip.sublabel}
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="dock-surface flex max-w-[calc(100vw-110px)] items-center gap-2 rounded-[22px] px-2.5 py-[7px]">
        <div
          className={cn(
            "flex max-w-[54vw] items-center gap-2 px-0.5",
            links.length > 9 ? "-my-1.5 overflow-x-auto py-1.5 no-scrollbar" : "overflow-visible"
          )}
        >
          {links.map((link, index) => {
            const target = motionFor(index);
            const isDragging = dragId === link.id;
            const isOver = overId === link.id && dragId !== link.id;
            return (
              <div
                key={link.id}
                draggable
                onDragStart={(e) => {
                  setDragId(link.id);
                  e.dataTransfer.setData("text/plain", link.id);
                  e.dataTransfer.effectAllowed = "move";
                  clearHover();
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setOverId(link.id);
                }}
                onDragLeave={() => setOverId((prev) => (prev === link.id ? null : prev))}
                onDragEnd={() => {
                  setDragId(null);
                  setOverId(null);
                }}
                onDrop={() => handleDrop(link.id)}
                className={cn(
                  "relative flex shrink-0 items-center justify-center",
                  isDragging && "opacity-40"
                )}
              >
                <motion.a
                  href={link.url}
                  target={settings.openInNewTab ? "_blank" : "_self"}
                  rel="noopener noreferrer"
                  aria-label={link.title}
                  data-dock-item={link.title}
                  animate={target}
                  transition={{ type: "spring", stiffness: 460, damping: 26 }}
                  onMouseEnter={(e) => {
                    setHoveredSlot(index);
                    showTooltip(
                      e.currentTarget,
                      editingMode ? `Edit ${link.title}` : link.title,
                      editingMode ? "Click to modify" : hostOf(link.url)
                    );
                  }}
                  onFocus={(e) => {
                    setHoveredSlot(index);
                    showTooltip(e.currentTarget, link.title, hostOf(link.url));
                  }}
                  onBlur={clearHover}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    openEdit(link);
                  }}
                  onClick={(e) => {
                    if (editingMode) {
                      e.preventDefault();
                      openEdit(link);
                      return;
                    }
                    recordVisit({ title: link.title, url: link.url });
                  }}
                  className={cn(
                    "relative flex h-[40px] w-[40px] items-center justify-center rounded-[12px] transition-shadow focus-visible:outline-2 focus-visible:outline-[var(--accent)]",
                    isOver && "ring-2 ring-[var(--accent)]",
                    editingMode && "ring-1 ring-[var(--accent-border)]"
                  )}
                >
                  <IconTile title={link.title} url={link.url} size={40} />
                </motion.a>

                {editingMode && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      remove(link);
                    }}
                    aria-label={`Remove ${link.title}`}
                    className="absolute -right-1 -top-1 z-10 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-rose-500 text-white shadow-md transition hover:scale-110"
                  >
                    <X className="h-2.5 w-2.5" strokeWidth={2.8} />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <span
          aria-hidden="true"
          className="mx-0.5 h-6.5 w-px shrink-0 bg-[var(--border-strong)]"
        />

        <div className="flex shrink-0 items-center gap-2">
          {internalActions.map((action, idx) => {
            const slot = baseActionSlot + idx;
            const Icon = action.icon;
            const isOpen = action.panelId !== null && activePanel === action.panelId;
            return (
              <div key={action.id} className="relative flex flex-col items-center">
                <motion.button
                  type="button"
                  aria-label={action.label}
                  data-dock-item={action.label}
                  animate={motionFor(slot)}
                  transition={{ type: "spring", stiffness: 460, damping: 26 }}
                  onMouseEnter={(e) => {
                    setHoveredSlot(slot);
                    showTooltip(e.currentTarget, action.label, action.sublabel);
                  }}
                  onFocus={(e) => {
                    setHoveredSlot(slot);
                    showTooltip(e.currentTarget, action.label, action.sublabel);
                  }}
                  onBlur={clearHover}
                  onClick={action.onClick}
                  className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-[12px] border border-white/20 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.34),0_6px_14px_-6px_rgba(0,0,0,0.45)] active:scale-95"
                  style={{ background: action.gradient }}
                >
                  <Icon className="h-[17px] w-[17px]" strokeWidth={1.9} />
                </motion.button>
                {isOpen && (
                  <span className="absolute -bottom-[5px] h-1 w-1 rounded-full bg-[var(--text)]" />
                )}
              </div>
            );
          })}

          <motion.button
            type="button"
            aria-label="Add quick link"
            data-dock-item="Add quick link"
            animate={motionFor(addSlot)}
            transition={{ type: "spring", stiffness: 460, damping: 26 }}
            onMouseEnter={(e) => {
              setHoveredSlot(addSlot);
              showTooltip(e.currentTarget, "Add shortcut", "Pin website");
            }}
            onFocus={(e) => {
              setHoveredSlot(addSlot);
              showTooltip(e.currentTarget, "Add shortcut", "Pin website");
            }}
            onBlur={clearHover}
            onClick={openCreate}
            className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-[12px] border border-dashed border-[var(--border-strong)] bg-[var(--field)] text-[var(--soft)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--field-hover)] hover:text-[var(--text)] active:scale-95"
          >
            <Plus className="h-[17px] w-[17px]" />
          </motion.button>

          {links.length > 0 && (
            <motion.button
              type="button"
              aria-label={editingMode ? "Done editing dock" : "Edit dock"}
              aria-pressed={editingMode}
              data-dock-item="Edit dock"
              animate={motionFor(editSlot)}
              transition={{ type: "spring", stiffness: 460, damping: 26 }}
              onMouseEnter={(e) => {
                setHoveredSlot(editSlot);
                showTooltip(
                  e.currentTarget,
                  editingMode ? "Done editing" : "Manage Dock",
                  editingMode ? "Save order" : "Edit or remove"
                );
              }}
              onFocus={(e) => {
                setHoveredSlot(editSlot);
                showTooltip(
                  e.currentTarget,
                  editingMode ? "Done editing" : "Manage Dock"
                );
              }}
              onBlur={clearHover}
              onClick={() => setEditingMode((prev) => !prev)}
              className={cn(
                "flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-[10px] border transition-colors active:scale-95",
                editingMode
                  ? "border-[var(--accent-border)] bg-[var(--accent-bg)] text-[var(--accent-ink)]"
                  : "border-transparent text-[var(--muted)] hover:bg-[var(--field-hover)] hover:text-[var(--text)]"
              )}
            >
              {editingMode ? (
                <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
              ) : (
                <Pencil className="h-3.5 w-3.5" />
              )}
            </motion.button>
          )}
        </div>
      </div>

      <DockShortcutModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingLink={editingLink}
        title={title}
        url={url}
        error={error}
        onChangeTitle={(v) => {
          setTitle(v);
          if (error) setError("");
        }}
        onChangeUrl={(v) => {
          setUrl(v);
          if (error) setError("");
        }}
        onSave={save}
        onRemove={(link) => {
          remove(link);
          setModalOpen(false);
        }}
      />
    </section>
  );
}

function DockShortcutModal({
  open,
  onClose,
  editingLink,
  title,
  url,
  error,
  onChangeTitle,
  onChangeUrl,
  onSave,
  onRemove,
}: {
  open: boolean;
  onClose: () => void;
  editingLink: QuickLink | null;
  title: string;
  url: string;
  error: string;
  onChangeTitle: (value: string) => void;
  onChangeUrl: (value: string) => void;
  onSave: () => void;
  onRemove: (link: QuickLink) => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingLink ? "Edit Dock shortcut" : "Add Dock shortcut"}
      description="Pin your favorite websites to the Dock. Drag icons to reorder."
      size="sm"
      footer={
        <>
          {editingLink && (
            <Button
              variant="danger"
              size="sm"
              className="mr-auto"
              onClick={() => onRemove(editingLink)}
            >
              <Trash2 className="h-3.5 w-3.5" /> Remove
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={onSave}>
            {editingLink ? "Save changes" : "Add to Dock"}
          </Button>
        </>
      }
    >
      <div className="space-y-3.5">
        <Field
          label="Title"
          value={title}
          onChange={(e) => onChangeTitle(e.target.value)}
          placeholder="Linear"
          maxLength={40}
        />
        <Field
          label="Web address"
          value={url}
          onChange={(e) => onChangeUrl(e.target.value)}
          placeholder="linear.app"
          hint="https:// is added automatically."
          error={error}
          onKeyDown={(e) => {
            if (e.key === "Enter") onSave();
          }}
        />
      </div>
    </Modal>
  );
}

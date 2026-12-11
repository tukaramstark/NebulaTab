import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Bookmark,
  CheckCircle2,
  Clock,
  CornerDownLeft,
  Eye,
  EyeOff,
  Globe,
  Home,
  LayoutDashboard,
  Maximize2,
  Moon,
  PanelLeft,
  Play,
  Search,
  Settings2,
  Shuffle,
  Sparkles,
  StickyNote,
  Sun,
  User,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useOpenLink } from "@/hooks/useOpenLink";
import { LAUNCHER_ITEMS } from "@/components/ManganumSidebar";
import { DIRECTORY_APPS, SEARCH_ENGINES } from "@/lib/defaults";
import type { DashboardSpace, SidebarPanelId } from "@/types";
import { detectDirectUrl, hostOf, relativeTime } from "@/lib/utils";
import { cn } from "@/utils/cn";

interface PaletteItem {
  id: string;
  label: string;
  hint?: string;
  group: string;
  icon: ReactNode;
  run: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onSelectPanel,
  onSelectSpace,
  onOpenSettings,
  onOpenFocusMode,
}: {
  open: boolean;
  onClose: () => void;
  onSelectPanel: (panel: SidebarPanelId) => void;
  onSelectSpace: (space: DashboardSpace) => void;
  onOpenSettings: () => void;
  onOpenFocusMode: () => void;
}) {
  const {
    data,
    settings,
    update,
    updateSettings,
    shuffleWallpaper,
    toggleTimer,
    toast,
  } = useApp();
  const openLink = useOpenLink();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const panels: PaletteItem[] = [
      {
        id: "panel-home",
        label: "Home Dashboard",
        hint: "Return to your HiTab canvas",
        group: "Open panel",
        icon: <Home className="h-3.5 w-3.5" />,
        run: () => {
          onSelectPanel(null);
          onSelectSpace("home");
        },
      },
      ...LAUNCHER_ITEMS.map((item) => ({
        id: `panel-${item.id}`,
        label: item.label,
        hint: item.subtitle,
        group: "Open panel",
        icon: item.renderIcon(false),
        run: () => onSelectPanel(item.id),
      })),
      {
        id: "panel-about",
        label: "Profile & Developer",
        hint: "Mr. AP · Ashutosh Palhare",
        group: "Open panel",
        icon: <User className="h-3.5 w-3.5" />,
        run: () => onSelectPanel("about"),
      },
    ];

    const actions: PaletteItem[] = [
      {
        id: "act-focus",
        label: "Enter Focus Mode",
        hint: "Minimal clock, date & wallpaper (Esc to exit)",
        group: "Actions",
        icon: <Maximize2 className="h-3.5 w-3.5" />,
        run: onOpenFocusMode,
      },
      {
        id: "act-timer",
        label: "Start / pause Pomodoro timer",
        hint: `Toggle ${settings.focus.work}-minute timer`,
        group: "Actions",
        icon: <Play className="h-3.5 w-3.5" />,
        run: toggleTimer,
      },
      {
        id: "act-sidebar",
        label: settings.sidebarCollapsed ? "Expand sidebar rail" : "Collapse sidebar rail",
        hint: "Toggle labels on the vertical app launcher",
        group: "Actions",
        icon: <PanelLeft className="h-3.5 w-3.5" />,
        run: () => updateSettings({ sidebarCollapsed: !settings.sidebarCollapsed }),
      },
      {
        id: "act-zen",
        label: settings.zenMode ? "Exit Zen view" : "Toggle Zen view",
        hint: "Show or hide modular dashboard widgets",
        group: "Actions",
        icon: settings.zenMode ? (
          <Eye className="h-3.5 w-3.5" />
        ) : (
          <EyeOff className="h-3.5 w-3.5" />
        ),
        run: () => {
          onSelectPanel(null);
          updateSettings({ zenMode: !settings.zenMode });
        },
      },
      {
        id: "act-shuffle",
        label: "Shuffle wallpaper",
        hint: "Switch to a fresh backdrop",
        group: "Actions",
        icon: <Shuffle className="h-3.5 w-3.5" />,
        run: shuffleWallpaper,
      },
      {
        id: "act-theme",
        label: `Switch to ${settings.theme === "dark" ? "light" : "dark"} theme`,
        hint: `Currently ${settings.theme}`,
        group: "Actions",
        icon:
          settings.theme === "dark" ? (
            <Sun className="h-3.5 w-3.5" />
          ) : (
            <Moon className="h-3.5 w-3.5" />
          ),
        run: () =>
          updateSettings({ theme: settings.theme === "dark" ? "light" : "dark" }),
      },
      {
        id: "act-settings",
        label: "Open settings",
        hint: "Theme, layout, weather, widgets & local backup",
        group: "Actions",
        icon: <Settings2 className="h-3.5 w-3.5" />,
        run: onOpenSettings,
      },
    ];

    const quickLinks: PaletteItem[] = [...data.quickLinks, ...data.desktopTiles].map((link) => ({
      id: `ql-${link.id}`,
      label: link.title,
      hint: hostOf(link.url),
      group: "Shortcuts",
      icon: <Globe className="h-3.5 w-3.5" />,
      run: () => openLink(link.title, link.url),
    }));

    const bookmarks: PaletteItem[] = data.bookmarks.map((bookmark) => ({
      id: `bm-${bookmark.id}`,
      label: bookmark.title,
      hint: hostOf(bookmark.url),
      group: "Bookmarks",
      icon: <Bookmark className="h-3.5 w-3.5" />,
      run: () => openLink(bookmark.title, bookmark.url),
    }));

    const aiTools: PaletteItem[] = data.aiTools.map((tool) => ({
      id: `ai-${tool.id}`,
      label: tool.name,
      hint: tool.description,
      group: "AI tools",
      icon: <Sparkles className="h-3.5 w-3.5" />,
      run: () => openLink(tool.name, tool.url),
    }));

    const notes: PaletteItem[] = data.notes.map((note) => ({
      id: `note-${note.id}`,
      label: note.title,
      hint: note.body.replace(/\n+/g, " ").slice(0, 70) || "Note",
      group: "Notes",
      icon: <StickyNote className="h-3.5 w-3.5" />,
      run: () => onSelectPanel("notes"),
    }));

    const tasks: PaletteItem[] = data.tasks
      .filter((t) => !t.done)
      .map((task) => ({
        id: `task-${task.id}`,
        label: task.title,
        hint: "Press Enter to mark complete",
        group: "Tasks",
        icon: <CheckCircle2 className="h-3.5 w-3.5" />,
        run: () => {
          update("tasks", (prev) =>
            prev.map((t) => (t.id === task.id ? { ...t, done: true } : t))
          );
          toast(`Completed “${task.title}”`);
        },
      }));

    const directory: PaletteItem[] = DIRECTORY_APPS.map((app) => ({
      id: `dir-${app.id}`,
      label: app.title,
      hint: hostOf(app.url),
      group:
        app.category === "google"
          ? "Google apps"
          : app.category === "games"
            ? "Games"
            : "Social",
      icon: <ArrowUpRight className="h-3.5 w-3.5" />,
      run: () => openLink(app.title, app.url),
    }));

    const recents: PaletteItem[] = data.recents.slice(0, 4).map((recent) => ({
      id: `recent-${recent.id}`,
      label: recent.title,
      hint: `Opened ${relativeTime(recent.visitedAt)}`,
      group: "Recent",
      icon: <Clock className="h-3.5 w-3.5" />,
      run: () => openLink(recent.title, recent.url),
    }));

    const trimmed = query.trim();
    const term = trimmed.toLowerCase();
    const all = [
      ...panels,
      ...actions,
      ...quickLinks,
      ...bookmarks,
      ...aiTools,
      ...notes,
      ...tasks,
      ...directory,
      ...recents,
    ];

    if (!term) {
      return [...panels.slice(0, 7), ...actions.slice(0, 5), ...bookmarks.slice(0, 4), ...recents.slice(0, 3)];
    }

    const engine =
      SEARCH_ENGINES.find((entry) => entry.id === settings.searchEngine) ?? SEARCH_ENGINES[0];
    const directUrl = detectDirectUrl(trimmed);

    const searchResult: PaletteItem = {
      id: "web-search",
      label: `Search ${engine.name} for “${trimmed}”`,
      hint: "Open search results",
      group: "Web",
      icon: <Search className="h-3.5 w-3.5" />,
      run: () => openLink(trimmed, engine.searchUrl(trimmed)),
    };

    const seen = new Set<string>();
    const matches = all
      .filter((item) => {
        const hit =
          item.label.toLowerCase().includes(term) ||
          (item.hint?.toLowerCase().includes(term) ?? false);
        const dedupeKey = `${item.group}:${item.label.toLowerCase()}`;
        if (!hit || seen.has(dedupeKey)) return false;
        seen.add(dedupeKey);
        return true;
      })
      .sort((a, b) => {
        const aExact =
          a.label.toLowerCase() === term ? 0 : a.label.toLowerCase().startsWith(term) ? 1 : 2;
        const bExact =
          b.label.toLowerCase() === term ? 0 : b.label.toLowerCase().startsWith(term) ? 1 : 2;
        return aExact - bExact;
      })
      .slice(0, 10);

    const results: PaletteItem[] = [];
    if (directUrl) {
      results.push({
        id: "direct-url",
        label: `Open ${hostOf(directUrl)}`,
        hint: directUrl,
        group: "Direct link",
        icon: <Globe className="h-3.5 w-3.5" />,
        run: () => openLink(hostOf(directUrl), directUrl),
      });
    }
    return matches.length > 0 ? [...results, ...matches, searchResult] : [...results, searchResult];
  }, [
    query,
    data.bookmarks,
    data.quickLinks,
    data.desktopTiles,
    data.aiTools,
    data.notes,
    data.tasks,
    data.recents,
    settings.theme,
    settings.searchEngine,
    settings.zenMode,
    settings.sidebarCollapsed,
    settings.focus.work,
    onSelectPanel,
    onSelectSpace,
    onOpenFocusMode,
    onOpenSettings,
    shuffleWallpaper,
    toggleTimer,
    update,
    updateSettings,
    openLink,
    toast,
  ]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    itemRefs.current[active]?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const grouped = useMemo(() => {
    const map = new Map<string, { item: PaletteItem; index: number }[]>();
    items.forEach((item, index) => {
      const bucket = map.get(item.group) ?? [];
      bucket.push({ item, index });
      map.set(item.group, bucket);
    });
    return Array.from(map.entries());
  }, [items]);

  const execute = (item?: PaletteItem) => {
    if (!item) return;
    item.run();
    onClose();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((prev) => (prev + 1) % Math.max(1, items.length));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((prev) => (prev - 1 + items.length) % Math.max(1, items.length));
    } else if (event.key === "Enter") {
      event.preventDefault();
      execute(items[active]);
    } else if (event.key === "Escape") {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[85] flex items-start justify-center p-4 pt-[10vh] sm:pt-[13vh]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#040711]/60 backdrop-blur-md"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -8 }}
            transition={{ type: "spring", stiffness: 460, damping: 34 }}
            className="glass-popover relative z-10 flex max-h-[70vh] w-full max-w-[600px] flex-col overflow-hidden rounded-[24px]"
          >
            <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4">
              <Search className="h-4 w-4 shrink-0 text-[var(--accent-ink)]" />
              <input
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Search, open a sidebar panel, or run a command…"
                aria-label="Command palette search"
                className="h-13 flex-1 bg-transparent text-[14px] text-[var(--text)] outline-none placeholder:text-[var(--muted)]"
              />
              <kbd className="rounded-md border border-[var(--border)] bg-[var(--field)] px-1.5 py-0.5 font-mono-tabular text-[10px] text-[var(--muted)]">
                esc
              </kbd>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-2 thin-scroll">
              {grouped.map(([group, entries]) => (
                <div key={group} className="mb-1.5">
                  <p className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--subtle)]">
                    {group}
                  </p>
                  {entries.map(({ item, index }) => {
                    const selected = index === active;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        ref={(node) => {
                          itemRefs.current[index] = node;
                        }}
                        onClick={() => execute(item)}
                        onMouseEnter={() => setActive(index)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors",
                          selected
                            ? "bg-[var(--accent-bg)] text-[var(--text)]"
                            : "text-[var(--soft)] hover:bg-[var(--field)]"
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors",
                            selected
                              ? "border-[var(--accent-border)] bg-[var(--accent-bg)] text-[var(--accent-ink)]"
                              : "border-[var(--border-subtle)] bg-[var(--field)] text-[var(--muted)]"
                          )}
                        >
                          {item.icon}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-medium text-[var(--text)]">
                            {item.label}
                          </span>
                          {item.hint && (
                            <span className="block truncate text-[11px] text-[var(--muted)]">
                              {item.hint}
                            </span>
                          )}
                        </span>
                        {selected && (
                          <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-[var(--accent-ink)]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] px-4 py-2.5 text-[10px] text-[var(--muted)]">
              <span className="inline-flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded border border-[var(--border)] bg-[var(--field)] px-1 py-0.5 font-mono-tabular">
                    ↑
                  </kbd>
                  <kbd className="rounded border border-[var(--border)] bg-[var(--field)] px-1 py-0.5 font-mono-tabular">
                    ↓
                  </kbd>
                  navigate
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded border border-[var(--border)] bg-[var(--field)] px-1 py-0.5 font-mono-tabular">
                    ↵
                  </kbd>
                  open
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <LayoutDashboard className="h-3 w-3" /> NebulaTab Command
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

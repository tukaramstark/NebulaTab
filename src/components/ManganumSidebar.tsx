import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bookmark,
  CheckSquare,
  Flame,
  Image as ImageIcon,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  PinOff,
  Settings2,
  Sparkles,
  StickyNote,
  Sun,
  Timer,
  X,
} from "lucide-react";
import type { SidebarPanelId, ThemeMode } from "@/types";
import { useApp } from "@/context/AppContext";
import { BrandMark } from "@/components/Shell";
import { DeveloperCard } from "@/components/DeveloperCard";
import {
  GoalsWidget,
  HabitsWidget,
  NotesBrowser,
  PlannerWidget,
  TasksWidget,
  TimerPanelView,
} from "@/components/Productivity";
import { AppsWidget } from "@/components/Discovery";
import { BookmarksPage } from "@/pages/Bookmarks";
import { AIToolsPage } from "@/pages/AITools";
import { WallpapersPage } from "@/pages/Wallpapers";
import { DEFAULT_PROFILE_NAME } from "@/lib/defaults";
import { initials } from "@/lib/utils";
import { cn } from "@/utils/cn";

type ActivePanel = Exclude<SidebarPanelId, null>;

interface LauncherItem {
  id: ActivePanel;
  label: string;
  subtitle: string;
  accent: string;
  wide?: boolean;
  group: "productivity" | "hubs";
  renderIcon: (active: boolean) => ReactNode;
}

const themeOrder: ThemeMode[] = ["light", "dark", "system"];

function formatMiniTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function CalendarDayIcon() {
  const day = new Date().getDate();
  return (
    <span className="flex h-[17px] w-[17px] flex-col overflow-hidden rounded-[4px] border border-current leading-none">
      <span className="h-[4px] w-full bg-current opacity-80" />
      <span className="flex flex-1 items-center justify-center font-mono-tabular text-[8.5px] font-bold">
        {day}
      </span>
    </span>
  );
}

export const LAUNCHER_ITEMS: LauncherItem[] = [
  {
    id: "tasks",
    label: "Tasks",
    subtitle: "Priorities & daily checklist",
    accent: "#10b981",
    group: "productivity",
    renderIcon: () => <CheckSquare className="h-[17px] w-[17px]" strokeWidth={1.9} />,
  },
  {
    id: "notes",
    label: "Notes",
    subtitle: "Quick local notebook",
    accent: "#f59e0b",
    group: "productivity",
    renderIcon: () => <StickyNote className="h-[17px] w-[17px]" strokeWidth={1.9} />,
  },
  {
    id: "planner",
    label: "Planner",
    subtitle: "Time-block your day",
    accent: "#3b82f6",
    group: "productivity",
    renderIcon: () => <CalendarDayIcon />,
  },
  {
    id: "habits",
    label: "Habits & Goals",
    subtitle: "Streaks & daily intentions",
    accent: "#f43f5e",
    group: "productivity",
    renderIcon: () => <Flame className="h-[17px] w-[17px]" strokeWidth={1.9} />,
  },
  {
    id: "timer",
    label: "Timer",
    subtitle: "Pomodoro blocks & session log",
    accent: "#8b5cf6",
    group: "productivity",
    renderIcon: () => <Timer className="h-[17px] w-[17px]" strokeWidth={1.9} />,
  },
  {
    id: "bookmarks",
    label: "Bookmarks",
    subtitle: "Folders, drag-and-drop, import & export",
    accent: "#0ea5e9",
    wide: true,
    group: "hubs",
    renderIcon: () => <Bookmark className="h-[17px] w-[17px]" strokeWidth={1.9} />,
  },
  {
    id: "ai",
    label: "AI Studio",
    subtitle: "Curated & custom AI platforms",
    accent: "#a855f7",
    wide: true,
    group: "hubs",
    renderIcon: () => <Sparkles className="h-[17px] w-[17px]" strokeWidth={1.9} />,
  },
  {
    id: "wallpapers",
    label: "Wallpapers",
    subtitle: "Unsplash, local uploads & URL",
    accent: "#14b8a6",
    wide: true,
    group: "hubs",
    renderIcon: () => <ImageIcon className="h-[17px] w-[17px]" strokeWidth={1.9} />,
  },
  {
    id: "apps",
    label: "Apps Hub",
    subtitle: "Google, AI, games, social & recents",
    accent: "#6366f1",
    group: "hubs",
    renderIcon: () => <LayoutGrid className="h-[17px] w-[17px]" strokeWidth={1.9} />,
  },
];

const ABOUT_META = {
  id: "about" as const,
  label: "Profile & Developer",
  subtitle: "Local profile · Static & private",
  accent: "#5b7cfa",
  wide: false,
};

function RailTooltip({ label, show }: { label: string; show: boolean }) {
  if (!show) return null;
  return (
    <span
      role="tooltip"
      className="glass-popover pointer-events-none absolute left-[calc(100%+12px)] top-1/2 z-[60] -translate-x-1 -translate-y-1/2 whitespace-nowrap rounded-xl px-2.5 py-1 text-[11px] font-medium text-[var(--text)] opacity-0 transition-all duration-150 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
    >
      {label}
    </span>
  );
}

export function ManganumSidebar({
  activePanel,
  onSelectPanel,
  onGoHome,
  onOpenSettings,
  onOpenFocusMode,
}: {
  activePanel: SidebarPanelId;
  onSelectPanel: (panel: SidebarPanelId) => void;
  onGoHome: () => void;
  onOpenSettings: () => void;
  onOpenFocusMode: () => void;
}) {
  const { data, settings, updateSettings, timer } = useApp();
  const [expandedWidth, setExpandedWidth] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const collapsed = settings.sidebarCollapsed;
  const pinned = settings.sidebarPinned;
  const themeIndex = themeOrder.indexOf(settings.theme);
  const nextTheme = themeOrder[(themeIndex + 1) % themeOrder.length];
  const ThemeIcon =
    settings.theme === "light" ? Sun : settings.theme === "dark" ? Moon : Monitor;

  const openTasksCount = data.tasks.filter((t) => !t.done).length;
  const profileName = settings.userName || DEFAULT_PROFILE_NAME;
  const profileInitials = initials(profileName) || "AP";

  useEffect(() => {
    setExpandedWidth(false);
  }, [activePanel]);

  useEffect(() => {
    if (!activePanel || pinned) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Let inner portaled dialogs/modals handle Escape first.
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      onSelectPanel(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activePanel, pinned, onSelectPanel]);

  const toggleItem = (id: ActivePanel) => {
    onSelectPanel(activePanel === id ? null : id);
  };

  const toggleCollapsed = () => {
    updateSettings({ sidebarCollapsed: !collapsed });
  };

  const togglePinned = () => {
    const nextPinned = !pinned;
    updateSettings({
      sidebarPinned: nextPinned,
      sidebarPanel: nextPinned ? activePanel : null,
    });
  };

  const activeMeta =
    activePanel === "about"
      ? ABOUT_META
      : LAUNCHER_ITEMS.find((item) => item.id === activePanel) ?? null;

  const prodItems = LAUNCHER_ITEMS.filter((i) => i.group === "productivity");
  const hubItems = LAUNCHER_ITEMS.filter((i) => i.group === "hubs");

  const railOffset = collapsed ? 66 : 204;

  const panelWidthStyle = !activeMeta
    ? undefined
    : activeMeta.wide
      ? expandedWidth
        ? `calc(100vw - ${railOffset + 12}px)`
        : `min(1040px, calc(100vw - ${railOffset + 16}px))`
      : expandedWidth
        ? `min(780px, calc(100vw - ${railOffset + 16}px))`
        : `min(404px, calc(100vw - ${railOffset + 16}px))`;

  return (
    <>
      {/* ==================== Left Slim Floating Manganum Rail (Desktop) ==================== */}
      <aside
        aria-label="App launcher sidebar"
        data-testid="manganum-sidebar"
        data-collapsed={collapsed ? "true" : "false"}
        className={cn(
          "relative z-[55] hidden h-full shrink-0 flex-col py-2.5 pl-2.5 pr-0 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:flex",
          collapsed ? "w-[58px]" : "w-[196px]"
        )}
      >
        <div className="manganum-rail flex h-full min-h-0 flex-col rounded-[20px]">
          {/* Brand / Home trigger */}
          <div
            className={cn(
              "flex h-[48px] shrink-0 items-center border-b border-[var(--border-subtle)]",
              collapsed ? "justify-center px-1" : "justify-between px-2.5"
            )}
          >
            <button
              type="button"
              onClick={onGoHome}
              aria-label="Home dashboard"
              aria-current={activePanel === null ? "page" : undefined}
              className={cn(
                "group relative flex min-w-0 items-center gap-2.5 rounded-xl py-1 text-left transition",
                collapsed ? "justify-center" : "px-0.5"
              )}
            >
              <BrandMark size={28} />
              {!collapsed && (
                <div className="min-w-0">
                  <span className="block truncate font-display text-[13px] font-bold tracking-tight text-[var(--text)]">
                    NebulaTab
                  </span>
                </div>
              )}
              <RailTooltip label="NebulaTab · Home" show={collapsed} />
            </button>

            {!collapsed && (
              <button
                type="button"
                onClick={toggleCollapsed}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-lg text-[var(--muted)] transition hover:bg-[var(--field-hover)] hover:text-[var(--text)]"
              >
                <PanelLeftClose className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* App launcher vertical stack */}
          <nav
            aria-label="Sidebar apps"
            className="flex min-h-0 flex-1 flex-col items-center justify-between gap-1 px-1.5 py-2 [@media(min-height:760px)]:py-2.5"
          >
            <div className="flex w-full flex-col gap-0.5 [@media(min-height:760px)]:gap-1">
              {!collapsed && (
                <span className="px-2 pb-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--subtle)]">
                  Apps
                </span>
              )}
              {prodItems.map((item) => {
                const active = activePanel === item.id;
                const isTimer = item.id === "timer";
                const isTasks = item.id === "tasks";
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    aria-label={item.label}
                    aria-pressed={active}
                    data-sidebar-item={item.id}
                    className={cn(
                      "group relative flex h-8 w-full items-center gap-2.5 rounded-xl transition-all duration-150 active:scale-95 [@media(min-height:760px)]:h-9",
                      collapsed ? "justify-center px-0" : "px-2",
                      active
                        ? "bg-[var(--field-hover)] text-[var(--text)]"
                        : "text-[var(--soft)] hover:bg-[var(--field)] hover:text-[var(--text)]"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="manganum-indicator"
                        transition={{ type: "spring", stiffness: 500, damping: 36 }}
                        className="absolute -left-1.5 top-1/2 h-4.5 w-[3px] -translate-y-1/2 rounded-r-full"
                        style={{ background: item.accent }}
                      />
                    )}
                    <span
                      className={cn(
                        "flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-lg transition-transform duration-150 group-hover:scale-105",
                        active && "shadow-sm"
                      )}
                      style={{
                        color: active ? "#ffffff" : item.accent,
                        background: active
                          ? item.accent
                          : `color-mix(in srgb, ${item.accent} 14%, transparent)`,
                      }}
                    >
                      {item.renderIcon(active)}
                    </span>
                    {!collapsed && (
                      <span className="min-w-0 flex-1 truncate text-left text-[12px] font-medium">
                        {item.label}
                      </span>
                    )}
                    {!collapsed && isTasks && openTasksCount > 0 && (
                      <span className="font-mono-tabular text-[10px] text-[var(--muted)]">
                        {openTasksCount}
                      </span>
                    )}
                    {!collapsed && isTimer && (
                      <span
                        className={cn(
                          "rounded-md px-1.5 py-0.5 font-mono-tabular text-[9.5px] font-medium",
                          timer.running
                            ? "bg-[var(--accent-bg)] text-[var(--accent-ink)]"
                            : "text-[var(--muted)]"
                        )}
                      >
                        {timer.running ? formatMiniTime(timer.remaining) : `${settings.focus.work}m`}
                      </span>
                    )}
                    {collapsed && isTimer && timer.running && (
                      <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 animate-pulse rounded-full bg-violet-400" />
                    )}
                    <RailTooltip
                      label={
                        isTimer && timer.running
                          ? `Pomodoro · ${formatMiniTime(timer.remaining)}`
                          : item.label
                      }
                      show={collapsed && !active}
                    />
                  </button>
                );
              })}

              {/* Hairline divider */}
              <div
                aria-hidden="true"
                className={cn(
                  "my-1 h-px bg-[var(--border-subtle)]",
                  collapsed ? "mx-1.5" : "mx-1"
                )}
              />

              {!collapsed && (
                <span className="px-2 pb-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--subtle)]">
                  Studios
                </span>
              )}
              {hubItems.map((item) => {
                const active = activePanel === item.id;
                const isBookmarks = item.id === "bookmarks";
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    aria-label={item.label}
                    aria-pressed={active}
                    data-sidebar-item={item.id}
                    className={cn(
                      "group relative flex h-8 w-full items-center gap-2.5 rounded-xl transition-all duration-150 active:scale-95 [@media(min-height:760px)]:h-9",
                      collapsed ? "justify-center px-0" : "px-2",
                      active
                        ? "bg-[var(--field-hover)] text-[var(--text)]"
                        : "text-[var(--soft)] hover:bg-[var(--field)] hover:text-[var(--text)]"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="manganum-indicator"
                        transition={{ type: "spring", stiffness: 500, damping: 36 }}
                        className="absolute -left-1.5 top-1/2 h-4.5 w-[3px] -translate-y-1/2 rounded-r-full"
                        style={{ background: item.accent }}
                      />
                    )}
                    <span
                      className={cn(
                        "flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-lg transition-transform duration-150 group-hover:scale-105",
                        active && "shadow-sm"
                      )}
                      style={{
                        color: active ? "#ffffff" : item.accent,
                        background: active
                          ? item.accent
                          : `color-mix(in srgb, ${item.accent} 14%, transparent)`,
                      }}
                    >
                      {item.renderIcon(active)}
                    </span>
                    {!collapsed && (
                      <span className="min-w-0 flex-1 truncate text-left text-[12px] font-medium">
                        {item.label}
                      </span>
                    )}
                    {!collapsed && isBookmarks && (
                      <span className="font-mono-tabular text-[10px] text-[var(--muted)]">
                        {data.bookmarks.length}
                      </span>
                    )}
                    <RailTooltip label={item.label} show={collapsed && !active} />
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Bottom utilities */}
          <div className="flex shrink-0 flex-col gap-0.5 border-t border-[var(--border-subtle)] px-1.5 py-2">
            <button
              type="button"
              onClick={onOpenFocusMode}
              aria-label="Focus Mode"
              className={cn(
                "group relative flex h-7.5 w-full items-center gap-2.5 rounded-xl text-[11.5px] font-medium text-[var(--muted)] transition hover:bg-[var(--field)] hover:text-[var(--text)]",
                collapsed ? "justify-center px-0" : "px-2"
              )}
            >
              <Maximize2 className="h-[14px] w-[14px] shrink-0" />
              {!collapsed && <span className="truncate">Focus Mode</span>}
              <RailTooltip label="Focus Mode (Esc to exit)" show={collapsed} />
            </button>

            <button
              type="button"
              onClick={() => updateSettings({ theme: nextTheme })}
              aria-label={`Switch theme (currently ${settings.theme})`}
              className={cn(
                "group relative flex h-7.5 w-full items-center gap-2.5 rounded-xl text-[11.5px] font-medium text-[var(--muted)] transition hover:bg-[var(--field)] hover:text-[var(--text)]",
                collapsed ? "justify-center px-0" : "px-2"
              )}
            >
              <ThemeIcon className="h-[14px] w-[14px] shrink-0" />
              {!collapsed && <span className="capitalize">{settings.theme} theme</span>}
              <RailTooltip label={`Theme: ${settings.theme}`} show={collapsed} />
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Settings"
              className={cn(
                "group relative flex h-7.5 w-full items-center gap-2.5 rounded-xl text-[11.5px] font-medium text-[var(--muted)] transition hover:bg-[var(--field)] hover:text-[var(--text)]",
                collapsed ? "justify-center px-0" : "px-2"
              )}
            >
              <Settings2 className="h-[14px] w-[14px] shrink-0" />
              {!collapsed && <span className="truncate">Settings</span>}
              <RailTooltip label="Settings" show={collapsed} />
            </button>

            {collapsed && (
              <button
                type="button"
                onClick={toggleCollapsed}
                aria-label="Expand sidebar"
                className="group relative flex h-7.5 w-full items-center justify-center rounded-xl text-[var(--muted)] transition hover:bg-[var(--field)] hover:text-[var(--text)]"
              >
                <PanelLeftOpen className="h-[14px] w-[14px] shrink-0" />
                <RailTooltip label="Expand sidebar" show />
              </button>
            )}

            {/* Profile & Developer trigger */}
            <button
              type="button"
              onClick={() => toggleItem("about")}
              aria-label="Profile and developer info"
              aria-pressed={activePanel === "about"}
              data-sidebar-item="about"
              className={cn(
                "group relative mt-0.5 flex w-full items-center gap-2 rounded-xl border p-1 text-left transition",
                activePanel === "about"
                  ? "border-[var(--accent-border)] bg-[var(--accent-bg)]"
                  : "border-transparent hover:border-[var(--border-subtle)] hover:bg-[var(--field)]",
                collapsed && "justify-center"
              )}
            >
              <span
                className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full font-display text-[10px] font-bold text-white shadow-sm"
                style={{
                  background:
                    "linear-gradient(135deg, color-mix(in srgb, var(--accent) 82%, #fff), var(--accent))",
                }}
              >
                {profileInitials}
              </span>
              {!collapsed && (
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11.5px] font-semibold leading-tight text-[var(--text)]">
                    {profileName}
                  </span>
                  <span className="block truncate text-[9.5px] text-[var(--muted)]">
                    Profile &amp; About
                  </span>
                </span>
              )}
              <RailTooltip label={`${profileName} · About`} show={collapsed && activePanel !== "about"} />
            </button>
          </div>
        </div>
      </aside>

      {/* ==================== Slide-Out Manganum App Panel ==================== */}
      <AnimatePresence>
        {activePanel && activeMeta && (
          <>
            {/* Subtle click-away backdrop when unpinned */}
            {!pinned && (
              <motion.div
                key="manganum-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                onClick={() => onSelectPanel(null)}
                className="fixed inset-0 z-[45] bg-[#040814]/34 backdrop-blur-[3px]"
              />
            )}

            <motion.section
              key="manganum-panel"
              aria-label={`${activeMeta.label} panel`}
              data-testid="manganum-panel"
              initial={{ opacity: 0, x: -20, scale: 0.985 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -14, scale: 0.988, transition: { duration: 0.16 } }}
              transition={{ type: "spring", stiffness: 440, damping: 36 }}
              style={isDesktop ? { left: railOffset, width: panelWidthStyle } : undefined}
              className="manganum-panel fixed inset-x-2.5 bottom-[70px] top-2.5 z-[50] flex flex-col overflow-hidden rounded-[22px] lg:inset-x-auto lg:bottom-2.5 lg:top-2.5"
            >
              {/* Panel Header */}
              <div className="flex h-[52px] shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                    style={{ background: activeMeta.accent }}
                  >
                    {activePanel === "about" ? (
                      <span className="font-display text-[10px] font-extrabold">
                        {profileInitials}
                      </span>
                    ) : (
                      (activeMeta as LauncherItem).renderIcon(true)
                    )}
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-[14px] font-bold tracking-tight text-[var(--text)]">
                      {activeMeta.label}
                    </h2>
                    <p className="truncate text-[10.5px] text-[var(--muted)]">
                      {activeMeta.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={togglePinned}
                    aria-label={pinned ? "Unpin sidebar panel" : "Pin sidebar panel"}
                    aria-pressed={pinned}
                    title={pinned ? "Unpin panel" : "Keep panel pinned open"}
                    className={cn(
                      "hidden h-7.5 w-7.5 items-center justify-center rounded-xl border transition lg:inline-flex",
                      pinned
                        ? "border-[var(--accent-border)] bg-[var(--accent-bg)] text-[var(--accent-ink)]"
                        : "border-transparent text-[var(--muted)] hover:bg-[var(--field-hover)] hover:text-[var(--text)]"
                    )}
                  >
                    {pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandedWidth((prev) => !prev)}
                    aria-label={expandedWidth ? "Restore panel width" : "Expand panel width"}
                    title={expandedWidth ? "Compact width" : "Expand width"}
                    className="hidden h-7.5 w-7.5 items-center justify-center rounded-xl text-[var(--muted)] transition hover:bg-[var(--field-hover)] hover:text-[var(--text)] lg:inline-flex"
                  >
                    {expandedWidth ? (
                      <Minimize2 className="h-3.5 w-3.5" />
                    ) : (
                      <Maximize2 className="h-3.5 w-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (pinned) updateSettings({ sidebarPinned: false, sidebarPanel: null });
                      onSelectPanel(null);
                    }}
                    aria-label="Close panel"
                    title="Close panel (Esc)"
                    className="flex h-7.5 w-7.5 items-center justify-center rounded-xl text-[var(--muted)] transition hover:bg-[var(--field-hover)] hover:text-[var(--text)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Panel Body — strictly internally scrolled */}
              <div className="min-h-0 flex-1 overflow-hidden">
                {activePanel === "tasks" && (
                  <div className="h-full p-3.5">
                    <TasksWidget expanded embedded />
                  </div>
                )}
                {activePanel === "notes" && (
                  <div className="flex h-full flex-col overflow-hidden p-3.5">
                    <NotesBrowser />
                  </div>
                )}
                {activePanel === "planner" && (
                  <div className="h-full p-3.5">
                    <PlannerWidget expanded embedded />
                  </div>
                )}
                {activePanel === "habits" && (
                  <div className="grid h-full min-h-0 grid-rows-2 gap-3 overflow-hidden p-3.5">
                    <div className="card-flat min-h-0 overflow-hidden p-3">
                      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                        Habits
                      </p>
                      <div className="h-[calc(100%-22px)]">
                        <HabitsWidget expanded embedded />
                      </div>
                    </div>
                    <div className="card-flat min-h-0 overflow-hidden p-3">
                      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                        Daily goals
                      </p>
                      <div className="h-[calc(100%-22px)]">
                        <GoalsWidget embedded />
                      </div>
                    </div>
                  </div>
                )}
                {activePanel === "timer" && (
                  <div className="h-full p-3.5">
                    <TimerPanelView />
                  </div>
                )}
                {activePanel === "bookmarks" && <BookmarksPage embedded />}
                {activePanel === "ai" && <AIToolsPage embedded />}
                {activePanel === "wallpapers" && <WallpapersPage embedded />}
                {activePanel === "apps" && (
                  <div className="h-full p-3.5">
                    <AppsWidget
                      embedded
                      includeRecents
                      onNavigate={(target) => {
                        if (target === "ai") onSelectPanel("ai");
                        else if (target === "bookmarks") onSelectPanel("bookmarks");
                        else if (target === "wallpapers") onSelectPanel("wallpapers");
                        else onSelectPanel(null);
                      }}
                    />
                  </div>
                )}
                {activePanel === "about" && (
                  <div className="h-full overflow-y-auto p-4 thin-scroll">
                    <DeveloperCard />
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPanel(null);
                        onOpenSettings();
                      }}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--field)] py-2 text-xs font-medium text-[var(--soft)] transition hover:bg-[var(--field-hover)] hover:text-[var(--text)]"
                    >
                      <Settings2 className="h-3.5 w-3.5" /> Open all preferences
                    </button>
                  </div>
                )}
              </div>
            </motion.section>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

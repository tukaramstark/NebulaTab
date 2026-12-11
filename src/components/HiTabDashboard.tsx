import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Columns2,
  Eye,
  EyeOff,
  Gamepad2,
  Globe,
  Heart,
  History,
  Home,
  Image as ImageIcon,
  LayoutGrid,
  Maximize2,
  Pencil,
  Plus,
  Search,
  Settings2,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  X,
} from "lucide-react";
import type { DashboardLayout, DashboardSpace, QuickLink, SidebarPanelId, WidgetId } from "@/types";
import { useApp } from "@/context/AppContext";
import { useOpenLink } from "@/hooks/useOpenLink";
import { useWeather, WeatherWidget } from "@/components/WeatherWidget";
import { Dock } from "@/components/Dock";
import { BrandMark } from "@/components/Shell";
import {
  FocusTimerTile,
  GoalsWidget,
  HabitsWidget,
  NotesWidget,
  PlannerWidget,
  ProductivityHubCard,
  QuickNoteTile,
  TasksWidget,
} from "@/components/Productivity";
import { DEFAULT_PROFILE_NAME, DIRECTORY_APPS, SEARCH_ENGINES } from "@/lib/defaults";
import {
  detectDirectUrl,
  formatClock,
  formatDate,
  greetingFor,
  hostOf,
  normalizeUrl,
  relativeTime,
  shortCityName,
  uid,
} from "@/lib/utils";
import { cn } from "@/utils/cn";
import { Button, Field, IconTile, Modal } from "@/components/ui";

type ActivePanel = Exclude<SidebarPanelId, null>;

const QUICK_WIDGETS: { id: WidgetId; label: string }[] = [
  { id: "weather", label: "Weather" },
  { id: "tiles", label: "App tiles" },
  { id: "focus", label: "Timer" },
  { id: "tasks", label: "Tasks" },
  { id: "planner", label: "Planner" },
  { id: "habits", label: "Habits" },
  { id: "goals", label: "Goals" },
  { id: "notes", label: "Notes" },
  { id: "quicklinks", label: "Dock" },
];

const SPACES: { id: DashboardSpace; label: string; icon: typeof Home }[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "apps", label: "Apps", icon: LayoutGrid },
  { id: "workspace", label: "Board", icon: Columns2 },
];

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );
  useEffect(() => {
    const update = () => setIsDesktop(window.innerWidth >= 1024);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return isDesktop;
}

function formatMiniTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/* ========================= HiTab Search Capsule ========================= */
function HiTabSearchBar() {
  const { data, settings, updateSettings, toast } = useApp();
  const openLink = useOpenLink();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [engineOpen, setEngineOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const engine =
    SEARCH_ENGINES.find((entry) => entry.id === settings.searchEngine) ?? SEARCH_ENGINES[0];

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) {
        setEngineOpen(false);
        setFocused(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const directUrl = useMemo(() => detectDirectUrl(query), [query]);

  const suggestions = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return [];
    const pool = [
      ...data.desktopTiles.map((link) => ({
        id: `dt-${link.id}`,
        title: link.title,
        url: link.url,
        kind: "Tile",
      })),
      ...data.quickLinks.map((link) => ({
        id: `ql-${link.id}`,
        title: link.title,
        url: link.url,
        kind: "Dock",
      })),
      ...data.bookmarks.map((bookmark) => ({
        id: `bm-${bookmark.id}`,
        title: bookmark.title,
        url: bookmark.url,
        kind: "Bookmark",
      })),
      ...data.aiTools.map((tool) => ({
        id: `ai-${tool.id}`,
        title: tool.name,
        url: tool.url,
        kind: "AI",
      })),
      ...DIRECTORY_APPS.map((app) => ({
        id: `app-${app.id}`,
        title: app.title,
        url: app.url,
        kind: "App",
      })),
    ];
    const seen = new Set<string>();
    return pool
      .filter((item) => {
        const match =
          item.title.toLowerCase().includes(term) ||
          hostOf(item.url).toLowerCase().includes(term);
        if (!match || seen.has(item.url)) return false;
        seen.add(item.url);
        return true;
      })
      .sort((a, b) => {
        const aStarts = a.title.toLowerCase().startsWith(term) ? 0 : 1;
        const bStarts = b.title.toLowerCase().startsWith(term) ? 0 : 1;
        return aStarts - bStarts;
      })
      .slice(0, 5);
  }, [query, data.desktopTiles, data.quickLinks, data.bookmarks, data.aiTools]);

  const rows = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return [];
    const list: {
      id: string;
      type: "url" | "search" | "link";
      title: string;
      subtitle: string;
      url: string;
      kind?: string;
    }[] = [];
    if (directUrl) {
      list.push({
        id: "direct-url",
        type: "url",
        title: `Open ${hostOf(directUrl)}`,
        subtitle: directUrl,
        url: directUrl,
        kind: "Direct URL",
      });
    }
    list.push({
      id: "engine-search",
      type: "search",
      title: `Search ${engine.name} for “${trimmed}”`,
      subtitle: "Press Enter to search",
      url: engine.searchUrl(trimmed),
    });
    suggestions.forEach((s) =>
      list.push({
        id: s.id,
        type: "link",
        title: s.title,
        subtitle: hostOf(s.url),
        url: s.url,
        kind: s.kind,
      })
    );
    return list;
  }, [query, directUrl, engine, suggestions]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  const submit = () => {
    const trimmed = query.trim();
    if (!trimmed) {
      toast("Type a search query or web address — or press Ctrl/⌘ K.", { tone: "info" });
      return;
    }
    const chosen = rows[activeIdx];
    if (chosen) {
      openLink(chosen.type === "search" ? trimmed : chosen.title, chosen.url);
    } else if (directUrl) {
      openLink(hostOf(directUrl), directUrl);
    } else {
      openLink(trimmed, engine.searchUrl(trimmed));
    }
    setFocused(false);
  };

  return (
    <div ref={wrapRef} className="relative z-30 mx-auto w-full max-w-[590px]">
      <div className="hitab-search flex h-[46px] items-center gap-2 rounded-full pl-1.5 pr-1.5 [@media(min-height:820px)]:h-[52px]">
        <div className="relative">
          <button
            type="button"
            onClick={() => setEngineOpen((prev) => !prev)}
            className="flex h-8.5 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-[var(--hero-ink)] transition hover:bg-white/15 [@media(min-height:820px)]:h-9.5"
            aria-expanded={engineOpen}
            aria-label="Choose search engine"
          >
            <span
              className="flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold text-white shadow-sm"
              style={{ background: engine.color }}
            >
              {engine.letter}
            </span>
            <span className="hidden sm:inline">{engine.name}</span>
            <ChevronDown
              className={cn(
                "h-3 w-3 opacity-75 transition-transform duration-200",
                engineOpen && "rotate-180"
              )}
            />
          </button>

          <AnimatePresence>
            {engineOpen && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.97 }}
                transition={{ duration: 0.14 }}
                className="glass-popover absolute left-0 top-12 z-50 w-48 rounded-2xl p-1.5"
              >
                {SEARCH_ENGINES.map((entry) => {
                  const selected = entry.id === settings.searchEngine;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => {
                        updateSettings({ searchEngine: entry.id });
                        setEngineOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs font-medium transition",
                        selected
                          ? "bg-[var(--accent-bg)] text-[var(--accent-ink)]"
                          : "text-[var(--soft)] hover:bg-[var(--field)] hover:text-[var(--text)]"
                      )}
                    >
                      <span
                        className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full text-[8px] font-bold text-white"
                        style={{ background: entry.color }}
                      >
                        {entry.letter}
                      </span>
                      <span className="flex-1">{entry.name}</span>
                      {selected && <Check className="h-3.5 w-3.5" />}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <span className="h-5 w-px shrink-0 bg-current opacity-18" />

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Search className="h-4 w-4 shrink-0 text-[var(--hero-muted)]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onFocus={() => setFocused(true)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" && rows.length) {
                event.preventDefault();
                setActiveIdx((prev) => (prev + 1) % rows.length);
              } else if (event.key === "ArrowUp" && rows.length) {
                event.preventDefault();
                setActiveIdx((prev) => (prev - 1 + rows.length) % rows.length);
              } else if (event.key === "Enter") {
                submit();
              } else if (event.key === "Escape") {
                setFocused(false);
              }
            }}
            placeholder={`Search ${engine.name} or enter a web address…`}
            aria-label={`Search ${engine.name}`}
            className="h-9 w-full min-w-0 bg-transparent text-[14px] text-[var(--hero-ink)] outline-none placeholder:text-[var(--hero-muted)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="shrink-0 rounded-full p-1 text-[var(--hero-muted)] transition hover:bg-white/15 hover:text-[var(--hero-ink)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={submit}
          aria-label="Search"
          className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-full text-white shadow-md transition hover:brightness-110 active:scale-95 sm:w-auto sm:gap-1.5 sm:px-4 sm:text-xs sm:font-semibold [@media(min-height:820px)]:h-9.5"
          style={{
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--accent) 90%, #fff), var(--accent))",
          }}
        >
          <span className="hidden sm:inline">{directUrl ? "Open" : "Search"}</span>
          {directUrl ? (
            <ArrowUpRight className="h-3.5 w-3.5" />
          ) : (
            <ArrowRight className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      <AnimatePresence>
        {focused && rows.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.99 }}
            transition={{ duration: 0.14 }}
            className="glass-popover absolute inset-x-0 top-[calc(100%+8px)] z-50 max-h-[280px] overflow-y-auto rounded-2xl p-1.5 thin-scroll"
          >
            {rows.map((row, idx) => {
              const active = idx === activeIdx;
              return (
                <button
                  key={row.id}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    openLink(row.type === "search" ? query.trim() : row.title, row.url);
                    setFocused(false);
                  }}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition",
                    active ? "bg-[var(--accent-bg)] text-[var(--text)]" : "hover:bg-[var(--field)]"
                  )}
                >
                  {row.type === "search" ? (
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[9.5px] font-bold text-white"
                      style={{ background: engine.color }}
                    >
                      {engine.letter}
                    </span>
                  ) : row.type === "url" ? (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-bg)] text-[var(--accent-ink)]">
                      <Globe className="h-3.5 w-3.5" />
                    </span>
                  ) : (
                    <IconTile title={row.title} url={row.url} size={28} />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium text-[var(--text)]">
                      {row.title}
                    </span>
                    <span className="block truncate text-[10px] text-[var(--muted)]">
                      {row.subtitle}
                    </span>
                  </span>
                  {row.kind && (
                    <span className="shrink-0 rounded-md border border-[var(--border)] bg-[var(--field)] px-1.5 py-0.5 text-[9.5px] font-medium text-[var(--muted)]">
                      {row.kind}
                    </span>
                  )}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ==================== Bare Floating HiTab App Tiles ===================== */
function DesktopTilesCluster({
  wide = false,
  onEditTile,
  onAddTile,
}: {
  wide?: boolean;
  onEditTile: (tile: QuickLink) => void;
  onAddTile: () => void;
}) {
  const { data, settings, update, recordVisit } = useApp();
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const maxVisible = wide ? 12 : 8;
  const tiles = data.desktopTiles.slice(0, maxVisible);

  const handleDrop = (targetId: string) => {
    setOverId(null);
    if (!dragId || dragId === targetId) {
      setDragId(null);
      return;
    }
    update("desktopTiles", (prev) => {
      const next = [...prev];
      const from = next.findIndex((t) => t.id === dragId);
      const to = next.findIndex((t) => t.id === targetId);
      if (from < 0 || to < 0) return prev;
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setDragId(null);
  };

  return (
    <section
      aria-label="Desktop app tiles"
      className={cn(
        "grid h-full min-h-0 content-center items-center justify-items-center gap-x-2 gap-y-2 px-1 [@media(min-height:800px)]:gap-y-3",
        wide ? "grid-cols-6 grid-rows-2" : "grid-cols-4 grid-rows-2"
      )}
    >
      {tiles.map((tile) => (
        <div
          key={tile.id}
          draggable
          onDragStart={(e) => {
            setDragId(tile.id);
            e.dataTransfer.setData("text/plain", tile.id);
            e.dataTransfer.effectAllowed = "move";
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setOverId(tile.id);
          }}
          onDragLeave={() => setOverId((p) => (p === tile.id ? null : p))}
          onDragEnd={() => {
            setDragId(null);
            setOverId(null);
          }}
          onDrop={() => handleDrop(tile.id)}
          className={cn(
            "group relative flex w-full max-w-[92px] flex-col items-center",
            dragId === tile.id && "opacity-40"
          )}
        >
          <a
            href={tile.url}
            target={settings.openInNewTab ? "_blank" : "_self"}
            rel="noopener noreferrer"
            onContextMenu={(e) => {
              e.preventDefault();
              onEditTile(tile);
            }}
            onClick={() => recordVisit({ title: tile.title, url: tile.url })}
            className="flex w-full flex-col items-center gap-1.5 text-center focus-visible:rounded-2xl"
          >
            <span
              className={cn(
                "flex h-[50px] w-[50px] items-center justify-center rounded-[16px] shadow-[0_14px_30px_-10px_rgba(2,6,20,0.62)] ring-1 ring-white/22 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1.5 group-hover:scale-[1.08] group-hover:ring-white/40 group-active:scale-95 [@media(min-height:820px)]:h-[56px] [@media(min-height:820px)]:w-[56px]",
                overId === tile.id && dragId !== tile.id && "ring-2 ring-[var(--accent)]"
              )}
            >
              <IconTile
                title={tile.title}
                url={tile.url}
                size={56}
                className="!h-full !w-full !rounded-[16px] !border-0 !shadow-none"
              />
            </span>
            <span
              className="w-full truncate text-[11px] font-medium text-[var(--hero-soft)] transition group-hover:text-[var(--hero-ink)]"
              style={{ textShadow: "var(--hero-text-shadow)" }}
            >
              {tile.title}
            </span>
          </a>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEditTile(tile);
            }}
            aria-label={`Edit ${tile.title} tile`}
            title="Edit tile"
            className="glass-popover absolute right-1.5 top-[-5px] flex h-5 w-5 items-center justify-center rounded-full text-[var(--soft)] opacity-0 transition group-hover:opacity-100 hover:text-[var(--text)]"
          >
            <Pencil className="h-2.5 w-2.5" />
          </button>
        </div>
      ))}

      {tiles.length < maxVisible && (
        <button
          type="button"
          onClick={onAddTile}
          aria-label="Add app tile"
          className="group flex w-full max-w-[92px] flex-col items-center gap-1.5 text-center"
        >
          <span className="flex h-[50px] w-[50px] items-center justify-center rounded-[16px] border border-dashed border-white/35 bg-white/10 text-[var(--hero-ink)] backdrop-blur-xl transition-all duration-200 group-hover:-translate-y-1 group-hover:border-[var(--accent)] group-hover:bg-white/20 [@media(min-height:820px)]:h-[56px] [@media(min-height:820px)]:w-[56px]">
            <Plus className="h-5 w-5" />
          </span>
          <span
            className="text-[11px] font-medium text-[var(--hero-muted)] group-hover:text-[var(--hero-ink)]"
            style={{ textShadow: "var(--hero-text-shadow)" }}
          >
            Add tile
          </span>
        </button>
      )}
    </section>
  );
}

/* ==================== Space 2: Full Categorized Apps ==================== */
type AppsSpaceTab = "google" | "ai" | "social" | "games" | "tiles" | "recent";

function AppsSpaceCanvas({
  onOpenPanel,
  onAddTile,
  onEditTile,
}: {
  onOpenPanel: (panel: ActivePanel) => void;
  onAddTile: () => void;
  onEditTile: (tile: QuickLink) => void;
}) {
  const { data, settings, update, recordVisit, toast } = useApp();
  const [tab, setTab] = useState<AppsSpaceTab>("google");

  const tabs: { id: AppsSpaceTab; label: string; icon: typeof Globe }[] = [
    { id: "google", label: "Google Apps", icon: Globe },
    { id: "ai", label: "AI Tools", icon: Sparkles },
    { id: "social", label: "Social", icon: ArrowUpRight },
    { id: "games", label: "Games", icon: Gamepad2 },
    { id: "tiles", label: "Home Tiles", icon: LayoutGrid },
    { id: "recent", label: "Recent", icon: History },
  ];

  const entries = useMemo(() => {
    if (tab === "ai") {
      return data.aiTools.map((t) => ({
        id: t.id,
        title: t.name,
        url: t.url,
        gradient: t.gradient,
        rawTile: null as QuickLink | null,
      }));
    }
    if (tab === "tiles") {
      return data.desktopTiles.map((t) => ({
        id: t.id,
        title: t.title,
        url: t.url,
        gradient: undefined,
        rawTile: t,
      }));
    }
    if (tab === "recent") {
      return data.recents.map((r) => ({
        id: r.id,
        title: r.title,
        url: r.url,
        gradient: undefined,
        rawTile: null as QuickLink | null,
        subtitle: relativeTime(r.visitedAt),
      }));
    }
    return DIRECTORY_APPS.filter((a) => a.category === tab).map((a) => ({
      id: a.id,
      title: a.title,
      url: a.url,
      gradient: undefined,
      rawTile: null as QuickLink | null,
    }));
  }, [tab, data.aiTools, data.desktopTiles, data.recents]);

  return (
    <div className="hitab-card flex h-full max-h-[440px] w-full max-w-[1000px] flex-col overflow-hidden">
      <div className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="flex max-w-full items-center gap-0.5 overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--field)] p-1 no-scrollbar">
          {tabs.map((entry) => {
            const Icon = entry.icon;
            const active = entry.id === tab;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => setTab(entry.id)}
                className={cn(
                  "relative inline-flex h-7.5 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-medium transition-colors",
                  active ? "text-white" : "text-[var(--soft)] hover:text-[var(--text)]"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="apps-space-pill"
                    transition={{ type: "spring", stiffness: 500, damping: 36 }}
                    className="absolute inset-0 rounded-xl shadow-sm"
                    style={{ background: "var(--accent)" }}
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">{entry.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          {tab === "ai" && (
            <Button size="xs" variant="soft" onClick={() => onOpenPanel("ai")}>
              Manage AI Studio →
            </Button>
          )}
          {tab === "tiles" && (
            <Button size="xs" variant="primary" onClick={onAddTile}>
              <Plus className="h-3 w-3" /> Add tile
            </Button>
          )}
          {tab === "recent" && data.recents.length > 0 && (
            <Button
              size="xs"
              variant="ghost"
              onClick={() => {
                update("recents", []);
                toast("Recent history cleared");
              }}
            >
              Clear history
            </Button>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pr-1 thin-scroll">
        {entries.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-[var(--muted)]">
            {tab === "recent"
              ? "No recent launches yet — sites opened from NebulaTab appear here."
              : "No shortcuts in this group yet."}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8">
            {entries.map((item) => (
              <div key={item.id} className="group relative flex flex-col items-center">
                <a
                  href={item.url}
                  target={settings.openInNewTab ? "_blank" : "_self"}
                  rel="noopener noreferrer"
                  onClick={() => recordVisit({ title: item.title, url: item.url })}
                  className="flex w-full flex-col items-center gap-1.5 rounded-2xl border border-transparent px-2 py-2.5 text-center transition hover:border-[var(--border)] hover:bg-[var(--field)] active:scale-95"
                >
                  <IconTile
                    title={item.title}
                    url={item.url}
                    gradientOverride={item.gradient}
                    size={46}
                    className="transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:scale-105"
                  />
                  <span className="w-full truncate text-[11px] font-medium text-[var(--soft)] group-hover:text-[var(--text)]">
                    {item.title}
                  </span>
                </a>
                {item.rawTile && (
                  <button
                    type="button"
                    onClick={() => onEditTile(item.rawTile!)}
                    aria-label={`Edit ${item.title}`}
                    className="glass-popover absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full text-[var(--muted)] opacity-0 transition group-hover:opacity-100 hover:text-[var(--text)]"
                  >
                    <Pencil className="h-2.5 w-2.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ========================= Customize Popover ============================ */
function CustomizePopover({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { settings, updateSettings } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const layouts: { id: DashboardLayout; label: string; icon: typeof Columns2 }[] = [
    { id: "balanced", label: "Balanced", icon: Columns2 },
    { id: "centered", label: "Centered", icon: Square },
    { id: "wide", label: "Wide", icon: LayoutGrid },
  ];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Customize dashboard"
        title="Customize layout & widgets"
        className={cn(
          "inline-flex h-6.5 items-center gap-1 rounded-full px-2 text-[11px] font-medium transition hover:bg-[var(--field-hover)]",
          open ? "bg-[var(--accent-bg)] text-[var(--accent-ink)]" : "text-[var(--soft)] hover:text-[var(--text)]"
        )}
      >
        <SlidersHorizontal className="h-3 w-3" />
        <span className="hidden md:inline">Customize</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.14 }}
            className="glass-popover absolute right-0 top-9 z-50 w-[268px] rounded-2xl p-3"
          >
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              Canvas width
            </p>
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--border)] bg-[var(--field)] p-1">
              {layouts.map((l) => {
                const Icon = l.icon;
                const active = settings.layout === l.id;
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => updateSettings({ layout: l.id })}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-lg py-1.5 text-[10px] font-medium transition",
                      active
                        ? "text-white shadow-sm"
                        : "text-[var(--soft)] hover:text-[var(--text)]"
                    )}
                    style={active ? { background: "var(--accent)" } : undefined}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {l.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5 flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--field)] px-2.5 py-1.5">
              <span className="text-[11px] font-medium text-[var(--soft)]">Zen view</span>
              <button
                type="button"
                onClick={() => updateSettings({ zenMode: !settings.zenMode })}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10.5px] font-semibold transition",
                  settings.zenMode
                    ? "bg-[var(--accent)] text-white"
                    : "bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--text)]"
                )}
              >
                {settings.zenMode ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                {settings.zenMode ? "On" : "Off"}
              </button>
            </div>

            <p className="mb-1.5 mt-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              Visible widgets
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {QUICK_WIDGETS.map((w) => {
                const enabled = settings.widgets[w.id];
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() =>
                      updateSettings((prev) => ({
                        ...prev,
                        widgets: { ...prev.widgets, [w.id]: !prev.widgets[w.id] },
                      }))
                    }
                    className={cn(
                      "flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[10.5px] font-medium transition",
                      enabled
                        ? "border-[var(--accent-border)] bg-[var(--accent-bg)] text-[var(--accent-ink)]"
                        : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border",
                        enabled ? "border-transparent text-white" : "border-[var(--border-strong)]"
                      )}
                      style={enabled ? { background: "var(--accent)" } : undefined}
                    >
                      {enabled && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                    </span>
                    <span className="truncate">{w.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenSettings();
              }}
              className="mt-2.5 flex w-full items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--field)] py-1.5 text-[11px] font-medium text-[var(--soft)] transition hover:bg-[var(--field-hover)] hover:text-[var(--text)]"
            >
              All preferences…
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ========================= Main HiTab Dashboard ========================= */
type MobileCard = "weather" | "daily" | "notes" | "timer" | "apps";

export function HiTabDashboard({
  activePanel,
  onOpenPanel,
  onGoHome,
  onOpenSearch,
  onOpenSettings,
  onOpenFocusMode,
}: {
  activePanel: SidebarPanelId;
  onOpenPanel: (panel: ActivePanel) => void;
  onGoHome: () => void;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
  onOpenFocusMode: () => void;
}) {
  const {
    settings,
    update,
    updateSettings,
    timer,
    shuffleWallpaper,
    toggleFavorite,
    isFavorite,
    toast,
  } = useApp();
  const isDesktop = useIsDesktop();
  const { snapshot, status } = useWeather();
  const [now, setNow] = useState(() => new Date());
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(settings.userName);
  const [mobileCard, setMobileCard] = useState<MobileCard>("daily");

  // Desktop app tile modal state
  const [tileModalOpen, setTileModalOpen] = useState(false);
  const [editingTile, setEditingTile] = useState<QuickLink | null>(null);
  const [tileTitle, setTileTitle] = useState("");
  const [tileUrl, setTileUrl] = useState("");
  const [tileError, setTileError] = useState("");

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setNameDraft(settings.userName);
  }, [settings.userName]);

  const { widgets } = settings;
  const space = settings.defaultSpace;
  const profileName = settings.userName || DEFAULT_PROFILE_NAME;
  const currentWallpaper = settings.wallpaper.current;
  const fav = isFavorite(currentWallpaper.id);
  const isF = settings.weather.unit === "f";
  const displayTemp = snapshot
    ? Math.round(isF ? (snapshot.temperature * 9) / 5 + 32 : snapshot.temperature)
    : null;
  const shortcut =
    typeof navigator !== "undefined" && /Mac/i.test(navigator.platform) ? "⌘K" : "Ctrl K";

  const formattedClock = formatClock(now, settings.clock24h, settings.showSeconds);
  const clockDigits = formattedClock.replace(/\s?(AM|PM)/i, "");
  const meridiem = !settings.clock24h ? (now.getHours() >= 12 ? "PM" : "AM") : null;

  const commitName = () => {
    setEditingName(false);
    const cleaned = nameDraft.trim().slice(0, 32) || DEFAULT_PROFILE_NAME;
    updateSettings({ userName: cleaned });
  };

  const openAddTile = () => {
    setEditingTile(null);
    setTileTitle("");
    setTileUrl("");
    setTileError("");
    setTileModalOpen(true);
  };

  const openEditTile = (tile: QuickLink) => {
    setEditingTile(tile);
    setTileTitle(tile.title);
    setTileUrl(tile.url);
    setTileError("");
    setTileModalOpen(true);
  };

  const saveTile = () => {
    const cleanTitle = tileTitle.trim();
    const target = normalizeUrl(tileUrl);
    if (!cleanTitle) {
      setTileError("Give this tile a title.");
      return;
    }
    if (!target) {
      setTileError("Enter a valid web address, such as figma.com.");
      return;
    }
    if (editingTile) {
      update("desktopTiles", (prev) =>
        prev.map((t) =>
          t.id === editingTile.id ? { ...t, title: cleanTitle.slice(0, 32), url: target } : t
        )
      );
      toast(`Updated ${cleanTitle}`);
    } else {
      update("desktopTiles", (prev) => [
        ...prev,
        { id: uid("dt"), title: cleanTitle.slice(0, 32), url: target },
      ]);
      toast(`${cleanTitle} added to Home tiles`);
    }
    setTileModalOpen(false);
  };

  const removeTile = (tile: QuickLink) => {
    update("desktopTiles", (prev) => prev.filter((t) => t.id !== tile.id));
    toast(`${tile.title} removed`, {
      action: { label: "Undo", run: () => update("desktopTiles", (prev) => [...prev, tile]) },
    });
    setTileModalOpen(false);
  };

  // Dynamic HiTab Home grid geometry
  const hasWeather = widgets.weather;
  const hasTiles = widgets.tiles;
  const hasRow1 = hasWeather || hasTiles;

  const hasTimer = widgets.focus;
  const hasHub = widgets.tasks || widgets.planner || widgets.habits || widgets.goals;
  const hasNotes = widgets.notes;
  const hasRow2 = hasTimer || hasHub || hasNotes;

  const hubSpan =
    hasTimer && hasNotes
      ? "col-span-2"
      : hasTimer || hasNotes
        ? "col-span-3"
        : "col-span-4";
  const timerSpan = hasHub ? "col-span-1" : hasNotes ? "col-span-2" : "col-span-4";
  const noteSpan = hasHub ? "col-span-1" : hasTimer ? "col-span-2" : "col-span-4";

  const maxStageWidth =
    settings.layout === "wide"
      ? "max-w-[1260px]"
      : settings.layout === "centered"
        ? "max-w-[920px]"
        : "max-w-[1080px]";

  const mobileTabs: { id: MobileCard; label: string }[] = [
    ...(hasHub ? [{ id: "daily" as const, label: "Daily" }] : []),
    ...(hasWeather ? [{ id: "weather" as const, label: "Weather" }] : []),
    ...(hasNotes ? [{ id: "notes" as const, label: "Notes" }] : []),
    ...(hasTimer ? [{ id: "timer" as const, label: "Timer" }] : []),
    { id: "apps" as const, label: "Apps" },
  ];
  const activeMobileCard = mobileTabs.some((t) => t.id === mobileCard)
    ? mobileCard
    : mobileTabs[0]?.id ?? "daily";

  return (
    <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden">
      {/* ==================== Discreet Floating Top Strip ==================== */}
      <header className="relative z-20 flex h-[44px] shrink-0 items-center justify-between gap-2 px-3 pt-2 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onGoHome}
            className="glass-pill flex h-8 items-center gap-2 rounded-full pl-1.5 pr-3 lg:hidden"
          >
            <BrandMark size={22} />
            <span className="font-display text-xs font-bold tracking-tight text-[var(--text)]">
              NebulaTab
            </span>
          </button>

          {timer.running && (
            <button
              type="button"
              onClick={() => onOpenPanel("timer")}
              className="glass-pill inline-flex h-8 items-center gap-2 rounded-full px-3 text-xs font-medium text-[var(--text)] transition hover:border-[var(--border-strong)]"
            >
              <span
                className="h-1.5 w-1.5 animate-pulse rounded-full"
                style={{ background: "var(--accent)" }}
              />
              <span className="font-mono-tabular text-[11px] font-semibold">
                {formatMiniTime(timer.remaining)}
              </span>
              <span className="hidden text-[10.5px] text-[var(--muted)] sm:inline">
                {timer.mode === "work" ? "Focusing" : "Break"}
              </span>
            </button>
          )}
        </div>

        <div className="glass-pill flex h-8.5 items-center gap-0.5 rounded-full px-1">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Open command palette"
            title={`Command palette (${shortcut})`}
            className="inline-flex h-6.5 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium text-[var(--soft)] transition hover:bg-[var(--field-hover)] hover:text-[var(--text)]"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden rounded bg-[var(--field)] px-1 py-0.5 font-mono-tabular text-[9px] text-[var(--muted)] md:inline">
              {shortcut}
            </kbd>
          </button>

          <span className="mx-0.5 hidden h-3.5 w-px bg-[var(--border)] sm:block" />

          <button
            type="button"
            onClick={shuffleWallpaper}
            aria-label="Shuffle wallpaper"
            title="Shuffle wallpaper"
            className="inline-flex h-6.5 w-6.5 items-center justify-center rounded-full text-[var(--soft)] transition hover:bg-[var(--field-hover)] hover:text-[var(--text)]"
          >
            <Shuffle className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onOpenFocusMode}
            aria-label="Enter focus mode"
            title="Minimal Focus Mode (press Esc to exit)"
            className="inline-flex h-6.5 items-center gap-1 rounded-full px-2 text-[11px] font-semibold text-[var(--accent-ink)] transition hover:bg-[var(--accent-bg)]"
          >
            <Maximize2 className="h-3 w-3" />
            <span className="hidden sm:inline">Focus</span>
          </button>

          <CustomizePopover onOpenSettings={onOpenSettings} />

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            title="Open settings"
            className="inline-flex h-6.5 w-6.5 items-center justify-center rounded-full text-[var(--soft)] transition hover:bg-[var(--field-hover)] hover:text-[var(--text)]"
          >
            <Settings2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* ==================== Centered HiTab Hero Stage ====================== */}
      <section
        aria-label="Clock and search"
        className={cn(
          "flex shrink-0 flex-col items-center px-3 text-center transition-all duration-300 sm:px-5",
          settings.zenMode
            ? "my-auto flex-1 justify-center py-6"
            : "pb-2 pt-0.5 [@media(min-height:760px)]:pb-3 [@media(min-height:760px)]:pt-2 [@media(min-height:880px)]:pb-4 [@media(min-height:880px)]:pt-4"
        )}
      >
        <h1
          className="clock-display select-none font-normal text-[var(--hero-ink)]"
          style={{
            fontSize: settings.zenMode
              ? "clamp(4.4rem, 11.5vh, 7.2rem)"
              : "clamp(2.85rem, 7.4vh, 4.9rem)",
            textShadow: "var(--hero-shadow)",
          }}
        >
          {clockDigits}
          {meridiem && (
            <span
              className="ml-2 align-baseline font-sans font-medium tracking-wide opacity-70"
              style={{
                fontSize: settings.zenMode ? "1.35rem" : "clamp(0.9rem, 1.7vh, 1.2rem)",
              }}
            >
              {meridiem}
            </span>
          )}
        </h1>

        <div
          className="mt-1.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[12.5px] font-medium text-[var(--hero-soft)] [@media(min-height:820px)]:text-[14px]"
          style={{ textShadow: "var(--hero-text-shadow)" }}
        >
          <span className="opacity-85">{formatDate(now)}</span>
          <span className="opacity-45">·</span>
          <span className="inline-flex items-center gap-1">
            <span>{greetingFor(now)},</span>
            {editingName ? (
              <input
                autoFocus
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                onBlur={commitName}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitName();
                  if (e.key === "Escape") {
                    setNameDraft(settings.userName);
                    setEditingName(false);
                  }
                }}
                aria-label="Your display name"
                maxLength={32}
                className="w-28 border-b border-[var(--hero-ink)] bg-transparent text-center font-semibold text-[var(--hero-ink)] outline-none"
              />
            ) : (
              <button
                type="button"
                onClick={() => setEditingName(true)}
                title="Click to edit your name"
                className="rounded-md px-1 font-semibold text-[var(--hero-ink)] transition hover:bg-white/15"
              >
                {profileName}
              </button>
            )}
          </span>
          {status === "ready" && displayTemp !== null && !hasWeather && (
            <>
              <span className="opacity-45">·</span>
              <span>
                {displayTemp}°{isF ? "F" : "C"} {shortCityName(settings.weather.city)}
              </span>
            </>
          )}
        </div>

        <div className="mt-3 w-full [@media(min-height:820px)]:mt-4">
          <HiTabSearchBar />
        </div>

        {/* HiTab Space Switcher Pills (Desktop) */}
        {isDesktop && !settings.zenMode && (
          <div
            role="tablist"
            aria-label="Dashboard views"
            className="mt-2.5 inline-flex items-center gap-0.5 rounded-full border border-white/16 bg-black/20 p-0.5 backdrop-blur-xl [@media(min-height:820px)]:mt-3.5"
          >
            {SPACES.map((s) => {
              const Icon = s.icon;
              const active = space === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => updateSettings({ defaultSpace: s.id })}
                  className={cn(
                    "relative inline-flex h-6.5 items-center gap-1.5 rounded-full px-3 text-[11px] font-medium transition-colors",
                    active ? "text-[var(--text)]" : "text-white/75 hover:text-white"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="hitab-space-tab"
                      transition={{ type: "spring", stiffness: 500, damping: 36 }}
                      className="glass-popover absolute inset-0 rounded-full"
                    />
                  )}
                  <Icon className="relative z-10 h-3 w-3" />
                  <span className="relative z-10">{s.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Mobile inline Dock strip */}
        {!isDesktop && widgets.quicklinks && (
          <div className="mt-2.5 w-full">
            <Dock
              compact
              activePanel={activePanel}
              onOpenPanel={onOpenPanel}
              onOpenFocusMode={onOpenFocusMode}
            />
          </div>
        )}

        {settings.zenMode && (
          <button
            type="button"
            onClick={() => updateSettings({ zenMode: false })}
            className="glass-pill mt-6 inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[var(--soft)] transition hover:text-[var(--text)]"
          >
            <Eye className="h-3.5 w-3.5" /> Show widgets
          </button>
        )}
      </section>

      {/* ==================== HiTab Modular Widget Stage ===================== */}
      {!settings.zenMode && (
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden px-3 py-1 sm:px-5 lg:px-7">
          {isDesktop ? (
            <AnimatePresence mode="wait" initial={false}>
              {space === "home" && (
                <motion.div
                  key="space-home"
                  initial={{ opacity: 0, y: 8, scale: 0.992 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.992 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className={cn("flex h-full min-h-0 w-full items-center justify-center", maxStageWidth)}
                >
                  {!hasRow1 && !hasRow2 ? (
                    <div className="hitab-card flex max-w-sm flex-col items-center gap-2.5 text-center">
                      <p className="text-sm font-semibold text-[var(--text)]">
                        Clean wallpaper view
                      </p>
                      <p className="text-xs text-[var(--muted)]">
                        Turn any widget back on from Customize in the top corner.
                      </p>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() =>
                          updateSettings((prev) => ({
                            ...prev,
                            widgets: {
                              ...prev.widgets,
                              weather: true,
                              tiles: true,
                              focus: true,
                              tasks: true,
                              notes: true,
                            },
                          }))
                        }
                      >
                        Restore Home widgets
                      </Button>
                    </div>
                  ) : (
                    <div
                      className={cn(
                        "grid w-full grid-cols-4 gap-3 lg:gap-4",
                        hasRow1 && hasRow2
                          ? "h-full max-h-[484px] grid-rows-[minmax(0,0.9fr)_minmax(0,1.1fr)]"
                          : "h-[240px] grid-rows-1"
                      )}
                    >
                      {hasRow1 && (
                        <>
                          {hasWeather && (
                            <div
                              className={cn(
                                "min-h-0 overflow-hidden",
                                hasTiles ? "col-span-2" : "col-span-4 mx-auto w-full max-w-[620px]"
                              )}
                            >
                              <WeatherWidget variant="wide" />
                            </div>
                          )}
                          {hasTiles && (
                            <div
                              className={cn(
                                "min-h-0 overflow-hidden",
                                hasWeather ? "col-span-2" : "col-span-4"
                              )}
                            >
                              <DesktopTilesCluster
                                wide={!hasWeather}
                                onEditTile={openEditTile}
                                onAddTile={openAddTile}
                              />
                            </div>
                          )}
                        </>
                      )}

                      {hasRow2 && (
                        <>
                          {hasTimer && (
                            <div className={cn("min-h-0 overflow-hidden", timerSpan)}>
                              <FocusTimerTile onOpenPanel={() => onOpenPanel("timer")} />
                            </div>
                          )}
                          {hasHub && (
                            <div className={cn("min-h-0 overflow-hidden", hubSpan)}>
                              <ProductivityHubCard
                                showTasks={widgets.tasks}
                                showPlanner={widgets.planner}
                                showHabits={widgets.habits}
                                showGoals={widgets.goals}
                                onOpenFocusPage={(tab) =>
                                  onOpenPanel(tab === "goals" ? "habits" : tab)
                                }
                              />
                            </div>
                          )}
                          {hasNotes && (
                            <div className={cn("min-h-0 overflow-hidden", noteSpan)}>
                              <QuickNoteTile onOpenPanel={() => onOpenPanel("notes")} />
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </motion.div>
              )}

              {space === "apps" && (
                <motion.div
                  key="space-apps"
                  initial={{ opacity: 0, y: 8, scale: 0.992 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.992 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="flex h-full min-h-0 w-full items-center justify-center"
                >
                  <AppsSpaceCanvas
                    onOpenPanel={onOpenPanel}
                    onAddTile={openAddTile}
                    onEditTile={openEditTile}
                  />
                </motion.div>
              )}

              {space === "workspace" && (
                <motion.div
                  key="space-workspace"
                  initial={{ opacity: 0, y: 8, scale: 0.992 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.992 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="grid h-full max-h-[488px] min-h-0 w-full max-w-[1220px] grid-cols-3 gap-3.5 overflow-hidden"
                >
                  <div className="min-h-0 overflow-hidden">
                    <TasksWidget />
                  </div>
                  <div className="grid min-h-0 grid-rows-2 gap-3.5 overflow-hidden">
                    <PlannerWidget />
                    <HabitsWidget />
                  </div>
                  <div className="grid min-h-0 grid-rows-2 gap-3.5 overflow-hidden">
                    <NotesWidget onViewAll={() => onOpenPanel("notes")} />
                    <GoalsWidget />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          ) : (
            /* Mobile / Tablet fixed-height single-panel view */
            <div className="flex h-full min-h-0 w-full flex-col gap-2 overflow-hidden">
              <div className="glass-pill flex shrink-0 items-center gap-0.5 overflow-x-auto rounded-xl p-1 no-scrollbar">
                {mobileTabs.map((t) => {
                  const active = t.id === activeMobileCard;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setMobileCard(t.id)}
                      className={cn(
                        "h-7 flex-1 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-medium transition",
                        active
                          ? "text-white shadow-sm"
                          : "text-[var(--soft)] hover:text-[var(--text)]"
                      )}
                      style={active ? { background: "var(--accent)" } : undefined}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
              <div className="min-h-0 flex-1 overflow-hidden">
                {activeMobileCard === "daily" && (
                  <ProductivityHubCard
                    showTasks={widgets.tasks}
                    showPlanner={widgets.planner}
                    showHabits={widgets.habits}
                    showGoals={widgets.goals}
                    onOpenFocusPage={(tab) => onOpenPanel(tab === "goals" ? "habits" : tab)}
                  />
                )}
                {activeMobileCard === "weather" && <WeatherWidget variant="card" />}
                {activeMobileCard === "notes" && (
                  <NotesWidget onViewAll={() => onOpenPanel("notes")} />
                )}
                {activeMobileCard === "timer" && (
                  <FocusTimerTile onOpenPanel={() => onOpenPanel("timer")} />
                )}
                {activeMobileCard === "apps" && (
                  <AppsSpaceCanvas
                    onOpenPanel={onOpenPanel}
                    onAddTile={openAddTile}
                    onEditTile={openEditTile}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== Dedicated Bottom Dock Slot ===================== */}
      {isDesktop && (
        <footer className="relative z-20 grid shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 pb-2.5 pt-2">
          <div className="hidden min-w-0 items-center xl:flex" />

          <div className="col-start-2 flex justify-center">
            {widgets.quicklinks && (
              <Dock
                activePanel={activePanel}
                onOpenPanel={onOpenPanel}
                onOpenFocusMode={onOpenFocusMode}
              />
            )}
          </div>

          <div className="col-start-3 hidden min-w-0 items-center justify-end xl:flex">
            <div className="inline-flex max-w-[210px] items-center gap-1 rounded-full border border-white/16 bg-black/22 pl-2.5 pr-1 text-[10.5px] text-white/80 backdrop-blur-xl">
              <button
                type="button"
                onClick={() => onOpenPanel("wallpapers")}
                title={`Backdrop: ${currentWallpaper.title} — open Wallpapers`}
                className="inline-flex h-6 min-w-0 items-center gap-1.5 truncate transition hover:text-white"
              >
                <ImageIcon className="h-3 w-3 shrink-0 opacity-80" />
                <span className="truncate font-medium">{currentWallpaper.title}</span>
              </button>
              <button
                type="button"
                onClick={() => toggleFavorite(currentWallpaper)}
                aria-label={fav ? "Remove wallpaper from favorites" : "Favorite wallpaper"}
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition hover:bg-white/15",
                  fav ? "text-rose-400" : "text-white/70 hover:text-white"
                )}
              >
                <Heart className={cn("h-2.5 w-2.5", fav && "fill-current")} />
              </button>
            </div>
          </div>
        </footer>
      )}

      {/* Add / Edit Desktop App Tile Modal */}
      <Modal
        open={tileModalOpen}
        onClose={() => setTileModalOpen(false)}
        title={editingTile ? "Edit Home tile" : "Add Home tile"}
        description="Customize the quick-launch squircle tiles sitting directly on your wallpaper."
        size="sm"
        footer={
          <>
            {editingTile && (
              <Button
                variant="danger"
                size="sm"
                className="mr-auto"
                onClick={() => removeTile(editingTile)}
              >
                <Trash2 className="h-3.5 w-3.5" /> Remove
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => setTileModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={saveTile}>
              {editingTile ? "Save tile" : "Add tile"}
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <Field
            label="Title"
            value={tileTitle}
            onChange={(e) => {
              setTileTitle(e.target.value);
              if (tileError) setTileError("");
            }}
            placeholder="Figma"
            maxLength={32}
          />
          <Field
            label="Web address"
            value={tileUrl}
            onChange={(e) => {
              setTileUrl(e.target.value);
              if (tileError) setTileError("");
            }}
            placeholder="figma.com"
            hint="https:// is added automatically."
            error={tileError}
            onKeyDown={(e) => {
              if (e.key === "Enter") saveTile();
            }}
          />
        </div>
      </Modal>
    </div>
  );
}

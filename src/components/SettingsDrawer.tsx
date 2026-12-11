import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bookmark,
  Check,
  CloudSun,
  Columns2,
  Database,
  Download,
  Grid2x2,
  Image as ImageIcon,
  Info,
  Keyboard,
  LayoutGrid,
  MapPin,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  Search,
  Settings2,
  ShieldCheck,
  Square,
  Sun,
  Timer,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { SidebarPanelId, WidgetId } from "@/types";
import { useApp } from "@/context/AppContext";
import { DeveloperCard } from "@/components/DeveloperCard";
import { ACCENTS, DEFAULT_PROFILE_NAME, SEARCH_ENGINES } from "@/lib/defaults";
import { geocodeCity } from "@/lib/api";
import { buildBackup, mergeBackup } from "@/lib/storage";
import { downloadFile, readFileAsText } from "@/lib/utils";
import { cn } from "@/utils/cn";
import { Button, Field, IconButton, Modal, Segmented, Toggle } from "@/components/ui";

const widgetItems: { id: WidgetId; label: string }[] = [
  { id: "weather", label: "Weather" },
  { id: "tiles", label: "Home app tiles" },
  { id: "quicklinks", label: "Bottom Dock" },
  { id: "focus", label: "Pomodoro timer" },
  { id: "tasks", label: "Tasks" },
  { id: "planner", label: "Daily planner" },
  { id: "habits", label: "Habit rhythm" },
  { id: "goals", label: "Daily goals" },
  { id: "notes", label: "Quick notes" },
  { id: "recents", label: "Recent apps" },
];

const sections = [
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "dashboard", label: "Dashboard", icon: Grid2x2 },
  { id: "search", label: "Search", icon: Search },
  { id: "focus", label: "Focus", icon: Timer },
  { id: "data", label: "Data", icon: Database },
  { id: "about", label: "Developer", icon: Info },
];

export function SettingsDrawer({
  open,
  onClose,
  onOpenPanel,
}: {
  open: boolean;
  onClose: () => void;
  onOpenPanel: (panel: Exclude<SidebarPanelId, null>) => void;
}) {
  const {
    data,
    settings,
    updateSettings,
    replaceData,
    resetSettings,
    resetWorkspace,
    toast,
  } = useApp();
  const [confirm, setConfirm] = useState<"settings" | "workspace" | null>(null);
  const [cityDraft, setCityDraft] = useState(settings.weather.city);
  const [locating, setLocating] = useState(false);
  const [cityError, setCityError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCityDraft(settings.weather.city);
  }, [settings.weather.city]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !confirm) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose, confirm]);

  const jump = (id: string) => {
    const target = scrollRef.current?.querySelector<HTMLElement>(`#settings-${id}`);
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const saveCity = async () => {
    if (!cityDraft.trim()) {
      setCityError("Enter a city name first.");
      return;
    }
    setLocating(true);
    setCityError("");
    try {
      const geo = await geocodeCity(cityDraft);
      const formatted = [geo.name, geo.admin1, geo.country]
        .filter((part, idx, arr) => part && arr.indexOf(part) === idx)
        .join(", ");
      updateSettings((prev) => ({
        ...prev,
        weather: {
          ...prev.weather,
          city: formatted || geo.name,
          latitude: geo.latitude,
          longitude: geo.longitude,
        },
      }));
      toast(`Weather location set to ${geo.name}`);
    } catch (caught) {
      setCityError(caught instanceof Error ? caught.message : "That location could not be found.");
    } finally {
      setLocating(false);
    }
  };

  const exportBackup = () => {
    downloadFile(
      `nebulatab-backup-${new Date().toISOString().slice(0, 10)}.json`,
      buildBackup(data)
    );
    toast("Local backup downloaded");
  };

  const importBackup = async (file: File) => {
    try {
      const raw = await readFileAsText(file);
      const parsed = JSON.parse(raw) as unknown;
      const next = mergeBackup(parsed);
      replaceData(next);
      toast("Data restored from backup");
    } catch (caught) {
      toast(caught instanceof Error ? caught.message : "That backup could not be imported.", {
        tone: "error",
      });
    }
  };

  const allWidgetsOn = widgetItems.every((item) => settings.widgets[item.id]);

  return (
    <>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[75]">
            <motion.button
              type="button"
              aria-label="Close settings"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={onClose}
              className="absolute inset-0 bg-[#040711]/52 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 36 }}
              className="glass-popover absolute right-0 top-0 flex h-full w-full max-w-[440px] flex-col border-l border-[var(--border)] sm:right-2.5 sm:top-2.5 sm:h-[calc(100dvh-20px)] sm:rounded-[24px]"
              role="dialog"
              aria-modal="true"
              aria-label="Preferences"
            >
              <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl accent-soft">
                  <Settings2 className="h-4 w-4" />
                </span>
                <div className="flex-1">
                  <h2 className="text-sm font-semibold text-[var(--text)]">Preferences</h2>
                  <p className="text-[11px] text-[var(--muted)]">Saved locally on this device</p>
                </div>
                <IconButton label="Close preferences" onClick={onClose}>
                  <X className="h-4 w-4" />
                </IconButton>
              </div>

              <div className="grid grid-cols-3 gap-1 border-b border-[var(--border-subtle)] px-3 py-2">
                {sections.map((section) => {
                  const Icon = section.icon;
                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => jump(section.id)}
                      className="flex min-w-0 items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-[11px] font-medium text-[var(--soft)] transition hover:bg-[var(--field)] hover:text-[var(--text)]"
                    >
                      <Icon className="h-3 w-3 shrink-0 text-[var(--muted)]" />
                      <span className="truncate">{section.label}</span>
                    </button>
                  );
                })}
              </div>

              <div ref={scrollRef} className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 thin-scroll">
                {/* Appearance */}
                <section id="settings-appearance" className="scroll-mt-2">
                  <div className="mb-2 flex items-center gap-1.5 px-0.5">
                    <Palette className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
                    <h3 className="text-[10px] font-semibold uppercase tracking-[0.13em] text-[var(--muted)]">
                      Appearance
                    </h3>
                  </div>
                  <div className="card-flat space-y-3.5 p-3.5">
                    <div>
                      <p className="mb-1.5 text-xs font-medium text-[var(--soft)]">Theme</p>
                      <Segmented
                        size="sm"
                        value={settings.theme}
                        onChange={(theme) => updateSettings({ theme })}
                        className="w-full"
                        options={[
                          { value: "light", label: "Light", icon: <Sun className="h-3 w-3" /> },
                          { value: "dark", label: "Dark", icon: <Moon className="h-3 w-3" /> },
                          { value: "system", label: "System", icon: <Monitor className="h-3 w-3" /> },
                        ]}
                      />
                    </div>
                    <div>
                      <p className="mb-1.5 text-xs font-medium text-[var(--soft)]">Accent color</p>
                      <div className="flex flex-wrap items-center gap-2">
                        {ACCENTS.map((accent) => (
                          <button
                            key={accent.value}
                            type="button"
                            onClick={() => updateSettings({ accent: accent.value })}
                            title={accent.name}
                            aria-label={`${accent.name} accent`}
                            aria-pressed={settings.accent === accent.value}
                            className={cn(
                              "flex h-7 w-7 items-center justify-center rounded-full border-2 transition",
                              settings.accent === accent.value
                                ? "scale-110 border-[var(--text)]"
                                : "border-transparent hover:scale-105"
                            )}
                            style={{ background: accent.value }}
                          >
                            {settings.accent === accent.value && (
                              <Check className="h-3 w-3 text-white" strokeWidth={3} />
                            )}
                          </button>
                        ))}
                        <label
                          title="Custom accent"
                          className="relative flex h-7 w-7 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-[var(--border-strong)] bg-[conic-gradient(#f43f5e,#f59e0b,#84cc16,#22d3ee,#8b5cf6,#f43f5e)] text-white transition hover:scale-105"
                        >
                          <span className="rounded-full bg-black/45 p-0.5">
                            <Palette className="h-3 w-3" />
                          </span>
                          <input
                            type="color"
                            value={settings.accent}
                            onChange={(event) => updateSettings({ accent: event.target.value })}
                            className="absolute inset-0 cursor-pointer opacity-0"
                            aria-label="Custom accent color"
                          />
                        </label>
                      </div>
                    </div>
                    <div>
                      <p className="mb-1.5 text-xs font-medium text-[var(--soft)]">
                        Interface density
                      </p>
                      <Segmented
                        size="sm"
                        value={settings.density}
                        onChange={(density) => updateSettings({ density })}
                        className="w-full"
                        options={[
                          { value: "compact", label: "Compact" },
                          { value: "comfortable", label: "Cozy" },
                          { value: "spacious", label: "Roomy" },
                        ]}
                      />
                    </div>
                    <div className="border-t border-[var(--border-subtle)] pt-1.5">
                      <Toggle
                        checked={settings.animations}
                        onChange={(animations) => updateSettings({ animations })}
                        label="Motion & animations"
                        description="Smooth spring transitions and subtle hover lift."
                      />
                      <Toggle
                        checked={settings.clock24h}
                        onChange={(clock24h) => updateSettings({ clock24h })}
                        label="24-hour clock"
                        description="Display 14:30 instead of 2:30 PM."
                      />
                      <Toggle
                        checked={settings.showSeconds}
                        onChange={(showSeconds) => updateSettings({ showSeconds })}
                        label="Show seconds"
                        description="Include live seconds on the clock."
                      />
                    </div>
                  </div>
                </section>

                {/* Dashboard & Sidebar */}
                <section id="settings-dashboard" className="scroll-mt-2">
                  <div className="mb-2 flex items-center gap-1.5 px-0.5">
                    <Grid2x2 className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
                    <h3 className="text-[10px] font-semibold uppercase tracking-[0.13em] text-[var(--muted)]">
                      Dashboard &amp; sidebar
                    </h3>
                  </div>
                  <div className="card-flat space-y-3.5 p-3.5">
                    <Field
                      label="Profile name"
                      value={settings.userName}
                      onChange={(event) =>
                        updateSettings({ userName: event.target.value.slice(0, 32) })
                      }
                      placeholder={DEFAULT_PROFILE_NAME}
                      hint="Local display name only — no account required."
                      maxLength={32}
                    />
                    <div>
                      <p className="mb-1.5 text-xs font-medium text-[var(--soft)]">Canvas layout</p>
                      <Segmented
                        size="sm"
                        value={settings.layout}
                        onChange={(layout) => updateSettings({ layout })}
                        className="w-full"
                        options={[
                          {
                            value: "balanced",
                            label: "Balanced",
                            icon: <Columns2 className="h-3 w-3" />,
                          },
                          {
                            value: "centered",
                            label: "Centered",
                            icon: <Square className="h-3 w-3" />,
                          },
                          {
                            value: "wide",
                            label: "Wide",
                            icon: <LayoutGrid className="h-3 w-3" />,
                          },
                        ]}
                      />
                    </div>
                    <Toggle
                      checked={!settings.sidebarCollapsed}
                      onChange={(expanded) => updateSettings({ sidebarCollapsed: !expanded })}
                      label="Expand sidebar labels"
                      description="Off keeps the slim compact vertical launcher rail."
                    />
                    <Toggle
                      checked={settings.zenMode}
                      onChange={(zenMode) => updateSettings({ zenMode })}
                      label="Zen view"
                      description="Hide Home widgets to highlight wallpaper & search."
                    />

                    <div className="border-t border-[var(--border-subtle)] pt-3">
                      <div className="mb-2 flex items-center justify-between">
                        <p className="text-xs font-medium text-[var(--soft)]">Visible widgets</p>
                        <button
                          type="button"
                          onClick={() =>
                            updateSettings((prev) => ({
                              ...prev,
                              widgets: {
                                ...prev.widgets,
                                ...Object.fromEntries(
                                  widgetItems.map((item) => [item.id, !allWidgetsOn])
                                ),
                              } as Record<WidgetId, boolean>,
                            }))
                          }
                          className="text-[11px] font-medium text-[var(--accent-ink)] hover:underline"
                        >
                          {allWidgetsOn ? "Hide all" : "Show all"}
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {widgetItems.map((item) => {
                          const enabled = settings.widgets[item.id];
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() =>
                                updateSettings((prev) => ({
                                  ...prev,
                                  widgets: { ...prev.widgets, [item.id]: !prev.widgets[item.id] },
                                }))
                              }
                              className={cn(
                                "flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition",
                                enabled
                                  ? "border-[var(--accent-border)] bg-[var(--accent-bg)] text-[var(--accent-ink)]"
                                  : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]"
                              )}
                            >
                              <span
                                className={cn(
                                  "flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border",
                                  enabled
                                    ? "border-transparent text-white"
                                    : "border-[var(--border-strong)]"
                                )}
                                style={enabled ? { background: "var(--accent)" } : undefined}
                              >
                                {enabled && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                              </span>
                              <span className="truncate">{item.label}</span>
                            </button>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenPanel("wallpapers");
                        }}
                        className="mt-3 flex w-full items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs font-medium text-[var(--text)] transition hover:border-[var(--border-strong)]"
                      >
                        <ImageIcon className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
                        Open Wallpaper Studio
                      </button>
                    </div>
                  </div>
                </section>

                {/* Search */}
                <section id="settings-search" className="scroll-mt-2">
                  <div className="mb-2 flex items-center gap-1.5 px-0.5">
                    <Search className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
                    <h3 className="text-[10px] font-semibold uppercase tracking-[0.13em] text-[var(--muted)]">
                      Search &amp; links
                    </h3>
                  </div>
                  <div className="card-flat space-y-3 p-3.5">
                    <div>
                      <p className="mb-2 text-xs font-medium text-[var(--soft)]">
                        Default search engine
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {SEARCH_ENGINES.map((engine) => {
                          const selected = settings.searchEngine === engine.id;
                          return (
                            <button
                              key={engine.id}
                              type="button"
                              onClick={() => updateSettings({ searchEngine: engine.id })}
                              className={cn(
                                "flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition",
                                selected
                                  ? "border-[var(--accent-border)] bg-[var(--accent-bg)] text-[var(--accent-ink)]"
                                  : "border-[var(--border)] text-[var(--soft)] hover:text-[var(--text)]"
                              )}
                            >
                              <span
                                className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full text-[8px] font-bold text-white"
                                style={{ background: engine.color }}
                              >
                                {engine.letter}
                              </span>
                              <span className="truncate">{engine.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <Toggle
                      checked={settings.openInNewTab}
                      onChange={(openInNewTab) => updateSettings({ openInNewTab })}
                      label="Open links in a new tab"
                      description="Turn off to navigate in the current tab."
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenPanel("bookmarks");
                      }}
                      className="flex w-full items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs font-medium text-[var(--text)] transition hover:border-[var(--border-strong)]"
                    >
                      <Bookmark className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
                      Manage bookmarks &amp; folders
                    </button>
                  </div>
                </section>

                {/* Focus & weather */}
                <section id="settings-focus" className="scroll-mt-2">
                  <div className="mb-2 flex items-center gap-1.5 px-0.5">
                    <Timer className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
                    <h3 className="text-[10px] font-semibold uppercase tracking-[0.13em] text-[var(--muted)]">
                      Focus &amp; weather
                    </h3>
                  </div>
                  <div className="card-flat space-y-3 p-3.5">
                    <div className="grid grid-cols-2 gap-2.5">
                      <Field
                        label="Focus (min)"
                        type="number"
                        min={1}
                        max={120}
                        value={settings.focus.work}
                        onChange={(event) =>
                          updateSettings((prev) => ({
                            ...prev,
                            focus: {
                              ...prev.focus,
                              work: Math.max(1, Math.min(120, Number(event.target.value) || 1)),
                            },
                          }))
                        }
                      />
                      <Field
                        label="Short break"
                        type="number"
                        min={1}
                        max={60}
                        value={settings.focus.short}
                        onChange={(event) =>
                          updateSettings((prev) => ({
                            ...prev,
                            focus: {
                              ...prev.focus,
                              short: Math.max(1, Math.min(60, Number(event.target.value) || 1)),
                            },
                          }))
                        }
                      />
                      <Field
                        label="Long break"
                        type="number"
                        min={1}
                        max={90}
                        value={settings.focus.long}
                        onChange={(event) =>
                          updateSettings((prev) => ({
                            ...prev,
                            focus: {
                              ...prev.focus,
                              long: Math.max(1, Math.min(90, Number(event.target.value) || 1)),
                            },
                          }))
                        }
                      />
                      <Field
                        label="Sessions / day"
                        type="number"
                        min={1}
                        max={12}
                        value={settings.focus.sessions}
                        onChange={(event) =>
                          updateSettings((prev) => ({
                            ...prev,
                            focus: {
                              ...prev.focus,
                              sessions: Math.max(1, Math.min(12, Number(event.target.value) || 1)),
                            },
                          }))
                        }
                      />
                    </div>
                    <Toggle
                      checked={settings.focus.sound}
                      onChange={(sound) =>
                        updateSettings((prev) => ({ ...prev, focus: { ...prev.focus, sound } }))
                      }
                      label="Completion chime"
                    />
                    <div className="border-t border-[var(--border-subtle)] pt-3">
                      <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--soft)]">
                        <MapPin className="h-3.5 w-3.5" /> Weather location
                      </p>
                      <div className="flex gap-1.5">
                        <input
                          value={cityDraft}
                          onChange={(event) => setCityDraft(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") void saveCity();
                          }}
                          placeholder="Chhatrapati Sambhajinagar"
                          aria-label="Weather city"
                          className="h-8.5 min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-2.5 text-xs text-[var(--text)] outline-none focus:border-[var(--accent)]"
                        />
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => void saveCity()}
                          disabled={locating}
                        >
                          {locating ? "Finding…" : "Update"}
                        </Button>
                      </div>
                      {cityError && (
                        <p className="mt-1 text-[11px] text-[var(--danger-ink)]">{cityError}</p>
                      )}
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <span className="min-w-0 truncate text-[11px] text-[var(--muted)]">
                          Current:{" "}
                          <strong className="text-[var(--text)]">{settings.weather.city}</strong>
                        </span>
                        <Segmented
                          size="sm"
                          value={settings.weather.unit}
                          onChange={(unit) =>
                            updateSettings((prev) => ({
                              ...prev,
                              weather: { ...prev.weather, unit },
                            }))
                          }
                          options={[
                            { value: "c", label: "°C" },
                            { value: "f", label: "°F" },
                          ]}
                        />
                      </div>
                      <p className="mt-2 flex items-center gap-1 text-[10px] text-[var(--muted)]">
                        <CloudSun className="h-3 w-3" /> Live weather via Open-Meteo (no account or
                        API key)
                      </p>
                    </div>
                  </div>
                </section>

                {/* Data */}
                <section id="settings-data" className="scroll-mt-2">
                  <div className="mb-2 flex items-center gap-1.5 px-0.5">
                    <Database className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
                    <h3 className="text-[10px] font-semibold uppercase tracking-[0.13em] text-[var(--muted)]">
                      Local data &amp; backup
                    </h3>
                  </div>
                  <div className="card-flat space-y-2.5 p-3.5">
                    <div className="flex items-center justify-between rounded-xl bg-[var(--surface-2)] px-3 py-2">
                      <span className="text-xs font-medium text-[var(--soft)]">Storage mode</span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--success-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--success-ink)]">
                        <ShieldCheck className="h-3 w-3" /> 100% Local
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-[var(--muted)]">
                      {data.bookmarks.length} bookmarks · {data.notes.length} notes ·{" "}
                      {data.tasks.length} tasks · {data.habits.length} habits ·{" "}
                      {settings.wallpaper.library.length} wallpapers
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <Button variant="secondary" size="sm" onClick={exportBackup}>
                        <Download className="h-3.5 w-3.5" /> Export JSON
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => fileRef.current?.click()}
                      >
                        <Upload className="h-3.5 w-3.5" /> Restore JSON
                      </Button>
                    </div>
                    <input
                      ref={fileRef}
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void importBackup(file);
                        event.target.value = "";
                      }}
                    />
                    <p className="text-[11px] leading-relaxed text-[var(--muted)]">
                      Stored exclusively via browser storage (and{" "}
                      <code className="rounded bg-[var(--surface-2)] px-1 py-0.5 font-mono text-[10px]">
                        chrome.storage.local
                      </code>{" "}
                      in Chrome). Uploaded wallpapers live offline in IndexedDB.
                    </p>
                    <div className="grid grid-cols-2 gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                      <Button variant="secondary" size="sm" onClick={() => setConfirm("settings")}>
                        <RotateCcw className="h-3.5 w-3.5" /> Reset settings
                      </Button>
                      <Button variant="danger" size="sm" onClick={() => setConfirm("workspace")}>
                        <Trash2 className="h-3.5 w-3.5" /> Erase data
                      </Button>
                    </div>
                  </div>
                </section>

                {/* About & Developer */}
                <section id="settings-about" className="scroll-mt-2 space-y-3 pb-2">
                  <div className="flex items-center gap-1.5 px-0.5">
                    <Info className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
                    <h3 className="text-[10px] font-semibold uppercase tracking-[0.13em] text-[var(--muted)]">
                      About &amp; developer
                    </h3>
                  </div>

                  <DeveloperCard showProfileEditor={false} />

                  <div className="card-flat p-3.5">
                    <p className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                      <Keyboard className="h-3 w-3" /> Keyboard shortcuts
                    </p>
                    <div className="space-y-1.5">
                      {[
                        ["Command palette", "⌘K / Ctrl K"],
                        ["Toggle Focus Mode", "⌘J / Ctrl J"],
                        ["Exit Focus Mode", "Esc"],
                        ["Close open panel / modal", "Esc"],
                      ].map(([label, key]) => (
                        <div key={label} className="flex items-center justify-between text-[11px]">
                          <span className="text-[var(--soft)]">{label}</span>
                          <kbd className="rounded-md border border-[var(--border)] bg-[var(--field)] px-1.5 py-0.5 font-mono-tabular text-[10px] text-[var(--muted)]">
                            {key}
                          </kbd>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <Modal
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm === "settings" ? "Reset all settings?" : "Erase all local data?"}
        description={
          confirm === "settings"
            ? "Preferences return to defaults (Mr. AP, Chhatrapati Sambhajinagar, collapsed sidebar). Your bookmarks, notes, tasks, and wallpapers stay safe."
            : "This removes all bookmarks, notes, tasks, habits, AI tools, uploaded wallpapers, and preferences from this browser."
        }
        size="sm"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                if (confirm === "settings") {
                  resetSettings();
                  toast("Settings reset to defaults");
                } else {
                  resetWorkspace();
                  toast("Local data cleared — starting fresh");
                }
                setConfirm(null);
              }}
            >
              {confirm === "settings" ? "Reset settings" : "Erase everything"}
            </Button>
          </>
        }
      >
        <p className="text-xs leading-relaxed text-[var(--muted)]">
          Export a JSON backup first under Local data &amp; backup if you may want to restore this
          later.
        </p>
      </Modal>
    </>
  );
}

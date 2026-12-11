import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  FocusMode,
  NebulaData,
  Settings,
  Wallpaper,
} from "@/types";
import { createDefaultData, CURATED_WALLPAPERS, DEFAULT_WALLPAPER } from "@/lib/defaults";
import {
  clearAllData,
  loadData,
  mirrorToChrome,
  persistAll,
  restoreFromChrome,
} from "@/lib/storage";
import {
  deleteWallpaperImage,
  getWallpaperImage,
  listWallpaperIds,
  saveWallpaperImage,
} from "@/lib/indexeddb";
import { todayKey, uid } from "@/lib/utils";

export interface Toast {
  id: string;
  message: string;
  tone: "success" | "error" | "info";
  action?: { label: string; run: () => void };
}

export interface FocusTimer {
  mode: FocusMode;
  remaining: number;
  running: boolean;
  endAt: number | null;
}

interface AppContextValue {
  data: NebulaData;
  settings: Settings;
  update<K extends keyof NebulaData>(key: K, value: NebulaData[K] | ((prev: NebulaData[K]) => NebulaData[K])): void;
  updateSettings(patch: Partial<Settings> | ((prev: Settings) => Settings)): void;
  replaceData(next: NebulaData): void;
  resetSettings(): void;
  resetWorkspace(): void;
  toasts: Toast[];
  toast(message: string, options?: { tone?: Toast["tone"]; action?: Toast["action"] }): void;
  dismissToast(id: string): void;
  wallpaperSrc(wallpaper?: Wallpaper | null): string;
  previewWallpaper: Wallpaper | null;
  setPreviewWallpaper(wallpaper: Wallpaper | null): void;
  applyWallpaper(wallpaper: Wallpaper): void;
  saveWallpaper(wallpaper: Wallpaper): void;
  removeWallpaper(wallpaper: Wallpaper): void;
  toggleFavorite(wallpaper: Wallpaper): void;
  isFavorite(id: string): boolean;
  uploadWallpaper(dataUrl: string, title: string): Promise<Wallpaper>;
  shuffleWallpaper(): void;
  recordVisit(item: { title: string; url: string }): void;
  timer: FocusTimer;
  activeTaskId: string | null;
  setActiveTaskId(id: string | null): void;
  toggleTimer(): void;
  resetTimer(): void;
  skipTimer(): void;
  setTimerMode(mode: FocusMode): void;
  sessionsToday: number;
  durationFor(mode: FocusMode): number;
}

const AppContext = createContext<AppContextValue | null>(null);

function playChime() {
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const context = new Ctor();
    [523.25, 783.99].forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, context.currentTime + index * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.16, context.currentTime + index * 0.22 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + index * 0.22 + 0.7);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(context.currentTime + index * 0.22);
      oscillator.stop(context.currentTime + index * 0.22 + 0.8);
    });
    setTimeout(() => void context.close(), 1600);
  } catch {
    /* audio is a nicety; never break the timer because of it */
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<NebulaData>(() => loadData());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [uploads, setUploads] = useState<Record<string, string>>({});
  const [previewWallpaper, setPreviewWallpaper] = useState<Wallpaper | null>(null);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [systemDark, setSystemDark] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches
  );

  const { settings } = data;

  const update = useCallback(function update<K extends keyof NebulaData>(
    key: K,
    value: NebulaData[K] | ((prev: NebulaData[K]) => NebulaData[K])
  ) {
    setData((prev) => ({
      ...prev,
      [key]: typeof value === "function" ? (value as (current: NebulaData[K]) => NebulaData[K])(prev[key]) : value,
    }));
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<Settings> | ((prev: Settings) => Settings)) => {
      setData((prev) => ({
        ...prev,
        settings:
          typeof patch === "function"
            ? patch(prev.settings)
            : { ...prev.settings, ...patch },
      }));
    },
    []
  );

  const replaceData = useCallback((next: NebulaData) => {
    setData(next);
    persistAll(next);
  }, []);

  const resetSettings = useCallback(() => {
    setData((prev) => {
      const defaults = createDefaultData().settings;
      return {
        ...prev,
        settings: {
          ...defaults,
          wallpaper: {
            ...defaults.wallpaper,
            current: prev.settings.wallpaper.current,
            library: prev.settings.wallpaper.library,
            favorites: prev.settings.wallpaper.favorites,
          },
        },
      };
    });
  }, []);

  const resetWorkspace = useCallback(() => {
    void listWallpaperIds().then((keys) => Promise.all(keys.map((key) => deleteWallpaperImage(key))));
    clearAllData();
    setUploads({});
    setData(createDefaultData());
  }, []);

  const toast = useCallback(
    (message: string, options?: { tone?: Toast["tone"]; action?: Toast["action"] }) => {
      const id = uid("toast");
      setToasts((prev) => [
        ...prev.slice(-2),
        { id, message, tone: options?.tone ?? "success", action: options?.action },
      ]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((entry) => entry.id !== id));
      }, options?.action ? 6000 : 3400);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((entry) => entry.id !== id));
  }, []);

  /* First-run chrome storage restore, then debounced persistence to
     localStorage (primary) and chrome.storage.local (backup). */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const alreadyBooted = localStorage.getItem("nebula.booted.v3");
        if (!alreadyBooted) {
          const restored = await restoreFromChrome();
          if (restored && !cancelled) {
            setData(restored);
          }
          localStorage.setItem("nebula.booted.v3", "1");
        }
      } catch {
        /* ignore */
      } finally {
        if (!cancelled) setHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const handle = window.setTimeout(() => {
      persistAll(data);
      void mirrorToChrome(data);
    }, 350);
    return () => window.clearTimeout(handle);
  }, [data, hydrated]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const resolved = settings.theme === "system" ? (systemDark ? "dark" : "light") : settings.theme;
    root.dataset.theme = resolved;
    root.dataset.density = settings.density;
    root.dataset.motion = settings.animations ? "on" : "off";
    root.style.setProperty("--accent", settings.accent);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", resolved === "dark" ? "#070b14" : "#eef2f9");
  }, [settings.theme, settings.accent, settings.density, settings.animations, systemDark]);

  /* Resolve uploaded wallpapers (stored as idb:// references) into displayable data URLs. */
  useEffect(() => {
    const refs = new Map<string, string>();
    const collect = (wallpaper?: Wallpaper | null) => {
      if (!wallpaper || wallpaper.source !== "upload") return;
      const key = wallpaper.storageKey ?? wallpaper.url.replace("idb://", "");
      if (key) refs.set(key, wallpaper.thumb || wallpaper.url);
    };
    collect(settings.wallpaper.current);
    settings.wallpaper.library.forEach(collect);
    settings.wallpaper.favorites.forEach(collect);
    refs.forEach((_, key) => {
      if (uploads[key]) return;
      void getWallpaperImage(key).then((dataUrl) => {
        if (dataUrl) setUploads((prev) => (prev[key] ? prev : { ...prev, [key]: dataUrl }));
      });
    });
  }, [settings.wallpaper, uploads]);

  const wallpaperSrc = useCallback(
    (wallpaper?: Wallpaper | null) => {
      if (!wallpaper) return "";
      if (wallpaper.url.startsWith("idb://")) {
        const key = wallpaper.storageKey ?? wallpaper.url.replace("idb://", "");
        return uploads[key] ?? "";
      }
      return wallpaper.url;
    },
    [uploads]
  );

  const patchWallpaper = useCallback(
    (patch: Partial<Settings["wallpaper"]>) => {
      setData((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          wallpaper: { ...prev.settings.wallpaper, ...patch },
        },
      }));
    },
    []
  );

  const applyWallpaper = useCallback(
    (wallpaper: Wallpaper) => {
      patchWallpaper({ current: wallpaper });
      toast(`Wallpaper applied — ${wallpaper.title}`);
    },
    [patchWallpaper, toast]
  );

  const saveWallpaper = useCallback(
    (wallpaper: Wallpaper) => {
      setData((prev) => {
        const exists = prev.settings.wallpaper.library.some((item) => item.id === wallpaper.id);
        if (exists) return prev;
        return {
          ...prev,
          settings: {
            ...prev.settings,
            wallpaper: {
              ...prev.settings.wallpaper,
              library: [wallpaper, ...prev.settings.wallpaper.library],
            },
          },
        };
      });
      toast("Saved to your wallpaper library");
    },
    [toast]
  );

  const removeWallpaper = useCallback(
    (wallpaper: Wallpaper) => {
      const key = wallpaper.storageKey ?? wallpaper.url.replace("idb://", "");
      if (wallpaper.source === "upload" && key) void deleteWallpaperImage(key);
      setData((prev) => {
        const nextLibrary = prev.settings.wallpaper.library.filter((item) => item.id !== wallpaper.id);
        return {
          ...prev,
          settings: {
            ...prev.settings,
            wallpaper: {
              ...prev.settings.wallpaper,
              library: nextLibrary,
              favorites: prev.settings.wallpaper.favorites.filter((item) => item.id !== wallpaper.id),
              current:
                prev.settings.wallpaper.current.id === wallpaper.id
                  ? DEFAULT_WALLPAPER
                  : prev.settings.wallpaper.current,
            },
          },
        };
      });
      setUploads((prev) => {
        if (!key || !prev[key]) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
      toast(key ? "Wallpaper removed from your device" : "Wallpaper removed");
    },
    [toast]
  );

  const toggleFavorite = useCallback(
    (wallpaper: Wallpaper) => {
      setData((prev) => {
        const exists = prev.settings.wallpaper.favorites.some((item) => item.id === wallpaper.id);
        return {
          ...prev,
          settings: {
            ...prev.settings,
            wallpaper: {
              ...prev.settings.wallpaper,
              favorites: exists
                ? prev.settings.wallpaper.favorites.filter((item) => item.id !== wallpaper.id)
                : [wallpaper, ...prev.settings.wallpaper.favorites],
            },
          },
        };
      });
    },
    []
  );

  const isFavorite = useCallback(
    (id: string) => settings.wallpaper.favorites.some((item) => item.id === id),
    [settings.wallpaper.favorites]
  );

  const uploadWallpaper = useCallback(async (dataUrl: string, title: string) => {
    const key = uid("upload");
    await saveWallpaperImage(key, dataUrl);
    const wallpaper: Wallpaper = {
      id: `upload-${key}`,
      source: "upload",
      url: `idb://${key}`,
      thumb: `idb://${key}`,
      storageKey: key,
      title,
      category: "Your uploads",
      createdAt: Date.now(),
    };
    setUploads((prev) => ({ ...prev, [key]: dataUrl }));
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        wallpaper: {
          ...prev.settings.wallpaper,
          library: [wallpaper, ...prev.settings.wallpaper.library],
        },
      },
    }));
    return wallpaper;
  }, []);

  const shuffleWallpaper = useCallback(() => {
    const pool = settings.wallpaper.favorites.length
      ? settings.wallpaper.favorites
      : settings.wallpaper.library.length
        ? settings.wallpaper.library
        : CURATED_WALLPAPERS;
    const candidates = pool.filter((item) => item.id !== settings.wallpaper.current.id);
    const next = candidates[Math.floor(Math.random() * Math.max(1, candidates.length))] ?? pool[0];
    if (!next) return;
    patchWallpaper({ current: next });
    toast(`Fresh backdrop — ${next.title}`);
  }, [settings.wallpaper, patchWallpaper, toast]);

  /* Shuffle on new tab + timed wallpaper rotation. */
  useEffect(() => {
    if (!settings.wallpaper.shuffleOnNewTab) return;
    shuffleWallpaper();
    // Run only once per new-tab load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const minutes = settings.wallpaper.rotateMinutes;
    if (!minutes) return;
    const handle = window.setInterval(() => shuffleWallpaper(), minutes * 60_000);
    return () => window.clearInterval(handle);
  }, [settings.wallpaper.rotateMinutes, shuffleWallpaper]);

  const recordVisit = useCallback((item: { title: string; url: string }) => {
    setData((prev) => ({
      ...prev,
      recents: [
        { id: uid("recent"), title: item.title, url: item.url, visitedAt: Date.now() },
        ...prev.recents.filter((recent) => recent.url !== item.url),
      ].slice(0, 8),
    }));
  }, []);

  /* ------------------------------ Focus timer ------------------------------ */
  const durationFor = useCallback(
    (mode: FocusMode) =>
      (mode === "work"
        ? settings.focus.work
        : mode === "short"
          ? settings.focus.short
          : settings.focus.long) * 60,
    [settings.focus]
  );

  const [timer, setTimer] = useState<FocusTimer>(() => ({
    mode: "work",
    remaining: 25 * 60,
    running: false,
    endAt: null,
  }));
  const finishedRef = useRef<number | null>(null);

  useEffect(() => {
    if (!timer.running) {
      setTimer((prev) =>
        prev.remaining > durationFor(prev.mode)
          ? { ...prev, remaining: durationFor(prev.mode), mode: prev.mode }
          : prev
      );
    }
  }, [durationFor, timer.running]);

  const completeSession = useCallback(
    (mode: FocusMode) => {
      if (settings.focus.sound) playChime();
      if (mode === "work") {
        setData((prev) => {
          const activeTask = activeTaskId
            ? prev.tasks.find((task) => task.id === activeTaskId)
            : undefined;
          return {
            ...prev,
            focusLog: [
              ...prev.focusLog,
              {
                id: uid("focus"),
                minutes: settings.focus.work,
                mode,
                completedAt: Date.now(),
                taskTitle: activeTask?.title,
              },
            ],
          };
        });
      }
      const nextMode: FocusMode = mode === "work" ? "short" : "work";
      const nextDuration = durationFor(nextMode);
      setTimer({
        mode: nextMode,
        remaining: nextDuration,
        running: settings.focus.autoStart,
        endAt: settings.focus.autoStart ? Date.now() + nextDuration * 1000 : null,
      });
      toast(
        mode === "work"
          ? `Focus session complete — ${settings.focus.work} minutes of deep work.`
          : "Break finished. Ready for another round?",
        { tone: "success" }
      );
    },
    [settings.focus, durationFor, toast, activeTaskId]
  );

  useEffect(() => {
    if (!timer.running || !timer.endAt) return;
    const endAt = timer.endAt;
    const mode = timer.mode;
    const tick = () => {
      const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setTimer((prev) => (prev.remaining === left ? prev : { ...prev, remaining: left }));
      if (left <= 0 && finishedRef.current !== endAt) {
        finishedRef.current = endAt;
        completeSession(mode);
      }
    };
    tick();
    const handle = window.setInterval(tick, 500);
    return () => window.clearInterval(handle);
  }, [timer.running, timer.endAt, timer.mode, completeSession]);

  const toggleTimer = useCallback(() => {
    setTimer((prev) => {
      if (prev.running) return { ...prev, running: false, endAt: null };
      return { ...prev, running: true, endAt: Date.now() + prev.remaining * 1000 };
    });
  }, []);

  const resetTimer = useCallback(() => {
    setTimer((prev) => ({ ...prev, remaining: durationFor(prev.mode), running: false, endAt: null }));
  }, [durationFor]);

  const setTimerMode = useCallback(
    (mode: FocusMode) => {
      setTimer({ mode, remaining: durationFor(mode), running: false, endAt: null });
    },
    [durationFor]
  );

  const skipTimer = useCallback(() => {
    setTimer((prev) => {
      const nextMode: FocusMode = prev.mode === "work" ? "short" : "work";
      return { mode: nextMode, remaining: durationFor(nextMode), running: false, endAt: null };
    });
  }, [durationFor]);

  const sessionsToday = useMemo(
    () =>
      data.focusLog.filter(
        (entry) => todayKey(new Date(entry.completedAt)) === todayKey()
      ).length,
    [data.focusLog]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      data,
      settings,
      update,
      updateSettings,
      replaceData,
      resetSettings,
      resetWorkspace,
      toasts,
      toast,
      dismissToast,
      wallpaperSrc,
      previewWallpaper,
      setPreviewWallpaper,
      applyWallpaper,
      saveWallpaper,
      removeWallpaper,
      toggleFavorite,
      isFavorite,
      uploadWallpaper,
      shuffleWallpaper,
      recordVisit,
      timer,
      activeTaskId,
      setActiveTaskId,
      toggleTimer,
      resetTimer,
      skipTimer,
      setTimerMode,
      sessionsToday,
      durationFor,
    }),
    [
      data,
      settings,
      update,
      updateSettings,
      replaceData,
      resetSettings,
      resetWorkspace,
      toasts,
      toast,
      dismissToast,
      wallpaperSrc,
      previewWallpaper,
      applyWallpaper,
      saveWallpaper,
      removeWallpaper,
      toggleFavorite,
      isFavorite,
      uploadWallpaper,
      shuffleWallpaper,
      recordVisit,
      timer,
      activeTaskId,
      toggleTimer,
      resetTimer,
      skipTimer,
      setTimerMode,
      sessionsToday,
      durationFor,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used inside AppProvider");
  return context;
}

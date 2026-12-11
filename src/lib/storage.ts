import type { NebulaData, Settings, SidebarPanelId } from "@/types";
import {
  createDefaultData,
  createDefaultSettings,
  DEFAULT_PROFILE_NAME,
  DEFAULT_WALLPAPER,
  DEFAULT_WEATHER_LOCATION,
} from "@/lib/defaults";
import { normalizeUrl } from "@/lib/utils";

export const STORAGE_KEYS: Record<keyof NebulaData, string> = {
  settings: "nebula.settings.v3",
  quickLinks: "nebula.quicklinks.v3",
  desktopTiles: "nebula.desktoptiles.v3",
  folders: "nebula.folders.v3",
  bookmarks: "nebula.bookmarks.v3",
  tasks: "nebula.tasks.v3",
  notes: "nebula.notes.v3",
  habits: "nebula.habits.v3",
  goals: "nebula.goals.v3",
  planner: "nebula.planner.v3",
  aiTools: "nebula.aitools.v3",
  recents: "nebula.recents.v3",
  focusLog: "nebula.focuslog.v3",
};

const MIGRATION_FLAG = "nebula.migrated.v3";
const DEFAULTS_UPGRADE_FLAG = "nebula.defaults.v3_2";
const CHROME_BACKUP_KEY = "nebula.backup.v3";

const VALID_PANELS = new Set<Exclude<SidebarPanelId, null>>([
  "tasks",
  "notes",
  "planner",
  "habits",
  "timer",
  "bookmarks",
  "ai",
  "wallpapers",
  "apps",
  "about",
]);

function safeParse<T>(value: string | null): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function read<T>(key: string, fallback: T): T {
  try {
    const parsed = safeParse<T>(localStorage.getItem(key));
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function mergeSettings(input: unknown): Settings {
  const defaults = createDefaultSettings();
  if (!input || typeof input !== "object") return defaults;
  const stored = input as Partial<Settings>;
  const wall = (stored.wallpaper ?? {}) as Partial<Settings["wallpaper"]>;
  const weather = (stored.weather ?? {}) as Partial<Settings["weather"]>;
  const focus = (stored.focus ?? {}) as Partial<Settings["focus"]>;
  const widgets = (stored.widgets ?? {}) as Partial<Settings["widgets"]>;
  return {
    ...defaults,
    ...stored,
    theme: stored.theme === "light" || stored.theme === "system" ? stored.theme : stored.theme === "dark" ? "dark" : defaults.theme,
    density:
      stored.density === "compact" || stored.density === "spacious" ? stored.density : "comfortable",
    layout:
      stored.layout === "centered" || stored.layout === "wide" ? stored.layout : "balanced",
    defaultSpace:
      stored.defaultSpace === "apps" || stored.defaultSpace === "workspace"
        ? stored.defaultSpace
        : "home",
    zenMode: typeof stored.zenMode === "boolean" ? stored.zenMode : false,
    sidebarCollapsed: typeof stored.sidebarCollapsed === "boolean" ? stored.sidebarCollapsed : true,
    sidebarPinned: typeof stored.sidebarPinned === "boolean" ? stored.sidebarPinned : false,
    sidebarPanel:
      typeof stored.sidebarPanel === "string" &&
      VALID_PANELS.has(stored.sidebarPanel as Exclude<SidebarPanelId, null>)
        ? (stored.sidebarPanel as SidebarPanelId)
        : null,
    accent:
      typeof stored.accent === "string" && /^#[0-9a-f]{6}$/i.test(stored.accent)
        ? stored.accent
        : defaults.accent,
    userName: typeof stored.userName === "string" ? stored.userName : defaults.userName,
    widgets: { ...defaults.widgets, ...widgets },
    weather: { ...defaults.weather, ...weather },
    focus: { ...defaults.focus, ...focus },
    wallpaper: {
      ...defaults.wallpaper,
      ...wall,
      current: wall.current && wall.current.url ? wall.current : defaults.wallpaper.current,
      library: Array.isArray(wall.library) ? wall.library : defaults.wallpaper.library,
      favorites: Array.isArray(wall.favorites) ? wall.favorites : defaults.wallpaper.favorites,
      blur: Math.min(24, Math.max(0, Number(wall.blur) || 0)),
      overlay: Math.min(85, Math.max(0, Number(wall.overlay ?? defaults.wallpaper.overlay))),
      unsplashKey: typeof wall.unsplashKey === "string" ? wall.unsplashKey : "",
    },
  };
}

/** Deep-ish validation of a full NebulaTab backup. Throws a friendly error when unusable. */
export function mergeBackup(input: unknown): NebulaData {
  const defaults = createDefaultData();
  if (!input || typeof input !== "object") throw new Error("That file isn't a NebulaTab backup.");
  const root = input as Record<string, unknown>;
  const data = (root.data && typeof root.data === "object" ? root.data : root) as Partial<NebulaData>;
  const found = ["bookmarks", "notes", "tasks", "settings"].some((key) => key in data);
  if (!found) throw new Error("That file doesn't contain any recognizable NebulaTab data.");
  const lists: (keyof NebulaData)[] = [
    "quickLinks",
    "desktopTiles",
    "folders",
    "bookmarks",
    "tasks",
    "notes",
    "habits",
    "goals",
    "planner",
    "aiTools",
    "recents",
    "focusLog",
  ];
  const merged: NebulaData = { ...defaults, settings: mergeSettings(data.settings) };
  lists.forEach((key) => {
    const value = data[key];
    if (Array.isArray(value)) {
      (merged[key] as unknown[]) = value;
    }
  });
  return merged;
}

/**
 * Finds data written by earlier NebulaTab versions (localStorage keys starting with
 * "nebula.") and folds recognized fields into v3. Legacy keys are never deleted.
 */
export function migrateLegacyData(): Partial<NebulaData> {
  const result: Partial<NebulaData> = {};
  try {
    if (localStorage.getItem(MIGRATION_FLAG)) return result;
    const legacyKeys: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && /^nebula[.\-_]/i.test(key) && !key.includes(".v3") && !key.startsWith(MIGRATION_FLAG)) {
        legacyKeys.push(key);
      }
    }
    const settingsAccumulator: Record<string, unknown> = {};
    const quickLinks: NebulaData["quickLinks"] = [];
    const bookmarks: NebulaData["bookmarks"] = [];
    const notes: NebulaData["notes"] = [];
    const tasks: NebulaData["tasks"] = [];

    legacyKeys.forEach((key) => {
      const parsed = safeParse<unknown>(localStorage.getItem(key));
      if (!parsed || typeof parsed !== "object") return;
      const keyLower = key.toLowerCase();

      /* Older 1.x/2.x builds stored bare arrays, e.g. nebula.links = [...] */
      if (Array.isArray(parsed)) {
        const entries = parsed as unknown[];
        if (keyLower.includes("task") || keyLower.includes("todo")) {
          entries.forEach((entry) => {
            if (!entry || typeof entry !== "object") return;
            const item = entry as Record<string, unknown>;
            tasks.push({
              id: `migrated-task-${tasks.length}`,
              title: String(item.title ?? item.text ?? "Imported task"),
              done: Boolean(item.done ?? item.completed),
              priority: item.priority === "high" || item.priority === "low" ? item.priority : "medium",
              createdAt: Number(item.createdAt) || Date.now(),
            });
          });
        } else if (keyLower.includes("note")) {
          entries.forEach((entry) => {
            if (!entry || typeof entry !== "object") return;
            const item = entry as Record<string, unknown>;
            notes.push({
              id: `migrated-note-${notes.length}`,
              title: String(item.title ?? "Imported note"),
              body: String(item.body ?? item.content ?? item.text ?? ""),
              color: "violet",
              pinned: Boolean(item.pinned),
              updatedAt: Number(item.updatedAt) || Date.now(),
            });
          });
        } else {
          entries.forEach((entry) => {
            if (!entry || typeof entry !== "object") return;
            const item = entry as Record<string, unknown>;
            const url = normalizeUrl(String(item.url ?? item.href ?? ""));
            if (!url) return;
            if (keyLower.includes("bookmark")) {
              bookmarks.push({
                id: `migrated-bm-${bookmarks.length}`,
                title: String(item.title ?? item.name ?? url),
                url,
                folderId: "unfiled",
                order: bookmarks.length,
                createdAt: Date.now(),
              });
            } else {
              quickLinks.push({
                id: `migrated-ql-${quickLinks.length}`,
                title: String(item.title ?? item.name ?? url),
                url,
              });
            }
          });
        }
        return;
      }

      const raw = parsed as Record<string, unknown>;
      if (typeof raw.theme === "string" || typeof raw.userName === "string" || typeof raw.accent === "string") {
        Object.assign(settingsAccumulator, raw);
      }
      const links = (raw.quickLinks ?? raw.links) as unknown;
      if (Array.isArray(links)) {
        links.forEach((entry) => {
          if (!entry || typeof entry !== "object") return;
          const item = entry as Record<string, unknown>;
          const url = normalizeUrl(String(item.url ?? item.href ?? ""));
          if (!url) return;
          if (keyLower.includes("link") || keyLower.includes("quick")) {
            quickLinks.push({
              id: `migrated-ql-${quickLinks.length}`,
              title: String(item.title ?? item.name ?? url),
              url,
            });
          } else {
            bookmarks.push({
              id: `migrated-bm-${bookmarks.length}`,
              title: String(item.title ?? item.name ?? url),
              url,
              folderId: "unfiled",
              order: bookmarks.length,
              createdAt: Date.now(),
            });
          }
        });
      }
      if (Array.isArray(raw.notes)) {
        (raw.notes as Record<string, unknown>[]).forEach((note, index) => {
          if (!note) return;
          notes.push({
            id: `migrated-note-${index}`,
            title: String(note.title ?? "Imported note"),
            body: String(note.body ?? note.content ?? ""),
            color: "violet",
            pinned: Boolean(note.pinned),
            updatedAt: Number(note.updatedAt) || Date.now(),
          });
        });
      }
      if (Array.isArray(raw.tasks ?? raw.todos)) {
        const source = (raw.tasks ?? raw.todos) as Record<string, unknown>[];
        source.forEach((task, index) => {
          if (!task) return;
          tasks.push({
            id: `migrated-task-${index}`,
            title: String(task.title ?? task.text ?? "Imported task"),
            done: Boolean(task.done ?? task.completed),
            priority: "medium",
            createdAt: Date.now(),
          });
        });
      }
    });

    if (Object.keys(settingsAccumulator).length) {
      result.settings = mergeSettings(settingsAccumulator);
    }
    if (quickLinks.length) result.quickLinks = quickLinks;
    if (bookmarks.length) result.bookmarks = bookmarks;
    if (notes.length) result.notes = notes;
    if (tasks.length) result.tasks = tasks;
    localStorage.setItem(MIGRATION_FLAG, new Date().toISOString());
  } catch {
    /* a locked-down storage backend should never block the new tab */
  }
  return result;
}

function applyDefaultProfileUpgrade(settings: Settings): Settings {
  try {
    if (localStorage.getItem(DEFAULTS_UPGRADE_FLAG)) return settings;
    const hadStoredSettings = Boolean(localStorage.getItem(STORAGE_KEYS.settings));
    let next = settings;
    if (hadStoredSettings) {
      const upgradedName = next.userName === "Alex" ? DEFAULT_PROFILE_NAME : next.userName;
      const isOldDefaultCity = next.weather.city === "Bengaluru";
      const upgradedWeather = isOldDefaultCity ? { ...DEFAULT_WEATHER_LOCATION } : next.weather;
      const isOldDefaultWallpaper =
        next.wallpaper.current.id === "nebula-horizon" ||
        next.wallpaper.current.id === "pexels-11685290";
      const hasAlpine = next.wallpaper.library.some((w) => w.id === DEFAULT_WALLPAPER.id);
      next = {
        ...next,
        userName: upgradedName,
        sidebarCollapsed: true,
        weather: upgradedWeather,
        wallpaper: {
          ...next.wallpaper,
          current: isOldDefaultWallpaper ? DEFAULT_WALLPAPER : next.wallpaper.current,
          overlay: isOldDefaultWallpaper && next.wallpaper.overlay === 24 ? 16 : next.wallpaper.overlay,
          library: hasAlpine ? next.wallpaper.library : [DEFAULT_WALLPAPER, ...next.wallpaper.library],
        },
      };
      if (isOldDefaultCity) {
        localStorage.removeItem("nebula.weather.cache.v3");
      }
    }
    localStorage.setItem(DEFAULTS_UPGRADE_FLAG, new Date().toISOString());
    return next;
  } catch {
    return settings;
  }
}

export function loadData(): NebulaData {
  const defaults = createDefaultData();
  const migrated = migrateLegacyData();
  const rawSettings = mergeSettings(
    read<Partial<Settings>>(STORAGE_KEYS.settings, migrated.settings ?? defaults.settings)
  );
  return {
    settings: applyDefaultProfileUpgrade(rawSettings),
    quickLinks: read(STORAGE_KEYS.quickLinks, migrated.quickLinks ?? defaults.quickLinks),
    desktopTiles: read(STORAGE_KEYS.desktopTiles, defaults.desktopTiles),
    folders: read(STORAGE_KEYS.folders, defaults.folders),
    bookmarks: read(STORAGE_KEYS.bookmarks, migrated.bookmarks ?? defaults.bookmarks),
    tasks: read(STORAGE_KEYS.tasks, migrated.tasks ?? defaults.tasks),
    notes: read(STORAGE_KEYS.notes, migrated.notes ?? defaults.notes),
    habits: read(STORAGE_KEYS.habits, defaults.habits),
    goals: read(STORAGE_KEYS.goals, defaults.goals),
    planner: read(STORAGE_KEYS.planner, defaults.planner),
    aiTools: read(STORAGE_KEYS.aiTools, defaults.aiTools),
    recents: read(STORAGE_KEYS.recents, defaults.recents),
    focusLog: read(STORAGE_KEYS.focusLog, defaults.focusLog),
  };
}

export function saveSlice<K extends keyof NebulaData>(key: K, value: NebulaData[K]) {
  try {
    localStorage.setItem(STORAGE_KEYS[key], JSON.stringify(value));
  } catch {
    /* quota or private mode — state stays in memory */
  }
}

export function persistAll(data: NebulaData) {
  (Object.keys(STORAGE_KEYS) as (keyof NebulaData)[]).forEach((key) => {
    saveSlice(key, data[key]);
  });
}

export function clearAllData() {
  (Object.keys(STORAGE_KEYS) as (keyof NebulaData)[]).forEach((key) => {
    try {
      localStorage.removeItem(STORAGE_KEYS[key]);
    } catch {
      /* ignore */
    }
  });
  try {
    localStorage.removeItem("nebula.weather.cache.v3");
    localStorage.removeItem("nebula.timer.v3");
  } catch {
    /* ignore */
  }
}

export function buildBackup(data: NebulaData): string {
  return JSON.stringify(
    {
      app: "NebulaTab",
      version: 3,
      exportedAt: new Date().toISOString(),
      note: "Uploaded wallpaper files live in IndexedDB and are not embedded in this JSON backup.",
      data,
    },
    null,
    2
  );
}

/* Chrome Storage mirror — keeps a backup inside chrome.storage.local so the
   dashboard survives clearing site data. Storage stays local to the browser. */
export async function mirrorToChrome(data: NebulaData) {
  const chromeApi = (globalThis as { chrome?: { storage?: { local?: { set: (items: Record<string, unknown>) => Promise<void> } } } }).chrome;
  if (!chromeApi?.storage?.local?.set) return;
  try {
    await chromeApi.storage.local.set({
      [CHROME_BACKUP_KEY]: { savedAt: Date.now(), data },
    });
  } catch {
    /* extension APIs are optional when running as a plain web app */
  }
}

export async function restoreFromChrome(): Promise<NebulaData | null> {
  const chromeApi = (globalThis as { chrome?: { storage?: { local?: { get: (keys: string) => Promise<Record<string, unknown>> } } } }).chrome;
  if (!chromeApi?.storage?.local?.get) return null;
  try {
    const result = await chromeApi.storage.local.get(CHROME_BACKUP_KEY);
    const entry = result?.[CHROME_BACKUP_KEY] as { data?: NebulaData } | undefined;
    if (!entry?.data) return null;
    return mergeBackup(entry.data);
  } catch {
    return null;
  }
}

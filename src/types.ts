export type ThemeMode = "light" | "dark" | "system";
export type Density = "compact" | "comfortable" | "spacious";
export type DashboardLayout = "balanced" | "centered" | "wide";
export type DashboardSpace = "home" | "apps" | "workspace";
export type SidebarPanelId =
  | "tasks"
  | "notes"
  | "planner"
  | "habits"
  | "timer"
  | "bookmarks"
  | "ai"
  | "wallpapers"
  | "apps"
  | "about"
  | null;
export type PageId = "overview" | "bookmarks" | "ai" | "wallpapers" | "focus";
export type WallpaperFit = "cover" | "contain" | "center";
export type WallpaperSource = "unsplash" | "upload" | "url";
export type SearchEngineId =
  | "google"
  | "duckduckgo"
  | "bing"
  | "brave"
  | "perplexity"
  | "youtube"
  | "chatgpt";
export type WidgetId =
  | "quicklinks"
  | "tiles"
  | "tasks"
  | "notes"
  | "habits"
  | "planner"
  | "apps"
  | "recents"
  | "weather"
  | "focus"
  | "goals";
export type FocusMode = "work" | "short" | "long";
export type TaskPriority = "low" | "medium" | "high";
export type NoteColor = "violet" | "sky" | "emerald" | "amber" | "rose";

export interface Wallpaper {
  id: string;
  source: WallpaperSource;
  url: string;
  thumb: string;
  title: string;
  photographer?: string;
  photographerUrl?: string;
  downloadUrl?: string;
  category?: string;
  storageKey?: string;
  createdAt?: number;
}

export interface QuickLink {
  id: string;
  title: string;
  url: string;
}

export interface BookmarkFolder {
  id: string;
  name: string;
}

export interface Bookmark {
  id: string;
  title: string;
  url: string;
  folderId: string;
  icon?: string;
  order: number;
  createdAt: number;
}

export interface Task {
  id: string;
  title: string;
  done: boolean;
  priority: TaskPriority;
  due?: string;
  createdAt: number;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  color: NoteColor;
  pinned: boolean;
  updatedAt: number;
}

export interface Habit {
  id: string;
  name: string;
  emoji: string;
  color: string;
  history: string[];
}

export interface Goal {
  id: string;
  text: string;
  done: boolean;
  date: string;
}

export interface PlannerItem {
  id: string;
  time: string;
  title: string;
  done: boolean;
  date: string;
}

export interface AITool {
  id: string;
  name: string;
  url: string;
  category: string;
  description: string;
  gradient: string;
  custom?: boolean;
}

export interface RecentItem {
  id: string;
  title: string;
  url: string;
  visitedAt: number;
}

export interface FocusLogEntry {
  id: string;
  minutes: number;
  mode: FocusMode;
  completedAt: number;
  taskTitle?: string;
}

export interface WeatherSnapshot {
  temperature: number;
  apparent: number;
  humidity: number;
  wind: number;
  code: number;
  isDay: boolean;
  high: number;
  low: number;
  hourly: { time: string; temperature: number; code: number }[];
  city: string;
  updatedAt: number;
}

export interface Settings {
  theme: ThemeMode;
  accent: string;
  density: Density;
  layout: DashboardLayout;
  defaultSpace: DashboardSpace;
  zenMode: boolean;
  sidebarCollapsed: boolean;
  sidebarPinned: boolean;
  sidebarPanel: SidebarPanelId;
  animations: boolean;
  clock24h: boolean;
  showSeconds: boolean;
  userName: string;
  searchEngine: SearchEngineId;
  openInNewTab: boolean;
  rightRail: boolean;
  widgets: Record<WidgetId, boolean>;
  weather: {
    city: string;
    latitude: number;
    longitude: number;
    unit: "c" | "f";
  };
  wallpaper: {
    current: Wallpaper;
    fit: WallpaperFit;
    blur: number;
    overlay: number;
    library: Wallpaper[];
    favorites: Wallpaper[];
    shuffleOnNewTab: boolean;
    rotateMinutes: number;
    unsplashKey: string;
  };
  focus: {
    work: number;
    short: number;
    long: number;
    sessions: number;
    sound: boolean;
    autoStart: boolean;
  };
}

export interface NebulaData {
  settings: Settings;
  quickLinks: QuickLink[];
  desktopTiles: QuickLink[];
  folders: BookmarkFolder[];
  bookmarks: Bookmark[];
  tasks: Task[];
  notes: Note[];
  habits: Habit[];
  goals: Goal[];
  planner: PlannerItem[];
  aiTools: AITool[];
  recents: RecentItem[];
  focusLog: FocusLogEntry[];
}

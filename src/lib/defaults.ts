import type {
  AITool,
  NebulaData,
  QuickLink,
  SearchEngineId,
  Settings,
  Wallpaper,
} from "@/types";
import { todayKey } from "@/lib/utils";

const pexels = (
  id: number,
  title: string,
  photographer: string,
  category: string,
  extension: "jpeg" | "png" = "jpeg"
): Wallpaper => ({
  id: `pexels-${id}`,
  source: "unsplash",
  title,
  photographer,
  photographerUrl: `https://www.pexels.com/photo/${id}/`,
  downloadUrl: `https://www.pexels.com/photo/${id}/`,
  category,
  thumb: `https://images.pexels.com/photos/${id}/pexels-photo-${id}.${extension}?auto=compress&cs=tinysrgb&fit=crop&w=900&h=560`,
  url: `https://images.pexels.com/photos/${id}/pexels-photo-${id}.${extension}?auto=compress&cs=tinysrgb&fit=crop&w=2560&h=1440`,
});

export const DEFAULT_PROFILE_NAME = "Mr. AP";

export const DEFAULT_WEATHER_LOCATION = {
  city: "Chhatrapati Sambhajinagar, Maharashtra, India",
  latitude: 19.8762,
  longitude: 75.3433,
  unit: "c" as const,
};

export const DEFAULT_DESKTOP_TILES: QuickLink[] = [
  { id: "dt-chatgpt", title: "ChatGPT", url: "https://chatgpt.com" },
  { id: "dt-claude", title: "Claude", url: "https://claude.ai" },
  { id: "dt-gemini", title: "Gemini", url: "https://gemini.google.com" },
  { id: "dt-perplexity", title: "Perplexity", url: "https://www.perplexity.ai" },
  { id: "dt-youtube", title: "YouTube", url: "https://www.youtube.com" },
  { id: "dt-linear", title: "Linear", url: "https://linear.app" },
  { id: "dt-discord", title: "Discord", url: "https://discord.com/app" },
  { id: "dt-x", title: "X", url: "https://x.com" },
];

export const CURATED_WALLPAPERS: Wallpaper[] = [
  {
    id: "alpine-serenity",
    source: "unsplash",
    title: "Alpine Serenity",
    photographer: "NebulaTab Studio",
    category: "Nature",
    thumb: "./images/alpine-serenity.jpg",
    url: "./images/alpine-serenity.jpg",
  },
  {
    id: "nebula-horizon",
    source: "unsplash",
    title: "Nebula Horizon",
    photographer: "NebulaTab Studio",
    category: "Space",
    thumb: "./images/nebula-horizon.jpg",
    url: "./images/nebula-horizon.jpg",
  },
  {
    id: "dawn-mist",
    source: "unsplash",
    title: "Dawn Sanctuary",
    photographer: "NebulaTab Studio",
    category: "Nature",
    thumb: "./images/dawn-mist.jpg",
    url: "./images/dawn-mist.jpg",
  },
  pexels(11685290, "Northern Silence", "Robert Pügner", "Aurora"),
  pexels(11685284, "Solar Winds", "Robert Pügner", "Aurora"),
  pexels(30173395, "Above the Snowline", "Francesco Ungaro", "Aurora"),
  pexels(150240, "Arctic Mirror", "Flickr", "Aurora"),
  pexels(30173399, "Midnight Coast", "Francesco Ungaro", "Aurora"),
  pexels(35919354, "Polar Glow", "Benjamin Alanis Ibarra", "Aurora"),
  pexels(33049911, "Green Hour", "Francesco Ungaro", "Aurora"),
  pexels(35815153, "Celestial Tide", "Adi K", "Aurora"),
  pexels(19057218, "Still Waters", "Andreas Schnabl", "Nature"),
  pexels(28593673, "Dawn Layer", "Andreas Schnabl", "Nature"),
  pexels(20344851, "Fog Study", "Thanh Luu", "Nature"),
  pexels(40747145, "Ebensee Morning", "Peter Lahnsteiner", "Nature"),
  pexels(38875042, "Sichuan Silence", "抹 布", "Nature"),
  pexels(7339377, "Alpine Reverie", "Maximilian Oeverhaus", "Nature"),
  pexels(27413508, "Quiet Shore", "Виктор Соломоник", "Nature"),
  pexels(2883832, "Sea of Mist", "Quang Nguyen Vinh", "Nature"),
  pexels(7130491, "Neon Bloom", "Codioful", "Abstract"),
  pexels(28494633, "Soft Geometry", "Steve A Johnson", "Abstract"),
  pexels(29101878, "Dream Gradient", "Steve A Johnson", "Abstract"),
  pexels(7130496, "Blue Haze", "Codioful", "Abstract"),
  pexels(7130469, "Pastel Drift", "Codioful", "Abstract"),
  pexels(7130487, "Prism", "Codioful", "Abstract"),
  pexels(7135033, "Ultraviolet", "Codioful", "Abstract"),
  pexels(33803484, "Panama After Dark", "K", "City"),
  pexels(34432880, "Istanbul Lights", "K", "City"),
  pexels(29119504, "Industry Glow", "Yan Yi", "City"),
  pexels(36046038, "Busan Nights", "Jhany Blue", "City"),
  pexels(35072452, "Shibuya Pulse", "Sarmat Batagov", "City"),
  pexels(5229733, "Taipei Aerial", "Timo Volz", "City"),
  pexels(37269529, "Deep Field", "Marek Pavlík", "Space"),
  pexels(37269552, "Verdant Nebula", "Marek Pavlík", "Space"),
  pexels(37269532, "Blue Nebula", "Marek Pavlík", "Space"),
  pexels(37269539, "Stellar Bloom", "Marek Pavlík", "Space"),
  pexels(6138036, "Starfall", "Engin Akyurt", "Space"),
  pexels(36489751, "Crimson Nebula", "Dennis Ariel", "Space", "png"),
];

export const WALLPAPER_CATEGORIES = ["All", "Aurora", "Nature", "Abstract", "City", "Space"];

export const DEFAULT_WALLPAPER = CURATED_WALLPAPERS[0];

export const SEARCH_ENGINES: {
  id: SearchEngineId;
  name: string;
  letter: string;
  color: string;
  searchUrl: (query: string) => string;
}[] = [
  {
    id: "google",
    name: "Google",
    letter: "G",
    color: "#4285f4",
    searchUrl: (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`,
  },
  {
    id: "duckduckgo",
    name: "DuckDuckGo",
    letter: "D",
    color: "#de5833",
    searchUrl: (q) => `https://duckduckgo.com/?q=${encodeURIComponent(q)}`,
  },
  {
    id: "bing",
    name: "Bing",
    letter: "B",
    color: "#0f9d9d",
    searchUrl: (q) => `https://www.bing.com/search?q=${encodeURIComponent(q)}`,
  },
  {
    id: "brave",
    name: "Brave",
    letter: "Br",
    color: "#fb542b",
    searchUrl: (q) => `https://search.brave.com/search?q=${encodeURIComponent(q)}`,
  },
  {
    id: "perplexity",
    name: "Perplexity",
    letter: "P",
    color: "#20b8cd",
    searchUrl: (q) => `https://www.perplexity.ai/search?q=${encodeURIComponent(q)}`,
  },
  {
    id: "youtube",
    name: "YouTube",
    letter: "Y",
    color: "#ef4444",
    searchUrl: (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
  },
  {
    id: "chatgpt",
    name: "ChatGPT",
    letter: "AI",
    color: "#10a37f",
    searchUrl: (q) => `https://chatgpt.com/?q=${encodeURIComponent(q)}`,
  },
];

export const ACCENTS = [
  { name: "Sapphire", value: "#5b7cfa" },
  { name: "Nebula", value: "#8b7cf6" },
  { name: "Sky", value: "#0ea5e9" },
  { name: "Aurora", value: "#14b8a6" },
  { name: "Emerald", value: "#10b981" },
  { name: "Amber", value: "#f59e0b" },
  { name: "Coral", value: "#f43f5e" },
  { name: "Orchid", value: "#d946ef" },
];

export const AI_CATEGORIES = [
  "Chatbots",
  "Coding",
  "Image",
  "Video",
  "Writing",
  "Productivity",
];

const g = (a: string, b: string) => `linear-gradient(135deg, ${a}, ${b})`;

export const DEFAULT_AI_TOOLS: AITool[] = [
  { id: "ai-chatgpt", name: "ChatGPT", url: "https://chatgpt.com", category: "Chatbots", description: "The everyday AI assistant for thinking, writing and building.", gradient: g("#10a37f", "#0f766e") },
  { id: "ai-claude", name: "Claude", url: "https://claude.ai", category: "Chatbots", description: "Thoughtful AI for long-form work and nuanced analysis.", gradient: g("#d97757", "#b45309") },
  { id: "ai-gemini", name: "Gemini", url: "https://gemini.google.com", category: "Chatbots", description: "Google's multimodal assistant, connected to your workspace.", gradient: g("#4285f4", "#a855f7") },
  { id: "ai-perplexity", name: "Perplexity", url: "https://www.perplexity.ai", category: "Chatbots", description: "Answer engine with citations and real-time research.", gradient: g("#20b8cd", "#0f766e") },
  { id: "ai-copilot", name: "GitHub Copilot", url: "https://github.com/features/copilot", category: "Coding", description: "Your AI pair programmer inside the editor.", gradient: g("#6366f1", "#0f172a") },
  { id: "ai-cursor", name: "Cursor", url: "https://cursor.com", category: "Coding", description: "The AI-first code editor built for deep focus.", gradient: g("#1f2937", "#4b5563") },
  { id: "ai-replit", name: "Replit", url: "https://replit.com", category: "Coding", description: "Build and ship software from any browser.", gradient: g("#f97316", "#ea580c") },
  { id: "ai-v0", name: "v0", url: "https://v0.dev", category: "Coding", description: "Generate production-ready interfaces with AI.", gradient: g("#0f172a", "#334155") },
  { id: "ai-midjourney", name: "Midjourney", url: "https://www.midjourney.com", category: "Image", description: "Imaginative, high-fidelity image generation.", gradient: g("#7c3aed", "#db2777") },
  { id: "ai-dalle", name: "DALL·E 3", url: "https://openai.com/index/dall-e-3/", category: "Image", description: "Prompt-to-image generation from OpenAI.", gradient: g("#10b981", "#0ea5e9") },
  { id: "ai-leonardo", name: "Leonardo AI", url: "https://leonardo.ai", category: "Image", description: "Game-ready art and design asset generation.", gradient: g("#8b5cf6", "#f59e0b") },
  { id: "ai-ideogram", name: "Ideogram", url: "https://ideogram.ai", category: "Image", description: "Image generation that gets typography right.", gradient: g("#ec4899", "#f97316") },
  { id: "ai-runway", name: "Runway", url: "https://runwayml.com", category: "Video", description: "AI video editing, generation and visual effects.", gradient: g("#0ea5e9", "#6366f1") },
  { id: "ai-pika", name: "Pika", url: "https://pika.art", category: "Video", description: "Turn ideas into short, expressive videos.", gradient: g("#f43f5e", "#8b5cf6") },
  { id: "ai-luma", name: "Luma Dream Machine", url: "https://lumalabs.ai/dream-machine", category: "Video", description: "High-quality video from text and images.", gradient: g("#14b8a6", "#0f172a") },
  { id: "ai-descript", name: "Descript", url: "https://www.descript.com", category: "Video", description: "Edit video as easily as editing a document.", gradient: g("#2563eb", "#7c3aed") },
  { id: "ai-jasper", name: "Jasper", url: "https://www.jasper.ai", category: "Writing", description: "On-brand marketing copy at scale.", gradient: g("#f59e0b", "#ef4444") },
  { id: "ai-copy", name: "Copy.ai", url: "https://www.copy.ai", category: "Writing", description: "Go-to-market copy and content workflows.", gradient: g("#8b5cf6", "#0ea5e9") },
  { id: "ai-grammarly", name: "Grammarly", url: "https://www.grammarly.com", category: "Writing", description: "Clarity, tone and correctness as you write.", gradient: g("#10b981", "#0f766e") },
  { id: "ai-notion", name: "Notion AI", url: "https://www.notion.so/product/ai", category: "Writing", description: "Writing and search assistance inside Notion.", gradient: g("#334155", "#0f172a") },
  { id: "ai-otter", name: "Otter.ai", url: "https://otter.ai", category: "Productivity", description: "Meeting notes and transcripts on autopilot.", gradient: g("#0ea5e9", "#22d3ee") },
  { id: "ai-mem", name: "Mem", url: "https://get.mem.ai", category: "Productivity", description: "A self-organizing home for your ideas.", gradient: g("#f97316", "#facc15") },
  { id: "ai-fireflies", name: "Fireflies.ai", url: "https://fireflies.ai", category: "Productivity", description: "Record, transcribe and search every meeting.", gradient: g("#6366f1", "#ec4899") },
  { id: "ai-taskade", name: "Taskade", url: "https://www.taskade.com", category: "Productivity", description: "AI-powered projects, tasks and team notes.", gradient: g("#8b5cf6", "#14b8a6") },
];

export interface DirectoryApp {
  id: string;
  title: string;
  url: string;
  category: "google" | "games" | "social";
}

const directory = (
  category: DirectoryApp["category"],
  entries: [string, string][]
): DirectoryApp[] =>
  entries.map(([title, url], index) => ({
    id: `${category}-${index}-${title.toLowerCase().replace(/[^a-z0-9]/g, "")}`,
    title,
    url,
    category,
  }));

export const DIRECTORY_APPS: DirectoryApp[] = [
  ...directory("google", [
    ["Gmail", "https://mail.google.com"],
    ["Drive", "https://drive.google.com"],
    ["Calendar", "https://calendar.google.com"],
    ["Docs", "https://docs.google.com"],
    ["Sheets", "https://sheets.google.com"],
    ["Meet", "https://meet.google.com"],
    ["Photos", "https://photos.google.com"],
    ["Maps", "https://maps.google.com"],
    ["Keep", "https://keep.google.com"],
    ["Translate", "https://translate.google.com"],
  ]),
  ...directory("games", [
    ["Chess.com", "https://www.chess.com/play"],
    ["Wordle", "https://www.nytimes.com/games/wordle"],
    ["2048", "https://play2048.co"],
    ["Sudoku", "https://sudoku.com"],
    ["GeoGuessr", "https://www.geoguessr.com"],
    ["Minesweeper", "https://minesweeper.online"],
    ["Krunker", "https://krunker.io"],
    ["Skribbl", "https://skribbl.io"],
  ]),
  ...directory("social", [
    ["X", "https://x.com"],
    ["Instagram", "https://www.instagram.com"],
    ["LinkedIn", "https://www.linkedin.com"],
    ["Reddit", "https://www.reddit.com"],
    ["Discord", "https://discord.com/app"],
    ["YouTube", "https://www.youtube.com"],
    ["GitHub", "https://github.com"],
    ["TikTok", "https://www.tiktok.com"],
  ]),
];

const daysAgo = (count: number) => {
  return Array.from({ length: count }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (count - index));
    return todayKey(date);
  });
};

export function createDefaultSettings(): Settings {
  return {
    theme: "dark",
    accent: "#5b7cfa",
    density: "comfortable",
    layout: "balanced",
    defaultSpace: "home",
    zenMode: false,
    sidebarCollapsed: true,
    sidebarPinned: false,
    sidebarPanel: null,
    animations: true,
    clock24h: false,
    showSeconds: false,
    userName: DEFAULT_PROFILE_NAME,
    searchEngine: "google",
    openInNewTab: true,
    rightRail: true,
    widgets: {
      quicklinks: true,
      tiles: true,
      tasks: true,
      notes: true,
      habits: true,
      planner: true,
      apps: true,
      recents: true,
      weather: true,
      focus: true,
      goals: true,
    },
    weather: { ...DEFAULT_WEATHER_LOCATION },
    wallpaper: {
      current: DEFAULT_WALLPAPER,
      fit: "cover",
      blur: 0,
      overlay: 16,
      library: [
        DEFAULT_WALLPAPER,
        CURATED_WALLPAPERS[1],
        CURATED_WALLPAPERS[2],
        CURATED_WALLPAPERS[32],
      ],
      favorites: [
        DEFAULT_WALLPAPER,
        CURATED_WALLPAPERS[1],
        CURATED_WALLPAPERS[2],
        CURATED_WALLPAPERS[14],
      ],
      shuffleOnNewTab: false,
      rotateMinutes: 0,
      unsplashKey: "",
    },
    focus: {
      work: 25,
      short: 5,
      long: 15,
      sessions: 4,
      sound: true,
      autoStart: false,
    },
  };
}

export function createDefaultData(): NebulaData {
  const today = todayKey();
  const yesterday = todayKey(new Date(Date.now() - 86400000));
  const tomorrow = todayKey(new Date(Date.now() + 86400000));
  const now = Date.now();
  const recent = daysAgo(2);
  const settings = createDefaultSettings();

  const quickLinks: QuickLink[] = [
    { id: "ql-gmail", title: "Gmail", url: "https://mail.google.com" },
    { id: "ql-drive", title: "Drive", url: "https://drive.google.com" },
    { id: "ql-calendar", title: "Calendar", url: "https://calendar.google.com" },
    { id: "ql-notion", title: "Notion", url: "https://www.notion.so" },
    { id: "ql-github", title: "GitHub", url: "https://github.com" },
    { id: "ql-figma", title: "Figma", url: "https://www.figma.com" },
  ];

  return {
    settings,
    quickLinks,
    desktopTiles: DEFAULT_DESKTOP_TILES.map((t) => ({ ...t })),
    folders: [
      { id: "f-work", name: "Work" },
      { id: "f-design", name: "Design" },
      { id: "f-learn", name: "Learning" },
      { id: "f-personal", name: "Personal" },
    ],
    bookmarks: [
      { id: "bm-1", title: "Notion Workspace", url: "https://www.notion.so", folderId: "f-work", order: 0, createdAt: now - 86400000 * 12 },
      { id: "bm-2", title: "Linear", url: "https://linear.app", folderId: "f-work", order: 1, createdAt: now - 86400000 * 9 },
      { id: "bm-3", title: "Figma", url: "https://www.figma.com", folderId: "f-design", order: 0, createdAt: now - 86400000 * 8 },
      { id: "bm-4", title: "Dribbble", url: "https://dribbble.com", folderId: "f-design", order: 1, createdAt: now - 86400000 * 7 },
      { id: "bm-5", title: "Mobbin", url: "https://mobbin.com", folderId: "f-design", order: 2, createdAt: now - 86400000 * 6 },
      { id: "bm-6", title: "MDN Web Docs", url: "https://developer.mozilla.org", folderId: "f-learn", order: 0, createdAt: now - 86400000 * 5 },
      { id: "bm-7", title: "React Docs", url: "https://react.dev", folderId: "f-learn", order: 1, createdAt: now - 86400000 * 4 },
      { id: "bm-8", title: "Frontend Masters", url: "https://frontendmasters.com", folderId: "f-learn", order: 2, createdAt: now - 86400000 * 3 },
      { id: "bm-9", title: "GitHub", url: "https://github.com", folderId: "f-work", order: 2, createdAt: now - 86400000 * 2 },
      { id: "bm-10", title: "YouTube", url: "https://www.youtube.com", folderId: "f-personal", order: 0, createdAt: now - 86400000 * 2 },
      { id: "bm-11", title: "Gmail", url: "https://mail.google.com", folderId: "f-work", order: 3, createdAt: now - 86400000 },
      { id: "bm-12", title: "ChatGPT", url: "https://chatgpt.com", folderId: "f-personal", order: 1, createdAt: now - 3600000 * 8 },
    ],
    tasks: [
      { id: "task-1", title: "Finalize the NebulaTab 3.0 release notes", done: false, priority: "high", due: today, createdAt: now - 7200000 },
      { id: "task-2", title: "Review the new onboarding flow", done: false, priority: "medium", due: today, createdAt: now - 6800000 },
      { id: "task-3", title: "Reply to the design feedback thread", done: true, priority: "medium", due: today, createdAt: now - 9000000 },
      { id: "task-4", title: "Plan next week's deep work blocks", done: false, priority: "low", due: tomorrow, createdAt: now - 6000000 },
      { id: "task-5", title: "Export analytics snapshot", done: true, priority: "low", due: yesterday, createdAt: now - 100000000 },
    ],
    notes: [
      {
        id: "note-1",
        title: "Release checklist",
        body: "• Confirm manifest v3 build\n• Verify wallpaper persistence\n• Test command palette shortcuts\n• Write the announcement post",
        color: "violet",
        pinned: true,
        updatedAt: now - 3600000,
      },
      {
        id: "note-2",
        title: "Ideas for quiet mornings",
        body: "A dashboard should feel like a deep breath, not a firehose. Keep one primary action visible, soften everything else.",
        color: "sky",
        pinned: false,
        updatedAt: now - 7200000 * 5,
      },
      {
        id: "note-3",
        title: "Books to read",
        body: "The Creative Act — Rick Rubin\nThe Art of Noticing — Rob Walker\nFour Thousand Weeks — Oliver Burkeman",
        color: "emerald",
        pinned: false,
        updatedAt: now - 86400000 * 2,
      },
    ],
    habits: [
      { id: "habit-1", name: "Read 20 minutes", emoji: "📖", color: "#8b7cf6", history: [...recent, today] },
      { id: "habit-2", name: "Morning walk", emoji: "🌿", color: "#34d399", history: [recent[0], today] },
      { id: "habit-3", name: "Deep work", emoji: "🎯", color: "#38bdf8", history: [today] },
      { id: "habit-4", name: "No phone before 9", emoji: "📵", color: "#f59e0b", history: [] },
    ],
    goals: [
      { id: "goal-1", text: "Ship NebulaTab 3.0", done: false, date: today },
      { id: "goal-2", text: "Two hours of deep work", done: false, date: today },
      { id: "goal-3", text: "Clear the inbox", done: true, date: today },
    ],
    planner: [
      { id: "plan-1", time: "09:00", title: "Design review with the team", done: true, date: today },
      { id: "plan-2", time: "11:30", title: "Deep work — dashboard polish", done: false, date: today },
      { id: "plan-3", time: "14:00", title: "QA the wallpaper flow", done: false, date: today },
      { id: "plan-4", time: "16:30", title: "Plan tomorrow", done: false, date: today },
    ],
    aiTools: DEFAULT_AI_TOOLS,
    recents: [
      { id: "recent-1", title: "Notion", url: "https://www.notion.so", visitedAt: now - 1000 * 60 * 14 },
      { id: "recent-2", title: "GitHub", url: "https://github.com", visitedAt: now - 1000 * 60 * 52 },
      { id: "recent-3", title: "Figma", url: "https://www.figma.com", visitedAt: now - 1000 * 60 * 140 },
    ],
    focusLog: [],
  };
}

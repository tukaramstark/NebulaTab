import type { Bookmark, BookmarkFolder, NoteColor } from "@/types";

export const uid = (prefix = "id") =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url.replace(/^https?:\/\//, "").split("/")[0] || url;
  }
}

/** Normalizes user-typed URLs. Returns null when the input cannot be a web address. */
export function normalizeUrl(input: string): string | null {
  const value = input.trim();
  if (!value) return null;
  const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    if (!parsed.hostname.includes(".") && parsed.hostname !== "localhost") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/** Validates a wallpaper URL (http/https only). */
export function isValidImageUrl(input: string): string | null {
  return normalizeUrl(input);
}

export function faviconFor(url: string, size = 64) {
  const host = hostOf(url);
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=${size}`;
}

export const DEVELOPER = {
  name: "Ashutosh Palhare",
  alias: "Mr. AP",
  role: "Frontend-first Full-Stack Developer",
  specialty: "Cybersecurity Enthusiast",
  bio: "Building clean, modern, and functional web experiences from India — driven by thoughtful UI craft and practical engineering.",
  location: "Chhatrapati Sambhajinagar, Maharashtra, India",
  github: "https://github.com/ashutoshpalhare",
  githubHandle: "@ashutoshpalhare",
  portfolio: "https://ashutoshpalhare.github.io/",
  linkedin: "https://in.linkedin.com/in/ashutoshpalhare",
  stack: ["React", "TypeScript", "Vite", "Tailwind CSS", "Chrome MV3", "IndexedDB"],
} as const;

const HONORIFICS = new Set(["mr", "mrs", "ms", "miss", "dr", "prof"]);

export function initials(value: string) {
  const cleaned = value
    .replace(/^https?:\/\//, "")
    .split(/[\s.-]+/)
    .filter(Boolean);
  const meaningful = cleaned.filter((part) => !HONORIFICS.has(part.toLowerCase()));
  const parts = meaningful.length > 0 ? meaningful : cleaned;
  if (parts.length === 1 && parts[0].length >= 2) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function shortCityName(city: string) {
  return city.split(",")[0]?.trim() || city;
}

export function regionOfCity(city: string) {
  const parts = city.split(",").slice(1).map((p) => p.trim()).filter(Boolean);
  return parts.join(", ");
}

export function greetingFor(date = new Date()) {
  const hour = date.getHours();
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  if (hour < 21) return "Good evening";
  return "Good night";
}

export function greetingEmoji(date = new Date()) {
  const hour = date.getHours();
  if (hour < 5) return "🌙";
  if (hour < 12) return "🌤️";
  if (hour < 17) return "☀️";
  if (hour < 21) return "🌅";
  return "✨";
}

export function formatClock(date: Date, clock24h: boolean, showSeconds: boolean) {
  const options: Intl.DateTimeFormatOptions = {
    hour: "2-digit",
    minute: "2-digit",
    ...(showSeconds ? { second: "2-digit" } : {}),
    hour12: !clock24h,
  };
  return new Intl.DateTimeFormat("en-US", options).format(date);
}

export function formatDate(date = new Date()) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(date);
}

export function formatShortDate(date = new Date()) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function todayKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

export function timeGreetingName(name: string) {
  return name.trim() || "explorer";
}

export function hashString(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

const tileGradients = [
  "linear-gradient(135deg,#6366f1,#a855f7)",
  "linear-gradient(135deg,#0ea5e9,#22d3ee)",
  "linear-gradient(135deg,#f97316,#f43f5e)",
  "linear-gradient(135deg,#10b981,#84cc16)",
  "linear-gradient(135deg,#8b5cf6,#ec4899)",
  "linear-gradient(135deg,#f59e0b,#ef4444)",
];

export function gradientFor(value: string) {
  return tileGradients[hashString(value) % tileGradients.length];
}

export const noteGradients: Record<NoteColor, string> = {
  violet: "linear-gradient(145deg, rgba(139,92,246,.22), rgba(168,85,247,.07))",
  sky: "linear-gradient(145deg, rgba(14,165,233,.22), rgba(34,211,238,.07))",
  emerald: "linear-gradient(145deg, rgba(16,185,129,.22), rgba(52,211,153,.06))",
  amber: "linear-gradient(145deg, rgba(245,158,11,.22), rgba(251,191,36,.07))",
  rose: "linear-gradient(145deg, rgba(244,63,94,.22), rgba(251,113,133,.07))",
};

export const noteAccentColors: Record<NoteColor, string> = {
  violet: "#8b5cf6",
  sky: "#0ea5e9",
  emerald: "#10b981",
  amber: "#f59e0b",
  rose: "#f43f5e",
};

/** Detects if a user query looks like a direct website address rather than a search phrase. */
export function detectDirectUrl(input: string): string | null {
  const value = input.trim();
  if (!value || /\s/.test(value)) return null;
  if (/^https?:\/\//i.test(value)) return normalizeUrl(value);
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(value)) {
    const tld = value.split("/")[0].split(".").pop() ?? "";
    if (tld.length >= 2 && /^[a-z]+$/i.test(tld)) {
      return normalizeUrl(value);
    }
  }
  return null;
}

export function relativeTime(timestamp: number) {
  const diff = Date.now() - timestamp;
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(
    new Date(timestamp)
  );
}

export function debounce<T extends (...args: never[]) => void>(fn: T, delay = 250) {
  let handle: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(handle);
    handle = setTimeout(() => fn(...args), delay);
  };
}

export function downloadFile(filename: string, contents: string, type = "application/json") {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Could not read that file."));
    reader.readAsText(file);
  });
}

export interface ImportedBookmarks {
  bookmarks: Omit<Bookmark, "id" | "order">[];
  folders: BookmarkFolder[];
  quickLinks?: { title: string; url: string }[];
}

/** Imports NebulaTab JSON backups or bookmarks exported from any browser (HTML). */
export function parseBookmarkImport(raw: string): ImportedBookmarks {
  const text = raw.trim();
  if (!text) throw new Error("The selected file is empty.");

  if (text.startsWith("{") || text.startsWith("[")) {
    const data = JSON.parse(text) as unknown;
    const root = Array.isArray(data) ? { bookmarks: data } : (data as Record<string, unknown>);
    const source =
      (root.bookmarks as unknown[]) ??
      ((root.data as Record<string, unknown> | undefined)?.bookmarks as unknown[]) ??
      [];
    if (!Array.isArray(source)) throw new Error("No bookmark list was found in this file.");
    const folders: BookmarkFolder[] = Array.isArray(root.folders)
      ? (root.folders as BookmarkFolder[]).filter((f) => f && f.id && f.name)
      : [];
    const bookmarks = source
      .map((entry) => {
        const item = entry as Record<string, unknown>;
        const url = normalizeUrl(String(item.url ?? ""));
        if (!url) return null;
        return {
          title: String(item.title ?? hostOf(url)).slice(0, 120),
          url,
          folderId: String(item.folderId ?? "unfiled"),
          icon: item.icon ? String(item.icon) : undefined,
          createdAt: Number(item.createdAt) || Date.now(),
        };
      })
      .filter(Boolean) as Omit<Bookmark, "id" | "order">[];
    const quickLinks = Array.isArray(root.quickLinks)
      ? (root.quickLinks as Record<string, unknown>[])
          .map((item) => {
            const url = normalizeUrl(String(item.url ?? ""));
            return url ? { title: String(item.title ?? hostOf(url)), url } : null;
          })
          .filter(Boolean) as { title: string; url: string }[]
      : undefined;
    if (!bookmarks.length) throw new Error("None of the bookmarks had a valid web address.");
    return { bookmarks, folders, quickLinks };
  }

  if (text.toLowerCase().includes("<a ")) {
    const doc = new DOMParser().parseFromString(text, "text/html");
    const anchors = Array.from(doc.querySelectorAll("a[href]"));
    const bookmarks = anchors
      .map((anchor) => {
        const url = normalizeUrl(anchor.getAttribute("href") ?? "");
        if (!url) return null;
        return {
          title: (anchor.textContent || hostOf(url)).trim().slice(0, 120),
          url,
          folderId: "unfiled",
          createdAt: Date.now(),
        };
      })
      .filter(Boolean) as Omit<Bookmark, "id" | "order">[];
    if (!bookmarks.length) throw new Error("No links were found in this bookmarks file.");
    return { bookmarks, folders: [] };
  }

  throw new Error("Unsupported file. Use a NebulaTab JSON export or a browser bookmarks HTML file.");
}

/** Reads and downscales an uploaded image, returning a data URL ready for IndexedDB. */
export function compressImage(file: File, maxDimension = 2400, quality = 0.84): Promise<string> {
  return new Promise((resolve, reject) => {
    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      reject(new Error("Please choose a JPG, PNG or WebP image."));
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      reject(new Error("That image is larger than 20 MB. Try a smaller file."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("We could not read that image."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("That image could not be decoded."));
      image.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Your browser could not process this image."));
          return;
        }
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        try {
          resolve(canvas.toDataURL("image/jpeg", quality));
        } catch {
          reject(new Error("That image could not be processed."));
        }
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function validateImageLoad(url: string, timeout = 9000): Promise<boolean> {
  return new Promise((resolve) => {
    const image = new Image();
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      image.onload = null;
      image.onerror = null;
      resolve(ok);
    };
    image.onload = () => finish(true);
    image.onerror = () => finish(false);
    window.setTimeout(() => finish(false), timeout);
    image.src = url;
  });
}

export function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

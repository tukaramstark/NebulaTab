import { describe, expect, it } from "vitest";
import {
  detectDirectUrl,
  DEVELOPER,
  formatClock,
  greetingFor,
  hostOf,
  initials,
  isValidImageUrl,
  normalizeUrl,
  parseBookmarkImport,
  pluralize,
  regionOfCity,
  shortCityName,
  todayKey,
} from "@/lib/utils";
import { createDefaultData, SEARCH_ENGINES } from "@/lib/defaults";
import { mergeBackup, mergeSettings } from "@/lib/storage";

describe("URL normalization", () => {
  it("adds https to bare domains", () => {
    expect(normalizeUrl("linear.app")).toBe("https://linear.app/");
  });

  it("keeps valid http and https URLs", () => {
    expect(normalizeUrl("https://react.dev/reference")).toBe("https://react.dev/reference");
    expect(normalizeUrl("http://localhost:5173")).toBe("http://localhost:5173/");
  });

  it("rejects unsafe protocols and nonsense", () => {
    expect(normalizeUrl("javascript:alert(1)")).toBeNull();
    expect(normalizeUrl("file:///etc/passwd")).toBeNull();
    expect(normalizeUrl("")).toBeNull();
    expect(normalizeUrl("not a url")).toBeNull();
  });

  it("validates wallpaper image URLs with the same rules", () => {
    expect(isValidImageUrl("https://images.pexels.com/photos/1/a.jpeg")).toContain("images.pexels.com");
    expect(isValidImageUrl("data:image/png;base64,xx")).toBeNull();
  });

  it("detects direct URLs vs natural search queries", () => {
    expect(detectDirectUrl("github.com/vercel/next.js")).toBe("https://github.com/vercel/next.js");
    expect(detectDirectUrl("https://react.dev")).toBe("https://react.dev/");
    expect(detectDirectUrl("best coffee shops near me")).toBeNull();
    expect(detectDirectUrl("figma")).toBeNull();
  });
});

describe("formatting helpers", () => {
  it("greets by time of day", () => {
    expect(greetingFor(new Date("2026-01-01T07:00:00"))).toBe("Good morning");
    expect(greetingFor(new Date("2026-01-01T14:00:00"))).toBe("Good afternoon");
    expect(greetingFor(new Date("2026-01-01T19:00:00"))).toBe("Good evening");
  });

  it("formats a 12 and 24 hour clock", () => {
    const date = new Date("2026-01-01T14:05:00");
    expect(formatClock(date, false, false)).toMatch(/02:05/);
    expect(formatClock(date, true, false)).toMatch(/14:05/);
  });

  it("extracts hosts, city segments, and honorific-aware initials", () => {
    expect(hostOf("https://www.notion.so/workspace")).toBe("notion.so");
    expect(initials("Nebula Tab")).toBe("NT");
    expect(initials("Mr. AP")).toBe("AP");
    expect(initials("Ashutosh Palhare")).toBe("AP");
    expect(shortCityName("Chhatrapati Sambhajinagar, Maharashtra, India")).toBe(
      "Chhatrapati Sambhajinagar"
    );
    expect(regionOfCity("Chhatrapati Sambhajinagar, Maharashtra, India")).toBe(
      "Maharashtra, India"
    );
    expect(DEVELOPER.name).toBe("Ashutosh Palhare");
    expect(DEVELOPER.github).toBe("https://github.com/ashutoshpalhare");
    expect(pluralize(1, "note")).toBe("1 note");
    expect(pluralize(3, "note")).toBe("3 notes");
  });

  it("builds a stable local day key", () => {
    expect(todayKey(new Date(2026, 0, 9))).toBe("2026-01-09");
  });
});

describe("bookmark import", () => {
  it("imports NebulaTab JSON and normalizes links", () => {
    const result = parseBookmarkImport(
      JSON.stringify({
        folders: [{ id: "f1", name: "Work" }],
        bookmarks: [
          { title: "Linear", url: "linear.app", folderId: "f1" },
          { title: "Bad", url: "javascript:void(0)" },
        ],
        quickLinks: [{ title: "Docs", url: "react.dev" }],
      })
    );
    expect(result.bookmarks).toHaveLength(1);
    expect(result.bookmarks[0].url).toBe("https://linear.app/");
    expect(result.quickLinks?.[0].url).toBe("https://react.dev/");
  });

  it("throws a friendly error for unsupported input", () => {
    expect(() => parseBookmarkImport("just some words")).toThrow(/Unsupported file/);
    expect(() => parseBookmarkImport("")).toThrow(/empty/);
  });
});

describe("defaults and migrations", () => {
  it("seeds defaults for Mr. AP, Chhatrapati Sambhajinagar, and collapsed sidebar", () => {
    const data = createDefaultData();
    expect(data.settings.userName).toBe("Mr. AP");
    expect(data.settings.weather.city).toBe("Chhatrapati Sambhajinagar, Maharashtra, India");
    expect(data.settings.sidebarCollapsed).toBe(true);
    expect(data.desktopTiles.length).toBe(8);
    expect(data.bookmarks.length).toBeGreaterThan(5);
    expect(data.aiTools.length).toBeGreaterThan(10);
    expect(data.settings.wallpaper.current.url).toMatch(/^(https:|\.\/images\/)/);
    expect(Object.values(data.settings.widgets).every(Boolean)).toBe(true);
  });

  it("sanitizes corrupted or partial settings", () => {
    const settings = mergeSettings({ theme: "neon", accent: "not-a-color", wallpaper: { blur: 400 } });
    expect(settings.theme).toBe("dark");
    expect(settings.accent).toBe("#5b7cfa");
    expect(settings.sidebarCollapsed).toBe(true);
    expect(settings.wallpaper.blur).toBe(24);
    expect(settings.wallpaper.current.url).toMatch(/^(https:|\.\/images\/)/);
  });

  it("merges a partial backup without dropping defaults", () => {
    const merged = mergeBackup({ settings: { theme: "light" }, notes: [] });
    expect(merged.settings.theme).toBe("light");
    expect(merged.aiTools.length).toBeGreaterThan(10);
    expect(merged.notes).toHaveLength(0);
  });

  it("rejects files that are not backups", () => {
    expect(() => mergeBackup({ hello: "world" })).toThrow(/recognizable/);
  });
});

describe("search engines", () => {
  it("encodes safe query URLs", () => {
    const google = SEARCH_ENGINES.find((engine) => engine.id === "google")!;
    expect(google.searchUrl("hello world")).toBe("https://www.google.com/search?q=hello%20world");
  });
});

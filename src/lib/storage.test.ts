// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { loadData, migrateLegacyData, STORAGE_KEYS } from "@/lib/storage";

describe("legacy NebulaTab migration", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("imports bare arrays written by earlier versions", () => {
    localStorage.setItem(
      "nebula.links",
      JSON.stringify([{ title: "Legacy Link", url: "legacy.example.com" }])
    );
    localStorage.setItem(
      "nebula.todos",
      JSON.stringify([{ text: "Legacy task", done: true, priority: "high" }])
    );
    localStorage.setItem(
      "nebula.bookmarks",
      JSON.stringify([{ name: "Legacy Bookmark", href: "https://example.org" }])
    );
    const migrated = migrateLegacyData();
    expect(migrated.quickLinks?.[0]).toMatchObject({
      title: "Legacy Link",
      url: "https://legacy.example.com/",
    });
    expect(migrated.tasks?.[0]).toMatchObject({ title: "Legacy task", done: true, priority: "high" });
    expect(migrated.bookmarks?.[0]).toMatchObject({ title: "Legacy Bookmark", folderId: "unfiled" });
    expect(localStorage.getItem("nebula.migrated.v3")).toBeTruthy();
  });

  it("imports object-shaped legacy settings and links", () => {
    localStorage.setItem(
      "nebula.config",
      JSON.stringify({ theme: "light", userName: "Sam", accent: "#38bdf8" })
    );
    localStorage.setItem(
      "nebula.quickLinks",
      JSON.stringify([{ title: "Docs", url: "react.dev" }])
    );
    const migrated = migrateLegacyData();
    expect(migrated.settings?.theme).toBe("light");
    expect(migrated.settings?.userName).toBe("Sam");
    expect(migrated.settings?.accent).toBe("#38bdf8");
    expect(migrated.quickLinks?.[0].url).toBe("https://react.dev/");
  });

  it("does not overwrite v3 data or re-run migration", () => {
    localStorage.setItem(
      STORAGE_KEYS.quickLinks,
      JSON.stringify([{ id: "new", title: "Existing", url: "https://existing.dev" }])
    );
    localStorage.setItem("nebula.links", JSON.stringify([{ title: "Old", url: "old.dev" }]));
    const first = loadData();
    const second = loadData();
    expect(first.quickLinks[0].title).toBe("Existing");
    expect(second.quickLinks[0].title).toBe("Existing");
    // Legacy keys are preserved, never deleted
    expect(localStorage.getItem("nebula.links")).toContain("Old");
  });

  it("recovers from corrupted legacy JSON without throwing", () => {
    localStorage.setItem("nebula.links", "{not-json");
    expect(() => loadData()).not.toThrow();
  });

  it("upgrades previous placeholder defaults while preserving customized values", () => {
    localStorage.setItem(
      STORAGE_KEYS.settings,
      JSON.stringify({
        userName: "Alex",
        sidebarCollapsed: false,
        weather: { city: "Bengaluru", latitude: 12.97, longitude: 77.59, unit: "c" },
      })
    );
    const upgraded = loadData();
    expect(upgraded.settings.userName).toBe("Mr. AP");
    expect(upgraded.settings.weather.city).toBe("Chhatrapati Sambhajinagar, Maharashtra, India");
    expect(upgraded.settings.sidebarCollapsed).toBe(true);

    localStorage.clear();
    localStorage.setItem(
      STORAGE_KEYS.settings,
      JSON.stringify({
        userName: "Custom User",
        weather: { city: "Tokyo, Japan", latitude: 35.67, longitude: 139.65, unit: "c" },
      })
    );
    const preserved = loadData();
    expect(preserved.settings.userName).toBe("Custom User");
    expect(preserved.settings.weather.city).toBe("Tokyo, Japan");
  });
});

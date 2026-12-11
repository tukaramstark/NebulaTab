// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import App from "@/App";

let container: HTMLDivElement;
let root: Root;

async function flush(ms = 40) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  Object.defineProperty(window, "innerWidth", { writable: true, value: 1440 });
  Object.defineProperty(window, "innerHeight", { writable: true, value: 900 });
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }),
  });
  window.scrollTo = vi.fn();
  globalThis.fetch = vi
    .fn()
    .mockRejectedValue(new Error("offline test environment")) as unknown as typeof fetch;
});

beforeEach(async () => {
  localStorage.clear();
  container = document.createElement("div");
  document.body.appendChild(container);
  await act(async () => {
    root = createRoot(container);
    root.render(<App />);
  });
  await flush(80);
});

afterEach(async () => {
  await act(async () => {
    root.unmount();
  });
  container.remove();
  vi.clearAllTimers();
});

describe("NebulaTab redesigned application", () => {
  it("renders HiTab dashboard with Mr. AP, Chhatrapati Sambhajinagar, and collapsed Manganum sidebar", () => {
    const text = container.textContent ?? "";
    expect(text).toContain("Mr. AP");
    expect(text).toContain("Chhatrapati Sambhajinagar");
    expect(text).toContain("Today’s focus");
    expect(container.querySelector('section[aria-label="Quick links"]')).toBeTruthy();
    expect(container.querySelector('input[aria-label="Search Google"]')).toBeTruthy();
    const sidebar = container.querySelector('[data-testid="manganum-sidebar"]');
    expect(sidebar?.getAttribute("data-collapsed")).toBe("true");
  });

  it("opens and toggles the Manganum Bookmarks panel", async () => {
    const btn = container.querySelector<HTMLButtonElement>('aside button[aria-label="Bookmarks"]');
    expect(btn).toBeTruthy();
    await act(async () => {
      btn!.click();
    });
    await flush(250);
    expect(container.querySelector('[data-testid="manganum-panel"]')).toBeTruthy();
    expect(container.textContent).toContain("Collections");
    expect(container.textContent).toContain("Add bookmark");

    await act(async () => {
      btn!.click();
    });
    await flush(320);
    expect(container.querySelector('[data-testid="manganum-panel"]')).toBeNull();
  });

  it("shows developer information for Ashutosh Palhare in the Profile & About panel", async () => {
    const aboutBtn = container.querySelector<HTMLButtonElement>(
      'aside button[aria-label="Profile and developer info"]'
    );
    expect(aboutBtn).toBeTruthy();
    await act(async () => {
      aboutBtn!.click();
    });
    await flush(220);
    expect(container.textContent).toContain("Ashutosh Palhare");
    expect(container.textContent).toContain("https://github.com/ashutoshpalhare");
    expect(container.textContent).toContain("Mr. AP");
  });

  it("enters minimal Focus Mode showing only clock, date and wallpaper, then exits on Escape", async () => {
    const focusBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Enter focus mode"]'
    );
    expect(focusBtn).toBeTruthy();
    await act(async () => {
      focusBtn!.click();
    });
    await flush(120);
    expect(container.querySelector('[data-testid="focus-wallpaper"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="focus-clock"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="focus-date"]')).toBeTruthy();
    expect(container.querySelectorAll("button, a, nav, aside, header").length).toBe(0);

    await act(async () => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    await flush(500);
    expect(container.querySelector('[data-testid="focus-clock"]')).toBeNull();
    expect(container.querySelector('[data-testid="manganum-sidebar"]')).toBeTruthy();
  });

  it("opens the command palette with Ctrl+K", async () => {
    await act(async () => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true }));
    });
    await flush();
    const input = container.ownerDocument.querySelector<HTMLInputElement>(
      'input[aria-label="Command palette search"]'
    );
    expect(input).toBeTruthy();
  });

  it("opens the settings drawer with developer credits", async () => {
    const openButton = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Open settings"]'
    );
    expect(openButton).toBeTruthy();
    await act(async () => {
      openButton!.click();
    });
    await flush(120);
    const body = container.ownerDocument.body.textContent ?? "";
    expect(body).toContain("Preferences");
    expect(body).toContain("Ashutosh Palhare");
  });
});

# NebulaTab 3.0

A serene, wallpaper-first **Chrome Extension New Tab** experience combining a **HiTab-inspired modular dashboard** with a **Manganum-inspired compact vertical app sidebar** — built to be **100% static and local-first** with zero sign-in, accounts, cloud sync, subscriptions, or backend servers.

Built with **React 19 + TypeScript + Vite + Tailwind CSS 4 + Framer Motion + Lucide**, targeting **Chrome Extension Manifest V3**.

---

## Highlights

- **HiTab-Inspired Fixed-Viewport Dashboard (`100vh`, zero page scrolling)**
  - Luminous full-bleed wallpaper presentation featuring built-in **Alpine Serenity**, **Nebula Horizon**, and **Dawn Sanctuary** backdrops plus a curated photography gallery.
  - Centered sculptural clock, live date, and inline-editable personalized greeting (default profile: **Mr. AP**).
  - Floating frosted search capsule with 7 search engines, direct-URL navigation, and keyboard-navigable local autocomplete (`↑` / `↓` / `Enter` / `Esc`).
  - Switchable spaces: **Home** (asymmetric 4×2 modular grid pairing a translucent horizontal weather hero card, 8 customizable floating desktop squircle tiles, mini Pomodoro dial, tabbed `Tasks / Plan / Habits / Goals` card, and paged quick note card), **Apps** (Google Apps, AI Tools, Social, Games, Home Tiles, Recent), and **Board** (3-column productivity canvas).
  - Floating translucent bottom **Dock** with pinned website shortcuts, proximity magnification, centered gliding tooltips, inline edit/reorder mode, and one-click Bookmarks, AI Studio, Wallpapers, and Focus Mode actions.
  - Inline **Customize** menu for canvas width (`Balanced`, `Centered`, `Wide`), **Zen view**, and widget visibility.

- **Manganum-Inspired Vertical App Sidebar**
  - **Collapsed by default** to a slim floating vertical launcher rail (`58px`) so the wallpaper stays edge-to-edge.
  - Smoothly expands to a labeled rail (`196px`) and remembers the user's preference across browser restarts.
  - Clicking any app icon (`Tasks`, `Notes`, `Planner` with live day-of-month badge, `Habits & Goals`, `Pomodoro Timer`, `Bookmarks`, `AI Studio`, `Wallpapers`, `Apps Hub`, or the `Mr. AP` profile/developer icon) slides out a frosted floating panel beside the rail with **Pin**, **Expand/Restore width**, internal scrolling, and `Escape` / click-outside dismissal.

- **Minimal Focus Mode**
  - Displays **only** the full-screen selected wallpaper, large live digital clock, and current date — hiding the Dock, Sidebar, widgets, cards, and all other UI elements.
  - Press **`Escape`** (or `Ctrl/⌘ + J`) to exit cleanly.

- **Wallpaper System (3 Sources)**
  1. **Unsplash** — Curated category browsing plus live Unsplash API keyword search using your own locally saved access key.
  2. **Custom Upload** — JPG, JPEG, PNG, and WebP (up to 20 MB), scaled cleanly, previewed before applying, and stored offline in **IndexedDB** with delete support.
  3. **Add by URL** — URL validation with live load verification, clock mockup preview, save/apply actions, and clear error feedback.
  - Controls: **Cover / Contain / Center** fit, backdrop blur, overlay tint, favorites, saved library, shuffle on new tab, and interval rotation.

- **Defaults & Local-First Privacy**
  - Default profile name: **Mr. AP** (local display name only, editable inline).
  - Default weather location: **Chhatrapati Sambhajinagar, Maharashtra, India** (live weather via Open-Meteo; changeable anytime).
  - Zero accounts, tracking, or backend servers. Data persists locally in `localStorage`, mirrored to `chrome.storage.local` when installed as an extension, with uploaded wallpaper files in IndexedDB.
  - Preserves legacy `nebula.*` keys via one-time migration and includes full JSON backup export/restore plus browser bookmarks HTML/JSON import.

---

## Developer

- **Developer:** Ashutosh Palhare
- **GitHub:** <https://github.com/ashutoshpalhare>

---

## Development & Build

```bash
# Install dependencies
npm install

# Run local dev server
npm run dev

# Typecheck and run test suite (Vitest)
npx tsc --noEmit
npx vitest run

# Build standalone web bundle (dist/)
npm run build

# Build CSP-safe unpacked Chrome Extension (dist-extension/)
npx vite build --config vite.extension.config.ts
```

### Load in Chrome

1. Run `npx vite build --config vite.extension.config.ts`.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select `dist-extension`.
4. Open a new tab to launch **NebulaTab**.

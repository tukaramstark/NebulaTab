import { useEffect, useId, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bookmark,
  CheckSquare,
  Home,
  Image as ImageIcon,
  Settings2,
  Sparkles,
} from "lucide-react";
import type { SidebarPanelId } from "@/types";
import { useApp } from "@/context/AppContext";
import { cn } from "@/utils/cn";

export function BrandMark({ size = 30 }: { size?: number }) {
  const id = useId();
  const coreId = `nb-core-${id}`;
  const orbitId = `nb-orbit-${id}`;
  return (
    <span
      className="brand-gradient relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[10px] shadow-[inset_0_1px_0_rgba(255,255,255,0.48),0_6px_16px_-5px_rgba(91,124,250,0.68)]"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true">
        <defs>
          <radialGradient id={coreId} cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#e0e7ff" />
          </radialGradient>
          <linearGradient id={orbitId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#bae6fd" stopOpacity="0.58" />
          </linearGradient>
        </defs>
        <circle cx="20" cy="20" r="5.4" fill={`url(#${coreId})`} />
        <ellipse
          cx="20"
          cy="20"
          rx="14.5"
          ry="6.6"
          fill="none"
          stroke={`url(#${orbitId})`}
          strokeWidth="1.8"
          transform="rotate(-30 20 20)"
        />
        <circle cx="31.2" cy="13.2" r="2.1" fill="#ffffff" />
      </svg>
    </span>
  );
}

export function useResolvedTheme(): "light" | "dark" {
  const { settings } = useApp();
  const [systemDark, setSystemDark] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
  );
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, []);
  return settings.theme === "system" ? (systemDark ? "dark" : "light") : settings.theme;
}

export function WallpaperBackground() {
  const { settings, wallpaperSrc, previewWallpaper } = useApp();
  const theme = useResolvedTheme();
  const activeWallpaper = previewWallpaper ?? settings.wallpaper.current;
  const src = wallpaperSrc(activeWallpaper);
  const fit = settings.wallpaper.fit;
  const backgroundSize = fit === "cover" ? "cover" : fit === "contain" ? "contain" : "auto";
  const isLight = theme === "light";
  const overlay = settings.wallpaper.overlay;
  const blur = settings.wallpaper.blur;

  return (
    <div
      className={cn(
        "fixed inset-0 -z-10 overflow-hidden transition-colors duration-500",
        isLight ? "bg-[#eef3fb]" : "bg-[#060b18]"
      )}
    >
      <div
        className="absolute inset-0"
        style={{
          background: isLight
            ? "radial-gradient(80% 60% at 20% 10%, #dbeafe 0%, transparent 60%), radial-gradient(70% 60% at 85% 20%, #e0e7ff 0%, transparent 60%), linear-gradient(180deg, #f3f7fd 0%, #e7eef8 100%)"
            : "radial-gradient(70% 55% at 18% 18%, rgba(37, 99, 235, 0.42) 0%, transparent 65%), radial-gradient(65% 50% at 84% 28%, rgba(14, 165, 233, 0.34) 0%, transparent 62%), radial-gradient(50% 40% at 48% 58%, rgba(251, 146, 60, 0.16) 0%, transparent 60%), linear-gradient(180deg, #07122a 0%, #050a16 100%)",
        }}
      />

      <AnimatePresence mode="sync" initial={false}>
        {src && (
          <motion.div
            key={`${activeWallpaper.id}-${src.slice(-24)}`}
            initial={{ opacity: 0, scale: blur ? 1.08 : 1.02 }}
            animate={{ opacity: 1, scale: blur ? 1.06 : 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 will-change-transform"
            style={{
              backgroundImage: `url("${src}")`,
              backgroundSize,
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
              filter: blur ? `blur(${blur}px)` : undefined,
            }}
          />
        )}
      </AnimatePresence>

      {/* Luminous veil — preserves rich wallpaper clarity in HiTab style */}
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          background: isLight
            ? `linear-gradient(180deg, rgba(246,249,254,${Math.min(
                0.86,
                0.38 + overlay / 220
              )}) 0%, rgba(242,247,253,${Math.min(
                0.9,
                0.5 + overlay / 200
              )}) 52%, rgba(236,242,251,0.78) 100%)`
            : `linear-gradient(180deg, rgba(4,9,22,${
                overlay / 200
              }) 0%, rgba(4,9,22,${overlay / 150}) 50%, rgba(4,9,22,${
                Math.min(82, overlay + 20) / 100
              }) 100%)`,
        }}
      />

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: isLight
            ? "radial-gradient(110% 85% at 50% 25%, rgba(255,255,255,0.16) 0%, rgba(220,230,246,0.28) 100%)"
            : "radial-gradient(120% 90% at 50% 34%, transparent 44%, rgba(3,7,18,0.4) 100%)",
        }}
      />

      <div className="grain-overlay pointer-events-none absolute inset-0" />
    </div>
  );
}

export function MobileNav({
  activePanel,
  onSelectPanel,
  onOpenSettings,
}: {
  activePanel: SidebarPanelId;
  onSelectPanel: (panel: SidebarPanelId) => void;
  onOpenSettings: () => void;
}) {
  const items: { id: SidebarPanelId; label: string; icon: typeof Home }[] = [
    { id: null, label: "Home", icon: Home },
    { id: "tasks", label: "Tasks", icon: CheckSquare },
    { id: "bookmarks", label: "Links", icon: Bookmark },
    { id: "ai", label: "AI", icon: Sparkles },
    { id: "wallpapers", label: "Walls", icon: ImageIcon },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="z-30 shrink-0 px-2.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 lg:hidden"
    >
      <div className="dock-surface flex items-center justify-between gap-0.5 rounded-[20px] p-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activePanel === item.id;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onSelectPanel(item.id === null ? null : active ? null : item.id)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-2xl px-1 py-1.5 text-[10px] font-medium transition-colors",
                active
                  ? "text-[var(--accent-ink)]"
                  : "text-[var(--muted)] hover:text-[var(--text)]"
              )}
            >
              {active && (
                <motion.span
                  layoutId="mobile-nav-pill"
                  transition={{ type: "spring", stiffness: 480, damping: 34 }}
                  className="absolute inset-0 rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-bg)]"
                />
              )}
              <Icon
                className="relative z-10 h-[16px] w-[16px] shrink-0"
                strokeWidth={active ? 2.2 : 1.75}
              />
              <span className="relative z-10 w-full truncate text-center leading-tight">
                {item.label}
              </span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={onOpenSettings}
          className="flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-2xl px-1 py-1.5 text-[10px] font-medium text-[var(--muted)] transition-colors hover:text-[var(--text)]"
        >
          <Settings2 className="h-[16px] w-[16px] shrink-0" strokeWidth={1.75} />
          <span className="w-full truncate text-center leading-tight">More</span>
        </button>
      </div>
    </nav>
  );
}

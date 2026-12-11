import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useApp } from "@/context/AppContext";
import { formatClock, formatDate } from "@/lib/utils";

/**
 * Minimal Focus Mode — displays strictly the full-screen selected wallpaper,
 * a large digital clock showing the current time, and the current date.
 * Press Escape (or Ctrl/Cmd + J, or double-click/tap on touch screens) to exit.
 */
export function FocusOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { settings, wallpaperSrc } = useApp();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!open) return;
    setNow(new Date());
    const tick = window.setInterval(() => setNow(new Date()), 500);
    return () => window.clearInterval(tick);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const src = wallpaperSrc(settings.wallpaper.current);
  const formattedClock = formatClock(now, settings.clock24h, settings.showSeconds);
  const clockDigits = formattedClock.replace(/\s?(AM|PM)/i, "");
  const meridiem = !settings.clock24h ? (now.getHours() >= 12 ? "PM" : "AM") : null;
  const dateLabel = formatDate(now);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="minimal-focus-mode"
          role="dialog"
          aria-modal="true"
          aria-label="Focus mode"
          onDoubleClick={onClose}
          initial={{ opacity: 0.96 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[100] flex h-dvh w-screen select-none items-center justify-center overflow-hidden bg-[#050812]"
        >
          {/* Full-screen selected wallpaper */}
          <div
            data-testid="focus-wallpaper"
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{
              backgroundImage: src
                ? `url("${src}")`
                : "radial-gradient(75% 60% at 20% 20%, rgba(109,40,217,0.45), transparent 65%), radial-gradient(65% 50% at 85% 25%, rgba(14,165,233,0.35), transparent 60%), linear-gradient(180deg, #090e24 0%, #060a16 100%)",
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          />

          {/* Subtle optical scrim for effortless clock readability across both bright and dark wallpapers */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(65% 50% at 50% 48%, rgba(4, 8, 20, 0.34) 0%, rgba(4, 8, 20, 0.14) 58%, rgba(4, 8, 20, 0.32) 100%)",
            }}
          />

          {/* Only the current digital clock and current date */}
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.99, transition: { duration: 0.18 } }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 mb-10 flex flex-col items-center px-6 text-center"
          >
            <time
              data-testid="focus-clock"
              dateTime={now.toISOString()}
              className="clock-display font-light text-white"
              style={{
                fontSize: settings.showSeconds
                  ? "clamp(3.6rem, 11.5vw, 8.75rem)"
                  : "clamp(4.8rem, 14.5vw, 11rem)",
                textShadow:
                  "0 10px 44px rgba(3, 7, 20, 0.52), 0 2px 10px rgba(3, 7, 20, 0.35)",
              }}
            >
              {clockDigits}
              {meridiem && (
                <span
                  className="ml-3 align-baseline font-sans font-medium tracking-wider text-white/75"
                  style={{ fontSize: "clamp(1.1rem, 2.2vw, 1.9rem)" }}
                >
                  {meridiem}
                </span>
              )}
            </time>
            <p
              data-testid="focus-date"
              className="mt-4 font-display font-normal tracking-[0.06em] text-white/90"
              style={{
                fontSize: "clamp(1rem, 1.7vw, 1.45rem)",
                textShadow:
                  "0 4px 22px rgba(3, 7, 20, 0.55), 0 1px 4px rgba(3, 7, 20, 0.38)",
              }}
            >
              {dateLabel}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

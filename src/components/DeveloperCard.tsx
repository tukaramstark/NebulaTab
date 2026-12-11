import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Code2,
  Globe,
  MapPin,
  Pencil,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { DEVELOPER, initials } from "@/lib/utils";
import { DEFAULT_PROFILE_NAME } from "@/lib/defaults";

export function DeveloperCard({ showProfileEditor = true }: { showProfileEditor?: boolean }) {
  const { settings, updateSettings, toast } = useApp();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(settings.userName);

  useEffect(() => {
    setDraft(settings.userName);
  }, [settings.userName]);

  const commit = () => {
    const cleaned = draft.trim().slice(0, 32) || DEFAULT_PROFILE_NAME;
    updateSettings({ userName: cleaned });
    setEditing(false);
    toast(`Profile name updated to ${cleaned}`);
  };

  return (
    <div className="space-y-3">
      {showProfileEditor && (
        <div className="card-flat p-3.5">
          <div className="flex items-center gap-3">
            <span
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-display text-sm font-bold text-white shadow-md"
              style={{
                background:
                  "linear-gradient(135deg, color-mix(in srgb, var(--accent) 82%, #fff), var(--accent))",
              }}
            >
              {initials(settings.userName || DEFAULT_PROFILE_NAME) || "AP"}
            </span>
            <div className="min-w-0 flex-1">
              {editing ? (
                <div className="flex items-center gap-1.5">
                  <input
                    autoFocus
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commit();
                      if (e.key === "Escape") {
                        setDraft(settings.userName);
                        setEditing(false);
                      }
                    }}
                    maxLength={32}
                    aria-label="Edit profile name"
                    className="h-7.5 min-w-0 flex-1 rounded-lg border border-[var(--accent)] bg-[var(--surface-2)] px-2 text-xs font-semibold text-[var(--text)] outline-none"
                  />
                  <button
                    type="button"
                    onClick={commit}
                    aria-label="Save profile name"
                    className="flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-lg text-white"
                    style={{ background: "var(--accent)" }}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <p className="truncate font-display text-sm font-bold text-[var(--text)]">
                    {settings.userName || DEFAULT_PROFILE_NAME}
                  </p>
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    aria-label="Rename local profile"
                    title="Edit profile name"
                    className="rounded-md p-1 text-[var(--muted)] transition hover:bg-[var(--field-hover)] hover:text-[var(--text)]"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                </div>
              )}
              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[var(--muted)]">
                <ShieldCheck className="h-3 w-3 text-[var(--success-ink)]" />
                Local profile · No sign-in required
              </p>
            </div>
          </div>
          <p className="mt-2.5 flex items-center gap-1.5 truncate border-t border-[var(--border-subtle)] pt-2 text-[11px] text-[var(--muted)]">
            <MapPin className="h-3 w-3 shrink-0 text-[var(--accent-ink)]" />
            <span className="truncate">{settings.weather.city}</span>
          </p>
        </div>
      )}

      {/* Developer Info */}
      <div className="card-flat relative overflow-hidden p-3.5">
        <div
          className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-20 blur-2xl"
          style={{ background: "var(--accent)" }}
        />
        <div className="relative">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.13em] text-[var(--muted)]">
              <Code2 className="h-3 w-3 text-[var(--accent-ink)]" /> Developer
            </span>
            <span className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 font-mono-tabular text-[10px] text-[var(--muted)]">
              NebulaTab 3.0
            </span>
          </div>

          <div className="mt-2.5 flex items-center gap-3">
            <span className="brand-gradient flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-display text-xs font-extrabold text-white shadow-sm">
              AP
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-[13.5px] font-bold text-[var(--text)]">
                {DEVELOPER.name}
              </p>
              <p className="text-[11px] leading-snug text-[var(--soft)]">
                {DEVELOPER.role}
              </p>
              <p className="text-[10px] text-[var(--muted)]">{DEVELOPER.specialty}</p>
            </div>
          </div>

          <p className="mt-2.5 text-[11.5px] leading-relaxed text-[var(--muted)]">
            {DEVELOPER.bio}
          </p>

          <a
            href={DEVELOPER.github}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs font-medium text-[var(--text)] transition hover:border-[var(--accent-border)] hover:bg-[var(--accent-bg)]"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-current" aria-hidden="true">
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M12 2.2a9.8 9.8 0 0 0-3.1 19.1c.5.1.7-.2.7-.5v-1.7c-2.7.6-3.3-1.3-3.3-1.3-.4-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.2-4.5-1.1-4.5-4.9 0-1.1.4-2 1-2.7-.1-.2-.4-1.2.1-2.6 0 0 .8-.3 2.7 1a9.4 9.4 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.4.1 2.6.6.7 1 1.6 1 2.7 0 3.8-2.3 4.7-4.5 4.9.4.3.7.9.7 1.8v2.7c0 .3.2.6.7.5A9.8 9.8 0 0 0 12 2.2Z"
              />
            </svg>
            <span className="min-w-0 flex-1 truncate">{DEVELOPER.github}</span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
          </a>

          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <a
              href={DEVELOPER.portfolio}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--field)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--soft)] transition hover:border-[var(--border-strong)] hover:text-[var(--text)]"
            >
              <Globe className="h-3 w-3" /> Portfolio
              <ArrowUpRight className="h-3 w-3 opacity-60" />
            </a>
            <a
              href={DEVELOPER.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--field)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--soft)] transition hover:border-[var(--border-strong)] hover:text-[var(--text)]"
            >
              LinkedIn
              <ArrowUpRight className="h-3 w-3 opacity-60" />
            </a>
          </div>

          <div className="mt-3 flex flex-wrap gap-1 border-t border-[var(--border-subtle)] pt-2.5">
            {DEVELOPER.stack.map((tech) => (
              <span
                key={tech}
                className="rounded-md bg-[var(--field)] px-1.5 py-0.5 font-mono-tabular text-[9.5px] font-medium text-[var(--muted)]"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Standalone privacy note */}
      <div className="flex items-start gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--field)]/60 p-3 text-[11px] leading-relaxed text-[var(--muted)]">
        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-ink)]" />
        <p>
          100% static &amp; local-first Chrome Extension. No accounts, sign-in, cloud sync,
          tracking, or backend server — your preferences and content stay solely on your device.
        </p>
      </div>
    </div>
  );
}

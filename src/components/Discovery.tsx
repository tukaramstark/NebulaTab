import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Gamepad2,
  Globe,
  History,
  LayoutGrid,
  Pin,
  Sparkles,
  X,
} from "lucide-react";
import type { PageId } from "@/types";
import { useApp } from "@/context/AppContext";
import { DIRECTORY_APPS } from "@/lib/defaults";
import { cn } from "@/utils/cn";
import { hostOf, relativeTime, uid } from "@/lib/utils";
import { EmptyState, IconTile, SectionHeading } from "@/components/ui";

/* --------------------------------- Recents -------------------------------- */
export function RecentsWidget({ limit = 8 }: { limit?: number }) {
  const { data, settings, update, recordVisit, toast } = useApp();
  const recents = data.recents.slice(0, limit);

  const pin = (title: string, url: string) => {
    if (data.quickLinks.some((link) => link.url === url)) {
      toast("Already pinned to Dock", { tone: "info" });
      return;
    }
    update("quickLinks", (prev) => [...prev, { id: uid("ql"), title, url }]);
    toast(`${title} pinned to Dock`);
  };

  return (
    <section className="card flex h-full min-h-0 flex-col" aria-label="Recent apps">
      <SectionHeading
        title="Recent apps"
        subtitle="Pick up where you left off"
        icon={<History className="h-3.5 w-3.5" />}
        action={
          recents.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                update("recents", []);
                toast("Recent history cleared");
              }}
              className="rounded-lg px-2 py-1 text-[11px] font-medium text-[var(--muted)] transition hover:bg-[var(--field)] hover:text-[var(--text)]"
              aria-label="Clear recent apps"
            >
              Clear
            </button>
          ) : null
        }
      />
      <div className="min-h-0 flex-1 overflow-y-auto pr-0.5 thin-scroll">
        {recents.length === 0 ? (
          <EmptyState
            compact
            icon={<History className="h-4 w-4" />}
            title="No recent apps yet"
            description="Links launched from NebulaTab appear here."
          />
        ) : (
          <div className="space-y-1">
            {recents.map((recent) => (
              <div
                key={recent.id}
                className="group flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition hover:bg-[var(--field)]"
              >
                <IconTile title={recent.title} url={recent.url} size={28} />
                <a
                  href={recent.url}
                  target={settings.openInNewTab ? "_blank" : "_self"}
                  rel="noopener noreferrer"
                  onClick={() => recordVisit({ title: recent.title, url: recent.url })}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-xs font-medium text-[var(--text)]">{recent.title}</p>
                  <p className="truncate text-[10px] text-[var(--muted)]">
                    {hostOf(recent.url)} · {relativeTime(recent.visitedAt)}
                  </p>
                </a>
                <button
                  type="button"
                  onClick={() => pin(recent.title, recent.url)}
                  aria-label={`Pin ${recent.title} to quick links`}
                  title="Pin to Dock"
                  className="rounded-md p-1 text-[var(--muted)] opacity-0 transition group-hover:opacity-100 hover:bg-[var(--field-hover)] hover:text-[var(--accent-ink)]"
                >
                  <Pin className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    update("recents", (prev) => prev.filter((entry) => entry.id !== recent.id))
                  }
                  aria-label={`Remove ${recent.title} from recent apps`}
                  className="rounded-md p-1 text-[var(--muted)] opacity-0 transition group-hover:opacity-100 hover:bg-[var(--danger-bg)] hover:text-[var(--danger-ink)]"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ------------------------------- App launcher ------------------------------ */
type AppTab = "google" | "ai" | "games" | "social" | "recent";

export function AppsWidget({
  onNavigate,
  includeRecents = false,
  embedded = false,
}: {
  onNavigate: (page: PageId) => void;
  includeRecents?: boolean;
  embedded?: boolean;
}) {
  const { data, settings, update, recordVisit, toast } = useApp();
  const [tab, setTab] = useState<AppTab>("google");

  const tabs: { id: AppTab; label: string; icon: typeof Globe }[] = [
    { id: "google", label: "Google", icon: Globe },
    { id: "ai", label: "AI", icon: Sparkles },
    { id: "games", label: "Games", icon: Gamepad2 },
    { id: "social", label: "Social", icon: ArrowUpRight },
    ...(includeRecents ? [{ id: "recent" as const, label: "Recent", icon: History }] : []),
  ];

  const activeTab = !includeRecents && tab === "recent" ? "google" : tab;

  const apps =
    activeTab === "ai"
      ? data.aiTools.map((tool) => ({
          id: tool.id,
          title: tool.name,
          url: tool.url,
          gradient: tool.gradient,
        }))
      : activeTab === "recent"
        ? []
        : DIRECTORY_APPS.filter((app) => app.category === activeTab).map((app) => ({
            id: app.id,
            title: app.title,
            url: app.url,
            gradient: undefined,
          }));

  const pinRecent = (title: string, url: string) => {
    if (data.quickLinks.some((link) => link.url === url)) {
      toast("Already pinned to Dock", { tone: "info" });
      return;
    }
    update("quickLinks", (prev) => [...prev, { id: uid("ql"), title, url }]);
    toast(`${title} pinned to Dock`);
  };

  return (
    <section
      className={cn(
        "flex h-full min-h-0 flex-col overflow-hidden",
        !embedded && "card"
      )}
      aria-label="Apps and shortcuts"
    >
      <div className="mb-2.5 flex shrink-0 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--field)] text-[var(--accent-ink)]">
            <LayoutGrid className="h-3.5 w-3.5" />
          </span>
          <h2 className="truncate text-[13px] font-semibold tracking-[-0.008em] text-[var(--text)]">
            Apps & shortcuts
          </h2>
        </div>

        {activeTab === "ai" && (
          <button
            type="button"
            onClick={() => onNavigate("ai")}
            className="shrink-0 rounded-lg px-2 py-0.5 text-[10.5px] font-semibold text-[var(--accent-ink)] transition hover:bg-[var(--accent-bg)]"
          >
            Studio →
          </button>
        )}
        {activeTab === "recent" && data.recents.length > 0 && (
          <button
            type="button"
            onClick={() => {
              update("recents", []);
              toast("Recent history cleared");
            }}
            className="shrink-0 rounded-lg px-2 py-0.5 text-[10.5px] font-medium text-[var(--muted)] transition hover:bg-[var(--field)] hover:text-[var(--text)]"
          >
            Clear
          </button>
        )}
      </div>

      {/* Compact category pill strip */}
      <div className="mb-2 flex shrink-0 items-center gap-0.5 overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--field)] p-0.5 no-scrollbar">
        {tabs.map((entry) => {
          const active = activeTab === entry.id;
          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => setTab(entry.id)}
              className={cn(
                "relative inline-flex h-6 min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-lg px-1.5 text-[9.5px] font-medium transition-colors xl:h-6.5 xl:px-2 xl:text-[10.5px]",
                active ? "text-white" : "text-[var(--soft)] hover:text-[var(--text)]"
              )}
            >
              {active && (
                <motion.span
                  layoutId="apps-hub-tab"
                  transition={{ type: "spring", stiffness: 500, damping: 36 }}
                  className="absolute inset-0 rounded-lg shadow-sm"
                  style={{ background: "var(--accent)" }}
                />
              )}
              <span className="relative z-10">{entry.label}</span>
            </button>
          );
        })}
      </div>

      {/* Internally scrollable app icon grid or recent list */}
      <div className="min-h-0 flex-1 overflow-y-auto pr-0.5 thin-scroll">
        {activeTab === "recent" ? (
          data.recents.length === 0 ? (
            <div className="flex h-full items-center justify-center py-4 text-center text-[11px] text-[var(--muted)]">
              No recent apps yet. Open any link to track it here.
            </div>
          ) : (
            <div className="space-y-1">
              {data.recents.slice(0, 8).map((recent) => (
                <div
                  key={recent.id}
                  className="group flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition hover:bg-[var(--field)]"
                >
                  <IconTile title={recent.title} url={recent.url} size={26} />
                  <a
                    href={recent.url}
                    target={settings.openInNewTab ? "_blank" : "_self"}
                    rel="noopener noreferrer"
                    onClick={() => recordVisit({ title: recent.title, url: recent.url })}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-[11.5px] font-medium text-[var(--text)]">
                      {recent.title}
                    </p>
                    <p className="truncate text-[9.5px] text-[var(--muted)]">
                      {hostOf(recent.url)} · {relativeTime(recent.visitedAt)}
                    </p>
                  </a>
                  <button
                    type="button"
                    onClick={() => pinRecent(recent.title, recent.url)}
                    aria-label={`Pin ${recent.title} to Dock`}
                    title="Pin to Dock"
                    className="rounded-md p-1 text-[var(--muted)] opacity-0 transition group-hover:opacity-100 hover:bg-[var(--field-hover)] hover:text-[var(--accent-ink)]"
                  >
                    <Pin className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      update("recents", (prev) => prev.filter((entry) => entry.id !== recent.id))
                    }
                    aria-label={`Remove ${recent.title} from recent apps`}
                    className="rounded-md p-1 text-[var(--muted)] opacity-0 transition group-hover:opacity-100 hover:bg-[var(--danger-bg)] hover:text-[var(--danger-ink)]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="grid grid-cols-4 gap-1 xl:grid-cols-5 [@media(min-height:820px)]:gap-1.5">
            <AnimatePresence mode="popLayout" initial={false}>
              {apps.map((app) => (
                <motion.a
                  key={`${activeTab}-${app.id}`}
                  href={app.url}
                  target={settings.openInNewTab ? "_blank" : "_self"}
                  rel="noopener noreferrer"
                  title={app.title}
                  layout
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.14 }}
                  onClick={() => recordVisit({ title: app.title, url: app.url })}
                  className="group flex flex-col items-center gap-0.5 rounded-xl border border-transparent px-0.5 py-1 transition hover:border-[var(--border)] hover:bg-[var(--field)] active:scale-95 [@media(min-height:820px)]:gap-1 [@media(min-height:820px)]:px-1 [@media(min-height:820px)]:py-1.5"
                >
                  <IconTile
                    title={app.title}
                    url={app.url}
                    gradientOverride={app.gradient}
                    size={30}
                    className="transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:scale-105"
                  />
                  <span className="w-full truncate text-center text-[10px] font-medium text-[var(--soft)] transition group-hover:text-[var(--text)]">
                    {app.title}
                  </span>
                </motion.a>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </section>
  );
}

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bookmark,
  Check,
  Eye,
  Heart,
  Image as ImageIcon,
  ImagePlus,
  KeyRound,
  Link2,
  Plus,
  Search,
  Shuffle,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { Wallpaper } from "@/types";
import { useApp } from "@/context/AppContext";
import { CURATED_WALLPAPERS, WALLPAPER_CATEGORIES } from "@/lib/defaults";
import { searchUnsplash } from "@/lib/api";
import {
  compressImage,
  isValidImageUrl,
  pluralize,
  uid,
  validateImageLoad,
} from "@/lib/utils";
import { cn } from "@/utils/cn";
import {
  Button,
  EmptyState,
  Field,
  IconButton,
  Modal,
  Segmented,
  Select,
  Slider,
  Spinner,
  Toggle,
} from "@/components/ui";

type SourceTab = "unsplash" | "upload" | "url";

function WallpaperCard({
  wallpaper,
  onPreview,
}: {
  wallpaper: Wallpaper;
  onPreview: (wallpaper: Wallpaper) => void;
}) {
  const {
    settings,
    wallpaperSrc,
    isFavorite,
    toggleFavorite,
    applyWallpaper,
    removeWallpaper,
  } = useApp();
  const src = wallpaperSrc(wallpaper);
  const favorite = isFavorite(wallpaper.id);
  const active = settings.wallpaper.current.id === wallpaper.id;
  const inLibrary = settings.wallpaper.library.some((item) => item.id === wallpaper.id);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={cn(
        "group relative overflow-hidden rounded-2xl border bg-[var(--surface-2)] transition-all duration-200 hover:-translate-y-0.5",
        active
          ? "border-[var(--accent)] ring-1 ring-[var(--accent)]"
          : "border-[var(--border)] hover:border-[var(--border-strong)]"
      )}
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-[#0c1222]">
        {src ? (
          <img
            src={wallpaper.thumb && !wallpaper.thumb.startsWith("idb://") ? wallpaper.thumb : src}
            alt={wallpaper.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <ImageIcon className="h-6 w-6 text-white/40" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/78 via-black/15 to-black/15" />

        {/* Top badges & quick actions */}
        <div className="absolute left-2 top-2">
          {active && (
            <span
              className="inline-flex h-6 items-center gap-1 rounded-full px-2 text-[10px] font-semibold text-white shadow-sm"
              style={{ background: "var(--accent)" }}
            >
              <Check className="h-2.5 w-2.5" strokeWidth={3} /> Active
            </span>
          )}
        </div>

        <div className="absolute right-2 top-2 flex items-center gap-1">
          <button
            type="button"
            onClick={() => toggleFavorite(wallpaper)}
            aria-label={favorite ? "Remove from favorites" : "Add to favorites"}
            className={cn(
              "flex h-6.5 w-6.5 items-center justify-center rounded-full border border-white/20 bg-black/45 backdrop-blur-md transition hover:bg-black/65",
              favorite ? "text-rose-400" : "text-white/90"
            )}
          >
            <Heart className={cn("h-3 w-3", favorite && "fill-current")} />
          </button>
          {inLibrary && (
            <button
              type="button"
              onClick={() => removeWallpaper(wallpaper)}
              aria-label="Remove from library"
              className="flex h-6.5 w-6.5 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white/90 opacity-0 backdrop-blur-md transition group-hover:opacity-100 hover:border-rose-400/50 hover:bg-rose-500/85 hover:text-white"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="absolute inset-x-0 bottom-0 p-3">
          <p className="truncate text-xs font-semibold text-white">{wallpaper.title}</p>
          <p className="truncate text-[10px] text-white/70">
            {wallpaper.photographer ? wallpaper.photographer : "Local upload"}
            {wallpaper.category ? ` · ${wallpaper.category}` : ""}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 p-2">
        <button
          type="button"
          onClick={() => applyWallpaper(wallpaper)}
          className={cn(
            "flex h-7.5 flex-1 items-center justify-center gap-1.5 rounded-xl border text-[11px] font-semibold transition active:scale-[0.98]",
            active
              ? "border-[var(--accent-border)] bg-[var(--accent-bg)] text-[var(--accent-ink)]"
              : "border-[var(--border)] bg-[var(--field)] text-[var(--text)] hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white"
          )}
        >
          {active ? (
            <>
              <Check className="h-3 w-3" strokeWidth={2.6} /> Applied
            </>
          ) : (
            "Apply"
          )}
        </button>
        <button
          type="button"
          onClick={() => onPreview(wallpaper)}
          aria-label="Preview wallpaper"
          title="Live preview"
          className="flex h-7.5 w-8 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--field)] text-[var(--soft)] transition hover:bg-[var(--field-hover)] hover:text-[var(--text)]"
        >
          <Eye className="h-3.5 w-3.5" />
        </button>
      </div>
    </motion.div>
  );
}

export function WallpapersPage({ embedded = false }: { embedded?: boolean }) {
  const {
    settings,
    updateSettings,
    applyWallpaper,
    saveWallpaper,
    removeWallpaper,
    toggleFavorite,
    isFavorite,
    uploadWallpaper,
    shuffleWallpaper,
    setPreviewWallpaper,
    toast,
    wallpaperSrc,
  } = useApp();
  const wall = settings.wallpaper;
  const [tab, setTab] = useState<SourceTab>("unsplash");
  const [collectionFilter, setCollectionFilter] = useState<"all" | "favorites">("all");
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState("All");
  const [preview, setPreview] = useState<Wallpaper | null>(null);
  const [live, setLive] = useState<Wallpaper[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [apiKeyDraft, setApiKeyDraft] = useState(wall.unsplashKey);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [urlError, setUrlError] = useState("");
  const [checkingUrl, setCheckingUrl] = useState(false);
  const [candidate, setCandidate] = useState<Wallpaper | null>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const hasKey = Boolean(wall.unsplashKey.trim());

  const uploads = useMemo(
    () => wall.library.filter((wallpaper) => wallpaper.source === "upload"),
    [wall.library]
  );

  useEffect(() => {
    setApiKeyDraft(wall.unsplashKey);
  }, [wall.unsplashKey]);

  /* Clear transient live background preview on unmount or modal close */
  useEffect(() => {
    setPreviewWallpaper(preview);
    return () => setPreviewWallpaper(null);
  }, [preview, setPreviewWallpaper]);

  useEffect(() => {
    if (!hasKey) {
      setLive([]);
      return;
    }
    let cancelled = false;
    setSearching(true);
    setSearchError("");
    searchUnsplash("", wall.unsplashKey)
      .then(({ wallpapers }) => {
        if (!cancelled) setLive(wallpapers);
      })
      .catch((caught) => {
        if (!cancelled) {
          setSearchError(caught instanceof Error ? caught.message : "Unsplash is unavailable.");
        }
      })
      .finally(() => {
        if (!cancelled) setSearching(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wall.unsplashKey]);

  const curated = useMemo(() => {
    const value = term.trim().toLowerCase();
    return CURATED_WALLPAPERS.filter((wallpaper) => {
      const inCategory = category === "All" || wallpaper.category === category;
      const matches =
        !value ||
        wallpaper.title.toLowerCase().includes(value) ||
        (wallpaper.photographer ?? "").toLowerCase().includes(value) ||
        (wallpaper.category ?? "").toLowerCase().includes(value);
      return inCategory && matches;
    });
  }, [term, category]);

  const gallery =
    collectionFilter === "favorites"
      ? wall.favorites
      : hasKey && live.length
        ? live
        : curated;

  const runSearch = async () => {
    setCollectionFilter("all");
    if (!hasKey) {
      if (term.trim() || category !== "All") {
        toast("Filtering curated set. Add an Unsplash API key for live search.", {
          tone: "info",
        });
      }
      return;
    }
    setSearching(true);
    setSearchError("");
    try {
      const query =
        term.trim() || (category !== "All" ? `${category.toLowerCase()} wallpaper` : "");
      const { wallpapers } = await searchUnsplash(query, wall.unsplashKey);
      setLive(wallpapers);
      if (!wallpapers.length) {
        setSearchError(`No Unsplash wallpapers matched “${query || "editorial"}”.`);
      }
    } catch (caught) {
      setSearchError(caught instanceof Error ? caught.message : "Unsplash search failed.");
    } finally {
      setSearching(false);
    }
  };

  const pickCategory = (nextCategory: string) => {
    setCollectionFilter("all");
    setCategory(nextCategory);
    if (hasKey) {
      setSearching(true);
      setSearchError("");
      searchUnsplash(
        nextCategory === "All" ? "" : `${nextCategory.toLowerCase()} wallpaper`,
        wall.unsplashKey
      )
        .then(({ wallpapers }) => setLive(wallpapers))
        .catch((caught) =>
          setSearchError(caught instanceof Error ? caught.message : "Unsplash search failed.")
        )
        .finally(() => setSearching(false));
    }
  };

  const handleUploads = async (files: FileList | File[]) => {
    const list = Array.from(files).slice(0, 4);
    if (!list.length) return;
    setUploading(true);
    let last: Wallpaper | null = null;
    for (const file of list) {
      try {
        const dataUrl = await compressImage(file);
        last = await uploadWallpaper(
          dataUrl,
          file.name.replace(/\.[^.]+$/, "").slice(0, 60) || "My wallpaper"
        );
      } catch (caught) {
        toast(caught instanceof Error ? caught.message : "That image could not be added.", {
          tone: "error",
        });
      }
    }
    setUploading(false);
    if (last) {
      setPreview(last);
      toast("Uploaded locally. Preview and apply whenever you like.");
    }
  };

  const checkUrl = async () => {
    const normalized = isValidImageUrl(urlInput);
    if (!normalized) {
      setCandidate(null);
      setUrlError("Enter a full image URL, for example https://images.example.com/photo.jpg");
      return;
    }
    setCheckingUrl(true);
    setUrlError("");
    setCandidate(null);
    const loads = await validateImageLoad(normalized);
    setCheckingUrl(false);
    if (!loads) {
      setUrlError(
        "That image could not be loaded. Check the link, or download and upload it instead."
      );
      return;
    }
    setCandidate({
      id: `url-${uid("wall")}`,
      source: "url",
      url: normalized,
      thumb: normalized,
      title: normalized.split("/").pop()?.split("?")[0] || "Linked wallpaper",
      category: "From URL",
      createdAt: Date.now(),
    });
  };

  const saveApiKey = () => {
    updateSettings((prev) => ({
      ...prev,
      wallpaper: { ...prev.wallpaper, unsplashKey: apiKeyDraft.trim() },
    }));
    toast(
      apiKeyDraft.trim() ? "Unsplash key saved — live search ready" : "Unsplash key removed"
    );
  };

  const currentSrc = wallpaperSrc(wall.current);
  const previewSrc = preview ? wallpaperSrc(preview) : "";

  const tabs: { id: SourceTab; label: string; icon: typeof ImageIcon; count?: number }[] = [
    { id: "unsplash", label: "Unsplash", icon: Sparkles },
    { id: "upload", label: "Upload", icon: Upload, count: uploads.length },
    { id: "url", label: "Add by URL", icon: Link2 },
  ];

  return (
    <div
      className={cn(
        "flex h-full min-h-0 w-full flex-col overflow-hidden",
        embedded ? "p-3.5" : "mx-auto max-w-[1380px] px-3 pb-2.5 pt-2 sm:px-4 lg:px-5 lg:pb-3"
      )}
    >
      <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2.5">
        {embedded ? (
          <p className="text-xs text-[var(--muted)]">
            Active: <strong className="font-medium text-[var(--text)]">{wall.current.title}</strong>{" "}
            · {pluralize(wall.library.length, "saved backdrop")}
          </p>
        ) : (
          <div>
            <h1
              className="text-xl font-bold tracking-tight text-[var(--hero-ink)] sm:text-2xl"
              style={{ textShadow: "var(--hero-text-shadow)" }}
            >
              Wallpapers
            </h1>
            <p
              className="mt-0.5 text-xs text-[var(--hero-muted)]"
              style={{ textShadow: "var(--hero-text-shadow)" }}
            >
              Active: {wall.current.title} · {pluralize(wall.library.length, "saved backdrop")}
            </p>
          </div>
        )}
        <div className="flex items-center gap-2">
          <Button variant="glass" size="sm" onClick={shuffleWallpaper}>
            <Shuffle className="h-3.5 w-3.5" /> Shuffle
          </Button>
          <Button variant="primary" size="sm" onClick={() => setTab("upload")}>
            <ImagePlus className="h-3.5 w-3.5" /> Upload image
          </Button>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto thin-scroll lg:grid-cols-[minmax(0,1fr)_308px] lg:overflow-hidden">
        <div className="flex min-h-0 min-w-0 flex-col gap-3 lg:overflow-hidden">
          {/* Source Switcher (exactly 3 sources: Unsplash, Upload, Add by URL) */}
          <div className="glass-pill inline-flex w-full shrink-0 items-center gap-1 rounded-2xl p-1 sm:w-fit">
            {tabs.map((entry) => {
              const Icon = entry.icon;
              const active = tab === entry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setTab(entry.id)}
                  className={cn(
                    "relative inline-flex h-8.5 flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-medium transition-colors sm:flex-none",
                    active ? "text-white" : "text-[var(--soft)] hover:text-[var(--text)]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="wallpaper-source-tab"
                      transition={{ type: "spring", stiffness: 500, damping: 36 }}
                      className="absolute inset-0 rounded-xl shadow-sm"
                      style={{ background: "var(--accent)" }}
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">{entry.label}</span>
                  {entry.count !== undefined && (
                    <span
                      className={cn(
                        "relative z-10 rounded-md px-1.5 py-0.5 font-mono-tabular text-[10px]",
                        active ? "bg-black/20 text-white" : "bg-[var(--field)] text-[var(--muted)]"
                      )}
                    >
                      {entry.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {tab === "unsplash" && (
            <div className="card flex min-h-0 flex-1 flex-col overflow-hidden">
              <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                <div className="flex h-9.5 min-w-0 flex-1 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 transition focus-within:border-[var(--accent)] focus-within:bg-[var(--field-hover)]">
                  <Search className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
                  <input
                    value={term}
                    onChange={(event) => {
                      setTerm(event.target.value);
                      if (collectionFilter !== "all") setCollectionFilter("all");
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") void runSearch();
                    }}
                    placeholder="Search wallpapers — nebula, aurora, mountains, city…"
                    aria-label="Search wallpapers"
                    className="h-full min-w-0 flex-1 bg-transparent text-[13px] text-[var(--text)] outline-none placeholder:text-[var(--muted)]"
                  />
                  {term && (
                    <button
                      type="button"
                      onClick={() => setTerm("")}
                      aria-label="Clear search"
                      className="rounded p-0.5 text-[var(--muted)] hover:text-[var(--text)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <Button variant="primary" size="md" onClick={() => void runSearch()} disabled={searching}>
                  {searching && <Spinner />}
                  {searching ? "Searching" : "Search"}
                </Button>
              </div>

              <div className="mt-3.5 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {WALLPAPER_CATEGORIES.map((entry) => {
                  const active = collectionFilter === "all" && category === entry;
                  return (
                    <button
                      key={entry}
                      type="button"
                      onClick={() => pickCategory(entry)}
                      className={cn(
                        "h-7 shrink-0 rounded-full border px-3 text-[11px] font-medium transition",
                        active
                          ? "border-transparent text-white shadow-sm"
                          : "border-[var(--border)] bg-[var(--field)] text-[var(--soft)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
                      )}
                      style={active ? { background: "var(--accent)" } : undefined}
                    >
                      {entry}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() =>
                    setCollectionFilter((prev) => (prev === "favorites" ? "all" : "favorites"))
                  }
                  className={cn(
                    "inline-flex h-7 shrink-0 items-center gap-1 rounded-full border px-3 text-[11px] font-medium transition",
                    collectionFilter === "favorites"
                      ? "border-rose-400/40 bg-rose-500/15 text-rose-400"
                      : "border-[var(--border)] bg-[var(--field)] text-[var(--soft)] hover:text-[var(--text)]"
                  )}
                >
                  <Heart
                    className={cn("h-3 w-3", collectionFilter === "favorites" && "fill-current")}
                  />
                  Favorites ({wall.favorites.length})
                </button>
                <span className="ml-auto hidden shrink-0 items-center gap-1.5 text-[11px] text-[var(--muted)] md:flex">
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      hasKey ? "bg-emerald-400" : "bg-amber-400"
                    )}
                  />
                  {hasKey ? "Live Unsplash API" : "Curated gallery"}
                </span>
              </div>

              {searchError && (
                <div className="mt-3 flex items-start justify-between gap-3 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3.5 py-2.5 text-xs text-[var(--danger-ink)]">
                  <span>{searchError}</span>
                  <button
                    type="button"
                    onClick={() => setSearchError("")}
                    aria-label="Dismiss"
                    className="shrink-0"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div className="mt-3 min-h-0 flex-1 overflow-y-auto pr-1 thin-scroll">
              {searching ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="skeleton aspect-[16/12] rounded-2xl" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 pb-1 sm:grid-cols-2 xl:grid-cols-3">
                  <AnimatePresence initial={false}>
                    {gallery.map((wallpaper) => (
                      <WallpaperCard
                        key={wallpaper.id}
                        wallpaper={wallpaper}
                        onPreview={setPreview}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              )}

              {gallery.length === 0 && !searching && (
                <div className="mt-2">
                  <EmptyState
                    icon={<ImageIcon className="h-5 w-5" />}
                    title={
                      collectionFilter === "favorites"
                        ? "No favorites yet"
                        : "No wallpapers matched"
                    }
                    description={
                      collectionFilter === "favorites"
                        ? "Tap the heart on any wallpaper to save it for shuffling."
                        : "Try a different keyword or reset the category filter."
                    }
                    action={
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setTerm("");
                          setCategory("All");
                          setCollectionFilter("all");
                        }}
                      >
                        Show all wallpapers
                      </Button>
                    }
                  />
                </div>
              )}
              </div>
            </div>
          )}

          {tab === "upload" && (
            <div className="card min-h-0 flex-1 overflow-y-auto thin-scroll">
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragActive(false);
                  void handleUploads(event.dataTransfer.files);
                }}
                className={cn(
                  "flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-10 text-center transition",
                  dragActive
                    ? "border-[var(--accent)] bg-[var(--accent-bg)]"
                    : "border-[var(--border-strong)] bg-[var(--field)]/40"
                )}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl accent-soft">
                  {uploading ? <Spinner /> : <Upload className="h-5 w-5" />}
                </span>
                <p className="mt-3 text-sm font-semibold text-[var(--text)]">
                  {uploading ? "Optimizing your image…" : "Drop a wallpaper here"}
                </p>
                <p className="mt-1 max-w-[44ch] text-xs leading-relaxed text-[var(--muted)]">
                  Supports JPG, JPEG, PNG and WebP up to 20 MB. Images are scaled cleanly to 2400px
                  and stored privately in IndexedDB on this device.
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  className="mt-4"
                  onClick={() => uploadRef.current?.click()}
                  disabled={uploading}
                >
                  <Plus className="h-3.5 w-3.5" /> Choose from device
                </Button>
                <input
                  ref={uploadRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={(event) => {
                    if (event.target.files) void handleUploads(event.target.files);
                    event.target.value = "";
                  }}
                />
              </div>

              <div className="mt-5 flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                  Your uploads
                </p>
                <span className="font-mono-tabular text-[11px] text-[var(--muted)]">
                  {pluralize(uploads.length, "image")}
                </span>
              </div>
              {uploads.length === 0 ? (
                <div className="mt-2.5">
                  <EmptyState
                    compact
                    icon={<ImagePlus className="h-4 w-4" />}
                    title="No uploaded wallpapers yet"
                    description="Your custom images live here offline and survive browser restarts."
                  />
                </div>
              ) : (
                <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {uploads.map((wallpaper) => (
                    <WallpaperCard
                      key={wallpaper.id}
                      wallpaper={wallpaper}
                      onPreview={setPreview}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "url" && (
            <div className="card min-h-0 flex-1 overflow-y-auto thin-scroll">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl accent-soft">
                  <Link2 className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-[var(--text)]">Add wallpaper by URL</h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--muted)]">
                    Paste any direct image link. NebulaTab verifies it loads properly before you
                    apply or save it.
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-start">
                <Field
                  value={urlInput}
                  onChange={(event) => {
                    setUrlInput(event.target.value);
                    setCandidate(null);
                    setUrlError("");
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") void checkUrl();
                  }}
                  placeholder="https://images.unsplash.com/photo-…"
                  error={urlError}
                  aria-label="Wallpaper image URL"
                  className="min-w-0 flex-1"
                />
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => void checkUrl()}
                  disabled={checkingUrl || !urlInput.trim()}
                >
                  {checkingUrl ? <Spinner /> : <Eye className="h-3.5 w-3.5" />}
                  {checkingUrl ? "Checking" : "Preview"}
                </Button>
              </div>

              {candidate && (
                <div className="mt-4 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--field)]">
                  <div className="relative aspect-[16/9]">
                    <img
                      src={wallpaperSrc(candidate)}
                      alt="URL wallpaper preview"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                    <div className="absolute bottom-3 left-3.5 right-3.5">
                      <p className="truncate text-xs font-semibold text-white">{candidate.title}</p>
                      <p className="truncate text-[10px] text-white/70">{candidate.url}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 p-2.5">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        applyWallpaper(candidate);
                        saveWallpaper(candidate);
                        setPreview(null);
                      }}
                    >
                      <Check className="h-3.5 w-3.5" /> Apply wallpaper
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => saveWallpaper(candidate)}>
                      <Bookmark className="h-3.5 w-3.5" /> Save to library
                    </Button>
                    <IconButton
                      label="Favorite wallpaper"
                      onClick={() => toggleFavorite(candidate)}
                      className={cn(isFavorite(candidate.id) && "text-rose-400")}
                    >
                      <Heart
                        className={cn("h-3.5 w-3.5", isFavorite(candidate.id) && "fill-current")}
                      />
                    </IconButton>
                    <button
                      type="button"
                      onClick={() => {
                        setCandidate(null);
                        setUrlInput("");
                      }}
                      className="ml-auto rounded-lg px-2 py-1 text-[11px] font-medium text-[var(--muted)] hover:bg-[var(--field-hover)] hover:text-[var(--text)]"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right display controls sidebar */}
        <aside className="flex flex-col gap-3 pr-0.5 lg:min-h-0 lg:overflow-y-auto lg:thin-scroll">
          <div className="card p-4">
            <div className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[#0b1020]">
              {currentSrc ? (
                <img
                  src={currentSrc}
                  alt={wall.current.title}
                  className="aspect-[16/10] w-full object-cover"
                  style={{
                    filter: wall.blur ? `blur(${Math.min(8, wall.blur / 2)}px)` : undefined,
                  }}
                />
              ) : (
                <div className="flex aspect-[16/10] items-center justify-center">
                  <ImageIcon className="h-5 w-5 text-white/40" />
                </div>
              )}
              <div
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(180deg, rgba(5,8,20,${wall.overlay / 150}), rgba(5,8,20,0.72))`,
                }}
              />
              <div className="absolute bottom-2.5 left-3 right-3">
                <p className="truncate text-xs font-semibold text-white">{wall.current.title}</p>
                <p className="truncate text-[10px] text-white/65">
                  {wall.current.photographer ?? "Your image"} ·{" "}
                  {wall.current.source === "upload"
                    ? "IndexedDB"
                    : wall.current.url.startsWith("./")
                      ? "Built-in"
                      : "Web backdrop"}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3.5">
              <div>
                <p className="mb-1.5 text-xs font-medium text-[var(--soft)]">Image fit</p>
                <Segmented
                  size="sm"
                  className="w-full"
                  value={wall.fit}
                  onChange={(fit) =>
                    updateSettings((prev) => ({
                      ...prev,
                      wallpaper: { ...prev.wallpaper, fit },
                    }))
                  }
                  options={[
                    { value: "cover", label: "Cover" },
                    { value: "contain", label: "Contain" },
                    { value: "center", label: "Center" },
                  ]}
                />
              </div>

              <Slider
                label="Backdrop blur"
                min={0}
                max={24}
                value={wall.blur}
                suffix="px"
                onChange={(blur) =>
                  updateSettings((prev) => ({
                    ...prev,
                    wallpaper: { ...prev.wallpaper, blur },
                  }))
                }
              />

              <Slider
                label="Atmosphere overlay"
                min={0}
                max={80}
                value={wall.overlay}
                suffix="%"
                onChange={(overlay) =>
                  updateSettings((prev) => ({
                    ...prev,
                    wallpaper: { ...prev.wallpaper, overlay },
                  }))
                }
              />

              <div className="border-t border-[var(--border-subtle)] pt-2">
                <Toggle
                  checked={wall.shuffleOnNewTab}
                  onChange={(shuffleOnNewTab) =>
                    updateSettings((prev) => ({
                      ...prev,
                      wallpaper: { ...prev.wallpaper, shuffleOnNewTab },
                    }))
                  }
                  label="Shuffle on new tab"
                  description="Rotate through your favorites."
                />
                <label className="mt-2 block space-y-1.5">
                  <span className="block text-xs font-medium text-[var(--soft)]">
                    Auto-rotation
                  </span>
                  <Select
                    value={String(wall.rotateMinutes)}
                    onChange={(event) =>
                      updateSettings((prev) => ({
                        ...prev,
                        wallpaper: { ...prev.wallpaper, rotateMinutes: Number(event.target.value) },
                      }))
                    }
                  >
                    <option value="0">Off</option>
                    <option value="15">Every 15 minutes</option>
                    <option value="30">Every 30 minutes</option>
                    <option value="60">Every hour</option>
                  </Select>
                </label>
              </div>
            </div>
          </div>

          {/* Saved library */}
          <div className="card p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                Saved library · {wall.library.length}
              </p>
              <span className="text-[10px] text-[var(--muted)]">
                {wall.favorites.length} liked
              </span>
            </div>
            <div className="space-y-1.5">
              {wall.library.slice(0, 5).map((wallpaper) => {
                const src = wallpaperSrc(wallpaper);
                const isCurrent = wall.current.id === wallpaper.id;
                return (
                  <div
                    key={wallpaper.id}
                    className={cn(
                      "group flex items-center gap-2.5 rounded-xl p-1 transition",
                      isCurrent ? "bg-[var(--accent-bg)]" : "hover:bg-[var(--field)]"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => applyWallpaper(wallpaper)}
                      className="h-8 w-12 shrink-0 overflow-hidden rounded-lg border border-[var(--border)]"
                    >
                      {src ? (
                        <img
                          src={src}
                          alt={wallpaper.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center bg-[var(--field)]">
                          <ImageIcon className="h-3 w-3 text-[var(--muted)]" />
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => applyWallpaper(wallpaper)}
                      className={cn(
                        "min-w-0 flex-1 truncate text-left text-xs font-medium",
                        isCurrent
                          ? "text-[var(--accent-ink)]"
                          : "text-[var(--soft)] hover:text-[var(--text)]"
                      )}
                    >
                      {wallpaper.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeWallpaper(wallpaper)}
                      aria-label={`Remove ${wallpaper.title}`}
                      className="shrink-0 rounded-md p-1 text-[var(--muted)] opacity-0 transition group-hover:opacity-100 hover:bg-[var(--danger-bg)] hover:text-[var(--danger-ink)]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
              {wall.library.length === 0 && (
                <p className="py-2 text-xs text-[var(--muted)]">
                  Saved wallpapers appear here for instant switching.
                </p>
              )}
            </div>
          </div>

          {/* Unsplash API key */}
          <div className="card p-4">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                <KeyRound className="h-3 w-3" /> Unsplash API
              </p>
              {hasKey && (
                <span className="rounded-full bg-[var(--success-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--success-ink)]">
                  Connected
                </span>
              )}
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--muted)]">
              Add your Unsplash access key to search millions of live photos. Stored only on this
              device.
            </p>
            <div className="mt-2.5 flex gap-1.5">
              <input
                type="password"
                value={apiKeyDraft}
                onChange={(event) => setApiKeyDraft(event.target.value)}
                placeholder="Access key"
                aria-label="Unsplash API access key"
                className="h-8.5 min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--field)] px-2.5 text-xs text-[var(--text)] outline-none focus:border-[var(--accent)]"
              />
              <Button size="sm" variant="primary" onClick={saveApiKey}>
                Save
              </Button>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <a
                href="https://unsplash.com/developers"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] font-medium text-[var(--accent-ink)] hover:underline"
              >
                Get a free key →
              </a>
              {hasKey && (
                <button
                  type="button"
                  onClick={() => {
                    setApiKeyDraft("");
                    updateSettings((prev) => ({
                      ...prev,
                      wallpaper: { ...prev.wallpaper, unsplashKey: "" },
                    }));
                    setLive([]);
                    toast("Unsplash key removed");
                  }}
                  className="text-[11px] text-[var(--muted)] hover:text-[var(--danger-ink)]"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Live Preview Modal (with clock mockup overlay) */}
      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={preview?.title ?? "Wallpaper preview"}
        description={
          preview?.photographer
            ? `By ${preview.photographer} · previewing with your active blur and overlay`
            : preview?.source === "upload"
              ? "Local upload · stored privately in IndexedDB"
              : "Web image preview"
        }
        size="xl"
        footer={
          preview && (
            <>
              {preview.photographerUrl && (
                <a
                  href={preview.photographerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mr-auto text-xs text-[var(--muted)] hover:text-[var(--text)]"
                >
                  View original photo ↗
                </a>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => toggleFavorite(preview)}
                className={cn(isFavorite(preview.id) && "text-rose-400")}
              >
                <Heart className={cn("h-3.5 w-3.5", isFavorite(preview.id) && "fill-current")} />
                {isFavorite(preview.id) ? "Favorited" : "Favorite"}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => saveWallpaper(preview)}>
                <Bookmark className="h-3.5 w-3.5" /> Save
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  applyWallpaper(preview);
                  setPreview(null);
                }}
              >
                <Check className="h-3.5 w-3.5" /> Apply wallpaper
              </Button>
            </>
          )
        }
      >
        <div className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[#080c18]">
          {previewSrc ? (
            <img
              src={previewSrc}
              alt={preview?.title ?? "Wallpaper preview"}
              className="aspect-[16/9] max-h-[54vh] w-full"
              style={{
                objectFit:
                  wall.fit === "contain" ? "contain" : wall.fit === "center" ? "none" : "cover",
                filter: wall.blur ? `blur(${wall.blur}px)` : undefined,
              }}
            />
          ) : (
            <div className="flex h-60 items-center justify-center">
              <ImageIcon className="h-6 w-6 text-white/40" />
            </div>
          )}
          <div
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-white"
            style={{ background: `rgba(5,8,20,${wall.overlay / 120})` }}
          >
            <span className="clock-display text-5xl font-light drop-shadow-lg sm:text-6xl">
              09:41
            </span>
            <span className="mt-1.5 text-xs font-medium text-white/80 drop-shadow">
              Good morning, {settings.userName || "Mr. AP"}
            </span>
          </div>
        </div>
        {preview?.source === "upload" && (
          <div className="mt-3 flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--field)] px-3.5 py-2.5">
            <p className="text-xs text-[var(--muted)]">
              Stored locally in IndexedDB — never leaves your device.
            </p>
            <button
              type="button"
              onClick={() => {
                removeWallpaper(preview);
                setPreview(null);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--danger-ink)] hover:opacity-80"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete upload
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}

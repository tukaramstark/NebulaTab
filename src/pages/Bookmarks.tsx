import { useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Bookmark as BookmarkIcon,
  Download,
  Folder,
  FolderPlus,
  GripVertical,
  Inbox,
  LayoutGrid,
  List,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import type { Bookmark, BookmarkFolder } from "@/types";
import { useApp } from "@/context/AppContext";
import { useOpenLink } from "@/hooks/useOpenLink";
import {
  downloadFile,
  hostOf,
  normalizeUrl,
  parseBookmarkImport,
  readFileAsText,
  uid,
} from "@/lib/utils";
import { cn } from "@/utils/cn";
import {
  Button,
  EmptyState,
  Field,
  IconButton,
  IconTile,
  Modal,
  SearchInput,
  Select,
  Toggle,
} from "@/components/ui";

interface BookmarkForm {
  title: string;
  url: string;
  folderId: string;
  icon: string;
  pin: boolean;
}

const emptyForm = (folderId: string): BookmarkForm => ({
  title: "",
  url: "",
  folderId,
  icon: "",
  pin: false,
});

export function BookmarksPage({ embedded = false }: { embedded?: boolean }) {
  const { data, update, toast } = useApp();
  const openLink = useOpenLink();
  const [activeFolder, setActiveFolder] = useState("all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Bookmark | null>(null);
  const [form, setForm] = useState<BookmarkForm>(emptyForm("unfiled"));
  const [error, setError] = useState("");
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [folderEditing, setFolderEditing] = useState<BookmarkFolder | null>(null);
  const [folderName, setFolderName] = useState("");
  const [folderError, setFolderError] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [overFolderId, setOverFolderId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const folderNameFor = (id: string) =>
    data.folders.find((folder) => folder.id === id)?.name ?? "Unfiled";

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    map.set("all", data.bookmarks.length);
    const folderIds = new Set(data.folders.map((folder) => folder.id));
    let unfiled = 0;
    data.bookmarks.forEach((bookmark) => {
      if (!folderIds.has(bookmark.folderId)) {
        unfiled += 1;
        return;
      }
      map.set(bookmark.folderId, (map.get(bookmark.folderId) ?? 0) + 1);
    });
    map.set("unfiled", unfiled);
    return map;
  }, [data.bookmarks, data.folders]);

  const visible = useMemo(() => {
    const folderIds = new Set(data.folders.map((folder) => folder.id));
    const term = query.trim().toLowerCase();
    return [...data.bookmarks]
      .sort((a, b) => a.order - b.order)
      .filter((bookmark) => {
        if (activeFolder === "unfiled" && folderIds.has(bookmark.folderId)) return false;
        if (
          activeFolder !== "all" &&
          activeFolder !== "unfiled" &&
          bookmark.folderId !== activeFolder
        )
          return false;
        if (!term) return true;
        return (
          bookmark.title.toLowerCase().includes(term) ||
          bookmark.url.toLowerCase().includes(term) ||
          folderNameFor(bookmark.folderId).toLowerCase().includes(term)
        );
      });
  }, [data.bookmarks, data.folders, activeFolder, query]);

  const openAdd = () => {
    const folderId =
      activeFolder !== "all" && activeFolder !== "unfiled" ? activeFolder : "unfiled";
    setEditing(null);
    setForm(emptyForm(folderId));
    setError("");
    setFormOpen(true);
  };

  const openEdit = (bookmark: Bookmark) => {
    setEditing(bookmark);
    setForm({
      title: bookmark.title,
      url: bookmark.url,
      folderId: bookmark.folderId,
      icon: bookmark.icon ?? "",
      pin: data.quickLinks.some((link) => link.url === bookmark.url),
    });
    setError("");
    setFormOpen(true);
  };

  const save = () => {
    const title = form.title.trim();
    const url = normalizeUrl(form.url);
    if (!title) {
      setError("Give this bookmark a title.");
      return;
    }
    if (!url) {
      setError("That doesn't look like a valid web address.");
      return;
    }
    const folderId = form.folderId || "unfiled";
    if (editing) {
      update("bookmarks", (prev) =>
        prev.map((bookmark) =>
          bookmark.id === editing.id
            ? {
                ...bookmark,
                title: title.slice(0, 90),
                url,
                folderId,
                icon: form.icon.trim() || undefined,
              }
            : bookmark
        )
      );
      toast("Bookmark updated");
    } else {
      const next: Bookmark = {
        id: uid("bm"),
        title: title.slice(0, 90),
        url,
        folderId,
        icon: form.icon.trim() || undefined,
        order: data.bookmarks.length,
        createdAt: Date.now(),
      };
      update("bookmarks", (prev) => [...prev, next]);
      toast("Bookmark added");
    }
    if (form.pin && !data.quickLinks.some((link) => link.url === url)) {
      update("quickLinks", (prev) => [...prev, { id: uid("ql"), title: title.slice(0, 40), url }]);
    } else if (!form.pin && editing && data.quickLinks.some((link) => link.url === editing.url)) {
      update("quickLinks", (prev) => prev.filter((link) => link.url !== editing.url));
    }
    setFormOpen(false);
  };

  const remove = (bookmark: Bookmark) => {
    update("bookmarks", (prev) => prev.filter((entry) => entry.id !== bookmark.id));
    toast(`${bookmark.title} deleted`, {
      action: {
        label: "Undo",
        run: () => update("bookmarks", (prev) => [...prev, bookmark]),
      },
    });
  };

  const togglePin = (bookmark: Bookmark) => {
    const existing = data.quickLinks.find((link) => link.url === bookmark.url);
    if (existing) {
      update("quickLinks", (prev) => prev.filter((link) => link.url !== bookmark.url));
      toast(`${bookmark.title} unpinned from quick links`);
    } else {
      update("quickLinks", (prev) => [
        ...prev,
        { id: uid("ql"), title: bookmark.title.slice(0, 40), url: bookmark.url },
      ]);
      toast(`${bookmark.title} pinned to quick links`);
    }
  };

  const saveFolder = () => {
    const name = folderName.trim();
    if (!name) {
      setFolderError("Name the folder first.");
      return;
    }
    if (
      data.folders.some(
        (folder) =>
          folder.name.toLowerCase() === name.toLowerCase() && folder.id !== folderEditing?.id
      )
    ) {
      setFolderError("A folder with that name already exists.");
      return;
    }
    if (folderEditing) {
      update("folders", (prev) =>
        prev.map((folder) =>
          folder.id === folderEditing.id ? { ...folder, name: name.slice(0, 40) } : folder
        )
      );
      toast("Folder renamed");
    } else {
      const id = uid("folder");
      update("folders", (prev) => [...prev, { id, name: name.slice(0, 40) }]);
      setActiveFolder(id);
      toast("Folder created");
    }
    setFolderModalOpen(false);
    setFolderEditing(null);
  };

  const deleteFolder = (folder: BookmarkFolder) => {
    const moved = data.bookmarks.filter((bookmark) => bookmark.folderId === folder.id);
    update("folders", (prev) => prev.filter((entry) => entry.id !== folder.id));
    update("bookmarks", (prev) =>
      prev.map((bookmark) =>
        bookmark.folderId === folder.id ? { ...bookmark, folderId: "unfiled" } : bookmark
      )
    );
    if (activeFolder === folder.id) setActiveFolder("all");
    toast(`${folder.name} deleted · ${moved.length} moved to Unfiled`);
  };

  const handleDropOnCard = (target: Bookmark) => {
    setOverId(null);
    if (!dragId || dragId === target.id) {
      setDragId(null);
      return;
    }
    update("bookmarks", (prev) => {
      const list = [...prev].sort((a, b) => a.order - b.order);
      const from = list.findIndex((item) => item.id === dragId);
      const to = list.findIndex((item) => item.id === target.id);
      if (from < 0 || to < 0) return prev;
      const [moved] = list.splice(from, 1);
      list.splice(to, 0, { ...moved, folderId: target.folderId });
      return list.map((bookmark, index) => ({ ...bookmark, order: index }));
    });
    setDragId(null);
  };

  const handleDropOnFolder = (folderId: string) => {
    setOverFolderId(null);
    if (!dragId || folderId === "all") return;
    update("bookmarks", (prev) =>
      prev.map((bm) => (bm.id === dragId ? { ...bm, folderId } : bm))
    );
    toast(`Moved to ${folderId === "unfiled" ? "Unfiled" : folderNameFor(folderId)}`);
    setDragId(null);
  };

  const exportBookmarks = () => {
    downloadFile(
      `nebulatab-bookmarks-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(
        {
          app: "NebulaTab",
          version: 3,
          exportedAt: new Date().toISOString(),
          folders: data.folders,
          bookmarks: data.bookmarks,
          quickLinks: data.quickLinks,
        },
        null,
        2
      )
    );
    toast("Bookmarks exported");
  };

  const importBookmarks = async (file: File) => {
    try {
      const raw = await readFileAsText(file);
      const parsed = parseBookmarkImport(raw);
      const folders = [...data.folders];
      parsed.folders.forEach((folder) => {
        if (!folders.some((entry) => entry.name.toLowerCase() === folder.name.toLowerCase())) {
          folders.push({ id: uid("folder"), name: folder.name });
        }
      });
      const importedFolderName = (id: string) =>
        parsed.folders.find((folder) => folder.id === id)?.name;
      const existingName = (name?: string) =>
        name
          ? folders.find((folder) => folder.name.toLowerCase() === name.toLowerCase())?.id
          : undefined;
      const baseOrder = data.bookmarks.length;
      const added: Bookmark[] = parsed.bookmarks.map((bookmark, index) => ({
        ...bookmark,
        id: uid("bm"),
        folderId:
          existingName(importedFolderName(bookmark.folderId)) ??
          (data.folders.some((folder) => folder.id === bookmark.folderId)
            ? bookmark.folderId
            : "unfiled"),
        order: baseOrder + index,
      }));
      update("folders", folders);
      update("bookmarks", (prev) => [...prev, ...added]);
      if (parsed.quickLinks?.length) {
        update("quickLinks", (prev) => {
          const urls = new Set(prev.map((link) => link.url));
          return [
            ...prev,
            ...parsed.quickLinks!
              .filter((link) => !urls.has(link.url))
              .map((link) => ({ id: uid("ql"), title: link.title.slice(0, 40), url: link.url })),
          ];
        });
      }
      toast(`Imported ${added.length} bookmark${added.length === 1 ? "" : "s"}`);
    } catch (caught) {
      toast(caught instanceof Error ? caught.message : "That file could not be imported.", {
        tone: "error",
      });
    }
  };

  return (
    <div
      className={cn(
        "flex h-full min-h-0 w-full flex-col overflow-hidden",
        embedded ? "p-3.5" : "mx-auto max-w-[1380px] px-3 pb-2.5 pt-2 sm:px-4 lg:px-5 lg:pb-3"
      )}
    >
      {/* Page header */}
      <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2.5">
        {embedded ? (
          <p className="text-xs text-[var(--muted)]">
            {data.bookmarks.length} saved links · {data.folders.length} folders · drag onto folders
            or cards to reorder
          </p>
        ) : (
          <div>
            <h1
              className="text-xl font-bold tracking-tight text-[var(--hero-ink)] sm:text-2xl"
              style={{ textShadow: "var(--hero-text-shadow)" }}
            >
              Bookmarks
            </h1>
            <p
              className="mt-0.5 text-xs text-[var(--hero-muted)]"
              style={{ textShadow: "var(--hero-text-shadow)" }}
            >
              {data.bookmarks.length} saved links · {data.folders.length} folders · drag onto
              folders or cards to organize
            </p>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept=".json,.html,.htm,application/json,text/html"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void importBookmarks(file);
              event.target.value = "";
            }}
          />
          <Button variant="glass" size="sm" onClick={() => fileRef.current?.click()}>
            <Upload className="h-3.5 w-3.5" /> Import
          </Button>
          <Button variant="glass" size="sm" onClick={exportBookmarks}>
            <Download className="h-3.5 w-3.5" /> Export
          </Button>
          <Button variant="primary" size="sm" onClick={openAdd}>
            <Plus className="h-3.5 w-3.5" /> Add bookmark
          </Button>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-hidden lg:grid-cols-[224px_minmax(0,1fr)]">
        {/* Collections sidebar */}
        <aside className="card flex max-h-[168px] flex-col overflow-y-auto p-3 thin-scroll lg:max-h-full lg:self-start">
          <div className="mb-2 flex items-center justify-between px-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              Collections
            </p>
            <button
              type="button"
              onClick={() => {
                setFolderEditing(null);
                setFolderName("");
                setFolderError("");
                setFolderModalOpen(true);
              }}
              aria-label="New folder"
              title="New folder"
              className="rounded-lg p-1 text-[var(--muted)] transition hover:bg-[var(--field)] hover:text-[var(--text)]"
            >
              <FolderPlus className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-0.5">
            {[
              { id: "all", name: "All bookmarks", icon: BookmarkIcon },
              ...data.folders.map((folder) => ({ id: folder.id, name: folder.name, icon: Folder })),
              { id: "unfiled", name: "Unfiled", icon: Inbox },
            ].map(({ id, name, icon: Icon }) => {
              const active = activeFolder === id;
              const isDropTarget = overFolderId === id && id !== "all";
              return (
                <div
                  key={id}
                  className="group/folder relative"
                  onDragOver={(e) => {
                    if (!dragId || id === "all") return;
                    e.preventDefault();
                    setOverFolderId(id);
                  }}
                  onDragLeave={() => setOverFolderId((prev) => (prev === id ? null : prev))}
                  onDrop={() => handleDropOnFolder(id)}
                >
                  <button
                    type="button"
                    onClick={() => setActiveFolder(id)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition",
                      active
                        ? "border-[var(--accent-border)] bg-[var(--accent-bg)] text-[var(--accent-ink)]"
                        : "border-transparent text-[var(--soft)] hover:bg-[var(--field)] hover:text-[var(--text)]",
                      isDropTarget && "border-[var(--accent)] bg-[var(--accent-bg)]"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{name}</span>
                    <span className="rounded-md bg-[var(--field)] px-1.5 py-0.5 font-mono-tabular text-[10px] text-[var(--muted)]">
                      {counts.get(id) ?? 0}
                    </span>
                  </button>
                  {id !== "all" && id !== "unfiled" && (
                    <div className="glass-popover absolute right-1.5 top-1/2 hidden -translate-y-1/2 items-center gap-0.5 rounded-lg p-0.5 group-hover/folder:flex">
                      <button
                        type="button"
                        onClick={() => {
                          const folder = data.folders.find((entry) => entry.id === id);
                          if (!folder) return;
                          setFolderEditing(folder);
                          setFolderName(folder.name);
                          setFolderError("");
                          setFolderModalOpen(true);
                        }}
                        aria-label={`Rename ${name}`}
                        className="rounded p-1 text-[var(--muted)] hover:bg-[var(--field)] hover:text-[var(--text)]"
                      >
                        <Pencil className="h-2.5 w-2.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const folder = data.folders.find((entry) => entry.id === id);
                          if (folder) deleteFolder(folder);
                        }}
                        aria-label={`Delete ${name}`}
                        className="rounded p-1 text-[var(--muted)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-ink)]"
                      >
                        <Trash2 className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              setFolderEditing(null);
              setFolderName("");
              setFolderError("");
              setFolderModalOpen(true);
            }}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--border-strong)] px-2.5 py-2 text-[11px] font-medium text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--text)]"
          >
            <Plus className="h-3.5 w-3.5" /> New folder
          </button>
        </aside>

        {/* Bookmark content */}
        <div className="flex min-h-0 min-w-0 flex-col gap-3 overflow-hidden">
          <div className="card flex shrink-0 items-center gap-2.5 p-2.5">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="Search bookmarks by title, URL, or folder…"
              className="min-w-0 flex-1"
            />
            <span className="hidden shrink-0 px-2 font-mono-tabular text-[11px] text-[var(--muted)] sm:inline">
              {visible.length} shown
            </span>
            <div className="flex shrink-0 items-center rounded-xl border border-[var(--border)] bg-[var(--field)] p-0.5">
              <button
                type="button"
                onClick={() => setView("grid")}
                aria-label="Grid view"
                aria-pressed={view === "grid"}
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-lg transition",
                  view === "grid"
                    ? "bg-[var(--surface-2)] text-[var(--text)] shadow-sm"
                    : "text-[var(--muted)] hover:text-[var(--text)]"
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setView("list")}
                aria-label="List view"
                aria-pressed={view === "list"}
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-lg transition",
                  view === "list"
                    ? "bg-[var(--surface-2)] text-[var(--text)] shadow-sm"
                    : "text-[var(--muted)] hover:text-[var(--text)]"
                )}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto pr-1 thin-scroll">
          {visible.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={<Search className="h-5 w-5" />}
                title={query ? "No bookmarks match that search" : "This collection is empty"}
                description={
                  query
                    ? "Try a different keyword or import a bookmarks file."
                    : "Add your first bookmark or drag an existing one into this folder."
                }
                action={
                  <Button variant="primary" size="sm" onClick={openAdd}>
                    <Plus className="h-3.5 w-3.5" /> Add bookmark
                  </Button>
                }
              />
            </div>
          ) : view === "grid" ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((bookmark) => {
                const pinned = data.quickLinks.some((link) => link.url === bookmark.url);
                return (
                  <div
                    key={bookmark.id}
                    draggable
                    onDragStart={(event) => {
                      setDragId(bookmark.id);
                      event.dataTransfer.setData("text/plain", bookmark.id);
                      event.dataTransfer.effectAllowed = "move";
                    }}
                    onDragEnd={() => {
                      setDragId(null);
                      setOverId(null);
                      setOverFolderId(null);
                    }}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setOverId(bookmark.id);
                    }}
                    onDragLeave={() => setOverId((prev) => (prev === bookmark.id ? null : prev))}
                    onDrop={() => handleDropOnCard(bookmark)}
                    className={cn(
                      "group card relative cursor-grab overflow-hidden p-4 hover:-translate-y-0.5 active:cursor-grabbing",
                      dragId === bookmark.id && "opacity-45",
                      overId === bookmark.id &&
                        dragId !== bookmark.id &&
                        "ring-focus border-[var(--accent)]"
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <IconTile
                        title={bookmark.title}
                        url={bookmark.icon ? undefined : bookmark.url}
                        emoji={bookmark.icon}
                        size={38}
                      />
                      <button
                        type="button"
                        onClick={() => openLink(bookmark.title, bookmark.url)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="flex items-center gap-1 truncate text-[13px] font-semibold text-[var(--text)]">
                          <span className="truncate">{bookmark.title}</span>
                          <ArrowUpRight className="h-3 w-3 shrink-0 text-[var(--muted)] opacity-0 transition group-hover:opacity-100" />
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-[var(--muted)]">
                          {hostOf(bookmark.url)}
                        </p>
                      </button>
                      <GripVertical className="h-3.5 w-3.5 shrink-0 text-[var(--subtle)] opacity-0 transition group-hover:opacity-100" />
                    </div>
                    <div className="mt-3.5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate rounded-md bg-[var(--field)] px-2 py-0.5 text-[10px] font-medium text-[var(--muted)]">
                          {folderNameFor(bookmark.folderId)}
                        </span>
                        {pinned && (
                          <span className="inline-flex items-center gap-0.5 rounded-md bg-[var(--accent-bg)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--accent-ink)]">
                            <Pin className="h-2.5 w-2.5" /> Pinned
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-0.5 opacity-80 transition sm:opacity-0 sm:group-hover:opacity-100">
                        <IconButton
                          label={pinned ? "Unpin from quick links" : "Pin to quick links"}
                          onClick={() => togglePin(bookmark)}
                          className="h-7 w-7"
                        >
                          <Pin className={cn("h-3 w-3", pinned && "text-[var(--accent-ink)]")} />
                        </IconButton>
                        <IconButton
                          label="Edit bookmark"
                          onClick={() => openEdit(bookmark)}
                          className="h-7 w-7"
                        >
                          <Pencil className="h-3 w-3" />
                        </IconButton>
                        <IconButton
                          label="Delete bookmark"
                          onClick={() => remove(bookmark)}
                          className="h-7 w-7 hover:bg-[var(--danger-bg)] hover:text-[var(--danger-ink)]"
                        >
                          <Trash2 className="h-3 w-3" />
                        </IconButton>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="card divide-y divide-[var(--border-subtle)] p-2">
              {visible.map((bookmark) => {
                const pinned = data.quickLinks.some((link) => link.url === bookmark.url);
                return (
                  <div
                    key={bookmark.id}
                    draggable
                    onDragStart={(e) => {
                      setDragId(bookmark.id);
                      e.dataTransfer.setData("text/plain", bookmark.id);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setOverId(bookmark.id);
                    }}
                    onDragEnd={() => {
                      setDragId(null);
                      setOverId(null);
                      setOverFolderId(null);
                    }}
                    onDrop={() => handleDropOnCard(bookmark)}
                    className={cn(
                      "group flex items-center gap-3 rounded-xl px-2.5 py-2 transition hover:bg-[var(--field)]",
                      overId === bookmark.id && dragId !== bookmark.id && "bg-[var(--accent-bg)]"
                    )}
                  >
                    <GripVertical className="h-3.5 w-3.5 shrink-0 cursor-grab text-[var(--subtle)]" />
                    <IconTile
                      title={bookmark.title}
                      url={bookmark.icon ? undefined : bookmark.url}
                      emoji={bookmark.icon}
                      size={30}
                    />
                    <button
                      type="button"
                      onClick={() => openLink(bookmark.title, bookmark.url)}
                      className="flex min-w-0 flex-1 items-baseline gap-2.5 text-left"
                    >
                      <span className="truncate text-[13px] font-medium text-[var(--text)]">
                        {bookmark.title}
                      </span>
                      <span className="hidden truncate text-[11px] text-[var(--muted)] sm:inline">
                        {hostOf(bookmark.url)}
                      </span>
                    </button>
                    <span className="hidden shrink-0 rounded-md bg-[var(--field)] px-2 py-0.5 text-[10px] font-medium text-[var(--muted)] md:inline">
                      {folderNameFor(bookmark.folderId)}
                    </span>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <IconButton
                        label={pinned ? "Unpin from quick links" : "Pin to quick links"}
                        onClick={() => togglePin(bookmark)}
                        className="h-7 w-7"
                      >
                        <Pin className={cn("h-3 w-3", pinned && "text-[var(--accent-ink)]")} />
                      </IconButton>
                      <IconButton
                        label="Edit bookmark"
                        onClick={() => openEdit(bookmark)}
                        className="h-7 w-7"
                      >
                        <Pencil className="h-3 w-3" />
                      </IconButton>
                      <IconButton
                        label="Delete bookmark"
                        onClick={() => remove(bookmark)}
                        className="h-7 w-7 hover:bg-[var(--danger-bg)] hover:text-[var(--danger-ink)]"
                      >
                        <Trash2 className="h-3 w-3" />
                      </IconButton>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          </div>
        </div>
      </div>

      {/* Add / Edit Bookmark Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Edit bookmark" : "Add bookmark"}
        description="Save a link to your private collection. Supports custom emoji icons."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={save}>
              {editing ? "Save changes" : "Add bookmark"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field
            label="Title"
            value={form.title}
            onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
            placeholder="Design system reference"
            maxLength={90}
          />
          <Field
            label="Web address"
            value={form.url}
            onChange={(event) => setForm((prev) => ({ ...prev, url: event.target.value }))}
            placeholder="https://example.com"
            error={error}
            hint="https:// is added automatically for bare domains."
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="block text-xs font-medium text-[var(--soft)]">Folder</span>
              <Select
                value={form.folderId}
                onChange={(event) => setForm((prev) => ({ ...prev, folderId: event.target.value }))}
              >
                {data.folders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.name}
                  </option>
                ))}
                <option value="unfiled">Unfiled</option>
              </Select>
            </label>
            <Field
              label="Custom emoji (optional)"
              value={form.icon}
              onChange={(event) => setForm((prev) => ({ ...prev, icon: event.target.value }))}
              placeholder="✨"
              maxLength={4}
              hint="Replaces the site icon."
            />
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--field)] px-3.5">
            <Toggle
              checked={form.pin}
              onChange={(pin) => setForm((prev) => ({ ...prev, pin }))}
              label="Pin to quick links"
              description="Show directly under the dashboard search bar."
            />
          </div>
        </div>
      </Modal>

      {/* Folder Modal */}
      <Modal
        open={folderModalOpen}
        onClose={() => setFolderModalOpen(false)}
        title={folderEditing ? "Rename folder" : "New folder"}
        size="sm"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setFolderModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={saveFolder}>
              {folderEditing ? "Rename" : "Create folder"}
            </Button>
          </>
        }
      >
        <Field
          label="Folder name"
          value={folderName}
          autoFocus
          onChange={(event) => setFolderName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") saveFolder();
          }}
          placeholder="Research"
          error={folderError}
          maxLength={40}
        />
      </Modal>
    </div>
  );
}

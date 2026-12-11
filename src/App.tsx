import { useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import type { DashboardSpace, SidebarPanelId } from "@/types";
import { AppProvider, useApp } from "@/context/AppContext";
import { MobileNav, WallpaperBackground } from "@/components/Shell";
import { LAUNCHER_ITEMS, ManganumSidebar } from "@/components/ManganumSidebar";
import { HiTabDashboard } from "@/components/HiTabDashboard";
import { CommandPalette } from "@/components/CommandPalette";
import { SettingsDrawer } from "@/components/SettingsDrawer";
import { FocusOverlay } from "@/components/FocusOverlay";
import { ToastViewport } from "@/components/ui";

function NebulaTab() {
  const { settings, updateSettings, toasts, dismissToast } = useApp();
  const [activePanel, setActivePanel] = useState<SidebarPanelId>(() =>
    settings.sidebarPinned ? settings.sidebarPanel : null
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);

  const selectPanel = (next: SidebarPanelId) => {
    setActivePanel(next);
    if (settings.sidebarPinned) {
      updateSettings({ sidebarPanel: next, sidebarPinned: next !== null });
    }
  };

  const selectSpace = (space: DashboardSpace) => {
    updateSettings({ defaultSpace: space });
  };

  const goHome = () => {
    if (settings.sidebarPinned) {
      updateSettings({ sidebarPinned: false, sidebarPanel: null });
    }
    setActivePanel(null);
    updateSettings({ defaultSpace: "home" });
  };

  const enterFocusMode = () => {
    setSettingsOpen(false);
    setPaletteOpen(false);
    setActivePanel(null);
    setFocusOpen(true);
  };

  useEffect(() => {
    if (focusOpen) {
      document.title = "Focus Mode · NebulaTab";
      return;
    }
    if (activePanel === "about") {
      document.title = "About · NebulaTab";
      return;
    }
    const label = LAUNCHER_ITEMS.find((i) => i.id === activePanel)?.label;
    document.title = label ? `${label} · NebulaTab` : "New Tab · NebulaTab";
  }, [activePanel, focusOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const meta = event.metaKey || event.ctrlKey;
      if (meta && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (focusOpen) setFocusOpen(false);
        setPaletteOpen((prev) => !prev);
        return;
      }
      if (meta && event.key.toLowerCase() === "j") {
        event.preventDefault();
        setSettingsOpen(false);
        setPaletteOpen(false);
        setActivePanel(null);
        setFocusOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focusOpen]);

  return (
    <MotionConfig reducedMotion={settings.animations ? "user" : "always"}>
      {!focusOpen && (
        <>
          <WallpaperBackground />
          <div className="relative flex h-dvh w-full overflow-hidden">
            <ManganumSidebar
              activePanel={activePanel}
              onSelectPanel={selectPanel}
              onGoHome={goHome}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenFocusMode={enterFocusMode}
            />

            <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
              <main className="min-h-0 flex-1 overflow-hidden">
                <HiTabDashboard
                  activePanel={activePanel}
                  onOpenPanel={(panel) => selectPanel(panel)}
                  onGoHome={goHome}
                  onOpenSearch={() => setPaletteOpen(true)}
                  onOpenSettings={() => setSettingsOpen(true)}
                  onOpenFocusMode={enterFocusMode}
                />
              </main>
              <MobileNav
                activePanel={activePanel}
                onSelectPanel={selectPanel}
                onOpenSettings={() => setSettingsOpen(true)}
              />
            </div>
          </div>

          <CommandPalette
            open={paletteOpen}
            onClose={() => setPaletteOpen(false)}
            onSelectPanel={selectPanel}
            onSelectSpace={selectSpace}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenFocusMode={enterFocusMode}
          />
          <SettingsDrawer
            open={settingsOpen}
            onClose={() => setSettingsOpen(false)}
            onOpenPanel={(panel) => selectPanel(panel)}
          />
          <ToastViewport toasts={toasts} onDismiss={dismissToast} />
        </>
      )}

      <FocusOverlay open={focusOpen} onClose={() => setFocusOpen(false)} />
    </MotionConfig>
  );
}

export default function App() {
  return (
    <AppProvider>
      <NebulaTab />
    </AppProvider>
  );
}

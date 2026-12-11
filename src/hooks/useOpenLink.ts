import { useCallback } from "react";
import { useApp } from "@/context/AppContext";

export function useOpenLink() {
  const { recordVisit, settings } = useApp();
  return useCallback(
    (title: string, url: string) => {
      const target = url.startsWith("http") ? url : `https://${url}`;
      recordVisit({ title, url: target });
      if (settings.openInNewTab) {
        window.open(target, "_blank", "noopener,noreferrer");
      } else {
        window.location.href = target;
      }
    },
    [recordVisit, settings.openInNewTab]
  );
}

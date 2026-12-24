"use client";

import { Suspense, useEffect } from "react";
import { usePathname } from "next/navigation";
import { applyThemeToDom, readStoredTheme, THEME_EVENT } from "@/lib/theme";

function ThemeRouteSyncInner() {
  const pathname = usePathname();

  useEffect(() => {
    applyThemeToDom(readStoredTheme());
  }, [pathname]);

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key === "lms_theme" || event.key === "lms_admin_theme") {
        applyThemeToDom(readStoredTheme());
      }
    }
    function onThemeChange() {
      applyThemeToDom(readStoredTheme());
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener(THEME_EVENT, onThemeChange);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(THEME_EVENT, onThemeChange);
    };
  }, []);

  return null;
}

export function ThemeRouteSync() {
  return (
    <Suspense fallback={null}>
      <ThemeRouteSyncInner />
    </Suspense>
  );
}

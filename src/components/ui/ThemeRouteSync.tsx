"use client";

import { Suspense, useEffect } from "react";
import { usePathname } from "next/navigation";
import { applyThemeToDom, isDashboardRoute, readStoredTheme } from "@/lib/theme";

function ThemeRouteSyncInner() {
  const pathname = usePathname();

  useEffect(() => {
    if (isDashboardRoute(pathname)) {
      applyThemeToDom(readStoredTheme());
    } else {
      applyThemeToDom("light");
    }
  }, [pathname]);

  return null;
}

export function ThemeRouteSync() {
  return (
    <Suspense fallback={null}>
      <ThemeRouteSyncInner />
    </Suspense>
  );
}

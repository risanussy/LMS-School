"use client";

import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { api } from "@/lib/api";
import { guruNav } from "@/lib/navigation";

export function GuruShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [canScan, setCanScan] = useState(false);

  useEffect(() => {
    let active = true;
    const checkAccess = () => {
      api<{ can_scan: boolean }>("/qr/access")
        .then((res) => {
          if (active) setCanScan(Boolean(res.can_scan));
        })
        .catch(() => {
          if (active) setCanScan(false);
        });
    };

    checkAccess();
    window.addEventListener("focus", checkAccess);
    return () => {
      active = false;
      window.removeEventListener("focus", checkAccess);
    };
  }, [pathname]);

  const items = useMemo(
    () => (canScan ? guruNav : guruNav.filter((item) => item.href !== "/guru/absensi-qr")),
    [canScan],
  );

  return (
    <DashboardShell role="guru" items={items}>
      {children}
    </DashboardShell>
  );
}

"use client";

import { Suspense, useEffect, useState } from "react";
import type { NavItem, Role } from "@/lib/types";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

type Props = {
  role: Role;
  items: NavItem[];
  title?: string;
  children: React.ReactNode;
};

export function DashboardShell({ role, items, title, children }: Props) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("aksara_token");
    const activeRole = localStorage.getItem("aksara_role");
    if (!token) window.location.replace("/login");
    else if (activeRole !== role) window.location.replace("/" + activeRole);
  }, [role]);

  return (
    <div className="flex min-h-screen w-full bg-mist">
      <Suspense fallback={null}>
        <Sidebar role={role} items={items} open={open} onClose={() => setOpen(false)} />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col lg:pl-72">
        <Topbar role={role} title={title} onMenu={() => setOpen(true)} />
        <main className="min-w-0 flex-1 px-4 py-6 md:px-6">
          <Suspense
            fallback={
              <div className="py-12 text-center text-sm text-muted">
                Memuat halaman...
              </div>
            }
          >
            {children}
          </Suspense>
        </main>
      </div>
    </div>
  );
}

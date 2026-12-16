"use client";

import { useEffect, useState } from "react";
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
    <div className="flex min-h-screen min-w-full w-max bg-mist lg:w-full lg:min-w-0">
      <Sidebar role={role} items={items} open={open} onClose={() => setOpen(false)} />
      <div className="flex min-w-full flex-1 flex-col lg:min-w-0">
        <Topbar role={role} title={title} onMenu={() => setOpen(true)} />
        <main className="flex-1 px-4 py-6 md:px-6 lg:min-w-0">{children}</main>
      </div>
    </div>
  );
}

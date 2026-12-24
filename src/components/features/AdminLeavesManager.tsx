"use client";

import { confirmAction } from "@/lib/swal";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { api } from "@/lib/api";

type LeaveRow = {
  id: string;
  user_id: string;
  employee_name?: string;
  user_name?: string;
  employee_role?: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  reason?: string;
  status: string;
  created_at: string;
};

function normalizeLeaveStatus(raw: string): "Menunggu" | "Disetujui" | "Ditolak" {
  const s = (raw || "").toLowerCase();
  if (s === "disetujui" || s === "approved") return "Disetujui";
  if (s === "ditolak" || s === "rejected") return "Ditolak";
  return "Menunggu";
}

export function AdminLeavesManager() {
  const [rows, setRows] = useState<LeaveRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api<LeaveRow[] | { items?: LeaveRow[] }>("/admin/leaves");
      setRows(Array.isArray(res) ? res : (res.items ?? []));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat pengajuan cuti",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleAction(row: LeaveRow, action: "approve" | "reject") {
    const person = row.employee_name || row.user_name || "Pemohon";
    const ok = await confirmAction(
      action === "approve"
        ? `Setujui pengajuan cuti ${person}?`
        : `Tolak pengajuan cuti ${person}?`,
      action === "approve"
        ? "Status pengajuan cuti akan diubah menjadi Disetujui."
        : "Status pengajuan cuti akan diubah menjadi Ditolak.",
      action === "approve" ? "Ya, Setujui" : "Ya, Tolak",
    );
    if (!ok) return;
    setBusyId(row.id);
    setError("");
    setNotice("");
    try {
      await api(`/admin/leaves/${row.id}/${action}`, {
        method: "PATCH",
        body: JSON.stringify({}),
      });
      setNotice(
        action === "approve"
          ? `Pengajuan cuti ${person} disetujui.`
          : `Pengajuan cuti ${person} ditolak.`,
      );
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memproses pengajuan cuti",
      );
    } finally {
      setBusyId("");
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      const st = normalizeLeaveStatus(r.status);
      if (filter === "pending" && st !== "Menunggu") return false;
      if (filter === "approved" && st !== "Disetujui") return false;
      if (filter === "rejected" && st !== "Ditolak") return false;
      if (!q) return true;
      const hay = [
        r.employee_name,
        r.user_name,
        r.employee_role,
        r.leave_type,
        r.reason,
        r.start_date,
        r.end_date,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [rows, filter, search]);

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const r of rows) {
      const st = normalizeLeaveStatus(r.status);
      if (st === "Menunggu") pending++;
      else if (st === "Disetujui") approved++;
      else rejected++;
    }
    return { total: rows.length, pending, approved, rejected };
  }, [rows]);

  const columns: Column<LeaveRow>[] = useMemo(
    () => [
      {
        key: "employee_name",
        header: "Pemohon",
        render: (row) => (
          <div>
            <p className="font-semibold text-ink">
              {row.employee_name || row.user_name || "-"}
            </p>
            <p className="text-xs capitalize text-muted">
              {row.employee_role || "Staf / Guru"}
            </p>
          </div>
        ),
      },
      {
        key: "leave_type",
        header: "Jenis Cuti / Izin",
        render: (row) => (
          <div>
            <p className="font-medium capitalize text-ink">{row.leave_type}</p>
            {row.reason ? (
              <p className="line-clamp-1 text-xs text-muted">{row.reason}</p>
            ) : null}
          </div>
        ),
      },
      {
        key: "start_date",
        header: "Rentang Tanggal",
        render: (row) => (
          <span className="text-xs text-ink">
            {new Date(row.start_date).toLocaleDateString("id-ID")} —{" "}
            {new Date(row.end_date).toLocaleDateString("id-ID")}
          </span>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (row) => {
          const st = normalizeLeaveStatus(row.status);
          const tone =
            st === "Disetujui"
              ? "success"
              : st === "Ditolak"
                ? "danger"
                : "accent";
          return <Badge tone={tone}>{st}</Badge>;
        },
      },
      {
        key: "actions",
        header: "Aksi",
        render: (row) => {
          const st = normalizeLeaveStatus(row.status);
          if (st !== "Menunggu") {
            return <span className="text-xs text-muted">Selesai diproses</span>;
          }
          return (
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={busyId === row.id}
                onClick={() => void handleAction(row, "approve")}
              >
                <Icon icon="solar:check-circle-bold-duotone" width={16} height={16} />
                Setujui
              </Button>
              <Button
                variant="danger"
                disabled={busyId === row.id}
                onClick={() => void handleAction(row, "reject")}
              >
                <Icon icon="solar:close-circle-bold-duotone" width={16} height={16} />
                Tolak
              </Button>
            </div>
          );
        },
      },
    ],
    [busyId],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Persetujuan Cuti & Izin"
        description="Tinjau pengajuan cuti atau izin guru dan staf, lalu berikan persetujuan atau penolakan."
        actions={[
          {
            label: "Muat Ulang",
            icon: "solar:refresh-bold-duotone",
            variant: "secondary",
            onClick: () => void load(),
          },
        ]}
      />

      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-danger/25 bg-danger/10 p-4 text-sm font-medium text-danger"
        >
          <Icon icon="solar:danger-triangle-bold-duotone" width={18} height={18} />
          <span>{error}</span>
        </div>
      ) : null}

      {notice ? (
        <div className="flex items-center gap-2 rounded-xl border border-success/25 bg-success/10 p-4 text-sm font-medium text-success">
          <Icon icon="solar:check-circle-bold-duotone" width={18} height={18} />
          <span>{notice}</span>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Pengajuan"
          value={String(counts.total)}
          icon="solar:document-text-bold-duotone"
          tone="sea"
        />
        <StatCard
          label="Menunggu Persetujuan"
          value={String(counts.pending)}
          icon="solar:hourglass-bold-duotone"
          tone="accent"
        />
        <StatCard
          label="Disetujui"
          value={String(counts.approved)}
          icon="solar:check-circle-bold-duotone"
          tone="success"
        />
        <StatCard
          label="Ditolak"
          value={String(counts.rejected)}
          icon="solar:close-circle-bold-duotone"
          tone="ink"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "all", label: "Semua" },
            { id: "pending", label: "Menunggu" },
            { id: "approved", label: "Disetujui" },
            { id: "rejected", label: "Ditolak" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                filter === tab.id
                  ? "bg-[#126AC8] text-white shadow-xs" : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8] hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama, peran, jenis cuti..."
          className="w-full rounded-xl border border-line bg-white px-3.5 py-2 text-xs text-ink outline-none focus:border-[#126AC8] sm:w-64"
        />
      </div>

      <DataTable<LeaveRow>
        key={`${filter}-${search}`}
        columns={columns}
        rows={filtered}
        rowKey={(r) => r.id}
        loading={loading}
        emptyTitle="Tidak ada pengajuan cuti"
        emptyDescription="Belum ada data pengajuan cuti pada filter status ini."
      />
    </div>
  );
}

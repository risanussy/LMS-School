"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { api, fetchChoices } from "@/lib/api";

type FinanceKPIs = {
  monthly_income: number;
  income_growth_percent: number;
  unpaid_total: number;
  unpaid_students_count: number;
  overdue_total: number;
  overdue_students_count: number;
  payment_rate_percent: number;
  payment_rate_period_note?: string;
};

type InvoiceRow = {
  id: string;
  student_id: string;
  student_name: string;
  class_name?: string;
  title: string;
  amount: number;
  due_date: string;
  status: string;
  created_at: string;
};

type FinanceResponse = {
  kpis?: FinanceKPIs;
  invoices?: InvoiceRow[];
};

type ChoiceOption = {
  id: string;
  full_name?: string;
  name?: string;
  class_name?: string;
};

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

function normalizeStatus(raw: string): "Lunas" | "Tunggakan" | "Belum Bayar" {
  const s = (raw || "").toLowerCase();
  if (s === "lunas" || s === "paid") return "Lunas";
  if (s === "tunggakan" || s === "overdue") return "Tunggakan";
  return "Belum Bayar";
}

function downloadInvoiceReceipt(inv: InvoiceRow) {
  const receiptHtml = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Kuitansi Pembayaran - ${inv.title}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; padding: 32px; color: #102a43; max-width: 680px; margin: 0 auto; }
    .card { border: 1px solid #d9e2ec; border-radius: 14px; padding: 28px; }
    .header { display: flex; justify-content: space-between; border-bottom: 1px solid #d9e2ec; padding-bottom: 16px; margin-bottom: 20px; }
    .badge { background: #dcfce7; color: #166534; padding: 4px 12px; border-radius: 999px; font-weight: 700; font-size: 12px; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; }
    td { padding: 10px 0; border-bottom: 1px solid #f0f4f8; font-size: 14px; }
    td:last-child { text-align: right; font-weight: 600; }
    .total td { font-size: 18px; font-weight: 700; border-top: 2px solid #102a43; border-bottom: none; padding-top: 14px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div>
        <h2 style="margin:0;">KUITANSI PEMBAYARAN</h2>
        <p style="margin:4px 0 0;color:#627d98;font-size:13px;">No. Referensi: ${inv.id}</p>
      </div>
      <div><span class="badge">LUNAS</span></div>
    </div>
    <table>
      <tr><td>Nama Siswa</td><td>${inv.student_name}</td></tr>
      <tr><td>Kelas</td><td>${inv.class_name || "-"}</td></tr>
      <tr><td>Keterangan Tagihan</td><td>${inv.title}</td></tr>
      <tr><td>Jatuh Tempo</td><td>${new Date(inv.due_date).toLocaleDateString("id-ID")}</td></tr>
      <tr><td>Tanggal Cetak</td><td>${new Date().toLocaleDateString("id-ID")}</td></tr>
      <tr class="total"><td>Total Dibayar</td><td>${formatRupiah(inv.amount)}</td></tr>
    </table>
  </div>
</body>
</html>`;
  const blob = new Blob([receiptHtml], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `kuitansi-${inv.student_name.toLowerCase().replace(/\s+/g, "-")}-${inv.id.slice(0, 8)}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function AdminFinanceManager() {
  const [data, setData] = useState<FinanceResponse>({});
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [openCreate, setOpenCreate] = useState(false);
  const [students, setStudents] = useState<ChoiceOption[]>([]);
  const [classes, setClasses] = useState<ChoiceOption[]>([]);
  const [targetMode, setTargetMode] = useState<"student" | "class" | "school">("student");
  const [studentId, setStudentId] = useState("");
  const [classId, setClassId] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("500000");
  const [dueDate, setDueDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [payingId, setPayingId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api<FinanceResponse>("/admin/finance");
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat data keuangan",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function openCreateModal() {
    if (!dueDate) setDueDate(new Date().toISOString().slice(0, 10));
    setOpenCreate(true);
    if (students.length === 0) {
      const [stuList, clsList] = await Promise.all([
        fetchChoices<ChoiceOption>("/students").catch(() => []),
        fetchChoices<ChoiceOption>("/classes").catch(() => []),
      ]);
      setStudents(stuList);
      setClasses(clsList);
      if (stuList[0]?.id) setStudentId(stuList[0].id);
      if (clsList[0]?.id) setClassId(clsList[0].id);
    }
  }

  async function handleCreateInvoice(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const res = await api<{ created_count?: number; message?: string }>(
        "/admin/invoices",
        {
          method: "POST",
          body: JSON.stringify({
            student_id: targetMode === "student" ? studentId : "",
            class_id: targetMode === "class" ? classId : "",
            title: title.trim(),
            amount: Number(amount),
            due_date: dueDate,
            status: "belum_bayar",
          }),
        },
      );
      setOpenCreate(false);
      setTitle("");
      setNotice(
        res.message ||
          `Tagihan berhasil dibuat (${res.created_count ?? 1} siswa).`,
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat tagihan");
    } finally {
      setSaving(false);
    }
  }

  async function handleMarkPaid(inv: InvoiceRow) {
    setPayingId(inv.id);
    setError("");
    setNotice("");
    try {
      await api(`/admin/invoices/${inv.id}/pay`, {
        method: "PATCH",
        body: JSON.stringify({ payment_method: "Transfer / Tunai Admin" }),
      });
      setNotice(`Tagihan "${inv.title}" (${inv.student_name}) ditandai lunas.`);
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menandai tagihan lunas",
      );
    } finally {
      setPayingId("");
    }
  }

  const invoices = useMemo(() => {
    const raw = data.invoices ?? [];
    return raw.filter((inv) => {
      const st = normalizeStatus(inv.status);
      if (statusFilter === "lunas" && st !== "Lunas") return false;
      if (statusFilter === "belum" && st === "Lunas") return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          inv.student_name.toLowerCase().includes(q) ||
          inv.title.toLowerCase().includes(q) ||
          (inv.class_name || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [data.invoices, statusFilter, search]);

  const columns: Column<InvoiceRow>[] = useMemo(
    () => [
      {
        key: "student_name",
        header: "Siswa",
        render: (row) => (
          <div>
            <p className="font-semibold text-ink">{row.student_name}</p>
            <p className="text-xs text-muted">{row.class_name || "-"}</p>
          </div>
        ),
      },
      {
        key: "title",
        header: "Tagihan",
        render: (row) => <span className="font-medium text-ink">{row.title}</span>,
      },
      {
        key: "amount",
        header: "Nominal",
        render: (row) => (
          <span className="font-semibold text-ink">
            {formatRupiah(row.amount)}
          </span>
        ),
      },
      {
        key: "due_date",
        header: "Jatuh Tempo",
        render: (row) => (
          <span className="text-xs text-muted">
            {row.due_date
              ? new Date(row.due_date).toLocaleDateString("id-ID")
              : "-"}
          </span>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (row) => {
          const st = normalizeStatus(row.status);
          const tone =
            st === "Lunas"
              ? "success"
              : st === "Tunggakan"
                ? "danger"
                : "accent";
          return <Badge tone={tone}>{st}</Badge>;
        },
      },
      {
        key: "actions",
        header: "Aksi",
        render: (row) => {
          const st = normalizeStatus(row.status);
          return (
            <div className="flex flex-wrap gap-2">
              {st !== "Lunas" ? (
                <Button
                  disabled={payingId === row.id}
                  onClick={() => void handleMarkPaid(row)}
                >
                  <Icon icon="solar:check-circle-bold-duotone" width={16} height={16} />
                  {payingId === row.id ? "Memproses..." : "Tandai Lunas"}
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  onClick={() => downloadInvoiceReceipt(row)}
                >
                  <Icon icon="solar:document-text-bold-duotone" width={16} height={16} />
                  Unduh Kuitansi
                </Button>
              )}
            </div>
          );
        },
      },
    ],
    [payingId],
  );

  const kpis = data.kpis;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Keuangan & Tagihan"
        description="Buat tagihan SPP atau kegiatan (satuan maupun massal), verifikasi pelunasan, dan terbitkan kuitansi pembayaran."
        actions={[
          {
            label: "Muat Ulang",
            icon: "solar:refresh-bold-duotone",
            variant: "secondary",
            onClick: () => void load(),
          },
          {
            label: "Buat Tagihan",
            icon: "solar:add-circle-bold-duotone",
            onClick: () => void openCreateModal(),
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

      <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        <StatCard
          label="Pemasukan Bulan Ini"
          value={formatRupiah(kpis?.monthly_income ?? 0)}
          icon="solar:wallet-money-bold-duotone"
          tone="success"
        />
        <StatCard
          label="Belum Dibayar"
          value={formatRupiah(kpis?.unpaid_total ?? 0)}
          hint={`${kpis?.unpaid_students_count ?? 0} siswa`}
          icon="solar:bill-list-bold-duotone"
          tone="accent"
        />
        <StatCard
          label="Tunggakan"
          value={formatRupiah(kpis?.overdue_total ?? 0)}
          hint={`${kpis?.overdue_students_count ?? 0} siswa`}
          icon="solar:danger-circle-bold-duotone"
          tone="ink"
        />
        <StatCard
          label="Rasio Pelunasan"
          value={`${Number(kpis?.payment_rate_percent ?? 0).toFixed(1)}%`}
          hint={kpis?.payment_rate_period_note}
          icon="solar:chart-2-bold-duotone"
          tone="sea"
        />
      </div>

      <div className="soft-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "all", label: "Semua Tagihan" },
            { id: "belum", label: "Belum Lunas" },
            { id: "lunas", label: "Sudah Lunas" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                statusFilter === tab.id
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
          placeholder="Cari nama siswa atau judul tagihan..."
          className="w-full rounded-xl border border-line bg-white px-3.5 py-2 text-sm text-[#126AC8] sm:w-72 focus:border-sea focus:outline-none"
        />
      </div>

      <DataTable<InvoiceRow>
        columns={columns}
        rows={invoices}
        rowKey={(r) => r.id}
        loading={loading}
        emptyTitle="Belum ada data tagihan"
        emptyDescription="Klik Buat Tagihan untuk menerbitkan tagihan baru bagi siswa atau kelas."
      />

      <Modal
        open={openCreate}
        onClose={() => !saving && setOpenCreate(false)}
        title="Buat Tagihan Baru"
        description="Terbitkan tagihan untuk satu siswa, satu kelas, atau seluruh siswa aktif."
      >
        <form onSubmit={(e) => void handleCreateInvoice(e)} className="grid gap-4">
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: "student", label: "Satu Siswa" },
              { id: "class", label: "Per Kelas" },
              { id: "school", label: "Seluruh Sekolah" },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() =>
                  setTargetMode(m.id as "student" | "class" | "school")
                }
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  targetMode === m.id
                    ? "border-sea bg-sea/10 text-sea"
                    : "border-line bg-white text-[#126AC8] hover:bg-[#126AC8] hover:text-white"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {targetMode === "student" ? (
            <label className="block text-sm font-medium text-ink">
              Pilih Siswa
              <select
                required
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-[#126AC8]"
              >
                <option value="">-- Pilih siswa --</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name || s.name || s.id}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {targetMode === "class" ? (
            <label className="block text-sm font-medium text-ink">
              Pilih Kelas
              <select
                required
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-[#126AC8]"
              >
                <option value="">-- Pilih kelas --</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name || c.id}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <label className="block text-sm font-medium text-ink">
            Judul Tagihan
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="SPP Desember 2026"
              className="mt-1 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-medium text-ink">
              Nominal (Rp)
              <input
                required
                type="number"
                min={1000}
                step={1000}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="mt-1 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block text-sm font-medium text-ink">
              Jatuh Tempo
              <input
                required
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={() => setOpenCreate(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Menyimpan..." : "Terbitkan Tagihan"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

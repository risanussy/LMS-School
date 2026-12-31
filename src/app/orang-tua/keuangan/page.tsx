"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { PaymentReceiptModal } from "@/components/features/PaymentReceiptModal";
import { api, fetchChoices } from "@/lib/api";

type InvoiceRow = {
  id: string;
  student_id?: string;
  student_name?: string;
  class_name?: string;
  title?: string;
  description?: string;
  amount: number | string;
  due_date?: string;
  due?: string;
  status?: string;
  payment_method?: string;
  paid_at?: string;
  auto_recorded?: boolean;
  created_at?: string;
  updated_at?: string;
};

const paymentMethods = [
  { id: "va", label: "Virtual Account", hint: "BCA, Mandiri, BNI, BRI", icon: "solar:card-bold-duotone" },
  { id: "qris", label: "QRIS", hint: "Scan dari m-banking apa pun", icon: "solar:qr-code-bold-duotone" },
  { id: "ewallet", label: "E-Wallet", hint: "GoPay, OVO, DANA, ShopeePay", icon: "solar:wallet-bold-duotone" },
] as const;

type MethodId = (typeof paymentMethods)[number]["id"];

function normalizeStatus(raw?: string): "Lunas" | "Belum Bayar" | "Tunggakan" {
  const s = (raw || "").toLowerCase();
  if (s === "paid" || s === "lunas") return "Lunas";
  if (s === "overdue" || s === "tunggakan") return "Tunggakan";
  return "Belum Bayar";
}

const tones = {
  Lunas: "success",
  "Belum Bayar": "accent",
  Tunggakan: "danger",
} as const;

function parseAmount(value: number | string) {
  if (typeof value === "number") return value;
  return Number(String(value).replace(/[^\d]/g, "")) || 0;
}

function formatRupiah(value: number) {
  return `Rp ${value.toLocaleString("id-ID")}`;
}

export default function ParentFinancePage() {
  const [method, setMethod] = useState<MethodId>("va");
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [childInfo, setChildInfo] = useState<{ full_name?: string; class_name?: string } | null>(null);
  const [receiptInvoice, setReceiptInvoice] = useState<InvoiceRow | null>(null);

  async function load() {
    setLoading(true);
    try {
      const [list, dash] = await Promise.all([
        fetchChoices<InvoiceRow>("/invoices"),
        api<{ children?: { full_name?: string; class_name?: string }[] }>("/dashboard/orang-tua").catch(() => null),
      ]);
      setInvoices(list);
      if (dash?.children && dash.children.length === 1) {
        setChildInfo(dash.children[0]);
      }
    } catch (err) {
      setFeedback({ type: "err", text: err instanceof Error ? err.message : "Gagal memuat tagihan" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handlePay(id: string) {
    setPayingId(id);
    setFeedback(null);
    try {
      await api(`/invoices/${id}/pay`, {
        method: "POST",
        body: JSON.stringify({ payment_method: method }),
      });
      setFeedback({ type: "ok", text: "Pembayaran berhasil dicatat." });
      await load();
    } catch (err) {
      setFeedback({ type: "err", text: err instanceof Error ? err.message : "Gagal memproses pembayaran" });
    } finally {
      setPayingId(null);
    }
  }

  function handleReceipt(row: InvoiceRow) {
    setFeedback(null);
    setReceiptInvoice(row);
  }

  const methodLabel = paymentMethods.find((m) => m.id === method)?.label ?? "";
  const outstanding = invoices
    .filter((inv) => normalizeStatus(inv.status) !== "Lunas")
    .reduce((sum, inv) => sum + parseAmount(inv.amount), 0);
  const paid = invoices
    .filter((inv) => normalizeStatus(inv.status) === "Lunas")
    .reduce((sum, inv) => sum + parseAmount(inv.amount), 0);
  const overdue = invoices.filter((inv) => normalizeStatus(inv.status) === "Tunggakan").length;

  return (
    <div>
      <PageHeader
        title="Keuangan & SPP"
        description="Tagihan SPP dan biaya sekolah anak. Lakukan pembayaran dan unduh bukti tagihan di sini."
      />

      {feedback ? (
        <div
          className={`soft-panel mb-4 rounded-2xl p-4 text-sm ${
            feedback.type === "ok" ? "bg-success/10 text-success" : "bg-danger/10 text-danger"
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Belum Dibayar"
          value={formatRupiah(outstanding)}
          hint={`${invoices.filter((i) => normalizeStatus(i.status) !== "Lunas").length} tagihan aktif`}
          icon="solar:wallet-money-bold-duotone"
          tone="accent"
        />
        <StatCard
          label="Sudah Dibayar"
          value={formatRupiah(paid)}
          hint="Tahun ajaran berjalan"
          icon="solar:check-circle-bold-duotone"
          tone="success"
        />
        <StatCard
          label="Tunggakan"
          value={String(overdue)}
          hint="Segera selesaikan"
          icon="solar:danger-triangle-bold-duotone"
          tone="ink"
        />
      </div>

      <section className="soft-panel mt-6 rounded-2xl p-6">
        <h2 className="font-display text-xl font-semibold text-ink">Metode Pembayaran</h2>
        <p className="mt-1 text-sm text-muted">Pilih metode yang akan dipakai saat menekan tombol Bayar.</p>
        <div role="radiogroup" aria-label="Metode pembayaran" className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {paymentMethods.map((m) => {
            const selected = m.id === method;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setMethod(m.id)}
                className={`group flex items-start gap-3 rounded-xl p-4 text-left transition ${
                  selected ? "bg-[#EAF3FD] ring-2 ring-[#126AC8]" : "bg-foam/60 ring-1 ring-line/60 hover:bg-[#EAF3FD] hover:ring-[#126AC8]/40"
                }`}
              >
                <div className={`rounded-xl p-2 transition ${selected ? "bg-[#126AC8] text-white shadow-xs" : "bg-[#EAF3FD] text-[#126AC8] group-hover:bg-[#126AC8] group-hover:text-white"}`}>
                  <Icon icon={m.icon} width={20} height={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">{m.label}</p>
                  <p className="mt-0.5 text-xs text-muted">{m.hint}</p>
                </div>
                {selected ? <Icon icon="solar:check-circle-bold-duotone" width={20} height={20} className="text-sea" /> : null}
              </button>
            );
          })}
        </div>
      </section>

      <div className="mt-6 min-w-0">
        {loading ? (
          <div className="soft-panel rounded-2xl p-6 text-sm text-muted">Memuat daftar tagihan...</div>
        ) : invoices.length === 0 ? (
          <EmptyHint title="Belum ada tagihan" description="Tagihan SPP dan biaya sekolah akan tampil di sini." />
        ) : (
          <DataTable<InvoiceRow>
            rowKey={(row) => row.id}
            columns={[
              {
                key: "title",
                header: "Tagihan",
                render: (row) => (
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-foam p-2 text-sea">
                      <Icon icon="solar:bill-list-bold-duotone" width={18} height={18} />
                    </div>
                    <span className="font-medium">{row.title || row.description || "Tagihan Sekolah"}</span>
                  </div>
                ),
              },
              {
                key: "amount",
                header: "Jumlah",
                render: (row) => <span className="font-semibold">{formatRupiah(parseAmount(row.amount))}</span>,
              },
              {
                key: "due",
                header: "Jatuh Tempo",
                render: (row) => (row.due_date || row.due || "-").slice(0, 10),
              },
              {
                key: "status",
                header: "Status",
                render: (row) => {
                  const st = normalizeStatus(row.status);
                  return (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={tones[st]}>{st}</Badge>
                      {st === "Lunas" ? (
                        <Badge tone="sea">
                          <Icon icon="solar:bolt-circle-bold-duotone" width={14} height={14} className="mr-1" />
                          Auto-record
                        </Badge>
                      ) : null}
                    </div>
                  );
                },
              },
              {
                key: "actions",
                header: "Aksi",
                render: (row) => {
                  const st = normalizeStatus(row.status);
                  return (
                    <div className="flex flex-wrap items-center gap-2">
                      {st !== "Lunas" ? (
                        <Button
                          variant="accent"
                          className="px-3 py-1.5 text-xs"
                          disabled={payingId === row.id}
                          onClick={() => handlePay(row.id)}
                        >
                          <Icon icon="solar:card-bold-duotone" width={16} height={16} />
                          {payingId === row.id ? "Memproses..." : `Bayar via ${methodLabel}`}
                        </Button>
                      ) : null}
                      <Button variant="secondary" className="px-3 py-1.5 text-xs" onClick={() => handleReceipt(row)}>
                        <Icon icon="solar:document-text-bold-duotone" width={16} height={16} />
                        {st === "Lunas" ? "Bukti Pembayaran" : "Lihat Tagihan"}
                      </Button>
                    </div>
                  );
                },
              },
            ]}
            rows={invoices}
          />
        )}
      </div>

      <PaymentReceiptModal
        open={receiptInvoice !== null}
        onClose={() => setReceiptInvoice(null)}
        data={
          receiptInvoice
            ? {
                id: receiptInvoice.id,
                title: receiptInvoice.title || receiptInvoice.description || "Tagihan Sekolah",
                amount: parseAmount(receiptInvoice.amount),
                status: receiptInvoice.status,
                studentName: receiptInvoice.student_name || childInfo?.full_name,
                className: receiptInvoice.class_name || childInfo?.class_name,
                paymentMethod: receiptInvoice.payment_method,
                dueDate: receiptInvoice.due_date || receiptInvoice.due,
                paidAt: receiptInvoice.paid_at,
                createdAt: receiptInvoice.created_at,
                updatedAt: receiptInvoice.updated_at,
                autoRecorded: receiptInvoice.auto_recorded,
              }
            : null
        }
      />
    </div>
  );
}

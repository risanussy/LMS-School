"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RowActions } from "@/app/admin/_components/RowActions";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Icon } from "@/components/ui/Icon";
import { api } from "@/lib/api";
import { confirmDelete } from "@/lib/swal";

export type SubjectRow = {
  id: string;
  school_id?: string;
  code: string;
  name: string;
  created_at?: string;
};

type MeResponse = {
  school_id?: string;
};

const BASE_PATH = "/admin/mapel";

async function fetchSubjectsForSchool(): Promise<{
  schoolId: string;
  items: SubjectRow[];
}> {
  const me = await api<MeResponse>("/auth/me").catch(() => null);
  const sid = (me?.school_id || "").trim();
  const query = sid ? `?school_id=${encodeURIComponent(sid)}` : "";
  const raw = await api<SubjectRow[] | { items?: SubjectRow[]; data?: SubjectRow[] }>(
    `/subjects${query}`,
  );
  const items = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.items)
      ? raw.items
      : Array.isArray(raw?.data)
        ? raw.data
        : [];
  return { schoolId: sid, items };
}

function formatDate(raw?: string): string {
  if (!raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw).slice(0, 10);
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/* ==================== 1. LIST MATA PELAJARAN ==================== */
export function SubjectListPage() {
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState("");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { items } = await fetchSubjectsForSchool();
      setSubjects(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat mata pelajaran");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return subjects;
    return subjects.filter(
      (s) =>
        s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q),
    );
  }, [subjects, search]);

  const handleDelete = useCallback(
    async (sub: SubjectRow) => {
      const ok = await confirmDelete(
        `Hapus mata pelajaran "${sub.name}"?`,
        "Tindakan ini tidak dapat dibatalkan.",
      );
      if (!ok) return;
      setDeletingId(sub.id);
      setError("");
      setNotice("");
      try {
        await api(`/subjects/${encodeURIComponent(sub.id)}`, {
          method: "DELETE",
        });
        setNotice(`Mata pelajaran "${sub.name}" berhasil dihapus.`);
        await load();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Gagal menghapus mata pelajaran",
        );
      } finally {
        setDeletingId("");
      }
    },
    [load],
  );

  // Kolom kode mapel cukup ditampilkan di halaman Detail
  const columns = useMemo<Column<SubjectRow>[]>(
    () => [
      {
        key: "name",
        header: "Nama Mata Pelajaran",
        render: (sub) => (
          <Link
            href={`${BASE_PATH}/${encodeURIComponent(sub.id)}`}
            className="font-semibold text-ink hover:text-[#126AC8]"
          >
            {sub.name}
          </Link>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: () => <Badge tone="sea">Aktif</Badge>,
      },
      {
        key: "actions",
        header: "Aksi",
        className: "w-[1%] whitespace-nowrap",
        render: (sub) => (
          <RowActions
            view
            disabled={deletingId === sub.id}
            viewHref={`${BASE_PATH}/${encodeURIComponent(sub.id)}`}
            editHref={`${BASE_PATH}/${encodeURIComponent(sub.id)}/edit`}
            onDelete={() => void handleDelete(sub)}
          />
        ),
      },
    ],
    [deletingId, handleDelete],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
            Mata Pelajaran
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            Kelola daftar mata pelajaran kurikulum sekolah.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" disabled={loading} onClick={() => void load()}>
            <Icon icon="solar:refresh-bold-duotone" width={18} height={18} />
            Muat ulang
          </Button>
          <Link
            href={`${BASE_PATH}/tambah`}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#126AC8] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0E56A3]"
          >
            <Icon icon="solar:add-circle-bold-duotone" width={18} height={18} />
            Tambah Mapel
          </Link>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
          {notice}
        </div>
      ) : null}

      <DataTable<SubjectRow>
        key={search}
        columns={columns}
        rows={filtered}
        rowKey={(r) => r.id}
        loading={loading}
        emptyTitle="Belum ada mata pelajaran"
        emptyDescription="Tambahkan mata pelajaran baru atau ubah kata kunci pencarian."
        toolbar={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-semibold text-muted">
              Total:{" "}
              <span className="text-ink tabular-nums">{filtered.length}</span>{" "}
              mata pelajaran
            </p>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau kode mapel..."
              className="w-full rounded-xl border border-line bg-white px-3.5 py-2 text-xs text-ink outline-none focus:border-[#126AC8] sm:w-64"
            />
          </div>
        }
      />
    </div>
  );
}

/* ==================== 2. FORM CREATE / EDIT MATA PELAJARAN ==================== */
export function SubjectFormPage({ mode }: { mode: "create" | "edit" }) {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const rawId =
    typeof params?.id === "string" ? decodeURIComponent(params.id) : "";

  const [schoolId, setSchoolId] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [loadingInit, setLoadingInit] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchSubjectsForSchool()
      .then(({ schoolId: sid, items }) => {
        if (!active) return;
        setSchoolId(sid);
        if (mode === "edit" && rawId) {
          const found = items.find((s) => s.id === rawId);
          if (!found) {
            setError("Mata pelajaran tidak ditemukan.");
          } else {
            setCode(found.code);
            setName(found.name);
          }
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Gagal memuat data mata pelajaran",
          );
        }
      })
      .finally(() => {
        if (active) setLoadingInit(false);
      });
    return () => {
      active = false;
    };
  }, [mode, rawId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const cleanCode = code.trim().toUpperCase();
      const cleanName = name.trim();
      if (!cleanCode || !cleanName) {
        throw new Error("Kode dan nama mata pelajaran wajib diisi.");
      }

      if (mode === "edit") {
        await api(`/subjects/${encodeURIComponent(rawId)}`, {
          method: "PUT",
          body: JSON.stringify({ code: cleanCode, name: cleanName }),
        });
        router.push(`${BASE_PATH}/${encodeURIComponent(rawId)}`);
      } else {
        let sid = schoolId.trim();
        if (!sid) {
          const me = await api<MeResponse>("/auth/me").catch(() => null);
          sid = (me?.school_id || "").trim();
        }
        if (!sid) {
          throw new Error("School ID tidak ditemukan pada sesi akun aktif.");
        }
        const created = await api<{ id?: string; data?: { id?: string } }>(
          "/subjects",
          {
            method: "POST",
            body: JSON.stringify({
              school_id: sid,
              code: cleanCode,
              name: cleanName,
            }),
          },
        );
        const newId = created?.id ?? created?.data?.id;
        router.push(
          newId ? `${BASE_PATH}/${encodeURIComponent(newId)}` : BASE_PATH,
        );
      }
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan mata pelajaran",
      );
    } finally {
      setSaving(false);
    }
  }

  const backHref =
    mode === "edit" && rawId ? `${BASE_PATH}/${encodeURIComponent(rawId)}` : BASE_PATH;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#126AC8] hover:underline"
        >
          <Icon icon="solar:arrow-left-bold" width={14} height={14} />
          {mode === "edit" ? "Kembali ke Detail Mapel" : "Kembali ke Daftar Mapel"}
        </Link>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
          {mode === "edit" ? "Ubah Mata Pelajaran" : "Tambah Mata Pelajaran"}
        </h1>
        <p className="mt-0.5 text-sm text-muted">
          {mode === "edit"
            ? "Perbarui kode dan nama mata pelajaran."
            : "Tambahkan mata pelajaran baru untuk sekolah aktif."}
        </p>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      ) : null}

      <div className="soft-panel rounded-2xl p-6">
        {loadingInit ? (
          <p className="py-8 text-center text-sm text-muted">Memuat data...</p>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Kode Mata Pelajaran <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Contoh: MTK-10"
                className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm uppercase text-ink outline-none focus:border-[#126AC8]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Nama Mata Pelajaran <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Matematika Wajib"
                className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-[#126AC8]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Link
                href={backHref}
                className="rounded-xl border border-line bg-white px-4 py-2 text-xs font-semibold text-muted transition hover:text-ink"
              >
                Batal
              </Link>
              <Button type="submit" disabled={saving}>
                {saving
                  ? "Menyimpan..."
                  : mode === "edit"
                    ? "Simpan Perubahan"
                    : "Simpan Mapel"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/* ==================== 3. DETAIL MATA PELAJARAN ==================== */
export function SubjectDetailPage() {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const rawId =
    typeof params?.id === "string" ? decodeURIComponent(params.id) : "";

  const [subject, setSubject] = useState<SubjectRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchSubjectsForSchool()
      .then(({ items }) => {
        if (!active) return;
        const found = items.find((s) => s.id === rawId) ?? null;
        if (!found) setError("Mata pelajaran tidak ditemukan.");
        setSubject(found);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Gagal memuat detail mata pelajaran",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [rawId]);

  async function handleDelete() {
    if (!subject) return;
    const ok = await confirmDelete(
      `Hapus mata pelajaran "${subject.name}"?`,
      "Tindakan ini tidak dapat dibatalkan.",
    );
    if (!ok) return;
    setDeleting(true);
    setError("");
    try {
      await api(`/subjects/${encodeURIComponent(subject.id)}`, {
        method: "DELETE",
      });
      router.push(BASE_PATH);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menghapus mata pelajaran",
      );
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link
            href={BASE_PATH}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#126AC8] hover:underline"
          >
            <Icon icon="solar:arrow-left-bold" width={14} height={14} />
            Kembali ke Daftar Mapel
          </Link>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
            {subject ? subject.name : loading ? "Memuat..." : "Detail Mata Pelajaran"}
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            Informasi lengkap mata pelajaran dan kode referensi.
          </p>
        </div>

        {subject ? (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`${BASE_PATH}/${encodeURIComponent(subject.id)}/edit`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-[#126AC8] hover:text-[#126AC8]"
            >
              <Icon icon="solar:pen-bold-duotone" width={15} height={15} />
              Ubah
            </Link>
            <button
              type="button"
              disabled={deleting}
              onClick={() => void handleDelete()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-600 hover:text-white disabled:opacity-50"
            >
              <Icon
                icon="solar:trash-bin-trash-bold-duotone"
                width={15}
                height={15}
              />
              {deleting ? "Menghapus..." : "Hapus"}
            </button>
          </div>
        ) : null}
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      ) : null}

      <div className="soft-panel rounded-2xl p-6">
        {loading ? (
          <p className="py-8 text-center text-sm text-muted">Memuat detail...</p>
        ) : !subject ? (
          <p className="py-8 text-center text-sm text-muted">
            Data tidak ditemukan atau sudah dihapus.
          </p>
        ) : (
          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-line/70 bg-white/70 px-4 py-3">
              <dt className="text-xs font-medium text-muted">Nama Mata Pelajaran</dt>
              <dd className="mt-1 text-sm font-semibold text-ink">{subject.name}</dd>
            </div>
            <div className="rounded-xl border border-line/70 bg-white/70 px-4 py-3">
              <dt className="text-xs font-medium text-muted">Kode Mata Pelajaran</dt>
              <dd className="mt-1 font-mono text-sm font-semibold text-[#126AC8]">
                {subject.code}
              </dd>
            </div>
            <div className="rounded-xl border border-line/70 bg-white/70 px-4 py-3">
              <dt className="text-xs font-medium text-muted">Status</dt>
              <dd className="mt-1">
                <Badge tone="sea">Aktif</Badge>
              </dd>
            </div>
            <div className="rounded-xl border border-line/70 bg-white/70 px-4 py-3">
              <dt className="text-xs font-medium text-muted">Dibuat</dt>
              <dd className="mt-1 text-sm font-semibold text-ink">
                {formatDate(subject.created_at)}
              </dd>
            </div>
            <div className="rounded-xl border border-line/70 bg-foam/50 px-4 py-3 sm:col-span-2">
              <dt className="text-xs font-medium text-muted">ID / Kode Referensi</dt>
              <dd className="mt-1 break-all font-mono text-xs font-semibold text-ink">
                {subject.id}
              </dd>
            </div>
          </dl>
        )}
      </div>
    </div>
  );
}

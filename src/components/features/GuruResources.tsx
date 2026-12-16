"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { API_URL, api } from "@/lib/api";

type ResourceItem = {
  id: string;
  title: string;
  subject_name?: string;
  class_name?: string;
  file_url?: string;
  description?: string;
  instructions?: string;
  due_date?: string;
  submitted_count?: number;
  total_students?: number;
};

type Options = {
  classes: { id: string; name: string }[];
  subjects: { id: string; name: string }[];
};

type SubmissionItem = {
  id: string;
  student_id: string;
  student_name: string;
  nis?: string;
  file_url?: string;
  notes?: string;
  status: string;
  score?: number | null;
  feedback?: string | null;
  submitted_at?: string | null;
};

export function GuruResources({ kind }: { kind: "materials" | "assignments" }) {
  const [items, setItems] = useState<ResourceItem[]>([]);
  const [options, setOptions] = useState<Options>({ classes: [], subjects: [] });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [uploadingId, setUploadingId] = useState("");
  const [submissionsModal, setSubmissionsModal] = useState<{
    assignment: ResourceItem;
    rows: SubmissionItem[];
  } | null>(null);
  const [loadingSubsId, setLoadingSubsId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [data, opts] = await Promise.all([
        api<{ items?: ResourceItem[] } | ResourceItem[]>(`/guru/${kind}?limit=100`),
        api<Options>("/guru/options"),
      ]);
      const list = Array.isArray(data) ? data : (data.items ?? []);
      setItems(list);
      setOptions(opts);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat data");
    } finally {
      setLoading(false);
    }
  }, [kind]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleUploadFile(item: ResourceItem, file: File) {
    setUploadingId(item.id);
    setError("");
    setNotice("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const token =
        typeof window !== "undefined" ? localStorage.getItem("aksara_token") : null;
      const resp = await fetch(`${API_URL}/materials/${item.id}/upload`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      const body = (await resp.json().catch(() => ({}))) as { error?: string };
      if (!resp.ok) {
        throw new Error(body.error || "Gagal mengunggah berkas materi");
      }
      setNotice(`Berkas "${file.name}" berhasil diunggah ke "${item.title}".`);
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengunggah berkas materi",
      );
    } finally {
      setUploadingId("");
    }
  }

  async function handleOpenSubmissions(item: ResourceItem) {
    setLoadingSubsId(item.id);
    setError("");
    try {
      const res = await api<SubmissionItem[] | { submissions?: SubmissionItem[] }>(
        `/assignments/${item.id}/submissions`,
      );
      const rows = Array.isArray(res) ? res : (res.submissions ?? []);
      setSubmissionsModal({ assignment: item, rows });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memuat daftar pengumpulan tugas",
      );
    } finally {
      setLoadingSubsId("");
    }
  }

  return (
    <section className="space-y-6">
      <PageHeader
        title={kind === "materials" ? "Materi Pembelajaran" : "Tugas Siswa"}
        description={
          kind === "materials"
            ? "Kelola bahan ajar, unggah berkas materi, dan bagikan tautan referensi ke kelas."
            : "Buat tugas kelas, pantau status pengumpulan, dan periksa jawaban yang dikirim siswa."
        }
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

      <form
        className="soft-panel grid gap-4 rounded-2xl p-5 md:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          setNotice("");
          setBusy(true);
          const form = e.currentTarget;
          const fields = new FormData(form);
          const body: Record<string, unknown> = Object.fromEntries(fields);
          if (body.due_date) {
            body.due_date = new Date(String(body.due_date)).toISOString();
          }
          try {
            await api(`/guru/${kind}`, {
              method: "POST",
              body: JSON.stringify(body),
            });
            form.reset();
            setNotice(
              kind === "materials"
                ? "Materi baru berhasil ditambahkan."
                : "Tugas baru berhasil diterbitkan.",
            );
            await load();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Gagal menyimpan");
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="block text-xs font-semibold text-ink">
          Judul
          <input
            name="title"
            required
            placeholder={
              kind === "materials"
                ? "Modul Persamaan Linear"
                : "Latihan Soal Bab 1"
            }
            className="mt-1 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-[#126AC8]"
          />
        </label>

        <label className="block text-xs font-semibold text-ink">
          Kelas
          <select
            name="class_id"
            required
            className="mt-1 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-[#126AC8]"
          >
            <option value="">Pilih kelas</option>
            {options.classes.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-semibold text-ink">
          Mata Pelajaran
          <select
            name="subject_id"
            required
            className="mt-1 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-[#126AC8]"
          >
            <option value="">Pilih mata pelajaran</option>
            {options.subjects.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </label>

        {kind === "materials" ? (
          <label className="block text-xs font-semibold text-ink">
            Tautan Berkas (Opsional)
            <input
              name="file_url"
              type="url"
              placeholder="https://..."
              className="mt-1 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-[#126AC8]"
            />
          </label>
        ) : (
          <label className="block text-xs font-semibold text-ink">
            Tenggat Pengumpulan
            <input
              required
              type="datetime-local"
              name="due_date"
              className="mt-1 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-[#126AC8]"
            />
          </label>
        )}

        <label className="block text-xs font-semibold text-ink md:col-span-2">
          Keterangan / Instruksi
          <textarea
            name={kind === "materials" ? "description" : "instructions"}
            rows={2}
            className="mt-1 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-[#126AC8]"
          />
        </label>

        <div className="flex justify-end md:col-span-2">
          <Button type="submit" disabled={busy}>
            <Icon icon="solar:add-circle-bold-duotone" width={18} height={18} />
            {busy ? "Menyimpan..." : "Simpan"}
          </Button>
        </div>
      </form>

      {loading ? (
        <div className="soft-panel h-40 animate-pulse rounded-2xl bg-white/60" />
      ) : items.length === 0 ? (
        <EmptyHint
          title={kind === "materials" ? "Belum ada materi" : "Belum ada tugas"}
          description="Gunakan formulir di atas untuk menambahkan data baru."
        />
      ) : (
        <div className="soft-panel overflow-x-auto rounded-2xl">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-foam/80 text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Judul</th>
                <th className="px-4 py-3 font-semibold">Kelas</th>
                <th className="px-4 py-3 font-semibold">Mata Pelajaran</th>
                <th className="px-4 py-3 font-semibold">
                  {kind === "assignments" ? "Pengumpulan" : "Berkas"}
                </th>
                <th className="px-4 py-3 font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70 bg-white/60">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-[#EAF3FD]/60/45">
                  <td className="px-4 py-3.5 font-semibold text-ink">
                    {item.title}
                  </td>
                  <td className="px-4 py-3.5 text-muted">
                    {item.class_name || "-"}
                  </td>
                  <td className="px-4 py-3.5 text-muted">
                    {item.subject_name || "-"}
                  </td>
                  <td className="px-4 py-3.5">
                    {kind === "assignments" ? (
                      <Badge tone="sea">
                        {item.submitted_count ?? 0} / {item.total_students ?? 0} terkumpul
                      </Badge>
                    ) : item.file_url ? (
                      <a
                        href={item.file_url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-sea underline"
                      >
                        Buka Berkas
                      </a>
                    ) : (
                      <span className="text-xs text-muted">Belum ada berkas</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {kind === "materials" ? (
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-semibold text-[#126AC8] hover:bg-[#126AC8] hover:text-white">
                          <Icon
                            icon="solar:upload-minimalistic-bold-duotone"
                            width={15}
                            height={15}
                          />
                          <span>
                            {uploadingId === item.id
                              ? "Mengunggah..."
                              : "Upload File"}
                          </span>
                          <input
                            type="file"
                            className="hidden"
                            disabled={uploadingId === item.id}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void handleUploadFile(item, f);
                              e.currentTarget.value = "";
                            }}
                          />
                        </label>
                      ) : (
                        <Button
                          variant="secondary"
                          disabled={loadingSubsId === item.id}
                          onClick={() => void handleOpenSubmissions(item)}
                        >
                          <Icon
                            icon="solar:clipboard-list-bold-duotone"
                            width={15}
                            height={15}
                          />
                          {loadingSubsId === item.id
                            ? "Memuat..."
                            : "Lihat Pengumpulan"}
                        </Button>
                      )}

                      <Button
                        variant="ghost"
                        disabled={busy}
                        onClick={async () => {
                          if (!window.confirm("Hapus data ini?")) return;
                          setBusy(true);
                          try {
                            await api(`/guru/${kind}/${item.id}`, {
                              method: "DELETE",
                            });
                            await load();
                          } catch (e) {
                            setError(
                              e instanceof Error ? e.message : "Gagal menghapus",
                            );
                          } finally {
                            setBusy(false);
                          }
                        }}
                      >
                        Hapus
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(submissionsModal)}
        onClose={() => setSubmissionsModal(null)}
        title={submissionsModal?.assignment.title || "Daftar Pengumpulan"}
        description="Daftar jawaban dan tautan tugas yang dikumpulkan siswa."
        maxWidthClass="max-w-3xl"
      >
        {submissionsModal ? (
          submissionsModal.rows.length === 0 ? (
            <EmptyHint
              title="Belum ada siswa yang mengumpulkan"
              description="Pengumpulan tugas siswa akan muncul di sini setelah dikirim."
            />
          ) : (
            <div className="divide-y divide-line rounded-xl border border-line bg-white text-[#126AC8]">
              {submissionsModal.rows.map((sub) => (
                <div
                  key={sub.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm"
                >
                  <div className="space-y-1">
                    <p className="font-semibold text-ink">
                      {sub.student_name}{" "}
                      {sub.nis ? (
                        <span className="font-normal text-xs text-muted">
                          ({sub.nis})
                        </span>
                      ) : null}
                    </p>
                    {sub.notes ? (
                      <p className="text-xs text-muted">{sub.notes}</p>
                    ) : null}
                    {sub.file_url ? (
                      <a
                        href={sub.file_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block text-xs font-semibold text-sea underline"
                      >
                        {sub.file_url}
                      </a>
                    ) : null}
                  </div>
                  <div className="text-right">
                    <Badge tone="success">{sub.status || "submitted"}</Badge>
                    {sub.score !== undefined && sub.score !== null ? (
                      <p className="mt-1 text-xs font-semibold text-ink">
                        Nilai: {sub.score}
                      </p>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : null}
      </Modal>
    </section>
  );
}

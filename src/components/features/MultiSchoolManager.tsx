"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { api } from "@/lib/api";

type SchoolCard = {
  id: string;
  name: string;
  level: string;
  city: string;
  status: string;
  is_active_context: boolean;
  student_count: number;
  teacher_count: number;
  attendance_percent: number;
  avg_score: number;
  gate_label?: string;
};

type MultiSchoolKPIs = {
  total_schools: number;
  total_students: number;
  total_teachers: number;
  active_school_id: string;
  active_school_name: string;
  active_school_city: string;
  active_school_level: string;
};

type MultiSchoolResponse = {
  token?: string;
  active_school_id?: string;
  kpis?: MultiSchoolKPIs;
  schools?: SchoolCard[];
};

const emptyForm = {
  name: "",
  code: "",
  level: "SMA",
  city: "",
  status: "aktif",
  address: "",
  gate_label: "",
};

export function MultiSchoolManager() {
  const [data, setData] = useState<MultiSchoolResponse>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [openCreate, setOpenCreate] = useState(false);
  const [editTarget, setEditTarget] = useState<SchoolCard | null>(null);
  const [statsTarget, setStatsTarget] = useState<SchoolCard | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SchoolCard | null>(null);

  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [activatingId, setActivatingId] = useState("");
  const [loadingStatsId, setLoadingStatsId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api<MultiSchoolResponse>("/admin/schools");
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat daftar sekolah");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api("/admin/schools", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setOpenCreate(false);
      setForm(emptyForm);
      setNotice("Sekolah baru berhasil ditambahkan.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambahkan sekolah");
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!editTarget) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api(`/admin/schools/${editTarget.id}`, {
        method: "PUT",
        body: JSON.stringify({
          name: form.name,
          level: form.level,
          city: form.city,
          status: form.status,
          gate_label: form.gate_label,
        }),
      });
      setEditTarget(null);
      setNotice("Profil sekolah berhasil diperbarui.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memperbarui sekolah");
    } finally {
      setBusy(false);
    }
  }

  async function handleActivate(school: SchoolCard) {
    setActivatingId(school.id);
    setError("");
    setNotice("");
    try {
      const res = await api<MultiSchoolResponse>(
        `/admin/schools/${school.id}/activate`,
        {
          method: "POST",
          body: JSON.stringify({}),
        },
      );
      if (res.token && typeof window !== "undefined") {
        localStorage.setItem("aksara_token", res.token);
      }
      setData(res);
      setNotice(`Konteks sekolah aktif berpindah ke ${school.name}.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengganti sekolah aktif",
      );
    } finally {
      setActivatingId("");
    }
  }

  async function handleOpenStats(school: SchoolCard) {
    setLoadingStatsId(school.id);
    setError("");
    try {
      const detail = await api<SchoolCard>(`/admin/schools/${school.id}/stats`);
      setStatsTarget(detail);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat statistik sekolah",
      );
    } finally {
      setLoadingStatsId("");
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api(`/schools/${deleteTarget.id}`, { method: "DELETE" });
      setDeleteTarget(null);
      setNotice(`Sekolah "${deleteTarget.name}" berhasil dihapus.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus sekolah");
    } finally {
      setBusy(false);
    }
  }

  const schools = data.schools ?? [];
  const kpis = data.kpis;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Multi Sekolah"
        description="Kelola profil sekolah dalam jaringan, pantau statistik ringkas tiap unit, dan alihkan konteks sekolah aktif."
        actions={[
          {
            label: "Muat Ulang",
            icon: "solar:refresh-bold-duotone",
            variant: "secondary",
            onClick: () => void load(),
          },
          {
            label: "Tambah Sekolah",
            icon: "solar:add-circle-bold-duotone",
            onClick: () => {
              setForm(emptyForm);
              setOpenCreate(true);
            },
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
          label="Total Sekolah"
          value={String(kpis?.total_schools ?? schools.length)}
          icon="solar:buildings-2-bold-duotone"
          tone="sea"
        />
        <StatCard
          label="Total Siswa"
          value={String(kpis?.total_students ?? 0)}
          icon="solar:square-academic-cap-bold-duotone"
          tone="accent"
        />
        <StatCard
          label="Total Guru"
          value={String(kpis?.total_teachers ?? 0)}
          icon="solar:user-speak-bold-duotone"
          tone="success"
        />
        <StatCard
          label="Sekolah Aktif"
          value={kpis?.active_school_name || "-"}
          hint={
            kpis?.active_school_city
              ? `${kpis.active_school_level} · ${kpis.active_school_city}`
              : undefined
          }
          icon="solar:shield-check-bold-duotone"
          tone="ink"
        />
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="soft-panel h-52 animate-pulse rounded-2xl bg-white/60"
            />
          ))}
        </div>
      ) : schools.length === 0 ? (
        <EmptyHint
          title="Belum ada data sekolah"
          description="Tambahkan unit sekolah pertama untuk mulai mengelola multi-sekolah."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {schools.map((school) => (
            <article
              key={school.id}
              className={`soft-panel flex flex-col justify-between gap-4 rounded-2xl p-5 ${
                school.is_active_context ? "ring-2 ring-sea/50" : ""
              }`}
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      tone={
                        school.status.toLowerCase() === "aktif"
                          ? "success"
                          : "muted"
                      }
                    >
                      {school.status}
                    </Badge>
                    {school.is_active_context ? (
                      <Badge tone="sea">Konteks Aktif</Badge>
                    ) : null}
                  </div>
                  <span className="text-xs font-medium text-muted">
                    {school.level} · {school.city}
                  </span>
                </div>

                <div>
                  <h2 className="font-display text-xl font-semibold text-ink">
                    {school.name}
                  </h2>
                  {school.gate_label ? (
                    <p className="mt-0.5 text-xs text-muted">
                      Gerbang: {school.gate_label}
                    </p>
                  ) : null}
                </div>

                <div className="grid grid-cols-4 gap-2 rounded-xl bg-foam/70 p-3 text-center">
                  <div>
                    <p className="text-[11px] text-muted">Siswa</p>
                    <p className="font-display text-base font-semibold text-ink">
                      {school.student_count}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted">Guru</p>
                    <p className="font-display text-base font-semibold text-ink">
                      {school.teacher_count}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted">Hadir</p>
                    <p className="font-display text-base font-semibold text-ink">
                      {Number(school.attendance_percent ?? 0).toFixed(0)}%
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted">Rata Nilai</p>
                    <p className="font-display text-base font-semibold text-ink">
                      {Number(school.avg_score ?? 0).toFixed(1)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3">
                <div className="flex flex-wrap gap-2">
                  {!school.is_active_context ? (
                    <Button
                      disabled={activatingId === school.id}
                      onClick={() => void handleActivate(school)}
                    >
                      <Icon icon="solar:check-read-bold-duotone" width={16} height={16} />
                      {activatingId === school.id ? "Mengaktifkan..." : "Aktifkan"}
                    </Button>
                  ) : null}
                  <Button
                    variant="secondary"
                    disabled={loadingStatsId === school.id}
                    onClick={() => void handleOpenStats(school)}
                  >
                    <Icon icon="solar:chart-square-bold-duotone" width={16} height={16} />
                    {loadingStatsId === school.id ? "Memuat..." : "Statistik"}
                  </Button>
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setEditTarget(school);
                      setForm({
                        name: school.name,
                        code: "",
                        level: school.level || "SMA",
                        city: school.city || "",
                        status: school.status || "aktif",
                        address: "",
                        gate_label: school.gate_label || "",
                      });
                    }}
                  >
                    Edit
                  </Button>
                  {!school.is_active_context ? (
                    <Button
                      variant="danger"
                      onClick={() => setDeleteTarget(school)}
                    >
                      Hapus
                    </Button>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modal Tambah Sekolah */}
      <Modal
        open={openCreate}
        onClose={() => !busy && setOpenCreate(false)}
        title="Tambah Sekolah Baru"
        description="Daftarkan unit sekolah baru ke dalam jaringan multi-sekolah."
      >
        <form onSubmit={(e) => void handleCreate(e)} className="grid gap-4">
          <label className="block text-sm font-medium text-ink">
            Nama Sekolah
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="SMA ION EDU Nusantara II"
              className="mt-1 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-medium text-ink">
              Kode Sekolah
              <input
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="SMA-ION-EDU-2"
                className="mt-1 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block text-sm font-medium text-ink">
              Jenjang
              <select
                value={form.level}
                onChange={(e) => setForm({ ...form, level: e.target.value })}
                className="mt-1 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-[#126AC8]"
              >
                <option value="SD">SD</option>
                <option value="SMP">SMP</option>
                <option value="SMA">SMA</option>
                <option value="SMK">SMK</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-medium text-ink">
              Kota / Kabupaten
              <input
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Jakarta Timur"
                className="mt-1 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block text-sm font-medium text-ink">
              Label Gerbang / Kampus
              <input
                value={form.gate_label}
                onChange={(e) => setForm({ ...form, gate_label: e.target.value })}
                placeholder="Kampus Timur"
                className="mt-1 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm"
              />
            </label>
          </div>
          <label className="block text-sm font-medium text-ink">
            Alamat
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Jl. Pendidikan No. 10"
              className="mt-1 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => setOpenCreate(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Menyimpan..." : "Simpan Sekolah"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Edit Sekolah */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => !busy && setEditTarget(null)}
        title="Edit Profil Sekolah"
      >
        <form onSubmit={(e) => void handleUpdate(e)} className="grid gap-4">
          <label className="block text-sm font-medium text-ink">
            Nama Sekolah
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-medium text-ink">
              Jenjang
              <select
                value={form.level}
                onChange={(e) => setForm({ ...form, level: e.target.value })}
                className="mt-1 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-[#126AC8]"
              >
                <option value="SD">SD</option>
                <option value="SMP">SMP</option>
                <option value="SMA">SMA</option>
                <option value="SMK">SMK</option>
              </select>
            </label>
            <label className="block text-sm font-medium text-ink">
              Status
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="mt-1 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-[#126AC8]"
              >
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-medium text-ink">
              Kota / Kabupaten
              <input
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="mt-1 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block text-sm font-medium text-ink">
              Label Gerbang
              <input
                value={form.gate_label}
                onChange={(e) => setForm({ ...form, gate_label: e.target.value })}
                className="mt-1 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => setEditTarget(null)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Statistik Sekolah */}
      <Modal
        open={Boolean(statsTarget)}
        onClose={() => setStatsTarget(null)}
        title={statsTarget?.name || "Statistik Sekolah"}
        description={
          statsTarget ? `${statsTarget.level} · ${statsTarget.city}` : undefined
        }
      >
        {statsTarget ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-foam p-4">
                <p className="text-xs text-muted">Jumlah Siswa</p>
                <p className="mt-1 font-display text-2xl font-semibold text-ink">
                  {statsTarget.student_count}
                </p>
              </div>
              <div className="rounded-xl bg-foam p-4">
                <p className="text-xs text-muted">Jumlah Guru</p>
                <p className="mt-1 font-display text-2xl font-semibold text-ink">
                  {statsTarget.teacher_count}
                </p>
              </div>
              <div className="rounded-xl bg-foam p-4">
                <p className="text-xs text-muted">Persentase Kehadiran</p>
                <p className="mt-1 font-display text-2xl font-semibold text-ink">
                  {Number(statsTarget.attendance_percent ?? 0).toFixed(1)}%
                </p>
              </div>
              <div className="rounded-xl bg-foam p-4">
                <p className="text-xs text-muted">Rata-rata Nilai</p>
                <p className="mt-1 font-display text-2xl font-semibold text-ink">
                  {Number(statsTarget.avg_score ?? 0).toFixed(1)}
                </p>
              </div>
            </div>
            <div className="flex justify-end">
              <Button onClick={() => setStatsTarget(null)}>Tutup</Button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Modal Konfirmasi Hapus */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !busy && setDeleteTarget(null)}
        title="Hapus Sekolah"
        description="Tindakan ini akan menghapus data sekolah yang dipilih."
      >
        <div className="space-y-4">
          <p className="text-sm text-ink">
            Yakin ingin menghapus <strong>{deleteTarget?.name}</strong>?
          </p>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => setDeleteTarget(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={busy}
              onClick={() => void handleDelete()}
            >
              {busy ? "Menghapus..." : "Ya, Hapus"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

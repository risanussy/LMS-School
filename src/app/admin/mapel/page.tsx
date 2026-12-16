"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

type SubjectRow = {
  id: string;
  school_id?: string;
  code: string;
  name: string;
  created_at?: string;
};

type MeResponse = {
  school_id?: string;
};

export default function AdminMapelPage() {
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [schoolId, setSchoolId] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCode, setEditCode] = useState("");
  const [editName, setEditName] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function resolveSchoolAndLoad() {
    setLoading(true);
    setError("");
    try {
      let sid = schoolId;
      if (!sid) {
        const me = await api<MeResponse>("/auth/me").catch(() => null);
        if (me?.school_id) {
          sid = me.school_id;
          setSchoolId(sid);
        }
      }
      const query = sid ? `?school_id=${encodeURIComponent(sid)}` : "";
      const list = await api<SubjectRow[]>(`/subjects${query}`);
      setSubjects(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat mata pelajaran");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    resolveSchoolAndLoad();
  }, []);

  async function handleAddSubject(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setError("");
    setBusy(true);
    try {
      let sid = schoolId.trim();
      if (!sid) {
        const me = await api<MeResponse>("/auth/me").catch(() => null);
        sid = (me?.school_id || "").trim();
        if (sid) setSchoolId(sid);
      }
      if (!sid) {
        throw new Error("School ID tidak ditemukan pada sesi akun aktif.");
      }

      await api("/subjects", {
        method: "POST",
        body: JSON.stringify({
          school_id: sid,
          code: code.trim().toUpperCase(),
          name: name.trim(),
        }),
      });
      setCode("");
      setName("");
      setMessage("Mata pelajaran berhasil ditambahkan.");
      await resolveSchoolAndLoad();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambah mata pelajaran");
    } finally {
      setBusy(false);
    }
  }

  function startEdit(sub: SubjectRow) {
    setMessage("");
    setError("");
    setEditingId(sub.id);
    setEditCode(sub.code);
    setEditName(sub.name);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditCode("");
    setEditName("");
  }

  async function handleSaveEdit(id: string) {
    setMessage("");
    setError("");
    setActionId(id);
    try {
      await api(`/subjects/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify({
          code: editCode.trim().toUpperCase(),
          name: editName.trim(),
        }),
      });
      setEditingId(null);
      setMessage("Mata pelajaran berhasil diperbarui.");
      await resolveSchoolAndLoad();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memperbarui mata pelajaran");
    } finally {
      setActionId(null);
    }
  }

  async function handleDelete(sub: SubjectRow) {
    if (!window.confirm(`Hapus mata pelajaran "${sub.name}" (${sub.code})?`)) return;
    setMessage("");
    setError("");
    setActionId(sub.id);
    try {
      await api(`/subjects/${encodeURIComponent(sub.id)}`, {
        method: "DELETE",
      });
      if (editingId === sub.id) {
        cancelEdit();
      }
      setMessage("Mata pelajaran berhasil dihapus.");
      await resolveSchoolAndLoad();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus mata pelajaran");
    } finally {
      setActionId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mata Pelajaran"
        description="Kelola daftar mata pelajaran sekolah, ubah nama mapel, atau hapus mapel."
      />

      <form
        onSubmit={handleAddSubject}
        className="rounded-2xl border border-line bg-white p-5 shadow-xs text-[#126AC8]"
      >
        <h2 className="text-base font-semibold text-ink">Tambah Mapel</h2>
        <p className="mt-1 text-xs text-muted">
          Masukkan kode mapel (misalnya MTK, BIND, FIS) dan nama mata pelajaran.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <input
            placeholder="Kode mapel (cth: MTK)"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            className="rounded border border-line px-3 py-2 text-sm text-ink"
          />
          <input
            placeholder="Nama mata pelajaran (cth: Matematika)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="rounded border border-line px-3 py-2 text-sm text-ink"
          />
          <Button type="submit" disabled={busy}>
            {busy ? "Menyimpan..." : "Tambah Mapel"}
          </Button>
        </div>
        {message && <p className="mt-2 text-xs text-emerald-700">{message}</p>}
        {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
      </form>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-xs text-[#126AC8]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-ink">Daftar Mata Pelajaran</h2>
          <Button type="button" onClick={resolveSchoolAndLoad} disabled={loading}>
            {loading ? "Memuat..." : "Muat ulang"}
          </Button>
        </div>

        {loading ? (
          <p className="mt-4 text-sm text-muted">Memuat data mata pelajaran...</p>
        ) : subjects.length === 0 ? (
          <p className="mt-4 text-sm text-muted">Belum ada mata pelajaran terdaftar.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase text-muted">
                  <th className="py-2.5 pr-4">Kode</th>
                  <th className="py-2.5 pr-4">Nama Mata Pelajaran</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map((sub) => {
                  const isEditing = editingId === sub.id;
                  const isRowBusy = actionId === sub.id;
                  return (
                    <tr key={sub.id} className="border-b border-line/60 last:border-0">
                      <td className="py-3 pr-4 font-mono text-xs font-semibold text-ink">
                        {isEditing ? (
                          <input
                            value={editCode}
                            onChange={(e) => setEditCode(e.target.value)}
                            className="w-28 rounded border border-line px-2 py-1 text-xs font-semibold uppercase text-ink"
                          />
                        ) : (
                          sub.code
                        )}
                      </td>
                      <td className="py-3 pr-4 font-medium text-ink">
                        {isEditing ? (
                          <input
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full max-w-xs rounded border border-line px-2.5 py-1 text-sm text-ink"
                          />
                        ) : (
                          sub.name
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge tone="sea">Aktif</Badge>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => handleSaveEdit(sub.id)}
                                className="rounded-lg bg-[#126AC8] text-white shadow-xs px-2.5 py-1 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
                              >
                                {isRowBusy ? "Menyimpan..." : "Simpan"}
                              </button>
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={cancelEdit}
                                className="rounded-lg border border-line px-2.5 py-1 text-xs font-medium text-ink hover:bg-black/5 disabled:opacity-50"
                              >
                                Batal
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => startEdit(sub)}
                                className="rounded-lg border border-line px-2.5 py-1 text-xs font-medium text-ink hover:bg-black/5 disabled:opacity-50"
                              >
                                Ubah
                              </button>
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => handleDelete(sub)}
                                className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                              >
                                {isRowBusy ? "Menghapus..." : "Hapus"}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

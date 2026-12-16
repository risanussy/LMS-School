"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { api, fetchChoices } from "@/lib/api";

type Status = "Hadir" | "Izin" | "Sakit" | "Alpa";

const options: { value: Status; active: string }[] = [
  { value: "Hadir", active: "bg-success text-white" },
  { value: "Izin", active: "bg-accent text-ink" },
  { value: "Sakit", active: "bg-[#126AC8] hover:bg-[#0E56A3] text-white" },
  { value: "Alpa", active: "bg-danger text-white" },
];

type ClassItem = { id: string; name: string };
type StudentItem = {
  id: string;
  student_id?: string;
  nis?: string;
  full_name?: string;
  name?: string;
  class_id?: string;
};

export default function GuruAbsensiPage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [classId, setClassId] = useState("");
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [marks, setMarks] = useState<Record<string, Status>>({});
  const [date, setDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    setDate(new Date().toISOString().slice(0, 10));
  }, []);

  useEffect(() => {
    let active = true;
    async function loadClasses() {
      setLoading(true);
      try {
        const list = await fetchChoices<ClassItem>("/classes");
        if (!active) return;
        setClasses(list);
        if (list.length > 0) setClassId(list[0].id);
      } catch (err) {
        if (!active) return;
        setFeedback({ type: "err", text: err instanceof Error ? err.message : "Gagal memuat daftar kelas" });
      } finally {
        if (active) setLoading(false);
      }
    }
    loadClasses();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!classId) return;
    let active = true;
    async function loadStudents() {
      setLoading(true);
      setFeedback(null);
      try {
        const list = await fetchChoices<StudentItem>(`/classes/${classId}/students`).catch(() =>
          fetchChoices<StudentItem>(`/students?class_id=${classId}`),
        );
        if (!active) return;
        setStudents(list.map((item) => ({ ...item, id: item.student_id || item.id })));
      } catch (err) {
        if (!active) return;
        setFeedback({ type: "err", text: err instanceof Error ? err.message : "Gagal memuat siswa kelas" });
      } finally {
        if (active) setLoading(false);
      }
    }
    loadStudents();
    return () => {
      active = false;
    };
  }, [classId]);

  const statusOf = (id: string): Status => marks[id] ?? "Hadir";

  const summary = options.map((opt) => ({
    ...opt,
    count: students.filter((r) => statusOf(r.id) === opt.value).length,
  }));

  async function handleSave() {
    if (students.length === 0) return;
    setSaving(true);
    setFeedback(null);
    try {
      await api("/attendances/bulk", {
        method: "POST",
        body: JSON.stringify({
          date,
          records: students.map((s) => ({
            student_id: s.id,
            status: statusOf(s.id).toLowerCase(),
          })),
        }),
      });
      setFeedback({ type: "ok", text: `Absensi ${students.length} siswa berhasil disimpan.` });
    } catch (err) {
      setFeedback({ type: "err", text: err instanceof Error ? err.message : "Gagal menyimpan absensi" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Absensi"
        description="Tandai kehadiran siswa untuk kelas dan tanggal yang dipilih."
        actions={[
          {
            label: saving ? "Menyimpan..." : "Simpan Absensi",
            icon: "solar:check-circle-bold-duotone",
            onClick: handleSave,
            disabled: saving || students.length === 0,
          },
        ]}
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

      <div className="soft-panel mb-6 flex flex-col gap-4 rounded-2xl p-5 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-3">
            <span className="text-sm font-medium text-ink">Kelas</span>
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="rounded-xl border border-line bg-surface px-3 py-2.5 text-sm outline-none ring-sea focus:ring-2"
            >
              {classes.length === 0 ? <option value="">Memuat kelas...</option> : null}
              {classes.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-3">
            <span className="text-sm font-medium text-ink">Tanggal</span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-xl border border-line bg-surface px-3 py-2 text-sm outline-none ring-sea focus:ring-2"
            />
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          {summary.map((s) => (
            <Badge
              key={s.value}
              tone={
                s.value === "Hadir"
                  ? "success"
                  : s.value === "Izin"
                    ? "accent"
                    : s.value === "Sakit"
                      ? "sea"
                      : "danger"
              }
            >
              {s.value}: {s.count}
            </Badge>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="soft-panel rounded-2xl p-6 text-sm text-muted">Memuat daftar siswa...</div>
      ) : students.length === 0 ? (
        <div className="soft-panel rounded-2xl p-6 text-sm text-muted">
          Belum ada data siswa untuk kelas yang dipilih.
        </div>
      ) : (
        <DataTable
          rows={students}
          rowKey={(row) => row.id}
          columns={[
            { key: "nis", header: "NIS", render: (row) => row.nis || "-" },
            {
              key: "name",
              header: "Nama",
              render: (row) => <span className="font-medium">{row.full_name || row.name || "Siswa"}</span>,
            },
            {
              key: "status",
              header: "Kehadiran",
              render: (row) => (
                <div className="flex flex-wrap gap-2">
                  {options.map((opt) => {
                    const selected = statusOf(row.id) === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setMarks((prev) => ({ ...prev, [row.id]: opt.value }))}
                        className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                          selected ? opt.active : "bg-foam text-muted hover:bg-[#126AC8] hover:text-white hover:text-white"
                        }`}
                      >
                        {opt.value}
                      </button>
                    );
                  })}
                </div>
              ),
            },
          ]}
        />
      )}

      <div className="mt-4 flex justify-end">
        <Button variant="accent" onClick={handleSave} disabled={saving || students.length === 0}>
          {saving ? "Menyimpan..." : "Simpan Absensi"}
        </Button>
      </div>
    </div>
  );
}

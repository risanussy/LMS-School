"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { DataTable } from "@/components/ui/DataTable";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { api, fetchChoices } from "@/lib/api";

type StudentItem = {
  id: string;
  nis?: string;
  full_name?: string;
  name?: string;
  class_name?: string;
};

type GradeItem = {
  id?: string;
  student_id: string;
  subject_id?: string;
  subject_name?: string;
  semester?: string;
  final_score?: number;
};

type SubjectItem = {
  id: string;
  name: string;
};

function gradeLetter(raw: string) {
  const n = Number(raw);
  if (raw === "" || Number.isNaN(n)) return "—";
  if (n >= 90) return "A";
  if (n >= 80) return "B";
  if (n >= 70) return "C";
  if (n >= 60) return "D";
  return "E";
}

export default function GuruNilaiPage() {
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [grades, setGrades] = useState<GradeItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [subjectId, setSubjectId] = useState("");
  const [scores, setScores] = useState<Record<string, string>>({});
  const [semester, setSemester] = useState("Genap 2025/2026");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [studentList, gradeList, subjectList] = await Promise.all([
          fetchChoices<StudentItem>("/students"),
          fetchChoices<GradeItem>("/grades").catch(() => []),
          fetchChoices<SubjectItem>("/subjects").catch(() => []),
        ]);
        if (!active) return;
        setStudents(studentList);
        setGrades(gradeList);
        setSubjects(subjectList);
        if (subjectList.length > 0) setSubjectId(subjectList[0].id);
        else if (gradeList[0]?.subject_id) setSubjectId(gradeList[0].subject_id);
        const initial: Record<string, string> = {};
        for (const g of gradeList) {
          if (g.student_id && g.final_score !== undefined) {
            initial[g.student_id] = String(g.final_score);
          }
        }
        setScores(initial);
      } catch (err) {
        if (!active) return;
        setFeedback({ type: "err", text: err instanceof Error ? err.message : "Gagal memuat data nilai" });
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function handleSave() {
    const resolvedSubjectId = subjectId || grades[0]?.subject_id || "";
    if (!resolvedSubjectId) {
      setFeedback({ type: "err", text: "Pilih mata pelajaran terlebih dahulu." });
      return;
    }
    const payload = students
      .map((s) => {
        const raw = scores[s.id];
        const num = Number(raw);
        if (raw === undefined || raw === "" || Number.isNaN(num)) return null;
        return {
          student_id: s.id,
          subject_id: resolvedSubjectId,
          semester,
          final_score: num,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    if (payload.length === 0) {
      setFeedback({ type: "err", text: "Isi minimal satu nilai siswa terlebih dahulu." });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      await api("/grades/bulk", {
        method: "POST",
        body: JSON.stringify({ grades: payload }),
      });
      setFeedback({ type: "ok", text: `Berhasil menyimpan ${payload.length} nilai siswa.` });
    } catch (err) {
      setFeedback({ type: "err", text: err instanceof Error ? err.message : "Gagal menyimpan nilai" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Nilai"
        description="Input dan tinjau nilai siswa per mata pelajaran."
        actions={[
          {
            label: saving ? "Menyimpan..." : "Simpan Nilai",
            icon: "solar:pen-new-square-bold-duotone",
            variant: "accent",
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

      <div className="soft-panel mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 text-sm text-muted">
        <div className="flex items-center gap-3">
          <Icon icon="solar:info-circle-bold-duotone" width={20} height={20} className="text-sea" />
          Isi nilai antara 0–100. Huruf mutu dihitung otomatis.
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {subjects.length > 0 ? (
            <label className="flex items-center gap-2 text-ink">
              <span className="text-xs font-medium text-muted">Mata Pelajaran</span>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="rounded-xl border border-line bg-surface px-3 py-1.5 text-xs outline-none ring-sea focus:ring-2"
              >
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <label className="flex items-center gap-2 text-ink">
            <span className="text-xs font-medium text-muted">Semester</span>
            <input
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="rounded-xl border border-line bg-surface px-3 py-1.5 text-xs outline-none ring-sea focus:ring-2"
            />
          </label>
        </div>
      </div>

      {loading ? (
        <div className="soft-panel rounded-2xl p-6 text-sm text-muted">Memuat daftar siswa & nilai...</div>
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
              key: "className",
              header: "Kelas",
              render: (row) => <Badge tone="muted">{row.class_name || "-"}</Badge>,
            },
            {
              key: "score",
              header: "Nilai",
              render: (row) => (
                <input
                  type="number"
                  min={0}
                  max={100}
                  inputMode="numeric"
                  value={scores[row.id] ?? ""}
                  onChange={(e) => setScores((prev) => ({ ...prev, [row.id]: e.target.value }))}
                  aria-label={`Nilai ${row.full_name || row.name || row.id}`}
                  placeholder="0–100"
                  className="w-24 rounded-xl border border-line bg-surface px-3 py-2 text-sm outline-none ring-sea focus:ring-2"
                />
              ),
            },
            {
              key: "grade",
              header: "Mutu",
              render: (row) => <Badge tone="sea">{gradeLetter(scores[row.id] ?? "")}</Badge>,
            },
          ]}
        />
      )}
    </div>
  );
}

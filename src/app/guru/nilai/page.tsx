"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { api, fetchChoices } from "@/lib/api";

type StudentItem = {
  id: string;
  student_id?: string;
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
  if (raw.trim() === "" || Number.isNaN(n)) return "-";
  if (n >= 85) return "A";
  if (n >= 75) return "B";
  if (n >= 65) return "C";
  return "D";
}

export default function GuruNilaiPage() {
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [allGrades, setAllGrades] = useState<GradeItem[]>([]);
  const [existingGrades, setExistingGrades] = useState<Record<string, GradeItem>>({});
  const [subjectId, setSubjectId] = useState("");
  const [semester, setSemester] = useState("Ganjil");
  const [scores, setScores] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [correctingId, setCorrectingId] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [stuList, subList, gradeList] = await Promise.all([
        fetchChoices<StudentItem>("/students").catch(() => []),
        fetchChoices<SubjectItem>("/subjects").catch(() => []),
        fetchChoices<GradeItem>("/grades").catch(() => []),
      ]);
      setStudents(
        stuList.map((s) => ({
          ...s,
          id: s.student_id || s.id,
        })),
      );
      setSubjects(subList);
      setAllGrades(gradeList);
      setSubjectId((prev) => prev || subList[0]?.id || "");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const mapByStudent: Record<string, GradeItem> = {};
    const nextScores: Record<string, string> = {};
    const semTarget = semester.trim().toLowerCase() || "ganjil";

    for (const g of allGrades) {
      if (!g.student_id) continue;
      if (subjectId && g.subject_id && g.subject_id !== subjectId) continue;
      const gSem = (g.semester || "Ganjil").trim().toLowerCase();
      if (gSem !== semTarget) continue;

      mapByStudent[g.student_id] = g;
      if (g.final_score !== undefined && g.final_score !== null) {
        nextScores[g.student_id] = String(g.final_score);
      }
    }
    setExistingGrades(mapByStudent);
    setScores(nextScores);
  }, [allGrades, subjectId, semester]);

  async function handleSave() {
    setSaving(true);
    setFeedback(null);
    try {
      const items = Object.entries(scores)
        .filter(([, val]) => val.trim() !== "")
        .map(([student_id, val]) => ({
          student_id,
          subject_id: subjectId || undefined,
          semester,
          final_score: Number(val),
        }));
      await api("/grades/bulk", {
        method: "POST",
        body: JSON.stringify({
          subject_id: subjectId || undefined,
          semester,
          grades: items,
        }),
      });
      setFeedback({
        type: "ok",
        text: `Berhasil menyimpan ${items.length} data nilai siswa.`,
      });
      await loadData();
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal menyimpan nilai",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleCorrectIndividual(student: StudentItem) {
    const raw = scores[student.id];
    const existing = existingGrades[student.id];
    if (!existing?.id || raw === undefined || raw.trim() === "") return;
    setCorrectingId(student.id);
    setFeedback(null);
    try {
      await api(`/grades/${existing.id}`, {
        method: "PUT",
        body: JSON.stringify({
          final_score: Number(raw),
          semester,
        }),
      });
      setFeedback({
        type: "ok",
        text: `Nilai ${student.full_name || student.name || "siswa"} berhasil dikoreksi menjadi ${Number(raw)}.`,
      });
      await loadData();
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal mengoreksi nilai",
      });
    } finally {
      setCorrectingId("");
    }
  }

  return (
    <div>
      <PageHeader
        title="Nilai"
        description="Input nilai harian massal atau lakukan koreksi individual nilai siswa per mata pelajaran."
        actions={[
          {
            label: saving ? "Menyimpan..." : "Simpan Nilai",
            icon: "solar:pen-new-square-bold-duotone",
            variant: "accent",
            onClick: () => void handleSave(),
            disabled: saving || students.length === 0,
          },
        ]}
      />

      {feedback ? (
        <div
          className={`soft-panel mb-4 rounded-2xl p-4 text-sm ${
            feedback.type === "ok"
              ? "bg-success/10 text-success"
              : "bg-danger/10 text-danger"
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="soft-panel mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 text-sm text-muted">
        <div className="flex items-center gap-3">
          <Icon
            icon="solar:info-circle-bold-duotone"
            width={20}
            height={20}
            className="text-sea"
          />
          Isi nilai antara 0–100. Huruf mutu dihitung otomatis.
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {subjects.length > 0 ? (
            <label className="flex items-center gap-2 text-ink">
              <span className="text-xs font-medium text-muted">
                Mata Pelajaran
              </span>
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
        <div className="soft-panel rounded-2xl p-6 text-sm text-muted">
          Memuat daftar siswa & nilai...
        </div>
      ) : (
        <DataTable<StudentItem>
          rows={students}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "nis",
              header: "NIS",
              render: (row) => row.nis || "-",
            },
            {
              key: "name",
              header: "Nama",
              render: (row) => (
                <span className="font-medium">
                  {row.full_name || row.name || "Siswa"}
                </span>
              ),
            },
            {
              key: "className",
              header: "Kelas",
              render: (row) => (
                <Badge tone="muted">{row.class_name || "-"}</Badge>
              ),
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
                  onChange={(e) =>
                    setScores((prev) => ({ ...prev, [row.id]: e.target.value }))
                  }
                  aria-label={`Nilai ${row.full_name || row.name || row.id}`}
                  placeholder="0–100"
                  className="w-24 rounded-xl border border-line bg-surface px-3 py-2 text-sm outline-none ring-sea focus:ring-2"
                />
              ),
            },
            {
              key: "grade",
              header: "Mutu",
              render: (row) => (
                <Badge tone="sea">{gradeLetter(scores[row.id] ?? "")}</Badge>
              ),
            },
            {
              key: "correct",
              header: "Koreksi",
              render: (row) =>
                existingGrades[row.id]?.id ? (
                  <Button
                    variant="secondary"
                    disabled={correctingId === row.id}
                    onClick={() => void handleCorrectIndividual(row)}
                  >
                    {correctingId === row.id ? "Menyimpan..." : "Koreksi"}
                  </Button>
                ) : (
                  <span className="text-xs text-muted">Simpan massal</span>
                ),
            },
          ]}
        />
      )}
    </div>
  );
}

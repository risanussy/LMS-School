"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { API_URL, api, fetchChoices } from "@/lib/api";

type ClassItem = { id: string; name: string };
type SubjectItem = { id: string; name: string };

type StudentItem = {
  id: string;
  student_id?: string;
  nis?: string;
  full_name?: string;
  name?: string;
  class_id?: string;
  class_name?: string;
};

type GradeItem = {
  id?: string;
  student_id: string;
  subject_id?: string;
  subject_name?: string;
  semester?: string;
  avg_assignment?: number;
  avg_exam?: number;
  final_score?: number;
};

type ScoreDraft = {
  assignment: string;
  exam: string;
  final: string;
};

type ReportSubjectItem = {
  subject_id?: string;
  subject_name: string;
  avg_assignment: number;
  avg_exam: number;
  final_score: number;
  letter_grade: string;
};

type ReportCardSummary = {
  id?: string;
  student_id: string;
  student_name: string;
  class_name?: string;
  semester: string;
  average_score: number;
  letter_grade: string;
  subjects_count?: number;
  rank?: number;
  class_size?: number;
  items?: ReportSubjectItem[];
};

function gradeLetter(raw: string) {
  const n = Number(raw);
  if (raw.trim() === "" || Number.isNaN(n)) return "-";
  if (n >= 85) return "A";
  if (n >= 75) return "B";
  if (n >= 65) return "C";
  return "D";
}

function computeFinal(asgRaw: string, exmRaw: string, fallbackFinal: string): string {
  const hasAsg = asgRaw.trim() !== "" && !Number.isNaN(Number(asgRaw));
  const hasExm = exmRaw.trim() !== "" && !Number.isNaN(Number(exmRaw));
  if (hasAsg && hasExm) {
    return (Math.round((Number(asgRaw) * 0.4 + Number(exmRaw) * 0.6) * 10) / 10).toString();
  }
  return fallbackFinal;
}

async function readXlsxRows(buffer: ArrayBuffer): Promise<string[][]> {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder("utf-8");

  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) throw new Error("File bukan arsip XLSX yang valid");

  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const cdEntries = view.getUint16(eocdOffset + 10, true);

  const files = new Map<string, string>();
  let ptr = cdOffset;
  for (let idx = 0; idx < cdEntries && ptr + 46 <= bytes.length; idx++) {
    if (view.getUint32(ptr, true) !== 0x02014b50) break;
    const method = view.getUint16(ptr + 10, true);
    const compSize = view.getUint32(ptr + 20, true);
    const nameLen = view.getUint16(ptr + 28, true);
    const extraLen = view.getUint16(ptr + 30, true);
    const commentLen = view.getUint16(ptr + 32, true);
    const localHeaderOffset = view.getUint32(ptr + 42, true);
    const fileName = decoder.decode(bytes.slice(ptr + 46, ptr + 46 + nameLen));
    ptr += 46 + nameLen + extraLen + commentLen;

    if (fileName !== "xl/sharedStrings.xml" && fileName !== "xl/worksheets/sheet1.xml") {
      continue;
    }

    const lNameLen = view.getUint16(localHeaderOffset + 26, true);
    const lExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + lNameLen + lExtraLen;
    const compData = bytes.slice(dataStart, dataStart + compSize);

    if (method === 0) {
      files.set(fileName, decoder.decode(compData));
    } else if (method === 8) {
      const ds = new DecompressionStream("deflate-raw");
      const writer = ds.writable.getWriter();
      void writer.write(compData);
      void writer.close();
      const rawBuf = await new Response(ds.readable).arrayBuffer();
      files.set(fileName, decoder.decode(rawBuf));
    }
  }

  const sheetXml = files.get("xl/worksheets/sheet1.xml");
  if (!sheetXml) throw new Error("Sheet pertama pada file XLSX tidak ditemukan");

  const parser = new DOMParser();
  const sharedStrings: string[] = [];
  const ssXml = files.get("xl/sharedStrings.xml");
  if (ssXml) {
    const ssDoc = parser.parseFromString(ssXml, "application/xml");
    ssDoc.querySelectorAll("si").forEach((si) => {
      const parts = Array.from(si.querySelectorAll("t")).map((t) => t.textContent || "");
      sharedStrings.push(parts.join(""));
    });
  }

  const colToIndex = (ref: string) => {
    const letters = ref.replace(/[0-9]/g, "");
    let n = 0;
    for (let i = 0; i < letters.length; i++) {
      n = n * 26 + (letters.charCodeAt(i) - 64);
    }
    return Math.max(0, n - 1);
  };

  const sheetDoc = parser.parseFromString(sheetXml, "application/xml");
  const result: string[][] = [];
  sheetDoc.querySelectorAll("sheetData > row").forEach((rowEl) => {
    const rowArr: string[] = [];
    rowEl.querySelectorAll("c").forEach((cEl) => {
      const ref = cEl.getAttribute("r") || "A1";
      const colIdx = colToIndex(ref);
      const t = cEl.getAttribute("t") || "";
      let val = "";
      if (t === "s") {
        const sIdx = Number(cEl.querySelector("v")?.textContent || "-1");
        val = sharedStrings[sIdx] ?? "";
      } else if (t === "inlineStr") {
        val = cEl.querySelector("is > t")?.textContent || "";
      } else {
        val = cEl.querySelector("v")?.textContent || "";
      }
      rowArr[colIdx] = val;
    });
    result.push(rowArr);
  });

  return result;
}

export default function GuruRaporPage() {
  const [activeTab, setActiveTab] = useState<"input" | "rekap">("input");
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [classFilter, setClassFilter] = useState("");
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [allGrades, setAllGrades] = useState<GradeItem[]>([]);
  const [existingGrades, setExistingGrades] = useState<Record<string, GradeItem>>({});
  const [reportCards, setReportCards] = useState<ReportCardSummary[]>([]);

  const [subjectId, setSubjectId] = useState("");
  const [semester, setSemester] = useState("Ganjil");
  const [drafts, setDrafts] = useState<Record<string, ScoreDraft>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [newSubjName, setNewSubjName] = useState("");
  const [creatingSubj, setCreatingSubj] = useState(false);

  const [detailModal, setDetailModal] = useState<ReportCardSummary | null>(null);
  const [loadingDetailId, setLoadingDetailId] = useState("");
  const [downloadingId, setDownloadingId] = useState("");

  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [clsList, stuList, subList, gradeList, rcRes] = await Promise.all([
        fetchChoices<ClassItem>("/classes").catch(() => []),
        fetchChoices<StudentItem>("/students").catch(() => []),
        fetchChoices<SubjectItem>("/subjects").catch(() => []),
        fetchChoices<GradeItem>("/grades").catch(() => []),
        api<{ report_cards?: ReportCardSummary[] } | ReportCardSummary[]>("/report-cards").catch(
          () => [],
        ),
      ]);

      setClasses(clsList);
      setStudents(
        stuList.map((s) => ({
          ...s,
          id: s.student_id || s.id,
        })),
      );
      setSubjects(subList);
      setAllGrades(gradeList);
      setSubjectId((prev) => prev || subList[0]?.id || "");

      const cards = Array.isArray(rcRes)
        ? rcRes
        : Array.isArray(rcRes?.report_cards)
          ? rcRes.report_cards
          : [];
      setReportCards(cards);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const mapByStudent: Record<string, GradeItem> = {};
    const nextDrafts: Record<string, ScoreDraft> = {};
    const semTarget = semester.trim().toLowerCase() || "ganjil";

    for (const g of allGrades) {
      if (!g.student_id) continue;
      if (subjectId && g.subject_id && g.subject_id !== subjectId) continue;
      const gSem = (g.semester || "Ganjil").trim().toLowerCase();
      if (gSem !== semTarget) continue;

      mapByStudent[g.student_id] = g;
      nextDrafts[g.student_id] = {
        assignment:
          g.avg_assignment !== undefined && g.avg_assignment !== null
            ? String(g.avg_assignment)
            : "",
        exam:
          g.avg_exam !== undefined && g.avg_exam !== null
            ? String(g.avg_exam)
            : "",
        final:
          g.final_score !== undefined && g.final_score !== null
            ? String(g.final_score)
            : "",
      };
    }
    setExistingGrades(mapByStudent);
    setDrafts(nextDrafts);
  }, [allGrades, subjectId, semester]);

  const filteredStudents = useMemo(() => {
    if (!classFilter) return students;
    const clsName = classes.find((c) => c.id === classFilter)?.name.toLowerCase();
    return students.filter(
      (s) =>
        s.class_id === classFilter ||
        (clsName && (s.class_name || "").toLowerCase() === clsName),
    );
  }, [students, classFilter, classes]);

  const filteredReportCards = useMemo(() => {
    const semTarget = semester.trim().toLowerCase();
    const clsName = classFilter
      ? classes.find((c) => c.id === classFilter)?.name.toLowerCase()
      : "";
    return reportCards.filter((rc) => {
      if (semTarget && (rc.semester || "Ganjil").trim().toLowerCase() !== semTarget) {
        return false;
      }
      if (clsName && (rc.class_name || "").toLowerCase() !== clsName) {
        return false;
      }
      return true;
    });
  }, [reportCards, semester, classFilter, classes]);

  async function handleQuickCreateSubject(e: React.FormEvent) {
    e.preventDefault();
    if (!newSubjName.trim()) return;
    setCreatingSubj(true);
    setFeedback(null);
    try {
      const created = await api<{ id?: string }>("/subjects", {
        method: "POST",
        body: JSON.stringify({
          name: newSubjName.trim(),
          code: newSubjName.trim().slice(0, 6).toUpperCase().replace(/\s+/g, ""),
        }),
      });
      setNewSubjName("");
      await loadData();
      if (created?.id) setSubjectId(created.id);
      setFeedback({ type: "ok", text: "Mata pelajaran berhasil ditambahkan." });
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal menambah mata pelajaran",
      });
    } finally {
      setCreatingSubj(false);
    }
  }

  function updateField(studentId: string, field: keyof ScoreDraft, value: string) {
    setDrafts((prev) => {
      const cur = prev[studentId] ?? { assignment: "", exam: "", final: "" };
      const next = { ...cur, [field]: value };
      if (field === "assignment" || field === "exam") {
        next.final = computeFinal(next.assignment, next.exam, next.final);
      }
      return { ...prev, [studentId]: next };
    });
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setFeedback(null);
    try {
      let matrix: string[][] = [];
      if (file.name.toLowerCase().endsWith(".xlsx")) {
        const buf = await file.arrayBuffer();
        matrix = await readXlsxRows(buf);
      } else {
        const text = await file.text();
        matrix = text
          .split(/\r?\n/)
          .filter((l) => l.trim() !== "")
          .map((l) => l.split(",").map((c) => c.trim().replace(/^"|"$/g, "")));
      }

      const headerIdx = matrix.findIndex((r) =>
        r.some((cell) => /^(nis|nama|avg_assignment|final_score)$/i.test((cell || "").trim())),
      );
      if (headerIdx === -1) {
        throw new Error(
          "Header kolom (NIS / Nama Siswa / avg_assignment / avg_exam) tidak ditemukan",
        );
      }

      const headers = matrix[headerIdx].map((h) => (h || "").trim().toLowerCase());
      const nisCol = headers.findIndex((h) => h === "nis");
      const nameCol = headers.findIndex((h) => h.includes("nama"));
      const subjCol = headers.findIndex((h) => h.includes("pelajaran") || h === "subject");
      const asgCol = headers.findIndex((h) => h === "avg_assignment" || h.includes("tugas"));
      const exmCol = headers.findIndex((h) => h === "avg_exam" || h.includes("ujian"));
      const finCol = headers.findIndex((h) => h === "final_score" || h.includes("akhir"));

      const activeSubjName =
        subjects.find((s) => s.id === subjectId)?.name.trim().toLowerCase() || "";

      const imported: Record<string, ScoreDraft> = {};
      let matchedCount = 0;

      for (let r = headerIdx + 1; r < matrix.length; r++) {
        const row = matrix[r];
        if (!row || row.length === 0) continue;

        if (subjCol !== -1 && activeSubjName && row[subjCol]) {
          const rowSubj = row[subjCol].trim().toLowerCase();
          if (rowSubj !== activeSubjName && matchedCount > 0) continue;
        }

        const nisVal = nisCol !== -1 ? (row[nisCol] || "").trim() : "";
        const nameVal = nameCol !== -1 ? (row[nameCol] || "").trim().toLowerCase() : "";

        const stu = students.find(
          (s) =>
            (nisVal && (s.nis || "").trim() === nisVal) ||
            (nameVal &&
              ((s.full_name || "").trim().toLowerCase() === nameVal ||
                (s.name || "").trim().toLowerCase() === nameVal)),
        );
        if (!stu) continue;

        const asg = asgCol !== -1 ? (row[asgCol] || "").trim() : "";
        const exm = exmCol !== -1 ? (row[exmCol] || "").trim() : "";
        const rawFin = finCol !== -1 ? (row[finCol] || "").trim() : "";
        const fin = computeFinal(asg, exm, rawFin);

        if (asg || exm || fin) {
          imported[stu.id] = { assignment: asg, exam: exm, final: fin };
          matchedCount++;
        }
      }

      if (matchedCount === 0) {
        throw new Error(
          "Tidak ada baris siswa pada file yang cocok dengan NIS/Nama siswa di sistem.",
        );
      }

      setDrafts((prev) => ({ ...prev, ...imported }));
      setFeedback({
        type: "ok",
        text: `${matchedCount} baris nilai berhasil dimuat dari "${file.name}". Klik Simpan Nilai Rapor untuk menerbitkan ke rapor siswa.`,
      });
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal membaca file Excel/CSV",
      });
    }
  }

  async function handleSaveRapor() {
    if (!subjectId) {
      setFeedback({
        type: "err",
        text: "Pilih atau tambahkan Mata Pelajaran terlebih dahulu.",
      });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const targetIds = new Set(filteredStudents.map((s) => s.id));
      const items = Object.entries(drafts)
        .filter(
          ([student_id, d]) =>
            targetIds.has(student_id) &&
            (d.final.trim() !== "" ||
              d.assignment.trim() !== "" ||
              d.exam.trim() !== ""),
        )
        .map(([student_id, d]) => {
          const asg = d.assignment.trim() !== "" ? Number(d.assignment) : undefined;
          const exm = d.exam.trim() !== "" ? Number(d.exam) : undefined;
          const finStr = computeFinal(d.assignment, d.exam, d.final);
          const fin = finStr.trim() !== "" ? Number(finStr) : undefined;
          return {
            student_id,
            subject_id: subjectId,
            semester: semester.trim() || "Ganjil",
            ...(asg !== undefined ? { avg_assignment: asg } : {}),
            ...(exm !== undefined ? { avg_exam: exm } : {}),
            ...(fin !== undefined ? { final_score: fin } : {}),
          };
        });

      if (items.length === 0) {
        throw new Error("Isi minimal satu nilai rapor siswa terlebih dahulu");
      }

      await api("/grades/bulk", {
        method: "POST",
        body: JSON.stringify({
          subject_id: subjectId,
          semester: semester.trim() || "Ganjil",
          grades: items,
        }),
      });
      setFeedback({
        type: "ok",
        text: `Berhasil menyimpan ${items.length} nilai rapor siswa. Data otomatis tampil di Rapor Siswa.`,
      });
      await loadData();
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal menyimpan nilai rapor",
      });
    } finally {
      setSaving(false);
    }
  }

  const handleOpenDetail = useCallback(async (card: ReportCardSummary) => {
    setLoadingDetailId(card.student_id);
    setFeedback(null);
    try {
      const semQuery = card.semester
        ? `?semester=${encodeURIComponent(card.semester)}`
        : "";
      const detail = await api<ReportCardSummary>(
        `/report-cards/${card.student_id}${semQuery}`,
      );
      setDetailModal({ ...card, ...detail });
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal memuat detail rapor",
      });
    } finally {
      setLoadingDetailId("");
    }
  }, []);

  const handleDownloadRapor = useCallback(async (card: ReportCardSummary) => {
    setDownloadingId(card.student_id);
    setFeedback(null);
    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("aksara_token") : null;
      const semQuery = card.semester
        ? `?semester=${encodeURIComponent(card.semester)}`
        : "";
      const resp = await fetch(
        `${API_URL}/report-cards/${card.student_id}/pdf${semQuery}`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        },
      );
      if (!resp.ok) throw new Error("Gagal mengunduh dokumen rapor");
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const safeName = (card.student_name || "siswa").toLowerCase().replace(/\s+/g, "-");
      a.download = `rapor-${safeName}-${(card.semester || "semester").toLowerCase()}.html`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal mengunduh dokumen rapor",
      });
    } finally {
      setDownloadingId("");
    }
  }, []);

  const avgClassRapor = useMemo(() => {
    if (filteredReportCards.length === 0) return "0.0";
    const sum = filteredReportCards.reduce((acc, c) => acc + Number(c.average_score || 0), 0);
    return (sum / filteredReportCards.length).toFixed(1);
  }, [filteredReportCards]);

  const passedCount = useMemo(
    () => filteredReportCards.filter((c) => Number(c.average_score || 0) >= 75).length,
    [filteredReportCards],
  );

  const rekapColumns: Column<ReportCardSummary>[] = useMemo(
    () => [
      {
        key: "student_name",
        header: "Nama Siswa",
        render: (r) => (
          <div>
            <p className="font-semibold text-ink">{r.student_name}</p>
            <p className="text-xs text-muted">{r.class_name || "-"}</p>
          </div>
        ),
      },
      {
        key: "semester",
        header: "Semester",
        render: (r) => <Badge tone="muted">{r.semester || "Ganjil"}</Badge>,
      },
      {
        key: "subjects_count",
        header: "Mapel Dinilai",
        render: (r) => (
          <span className="text-xs font-medium text-ink">
            {r.subjects_count ?? r.items?.length ?? 0} mapel
          </span>
        ),
      },
      {
        key: "average_score",
        header: "Rata-rata Rapor",
        render: (r) => (
          <span className="font-semibold text-ink">
            {Number(r.average_score ?? 0).toFixed(2)}
          </span>
        ),
      },
      {
        key: "letter_grade",
        header: "Predikat",
        render: (r) => (
          <Badge tone={Number(r.average_score ?? 0) >= 75 ? "success" : "accent"}>
            {r.letter_grade || "-"}
          </Badge>
        ),
      },
      {
        key: "actions",
        header: "Aksi",
        render: (r) => (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              disabled={loadingDetailId === r.student_id}
              onClick={() => void handleOpenDetail(r)}
            >
              <Icon icon="solar:eye-bold-duotone" width={16} height={16} />
              {loadingDetailId === r.student_id ? "Memuat..." : "Detail Rapor"}
            </Button>
            <Button
              variant="secondary"
              disabled={downloadingId === r.student_id}
              onClick={() => void handleDownloadRapor(r)}
            >
              <Icon icon="solar:download-minimalistic-bold-duotone" width={16} height={16} />
              {downloadingId === r.student_id ? "Mengunduh..." : "Unduh"}
            </Button>
          </div>
        ),
      },
    ],
    [loadingDetailId, downloadingId, handleOpenDetail, handleDownloadRapor],
  );

  return (
    <div className="space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.csv"
        onChange={(e) => void handleImportFile(e)}
        className="hidden"
      />

      <PageHeader
        title="Rapor Akademik Siswa"
        description="Kelola komponen nilai rapor (Tugas, Ujian, Nilai Akhir), impor dari Excel, serta tinjau dan cetak rapor semester siswa."
        actions={
          activeTab === "input"
            ? [
                {
                  label: "Import Excel / CSV",
                  icon: "solar:file-send-bold-duotone",
                  variant: "secondary",
                  onClick: () => fileInputRef.current?.click(),
                  disabled: filteredStudents.length === 0,
                },
                {
                  label: saving ? "Menyimpan..." : "Simpan Nilai Rapor",
                  icon: "solar:diploma-bold-duotone",
                  variant: "accent",
                  onClick: () => void handleSaveRapor(),
                  disabled: saving || filteredStudents.length === 0,
                },
              ]
            : [
                {
                  label: "Muat Ulang",
                  icon: "solar:refresh-bold-duotone",
                  variant: "secondary",
                  onClick: () => void loadData(),
                },
              ]
        }
      />

      {feedback ? (
        <div
          className={`soft-panel rounded-2xl p-4 text-sm font-medium ${
            feedback.type === "ok"
              ? "bg-success/10 text-success"
              : "bg-danger/10 text-danger"
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("input")}
          className={`rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
            activeTab === "input"
              ? "bg-[#126AC8] text-white shadow-xs" : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8] hover:text-white"
          }`}
        >
          Input Nilai Rapor
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("rekap")}
          className={`rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
            activeTab === "rekap"
              ? "bg-[#126AC8] text-white shadow-xs" : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8] hover:text-white"
          }`}
        >
          Rekap & Cetak Rapor ({filteredReportCards.length})
        </button>
      </div>

      {!loading && subjects.length === 0 && activeTab === "input" ? (
        <form
          onSubmit={(e) => void handleQuickCreateSubject(e)}
          className="soft-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/40 bg-accent/10 p-4 text-sm"
        >
          <span className="font-medium text-ink">
            Belum ada Mata Pelajaran. Tambahkan minimal 1 mapel agar nilai rapor bisa disimpan:
          </span>
          <div className="flex items-center gap-2">
            <input
              required
              value={newSubjName}
              onChange={(e) => setNewSubjName(e.target.value)}
              placeholder="Contoh: Matematika"
              className="rounded-xl border border-line bg-white px-3 py-1.5 text-xs text-[#126AC8]"
            />
            <Button type="submit" disabled={creatingSubj}>
              {creatingSubj ? "Menyimpan..." : "Tambah Mapel"}
            </Button>
          </div>
        </form>
      ) : null}

      <div className="soft-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 text-sm text-muted">
        <div className="flex items-center gap-3">
          <Icon
            icon="solar:info-circle-bold-duotone"
            width={20}
            height={20}
            className="text-sea"
          />
          <span>
            {activeTab === "input"
              ? "Nilai Akhir Rapor otomatis dihitung (40% Tugas + 60% Ujian) atau dapat diubah langsung."
              : "Pilih kelas dan semester untuk meninjau rekap rapor atau mengunduh dokumen rapor siswa."}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {classes.length > 0 ? (
            <label className="flex items-center gap-2 text-ink">
              <span className="text-xs font-medium text-muted">Kelas</span>
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="rounded-xl border border-line bg-surface px-3 py-1.5 text-xs outline-none ring-sea focus:ring-2"
              >
                <option value="">Semua Kelas</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {activeTab === "input" && subjects.length > 0 ? (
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
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="rounded-xl border border-line bg-surface px-3 py-1.5 text-xs outline-none ring-sea focus:ring-2"
            >
              <option value="Ganjil">Ganjil</option>
              <option value="Genap">Genap</option>
            </select>
          </label>
        </div>
      </div>

      {activeTab === "input" ? (
        loading ? (
          <div className="soft-panel rounded-2xl p-6 text-sm text-muted">
            Memuat data siswa & nilai rapor...
          </div>
        ) : (
          <DataTable<StudentItem>
            rows={filteredStudents}
            rowKey={(row) => row.id}
            emptyTitle="Tidak ada siswa pada filter kelas ini"
            emptyDescription="Pilih 'Semua Kelas' atau tambahkan siswa ke kelas tersebut."
            columns={[
              {
                key: "nis",
                header: "NIS",
                render: (row) => row.nis || "-",
              },
              {
                key: "name",
                header: "Nama Siswa",
                render: (row) => (
                  <span className="font-medium text-ink">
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
                key: "assignment",
                header: "Rata-rata Tugas",
                render: (row) => (
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.1"
                    value={drafts[row.id]?.assignment ?? ""}
                    onChange={(e) =>
                      updateField(row.id, "assignment", e.target.value)
                    }
                    placeholder="0–100"
                    className="w-24 rounded-xl border border-line bg-surface px-2.5 py-1.5 text-sm outline-none ring-sea focus:ring-2"
                  />
                ),
              },
              {
                key: "exam",
                header: "Rata-rata Ujian",
                render: (row) => (
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.1"
                    value={drafts[row.id]?.exam ?? ""}
                    onChange={(e) => updateField(row.id, "exam", e.target.value)}
                    placeholder="0–100"
                    className="w-24 rounded-xl border border-line bg-surface px-2.5 py-1.5 text-sm outline-none ring-sea focus:ring-2"
                  />
                ),
              },
              {
                key: "final",
                header: "Nilai Akhir Rapor",
                render: (row) => (
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.1"
                    value={drafts[row.id]?.final ?? ""}
                    onChange={(e) => updateField(row.id, "final", e.target.value)}
                    placeholder="0–100"
                    className="w-24 rounded-xl border border-line bg-surface px-2.5 py-1.5 text-sm font-semibold outline-none ring-sea focus:ring-2"
                  />
                ),
              },
              {
                key: "grade",
                header: "Predikat",
                render: (row) => (
                  <Badge tone="sea">
                    {gradeLetter(drafts[row.id]?.final ?? "")}
                  </Badge>
                ),
              },
              {
                key: "status",
                header: "Status Rapor",
                render: (row) =>
                  existingGrades[row.id]?.id ? (
                    <Badge tone="success">Terbit di Rapor</Badge>
                  ) : (
                    <span className="text-xs text-muted">Belum disimpan</span>
                  ),
              },
            ]}
          />
        )
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Total Siswa Memiliki Rapor"
              value={String(filteredReportCards.length)}
              icon="solar:users-group-rounded-bold-duotone"
              tone="sea"
            />
            <StatCard
              label="Rata-rata Rapor Kelas"
              value={avgClassRapor}
              icon="solar:medal-ribbons-star-bold-duotone"
              tone="accent"
            />
            <StatCard
              label="Tuntas KKM (≥ 75)"
              value={`${passedCount} / ${filteredReportCards.length}`}
              icon="solar:check-circle-bold-duotone"
              tone="success"
            />
          </div>

          {!loading && filteredReportCards.length === 0 ? (
            <EmptyHint
              title="Belum ada data rapor pada semester/kelas ini"
              description="Buka tab Input Nilai Rapor untuk mengisi atau mengimpor nilai mata pelajaran siswa terlebih dahulu."
            />
          ) : (
            <DataTable<ReportCardSummary>
              columns={rekapColumns}
              rows={filteredReportCards}
              rowKey={(r) => `${r.student_id}-${r.semester}`}
              loading={loading}
            />
          )}
        </div>
      )}

      {/* Modal Detail Rapor Siswa */}
      {detailModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#126AC8] text-white shadow-xs/40 p-4 backdrop-blur-xs"
          onClick={() => setDetailModal(null)}
        >
          <div
            className="w-full max-w-3xl space-y-4 rounded-2xl border border-line bg-white p-6 shadow-xl text-[#126AC8]"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h3 className="text-lg font-bold text-ink">
                {`Rapor Semester ${detailModal.semester} — ${detailModal.student_name}`}
              </h3>
              <p className="text-xs text-muted">
                {`${detailModal.class_name ? `Kelas ${detailModal.class_name} · ` : ""}Rata-rata ${Number(detailModal.average_score ?? 0).toFixed(2)} (${detailModal.letter_grade || "-"})${detailModal.rank ? ` · Peringkat ${detailModal.rank}/${detailModal.class_size ?? "-"}` : ""}`}
              </p>
            </div>
            <DataTable<ReportSubjectItem>
              rows={detailModal.items ?? []}
              rowKey={(r) => r.subject_id || r.subject_name}
              emptyTitle="Belum ada rincian mata pelajaran"
              columns={[
                {
                  key: "subject_name",
                  header: "Mata Pelajaran",
                  render: (r) => (
                    <span className="font-semibold text-ink">{r.subject_name}</span>
                  ),
                },
                {
                  key: "avg_assignment",
                  header: "Tugas",
                  render: (r) => Number(r.avg_assignment ?? 0).toFixed(1),
                },
                {
                  key: "avg_exam",
                  header: "Ujian",
                  render: (r) => Number(r.avg_exam ?? 0).toFixed(1),
                },
                {
                  key: "final_score",
                  header: "Nilai Akhir",
                  render: (r) => (
                    <span className="font-semibold text-ink">
                      {Number(r.final_score ?? 0).toFixed(1)}
                    </span>
                  ),
                },
                {
                  key: "letter_grade",
                  header: "Predikat",
                  render: (r) => <Badge tone="sea">{r.letter_grade || "-"}</Badge>,
                },
              ]}
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDetailModal(null)}>
                Tutup
              </Button>
              <Button
                disabled={downloadingId === detailModal.student_id}
                onClick={() => void handleDownloadRapor(detailModal)}
              >
                <Icon icon="solar:file-download-bold-duotone" width={18} height={18} />
                Unduh Rapor
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

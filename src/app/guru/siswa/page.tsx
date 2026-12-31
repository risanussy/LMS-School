"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { PageHeader } from "@/components/ui/PageHeader";
import { fetchChoices } from "@/lib/api";

type StudentRow = {
  id: string;
  nis?: string;
  full_name?: string;
  name?: string;
  class_id?: string;
  class_name?: string;
  parent_name?: string;
  status?: string;
};

type ClassRow = {
  id: string;
  name: string;
};

function getClassLabel(row: StudentRow, classMap: Record<string, string>): string {
  return (
    row.class_name?.trim() ||
    (row.class_id ? classMap[row.class_id]?.trim() : "") ||
    "Tanpa Kelas"
  );
}

export default function GuruSiswaPage() {
  const [rows, setRows] = useState<StudentRow[]>([]);
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [classMap, setClassMap] = useState<Record<string, string>>({});
  const [selectedClass, setSelectedClass] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [studentList, classList] = await Promise.all([
          fetchChoices<StudentRow>("/students"),
          fetchChoices<ClassRow>("/classes").catch(() => []),
        ]);
        if (!active) return;
        const map: Record<string, string> = {};
        for (const c of classList) map[c.id] = c.name;
        setClasses(classList);
        setClassMap(map);
        setRows(studentList);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Gagal memuat data siswa");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const classOptions = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>();

    for (const c of classes) {
      const label = c.name?.trim();
      if (!label) continue;
      const key = label.toLowerCase();
      if (!counts.has(key)) counts.set(key, { label, count: 0 });
    }

    for (const row of rows) {
      const label = getClassLabel(row, classMap);
      const key = label.toLowerCase();
      const prev = counts.get(key);
      if (prev) {
        prev.count += 1;
      } else {
        counts.set(key, { label, count: 1 });
      }
    }

    return Array.from(counts.entries())
      .map(([key, val]) => ({ key, ...val }))
      .sort((a, b) => a.label.localeCompare(b.label, "id"));
  }, [classes, rows, classMap]);

  const filteredRows = useMemo(() => {
    if (!selectedClass) return rows;
    return rows.filter(
      (row) => getClassLabel(row, classMap).toLowerCase() === selectedClass,
    );
  }, [rows, classMap, selectedClass]);

  const activeClassLabel =
    classOptions.find((c) => c.key === selectedClass)?.label || "";

  return (
    <div>
      <PageHeader
        title="Siswa"
        description="Daftar siswa dari kelas yang Anda ampu."
      />

      {error ? (
        <div className="soft-panel mb-4 rounded-2xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="soft-panel rounded-2xl p-6 text-sm text-muted">Memuat data siswa...</div>
      ) : rows.length === 0 ? (
        <EmptyHint
          title="Belum ada siswa"
          description="Data siswa dari kelas yang Anda ampu belum tersedia."
        />
      ) : (
        <>
          <div className="soft-panel mb-6 space-y-4 rounded-2xl p-5">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-3">
                  <span className="text-sm font-medium text-ink">Kelas</span>
                  <select
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                    className="rounded-xl border border-line bg-surface px-3 py-2 text-sm outline-none ring-sea focus:ring-2"
                  >
                    <option value="">Semua Kelas ({rows.length})</option>
                    {classOptions.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label} ({opt.count})
                      </option>
                    ))}
                  </select>
                </label>

                {selectedClass ? (
                  <button
                    type="button"
                    onClick={() => setSelectedClass("")}
                    className="cursor-pointer rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-muted transition hover:bg-[#EAF3FD] hover:text-[#126AC8]"
                  >
                    Reset
                  </button>
                ) : null}
              </div>

              <Badge tone="sea">
                Menampilkan {filteredRows.length} dari {rows.length} siswa
              </Badge>
            </div>

            {classOptions.length > 0 && classOptions.length <= 10 ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedClass("")}
                  className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    selectedClass === ""
                      ? "bg-[#126AC8] text-white"
                      : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8]/15"
                  }`}
                >
                  Semua Kelas ({rows.length})
                </button>
                {classOptions.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSelectedClass(opt.key)}
                    className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      selectedClass === opt.key
                        ? "bg-[#126AC8] text-white"
                        : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8]/15"
                    }`}
                  >
                    {opt.label} ({opt.count})
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {filteredRows.length === 0 ? (
            <EmptyHint
              title="Belum ada siswa di kelas ini"
              description={`Tidak ditemukan data siswa untuk kelas ${activeClassLabel || "yang dipilih"}.`}
            />
          ) : (
            <DataTable
              rows={filteredRows}
              rowKey={(row) => row.id}
              columns={[
                {
                  key: "name",
                  header: "Nama",
                  render: (row) => {
                    const displayName = row.full_name || row.name || "Siswa";
                    return (
                      <div className="flex min-w-[200px] items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 aspect-square items-center justify-center rounded-full bg-sea/10 text-sm font-semibold uppercase text-sea">
                          {displayName.charAt(0)}
                        </span>
                        <span className="min-w-0 font-medium leading-snug">{displayName}</span>
                      </div>
                    );
                  },
                },
                { key: "nis", header: "NIS", render: (row) => <span className="whitespace-nowrap">{row.nis || "-"}</span> },
                {
                  key: "className",
                  header: "Kelas",
                  render: (row) => (
                    <span className="inline-flex whitespace-nowrap">
                      <Badge tone="sea">
                        {row.class_name || (row.class_id ? classMap[row.class_id] : undefined) || "-"}
                      </Badge>
                    </span>
                  ),
                },
                { key: "parent", header: "Orang Tua", render: (row) => row.parent_name || "-" },
                {
                  key: "status",
                  header: "Status",
                  render: (row) => {
                    const st = row.status || "Aktif";
                    const isActive = st.toLowerCase() === "aktif" || st.toLowerCase() === "active";
                    return <span className="inline-flex whitespace-nowrap"><Badge tone={isActive ? "success" : "muted"}>{st}</Badge></span>;
                  },
                },
              ]}
            />
          )}
        </>
      )}
    </div>
  );
}

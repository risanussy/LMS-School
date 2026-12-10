"use client";

import { useEffect, useState } from "react";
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

export default function GuruSiswaPage() {
  const [rows, setRows] = useState<StudentRow[]>([]);
  const [classMap, setClassMap] = useState<Record<string, string>>({});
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
        <DataTable
          rows={rows}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "name",
              header: "Nama",
              render: (row) => {
                const displayName = row.full_name || row.name || "Siswa";
                return (
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sea/10 text-sm font-semibold text-sea">
                      {displayName.charAt(0)}
                    </span>
                    <span className="font-medium">{displayName}</span>
                  </div>
                );
              },
            },
            { key: "nis", header: "NIS", render: (row) => row.nis || "-" },
            {
              key: "className",
              header: "Kelas",
              render: (row) => (
                <Badge tone="sea">
                  {row.class_name || (row.class_id ? classMap[row.class_id] : undefined) || "-"}
                </Badge>
              ),
            },
            { key: "parent", header: "Orang Tua", render: (row) => row.parent_name || "-" },
            {
              key: "status",
              header: "Status",
              render: (row) => {
                const st = row.status || "Aktif";
                const isActive = st.toLowerCase() === "aktif" || st.toLowerCase() === "active";
                return <Badge tone={isActive ? "success" : "muted"}>{st}</Badge>;
              },
            },
          ]}
        />
      )}
    </div>
  );
}

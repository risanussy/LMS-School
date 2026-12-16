"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { api } from "@/lib/api";
import { roleLabels } from "@/lib/navigation";
import type { Role } from "@/lib/types";

type ChildItem = {
  name?: string;
  class_name?: string;
  school_name?: string;
};

type ProfileDetailResponse = {
  user_id: string;
  full_name: string;
  email: string;
  phone: string;
  role: string;
  school_name?: string;
  class_name?: string;
  parent_name?: string;
  homeroom_teacher_name?: string;
  homeroom_class_name?: string;
  child_name?: string;
  child_school_name?: string;
  children?: ChildItem[];
};

type FieldItem = {
  label: string;
  value: string;
  icon: string;
  copyable?: boolean;
};

export function RoleProfileView({ role }: { role: Role }) {
  const [data, setData] = useState<ProfileDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api<ProfileDetailResponse>("/auth/profile-detail");
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data profil");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const initials = useMemo(() => {
    const clean = (data?.full_name || "").trim();
    if (!clean) return "AK";
    const parts = clean.split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }, [data?.full_name]);

  const fields: FieldItem[] = useMemo(() => {
    if (!data) return [];
    const fallback = (val?: string, emptyText = "Belum diatur") =>
      val && val.trim() !== "" ? val.trim() : emptyText;

    if (role === "admin") {
      return [
        {
          label: "User ID",
          value: fallback(data.user_id, "—"),
          icon: "solar:key-square-bold-duotone",
          copyable: true,
        },
        {
          label: "Nama",
          value: fallback(data.full_name),
          icon: "solar:user-id-bold-duotone",
        },
        {
          label: "Email",
          value: fallback(data.email),
          icon: "solar:letter-bold-duotone",
        },
        {
          label: "Nomor Handphone",
          value: fallback(data.phone),
          icon: "solar:phone-bold-duotone",
        },
      ];
    }

    if (role === "siswa") {
      return [
        {
          label: "User ID",
          value: fallback(data.user_id, "—"),
          icon: "solar:key-square-bold-duotone",
          copyable: true,
        },
        {
          label: "Nama",
          value: fallback(data.full_name),
          icon: "solar:user-id-bold-duotone",
        },
        {
          label: "Email",
          value: fallback(data.email),
          icon: "solar:letter-bold-duotone",
        },
        {
          label: "Kelas",
          value: fallback(data.class_name, "Belum ditentukan"),
          icon: "solar:buildings-2-bold-duotone",
        },
        {
          label: "Nama Wali Murid",
          value: fallback(data.parent_name, "Belum terhubung"),
          icon: "solar:users-group-two-rounded-bold-duotone",
        },
        {
          label: "Nama Wali Kelas",
          value: fallback(data.homeroom_teacher_name, "Belum ditentukan"),
          icon: "solar:user-check-bold-duotone",
        },
        {
          label: "Nomor Handphone",
          value: fallback(data.phone),
          icon: "solar:phone-bold-duotone",
        },
        {
          label: "Asal Sekolah",
          value: fallback(data.school_name, "Belum ditentukan"),
          icon: "solar:square-academic-cap-bold-duotone",
        },
      ];
    }

    if (role === "guru") {
      return [
        {
          label: "User ID",
          value: fallback(data.user_id, "—"),
          icon: "solar:key-square-bold-duotone",
          copyable: true,
        },
        {
          label: "Nama",
          value: fallback(data.full_name),
          icon: "solar:user-id-bold-duotone",
        },
        {
          label: "Email",
          value: fallback(data.email),
          icon: "solar:letter-bold-duotone",
        },
        {
          label: "Jadi Wali Kelas Apa?",
          value: fallback(data.homeroom_class_name, "Bukan wali kelas"),
          icon: "solar:chalkboard-bold-duotone",
        },
        {
          label: "Nomor Handphone",
          value: fallback(data.phone),
          icon: "solar:phone-bold-duotone",
        },
        {
          label: "Asal Sekolah Anak",
          value: fallback(data.child_school_name || data.school_name, "Belum ditentukan"),
          icon: "solar:square-academic-cap-bold-duotone",
        },
      ];
    }

    // Orang Tua
    return [
      {
        label: "User ID",
        value: fallback(data.user_id, "—"),
        icon: "solar:key-square-bold-duotone",
        copyable: true,
      },
      {
        label: "Nama",
        value: fallback(data.full_name),
        icon: "solar:user-id-bold-duotone",
      },
      {
        label: "Email",
        value: fallback(data.email),
        icon: "solar:letter-bold-duotone",
      },
      {
        label: "Nama Anak",
        value: fallback(data.child_name, "Belum terhubung"),
        icon: "solar:users-group-rounded-bold-duotone",
      },
      {
        label: "Nomor Handphone",
        value: fallback(data.phone),
        icon: "solar:phone-bold-duotone",
      },
      {
        label: "Asal Sekolah Anak",
        value: fallback(data.child_school_name || data.school_name, "Belum ditentukan"),
        icon: "solar:square-academic-cap-bold-duotone",
      },
    ];
  }, [data, role]);

  async function handleCopyId(val: string) {
    try {
      await navigator.clipboard.writeText(val);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore clipboard error */
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Profil ${roleLabels[role]}`}
        description="Informasi identitas akun dan keterkaitan akademik."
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
        <div className="soft-panel rounded-2xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="soft-panel rounded-2xl p-6 text-sm text-muted">
          Memuat informasi profil...
        </div>
      ) : data ? (
        <>
          {/* Kartu Header Identitas */}
          <div className="soft-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#126AC8] text-xl font-bold text-white shadow-sm">
                {initials}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-xl font-bold text-ink">
                    {data.full_name || "Pengguna"}
                  </h2>
                  <Badge tone="sea">{roleLabels[role]}</Badge>
                </div>
                <p className="mt-1 text-sm text-muted">{data.email || "—"}</p>
              </div>
            </div>
          </div>

          {/* Grid Rincian Profil Spesifik Role */}
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((item) => (
              <div
                key={item.label}
                className="soft-panel flex items-start justify-between gap-3 rounded-2xl p-4"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sea/10 text-sea">
                    <Icon icon={item.icon} width={20} height={20} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-muted">{item.label}</p>
                    <p
                      className={`mt-1 break-all text-sm font-semibold text-ink ${
                        item.copyable ? "font-mono text-xs" : ""
                      }`}
                    >
                      {item.value}
                    </p>
                  </div>
                </div>

                {item.copyable && item.value !== "—" ? (
                  <button
                    type="button"
                    onClick={() => void handleCopyId(item.value)}
                    className="shrink-0 rounded-lg border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold text-sea hover:bg-[#126AC8] hover:text-white"
                    title="Salin User ID"
                  >
                    {copied ? "Tersalin" : "Salin"}
                  </button>
                ) : null}
              </div>
            ))}
          </div>

          {/* Daftar Rincian Anak jika Orang Tua memiliki lebih dari 1 anak */}
          {role === "orang-tua" && data.children && data.children.length > 1 ? (
            <div className="soft-panel space-y-3 rounded-2xl p-5">
              <h3 className="font-display text-base font-bold text-ink">
                Daftar Anak Terhubung ({data.children.length})
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {data.children.map((child, idx) => (
                  <div
                    key={`${child.name}-${idx}`}
                    className="rounded-xl border border-line bg-surface p-3.5"
                  >
                    <p className="text-sm font-bold text-ink">{child.name || "—"}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      Kelas: {child.class_name || "Belum ditentukan"}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      Asal Sekolah: {child.school_name || "Belum ditentukan"}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

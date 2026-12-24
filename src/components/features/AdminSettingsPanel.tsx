"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { SettingsForm } from "@/components/ui/SettingsForm";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { LanguageToggle } from "@/components/ui/LanguageToggle";

type TabKey = "profil" | "tema" | "rbac";

type RoleItem = {
  id: string;
  label: string;
  description: string;
  isSystem?: boolean;
};

const STORAGE_RBAC = "lms_admin_rbac";

const DEFAULT_ROLES: RoleItem[] = [
  { id: "admin", label: "Admin Sekolah", description: "Akses penuh seluruh modul dan konfigurasi.", isSystem: true },
  { id: "guru", label: "Guru", description: "Kelola kelas, materi, absensi, ujian, dan nilai.", isSystem: true },
  { id: "siswa", label: "Siswa", description: "Lihat jadwal, materi, kumpulkan tugas, dan ikuti ujian.", isSystem: true },
  { id: "orang_tua", label: "Orang Tua", description: "Pantau kehadiran, nilai, dan tagihan anak.", isSystem: true },
];

const MODULES = [
  { key: "dashboard", label: "Dashboard" },
  { key: "users", label: "Pengguna & Akun" },
  { key: "academic", label: "Kelas, Mapel & Jadwal" },
  { key: "attendance", label: "Absensi & QR" },
  { key: "exams", label: "Ujian & Auto Grade" },
  { key: "question_bank", label: "Bank Soal" },
  { key: "finance", label: "Keuangan & Tagihan" },
  { key: "reports", label: "Laporan" },
  { key: "settings", label: "Pengaturan & RBAC" },
];

const DEFAULT_PERMS: Record<string, Record<string, boolean>> = {
  admin: Object.fromEntries(MODULES.map((m) => [m.key, true])),
  guru: {
    dashboard: true,
    users: false,
    academic: true,
    attendance: true,
    exams: true,
    question_bank: true,
    finance: false,
    reports: true,
    settings: false,
  },
  siswa: {
    dashboard: true,
    users: false,
    academic: true,
    attendance: true,
    exams: true,
    question_bank: false,
    finance: false,
    reports: false,
    settings: false,
  },
  orang_tua: {
    dashboard: true,
    users: false,
    academic: true,
    attendance: true,
    exams: false,
    question_bank: false,
    finance: true,
    reports: true,
    settings: false,
  },
};

export function AdminSettingsPanel() {
  const [tab, setTab] = useState<TabKey>("profil");
  const [roles, setRoles] = useState<RoleItem[]>(DEFAULT_ROLES);
  const [perms, setPerms] = useState<Record<string, Record<string, boolean>>>(DEFAULT_PERMS);
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDesc, setNewRoleDesc] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedRbac = localStorage.getItem(STORAGE_RBAC);
      if (savedRbac) {
        const parsed = JSON.parse(savedRbac) as {
          roles?: RoleItem[];
          perms?: Record<string, Record<string, boolean>>;
        };
        if (parsed.roles?.length) setRoles(parsed.roles);
        if (parsed.perms) setPerms(parsed.perms);
      }
    } catch {
      // ignore corrupted local storage
    }
  }, []);

  function showNotice(msg: string) {
    setNotice(msg);
    setTimeout(() => setNotice(null), 2500);
  }

  function togglePerm(roleId: string, modKey: string) {
    if (roleId === "admin" && modKey === "settings") return;
    setPerms((prev) => ({
      ...prev,
      [roleId]: {
        ...(prev[roleId] ?? {}),
        [modKey]: !prev[roleId]?.[modKey],
      },
    }));
  }

  function handleAddRole() {
    const label = newRoleName.trim();
    if (!label) return;
    const id = label.toLowerCase().replace(/[^a-z0-9]+/g, "_");
    if (roles.some((r) => r.id === id)) {
      showNotice(`Role "${label}" sudah ada.`);
      return;
    }
    setRoles((prev) => [
      ...prev,
      { id, label, description: newRoleDesc.trim() || "Role kustom sekolah." },
    ]);
    setPerms((prev) => ({
      ...prev,
      [id]: Object.fromEntries(MODULES.map((m) => [m.key, m.key === "dashboard"])),
    }));
    setNewRoleName("");
    setNewRoleDesc("");
  }

  function handleRemoveRole(roleId: string) {
    setRoles((prev) => prev.filter((r) => r.id !== roleId));
    setPerms((prev) => {
      const next = { ...prev };
      delete next[roleId];
      return next;
    });
  }

  function handleSaveRbac() {
    localStorage.setItem(STORAGE_RBAC, JSON.stringify({ roles, perms }));
    showNotice("Konfigurasi RBAC, role, dan permission berhasil disimpan.");
  }

  const tabs: { key: TabKey; label: string; icon: string }[] = [
    { key: "profil", label: "Profil & Keamanan", icon: "solar:user-id-bold-duotone" },
    { key: "tema", label: "Tema", icon: "solar:sun-2-bold-duotone" },
    { key: "rbac", label: "RBAC, Role & Permission", icon: "solar:shield-keyhole-bold-duotone" },
  ];

  return (
    <div className="space-y-6">
      <div className="soft-panel flex flex-wrap gap-2 rounded-2xl p-2">
        {tabs.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-sea text-white shadow-sm"
                  : "text-muted hover:bg-foam hover:text-ink"
              }`}
            >
              <Icon icon={t.icon} width={18} height={18} />
              {t.label}
            </button>
          );
        })}
      </div>

      {notice ? (
        <div className="soft-panel rounded-2xl bg-success/10 px-4 py-3 text-sm font-medium text-success">
          {notice}
        </div>
      ) : null}

      {tab === "profil" ? <SettingsForm roleLabel="Admin Sekolah" /> : null}
      {tab === "tema" ? (
        <div className="space-y-6">
          <ThemeToggle variant="panel" />
          <LanguageToggle variant="panel" />
        </div>
      ) : null}

      {tab === "rbac" ? (
        <div className="space-y-6">
          <div className="soft-panel rounded-2xl p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">Matriks Role & Permission</h2>
                <p className="text-sm text-muted">Atur hak akses tiap role ke modul LMS.</p>
              </div>
              <Button variant="primary" onClick={handleSaveRbac}>
                Simpan RBAC
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-muted">
                    <th className="py-3 pr-4 font-medium">Modul</th>
                    {roles.map((r) => (
                      <th key={r.id} className="px-3 py-3 text-center font-medium">
                        <div className="flex flex-col items-center gap-1">
                          <span className="text-ink">{r.label}</span>
                          {!r.isSystem ? (
                            <button
                              type="button"
                              onClick={() => handleRemoveRole(r.id)}
                              className="text-[11px] text-danger hover:underline"
                            >
                              Hapus
                            </button>
                          ) : null}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {MODULES.map((m) => (
                    <tr key={m.key} className="border-b border-line/60 last:border-b-0">
                      <td className="py-3 pr-4 font-medium text-ink">{m.label}</td>
                      {roles.map((r) => {
                        const checked = Boolean(perms[r.id]?.[m.key]);
                        const locked = r.id === "admin" && m.key === "settings";
                        return (
                          <td key={r.id} className="px-3 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={locked}
                              onChange={() => togglePerm(r.id, m.key)}
                              className="h-4 w-4 cursor-pointer accent-sea disabled:cursor-not-allowed disabled:opacity-50"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="soft-panel space-y-4 rounded-2xl p-6">
            <h3 className="font-display text-base font-semibold text-ink">Tambah Role Kustom</h3>
            <div className="flex flex-wrap items-end gap-3">
              <label className="min-w-[180px] flex-1 space-y-1">
                <span className="text-xs font-medium text-muted">Nama Role</span>
                <input
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  placeholder="Contoh: Wali Kelas"
                  className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink outline-none ring-sea focus:ring-2"
                />
              </label>
              <label className="min-w-[220px] flex-1 space-y-1">
                <span className="text-xs font-medium text-muted">Deskripsi</span>
                <input
                  value={newRoleDesc}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  placeholder="Hak akses khusus..."
                  className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink outline-none ring-sea focus:ring-2"
                />
              </label>
              <Button variant="ghost" onClick={handleAddRole}>
                Tambah Role
              </Button>
            </div>

            <div className="grid gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-4">
              {roles.map((r) => (
                <div key={r.id} className="rounded-xl border border-line bg-surface p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">{r.label}</p>
                    <Badge tone={r.isSystem ? "sea" : "accent"}>{r.isSystem ? "Sistem" : "Kustom"}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted">{r.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

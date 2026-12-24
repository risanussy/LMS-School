"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { api } from "@/lib/api";

const explicitEnv = process.env.NEXT_PUBLIC_APP_ENV?.toLowerCase();
const activeEnv = explicitEnv || process.env.NODE_ENV || "development";
const showQuickAccess = explicitEnv
  ? explicitEnv !== "production"
  : process.env.NODE_ENV !== "production";

const quickAccounts = [
  {
    role: "admin",
    label: "Admin",
    email: "admin@aksara.sch.id",
    icon: "solar:shield-user-bold-duotone",
  },
  {
    role: "guru",
    label: "Guru",
    email: "guru@aksara.sch.id",
    icon: "solar:user-speak-bold-duotone",
  },
  {
    role: "siswa",
    label: "Siswa",
    email: "siswa@aksara.sch.id",
    icon: "solar:square-academic-cap-bold-duotone",
  },
  {
    role: "orang-tua",
    label: "Orang Tua",
    email: "orangtua@aksara.sch.id",
    icon: "solar:users-group-two-rounded-bold-duotone",
  },
] as const;

export function RolePicker() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function loginWith(targetEmail: string, targetPassword: string) {
    setBusy(true);
    setError("");
    try {
      const result = await api<{ token: string; user: { role: string } }>(
        "/auth/login",
        {
          method: "POST",
          body: JSON.stringify({ email: targetEmail, password: targetPassword }),
        },
      );
      const role = result.user.role.replace("_", "-");
      if (!["admin", "guru", "siswa", "orang-tua"].includes(role)) {
        throw new Error("Peran akun belum didukung");
      }
      localStorage.setItem("aksara_token", result.token);
      localStorage.setItem("aksara_role", role);
      router.replace("/" + role);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal masuk");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-8 space-y-6">
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void loginWith(email, password);
        }}
      >
        <label className="block text-sm font-medium text-ink">
          Email
          <input
            required
            name="email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@aksara.sch.id"
            className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-3 text-sm font-normal text-[#126AC8] placeholder:text-muted/60 focus:border-sea focus:outline-none focus:ring-2 focus:ring-sea/15"
          />
        </label>

        <label className="block text-sm font-medium text-ink">
          Kata sandi
          <div className="relative mt-1.5">
            <input
              required
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              className="w-full rounded-xl border border-line bg-white py-3 pr-11 pl-3.5 text-sm font-normal text-[#126AC8] placeholder:text-muted/60 focus:border-sea focus:outline-none focus:ring-2 focus:ring-sea/15"
            />
            <button
              type="button"
              aria-label={
                showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"
              }
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-muted transition hover:bg-[#126AC8] hover:text-white"
            >
              <Icon
                icon={
                  showPassword
                    ? "solar:eye-closed-bold-duotone"
                    : "solar:eye-bold-duotone"
                }
                width={20}
                height={20}
              />
            </button>
          </div>
        </label>

        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
          >
            {error}
          </p>
        ) : null}

        <button
          disabled={busy}
          className="rounded-xl bg-[#126AC8] px-4 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0E56A3] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? "Memproses…" : "Masuk"}
        </button>
      </form>

      {showQuickAccess ? (
        <div className="soft-panel rounded-2xl p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Icon
                icon="solar:bolt-circle-bold-duotone"
                width={18}
                height={18}
                className="text-accent-deep"
              />
              <span className="text-xs font-semibold uppercase tracking-wider text-ink">
                Quick Access
              </span>
            </div>
            <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-accent-deep">
              {activeEnv}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {quickAccounts.map((acc) => (
              <button
                key={acc.role}
                type="button"
                disabled={busy}
                onClick={() => {
                  setEmail(acc.email);
                  setPassword("password123");
                  void loginWith(acc.email, "password123");
                }}
                className="group flex items-center gap-2.5 rounded-xl border border-line bg-white px-3 py-2.5 text-left text-[#126AC8] transition hover:border-[#126AC8] hover:bg-[#EAF3FD] focus-visible:border-[#126AC8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#126AC8]/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sea/10 text-sea">
                  <Icon icon={acc.icon} width={18} height={18} />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink">{acc.label}</p>
                  <p className="truncate text-[11px] text-muted">{acc.email}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

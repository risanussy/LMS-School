"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/Button";

export type ResetAccountOption = {
  id: string;
  label: string;
};

export function AdminPasswordResetBox({
  title = "Reset Sandi Akun (Khusus Admin)",
  sourceEndpoint,
}: {
  title?: string;
  sourceEndpoint?: string;
}) {
  const [options, setOptions] = useState<ResetAccountOption[]>([]);
  const [userId, setUserId] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!sourceEndpoint) return;
    api<unknown>(sourceEndpoint)
      .then((res) => {
        const list = Array.isArray(res)
          ? res
          : res && typeof res === "object" && Array.isArray((res as { items?: unknown[] }).items)
          ? (res as { items: unknown[] }).items
          : [];
        const mapped: ResetAccountOption[] = [];
        for (const raw of list) {
          if (!raw || typeof raw !== "object") continue;
          const obj = raw as Record<string, unknown>;
          const uid = String(obj.user_id || obj.id || "").trim();
          if (!uid) continue;
          const nama = String(obj.full_name || obj.name || "Akun");
          const email = String(obj.email || "");
          mapped.push({
            id: uid,
            label: email ? `${nama} (${email})` : `${nama} (${uid.slice(0, 8)}…)`,
          });
        }
        setOptions(mapped);
        if (mapped.length > 0) {
          setUserId((prev) => prev || mapped[0].id);
        }
      })
      .catch(() => {});
  }, [sourceEndpoint]);

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setStatus("");
    setError("");
    setBusy(true);
    try {
      await api(`/admin/users/${encodeURIComponent(userId.trim())}/password`, {
        method: "PUT",
        body: JSON.stringify({ new_password: newPassword }),
      });
      setStatus("Kata sandi berhasil direset.");
      setNewPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mereset kata sandi");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleReset} className="mt-6 rounded-2xl border border-line bg-white p-5 text-[#126AC8]">
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      <p className="mt-1 text-xs text-muted">
        Pilih akun atau masukkan ID pengguna (UUID) / email lalu tentukan kata sandi baru minimal 6 karakter.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {options.length > 0 ? (
          <select
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className="rounded border border-line bg-white px-3 py-2 text-sm text-[#126AC8]"
          >
            {options.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            placeholder="ID Pengguna (UUID) atau email"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            required
            className="rounded border border-line px-3 py-2 text-sm text-ink"
          />
        )}
        <input
          type="password"
          placeholder="Kata sandi baru (min. 6 karakter)"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
          minLength={6}
          className="rounded border border-line px-3 py-2 text-sm text-ink"
        />
        <Button type="submit" disabled={busy}>
          {busy ? "Menyimpan..." : "Reset Kata Sandi"}
        </Button>
      </div>
      {status && <p className="mt-2 text-xs text-emerald-700">{status}</p>}
      {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
    </form>
  );
}

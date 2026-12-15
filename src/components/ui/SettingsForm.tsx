"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export function SettingsForm({ roleLabel }: { roleLabel: string }) {
  const isAdmin = roleLabel.toLowerCase().includes("admin");
  const [profile, setProfile] = useState<{ full_name: string; email: string; phone?: string } | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<typeof profile>("/auth/me")
      .then(setProfile)
      .catch((e) => setMessage(e.message));
  }, []);

  const fields = isAdmin
    ? [
        ["full_name", "Nama lengkap", "text"],
        ["email", "Email", "email"],
        ["phone", "Nomor telepon", "tel"],
        ["old_password", "Kata sandi lama", "password"],
        ["new_password", "Kata sandi baru", "password"],
      ]
    : [
        ["full_name", "Nama lengkap", "text"],
        ["email", "Email", "email"],
        ["phone", "Nomor telepon", "tel"],
      ];

  return (
    <section className="max-w-2xl rounded-xl bg-white p-6 text-[#126AC8]">
      <h1 className="text-xl font-semibold">Pengaturan {roleLabel}</h1>
      {!isAdmin && (
        <p className="mt-2 text-xs text-muted">
          Perubahan kata sandi hanya dapat dilakukan oleh Admin.
        </p>
      )}
      {message && <p role="status" className="mt-2 text-sm">{message}</p>}
      {profile && (
        <form
          className="mt-4 grid gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              const body = Object.fromEntries(new FormData(e.currentTarget));
              const { old_password, new_password, ...profileBody } = body;
              await api("/users/me", { method: "PUT", body: JSON.stringify(profileBody) });
              if (isAdmin && new_password) {
                await api("/users/me/password", {
                  method: "PUT",
                  body: JSON.stringify({ old_password, new_password }),
                });
              }
              setMessage("Perubahan tersimpan.");
            } catch (err) {
              setMessage(err instanceof Error ? err.message : "Gagal menyimpan");
            } finally {
              setBusy(false);
            }
          }}
        >
          {fields.map(([name, label, type]) => (
            <label key={name}>
              {label}
              <input
                name={name}
                type={type}
                required={name === "email" || name === "full_name"}
                autoComplete={type === "password" ? "new-password" : undefined}
                defaultValue={name in profile ? String(profile[name as keyof typeof profile] || "") : ""}
                className="mt-1 block w-full rounded border p-3"
              />
            </label>
          ))}
          <button disabled={busy} className="rounded bg-foam p-3 text-sea">
            {busy ? "Menyimpan…" : "Simpan perubahan"}
          </button>
        </form>
      )}
    </section>
  );
}

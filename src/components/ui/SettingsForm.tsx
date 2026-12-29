"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { api } from "@/lib/api";

type UserProfile = {
  full_name: string;
  email: string;
  phone?: string;
};

export function SettingsForm({ roleLabel }: { roleLabel: string }) {
  const isAdmin = roleLabel.toLowerCase().includes("admin");
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});

  useEffect(() => {
    api<UserProfile>("/auth/me")
      .then(setProfile)
      .catch((e) => {
        setIsError(true);
        setMessage(e instanceof Error ? e.message : "Gagal memuat profil");
      });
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
    <section className="soft-panel max-w-2xl space-y-5 rounded-2xl p-6">
      <div>
        <h2 className="font-display text-xl font-semibold text-ink">
          Pengaturan {roleLabel}
        </h2>
        {!isAdmin ? (
          <p className="mt-1 text-xs text-muted">
            Perubahan kata sandi hanya dapat dilakukan oleh Admin Sekolah.
          </p>
        ) : (
          <p className="mt-1 text-xs text-muted">
            Perbarui identitas akun atau ganti kata sandi login Anda.
          </p>
        )}
      </div>

      {message ? (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-xl border p-3.5 text-sm font-medium ${
            isError
              ? "border-danger/25 bg-danger/10 text-danger"
              : "border-success/25 bg-success/10 text-success"
          }`}
        >
          <Icon
            icon={
              isError
                ? "solar:danger-triangle-bold-duotone"
                : "solar:check-circle-bold-duotone"
            }
            width={18}
            height={18}
          />
          <span>{message}</span>
        </div>
      ) : null}

      {!profile ? (
        <div className="h-48 animate-pulse rounded-xl bg-foam/70" />
      ) : (
        <form
          className="grid gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setMessage("");
            setIsError(false);
            try {
              const body = Object.fromEntries(new FormData(e.currentTarget));
              const { old_password, new_password, ...profileBody } = body;
              await api("/users/me", {
                method: "PUT",
                body: JSON.stringify(profileBody),
              });
              if (isAdmin && new_password) {
                await api("/users/me/password", {
                  method: "PUT",
                  body: JSON.stringify({ old_password, new_password }),
                });
              }
              setMessage("Perubahan profil berhasil disimpan.");
            } catch (err) {
              setIsError(true);
              setMessage(
                err instanceof Error ? err.message : "Gagal menyimpan perubahan",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          {fields.map(([name, label, type]) => {
            const isPassword = type === "password";
            const isPhone = name === "phone";
            const isShown = Boolean(visiblePasswords[name]);
            return (
              <label key={name} className="block text-xs font-semibold text-ink">
                {label}
                {isPassword ? (
                  <div className="relative mt-1.5">
                    <input
                      name={name}
                      type={isShown ? "text" : "password"}
                      required={name === "email" || name === "full_name"}
                      autoComplete="new-password"
                      defaultValue=""
                      className="block w-full rounded-xl border border-line bg-white py-2.5 pr-11 pl-3.5 text-sm font-normal text-ink placeholder:text-muted focus:border-[#126AC8] focus:outline-none"
                    />
                    <button
                      type="button"
                      aria-label={
                        isShown ? "Sembunyikan kata sandi" : "Lihat kata sandi"
                      }
                      onClick={() =>
                        setVisiblePasswords((prev) => ({
                          ...prev,
                          [name]: !prev[name],
                        }))
                      }
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-muted transition hover:bg-[#126AC8] hover:text-white"
                    >
                      <Icon
                        icon={
                          isShown
                            ? "solar:eye-closed-bold-duotone"
                            : "solar:eye-bold-duotone"
                        }
                        width={18}
                        height={18}
                      />
                    </button>
                  </div>
                ) : (
                  <>
                    <input
                      name={name}
                      type={type}
                      inputMode={isPhone ? "numeric" : undefined}
                      minLength={isPhone ? 10 : undefined}
                      maxLength={isPhone ? 13 : undefined}
                      pattern={isPhone ? "[0-9]{10,13}" : undefined}
                      title={isPhone ? "Hanya angka, 10–13 digit." : undefined}
                      placeholder={isPhone ? "081234567890" : undefined}
                      required={name === "email" || name === "full_name"}
                      defaultValue={
                        name in profile
                          ? String(profile[name as keyof UserProfile] || "")
                          : ""
                      }
                      onChange={
                        isPhone
                          ? (e) => {
                              const next = e.target.value
                                .replace(/\D/g, "")
                                .slice(0, 13);
                              if (e.target.value !== next) {
                                e.target.value = next;
                              }
                            }
                          : undefined
                      }
                      className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-ink placeholder:text-muted focus:border-[#126AC8] focus:outline-none"
                    />
                    {isPhone ? (
                      <span className="mt-1 block text-[11px] font-normal text-muted">
                        Hanya angka, 10–13 digit.
                      </span>
                    ) : null}
                  </>
                )}
              </label>
            );
          })}

          <div className="flex justify-end border-t border-line/70 pt-4">
            <Button type="submit" disabled={busy}>
              <Icon icon="solar:diskette-bold-duotone" width={18} height={18} />
              {busy ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}

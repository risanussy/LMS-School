"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { api, fetchChoices } from "@/lib/api";

type Thread = {
  id: string;
  subject: string;
  teacher_name?: string;
  updated_at?: string;
};

type Teacher = {
  id: string;
  full_name?: string;
  name?: string;
  subject?: string;
};

const fieldClass =
  "w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm outline-none ring-sea focus:ring-2";

export default function ParentMessagesPage() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function load() {
    setLoading(true);
    try {
      const [threadList, teacherList] = await Promise.all([
        fetchChoices<Thread>("/message-threads"),
        fetchChoices<Teacher>("/teachers").catch(() => []),
      ]);
      setThreads(threadList);
      setTeachers(teacherList);
    } catch (err) {
      setFeedback({ type: "err", text: err instanceof Error ? err.message : "Gagal memuat kotak masuk" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fd = new FormData(form);
    const teacherId = String(fd.get("teacher") || "");
    const subject = String(fd.get("subject") || "").trim();
    const body = String(fd.get("body") || "").trim();
    if (!subject || !body) return;

    setSending(true);
    setFeedback(null);
    try {
      await api("/message-threads", {
        method: "POST",
        body: JSON.stringify({
          ...(teacherId ? { teacher_id: teacherId } : {}),
          subject,
          body,
        }),
      });
      setFeedback({ type: "ok", text: "Pesan berhasil dikirim." });
      form.reset();
      await load();
    } catch (err) {
      setFeedback({ type: "err", text: err instanceof Error ? err.message : "Gagal mengirim pesan" });
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Pesan"
        description="Komunikasi dengan guru sekolah."
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="soft-panel rounded-2xl p-6 lg:col-span-2">
          <h2 className="font-display text-xl font-semibold text-ink">Kotak Masuk</h2>
          {loading ? (
            <p className="mt-4 text-sm text-muted">Memuat pesan...</p>
          ) : threads.length === 0 ? (
            <div className="mt-4">
              <EmptyHint title="Kotak masuk kosong" description="Percakapan dengan guru akan muncul di sini." />
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {threads.map((m) => (
                <li key={m.id} className="rounded-xl bg-foam/70 p-4 transition hover:bg-foam">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sea/10 text-sea">
                      <Icon icon="solar:user-speak-bold-duotone" width={20} height={20} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-ink">{m.teacher_name || "Guru"}</p>
                        <span className="shrink-0 text-xs text-muted">
                          {m.updated_at ? String(m.updated_at).slice(0, 10) : ""}
                        </span>
                      </div>
                      <p className="mt-0.5 text-sm font-medium text-ink-soft">{m.subject}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="soft-panel rounded-2xl p-6 lg:col-span-3">
          <h2 className="font-display text-xl font-semibold text-ink">Tulis Pesan Baru</h2>
          <p className="mt-1 text-sm text-muted">Kirim pertanyaan atau informasi kepada guru.</p>

          {feedback ? (
            <div
              className={`mt-4 flex items-center gap-2 rounded-xl px-4 py-3 text-sm ${
                feedback.type === "ok" ? "bg-success/10 text-success" : "bg-danger/10 text-danger"
              }`}
            >
              <Icon icon="solar:check-circle-bold-duotone" width={18} height={18} />
              {feedback.text}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-ink">Guru tujuan</span>
              {teachers.length > 0 ? (
                <select name="teacher" required defaultValue="" className={fieldClass}>
                  <option value="" disabled>
                    Pilih guru
                  </option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.full_name || t.name || t.id}
                      {t.subject ? ` — ${t.subject}` : ""}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  name="teacher"
                  className={fieldClass}
                  placeholder="ID Guru (opsional)"
                />
              )}
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-ink">Subjek</span>
              <input
                name="subject"
                required
                className={fieldClass}
                placeholder="Contoh: Perkembangan belajar anak"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-ink">Isi pesan</span>
              <textarea
                name="body"
                required
                rows={6}
                className={fieldClass}
                placeholder="Tulis pesan Anda di sini..."
              />
            </label>

            <Button type="submit" variant="accent" disabled={sending}>
              <Icon icon="solar:plain-bold-duotone" width={18} height={18} />
              {sending ? "Mengirim..." : "Kirim pesan"}
            </Button>
          </form>
        </section>
      </div>
    </div>
  );
}

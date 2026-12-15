"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { api, fetchChoices } from "@/lib/api";

type Thread = {
  id: string;
  subject: string;
  parent_name?: string;
  teacher_name?: string;
  student_name?: string;
  updated_at?: string;
};

type ThreadMessage = {
  id: string;
  sender_id?: string;
  sender_name?: string;
  sender_role?: string;
  body: string;
  created_at?: string;
};

const fieldClass =
  "flex-1 rounded-xl border border-line bg-surface px-3 py-2.5 text-sm outline-none ring-sea focus:ring-2";

export default function GuruPesanPage() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [activeId, setActiveId] = useState("");
  const [chats, setChats] = useState<ThreadMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadThreads() {
      setLoading(true);
      setError("");
      try {
        const list = await fetchChoices<Thread>("/message-threads");
        if (!active) return;
        setThreads(list);
        if (list.length > 0) setActiveId(list[0].id);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Gagal memuat kotak masuk");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadThreads();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!activeId) {
      setChats([]);
      return;
    }
    let active = true;
    async function loadMessages() {
      try {
        const list = await fetchChoices<ThreadMessage>(`/message-threads/${activeId}/messages`);
        if (!active) return;
        setChats(list);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Gagal memuat pesan");
      }
    }
    loadMessages();
    return () => {
      active = false;
    };
  }, [activeId]);

  const activeThread = threads.find((t) => t.id === activeId);

  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !activeId) return;
    setSending(true);
    setError("");
    try {
      await api(`/message-threads/${activeId}/messages`, {
        method: "POST",
        body: JSON.stringify({ body: text }),
      });
      setDraft("");
      const list = await fetchChoices<ThreadMessage>(`/message-threads/${activeId}/messages`);
      setChats(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim pesan");
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Pesan"
        description="Komunikasi dua arah dengan orang tua siswa."
      />

      {error ? (
        <div className="soft-panel mb-4 rounded-2xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="soft-panel rounded-2xl p-6 text-sm text-muted">Memuat percakapan...</div>
      ) : threads.length === 0 ? (
        <EmptyHint
          title="Belum ada percakapan"
          description="Pesan dari orang tua siswa akan tampil di sini."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          <section className="soft-panel rounded-2xl p-4 lg:col-span-2">
            <div className="flex items-center justify-between px-2 pb-3 pt-1">
              <h2 className="font-display text-xl font-semibold text-ink">Kotak Masuk</h2>
              <Badge tone="sea">{threads.length} thread</Badge>
            </div>
            <ul className="space-y-2">
              {threads.map((t) => {
                const isActive = t.id === activeId;
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => setActiveId(t.id)}
                      className={`w-full rounded-xl p-3.5 text-left transition ${
                        isActive ? "bg-foam ring-2 ring-sea" : "bg-foam/40 hover:bg-foam"
                      }`}
                    >
                      <p className="truncate text-sm font-semibold text-ink">{t.parent_name || t.subject}</p>
                      <p className="truncate text-xs text-muted">{t.subject}</p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="soft-panel flex flex-col rounded-2xl p-6 lg:col-span-3">
            {activeThread ? (
              <>
                <div className="border-b border-line pb-4">
                  <h2 className="font-display text-lg font-semibold text-ink">
                    {activeThread.parent_name || "Orang Tua"}
                  </h2>
                  <p className="text-xs text-muted">{activeThread.subject}</p>
                </div>

                <div className="my-4 flex-1 space-y-3 overflow-y-auto">
                  {chats.length === 0 ? (
                    <p className="text-sm text-muted">Belum ada pesan di thread ini.</p>
                  ) : (
                    chats.map((c) => {
                      const isGuru = (c.sender_role || "").toLowerCase() === "guru";
                      return (
                        <div key={c.id} className={`flex ${isGuru ? "justify-end" : "justify-start"}`}>
                          <div
                            className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                              isGuru ? "bg-sea text-[#0F2942]" : "bg-foam text-[#0F2942]"
                            }`}
                          >
                            <p>{c.body}</p>
                            <p className={`mt-1 text-[11px] ${isGuru ? "text-white/75" : "text-muted"}`}>
                              {c.created_at ? String(c.created_at).slice(11, 16) : ""}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <form onSubmit={send} className="flex gap-2 border-t border-line pt-4">
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Tulis balasan..."
                    className={fieldClass}
                  />
                  <Button type="submit" variant="accent" disabled={sending}>
                    <Icon icon="solar:plain-bold-duotone" width={18} height={18} />
                    {sending ? "Mengirim..." : "Kirim"}
                  </Button>
                </form>
              </>
            ) : null}
          </section>
        </div>
      )}
    </div>
  );
}

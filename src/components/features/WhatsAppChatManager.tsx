"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { api } from "@/lib/api";

type ThreadRow = {
  id: string;
  school_id?: string;
  subject?: string;
  teacher_id: string;
  teacher_name?: string;
  parent_id: string;
  parent_name?: string;
  preview?: string;
  updated_at: string;
};

type MessageRow = {
  id: string;
  thread_id: string;
  sender_id: string;
  sender_name?: string;
  body: string;
  created_at: string;
};

type ContactOption = {
  id: string;
  name: string;
  subtitle?: string;
};

type AuthMe = {
  id?: string;
  user_id?: string;
  full_name?: string;
  role?: string;
};

type Props = {
  roleMode: "parent" | "teacher";
  title?: string;
  description?: string;
};

function formatTime(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

function formatDateLabel(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function WhatsAppChatManager({
  roleMode,
  title = "Pesan",
  description = roleMode === "parent"
    ? "Komunikasi langsung dengan guru sekolah."
    : "Komunikasi langsung dengan orang tua / wali murid.",
}: Props) {
  const [me, setMe] = useState<AuthMe | null>(null);
  const [threads, setThreads] = useState<ThreadRow[]>([]);
  const [contacts, setContacts] = useState<ContactOption[]>([]);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [error, setError] = useState("");

  // Kontak aktif yang dipilih di panel kiri
  const [selectedContactId, setSelectedContactId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");

  // Riwayat gabungan semua pesan dengan kontak aktif
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Input balasan berkelanjutan
  const [draftBody, setDraftBody] = useState("");
  const [sending, setSending] = useState(false);

  // Modal mulai chat baru dengan kontak yang belum pernah dichat
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [newTargetId, setNewTargetId] = useState("");
  const [newFirstMessage, setNewFirstMessage] = useState("");
  const [creatingChat, setCreatingChat] = useState(false);

  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const myUserId = me?.id || me?.user_id || "";

  const loadThreadsAndContacts = useCallback(async () => {
    setLoadingThreads(true);
    setError("");
    try {
      const [meRes, threadRes] = await Promise.all([
        api<AuthMe | { user?: AuthMe }>("/auth/me"),
        api<{ threads?: ThreadRow[] } | ThreadRow[]>("/message-threads"),
      ]);

      const resolvedMe =
        meRes && typeof meRes === "object" && "user" in meRes && meRes.user
          ? meRes.user
          : (meRes as AuthMe);
      setMe(resolvedMe);

      const list = Array.isArray(threadRes)
        ? threadRes
        : (threadRes.threads ?? []);
      setThreads(list);

      // Muat seluruh daftar kontak sekolah (guru / orang tua) untuk modal "+ Chat Baru"
      try {
        const cRes = await api<{
          contacts?: Array<{ id?: string; user_id?: string; full_name?: string; name?: string; subtitle?: string }>;
          items?: Array<{ id?: string; user_id?: string; full_name?: string; name?: string; subtitle?: string }>;
        }>("/message-contacts");
        const rawContacts = Array.isArray(cRes)
          ? cRes
          : (cRes.contacts ?? cRes.items ?? []);
        setContacts(
          rawContacts
            .map((item) => ({
              id: String(item.user_id || item.id || ""),
              name:
                item.full_name ||
                item.name ||
                (roleMode === "parent" ? "Guru" : "Orang Tua"),
              subtitle:
                item.subtitle ||
                (roleMode === "parent" ? "Guru" : "Orang Tua / Wali"),
            }))
            .filter((c) => Boolean(c.id)),
        );
      } catch {
        // Fallback jika endpoint daftar kontak terbatas: tetap gunakan kontak dari threads
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat daftar percakapan",
      );
    } finally {
      setLoadingThreads(false);
    }
  }, [roleMode]);

  useEffect(() => {
    void loadThreadsAndContacts();
  }, [loadThreadsAndContacts]);

  // Kelompokkan thread berdasarkan lawan bicara: 1 kontak = 1 item di daftar kiri
  const groupedConversations = useMemo(() => {
    const map = new Map<
      string,
      {
        contactId: string;
        contactName: string;
        threadIds: string[];
        latestThreadId: string;
        lastPreview: string;
        lastUpdatedAt: string;
      }
    >();

    const sorted = [...threads].sort(
      (a, b) =>
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
    );

    for (const t of sorted) {
      const contactId =
        roleMode === "parent" ? t.teacher_id : t.parent_id;
      const contactName =
        roleMode === "parent"
          ? t.teacher_name || "Guru"
          : t.parent_name || "Orang Tua";

      const existing = map.get(contactId);
      if (!existing) {
        map.set(contactId, {
          contactId,
          contactName,
          threadIds: [t.id],
          latestThreadId: t.id,
          lastPreview: t.preview || t.subject || "Percakapan dimulai",
          lastUpdatedAt: t.updated_at,
        });
      } else {
        existing.threadIds.push(t.id);
      }
    }

    return Array.from(map.values());
  }, [threads, roleMode]);

  // Otomatis pilih kontak pertama saat daftar selesai dimuat
  useEffect(() => {
    if (!selectedContactId && groupedConversations.length > 0) {
      setSelectedContactId(groupedConversations[0].contactId);
    }
  }, [groupedConversations, selectedContactId]);

  const activeConversation = useMemo(
    () =>
      groupedConversations.find((c) => c.contactId === selectedContactId) ||
      null,
    [groupedConversations, selectedContactId],
  );

  // Muat seluruh riwayat pesan dari semua thread milik kontak yang dipilih
  const loadConversationMessages = useCallback(
    async (silent = false) => {
      if (!activeConversation || activeConversation.threadIds.length === 0) {
        setMessages([]);
        return;
      }
      if (!silent) setLoadingMessages(true);
      try {
        const results = await Promise.all(
          activeConversation.threadIds.map((tid) =>
            api<{ messages?: MessageRow[] } | MessageRow[]>(
              `/message-threads/${tid}/messages`,
            ),
          ),
        );
        const merged: MessageRow[] = [];
        for (const res of results) {
          const list = Array.isArray(res) ? res : (res.messages ?? []);
          merged.push(...list);
        }
        merged.sort(
          (a, b) =>
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
        );
        setMessages((prev) => {
          if (
            prev.length === merged.length &&
            prev[prev.length - 1]?.id === merged[merged.length - 1]?.id
          ) {
            return prev;
          }
          return merged;
        });
      } catch (err) {
        if (!silent) {
          setError(
            err instanceof Error
              ? err.message
              : "Gagal memuat riwayat percakapan",
          );
        }
      } finally {
        if (!silent) setLoadingMessages(false);
      }
    },
    [activeConversation],
  );

  useEffect(() => {
    void loadConversationMessages(false);
  }, [loadConversationMessages]);

  // Realtime polling setiap 4 detik untuk pesan baru (pause saat tab tersembunyi)
  useEffect(() => {
    const syncNow = () => {
      if (document.visibilityState !== "visible") return;
      void loadConversationMessages(true);
    };
    const interval = window.setInterval(syncNow, 4000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void loadConversationMessages(true);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [loadConversationMessages]);

  // Gulir otomatis ke pesan paling bawah setiap kali chat dibuka atau pesan baru dikirim
  useEffect(() => {
    const el = messagesContainerRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [messages]);

  async function handleSendReply(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const text = draftBody.trim();
    if (!text || !activeConversation || sending) return;

    setSending(true);
    setError("");
    try {
      await api(
        `/message-threads/${activeConversation.latestThreadId}/messages`,
        {
          method: "POST",
          body: JSON.stringify({ body: text }),
        },
      );
      setDraftBody("");
      await Promise.all([
        loadConversationMessages(),
        loadThreadsAndContacts(),
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim pesan");
    } finally {
      setSending(false);
    }
  }

  async function handleStartNewChat(e: React.FormEvent) {
    e.preventDefault();
    const targetId = newTargetId.trim();
    const body = newFirstMessage.trim();
    if (!targetId || !body || creatingChat) return;

    setCreatingChat(true);
    setError("");
    try {
      // Jika sudah pernah ada percakapan dengan kontak ini, langsung teruskan di thread yang sama
      const existingConv = groupedConversations.find(
        (c) => c.contactId === targetId,
      );
      if (existingConv) {
        await api(`/message-threads/${existingConv.latestThreadId}/messages`, {
          method: "POST",
          body: JSON.stringify({ body }),
        });
      } else {
        const payload =
          roleMode === "parent"
            ? {
                teacher_id: targetId,
                subject: "Pesan Langsung",
                body,
              }
            : {
                parent_id: targetId,
                subject: "Pesan Langsung",
                body,
              };
        await api("/message-threads", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      setNewChatOpen(false);
      setNewFirstMessage("");
      await loadThreadsAndContacts();
      setSelectedContactId(targetId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memulai percakapan baru",
      );
    } finally {
      setCreatingChat(false);
    }
  }

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return groupedConversations;
    return groupedConversations.filter(
      (c) =>
        c.contactName.toLowerCase().includes(q) ||
        c.lastPreview.toLowerCase().includes(q),
    );
  }, [groupedConversations, searchQuery]);

  // Gabungkan daftar kontak dari API + kontak yang sudah ada di thread untuk dropdown Chat Baru
  const selectableContacts = useMemo(() => {
    const map = new Map<string, ContactOption>();
    for (const c of contacts) map.set(c.id, c);
    for (const g of groupedConversations) {
      if (!map.has(g.contactId)) {
        map.set(g.contactId, {
          id: g.contactId,
          name: g.contactName,
        });
      }
    }
    return Array.from(map.values());
  }, [contacts, groupedConversations]);

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        description={description}
        actions={[
          {
            label: "Chat Baru",
            icon: "solar:chat-round-plus-bold-duotone",
            variant: "primary",
            onClick: () => setNewChatOpen(true),
          },
        ]}
      />

      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-danger/25 bg-danger/10 p-3.5 text-sm font-medium text-danger"
        >
          <Icon
            icon="solar:danger-triangle-bold-duotone"
            width={18}
            height={18}
          />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Layout 2 Kolom ala WhatsApp */}
      <div className="grid h-[640px] grid-cols-1 overflow-hidden rounded-2xl border border-line bg-surface shadow-xs md:grid-cols-[320px_1fr]">
        {/* Panel Kiri: Daftar Kontak */}
        <div className="flex min-h-0 flex-col overflow-hidden border-b border-line bg-surface md:border-r md:border-b-0">
          <div className="border-b border-line p-3.5">
            <div className="relative">
              <Icon
                icon="solar:magnifer-linear"
                width={16}
                height={16}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  roleMode === "parent"
                    ? "Cari nama guru..."
                    : "Cari nama orang tua..."
                }
                className="w-full rounded-xl border border-line bg-foam py-2 pr-3 pl-9 text-xs text-ink outline-none transition focus:border-[#126AC8] focus:bg-surface"
              />
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto divide-y divide-line/60">
            {loadingThreads ? (
              <div className="space-y-2 p-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-16 animate-pulse rounded-xl bg-foam"
                  />
                ))}
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                <Icon
                  icon="solar:chat-line-bold-duotone"
                  width={34}
                  height={34}
                  className="text-muted"
                />
                <p className="mt-2 text-sm font-semibold text-ink">
                  Belum ada percakapan
                </p>
                <p className="mt-1 text-xs text-muted">
                  Klik tombol Chat Baru untuk memulai pesan.
                </p>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isSelected = conv.contactId === selectedContactId;
                const initial = conv.contactName.charAt(0).toUpperCase() || "U";
                return (
                  <button
                    key={conv.contactId}
                    type="button"
                    onClick={() => setSelectedContactId(conv.contactId)}
                    className={`flex w-full cursor-pointer items-center gap-3 px-4 py-3.5 text-left transition ${
                      isSelected
                        ? "bg-[#EAF3FD]"
                        : "bg-surface hover:bg-[#EAF3FD]/50"
                    }`}
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                        isSelected
                          ? "bg-[#126AC8] text-white"
                          : "bg-[#EAF3FD] text-[#126AC8]"
                      }`}
                    >
                      {initial}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-bold text-ink">
                          {conv.contactName}
                        </p>
                        <span className="shrink-0 text-[11px] text-muted">
                          {formatDateLabel(conv.lastUpdatedAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {conv.lastPreview}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Panel Kanan: Ruang Chat Berkelanjutan */}
        <div className="flex min-h-0 flex-col overflow-hidden bg-[#F5F8FC]">
          {activeConversation ? (
            <>
              {/* Header Lawan Bicara */}
              <div className="flex shrink-0 items-center justify-between border-b border-line bg-surface px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#126AC8] text-sm font-bold text-white">
                    {activeConversation.contactName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-ink">
                      {activeConversation.contactName}
                    </h2>
                    <p className="text-xs text-muted">
                      {roleMode === "parent" ? "Guru Sekolah" : "Orang Tua / Wali"}
                    </p>
                  </div>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void loadConversationMessages()}
                >
                  <Icon
                    icon="solar:refresh-bold-duotone"
                    width={15}
                    height={15}
                  />
                  Segarkan
                </Button>
              </div>

              {/* Area Bubble Pesan Kronologis */}
              <div ref={messagesContainerRef} className="min-h-0 lms-chat-body flex-1 space-y-3 overflow-y-auto px-5 py-4">
                {loadingMessages && messages.length === 0 ? (
                  <p className="py-10 text-center text-xs text-muted">
                    Memuat riwayat percakapan...
                  </p>
                ) : messages.length === 0 ? (
                  <p className="py-10 text-center text-xs text-muted">
                    Belum ada isi pesan. Ketik pesan pertama di bawah.
                  </p>
                ) : (
                  messages.map((msg, idx) => {
                    const isMine =
                      myUserId !== ""
                        ? msg.sender_id === myUserId
                        : msg.sender_id !== activeConversation.contactId;

                    const prevMsg = idx > 0 ? messages[idx - 1] : null;
                    const curDate = formatDateLabel(msg.created_at);
                    const prevDate = prevMsg
                      ? formatDateLabel(prevMsg.created_at)
                      : "";
                    const showDateDivider = curDate && curDate !== prevDate;

                    return (
                      <div key={msg.id} className="space-y-2">
                        {showDateDivider ? (
                          <div className="my-2 flex justify-center">
                            <span className="rounded-full bg-surface px-3 py-1 text-[11px] font-medium text-muted shadow-2xs">
                              {curDate}
                            </span>
                          </div>
                        ) : null}

                        <div
                          className={`flex ${
                            isMine ? "justify-end" : "justify-start"
                          }`}
                        >
                          <div
                            className={`max-w-[78%] rounded-2xl px-4 py-2.5 shadow-2xs ${
                              isMine
                                ? "rounded-br-sm bg-[#126AC8] text-white"
                                : "rounded-bl-sm border border-line bg-surface text-ink"
                            }`}
                          >
                            {!isMine && msg.sender_name ? (
                              <p className="mb-0.5 text-[11px] font-bold text-[#126AC8]">
                                {msg.sender_name}
                              </p>
                            ) : null}
                            <p className="whitespace-pre-wrap text-sm leading-relaxed">
                              {msg.body}
                            </p>
                            <p
                              className={`mt-1 text-right text-[10px] ${
                                isMine ? "text-white/80" : "text-muted"
                              }`}
                            >
                              {formatTime(msg.created_at)}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              {/* Input Ketik Pesan Berkelanjutan (Enter untuk kirim) */}
              <form
                onSubmit={(e) => void handleSendReply(e)}
                className="flex shrink-0 items-end gap-2.5 border-t border-line bg-surface p-3.5"
              >
                <textarea
                  rows={1}
                  value={draftBody}
                  onChange={(e) => setDraftBody(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void handleSendReply();
                    }
                  }}
                  placeholder={`Ketik pesan ke ${activeConversation.contactName}... (Enter untuk kirim)`}
                  className="max-h-28 min-h-[42px] flex-1 resize-none rounded-xl border border-line bg-foam px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-[#126AC8] focus:bg-surface"
                />
                <Button
                  type="submit"
                  variant="primary"
                  disabled={sending || !draftBody.trim()}
                >
                  <Icon
                    icon="solar:plain-bold-duotone"
                    width={17}
                    height={17}
                  />
                  {sending ? "Mengirim..." : "Kirim"}
                </Button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF3FD] text-[#126AC8]">
                <Icon
                  icon="solar:chat-round-dots-bold-duotone"
                  width={28}
                  height={28}
                />
              </div>
              <h3 className="mt-3 text-base font-bold text-ink">
                Pilih Kontak untuk Mulai Chat
              </h3>
              <p className="mt-1 max-w-sm text-xs text-muted">
                Klik salah satu nama di daftar sebelah kiri untuk melihat seluruh riwayat pesan dan membalas percakapan.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Modal Mulai Chat Baru */}
      <Modal
        open={newChatOpen}
        onClose={() => !creatingChat && setNewChatOpen(false)}
        title={
          roleMode === "parent"
            ? "Mulai Chat dengan Guru"
            : "Mulai Chat dengan Orang Tua"
        }
      >
        <form onSubmit={(e) => void handleStartNewChat(e)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink">
              {roleMode === "parent" ? "Pilih Guru" : "Pilih Orang Tua / Wali"}
            </label>
            <select
              value={newTargetId}
              onChange={(e) => setNewTargetId(e.target.value)}
              required
              className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-[#126AC8]"
            >
              <option value="">
                {roleMode === "parent"
                  ? "-- Pilih guru tujuan --"
                  : "-- Pilih orang tua tujuan --"}
              </option>
              {selectableContacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.subtitle ? `(${c.subtitle})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink">
              Pesan Pertama
            </label>
            <textarea
              rows={3}
              value={newFirstMessage}
              onChange={(e) => setNewFirstMessage(e.target.value)}
              required
              placeholder="Tulis pesan pembuka..."
              className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-[#126AC8]"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button
              type="button"
              variant="secondary"
              disabled={creatingChat}
              onClick={() => setNewChatOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" variant="primary" disabled={creatingChat}>
              {creatingChat ? "Mengirim..." : "Kirim Pesan"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

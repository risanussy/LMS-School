"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { api } from "@/lib/api";

type NewsDetail = {
  id?: string;
  slug?: string;
  title?: string;
  category?: string;
  published_at?: string;
  created_at?: string;
  excerpt?: string;
  content?: string;
  body?: string;
};

function BeritaDetailContent() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? "";
  const [article, setArticle] = useState<NewsDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function run() {
      setLoading(true);
      setError("");
      try {
        const res = await api<NewsDetail>(
          `/public/news/${encodeURIComponent(slug)}`,
        );
        if (active) setArticle(res);
      } catch {
        try {
          const all = await api<
            NewsDetail[] | { items?: NewsDetail[]; news?: NewsDetail[] }
          >("/public/news");
          const list = Array.isArray(all)
            ? all
            : (all.items ?? all.news ?? []);
          const found =
            list.find((it) => it.slug === slug || it.id === slug) ?? null;
          if (active) {
            if (found) setArticle(found);
            else setError("Berita tidak ditemukan.");
          }
        } catch (err) {
          if (active) {
            setError(
              err instanceof Error ? err.message : "Gagal memuat berita",
            );
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    if (slug) void run();
    return () => {
      active = false;
    };
  }, [slug]);

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <Link
        href="/berita"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-sea hover:underline"
      >
        <Icon icon="solar:arrow-left-bold-duotone" width={16} height={16} />
        Kembali ke Berita
      </Link>

      {loading ? (
        <div className="soft-panel h-64 animate-pulse rounded-2xl bg-white/60" />
      ) : error ? (
        <div className="soft-panel rounded-2xl p-6 text-sm text-danger">
          {error}
        </div>
      ) : article ? (
        <article className="soft-panel space-y-4 rounded-2xl p-6 md:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="sea">{article.category || "Berita Sekolah"}</Badge>
            <span className="text-xs text-muted">
              {article.published_at || article.created_at
                ? new Date(
                    String(article.published_at || article.created_at),
                  ).toLocaleDateString("id-ID")
                : ""}
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold text-ink md:text-3xl">
            {article.title || slug}
          </h1>
          {article.excerpt ? (
            <p className="text-base font-medium text-muted">{article.excerpt}</p>
          ) : null}
          <div className="whitespace-pre-line border-t border-line pt-4 text-sm leading-relaxed text-ink">
            {article.content || article.body || ""}
          </div>
        </article>
      ) : null}
    </main>
  );
}

export default function BeritaDetailPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-3xl px-4 py-10">
          <div className="soft-panel h-64 animate-pulse rounded-2xl bg-white/60" />
        </main>
      }
    >
      <BeritaDetailContent />
    </Suspense>
  );
}

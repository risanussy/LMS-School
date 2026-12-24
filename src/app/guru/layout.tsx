import { Suspense } from "react";
import { GuruShell } from "@/components/layout/GuruShell";

export default function GuruLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-mist p-6 text-sm text-muted">Memuat halaman...</div>}>
      <GuruShell>{children}</GuruShell>
    </Suspense>
  );
}

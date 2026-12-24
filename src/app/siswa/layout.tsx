import { Suspense } from "react";
import { SiswaShell } from "@/components/layout/SiswaShell";

export default function SiswaLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-mist p-6 text-sm text-muted">
          Memuat halaman...
        </div>
      }
    >
      <SiswaShell>{children}</SiswaShell>
    </Suspense>
  );
}

import { Suspense } from "react";
import { GuruUjianFormPage } from "@/components/features/GuruUjianPages";

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="soft-panel h-64 animate-pulse rounded-2xl bg-white/70" />
      }
    >
      <GuruUjianFormPage mode="create" />
    </Suspense>
  );
}

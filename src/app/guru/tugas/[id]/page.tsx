import { Suspense } from "react";
import { GuruAssignmentSubmissionsPage } from "@/components/features/GuruResources";

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="soft-panel h-64 animate-pulse rounded-2xl bg-white/70" />
      }
    >
      <GuruAssignmentSubmissionsPage />
    </Suspense>
  );
}

import { AdminSettingsPanel } from "@/components/features/AdminSettingsPanel";
import { PageHeader } from "@/components/ui/PageHeader";

export default function AdminPengaturanPage() {
  return (
    <>
      <PageHeader
        title="Pengaturan"
        description="Kelola profil, tema tampilan (Terang/Gelap), serta RBAC, role, dan permission."
      />
      <AdminSettingsPanel />
    </>
  );
}

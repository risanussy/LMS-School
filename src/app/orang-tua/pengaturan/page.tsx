import { UserSettingsPanel } from "@/components/features/UserSettingsPanel";
import { PageHeader } from "@/components/ui/PageHeader";

export default function PengaturanPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Pengaturan" description="Kelola profil, tema, dan keamanan akun orang tua Anda." />
      <UserSettingsPanel roleLabel="Orang Tua" />
    </div>
  );
}

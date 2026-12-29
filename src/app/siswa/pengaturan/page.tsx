import { UserSettingsPanel } from "@/components/features/UserSettingsPanel";
import { PageHeader } from "@/components/ui/PageHeader";

export default function PengaturanPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Pengaturan" description="Atur profil, tema, dan keamanan akun siswa kamu." />
      <UserSettingsPanel roleLabel="Siswa" />
    </div>
  );
}

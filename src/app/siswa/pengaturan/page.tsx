import { PageHeader } from "@/components/ui/PageHeader";
import { SettingsForm } from "@/components/ui/SettingsForm";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { LanguageToggle } from "@/components/ui/LanguageToggle";

export default function PengaturanPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Pengaturan" description="Atur profil, tema, dan keamanan akun siswa kamu." />
      <ThemeToggle variant="panel" />
      <LanguageToggle variant="panel" />
      <SettingsForm roleLabel="Siswa" />
    </div>
  );
}

import { PageHeader } from "@/components/ui/PageHeader";
import { SettingsForm } from "@/components/ui/SettingsForm";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { LanguageToggle } from "@/components/ui/LanguageToggle";

export default function PengaturanPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Pengaturan" description="Kelola profil, tema, dan keamanan akun orang tua Anda." />
      <ThemeToggle variant="panel" />
      <LanguageToggle variant="panel" />
      <SettingsForm roleLabel="Orang Tua" />
    </div>
  );
}

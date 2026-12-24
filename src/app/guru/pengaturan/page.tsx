import { PageHeader } from "@/components/ui/PageHeader";
import { SettingsForm } from "@/components/ui/SettingsForm";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { LanguageToggle } from "@/components/ui/LanguageToggle";

export default function PengaturanPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Pengaturan" description="Perbarui profil, tema, dan keamanan akun guru Anda." />
      <ThemeToggle variant="panel" />
      <LanguageToggle variant="panel" />
      <SettingsForm roleLabel="Guru" />
    </div>
  );
}

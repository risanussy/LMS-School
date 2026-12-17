import { GuruShell } from "@/components/layout/GuruShell";

export default function GuruLayout({ children }: { children: React.ReactNode }) {
  return <GuruShell>{children}</GuruShell>;
}

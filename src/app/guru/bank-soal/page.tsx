import { QuestionBankView } from "@/components/features/QuestionBankView";

export default function GuruBankSoalPage() {
  return (
    <QuestionBankView
      title="Bank Soal Saya"
      description="Kelola soal untuk mata pelajaran yang Anda ampu. Gunakan kembali saat membuat ujian."
      showAuthor={false}
    />
  );
}

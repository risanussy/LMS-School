import { QuestionBankListPage } from "@/components/features/QuestionBankPages";

export default function GuruBankSoalPage() {
  return (
    <QuestionBankListPage
      title="Bank Soal Saya"
      description="Kelola soal untuk mata pelajaran yang Anda ampu. Gunakan kembali saat membuat ujian."
      basePath="/guru/bank-soal"
      showAuthor={false}
    />
  );
}

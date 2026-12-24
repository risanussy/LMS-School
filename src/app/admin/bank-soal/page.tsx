import { QuestionBankListPage } from "@/components/features/QuestionBankPages";

export default function AdminBankSoalPage() {
  return (
    <QuestionBankListPage
      title="Bank Soal"
      description="Kelola kumpulan soal seluruh mata pelajaran untuk ujian, kuis, dan ulangan harian."
      basePath="/admin/bank-soal"
    />
  );
}

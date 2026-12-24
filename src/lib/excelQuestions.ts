"use client";

import * as XLSX from "xlsx";

export type ImportedQuestionItem = {
  question_text: string;
  options: string[];
  correct_answer: string;
  points: number;
};

const OPTION_KEYS = [
  ["opsi a", "pilihan a", "option a", "a"],
  ["opsi b", "pilihan b", "option b", "b"],
  ["opsi c", "pilihan c", "option c", "c"],
  ["opsi d", "pilihan d", "option d", "d"],
  ["opsi e", "pilihan e", "option e", "e"],
  ["opsi f", "pilihan f", "option f", "f"],
];

const LETTER_INDEX: Record<string, number> = {
  a: 0,
  b: 1,
  c: 2,
  d: 3,
  e: 4,
  f: 5,
};

function normKey(key: string): string {
  return key.trim().toLowerCase().replaceAll("_", " ").replace(/\s+/g, " ");
}

function pickField(row: Record<string, string>, aliases: string[]): string {
  for (const alias of aliases) {
    const val = row[alias];
    if (val !== undefined && val !== "") return val.trim();
  }
  return "";
}

export async function parseQuestionExcel(file: File): Promise<ImportedQuestionItem[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error("File Excel tidak memiliki sheet.");
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
  });
  if (rawRows.length === 0) {
    throw new Error("Sheet Excel masih kosong.");
  }

  const items: ImportedQuestionItem[] = [];

  for (let i = 0; i < rawRows.length; i++) {
    const excelRowNum = i + 2;
    const normalized: Record<string, string> = {};
    for (const [k, v] of Object.entries(rawRows[i])) {
      normalized[normKey(k)] = String(v ?? "").trim();
    }

    const questionText = pickField(normalized, [
      "pertanyaan",
      "question text",
      "question",
      "soal",
      "teks soal",
    ]);

    const rawOptions: string[] = [];
    for (const aliases of OPTION_KEYS) {
      const optVal = pickField(normalized, aliases);
      if (optVal) rawOptions.push(optVal);
    }

    if (rawOptions.length === 0) {
      const combined = pickField(normalized, ["opsi", "options", "pilihan"]);
      if (combined) {
        for (const part of combined.split(/[|;]/)) {
          const clean = part.trim();
          if (clean) rawOptions.push(clean);
        }
      }
    }

    const rawAnswer = pickField(normalized, [
      "kunci jawaban",
      "correct answer",
      "kunci",
      "jawaban",
      "jawaban benar",
      "answer",
    ]);

    const rawPoints = pickField(normalized, ["poin", "points", "bobot", "nilai", "skor"]);

    // Lewati baris kosong penuh di akhir file
    if (!questionText && rawOptions.length === 0 && !rawAnswer) {
      continue;
    }
    if (!questionText) {
      throw new Error(`Baris ${excelRowNum}: kolom "Pertanyaan" wajib diisi.`);
    }
    if (rawOptions.length === 1) {
      throw new Error(`Baris ${excelRowNum}: pilihan ganda minimal harus memiliki 2 opsi.`);
    }
    if (!rawAnswer) {
      throw new Error(`Baris ${excelRowNum}: kolom "Kunci Jawaban" wajib diisi.`);
    }

    let resolvedAnswer = rawAnswer;
    if (rawOptions.length > 0) {
      const lowerAns = rawAnswer.toLowerCase();
      const exactMatch = rawOptions.find((opt) => opt.toLowerCase() === lowerAns);
      if (exactMatch) {
        resolvedAnswer = exactMatch;
      } else {
        const letter = lowerAns.replace(/[.)]/g, "").trim();
        const idx = LETTER_INDEX[letter];
        if (idx !== undefined && rawOptions[idx]) {
          resolvedAnswer = rawOptions[idx];
        }
      }
    }

    const parsedPoints = Number(rawPoints.replace(",", "."));
    const points = Number.isFinite(parsedPoints) && parsedPoints > 0 ? parsedPoints : 10;

    items.push({
      question_text: questionText,
      options: rawOptions,
      correct_answer: resolvedAnswer,
      points,
    });
  }

  if (items.length === 0) {
    throw new Error("Tidak ada baris soal valid di dalam file Excel.");
  }
  return items;
}

export function downloadQuestionTemplate(filename = "template-bank-soal.xlsx"): void {
  const sampleRows = [
    {
      Pertanyaan: "Organel sel tumbuhan yang berfungsi sebagai tempat fotosintesis adalah...",
      "Opsi A": "Mitokondria",
      "Opsi B": "Kloroplas",
      "Opsi C": "Vakuola",
      "Opsi D": "Ribosom",
      "Opsi E": "",
      "Kunci Jawaban": "B",
      Poin: 10,
    },
    {
      Pertanyaan: "Siapakah proklamator kemerdekaan Indonesia bersama Mohammad Hatta?",
      "Opsi A": "",
      "Opsi B": "",
      "Opsi C": "",
      "Opsi D": "",
      "Opsi E": "",
      "Kunci Jawaban": "Soekarno",
      Poin: 15,
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleRows);
  worksheet["!cols"] = [
    { wch: 48 },
    { wch: 20 },
    { wch: 20 },
    { wch: 20 },
    { wch: 20 },
    { wch: 16 },
    { wch: 18 },
    { wch: 8 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Soal");
  XLSX.writeFile(workbook, filename);
}

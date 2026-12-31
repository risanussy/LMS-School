"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/ui/Icon";
import { readStoredTheme, THEME_EVENT, type ThemeMode } from "@/lib/theme";

export type ReceiptData = {
  id: string;
  title: string;
  amount: number;
  status?: string;
  studentName?: string;
  className?: string;
  paymentMethod?: string;
  dueDate?: string;
  paidAt?: string;
  createdAt?: string;
  updatedAt?: string;
  autoRecorded?: boolean;
};

type Props = {
  open: boolean;
  onClose: () => void;
  data: ReceiptData | null;
};

type NormalizedStatus = "Lunas" | "Belum Bayar" | "Tunggakan";

type Palette = {
  outerBg: string;
  cardBg: string;
  boxBg: string;
  headerStart: string;
  headerEnd: string;
  ink: string;
  muted: string;
  border: string;
  divider: string;
  success: string;
  successSoft: string;
  info: string;
  infoSoft: string;
  danger: string;
  dangerSoft: string;
  pdfBg: string;
};

const PALETTES: Record<ThemeMode, Palette> = {
  light: {
    outerBg: "#f7fafe",
    cardBg: "#ffffff",
    boxBg: "#eaf3fc",
    headerStart: "#0f2942",
    headerEnd: "#126ac8",
    ink: "#0f2942",
    muted: "#5a7380",
    border: "#d5e4f5",
    divider: "#cbd5e1",
    success: "#1f8a5b",
    successSoft: "rgba(31, 138, 91, 0.13)",
    info: "#126ac8",
    infoSoft: "rgba(18, 106, 200, 0.12)",
    danger: "#c23b3b",
    dangerSoft: "rgba(194, 59, 59, 0.12)",
    pdfBg: "#ffffff",
  },
  dark: {
    outerBg: "#070f1e",
    cardBg: "#0f1d36",
    boxBg: "#172b4d",
    headerStart: "#0a1428",
    headerEnd: "#1d4ed8",
    ink: "#e6eefc",
    muted: "#94a3b8",
    border: "#1e355b",
    divider: "#28416c",
    success: "#34d399",
    successSoft: "rgba(52, 211, 153, 0.16)",
    info: "#3b82f6",
    infoSoft: "rgba(59, 130, 246, 0.18)",
    danger: "#f87171",
    dangerSoft: "rgba(248, 113, 113, 0.16)",
    pdfBg: "#070f1e",
  },
};

const METHOD_LABELS: Record<string, string> = {
  va: "Virtual Account",
  qris: "QRIS",
  ewallet: "E-Wallet",
};

function normalizeStatus(raw?: string): NormalizedStatus {
  const s = (raw || "").toLowerCase();
  if (s === "paid" || s === "lunas") return "Lunas";
  if (s === "overdue" || s === "tunggakan") return "Tunggakan";
  return "Belum Bayar";
}

function formatRupiah(amount: number): string {
  return `Rp ${Math.round(Number(amount) || 0).toLocaleString("id-ID")}`;
}

function formatMethod(raw?: string): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  return METHOD_LABELS[trimmed.toLowerCase()] || trimmed;
}

function parseDateSafe(raw?: string): Date | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? `${trimmed}T00:00:00`
    : trimmed;
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatDateId(raw?: string): string {
  const d = parseDateSafe(raw);
  if (!d) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

function formatTimeWib(raw?: string): string {
  const d = parseDateSafe(raw);
  if (!d) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test((raw || "").trim())) return "";
  const t = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  })
    .format(d)
    .replace(/\./g, ":");
  return `${t} WIB`;
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "transaksi"
  );
}

function getStatusMeta(status: NormalizedStatus) {
  if (status === "Lunas") {
    return {
      headline: "Pembayaran Berhasil",
      subline: "Pembayaran telah diterima dan tercatat di sistem.",
      badgeText: "LUNAS",
      icon: "solar:check-circle-bold",
      footerText: "Bukti pembayaran resmi dan tersimpan dalam sistem ION EDU.",
    };
  }
  if (status === "Tunggakan") {
    return {
      headline: "Tagihan Menunggak",
      subline: "Tagihan telah melewati tanggal jatuh tempo. Mohon segera selesaikan.",
      badgeText: "TUNGGAKAN",
      icon: "solar:danger-triangle-bold",
      footerText: "Dokumen informasi tagihan resmi sistem ION EDU.",
    };
  }
  return {
    headline: "Menunggu Pembayaran",
    subline: "Tagihan aktif dan belum tercatat sebagai pembayaran lunas.",
    badgeText: "BELUM BAYAR",
    icon: "solar:clock-circle-bold",
    footerText: "Dokumen informasi tagihan resmi sistem ION EDU.",
  };
}

function buildDetailRows(data: ReceiptData, status: NormalizedStatus) {
  const rows: { label: string; value: string }[] = [];
  if (data.studentName?.trim()) {
    rows.push({ label: "Nama Siswa", value: data.studentName.trim() });
  }
  if (data.className?.trim()) {
    rows.push({ label: "Kelas", value: data.className.trim() });
  }
  rows.push({ label: "Jenis Tagihan", value: data.title || "Tagihan Sekolah" });

  const method = formatMethod(data.paymentMethod);
  if (method) {
    rows.push({ label: "Metode Pembayaran", value: method });
  }

  const due = formatDateId(data.dueDate);
  if (due) {
    rows.push({ label: "Jatuh Tempo", value: due });
  }

  const txSource =
    status === "Lunas"
      ? data.paidAt || data.updatedAt || data.createdAt
      : data.createdAt;
  const txDate = formatDateId(txSource);
  const txTime = formatTimeWib(txSource);

  if (txDate) {
    rows.push({
      label: status === "Lunas" ? "Tanggal Pembayaran" : "Tanggal Tagihan",
      value: txDate,
    });
  }
  if (txTime && status === "Lunas") {
    rows.push({ label: "Waktu", value: txTime });
  }
  if (status === "Lunas" && data.autoRecorded) {
    rows.push({ label: "Pencatatan", value: "Otomatis (Auto-record)" });
  }

  return rows;
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function roundedTopRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let current = "";

  const pushLongToken = (token: string) => {
    let chunk = "";
    for (const ch of token) {
      const next = chunk + ch;
      if (chunk && ctx.measureText(next).width > maxWidth) {
        lines.push(chunk);
        chunk = ch;
      } else {
        chunk = next;
      }
    }
    if (chunk) current = chunk;
  };

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = "";
      }
      if (ctx.measureText(word).width > maxWidth) {
        pushLongToken(word);
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

function loadLogoImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Gagal merender bukti pembayaran."));
      },
      type,
      quality,
    );
  });
}

async function renderReceiptCanvas(
  data: ReceiptData,
  mode: ThemeMode,
): Promise<HTMLCanvasElement> {
  const p = PALETTES[mode];
  const status = normalizeStatus(data.status);
  const meta = getStatusMeta(status);
  const rows = buildDetailRows(data, status);
  const accentColor =
    status === "Lunas"
      ? p.success
      : status === "Tunggakan"
        ? p.danger
        : p.info;
  const accentSoft =
    status === "Lunas"
      ? p.successSoft
      : status === "Tunggakan"
        ? p.dangerSoft
        : p.infoSoft;

  const fontSans =
    (typeof window !== "undefined" &&
      getComputedStyle(document.body).fontFamily) ||
    "system-ui, -apple-system, sans-serif";
  const fontMono =
    'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace';

  const W = 920;
  const outerPad = 40;
  const cardX = outerPad;
  const cardW = W - outerPad * 2;
  const innerPad = 44;
  const headerH = 122;
  const heroH = 290;
  const valueMaxW = cardW - innerPad * 2 - 250;

  const measureCanvas = document.createElement("canvas");
  const mctx = measureCanvas.getContext("2d");
  if (!mctx) throw new Error("Canvas tidak didukung di browser ini.");

  mctx.font = `600 18px ${fontSans}`;
  const wrappedRows = rows.map((row) => ({
    label: row.label,
    lines: wrapText(mctx, row.value, valueMaxW),
  }));

  const rowLineH = 27;
  const rowGap = 22;
  const detailsHeight =
    48 +
    wrappedRows.reduce(
      (sum, r) => sum + Math.max(1, r.lines.length) * rowLineH + rowGap,
      0,
    );

  mctx.font = `600 16px ${fontMono}`;
  const idLines = wrapText(mctx, data.id || "-", cardW - innerPad * 2 - 48);
  const idBoxH = 54 + idLines.length * 24;
  const footerH = 112;

  const cardH = headerH + heroH + 34 + detailsHeight + 24 + idBoxH + 36 + footerH;
  const H = cardH + outerPad * 2;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak didukung di browser ini.");

  const logo = await loadLogoImage("/ion%20edu.png");

  // Background luar
  ctx.fillStyle = p.outerBg;
  ctx.fillRect(0, 0, W, H);

  // Bayangan & kartu utama
  ctx.save();
  ctx.shadowColor =
    mode === "dark" ? "rgba(2, 8, 23, 0.55)" : "rgba(15, 41, 66, 0.12)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  roundedRectPath(ctx, cardX, outerPad, cardW, cardH, 28);
  ctx.fillStyle = p.cardBg;
  ctx.fill();
  ctx.restore();

  // Clip kartu agar header sudut atas ikut melengkung rapi
  ctx.save();
  roundedRectPath(ctx, cardX, outerPad, cardW, cardH, 28);
  ctx.clip();

  // Header gradien tema ION EDU
  const headerGrad = ctx.createLinearGradient(
    cardX,
    outerPad,
    cardX + cardW,
    outerPad + headerH,
  );
  headerGrad.addColorStop(0, p.headerStart);
  headerGrad.addColorStop(1, p.headerEnd);
  roundedTopRectPath(ctx, cardX, outerPad, cardW, headerH, 28);
  ctx.fillStyle = headerGrad;
  ctx.fill();

  // Aksen lingkaran halus di sisi kanan header
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.beginPath();
  ctx.arc(cardX + cardW - 56, outerPad + 16, 92, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cardX + cardW - 148, outerPad + headerH + 8, 60, 0, Math.PI * 2);
  ctx.fill();

  // Kotak putih logo ION EDU
  const logoBoxSize = 58;
  const logoX = cardX + innerPad;
  const logoY = outerPad + (headerH - logoBoxSize) / 2;
  roundedRectPath(ctx, logoX, logoY, logoBoxSize, logoBoxSize, 14);
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  if (logo && logo.naturalWidth > 0 && logo.naturalHeight > 0) {
    const pad = 6;
    const maxS = logoBoxSize - pad * 2;
    const scale = Math.min(maxS / logo.naturalWidth, maxS / logo.naturalHeight);
    const lw = logo.naturalWidth * scale;
    const lh = logo.naturalHeight * scale;
    ctx.drawImage(
      logo,
      logoX + (logoBoxSize - lw) / 2,
      logoY + (logoBoxSize - lh) / 2,
      lw,
      lh,
    );
  } else {
    ctx.fillStyle = "#126ac8";
    ctx.font = `700 20px ${fontSans}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("IE", logoX + logoBoxSize / 2, logoY + logoBoxSize / 2);
  }

  // Judul brand & subtitle di header
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 26px ${fontSans}`;
  ctx.fillText("ION EDU", logoX + logoBoxSize + 18, outerPad + 54);
  ctx.fillStyle = "rgba(255, 255, 255, 0.82)";
  ctx.font = `600 13px ${fontSans}`;
  ctx.fillText(
    "SISTEM PEMBAYARAN SEKOLAH · BUKTI TRANSAKSI",
    logoX + logoBoxSize + 18,
    outerPad + 78,
  );

  // Pill nomor singkat kanan atas header
  const shortRef = `REF #${(data.id || "00000000").slice(0, 8).toUpperCase()}`;
  ctx.font = `700 13px ${fontMono}`;
  const refW = ctx.measureText(shortRef).width + 28;
  const refX = cardX + cardW - innerPad - refW;
  const refY = outerPad + (headerH - 36) / 2;
  roundedRectPath(ctx, refX, refY, refW, 36, 18);
  ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(shortRef, refX + refW / 2, refY + 18);

  // Hero status section
  const cx = W / 2;
  const iconCy = outerPad + headerH + 66;
  ctx.beginPath();
  ctx.arc(cx, iconCy, 44, 0, Math.PI * 2);
  ctx.fillStyle = accentSoft;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, iconCy, 31, 0, Math.PI * 2);
  ctx.fillStyle = accentColor;
  ctx.fill();

  // Gambar ikon vektor status
  ctx.strokeStyle = "#ffffff";
  ctx.fillStyle = "#ffffff";
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (status === "Lunas") {
    ctx.beginPath();
    ctx.moveTo(cx - 12, iconCy + 1);
    ctx.lineTo(cx - 3, iconCy + 10);
    ctx.lineTo(cx + 13, iconCy - 9);
    ctx.stroke();
  } else if (status === "Tunggakan") {
    ctx.beginPath();
    ctx.moveTo(cx, iconCy - 12);
    ctx.lineTo(cx, iconCy + 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, iconCy + 11, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(cx, iconCy, 13, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, iconCy - 6);
    ctx.lineTo(cx, iconCy + 1);
    ctx.lineTo(cx + 5, iconCy + 4);
    ctx.stroke();
  }

  // Headline & subline
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = accentColor;
  ctx.font = `700 28px ${fontSans}`;
  ctx.fillText(meta.headline, cx, iconCy + 82);

  ctx.fillStyle = p.muted;
  ctx.font = `400 16px ${fontSans}`;
  ctx.fillText(meta.subline, cx, iconCy + 110);

  // Nominal besar
  ctx.fillStyle = p.ink;
  ctx.font = `700 50px ${fontSans}`;
  ctx.fillText(formatRupiah(data.amount), cx, iconCy + 170);

  // Badge status
  ctx.font = `700 14px ${fontSans}`;
  const badgeLabel = meta.badgeText;
  const badgeW = ctx.measureText(badgeLabel).width + 38;
  const badgeH = 34;
  roundedRectPath(ctx, cx - badgeW / 2, iconCy + 188, badgeW, badgeH, 17);
  ctx.fillStyle = accentSoft;
  ctx.fill();
  ctx.fillStyle = accentColor;
  ctx.textBaseline = "middle";
  ctx.fillText(badgeLabel, cx, iconCy + 188 + badgeH / 2 + 1);

  // Garis putus-putus gaya kuitansi
  const divY = outerPad + headerH + heroH;
  ctx.save();
  ctx.strokeStyle = p.divider;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(cardX + innerPad, divY);
  ctx.lineTo(cardX + cardW - innerPad, divY);
  ctx.stroke();
  ctx.restore();

  // Detail pembayaran
  let y = divY + 40;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = p.ink;
  ctx.font = `700 19px ${fontSans}`;
  ctx.fillText("Detail Pembayaran", cardX + innerPad, y);
  y += 38;

  for (const row of wrappedRows) {
    ctx.fillStyle = p.muted;
    ctx.font = `500 17px ${fontSans}`;
    ctx.textAlign = "left";
    ctx.fillText(row.label, cardX + innerPad, y);

    ctx.fillStyle = p.ink;
    ctx.font = `600 18px ${fontSans}`;
    ctx.textAlign = "right";
    row.lines.forEach((line, idx) => {
      ctx.fillText(line, cardX + cardW - innerPad, y + idx * rowLineH);
    });

    const usedH = Math.max(1, row.lines.length) * rowLineH;
    const lineY = y + usedH - 12;
    ctx.strokeStyle = mode === "dark" ? "rgba(148,163,184,0.12)" : "rgba(15,41,66,0.06)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cardX + innerPad, lineY + 10);
    ctx.lineTo(cardX + cardW - innerPad, lineY + 10);
    ctx.stroke();

    y += usedH + rowGap;
  }

  // Kotak ID Transaksi
  y += 12;
  const boxX = cardX + innerPad;
  const boxW = cardW - innerPad * 2;
  roundedRectPath(ctx, boxX, y, boxW, idBoxH, 16);
  ctx.fillStyle = p.boxBg;
  ctx.fill();
  ctx.strokeStyle = p.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = p.muted;
  ctx.font = `600 13px ${fontSans}`;
  ctx.fillText("ID TRANSAKSI / NO. REFERENSI", boxX + 24, y + 30);

  ctx.fillStyle = p.ink;
  ctx.font = `600 16px ${fontMono}`;
  idLines.forEach((line, idx) => {
    ctx.fillText(line, boxX + 24, y + 58 + idx * 24);
  });

  // Footer resmi
  const footerTop = cardH + outerPad - footerH;
  ctx.strokeStyle = p.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cardX + innerPad, footerTop);
  ctx.lineTo(cardX + cardW - innerPad, footerTop);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = accentColor;
  ctx.font = `600 15px ${fontSans}`;
  ctx.fillText(
    `${status === "Lunas" ? "✓ " : ""}${meta.footerText}`,
    cx,
    footerTop + 44,
  );

  const printedAt = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  })
    .format(new Date())
    .replace(/\./g, ":");
  ctx.fillStyle = p.muted;
  ctx.font = `400 13px ${fontSans}`;
  ctx.fillText(`Diunduh pada ${printedAt} WIB`, cx, footerTop + 72);

  ctx.restore();

  // Border luar kartu + lubang setengah lingkaran di garis kuitansi
  roundedRectPath(ctx, cardX, outerPad, cardW, cardH, 28);
  ctx.strokeStyle = p.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  const notchR = 13;
  for (const nx of [cardX, cardX + cardW]) {
    ctx.beginPath();
    ctx.arc(nx, divY, notchR, 0, Math.PI * 2);
    ctx.fillStyle = p.outerBg;
    ctx.fill();
    ctx.beginPath();
    if (nx === cardX) {
      ctx.arc(nx, divY, notchR, -Math.PI / 2, Math.PI / 2);
    } else {
      ctx.arc(nx, divY, notchR, Math.PI / 2, (3 * Math.PI) / 2);
    }
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  return canvas;
}

function buildPdfFromJpeg(
  jpegBytes: Uint8Array,
  imgW: number,
  imgH: number,
  bgHex: string,
): Blob {
  const enc = new TextEncoder();
  const pageW = 595.28;
  const pageH = 841.89;
  const margin = 28;
  const scale = Math.min((pageW - margin * 2) / imgW, (pageH - margin * 2) / imgH);
  const drawW = imgW * scale;
  const drawH = imgH * scale;
  const offsetX = (pageW - drawW) / 2;
  const offsetY = (pageH - drawH) / 2;

  const cleanHex = bgHex.replace("#", "");
  const r = (parseInt(cleanHex.slice(0, 2), 16) / 255).toFixed(4);
  const g = (parseInt(cleanHex.slice(2, 4), 16) / 255).toFixed(4);
  const b = (parseInt(cleanHex.slice(4, 6), 16) / 255).toFixed(4);

  const content = `${r} ${g} ${b} rg\n0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)} re f\nq\n${drawW.toFixed(2)} 0 0 ${drawH.toFixed(2)} ${offsetX.toFixed(2)} ${offsetY.toFixed(2)} cm\n/Im0 Do\nQ\n`;
  const contentBytes = enc.encode(content);

  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let cursor = 0;

  const push = (bytes: Uint8Array) => {
    chunks.push(bytes);
    cursor += bytes.length;
  };
  const pushStr = (str: string) => push(enc.encode(str));

  // PDF 1.4 binary header
  push(
    new Uint8Array([
      0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3,
      0xcf, 0xd3, 0x0a,
    ]),
  );

  offsets.push(cursor);
  pushStr("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  offsets.push(cursor);
  pushStr("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

  offsets.push(cursor);
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`,
  );

  offsets.push(cursor);
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`,
  );
  push(jpegBytes);
  pushStr("\nendstream\nendobj\n");

  offsets.push(cursor);
  pushStr(`5 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
  push(contentBytes);
  pushStr("\nendstream\nendobj\n");

  const xrefPos = cursor;
  pushStr(`xref\n0 ${offsets.length}\n`);
  pushStr("0000000000 65535 f \n");
  for (let i = 1; i < offsets.length; i += 1) {
    pushStr(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }
  pushStr(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`,
  );

  const merged = new Uint8Array(cursor);
  let pos = 0;
  for (const chunk of chunks) {
    merged.set(chunk, pos);
    pos += chunk.length;
  }
  return new Blob([merged.buffer], { type: "application/pdf" });
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function PaymentReceiptModal({ open, onClose, data }: Props) {
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [busy, setBusy] = useState<"pdf" | "png" | null>(null);
  const [copied, setCopied] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    setMounted(true);
    setTheme(readStoredTheme());

    const onThemeChange = (e: Event) => {
      const next = (e as CustomEvent<ThemeMode>).detail;
      if (next === "dark" || next === "light") setTheme(next);
      else setTheme(readStoredTheme());
    };
    window.addEventListener(THEME_EVENT, onThemeChange);
    return () => window.removeEventListener(THEME_EVENT, onThemeChange);
  }, []);

  useEffect(() => {
    if (!open) return;
    setActionError("");
    setCopied(false);
    setTheme(readStoredTheme());

    document.body.classList.add("lms-printing-receipt");
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.classList.remove("lms-printing-receipt");
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!mounted || !open || !data) return null;

  const status = normalizeStatus(data.status);
  const meta = getStatusMeta(status);
  const rows = buildDetailRows(data, status);
  const baseName = `bukti-pembayaran-${slugify(data.studentName || data.title)}-${(data.id || "00000000").slice(0, 8)}`;

  const statusTextClass =
    status === "Lunas"
      ? "text-success"
      : status === "Tunggakan"
        ? "text-danger"
        : "text-sea";
  const statusSoftClass =
    status === "Lunas"
      ? "bg-success/15 text-success"
      : status === "Tunggakan"
        ? "bg-danger/15 text-danger"
        : "bg-sea/15 text-sea";
  const statusSolidClass =
    status === "Lunas"
      ? "bg-success text-white"
      : status === "Tunggakan"
        ? "bg-danger text-white"
        : "bg-sea text-white";

  async function handleCopyId() {
    if (!data) return;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(data.id);
      } else {
        const ta = document.createElement("textarea");
        ta.value = data.id;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setActionError("Gagal menyalin ID transaksi.");
    }
  }

  async function handleDownloadPng() {
    if (!data || busy) return;
    setBusy("png");
    setActionError("");
    try {
      const canvas = await renderReceiptCanvas(data, theme);
      const blob = await canvasToBlob(canvas, "image/png");
      triggerDownload(blob, `${baseName}.png`);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Gagal mengunduh gambar bukti pembayaran.",
      );
    } finally {
      setBusy(null);
    }
  }

  async function handleDownloadPdf() {
    if (!data || busy) return;
    setBusy("pdf");
    setActionError("");
    try {
      const canvas = await renderReceiptCanvas(data, theme);
      const jpegBlob = await canvasToBlob(canvas, "image/jpeg", 0.94);
      const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
      const pdfBlob = buildPdfFromJpeg(
        jpegBytes,
        canvas.width,
        canvas.height,
        PALETTES[theme].pdfBg,
      );
      triggerDownload(pdfBlob, `${baseName}.pdf`);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Gagal membuat file PDF bukti pembayaran.",
      );
    } finally {
      setBusy(null);
    }
  }

  function handlePrint() {
    setActionError("");
    window.print();
  }

  return createPortal(
    <div
      id="lms-receipt-print-portal"
      role="dialog"
      aria-modal="true"
      aria-label="Bukti Pembayaran"
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-xs sm:items-center sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[490px] space-y-3 py-2"
      >
        {/* Top bar kontrol (tidak ikut tercetak) */}
        <div className="lms-receipt-no-print flex items-center justify-between gap-2 px-1">
          <p className="text-sm font-semibold text-white">Bukti Pembayaran</p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup bukti pembayaran"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
          >
            <Icon icon="solar:close-circle-linear" width={22} height={22} />
          </button>
        </div>

        {/* Kartu kuitansi utama */}
        <div className="lms-receipt-card overflow-hidden rounded-[24px] border border-line bg-surface text-ink shadow-2xl">
          {/* Header gradien tema ION EDU */}
          <div
            className="lms-receipt-header relative overflow-hidden px-5 py-4 text-white sm:px-6 sm:py-5"
            style={{
              background:
                theme === "dark"
                  ? "linear-gradient(135deg, #0a1428 0%, #1d4ed8 100%)"
                  : "linear-gradient(135deg, #0f2942 0%, #126ac8 100%)",
            }}
          >
            <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-white/10" />
            <div className="pointer-events-none absolute -bottom-10 right-16 h-20 w-20 rounded-full bg-white/5" />

            <div className="relative flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1 shadow-xs">
                  <img
                    src="/ion%20edu.png"
                    alt="ION EDU"
                    className="h-full w-full object-contain"
                  />
                </span>
                <div className="min-w-0 leading-tight">
                  <p className="truncate font-display text-lg font-bold tracking-tight">
                    ION EDU
                  </p>
                  <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-white/80">
                    Sistem Pembayaran Sekolah
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full border border-white/25 bg-white/15 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-white">
                #{(data.id || "00000000").slice(0, 8).toUpperCase()}
              </span>
            </div>
          </div>

          {/* Status Hero */}
          <div className="px-5 pb-6 pt-6 text-center sm:px-6">
            <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${statusSoftClass}`}>
              <div className={`flex h-11 w-11 items-center justify-center rounded-full shadow-sm ${statusSolidClass}`}>
                <Icon icon={meta.icon} width={26} height={26} />
              </div>
            </div>

            <h2 className={`mt-4 font-display text-xl font-bold tracking-tight ${statusTextClass}`}>
              {meta.headline}
            </h2>
            <p className="lms-receipt-muted mt-1 text-xs leading-relaxed text-muted">
              {meta.subline}
            </p>

            <p className="lms-receipt-ink mt-4 text-3xl font-bold tracking-tight text-ink tabular-nums sm:text-4xl">
              {formatRupiah(data.amount)}
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <span className={`inline-flex items-center rounded-full px-3.5 py-1 text-[11px] font-bold tracking-wider ${statusSoftClass}`}>
                {meta.badgeText}
              </span>
              {status === "Lunas" && data.autoRecorded ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-sea/15 px-2.5 py-1 text-[11px] font-semibold text-sea">
                  <Icon icon="solar:bolt-circle-bold-duotone" width={13} height={13} />
                  Auto-record
                </span>
              ) : null}
            </div>
          </div>

          {/* Divider putus-putus gaya kuitansi */}
          <div className="relative mx-5 sm:mx-6">
            <div className="lms-receipt-divider border-t border-dashed border-sand" />
          </div>

          {/* Detail Pembayaran */}
          <div className="space-y-4 px-5 py-5 sm:px-6">
            <h3 className="lms-receipt-ink text-sm font-bold text-ink">
              Detail Pembayaran
            </h3>

            <dl className="divide-y divide-line/70 text-sm">
              {rows.map((row) => (
                <div
                  key={row.label}
                  className="flex items-start justify-between gap-4 py-2.5"
                >
                  <dt className="lms-receipt-muted shrink-0 text-xs font-medium text-muted sm:text-sm">
                    {row.label}
                  </dt>
                  <dd className="lms-receipt-ink min-w-0 break-words text-right text-xs font-semibold text-ink sm:text-sm">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>

            {/* ID Transaksi */}
            <div className="lms-receipt-surface-box flex items-center justify-between gap-3 rounded-2xl border border-line bg-foam/80 px-4 py-3">
              <div className="min-w-0">
                <p className="lms-receipt-muted text-[10px] font-semibold uppercase tracking-wider text-muted">
                  ID Transaksi
                </p>
                <p className="lms-receipt-ink mt-0.5 break-all font-mono text-xs font-semibold text-ink">
                  {data.id}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyId}
                title="Salin ID Transaksi"
                className="lms-receipt-no-print inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface text-sea transition hover:bg-sea hover:text-white"
              >
                <Icon
                  icon={
                    copied
                      ? "solar:check-circle-bold-duotone"
                      : "solar:copy-bold-duotone"
                  }
                  width={16}
                  height={16}
                />
              </button>
            </div>
          </div>

          {/* Footer resmi */}
          <div className="lms-receipt-divider border-t border-line/80 px-5 py-4 text-center sm:px-6">
            <p className={`inline-flex items-center justify-center gap-1.5 text-xs font-medium ${statusTextClass}`}>
              <Icon
                icon={
                  status === "Lunas"
                    ? "solar:verified-check-bold-duotone"
                    : "solar:info-circle-bold-duotone"
                }
                width={16}
                height={16}
              />
              <span>{meta.footerText}</span>
            </p>
          </div>
        </div>

        {/* Tombol aksi (tidak ikut tercetak) */}
        <div className="lms-receipt-no-print rounded-2xl border border-line bg-surface p-3 shadow-lg">
          {actionError ? (
            <p className="mb-2 rounded-xl bg-danger/10 px-3 py-2 text-xs text-danger">
              {actionError}
            </p>
          ) : null}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              type="button"
              disabled={busy !== null}
              onClick={handleDownloadPdf}
              className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-sea px-3 text-xs font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Icon icon="solar:file-download-bold-duotone" width={17} height={17} />
              {busy === "pdf" ? "Memproses..." : "Unduh PDF"}
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={handleDownloadPng}
              className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-line bg-foam px-3 text-xs font-semibold text-ink transition hover:bg-sand/60 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Icon icon="solar:gallery-download-bold-duotone" width={17} height={17} />
              {busy === "png" ? "Memproses..." : "Unduh Gambar"}
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={handlePrint}
              className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-ink transition hover:bg-foam disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Icon icon="solar:printer-bold-duotone" width={17} height={17} />
              Cetak
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

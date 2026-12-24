"use client";

import Swal from "sweetalert2";

export async function confirmDelete(
  title: string,
  text = "Tindakan ini tidak dapat dibatalkan.",
  confirmButtonText = "Ya, Hapus",
): Promise<boolean> {
  const result = await Swal.fire({
    title,
    text,
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#dc2626",
    cancelButtonColor: "#64748b",
    confirmButtonText,
    cancelButtonText: "Batal",
    reverseButtons: true,
    focusCancel: true,
  });
  return result.isConfirmed;
}

export async function confirmAction(
  title: string,
  text?: string,
  confirmButtonText = "Ya, Lanjutkan",
): Promise<boolean> {
  const result = await Swal.fire({
    title,
    text,
    icon: "question",
    showCancelButton: true,
    confirmButtonColor: "#126AC8",
    cancelButtonColor: "#64748b",
    confirmButtonText,
    cancelButtonText: "Batal",
    reverseButtons: true,
  });
  return result.isConfirmed;
}

export async function alertSuccess(title: string, text?: string): Promise<void> {
  await Swal.fire({
    title,
    text,
    icon: "success",
    confirmButtonColor: "#126AC8",
    confirmButtonText: "OK",
  });
}

export async function alertError(title: string, text?: string): Promise<void> {
  await Swal.fire({
    title,
    text,
    icon: "error",
    confirmButtonColor: "#126AC8",
    confirmButtonText: "Tutup",
  });
}

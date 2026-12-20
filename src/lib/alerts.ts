"use client";

import type SwalType from "sweetalert2";

let swalPromise: Promise<typeof SwalType> | null = null;

function getSwal(): Promise<typeof SwalType> {
  if (!swalPromise) {
    swalPromise = import("sweetalert2").then((m) => m.default);
  }
  return swalPromise;
}

function isDarkMode(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("dark");
}

function getBaseOptions() {
  const dark = isDarkMode();
  return {
    background: dark ? "#111113" : "#FFFFFF",
    color: dark ? "#F8FAFC" : "#0F172A",
    backdrop: dark ? "rgba(0, 0, 0, 0.55)" : "rgba(15, 23, 42, 0.4)",
    buttonsStyling: false,
    customClass: {
      container: "giat-swal-backdrop",
      popup: "giat-swal-popup",
      confirmButton: "giat-swal-confirm",
      cancelButton: "giat-swal-cancel",
    },
  };
}

export async function toastSuccess(title: string) {
  const Swal = await getSwal();
  const dark = isDarkMode();
  return Swal.fire({
    toast: true,
    position: "top-end",
    icon: "success",
    title,
    showConfirmButton: false,
    timer: 2400,
    timerProgressBar: true,
    background: dark ? "#111113" : "#FFFFFF",
    color: dark ? "#F8FAFC" : "#0F172A",
    iconColor: dark ? "#34D399" : "#059669",
    customClass: {
      popup: "giat-swal-toast",
    },
  });
}

export async function toastInfo(title: string) {
  const Swal = await getSwal();
  const dark = isDarkMode();
  return Swal.fire({
    toast: true,
    position: "top-end",
    icon: "info",
    title,
    showConfirmButton: false,
    timer: 2000,
    timerProgressBar: true,
    background: dark ? "#111113" : "#FFFFFF",
    color: dark ? "#F8FAFC" : "#0F172A",
    iconColor: dark ? "#F97316" : "#EA580C",
    customClass: {
      popup: "giat-swal-toast",
    },
  });
}

export async function alertSuccess(
  title: string,
  text?: string,
  confirmText = "OK"
) {
  const Swal = await getSwal();
  const base = getBaseOptions();
  return Swal.fire({
    ...base,
    icon: "success",
    iconColor: isDarkMode() ? "#34D399" : "#059669",
    title,
    text,
    confirmButtonText: confirmText,
  });
}

export async function alertError(
  title: string,
  text?: string,
  confirmText = "OK"
) {
  const Swal = await getSwal();
  const base = getBaseOptions();
  return Swal.fire({
    ...base,
    icon: "error",
    iconColor: isDarkMode() ? "#FB7185" : "#E11D48",
    title,
    text,
    confirmButtonText: confirmText,
  });
}

export async function confirmAction({
  title,
  text,
  confirmText = "Confirm",
  cancelText = "Cancel",
  danger = true,
}: {
  title: string;
  text?: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}): Promise<boolean> {
  const Swal = await getSwal();
  const base = getBaseOptions();
  const res = await Swal.fire({
    ...base,
    icon: danger ? "warning" : "question",
    iconColor: danger
      ? isDarkMode()
        ? "#FB7185"
        : "#E11D48"
      : isDarkMode()
      ? "#F97316"
      : "#EA580C",
    title,
    text,
    showCancelButton: true,
    reverseButtons: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    customClass: {
      ...base.customClass,
      confirmButton: danger ? "giat-swal-confirm-danger" : "giat-swal-confirm",
    },
  });
  return res.isConfirmed;
}

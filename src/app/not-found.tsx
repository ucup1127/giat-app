import React from "react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <p className="font-mono text-xs font-semibold uppercase tracking-widest text-accent">
        404
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-2 text-sm text-ink-muted">
        Tautan yang kamu tuju tidak tersedia atau sudah dipindahkan.
      </p>
      <Link
        href="/"
        className="mt-7 inline-flex h-11 items-center rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white dark:bg-white dark:text-slate-900 hover:opacity-90 transition-opacity"
      >
        Kembali ke Beranda
      </Link>
    </div>
  );
}

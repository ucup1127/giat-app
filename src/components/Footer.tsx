"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useLocale } from "@/lib/i18n/context";
import { LanguageSwitcher } from "./LanguageSwitcher";

export function Footer() {
  const { locale, dict } = useLocale();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 shrink-0 border-t border-border bg-surface">
      <div className="mx-auto max-w-6xl px-4 pt-12 pb-8 sm:px-6">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-5 space-y-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 focus:outline-none"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl dark:bg-white dark:p-0.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo.png"
                  alt="GIAT Logo"
                  className="h-full w-full object-contain"
                />
              </span>
              <span className="text-lg font-bold tracking-tight text-ink">
                giat<span className="text-accent">.</span>
              </span>
            </Link>

            <p className="max-w-sm text-sm leading-relaxed text-ink-muted">
              {dict.home.footerDesc}
            </p>
          </div>

          {/* Platform Links */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
              {dict.home.footerColPlatform}
            </h3>
            <ul className="space-y-2.5 text-sm text-ink-muted">
              <li>
                <Link href="/" className="hover:text-ink transition-colors">
                  {locale === "id" ? "Beranda" : "Home"}
                </Link>
              </li>
              <li>
                <Link
                  href="/explore"
                  className="hover:text-ink transition-colors"
                >
                  {dict.nav.explore}
                </Link>
              </li>
              <li>
                <Link
                  href="/create"
                  className="hover:text-ink transition-colors"
                >
                  {dict.home.ctaCreate}
                </Link>
              </li>
              <li>
                <Link
                  href="/profile"
                  className="hover:text-ink transition-colors"
                >
                  {dict.nav.profile}
                </Link>
              </li>
            </ul>
          </div>

          {/* Categories / Formats */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
              {dict.home.footerColCategories}
            </h3>
            <ul className="space-y-2.5 text-sm text-ink-muted">
              <li>
                <Link
                  href="/create?template=TRIP"
                  className="inline-flex items-center gap-1 hover:text-ink transition-colors"
                >
                  {dict.categories.TRIP}
                  <ArrowUpRight className="h-3 w-3 opacity-60" />
                </Link>
              </li>
              <li>
                <Link
                  href="/create?template=SPORTS"
                  className="inline-flex items-center gap-1 hover:text-ink transition-colors"
                >
                  {dict.categories.SPORTS}
                  <ArrowUpRight className="h-3 w-3 opacity-60" />
                </Link>
              </li>
              <li>
                <Link
                  href="/create?template=TOURING"
                  className="inline-flex items-center gap-1 hover:text-ink transition-colors"
                >
                  {dict.categories.TOURING}
                  <ArrowUpRight className="h-3 w-3 opacity-60" />
                </Link>
              </li>
              <li>
                <Link
                  href="/create?template=CREATIVE"
                  className="inline-flex items-center gap-1 hover:text-ink transition-colors"
                >
                  {dict.categories.CREATIVE}
                  <ArrowUpRight className="h-3 w-3 opacity-60" />
                </Link>
              </li>
            </ul>
          </div>

          {/* Language & Access */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
              {dict.home.footerColPreferences}
            </h3>
            <div>
              <LanguageSwitcher compact idPrefix="footer" />
            </div>
            <p className="text-xs leading-relaxed text-ink-muted">
              {dict.home.footerColNote}
            </p>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-10 flex flex-col gap-3 border-t border-border pt-5 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} <span className="font-semibold text-ink">GIAT</span>.{" "}
            {dict.home.footerCopyright}
          </p>
          <p>{dict.home.footerBuiltFor}</p>
        </div>
      </div>
    </footer>
  );
}

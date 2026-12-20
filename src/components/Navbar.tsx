"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Moon, Plus, Sun, User } from "lucide-react";
import { useLocale } from "@/lib/i18n/context";
import { useTheme } from "./ThemeProvider";
import { useAuth } from "./AuthProvider";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { cn } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const { locale, dict } = useLocale();
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  const homeLabel = locale === "id" ? "Beranda" : "Home";

  const navItems = [
    { href: "/", label: homeLabel },
    { href: "/explore", label: dict.nav.explore },
  ];

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 transition-all duration-300",
          "bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md",
          scrolled
            ? "border-b border-slate-200/90 dark:border-zinc-800 shadow-[0_4px_24px_-12px_rgba(15,23,42,0.12)]"
            : "border-b border-slate-200/60 dark:border-zinc-800/60"
        )}
      >
        <div
          className={cn(
            "mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 transition-all duration-300",
            scrolled ? "h-14" : "h-16"
          )}
        >
          {/* Official Brand Logo */}
          <Link
            href="/"
            className="group flex items-center gap-2.5 focus:outline-none"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl dark:bg-white dark:p-0.5 transition-transform duration-200 group-hover:scale-105">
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

          {/* Center Desktop Navigation */}
          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative inline-flex items-center rounded-xl px-3.5 py-2 text-sm font-medium transition-colors",
                    active ? "text-ink" : "text-ink-muted hover:text-ink"
                  )}
                >
                  <span>{item.label}</span>
                  {active && (
                    <motion.span
                      layoutId="nav-active-dot"
                      transition={{ type: "spring", stiffness: 450, damping: 35 }}
                      className="absolute bottom-0.5 left-1/2 h-1 w-4 -translate-x-1/2 rounded-full bg-accent"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <LanguageSwitcher compact idPrefix="header" />

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? dict.nav.themeLight : dict.nav.themeDark}
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-surface text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <Link
              href="/profile"
              aria-label={user ? user.name : dict.nav.profile}
              title={user ? user.name : dict.nav.profile}
              className={cn(
                "hidden h-8 w-8 items-center justify-center rounded-xl border transition-colors md:inline-flex",
                pathname === "/profile"
                  ? "border-accent bg-accent text-white shadow-sm"
                  : "border-border bg-surface text-ink-muted hover:text-ink hover:bg-surface-muted"
              )}
            >
              <User className="h-4 w-4" />
            </Link>

            {/* Animated SVG Hamburger -> X Button (Mobile) */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={dict.nav.menu}
              aria-expanded={mobileOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-ink md:hidden cursor-pointer"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                aria-hidden="true"
              >
                <motion.line
                  x1="2.5"
                  y1="4.5"
                  x2="15.5"
                  y2="4.5"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  animate={
                    mobileOpen
                      ? { rotate: 45, y: 4.5, originX: "9px", originY: "4.5px" }
                      : { rotate: 0, y: 0, originX: "9px", originY: "4.5px" }
                  }
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                />
                <motion.line
                  x1="2.5"
                  y1="9"
                  x2="15.5"
                  y2="9"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  animate={mobileOpen ? { opacity: 0, scaleX: 0.4 } : { opacity: 1, scaleX: 1 }}
                  transition={{ duration: 0.2 }}
                />
                <motion.line
                  x1="2.5"
                  y1="13.5"
                  x2="15.5"
                  y2="13.5"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  animate={
                    mobileOpen
                      ? { rotate: -45, y: -4.5, originX: "9px", originY: "13.5px" }
                      : { rotate: 0, y: 0, originX: "9px", originY: "13.5px" }
                  }
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Down Drawer with Backdrop Blur & Stagger */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-30 md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-slate-900/30 dark:bg-black/50 backdrop-blur-sm"
            />
            <motion.nav
              initial={{ opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="relative mt-14 border-b border-border bg-surface/95 backdrop-blur-xl px-4 py-5 shadow-xl"
            >
              <motion.div
                initial="hidden"
                animate="visible"
                variants={{
                  hidden: {},
                  visible: {
                    transition: { staggerChildren: 0.055, delayChildren: 0.05 },
                  },
                }}
                className="flex flex-col gap-1.5"
              >
                {[
                  { href: "/", label: homeLabel },
                  { href: "/explore", label: dict.nav.explore },
                  {
                    href: "/profile",
                    label: user
                      ? `${dict.nav.profile} (${user.name.split(" ")[0]})`
                      : dict.nav.signIn,
                  },
                ].map((link) => (
                  <motion.div
                    key={link.href}
                    variants={{
                      hidden: { opacity: 0, y: -8 },
                      visible: { opacity: 1, y: 0 },
                    }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <Link
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition-colors",
                        pathname === link.href
                          ? "bg-surface-muted text-ink font-semibold"
                          : "text-ink-muted hover:bg-surface-muted hover:text-ink"
                      )}
                    >
                      <span>{link.label}</span>
                      {pathname === link.href && (
                        <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                      )}
                    </Link>
                  </motion.div>
                ))}

                <motion.div
                  variants={{
                    hidden: { opacity: 0, y: -8 },
                    visible: { opacity: 1, y: 0 },
                  }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="pt-2"
                >
                  <Link
                    href="/create"
                    onClick={() => setMobileOpen(false)}
                    className="flex h-11 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-white shadow-sm hover:bg-accent-hover transition-colors"
                  >
                    <Plus className="h-4 w-4 stroke-[2.5]" />
                    <span>{dict.home.ctaCreate}</span>
                  </Link>
                </motion.div>
              </motion.div>
            </motion.nav>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

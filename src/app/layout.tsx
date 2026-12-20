import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { getServerLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n";
import { LocaleProvider } from "@/lib/i18n/context";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/components/AuthProvider";
//import { Navbar as _unusedNav } from "@/components/Navbar";
import { AppChrome } from "@/components/AppChrome";
import { getSession } from "@/lib/auth";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  const dict = getDictionary(locale);
  return {
    title: dict.meta.title,
    description: dict.meta.description,
    applicationName: "GIAT",
    appleWebApp: {
      capable: true,
      title: "GIAT",
      statusBarStyle: "default",
    },
    icons: {
      icon: "/logo.png",
      apple: "/logo.png",
    },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAFAFA" },
    { media: "(prefers-color-scheme: dark)", color: "#09090B" },
  ],
  width: "device-width",
  initialScale: 1,
};

const themeScript = `(function(){try{var s=localStorage.getItem('giat_theme');if(s==='dark'||(!s&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}})();`;

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [locale, session] = await Promise.all([
    getServerLocale(),
    getSession(),
  ]);

  const initialUser = session
    ? {
        id: session.userId,
        name: session.name,
        email: session.email,
        phone: null,
        locale: session.locale,
        role: session.role,
        createdAt: "",
      }
    : null;

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${jakarta.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-dvh flex-col bg-bg text-ink antialiased overflow-x-clip">
        <ThemeProvider>
          <LocaleProvider initialLocale={locale}>
            <AuthProvider initialUser={initialUser}>
              <AppChrome>{children}</AppChrome>
            </AuthProvider>
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

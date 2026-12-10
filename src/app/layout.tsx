import type { Metadata } from "next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarNav, SidebarSkeleton } from "@/components/site/sidebar-nav";
import { ThemeToggle } from "@/components/site/theme-toggle";
import { SearchPalette } from "@/components/site/search-palette";
import { MobileNav } from "@/components/site/mobile-nav";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// A distinct editorial serif for headings — the "reference book" feel the
// visual design pass calls for (docs/03-ROADMAP.md Phase 4), paired with
// Geist Sans for body/UI text so the two don't compete.
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "macOS Mastery Guide",
  description:
    "A deep-dive guide to macOS commands, the filesystem, and how the OS works internally.",
};

// Sets the `dark` class before first paint, from a stored preference or the
// OS setting — avoids a flash of the wrong theme. Kept inline (not a
// separate script file) so it runs synchronously, before anything renders.
const THEME_SCRIPT = `
  (function () {
    var stored = localStorage.getItem('theme');
    var dark = stored === 'dark' || (!stored && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', dark);
  })();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <TooltipProvider>
          <header className="print-hidden flex h-14 shrink-0 items-center justify-between gap-4 border-b px-4">
            <div className="flex items-center gap-2 md:gap-5">
              <MobileNav>
                <Suspense fallback={<SidebarSkeleton />}>
                  <SidebarNav />
                </Suspense>
              </MobileNav>
              <Link
                href="/"
                className="font-heading text-base font-semibold whitespace-nowrap sm:text-lg"
              >
                macOS Mastery Guide
              </Link>
              <nav className="hidden items-center gap-4 text-sm text-muted-foreground md:flex">
                <Link href="/commands" className="hover:text-foreground">
                  Commands
                </Link>
                <Link href="/progress" className="hover:text-foreground">
                  Progress
                </Link>
              </nav>
            </div>
            <div className="flex items-center gap-2">
              <SearchPalette />
              <ThemeToggle />
            </div>
          </header>
          <div className="flex flex-1">
            <aside className="print-hidden hidden w-64 shrink-0 border-r md:block">
              <Suspense fallback={<SidebarSkeleton />}>
                <SidebarNav />
              </Suspense>
            </aside>
            <main className="min-w-0 flex-1">{children}</main>
          </div>
        </TooltipProvider>
      </body>
    </html>
  );
}

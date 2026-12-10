import type { Metadata } from "next";
import { DM_Sans, Fraunces, IBM_Plex_Mono } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarNav, SidebarSkeleton } from "@/components/site/sidebar-nav";
import { ThemeToggle } from "@/components/site/theme-toggle";
import { SearchPalette } from "@/components/site/search-palette";
import { MobileNav } from "@/components/site/mobile-nav";
import "./globals.css";
import "./book.css";

// The book's type: DM Sans for the interface, Fraunces for headings, IBM Plex
// Mono for code and folios. Long reading text uses Georgia (app/book.css).
const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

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
    document.documentElement.classList.add('js');
  })();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${dmSans.variable} ${plexMono.variable} ${fraunces.variable} h-full antialiased`}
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
                <Link href="/?view=contents" className="hover:text-foreground">
                  Contents
                </Link>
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
          <main className="min-w-0 flex-1">{children}</main>
        </TooltipProvider>
      </body>
    </html>
  );
}

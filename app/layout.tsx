import type React from "react";
import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { clerkAppearance } from "@/lib/clerkAppearance";
import ConvexClientProvider from "@/components/ConvexClientProvider";
import Nav from "@/components/Nav";
import "./globals.css";

const display = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], axes: ["opsz"] });
const text = Figtree({ variable: "--font-figtree", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "LendLoop",
  description: "Borrow what you need. Lend what you don't.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable} h-full antialiased [scrollbar-gutter:stable]`}>
      <body className="flex min-h-full flex-col bg-canvas font-text text-body text-ink tabular-nums">
        {/* dynamic: the session is in the first render, so the nav doesn't grow once Clerk loads in the browser. */}
        <ClerkProvider dynamic appearance={clerkAppearance}>
          <ConvexClientProvider>
            <Nav />
            <main className="mx-auto flex w-full max-w-page flex-1 flex-col px-5 pt-8 pb-16 sm:pt-12">{children}</main>
          </ConvexClientProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}

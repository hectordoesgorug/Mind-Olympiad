import type { Metadata } from "next";
import Script from "next/script";
import { ThemeProvider } from "@/components/theme-provider";
import { GameProvider } from "@/components/game-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Mind Olympiad — Trivia Championship", template: "%s · Mind Olympiad" },
  description: "A scholarly home for educational trivia and curious minds.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html data-scroll-behavior="smooth" lang="en" suppressHydrationWarning>
      <head>
        <Script id="appearance-bootstrap" src="/appearance-bootstrap.js" strategy="beforeInteractive" />
      </head>
      <body><ThemeProvider><GameProvider>{children}</GameProvider></ThemeProvider></body>
    </html>
  );
}


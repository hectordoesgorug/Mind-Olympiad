import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OLYMPIAD — Trivia Championship",
  description: "Mind Olympiad: Trivia Championship",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}


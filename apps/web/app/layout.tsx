import type { Metadata } from "next";
import { Anuphan, Mitr } from "next/font/google";

import "./globals.css";

// ADR 0017: downloaded at build time and served by the app itself; system fonts are the fallback.
const mitr = Mitr({ subsets: ["thai", "latin"], weight: ["500", "600"], variable: "--font-mitr", display: "swap" });
const anuphan = Anuphan({ subsets: ["thai", "latin"], variable: "--font-anuphan", display: "swap" });

export const metadata: Metadata = {
  title: "ระบบแนะนำอาชีพและวิเคราะห์ช่องว่างทักษะ",
  description:
    "Career Prediction and Skill Gap Analysis System for Mass Communication Technology Students",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th" className={`${mitr.variable} ${anuphan.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}

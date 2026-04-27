import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Scaify",
  description: "Scaify - Architectural Ledger",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
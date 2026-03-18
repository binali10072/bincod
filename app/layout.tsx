import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Universal Video Downloader",
  description:
    "Download your own/public videos from YouTube, Instagram, and TikTok.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}

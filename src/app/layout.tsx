import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Spotify Sorter",
  description: "Sort your liked songs into playlists",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full bg-[var(--bg-base)]">
      <body className="noise-bg min-h-dvh bg-[var(--bg-base)] antialiased">{children}</body>
    </html>
  );
}

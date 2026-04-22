import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Firestarter",
  description: "Local-first daily training dashboard for founder-level marketing and sales practice.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

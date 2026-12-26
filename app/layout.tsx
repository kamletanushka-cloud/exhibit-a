import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#f7f3ea",
};

export const metadata: Metadata = {
  title: "Exhibit A — Your Checkout, Under Investigation",
  description:
    "Exhibit A uses AI to spot hidden charges, fake urgency, preselected add-ons and confusing consent design before you pay.",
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
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DailyDo — Your day, made doable",
  description: "A simple personal to-do list with AI-powered daily suggestions."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

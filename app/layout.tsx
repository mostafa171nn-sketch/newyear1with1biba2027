import type { Metadata } from "next";
import "./globals.css";
import BackgroundAudio from "@/components/BackgroundAudio";

export const metadata: Metadata = {
  title: "For You | Habiba",
  description: "A cinematic birthday experience for Habiba.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <BackgroundAudio />
        {children}
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Sora, Space_Grotesk, Instrument_Serif, Press_Start_2P } from "next/font/google";
import "./globals.css";

const pixel = Press_Start_2P({
  variable: "--font-pixel",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

const sora = Sora({ variable: "--font-sans", subsets: ["latin"], display: "swap" });
const grotesk = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
});
const serif = Instrument_Serif({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

export const metadata: Metadata = {
  title: "OXYGEN.STUDIO",
  description:
    "OXYGEN.STUDIO — four impossible little worlds. Interactive web experiences by @mind.cleanser.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${sora.variable} ${grotesk.variable} ${serif.variable} ${pixel.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}

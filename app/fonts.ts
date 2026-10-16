import { Geist, Geist_Mono } from "next/font/google";

// Shared by the root layout and global-error, which renders its own document when the root layout fails. The theme's
// font-sans and font-mono read these two variables.
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const fontVariables = `${geistSans.variable} ${geistMono.variable}`;

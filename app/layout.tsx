import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Toaster } from "sonner";

const ttHoves = localFont({
  variable: "--font-tt-hoves",
  src: [
    {
      path: "../public/fonts/TT Hoves Pro Trial Regular.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../public/fonts/TT Hoves Pro Trial Medium.ttf",
      weight: "500",
      style: "normal",
    },
    {
      path: "../public/fonts/TT Hoves Pro Trial DemiBold.ttf",
      weight: "600",
      style: "normal",
    },
    {
      path: "../public/fonts/TT Hoves Pro Trial Expanded Black.ttf",
      weight: "800",
      style: "normal",
    },
  ],
});

export const metadata: Metadata = {
  title: "CAAMP OS",
  description: "Studio Management System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
  lang="en"
  className={`${ttHoves.variable} dark h-full antialiased`}
  style={{ fontFamily: "var(--font-tt-hoves)" }}
>
      <body className="min-h-full flex flex-col">
  {children}

  <Toaster
  theme="dark"
  richColors
  expand
  visibleToasts={5}
  position="top-right"
/>
</body>
    </html>
  );
}
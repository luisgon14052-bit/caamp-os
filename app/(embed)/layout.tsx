import type { Metadata } from "next";

export const metadata: Metadata = { title: "CAAMP", robots: { index: false } };

export default function EmbedLayout({ children }: { children: React.ReactNode }) {
  return children;
}

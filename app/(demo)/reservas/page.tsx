import type { Metadata, Viewport } from "next";

import { AuthGate } from "@/components/auth/auth-gate";
import { BookingDemo } from "@/components/booking/booking-demo";

export const metadata: Metadata = { title: "CAAMP | Demo de reservas" };
export const viewport: Viewport = { themeColor: "#000000", viewportFit: "cover" };

export default function BookingDemoPage() {
  return (
    <AuthGate>
      <BookingDemo />
    </AuthGate>
  );
}

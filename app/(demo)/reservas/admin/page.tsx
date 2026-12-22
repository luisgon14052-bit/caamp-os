import type { Metadata } from "next";

import { AuthGate } from "@/components/auth/auth-gate";
import { AdminDemo } from "@/components/booking/admin-demo";

export const metadata: Metadata = { title: "CAAMP | Demo de administración" };

export default function AdminDemoPage() {
  return (
    <AuthGate>
      <AdminDemo />
    </AuthGate>
  );
}

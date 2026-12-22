import { AuthGate } from "@/components/auth/auth-gate";
import { AppShell } from "@/components/layout/app-shell";
import { ScheduleProvider } from "@/lib/context/schedule-context";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <ScheduleProvider>
        <AppShell>{children}</AppShell>
      </ScheduleProvider>
    </AuthGate>
  );
}

import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { getPlatformSettings } from '@/lib/settings';
import AppShell from '@/components/layout/app-shell';
import { ToastProvider } from '@/components/ui/toast';
import { EventProvider } from '@/components/providers/EventProvider';
import MaintenanceBlocker from '@/components/layout/maintenance-blocker';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  const flags = await getPlatformSettings();

  if (!session) {
    redirect('/login');
  }

  if (flags.maintenance_mode && session.role !== 'ADMIN') {
    return <MaintenanceBlocker />;
  }
  // Active session suspension check
  const prismaModule = await import('@/lib/prisma');
  const dbUser = await prismaModule.default.users.findUnique({
    where: { id: session.id },
    select: { is_suspended: true, suspended_until: true }
  });
  console.log('[LAYOUT] Suspension check — session.id:', session.id, 'dbUser:', JSON.stringify(dbUser));

  if (dbUser?.is_suspended) {
    console.log('[LAYOUT] User IS suspended. suspended_until:', dbUser.suspended_until);
    if (!dbUser.suspended_until) {
      // Indefinite suspension (no end date) — always block
      console.log('[LAYOUT] Redirecting to /suspended (indefinite)');
      redirect('/suspended');
    } else if (new Date() < new Date(dbUser.suspended_until)) {
      // Time-limited suspension still active
      console.log('[LAYOUT] Redirecting to /suspended (time-limited, expires:', dbUser.suspended_until, ')');
      redirect('/suspended');
    } else {
      // Suspension has expired — auto-lift
      console.log('[LAYOUT] Suspension expired, auto-lifting');
      await prismaModule.default.users.update({
        where: { id: session.id },
        data: { is_suspended: false, suspended_until: null, suspension_reason: null } as any
      });
    }
  } else {
    console.log('[LAYOUT] User is NOT suspended, proceeding normally');
  }

  return (
    <AppShell user={session as any} flags={flags}>
      <ToastProvider>
        <EventProvider>{children}</EventProvider>
      </ToastProvider>
    </AppShell>
  );

}

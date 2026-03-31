import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import SuspendedClient from './SuspendedClient';


export default async function SuspendedPage() {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  const user = await prisma.users.findUnique({
    where: { id: session.id },
    select: { is_suspended: true, suspended_until: true, suspension_reason: true } as any
  });

  if (!user?.is_suspended) {
    redirect('/notes');
  }

  const untilDateRaw = (user as any).suspended_until;

  // If there's an expiry date and it has passed, auto-lift
  if (untilDateRaw) {
    const until = new Date(untilDateRaw as string | number | Date);
    const now = new Date();
    if (now >= until) {
      await prisma.users.update({
        where: { id: session.id },
        data: { is_suspended: false, suspended_until: null, suspension_reason: null } as any
      });
      redirect('/notes');
    }

    // Still active time-limited suspension
    return (
      <SuspendedClient 
        until={until.toISOString()} 
        reason={(user as any).suspension_reason || 'Violation of community guidelines'} 
      />
    );
  }

  // Indefinite suspension (no end date)
  return (
    <SuspendedClient 
      reason={(user as any).suspension_reason || 'Violation of community guidelines'} 
    />
  );
}

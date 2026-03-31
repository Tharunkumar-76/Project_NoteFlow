import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import AdminShell from '@/components/layout/admin-shell';
import { ToastProvider } from '@/components/ui/toast';
import AdminCommandBar from '@/components/admin/admin-command-bar';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  // If not logged in, or not an ADMIN, kick them out
  if (!session || session.role !== 'ADMIN') {
    redirect('/login');
  }

  return (
    <ToastProvider>
      <AdminShell user={session as any}>
        {children}
        <AdminCommandBar />
      </AdminShell>
    </ToastProvider>
  );
}


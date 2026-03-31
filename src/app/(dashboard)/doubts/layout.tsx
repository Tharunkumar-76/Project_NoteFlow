import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';

export default async function DoubtsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (session?.role === 'TEACHER') {
    redirect('/dashboard');
  }

  return <>{children}</>;
}

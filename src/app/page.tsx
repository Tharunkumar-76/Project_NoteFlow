import { getSession } from '@/lib/auth';
import { getUserById } from '@/lib/users';
import Navbar from '@/components/home/Navbar';
import Hero from '@/components/home/Hero'; // Force TS Server refresh
import Features from '@/components/home/Features';
import HowItWorks from '@/components/home/HowItWorks';
import StatsCounter from '@/components/home/Stats';
import TrendingTopics from '@/components/home/TrendingTopics';
import CollegeUpdates from '@/components/home/CollegeUpdates';
import FAQ from '@/components/home/FAQ';
import Footer from '@/components/home/Footer';

export default async function HomePage() {
  const session = await getSession();
  const isLoggedIn = !!session;

  let userData: { name: string; avatarUrl?: string } | null = null;
  if (session) {
    const fullUser = await getUserById(session.id);
    userData = {
      name: session.name,
      avatarUrl: session.avatar_url || fullUser?.avatar_url || undefined,
    };
  }

  return (
    <div className="min-h-screen bg-(--bg) flex flex-col overflow-hidden font-sans scroll-smooth">
      <Navbar isLoggedIn={isLoggedIn} user={userData} />
      
      <main className="flex-1 flex flex-col items-center w-full">
        <Hero isLoggedIn={isLoggedIn} />
        <StatsCounter />
        <CollegeUpdates />
        <Features />
        <TrendingTopics />
        <HowItWorks />
        <FAQ />
      </main>

      <Footer />
    </div>
  );
}

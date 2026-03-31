'use client';

import Link from 'next/link';
import { LogIn } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils'; // Assuming this exists or using clsx/tailwind-merge

interface NavbarProps {
  isLoggedIn: boolean;
  user?: { name: string; avatarUrl?: string } | null;
}

export default function Navbar({ isLoggedIn, user }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        scrolled
          ? 'bg-white/80 backdrop-blur-md shadow-sm border-b border-(--glass-border) py-3'
          : 'bg-transparent py-5'
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-row items-center justify-between">
        
        {/* Logo Section spans entire width */}
        <Link href="/" className="flex items-center w-full h-full group">
          <div className="relative h-12 md:h-16 xl:h-20 w-full flex items-center justify-center transition-transform group-hover:scale-[1.01]">
            <img 
              src="/images/veltech-banner.png" 
              alt="Vel Tech Rangarajan Dr. Sagunthala R&D Institute of Science and Technology" 
              className="h-full w-full object-contain"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
                (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
              }}
            />
            <span className="hidden font-bold text-2xl tracking-tighter text-(--primary)">
              NoteFlow
            </span>
          </div>
        </Link>

        {/* Auth Navigation */}
        <nav className="absolute right-4 md:right-8 flex items-center">
          {isLoggedIn && user ? (
            <Link
              href="/profile"
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-(--primary)/10 text-(--primary) hover:bg-(--primary)/20 transition-all duration-200 font-medium text-sm group"
            >
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="w-7 h-7 rounded-full object-cover ring-2 ring-(--primary)/30 group-hover:ring-(--primary)/60 transition-all"
                />
              ) : (
                <span className="w-7 h-7 rounded-full bg-(--primary) text-white flex items-center justify-center text-xs font-bold ring-2 ring-(--primary)/30 group-hover:ring-(--primary)/60 transition-all">
                  {user.name.charAt(0).toUpperCase()}
                </span>
              )}
              <span className="hidden sm:inline">{user.name}</span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-(--primary) text-white hover:bg-(--primary-dark) shadow-md hover:shadow-lg transition-all duration-200 font-medium text-sm group"
            >
              <LogIn className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              <span>Login</span>
            </Link>
          )}
        </nav>
        
        {/* Mobile menu button could go here... */}

      </div>
    </header>
  );
}

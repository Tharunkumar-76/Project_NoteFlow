'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import {
  BookOpen,
  Upload,
  MessageCircleQuestion,
  Lightbulb,
  Menu,
  X,
  LogOut,
  Trophy,
  GraduationCap,
  ShieldAlert,
  Calendar,
  Bookmark,
  ListTodo,
  BrainCircuit,
  LayoutDashboard,
  Crown,
  Library,
} from 'lucide-react';
import type { SessionUser } from '@/types';
import NotificationBell from './NotificationBell';

interface AppShellProps {
  children: React.ReactNode;
  user: SessionUser;
  flags?: Record<string, boolean>;
}

const studentNav = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/planner', label: 'Planner', icon: ListTodo },
  { href: '/revision', label: 'Revision', icon: BrainCircuit },
  { href: '/notes', label: 'Library', icon: Library },
  { href: '/doubts', label: 'Ask Doubts', icon: MessageCircleQuestion },
  { href: '/hub', label: 'Community', icon: Lightbulb },
  { href: '/events', label: 'Events', icon: Calendar },
  { href: '/leaderboard', label: 'Leaderboard', icon: Crown },
  { href: '/bookmarks', label: 'Bookmarks', icon: Bookmark },
  { href: '/profile', label: 'My Profile', icon: Trophy },
];

const teacherNav = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/upload', label: 'Upload', icon: Upload },
  { href: '/notes', label: 'Library', icon: Library },
  { href: '/hub', label: 'Community', icon: Lightbulb },
  { href: '/events', label: 'Events', icon: Calendar },
  { href: '/leaderboard', label: 'Leaderboard', icon: Crown },
  { href: '/bookmarks', label: 'Bookmarks', icon: Bookmark },
  { href: '/profile', label: 'My Profile', icon: Trophy },
];

export default function AppShell({ children, user, flags = {} }: AppShellProps) {
  const pathname = usePathname();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [reputation, setReputation] = useState(user.reputation_points || 0);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user.avatar_url || null);

  const [mousePos, setMousePos] = useState({ x: 999, y: 999 });
  const [windowHeight, setWindowHeight] = useState(0);

  useEffect(() => { 
    const timer = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const fetchUserMeta = async () => {
      try {
        const res = await fetch('/api/users/reputation');
        if (res.ok) {
          const data = await res.json();
          if (typeof data.reputation_points === 'number') {
            setReputation(data.reputation_points);
          }
          if (data.avatar_url !== undefined) {
            setAvatarUrl(data.avatar_url || null);
          }
        }
      } catch (e) {
        // Ignore
      }
    };

    fetchUserMeta();
    window.addEventListener('focus', fetchUserMeta);
    return () => window.removeEventListener('focus', fetchUserMeta);
  }, []);

  // Spatial Advanced Sidebar Engine
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    // Smooth threshold detection
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
      
      if (window.innerWidth >= 1024) { // lg breakpoint
        if (e.clientX <= 25 && !isSidebarOpen) {
          setIsSidebarOpen(true);
        } else if (e.clientX > 320 && isSidebarOpen) {
          setIsSidebarOpen(false);
        }
      }
    };

    const handleMouseLeave = () => {
      setMousePos({ x: 999, y: 999 });
      setIsSidebarOpen(false);
    };

    const handleResize = () => setWindowHeight(window.innerHeight);
    
    window.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseleave', handleMouseLeave);
    window.addEventListener('resize', handleResize);
    handleResize();
    
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('resize', handleResize);
    };
  }, [isSidebarOpen]);

  const isFeatureDisabled = (href: string) => {
    switch (href) {
      case '/notes': return flags.enable_notes === false;
      case '/doubts': return flags.enable_doubts === false;
      case '/hub': return flags.enable_community === false;
      case '/events': return flags.enable_events === false;
      case '/leaderboard': return flags.enable_leaderboard === false;
      case '/bookmarks': return flags.enable_bookmarks === false;
      default: return false;
    }
  };

  // Filter Nav Items Based on Feature Flags
  const filterFeatures = (items: typeof studentNav) => {
    return items.filter(item => {
      // Phase 2 Checks
      const phase2Routes = ['/planner', '/revision'];
      // We no longer hide individual modules if they are disabled (enable_notes, etc.).
      // Instead, they remain visible, and clicking them shows the "Under Construction" page.
      if (!flags.phase2_features && phase2Routes.includes(item.href)) return false;
      
      return true;
    });
  };

  const baseNavItems = user.role === 'STUDENT' ? filterFeatures(studentNav) : filterFeatures(teacherNav);
  
  const navItems = user.role === 'ADMIN'
    ? [...baseNavItems, { href: '/admin-dashboard', label: 'Admin Portal', icon: ShieldAlert }]
    : baseNavItems;

  const handleLogout = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  };

  if (!mounted) return null;

  // The Magic Ribbon Math (Physics simulation via SVG path)
  const maxPull = 45;
  const influence = 250;
  let stringPath = `M 0 0 L 0 ${windowHeight}`;
  let stringOpacity = 0;
  
  if (!isSidebarOpen && mousePos.x < 150) {
    const intensity = Math.max(0, 1 - mousePos.x / 150); // scales 0 to 1
    const pull = maxPull * intensity;
    const startY = Math.max(0, mousePos.y - influence);
    const endY = Math.min(windowHeight, mousePos.y + influence);
    
    // Cubic bezier curve that interpolates a string stretched toward the cursor Y position.
    stringPath = `M 0 0 L 0 ${startY} C 0 ${mousePos.y - influence/2}, ${pull} ${mousePos.y - influence/3}, ${pull} ${mousePos.y} C ${pull} ${mousePos.y + influence/3}, 0 ${mousePos.y + influence/2}, 0 ${endY} L 0 ${windowHeight}`;
    stringOpacity = intensity;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 relative selection:bg-(--primary) selection:text-white">
      {/* Mobile overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* "The Magnetic Ribbon" - World First Edge Tracker */}
      <div className="hidden lg:block fixed inset-y-0 left-0 w-40 pointer-events-none z-40">
        <svg height="100%" width="100%" className="absolute inset-0" style={{ filter: 'drop-shadow(2px 0 12px rgba(44, 100, 209, 0.5))' }}>
          <path
            d={stringPath}
            fill="none"
            stroke="var(--primary)"
            strokeWidth={3}
            strokeLinecap="round"
            className="transition-opacity duration-300 ease-out"
            style={{ opacity: stringOpacity }}
          />
        </svg>
      </div>

      {/* Invisible hot-edge trigger area for touch/pen laptops */}
      <div 
        className="hidden lg:block fixed inset-y-0 left-0 w-4 z-50 cursor-pointer" 
        onClick={() => setIsSidebarOpen(true)}
        title="Reveal Navigation"
      />

      {/* Advanced Floating Glass Deck */}
      <aside
        className={`
          fixed z-50 flex flex-col overflow-hidden will-change-transform
          transition-all duration-600 ease-[cubic-bezier(0.16,1,0.3,1)]
          
          /* Mobile styles: traditional sliding drawer */
          max-lg:inset-y-0 max-lg:left-0 max-lg:w-[280px] max-lg:bg-white max-lg:border-r max-lg:border-slate-200
          
          /* Desktop styles: Floating Glass Island */
          lg:w-[270px] lg:top-5 lg:bottom-5 lg:left-5 lg:rounded-3xl lg:border lg:border-white/50
          lg:bg-white/70 lg:backdrop-blur-3xl lg:shadow-[0_24px_60px_-15px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.7)]
          
          ${isSidebarOpen 
            ? 'translate-x-0 opacity-100 max-lg:scale-100 lg:rotate-y-0 lg:scale-100' 
            : 'max-lg:-translate-x-full lg:translate-x-[-150%] lg:scale-90 lg:opacity-0 lg:-rotate-y-12'}
        `}
        style={{ perspective: '1200px' }}
      >
        {/* Futuristic Logo Header */}
        <div className="flex items-center gap-3.5 px-6 py-6 relative">
          <div className="w-10 h-10 rounded-2xl bg-white shadow-lg shadow-(--primary)/30 flex items-center justify-center shrink-0 border border-slate-200 relative z-10 overflow-hidden">
            <Image src="/images/veltech-seal.png" alt="Vel Tech" width={28} height={28} className="object-contain" />
          </div>
          <div className="flex flex-col justify-center relative z-10 leading-tight">
            <h1 className="text-xl font-black tracking-tighter bg-clip-text text-transparent bg-linear-to-r from-slate-900 via-slate-700 to-slate-900">NoteFlow</h1>
            <p className="text-[10px] text-slate-500 font-bold tracking-widest uppercase">VelTech AI</p>
          </div>
          <button
            onClick={() => setIsSidebarOpen(false)}
            aria-label="Close navigation menu"
            className="ml-auto lg:hidden p-2 rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Separator */}
        <div className="px-6 mb-2"><div className="w-full h-px bg-linear-to-r from-slate-200/50 via-slate-300 to-transparent" /></div>

        {/* Floating Nav List */}
        <nav className="flex-1 px-4 py-2 space-y-1.5 overflow-y-auto overflow-x-hidden [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:bg-slate-300/60 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-slate-400 [&::-webkit-scrollbar-track]:transparent relative z-10 w-full mb-4">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => window.innerWidth < 1024 && setIsSidebarOpen(false)}
                className={`
                  flex items-center gap-3.5 px-3.5 py-3 rounded-2xl transition-all duration-300 relative group isolation-auto
                  ${isActive
                    ? 'text-(--primary) font-black bg-blue-50/50 shadow-[0_2px_12px_rgba(44,100,209,0.08)] before:absolute before:inset-x-4 before:-bottom-1.5 before:h-1 before:bg-(--primary) before:rounded-t-full'
                    : 'text-slate-600 font-semibold hover:text-slate-900 hover:bg-white/60'
                  }
                  ${isFeatureDisabled(item.href) ? 'opacity-80' : ''}
                `}
              >
                {/* Active Indicator Layer */}
                {isActive && (
                  <div className="absolute inset-0 bg-white border border-white/80 rounded-2xl -z-10 shadow-sm" />
                )}
                
                {/* Magnetic Hover Indicator for Inactive items */}
                {!isActive && (
                  <div className="absolute inset-0 bg-linear-to-r from-white/90 to-white/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl -z-10" />
                )}

                <div className={`
                  flex items-center justify-center w-8 h-8 rounded-xl transition-all duration-500
                  ${isActive ? 'bg-(--primary)/10 text-(--primary)' : 'bg-transparent text-slate-400 group-hover:text-slate-800'}
                `}>
                  <Icon className={`w-4 h-4 shrink-0 transition-transform duration-500 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`} />
                </div>
                
                <span className="whitespace-nowrap tracking-wide">{item.label}</span>
                
                {isFeatureDisabled(item.href) ? (
                  <span className="ml-auto text-[9px] uppercase tracking-wider bg-indigo-50 text-indigo-500 px-1.5 py-0.5 rounded-md font-black border border-indigo-100 shrink-0">
                    Coming Soon
                  </span>
                ) : isActive ? (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-(--primary) shadow-[0_0_8px_var(--primary)]" />
                ) : null}
              </Link>
            );
          })}
        </nav>

        {/* Profile Deck Component */}
        <div className="p-4 mt-auto border-t border-slate-200/50 bg-white/50 backdrop-blur-md flex flex-col gap-2 relative z-10 w-full">
           <Link href="/profile" className="flex items-center gap-3 p-3 rounded-2xl bg-white border border-slate-100 hover:border-blue-200 transition-all duration-300 shadow-sm hover:shadow-md group overflow-hidden">
              <div className="w-10 h-10 rounded-full bg-linear-to-tr from-slate-900 to-slate-700 text-white flex items-center justify-center font-bold text-sm group-hover:scale-105 transition-transform duration-300 shadow-inner ring-2 ring-white shrink-0 overflow-hidden">
                 {avatarUrl ? (
                   <img src={avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                 ) : (
                   user.name.charAt(0).toUpperCase()
                 )}
              </div>
              <div className="flex-1 min-w-0 pr-2">
                 <p className="font-bold text-sm truncate text-slate-800 group-hover:text-(--primary) transition-colors">{user.name}</p>
                 <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-bold px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-600 tracking-wider text-[9px] uppercase border border-emerald-100">
                      {user.role}
                    </span>
                    <div className="flex items-center gap-1">
                      <Trophy className="w-3.5 h-3.5 text-amber-500 drop-shadow-sm" />
                      <span className="font-bold text-[11px] text-slate-600">{reputation}</span>
                    </div>
                 </div>
              </div>
           </Link>
           <button
             onClick={handleLogout}
             className="flex items-center justify-center gap-2 w-full p-2.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-500 hover:text-white transition-all duration-300 font-bold text-xs border border-red-100 hover:border-red-500 group shadow-sm"
           >
             <LogOut className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
             <span className="tracking-wide">Sign Out</span>
           </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className={`
        flex-1 flex flex-col h-screen overflow-hidden max-w-full
        transition-all duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] 
        ${isSidebarOpen ? 'lg:pl-16 lg:blur-sm lg:opacity-60 lg:scale-[0.98]' : ''}
      `}>
        {/* Top bar (mobile fallback) */}
        <header className="lg:hidden flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 bg-white/80 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="p-2 -ml-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2.5 mx-auto">
              <div className="w-7 h-7 rounded-lg bg-white shadow-md flex items-center justify-center border border-slate-200 overflow-hidden">
                <Image src="/images/veltech-seal.png" alt="Vel Tech" width={20} height={20} className="object-contain" />
              </div>
              <span className="font-black tracking-tight text-slate-800">NoteFlow</span>
            </div>
          </div>
        </header>

        {/* Floating Notification Bell */}
        <div className="fixed bottom-20 sm:bottom-6 right-4 sm:right-6 lg:bottom-10 lg:right-10 z-100">
          <NotificationBell />
        </div>

        {/* Page Wraps around Children */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden w-full max-w-full h-full relative">
          <div className="relative z-10 p-3 sm:p-4 md:p-8 max-w-7xl mx-auto w-full h-full overflow-x-hidden">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useSyncExternalStore } from 'react';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  FileText,
  Menu,
  X,
  LogOut,
  ShieldAlert,
  Flag,
  Settings,
  Activity,
  Megaphone,
  ShieldCheck,
  Bot,
  Trophy,
  Network,
  Server,
  PieChart,
  Workflow,
  Radio,
  Grid3x3,
  Download,
  ToggleRight,
  BarChart3,
  Building2,
  BarChart2,
} from 'lucide-react';
import type { SessionUser } from '@/types';

interface AppShellProps {
  children: React.ReactNode;
  user: SessionUser;
}

const adminNav = [
  { href: '/admin-dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/pulse', label: 'Platform Pulse', icon: Radio },
  { href: '/users', label: 'User Management', icon: Users },
  { href: '/subjects', label: 'Subjects & Enrollments', icon: BookOpen },
  { href: '/content', label: 'Content Moderation', icon: FileText },
  { href: '/moderation/rules', label: 'Auto-Moderation Engine', icon: Bot },
  { href: '/knowledge-graph', label: 'Knowledge Graph', icon: Network },
  { href: '/gamification', label: 'Gamification Defaults', icon: Trophy },
  { href: '/engagement', label: 'Engagement Scoreboard', icon: BarChart3 },
  { href: '/departments', label: 'Department Analytics', icon: Building2 },
  { href: '/poll-results', label: 'Poll Results', icon: BarChart2 },
  { href: '/heatmaps', label: 'Usage Heatmaps', icon: Grid3x3 },
  { href: '/health', label: 'System Health Tracker', icon: Server },
  { href: '/analytics/cohort', label: 'Cohort Analytics', icon: PieChart },
  { href: '/automations', label: 'Automations Builder', icon: Workflow },
  { href: '/exports', label: 'Data Export Center', icon: Download },
  { href: '/feature-flags', label: 'Feature Flags', icon: ToggleRight },
  { href: '/reports', label: 'Reports', icon: Flag },
  { href: '/broadcast', label: 'Broadcast', icon: Megaphone },
  { href: '/activity', label: 'Activity Log', icon: Activity },
  { href: '/audit', label: 'Audit Trail', icon: ShieldCheck },
  { href: '/admin-dashboard/settings', label: 'Settings', icon: Settings },
];

const emptySubscribe = () => () => {};

export default function AdminShell({ children, user }: AppShellProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  };

  if (!mounted) return null;

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed md:static inset-y-0 left-0 z-50 md:w-[280px] w-4/5 max-w-[280px] flex flex-col
          bg(--card) border border-(--border-color)
          transform transition-transform duration-300 ease-out
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        {/* Logo Configuration */}
        <div className="flex items-center gap-3 px-6 py-5 border-b border-(--border-color)">
          <div className="w-10 h-10 rounded-xl bg-red-500 flex items-center justify-center shadow-lg shadow-red-500/20">
            <ShieldAlert className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-red-500">Admin Control</h1>
            <p className="text-xs text-(--muted-fg)">NoteFlow Systems</p>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="ml-auto md:hidden p-1 rounded-lg hover:bg-(--muted) transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav Items */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {adminNav.map((item) => {
            const isActive = pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`
                  flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm
                  transition-all duration-200 btn-press
                  ${isActive
                    ? 'bg-red-500 text-white shadow-lg shadow-red-500/20'
                    : 'text-(--muted-fg) hover:bg-(--muted) hover:text-(--fg)'
                  }
                `}
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Admin Card */}
        <div className="p-4 border-t border-(--border-color)">
          <div className="glass-card p-4 transform-none! border-red-500/30 bg-red-500/5">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-sm truncate">{user.name}</p>
                <span className="text-xs font-bold text-red-500">SYSTEM ADMIN</span>
              </div>
              <button
                onClick={handleLogout}
                className="p-2 text-(--destructive) hover:bg-(--destructive)/10 rounded-lg transition-colors"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
          
          <Link href="/notes" className="mt-3 block text-center text-xs text-(--muted-fg) hover:text-(--fg) transition-colors">
            &larr; Return to Dashboard
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar (mobile) */}
        <header className="md:hidden flex items-center gap-3 px-4 py-3 border-b border-(--border-color) bg-(--card)">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg hover:bg-(--muted) transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-red-500 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-sm text-red-500">Admin Control</span>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto bg-(--bg)">
          <div className="relative z-10 p-4 md:p-8 max-w-7xl mx-auto w-full">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Route, Lightbulb, Users, MessageCircle } from 'lucide-react';
import IdeasView from '@/components/hub/IdeasView';
import SpaceView from '@/components/space/SpaceView';
import TrailsView from '@/components/trails/TrailsView';
import FeatureDisabledState from '@/components/ui/FeatureDisabledState';

const GroupsView = dynamic(() => import('@/app/(dashboard)/groups/page'), { 
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center py-20">
      <div className="w-8 h-8 border-3 border-(--primary) border-t-transparent rounded-full animate-spin" />
    </div>
  ),
});

export default function HubContainerPage() {
  const searchParams = useSearchParams();
  const initialTab = (['space', 'ideas', 'trails', 'groups'] as const).includes(searchParams.get('tab') as any)
    ? (searchParams.get('tab') as 'space' | 'ideas' | 'trails' | 'groups')
    : 'space';
  const [activeTab, setActiveTab] = useState<'space' | 'ideas' | 'trails' | 'groups'>(initialTab);
  const [featureEnabled, setFeatureEnabled] = useState(true);
  const [stats, setStats] = useState({ activeGroups: 142, usersToday: 892, discussions: 3200 });

  useEffect(() => {
    async function checkFeature() {
      try {
        const res = await fetch('/api/admin/settings');
        if (res.ok) {
          const data = await res.json();
          if (data.enable_hub === false) {
             setFeatureEnabled(false);
          }
        }
      } catch (e) {}
    }
    
    async function fetchStats() {
      try {
        const res = await fetch('/api/hub/metrics');
        if (res.ok) {
           const data = await res.json();
           if (data.success) {
               setStats({ activeGroups: data.activeGroups, usersToday: data.usersToday, discussions: data.discussions });
           }
        }
      } catch (e) {}
    }

    checkFeature();
    fetchStats();
  }, []);

  const formatStat = (num: number) => num >= 1000 ? (num / 1000).toFixed(1) + 'k' : num.toString();

  if (!featureEnabled) return <FeatureDisabledState featureName="Community Hub" />;

  return (
    <div className="w-full">
      {/* Breadcrumbs */}
      <div className="px-4 pt-4 md:pt-6 pb-2 fade-in">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-500 max-w-7xl mx-auto">
          <span className="cursor-pointer hover:text-blue-600 transition-colors">Home</span>
          <span className="text-slate-300">›</span>
          <span className="text-slate-800">Community Hub</span>
          {activeTab === 'groups' && (
            <>
              <span className="text-slate-300">›</span>
              <span className="text-slate-800">Study Groups</span>
            </>
          )}
        </div>
      </div>

      {/* Hub Header */}
      <div className="text-center mb-6 pt-2 md:pt-4 px-4 fade-in">
        <h1 className="text-2xl sm:text-3xl md:text-5xl font-black tracking-tight mb-3">
          <span className="bg-clip-text text-transparent bg-linear-to-r from-slate-900 via-blue-800 to-indigo-900">Community Hub</span>
        </h1>
        <p className="text-slate-500 text-sm md:text-base font-semibold max-w-xl mx-auto leading-relaxed">Connect, collaborate, and grow together. Explore curated learning paths, project ideas, and peer discussions — all community-driven.</p>
      </div>



      <div className="flex justify-center mb-8 fade-in px-4">
        <div className="flex overflow-x-auto scrollbar-hide flex-nowrap items-center justify-start sm:justify-center gap-2 sm:gap-3 w-full max-w-4xl p-2 rounded-3xl bg-white border border-slate-200/60 relative shadow-sm z-10 transition-all">
          {[
            { id: 'space', icon: Users, label: 'Community Space', activeClasses: 'bg-blue-50 text-blue-700 shadow-sm shadow-blue-500/10 border-blue-200', iconColor: 'text-blue-600' },
            { id: 'ideas', icon: Lightbulb, label: 'Project Ideas', activeClasses: 'bg-amber-50 text-amber-700 shadow-sm shadow-amber-500/10 border-amber-200', iconColor: 'text-amber-600' },
            { id: 'trails', icon: Route, label: 'Knowledge Trails', activeClasses: 'bg-emerald-50 text-emerald-700 shadow-sm shadow-emerald-500/10 border-emerald-200', iconColor: 'text-emerald-600' },
            { id: 'groups', icon: MessageCircle, label: 'Study Groups', activeClasses: 'bg-violet-50 text-violet-700 shadow-sm shadow-violet-500/10 border-violet-200', iconColor: 'text-violet-600' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as 'space' | 'ideas' | 'trails' | 'groups')}
              className={`flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-3 sm:px-4 md:px-5 text-[11px] sm:text-xs md:text-sm font-bold rounded-2xl transition-all duration-300 border border-transparent whitespace-nowrap
                ${activeTab === tab.id 
                  ? tab.activeClasses 
                  : 'text-slate-500 bg-slate-50 border-slate-100 hover:bg-white hover:text-slate-800 hover:border-slate-300 hover:shadow-sm'}
              `}
            >
              <tab.icon className={`w-4 h-4 transition-colors ${activeTab === tab.id ? tab.iconColor : 'opacity-70 group-hover:opacity-100 group-hover:text-blue-500'}`} />
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.label.split(' ')[0]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="w-full relative mt-2">
        {activeTab === 'space' && <SpaceView />}
        {activeTab === 'ideas' && <IdeasView />}
        {activeTab === 'trails' && <TrailsView />}
        {activeTab === 'groups' && <GroupsView />}
      </div>
    </div>
  );
}

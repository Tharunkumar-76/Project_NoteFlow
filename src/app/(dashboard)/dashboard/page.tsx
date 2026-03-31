'use client';

import { useState, useEffect } from 'react';
import { 
  DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent 
} from '@dnd-kit/core';
import { 
  arrayMove, SortableContext, sortableKeyboardCoordinates, rectSortingStrategy 
} from '@dnd-kit/sortable';
import { 
  Flame, Calendar as CalIcon, BookOpenCheck, BarChart2, MessageCircleQuestion, CalendarDays, Bookmark, Loader2,
  LayoutDashboard, Activity, Target, BookOpen
} from 'lucide-react';
import dynamic from 'next/dynamic';
import { 
  WidgetWrapper, StreakWidget, PlanWidget, RevisionWidget, 
  PollsWidget, DoubtsWidget, EventsWidget, BookmarksWidget,
  StudyStatsWidget, CourseProgressWidget, GoalsTrackerWidget
} from '@/components/dashboard/DashboardWidgets';

const AnalyticsView = dynamic(() => import('@/components/analytics/AnalyticsView'), {
  loading: () => <div className="flex justify-center items-center h-[500px]"><Loader2 className="w-8 h-8 animate-spin text-(--primary)" /></div>,
  ssr: false
});

const WIDGET_DEFAULTS = [
  { id: 'study_stats', title: 'Study Statistics', icon: <Activity className="w-4 h-4 text-indigo-500" />, colSpan: 1 },
  { id: 'streak', title: 'Study Streak', icon: <Flame className="w-4 h-4 text-orange-500" />, colSpan: 1 },
  { id: 'course_progress', title: 'Course Progress', icon: <BookOpen className="w-4 h-4 text-emerald-500" />, colSpan: 2 },
  { id: 'plan', title: 'Plan Today', icon: <CalIcon className="w-4 h-4 text-emerald-500" />, colSpan: 2 },
  { id: 'study_goals', title: 'Goal Tracker', icon: <Target className="w-4 h-4 text-blue-500" />, colSpan: 1 },
  { id: 'revision', title: 'Due For Review', icon: <BookOpenCheck className="w-4 h-4 text-indigo-500" />, colSpan: 2 },
  { id: 'bookmarks', title: 'Recent Bookmarks', icon: <Bookmark className="w-4 h-4 text-rose-500" />, colSpan: 1 },
  { id: 'events', title: 'Upcoming Events', icon: <CalendarDays className="w-4 h-4 text-purple-500" />, colSpan: 2 },
  { id: 'doubts', title: 'Recent Doubts', icon: <MessageCircleQuestion className="w-4 h-4 text-blue-500" />, colSpan: 1 },
  { id: 'polls', title: 'Active Polls', icon: <BarChart2 className="w-4 h-4 text-pink-500" />, colSpan: 1 },
];

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [widgets, setWidgets] = useState(WIDGET_DEFAULTS);
  const [greeting, setGreeting] = useState('Good Day');
  
  const [activeTab, setActiveTab] = useState<'overview' | 'analytics'>('overview');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    // Set greeting based on time
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good Morning');
    else if (hour < 18) setGreeting('Good Afternoon');
    else setGreeting('Good Evening');

    // Load saved widget order
    const saved = localStorage.getItem('noteflow_dashboard_layout');
    if (saved) {
      try {
        const savedOrder = JSON.parse(saved);
        // Only apply if the length matches (in case we added/removed widgets in an update)
        if (savedOrder.length === WIDGET_DEFAULTS.length) {
          const ordered = savedOrder.map((id: string) => WIDGET_DEFAULTS.find(w => w.id === id)).filter(Boolean);
          if (ordered.length === WIDGET_DEFAULTS.length) setWidgets(ordered);
        }
      } catch { /* ignore */ }
    }

    // Fetch dashboard data
    fetch('/api/dashboard')
      .then(res => res.json())
      .then(json => {
        if (json.success) setData(json.data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setWidgets((items) => {
        const oldIndex = items.findIndex(i => i.id === active.id);
        const newIndex = items.findIndex(i => i.id === over.id);
        const newOrder = arrayMove(items, oldIndex, newIndex);
        localStorage.setItem('noteflow_dashboard_layout', JSON.stringify(newOrder.map(w => w.id)));
        return newOrder;
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-(--primary)" />
      </div>
    );
  }

  // Helper map to render the correct component body based on widget ID
  const renderWidgetBody = (id: string) => {
    if (!data) return null;
    switch (id) {
      case 'study_stats': return <StudyStatsWidget data={data.studyStats} />;
      case 'course_progress': return <CourseProgressWidget data={data.courseProgress} />;
      case 'study_goals': return <GoalsTrackerWidget data={data.studyGoals} />;
      case 'streak': return <StreakWidget data={data.streak} />;
      case 'plan': return <PlanWidget data={data.studyPlan} />;
      case 'revision': return <RevisionWidget data={data.revisionDue} />;
      case 'polls': return <PollsWidget data={data.activePolls} />;
      case 'doubts': return <DoubtsWidget data={data.recentDoubts} />;
      case 'events': return <EventsWidget data={data.upcomingEvents} />;
      case 'bookmarks': return <BookmarksWidget data={data.recentBookmarks} />;
      default: return null;
    }
  };

  const visibleWidgets = widgets.filter(w => {
    if (data?.role === 'TEACHER') {
      const studentOnly = ['study_stats', 'streak', 'course_progress', 'plan', 'study_goals', 'revision', 'doubts'];
      if (studentOnly.includes(w.id)) return false;
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto fade-in pb-10 px-1 sm:px-0">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 mb-4 sm:mb-6 pb-3 sm:pb-4 border-b border-slate-100 relative">
        <div className="absolute inset-0 -z-10 rounded-3xl" style={{ background: 'linear-gradient(135deg, transparent 60%, rgba(99, 102, 241, 0.03) 100%)' }} />
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight mb-2 animate-slide-down-fade">
            <span className="bg-clip-text text-transparent bg-[linear-gradient(135deg,#1e293b,#3b82f6,#8b5cf6,#1e293b)] bg-size-[300%_auto] animate-text-gradient">
              {greeting}
            </span>
            {data?.userName ? (
              <span className="text-slate-800">
                , {data.userName.split(' ').map((word: string) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ')}
              </span>
            ) : ''}
          </h1>
          <p className="text-slate-400 font-medium tracking-wide text-base animate-slide-up-fade flex items-center gap-2" style={{ animationDelay: '0.15s' }}>
            <span className="w-8 h-[2px] bg-linear-to-r from-indigo-300 to-transparent rounded-full inline-block"></span>
            Here is your customized overview for today.
          </p>
        </div>

        <div className="flex p-1.5 rounded-2xl border border-slate-200/60 relative shadow-sm shrink-0 w-full md:w-auto" style={{ background: 'linear-gradient(135deg, #f8faff, #f5f3ff)' }}>
          <button
            onClick={() => setActiveTab('overview')}
            className={`flex-1 md:flex-none flex items-center justify-center gap-2 py-2.5 px-6 text-sm font-bold rounded-xl transition-all duration-300 ${
              activeTab === 'overview' ? 'bg-white text-slate-800 shadow-md border border-white/80' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <LayoutDashboard className={`w-4 h-4 ${activeTab === 'overview' ? 'text-indigo-500' : ''}`} /> Overview
          </button>
          {data?.role !== 'TEACHER' && (
            <button
              onClick={() => setActiveTab('analytics')}
              className={`flex-1 md:flex-none flex items-center justify-center gap-2 py-2.5 px-6 text-sm font-bold rounded-xl transition-all duration-300 ${
                activeTab === 'analytics' ? 'bg-white text-slate-800 shadow-md border border-white/80' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <Activity className={`w-4 h-4 ${activeTab === 'analytics' ? 'text-violet-500' : ''}`} /> Analytics
            </button>
          )}
        </div>
      </div>

      {activeTab === 'overview' ? (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={visibleWidgets.map(w => w.id)} strategy={rectSortingStrategy}>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6 auto-rows-[220px] sm:auto-rows-[250px]">
              {visibleWidgets.map((widget) => (
                <WidgetWrapper 
                  key={widget.id} 
                  id={widget.id} 
                  title={widget.title} 
                  icon={widget.icon}
                  colSpan={widget.colSpan}
                >
                  {renderWidgetBody(widget.id)}
                </WidgetWrapper>
              ))}
            </div>
          </SortableContext>
        </DndContext>
      ) : (
        <div className="-mx-4 md:mx-0">
          <AnalyticsView />
        </div>
      )}
    </div>
  );
}

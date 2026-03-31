'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import EventCard from '@/components/events/EventCard';
import SkeletonEventCard from '@/components/events/SkeletonEventCard';
import FeatureDisabledState from '@/components/ui/FeatureDisabledState';

interface Event {
  id: number;
  title: string;
  event_type: string;
  description: string;
  date_time: string;
  end_date_time?: string;
  location: string;
  pricing: string;
  perks?: string;
  prerequisites?: string;
  speakers?: string;
  max_team_size?: string;
  registration_link?: string;
  cover_image?: string;
  capacity?: string;
  author_name: string;
  author_avatar: string;
  author_role: string;
  created_by?: number;
  is_external?: boolean;
  external_organizer?: string;
  hostel_accommodations?: string;
  contact_info?: string;
  registration_deadline?: string;
  transport_provided?: boolean;
  requires_approval?: boolean;
  food_provided?: string;
  certificates_provided?: boolean;
  social_links?: string;
  eligibility_criteria?: string;
  selection_process?: string;
  prize_pool?: string;
  entry_fee?: string;
  requires_team?: boolean;
  itinerary?: string;
  is_feedback_enabled?: boolean;
}

const EVENT_TYPE_META: Record<string, { icon: string; color: string }> = {
  All: { icon: 'apps', color: '' },
  Hackathon: { icon: 'code', color: 'text-violet-600' },
  Workshop: { icon: 'build', color: 'text-emerald-600' },
  'Guest Lecture': { icon: 'school', color: 'text-amber-600' },
  Cultural: { icon: 'palette', color: 'text-pink-600' },
  Competition: { icon: 'emoji_events', color: 'text-yellow-600' },
  Sports: { icon: 'sports_soccer', color: 'text-green-600' },
  Webinar: { icon: 'videocam', color: 'text-sky-600' },
  External: { icon: 'public', color: 'text-indigo-600' },
  Other: { icon: 'category', color: 'text-gray-600' },
};

export default function EventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [featureEnabled, setFeatureEnabled] = useState(true);
  const [userRole, setUserRole] = useState<string>('STUDENT');
  const [userId, setUserId] = useState<number | undefined>(undefined);
  
  const [filterType, setFilterType] = useState<string>('All');
  const [filterTime, setFilterTime] = useState<string>('upcoming');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  
  const router = useRouter();

  const fetchEvents = async () => {
    setLoading(true);
    try {
      let url = `/api/events?time=${filterTime}`;
      if (filterType !== 'All' && filterType !== 'External') {
        const apiType = filterType === 'Guest Lecture' ? 'SEMINAR' : filterType.toUpperCase().replace(' ', '_');
        url += `&type=${apiType}`;
      }
      
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        let fetchedEvents = data.events || [];
        
        if (filterType === 'External') {
           fetchedEvents = fetchedEvents.filter((e: Event) => e.is_external === true);
        }

        setEvents(fetchedEvents);
      }
    } catch (error) {
      console.error('Failed to fetch events', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEvent = (deletedId: number) => {
    setEvents(prev => prev.filter(e => e.id !== deletedId));
  };

  const fetchUserAndSettings = async () => {
    try {
      const [userRes, settingsRes] = await Promise.all([
        fetch('/api/auth/me'),
        fetch('/api/admin/settings')
      ]);

      if (userRes.ok) {
        const data = await userRes.json();
        if (data.user) {
          setUserRole(data.user.role);
          setUserId(data.user.id);
        }
      }

      if (settingsRes.ok) {
        const settings = await settingsRes.json();
        if (settings.enable_events === false) {
           setFeatureEnabled(false);
        }
      }
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchUserAndSettings();
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [filterType, filterTime]);

  const eventTypes = ["All", "Hackathon", "Workshop", "Guest Lecture", "Cultural", "Competition", "Sports", "Webinar", "External", "Other"];

  const filteredEvents = useMemo(() => events.filter(e => 
     e.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
     e.description.toLowerCase().includes(searchQuery.toLowerCase())
  ), [events, searchQuery]);

  // Stats
  const stats = useMemo(() => {
    const upcoming = events.filter(e => new Date(e.date_time).getTime() >= Date.now()).length;
    const withPrizes = events.filter(e => e.prize_pool).length;
    const free = events.filter(e => e.pricing?.toLowerCase().includes('free')).length;
    return { total: events.length, upcoming, withPrizes, free };
  }, [events]);

  if (!featureEnabled) return <FeatureDisabledState featureName="Campus Events" />;

  return (
    <div className="min-h-full">
      <div className="space-y-5 sm:space-y-8 fade-in pb-16 px-1 sm:px-0">
        
        {/* ========== HERO BANNER ========== */}
        <div className="relative overflow-hidden rounded-2xl sm:rounded-[2.5rem] editorial-gradient text-white p-5 sm:p-8 md:p-10 lg:p-16 shadow-2xl slide-up group">
          {/* Animated Background Orbs */}
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-white/10 blur-3xl rounded-full transform translate-x-1/3 -translate-y-1/3 transition-transform duration-1000 group-hover:scale-150" />
          <div className="absolute bottom-0 left-0 w-72 h-72 bg-black/20 blur-3xl rounded-full transform -translate-x-1/2 translate-y-1/2" />
          <div className="absolute top-1/2 left-1/2 w-40 h-40 bg-purple-500/20 blur-2xl rounded-full animate-float" />
          
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 sm:gap-10">
            <div className="space-y-4 sm:space-y-6 max-w-3xl">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md text-white border border-white/20 text-xs font-bold tracking-widest uppercase shadow-sm">
                <span className="material-symbols-outlined text-sm" style={{fontVariationSettings: "'FILL' 1"}}>auto_awesome</span>
                <span>The Community Hub</span>
              </div>
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-black tracking-tighter text-white drop-shadow-md leading-[1.05] font-headline">
                Discover the 
                <br className="hidden md:block"/> <span className="text-purple-200">Next Big Thing.</span>
              </h1>
              <p className="text-white/80 text-base md:text-lg leading-relaxed font-medium max-w-xl">
                Explore hackathons, immersive workshops, and guest lectures happening around campus. Level up your skills, win swag, and build your network.
              </p>
              
              {/* Live Stats Bar */}
              {!loading && stats.total > 0 && (
                <div className="flex items-center gap-4 sm:gap-6 flex-wrap">
                  {[
                    { icon: 'event', label: 'Total', value: stats.total },
                    { icon: 'schedule', label: 'Upcoming', value: stats.upcoming },
                    { icon: 'emoji_events', label: 'With Prizes', value: stats.withPrizes },
                    { icon: 'volunteer_activism', label: 'Free', value: stats.free },
                  ].map(stat => (
                    <div key={stat.label} className="flex items-center gap-2 animate-count-up">
                      <span className="material-symbols-outlined text-lg text-white/60">{stat.icon}</span>
                      <span className="font-black text-lg sm:text-xl font-headline">{stat.value}</span>
                      <span className="text-xs text-white/60 font-bold uppercase tracking-wider">{stat.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            {(userRole === 'TEACHER' || userRole === 'ADMIN') && (
              <button
                onClick={() => router.push('/events/create')}
                className="flex items-center justify-center gap-2 sm:gap-3 px-6 sm:px-8 py-4 sm:py-5 rounded-2xl bg-white text-primary font-black shadow-xl hover:shadow-2xl hover:scale-105 active:scale-95 transition-all text-sm sm:text-base whitespace-nowrap self-stretch lg:self-center shrink-0 w-full lg:w-auto border border-white/50 relative overflow-hidden group/btn font-headline tracking-wide animate-glow-pulse"
              >
                <span className="material-symbols-outlined text-[1.5rem] shrink-0">add_circle</span>
                <span>Launch Event</span>
              </button>
            )}
          </div>
        </div>

        {/* ========== FILTERS & CONTROLS ========== */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 sm:gap-6 slide-up w-full" style={{ animationDelay: '100ms' }}>
          
          {/* Type Filter Pills */}
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-2 scrollbar-hide shrink-0 w-full xl:w-auto max-w-full">
            {eventTypes.map(type => {
              const meta = EVENT_TYPE_META[type] || EVENT_TYPE_META['Other'];
              return (
                <button
                  key={type}
                  onClick={() => setFilterType(type)}
                  className={`px-3 sm:px-5 py-2 sm:py-2.5 rounded-full font-bold text-xs sm:text-sm transition-all whitespace-nowrap border flex items-center gap-1.5 sm:gap-2 ${
                    filterType === type 
                    ? 'bg-(--primary) text-white border-(--primary) shadow-lg scale-105' 
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100 hover:scale-105 hover:border-(--primary)/30'
                  }`}
                >
                  <span className={`material-symbols-outlined text-[0.875rem] sm:text-[1rem] ${filterType === type ? '' : meta.color}`}>{meta.icon}</span>
                  {type}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 w-full xl:w-auto">
            {/* Time Filter Toggle */}
            <div className="bg-slate-100 p-1 sm:p-1.5 rounded-2xl border border-slate-200 flex items-stretch shadow-sm h-10 sm:h-12">
              <button
                onClick={() => setFilterTime('upcoming')}
                className={`flex-1 sm:flex-none px-3 sm:px-5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 sm:gap-2 ${filterTime === 'upcoming' ? 'bg-white text-(--primary) shadow-md' : 'text-slate-500 hover:text-slate-800 hover:bg-white/50'}`}
              >
                <span className="material-symbols-outlined text-[1rem] sm:text-[1.1rem]">event_upcoming</span> Upcoming
              </button>
              <button
                onClick={() => setFilterTime('past')}
                className={`flex-1 sm:flex-none px-3 sm:px-5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 sm:gap-2 ${filterTime === 'past' ? 'bg-white text-(--primary) shadow-md' : 'text-slate-500 hover:text-slate-800 hover:bg-white/50'}`}
              >
                <span className="material-symbols-outlined text-[1rem] sm:text-[1.1rem]">history</span> Past
              </button>
            </div>

            {/* View Mode Toggle */}
            <div className="bg-slate-100 p-1 sm:p-1.5 rounded-2xl border border-slate-200 flex items-stretch shadow-sm h-10 sm:h-12">
              <button
                onClick={() => setViewMode('grid')}
                className={`px-3 rounded-xl transition-all flex items-center justify-center ${viewMode === 'grid' ? 'bg-white text-(--primary) shadow-md' : 'text-slate-500 hover:text-slate-800'}`}
              >
                <span className="material-symbols-outlined text-[1.2rem]">grid_view</span>
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`px-3 rounded-xl transition-all flex items-center justify-center ${viewMode === 'list' ? 'bg-white text-(--primary) shadow-md' : 'text-slate-500 hover:text-slate-800'}`}
              >
                <span className="material-symbols-outlined text-[1.2rem]">view_list</span>
              </button>
            </div>
            
            {/* Search Bar */}
            <div className="bg-slate-100 px-3 sm:px-5 py-2 sm:py-3 rounded-2xl border border-slate-200 w-full sm:w-72 flex items-center gap-2 sm:gap-3 shadow-sm focus-within:border-(--primary)/50 focus-within:ring-2 focus-within:ring-(--primary)/20 transition-all h-10 sm:h-12">
              <span className="material-symbols-outlined text-slate-400 text-[1.2rem]">search</span>
              <input 
                type="text" 
                placeholder="Search events..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent border-none outline-none w-full text-sm text-slate-800 placeholder:text-slate-400 font-medium"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-slate-800 transition-colors">
                  <span className="material-symbols-outlined text-[1.1rem]">close</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ========== RESULTS SUMMARY ========== */}
        {!loading && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500 font-medium">
              Showing <span className="font-bold text-slate-800">{filteredEvents.length}</span> {filteredEvents.length === 1 ? 'event' : 'events'}
              {filterType !== 'All' && <span> in <span className="font-bold text-(--primary)">{filterType}</span></span>}
              {searchQuery && <span> matching &ldquo;<span className="font-bold">{searchQuery}</span>&rdquo;</span>}
            </p>
            {searchQuery && filteredEvents.length !== events.length && (
              <button onClick={() => setSearchQuery('')} className="text-sm text-(--primary) font-bold hover:underline flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">filter_alt_off</span> Clear search
              </button>
            )}
          </div>
        )}

        {/* ========== EVENTS GRID / LIST ========== */}
        <div className="w-full">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
              {[...Array(6)].map((_, i) => (
                <SkeletonEventCard key={i} />
              ))}
            </div>
          ) : filteredEvents.length === 0 ? (
            <div className="bg-white border-2 border-dashed border-slate-200 rounded-[2.5rem] p-20 text-center slide-up flex flex-col items-center max-w-3xl mx-auto shadow-sm">
              <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mb-6 shadow-inner text-(--primary) animate-float">
                <span className="material-symbols-outlined text-5xl">event_busy</span>
              </div>
              <h3 className="text-xl sm:text-3xl font-black font-headline text-slate-800 mb-2 sm:mb-3 tracking-tight">
                {searchQuery ? 'No matches found' : `No ${filterTime === 'upcoming' ? 'upcoming' : 'past'} events`}
              </h3>
              <p className="text-slate-500 mb-8 max-w-md mx-auto leading-relaxed text-base font-medium">
                {searchQuery 
                  ? `We couldn't find any events matching "${searchQuery}". Try a different search.`
                  : 'Looks like the campus is keeping quiet for now. Adjust your filters or check back later!'
                }
              </p>
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="px-6 py-3 rounded-full bg-(--primary) text-white font-bold text-sm hover:opacity-90 transition-all flex items-center gap-2">
                  <span className="material-symbols-outlined text-lg">filter_alt_off</span> Clear Search
                </button>
              )}
              {(userRole === 'TEACHER' || userRole === 'ADMIN') && !searchQuery && (
                <button onClick={() => router.push('/events/create')} className="px-6 py-3 rounded-full gradient-button text-white font-bold text-sm hover:opacity-90 transition-all flex items-center gap-2">
                  <span className="material-symbols-outlined text-lg">add_circle</span> Create the First Event
                </button>
              )}
            </div>
          ) : (
            <div className={`${
              viewMode === 'grid' 
                ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6' 
                : 'flex flex-col gap-4'
            } ${filterTime === 'past' ? 'opacity-80 saturate-50' : ''}`}>
              {filteredEvents.map((event, i) => (
                <div key={event.id ?? `event-${i}`} className="slide-up h-full" style={{ animationDelay: `${(i % 8) * 60}ms` }}>
                  <EventCard 
                    event={event} 
                    currentUserRole={userRole} 
                    currentUserId={userId}
                    onDelete={handleDeleteEvent}
                    onEdit={fetchEvents}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ========== BOTTOM QUICK ACTIONS ========== */}
        {!loading && filteredEvents.length > 0 && (
          <div className="flex justify-center pt-4">
            <div className="inline-flex items-center gap-3 px-6 py-3 bg-slate-100 rounded-full border border-slate-200 shadow-sm text-sm text-slate-500">
              <span className="material-symbols-outlined text-lg">auto_awesome</span>
              <span className="font-medium">{filteredEvents.length} event{filteredEvents.length !== 1 ? 's' : ''} loaded</span>
              <span className="w-px h-4 bg-slate-300" />
              <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="font-bold text-(--primary) hover:underline flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">arrow_upward</span> Back to Top
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

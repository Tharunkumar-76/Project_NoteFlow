'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import EventFeedbackModal from '@/components/events/EventFeedbackModal';
import Portal from '@/components/ui/Portal';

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
  prize_pool?: string;
  is_external?: boolean;
  external_organizer?: string;
  food_provided?: string;
  transport_provided?: boolean;
  certificates_provided?: boolean;
  hostel_accommodations?: string;
  contact_info?: string;
  social_links?: string;
  eligibility_criteria?: string;
  selection_process?: string;
  entry_fee?: string;
  requires_team?: boolean;
  itinerary?: string;
  registration_deadline?: string;
  is_feedback_enabled?: boolean;
  created_by?: number;
}

export default function EventDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(0);
  const [hoveredStar, setHoveredStar] = useState(0);
  const [selectedStar, setSelectedStar] = useState(0);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [hasSubmittedFeedback, setHasSubmittedFeedback] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isCalAdded, setIsCalAdded] = useState(false);

  useEffect(() => {
    async function fetchEvent() {
      try {
        const res = await fetch(`/api/events/${params.id}`);
        if (res.ok) {
          const data = await res.json();
          setEvent(data.event);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchEvent();
  }, [params.id]);

  // Check if user already submitted feedback
  useEffect(() => {
    if (!event) return;
    async function checkFeedback() {
      try {
        const res = await fetch(`/api/events/${event!.id}/feedback`);
        if (res.ok) {
          const data = await res.json();
          if (data.myFeedback) {
            setHasSubmittedFeedback(true);
            setSelectedStar(data.myFeedback.rating || 0);
          }
        }
      } catch (e) { console.error(e); }
    }
    checkFeedback();
  }, [event]);

  const handleShare = () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: event?.title, text: `Check out ${event?.title}!`, url }).catch(console.error);
    } else {
      navigator.clipboard.writeText(url);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  const generateGoogleCalendarLink = () => {
    if (!event) return '#';
    const text = encodeURIComponent(event.title);
    const details = encodeURIComponent(event.description || '');
    const location = encodeURIComponent(event.location || '');
    const formatGD = (d: Date) => d.toISOString().replace(/-|:|\.\d\d\d/g, "");
    const start = new Date(event.date_time);
    const end = event.end_date_time ? new Date(event.end_date_time) : new Date(start.getTime() + 2 * 60 * 60 * 1000);
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${formatGD(start)}/${formatGD(end)}&details=${details}&location=${location}`;
  };

  const handleAddToCal = () => {
    window.open(generateGoogleCalendarLink(), '_blank');
    setIsCalAdded(true);
    setTimeout(() => setIsCalAdded(false), 3000);
  };

  if (loading) {
    return (
      <div className="min-h-full flex items-center justify-center p-8">
        <div className="flex flex-col items-center gap-4">
          <span className="material-symbols-outlined text-5xl text-(--primary) animate-spin">progress_activity</span>
          <p className="text-slate-500 font-bold">Loading event...</p>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-full flex flex-col items-center justify-center p-8 gap-6">
        <span className="material-symbols-outlined text-6xl text-slate-400">event_busy</span>
        <h2 className="text-2xl font-black font-headline text-slate-800">Event not found</h2>
        <button onClick={() => router.push('/events')} className="editorial-gradient text-white px-6 py-3 rounded-full font-bold text-sm">
          Back to Events
        </button>
      </div>
    );
  }

  const eventDate = new Date(event.date_time);
  const isValidDate = !isNaN(eventDate.getTime());
  const isPast = isValidDate && eventDate.getTime() < Date.now();

  const tabs = ['Event Schedule', 'Rules & Details', 'Logistics', 'Contact & Links'];

  return (
    <div className="min-h-full">
      <main className="pb-32">
        <div>
          {/* Back Button */}
          <button 
            onClick={() => router.push('/events')}
            className="mb-6 flex items-center gap-2 text-slate-500 hover:text-slate-800 transition-colors font-medium text-sm"
          >
            <span className="material-symbols-outlined text-base">arrow_back</span> Back to events
          </button>

          {/* Hero Banner */}
          <div className="relative w-full h-[280px] sm:h-[400px] md:h-[500px] rounded-2xl sm:rounded-3xl overflow-hidden mb-6 sm:mb-12 shadow-2xl">
            <img 
              alt={event.title} 
              className="w-full h-full object-cover" 
              src={event.cover_image || `https://picsum.photos/seed/${event.id}/1600/900`} 
            />
            <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/40 to-transparent" />
            
            <div className="absolute bottom-4 sm:bottom-10 left-4 sm:left-10 right-4 sm:right-10">
              <div className="flex items-center gap-2 mb-3 sm:mb-6 flex-wrap">
                <span className="bg-indigo-100 text-indigo-900 px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-full text-[10px] sm:text-[0.75rem] font-bold tracking-widest uppercase border border-white/20">
                  {event.is_external ? 'EXTERNAL HUB' : 'PARTICIPANT HUB'}
                </span>
                <span className="bg-pink-200/20 text-pink-200 backdrop-blur-md px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-full text-[10px] sm:text-[0.75rem] font-bold tracking-widest uppercase border border-pink-200/30">
                  {event.event_type}
                </span>
                {isPast && (
                  <span className="bg-red-500/80 text-white px-4 py-1.5 rounded-full text-[0.75rem] font-bold tracking-widest uppercase">
                    EVENT ENDED
                  </span>
                )}
              </div>
              
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-8">
                <div>
                  <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-7xl font-extrabold text-white font-headline tracking-tighter mb-2 sm:mb-4 capitalize">
                    {event.title}
                  </h1>
                  <div className="flex flex-wrap gap-2 sm:gap-4 mt-3 sm:mt-6">
                    {event.prize_pool && (
                      <div className="bg-white/10 backdrop-blur-lg rounded-xl sm:rounded-2xl p-2.5 sm:p-4 border border-white/20">
                        <p className="text-white/60 text-[10px] sm:text-xs font-bold uppercase tracking-widest mb-0.5 sm:mb-1">Prize Pool</p>
                        <p className="text-xl sm:text-3xl font-black text-amber-300 font-headline">{event.prize_pool}</p>
                      </div>
                    )}
                    <div className="bg-red-500/20 backdrop-blur-lg rounded-xl sm:rounded-2xl p-2.5 sm:p-4 border border-red-500/30">
                      <p className="text-white/60 text-[10px] sm:text-xs font-bold uppercase tracking-widest mb-0.5 sm:mb-1">Date</p>
                      <p className="text-lg sm:text-2xl font-black text-white font-headline">
                        {isValidDate ? eventDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'TBA'}
                      </p>
                    </div>
                    {event.entry_fee && (
                      <div className="bg-white/10 backdrop-blur-lg rounded-xl sm:rounded-2xl p-2.5 sm:p-4 border border-white/20">
                        <p className="text-white/60 text-[10px] sm:text-xs font-bold uppercase tracking-widest mb-0.5 sm:mb-1">Entry Fee</p>
                        <p className="text-lg sm:text-2xl font-black text-white font-headline">{event.entry_fee}</p>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="flex flex-col gap-3 sm:gap-4 min-w-0 sm:min-w-[280px] w-full sm:w-auto">
                  {event.registration_link ? (
                    <button 
                      onClick={() => window.open(event.registration_link, '_blank')}
                      className="editorial-gradient text-white px-6 sm:px-10 py-3 sm:py-5 rounded-2xl font-black text-base sm:text-xl shadow-2xl hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-2 sm:gap-3"
                    >
                      {isPast ? 'View Results' : 'Register Now'}
                      <span className="material-symbols-outlined">how_to_reg</span>
                    </button>
                  ) : (
                    <button 
                      onClick={handleShare}
                      className="editorial-gradient text-white px-10 py-5 rounded-2xl font-black text-xl shadow-2xl hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-3"
                    >
                      {isCopied ? 'Link Copied!' : 'Share Event'}
                      <span className="material-symbols-outlined">{isCopied ? 'check' : 'share'}</span>
                    </button>
                  )}
                  
                  <div className="flex gap-3">
                    {event.registration_link && (
                      <button 
                        onClick={handleShare}
                        className="flex-1 bg-white/10 backdrop-blur-md text-white px-4 py-3 rounded-xl font-bold text-sm border border-white/20 hover:bg-white/20 active:scale-95 transition-all flex items-center justify-center gap-2"
                      >
                        <span className="material-symbols-outlined text-lg">{isCopied ? 'check' : 'share'}</span>
                        {isCopied ? 'Copied' : 'Share'}
                      </button>
                    )}
                    {isValidDate && (
                      <button 
                        onClick={handleAddToCal}
                        className="flex-1 bg-white/10 backdrop-blur-md text-white px-4 py-3 rounded-xl font-bold text-sm border border-white/20 hover:bg-white/20 active:scale-95 transition-all flex items-center justify-center gap-2"
                      >
                        <span className="material-symbols-outlined text-lg">{isCalAdded ? 'check' : 'calendar_add_on'}</span>
                        {isCalAdded ? 'Added!' : 'Calendar'}
                      </button>
                    )}
                  </div>
                  
                  {event.capacity && (
                    <p className="text-white/70 text-center text-sm font-medium">Limited spots: {event.capacity} total slots</p>
                  )}
                </div>
              </div>
            </div>
          </div>
          
          {/* Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8 mb-16">
            {/* Sidebar */}
            <aside className="lg:col-span-4 space-y-4 sm:space-y-6">
              <div className="bg-white rounded-2xl sm:rounded-4xl p-5 sm:p-8 shadow-sm border border-slate-200">
                <h2 className="text-xl font-black font-headline tracking-tight text-slate-800 mb-4 flex items-center gap-3">
                  <span className="w-1.5 h-6 editorial-gradient rounded-full" />
                  About This Event
                </h2>
                <p className="text-slate-500 leading-relaxed mb-6">
                  {event.description}
                </p>
                <div className="space-y-3">
                  {event.certificates_provided && (
                    <div className="flex items-center gap-3 bg-slate-100 p-3 rounded-xl">
                      <span className="material-symbols-outlined text-(--primary)">military_tech</span>
                      <span className="text-sm font-bold">Certificates Provided</span>
                    </div>
                  )}
                  {event.transport_provided && (
                    <div className="flex items-center gap-3 bg-slate-100 p-3 rounded-xl">
                      <span className="material-symbols-outlined text-pink-600">directions_bus</span>
                      <span className="text-sm font-bold">Transport Provided</span>
                    </div>
                  )}
                  {event.food_provided && (
                    <div className="flex items-center gap-3 bg-slate-100 p-3 rounded-xl">
                      <span className="material-symbols-outlined text-violet-600">restaurant</span>
                      <span className="text-sm font-bold">{event.food_provided}</span>
                    </div>
                  )}
                  {event.hostel_accommodations && (
                    <div className="flex items-center gap-3 bg-slate-100 p-3 rounded-xl">
                      <span className="material-symbols-outlined text-(--primary)">hotel</span>
                      <span className="text-sm font-bold">{event.hostel_accommodations}</span>
                    </div>
                  )}
                  {event.perks && (
                    <div className="flex items-center gap-3 bg-slate-100 p-3 rounded-xl">
                      <span className="material-symbols-outlined text-pink-600">redeem</span>
                      <span className="text-sm font-bold">{event.perks}</span>
                    </div>
                  )}
                  {event.requires_team && (
                    <div className="flex items-center gap-3 bg-slate-100 p-3 rounded-xl">
                      <span className="material-symbols-outlined text-violet-600">group_add</span>
                      <span className="text-sm font-bold">Team Event {event.max_team_size ? `(Max ${event.max_team_size})` : ''}</span>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Location Card */}
              <div className="bg-slate-50 rounded-4xl p-8">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center text-(--primary) shadow-sm">
                    <span className="material-symbols-outlined" style={{fontVariationSettings: "'FILL' 1"}}>location_on</span>
                  </div>
                  <span className="text-xs font-bold text-(--primary) px-3 py-1 bg-(--primary)/10 rounded-full">MAIN VENUE</span>
                </div>
                <div>
                  <h3 className="font-headline font-bold text-xl text-slate-800">Location</h3>
                  <p className="text-slate-500">{event.location}</p>
                </div>
                <button 
                  onClick={() => window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`, '_blank')}
                  className="w-full mt-4 py-3 rounded-xl bg-(--primary)/10 text-(--primary) font-bold text-sm hover:bg-(--primary)/20 transition-colors flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-lg">map</span>
                  Open in Google Maps
                </button>
              </div>

              {/* Organizer Card */}
              <div className="bg-slate-50 rounded-4xl p-8">
                <h3 className="font-headline font-bold text-lg text-slate-800 mb-4">Organized By</h3>
                <div className="flex items-center gap-4">
                  <img 
                    src={event.author_avatar || `https://api.dicebear.com/9.x/notionists/svg?seed=${event.author_name}`} 
                    alt={event.author_name}
                    className="w-14 h-14 rounded-full object-cover border-2 border-(--primary)/20"
                  />
                  <div>
                    <p className="font-bold text-slate-800">{event.external_organizer || event.author_name}</p>
                    <p className="text-xs text-slate-500 font-medium">
                      Posted by {event.author_name} {event.is_external && '• External'}
                    </p>
                  </div>
                </div>
              </div>
            </aside>
            
            {/* Main Content - Tabbed */}
            <div className="lg:col-span-8">
              <div className="bg-white rounded-[2.5rem] shadow-sm overflow-hidden border border-slate-200">
                {/* Functional Tab Bar */}
                <div className="flex overflow-x-auto scrollbar-hide border-b border-slate-200 px-3 sm:px-6 pt-4 sm:pt-6">
                  {tabs.map((tab, i) => (
                    <button 
                      key={tab}
                      onClick={() => setActiveTab(i)}
                      className={`px-3 sm:px-6 py-3 sm:py-4 font-bold text-xs sm:text-sm tracking-tight whitespace-nowrap transition-all relative ${
                        activeTab === i 
                          ? 'text-(--primary)' 
                          : 'text-slate-400 hover:text-slate-800'
                      }`}
                    >
                      {tab}
                      {activeTab === i && (
                        <span className="absolute bottom-0 left-2 right-2 h-[3px] bg-(--primary) rounded-full" />
                      )}
                    </button>
                  ))}
                </div>
                
                <div className="p-5 sm:p-10 space-y-6 sm:space-y-8">
                  {/* Tab 0: Event Schedule */}
                  {activeTab === 0 && (
                    <div>
                      <h3 className="text-2xl font-black font-headline text-slate-800 mb-8">Event Timeline</h3>
                      <div className="space-y-6">
                        <div className="flex gap-6 pb-6 border-b border-slate-100">
                          <div className="shrink-0 w-24">
                            <p className="font-black text-(--primary) text-xl">START</p>
                            <p className="text-xs font-bold text-slate-500 uppercase">
                              {isValidDate ? eventDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'TBA'}
                            </p>
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              {isValidDate ? eventDate.toLocaleDateString([], {month: 'short', day: 'numeric'}) : ''}
                            </p>
                          </div>
                          <div>
                            <p className="font-bold text-lg mb-1">Opening & Registration</p>
                            <p className="text-slate-500 text-sm">Event kicks off. Participants check in and receive event materials.</p>
                          </div>
                        </div>
                        
                        {event.itinerary && (
                          <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200">
                            <h4 className="font-bold text-sm mb-3 flex items-center gap-2 text-(--primary)">
                              <span className="material-symbols-outlined text-lg">format_list_bulleted</span>
                              Detailed Schedule
                            </h4>
                            <pre className="text-sm text-slate-500 whitespace-pre-wrap leading-relaxed font-body">{event.itinerary}</pre>
                          </div>
                        )}

                        {event.end_date_time && (
                          <div className="flex gap-6">
                            <div className="shrink-0 w-24">
                              <p className="font-black text-red-500 text-xl">END</p>
                              <p className="text-xs font-bold text-slate-500 uppercase">
                                 {new Date(event.end_date_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                              </p>
                              <p className="text-[10px] text-slate-400 mt-0.5">
                                {new Date(event.end_date_time).toLocaleDateString([], {month: 'short', day: 'numeric'})}
                              </p>
                            </div>
                            <div>
                              <p className="font-bold text-lg mb-1">Closing & Awards</p>
                              <p className="text-slate-500 text-sm">Wrapping up with results and closing ceremony.</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Tab 1: Rules & Details */}
                  {activeTab === 1 && (
                    <div className="space-y-8">
                      <h3 className="text-2xl font-black font-headline text-slate-800">Rules & Requirements</h3>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200">
                          <h4 className="font-bold mb-3 flex items-center gap-2">
                            <span className="material-symbols-outlined text-violet-600">gavel</span>
                            Prerequisites
                          </h4>
                          <ul className="text-sm space-y-2 text-slate-500">
                            {event.prerequisites ? (
                               <li className="flex gap-2"><span>•</span> {event.prerequisites}</li>
                            ) : (
                               <li className="flex gap-2"><span>•</span> No specific prerequisites.</li>
                            )}
                            {event.max_team_size && (
                               <li className="flex gap-2"><span>•</span> Max team size: {event.max_team_size} members</li>
                            )}
                          </ul>
                        </div>

                        <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200">
                          <h4 className="font-bold mb-3 flex items-center gap-2">
                            <span className="material-symbols-outlined text-(--primary)">checklist</span>
                            Eligibility
                          </h4>
                          <p className="text-sm text-slate-500 leading-relaxed">
                            {event.eligibility_criteria || 'Open to all students. No special eligibility required.'}
                          </p>
                        </div>
                      </div>

                      {event.selection_process && (
                        <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200">
                          <h4 className="font-bold mb-3 flex items-center gap-2">
                            <span className="material-symbols-outlined text-pink-600">sort</span>
                            Selection Process
                          </h4>
                          <p className="text-sm text-slate-500 leading-relaxed">{event.selection_process}</p>
                        </div>
                      )}

                      {event.registration_deadline && (
                        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-center gap-3">
                          <span className="material-symbols-outlined text-red-500">timer</span>
                          <div>
                            <p className="font-bold text-sm text-red-500">Registration Deadline</p>
                            <p className="text-sm text-slate-500">
                              {new Date(event.registration_deadline).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Tab 2: Logistics */}
                  {activeTab === 2 && (
                    <div className="space-y-8">
                      <h3 className="text-2xl font-black font-headline text-slate-800">On-Site Logistics</h3>
                      
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        {[
                          { icon: 'directions_bus', label: 'Transport', value: event.transport_provided ? 'Provided' : 'Not Provided', active: !!event.transport_provided },
                          { icon: 'military_tech', label: 'Certificates', value: event.certificates_provided ? 'Provided' : 'Not Provided', active: !!event.certificates_provided },
                          { icon: 'restaurant', label: 'Food', value: event.food_provided || 'Not Specified', active: !!event.food_provided },
                          { icon: 'hotel', label: 'Accommodation', value: event.hostel_accommodations || 'Not Provided', active: !!event.hostel_accommodations },
                          { icon: 'payments', label: 'Pricing', value: event.pricing, active: event.pricing?.toLowerCase().includes('free') },
                          { icon: 'groups', label: 'Capacity', value: event.capacity ? `${event.capacity} spots` : 'Unlimited', active: true },
                        ].map((item, i) => (
                          <div key={i} className={`p-5 rounded-2xl border flex flex-col items-center text-center gap-2 ${item.active ? 'bg-(--primary)/5 border-(--primary)/20' : 'bg-slate-50 border-slate-200'}`}>
                            <span className={`material-symbols-outlined text-2xl ${item.active ? 'text-(--primary)' : 'text-slate-400'}`}>{item.icon}</span>
                            <p className="text-xs font-bold uppercase tracking-widest text-slate-500">{item.label}</p>
                            <p className={`text-sm font-bold ${item.active ? 'text-(--primary)' : 'text-slate-800'}`}>{item.value}</p>
                          </div>
                        ))}
                      </div>

                      {event.speakers && (
                        <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200">
                          <h4 className="font-bold mb-3 flex items-center gap-2">
                            <span className="material-symbols-outlined text-(--primary)">record_voice_over</span>
                            Speakers / Judges
                          </h4>
                          <p className="text-sm text-slate-500">{event.speakers}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Tab 3: Contact & Links */}
                  {activeTab === 3 && (
                    <div className="space-y-8">
                      <h3 className="text-2xl font-black font-headline text-slate-800">Get In Touch</h3>
                      
                      <div className="space-y-4">
                        {event.contact_info && (
                          <button 
                            onClick={() => { navigator.clipboard.writeText(event.contact_info!); }}
                            className="w-full p-5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-4 hover:bg-slate-100 transition-colors text-left"
                          >
                            <span className="material-symbols-outlined text-(--primary) text-2xl">call</span>
                            <div>
                              <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-1">Contact</p>
                              <p className="font-bold text-slate-800">{event.contact_info}</p>
                            </div>
                            <span className="material-symbols-outlined text-slate-400 ml-auto text-lg">content_copy</span>
                          </button>
                        )}
                        
                        {event.social_links && (
                          <button 
                            onClick={() => window.open(event.social_links!.startsWith('http') ? event.social_links! : `https://${event.social_links}`, '_blank')}
                            className="w-full p-5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-4 hover:bg-slate-100 transition-colors text-left"
                          >
                            <span className="material-symbols-outlined text-pink-600 text-2xl">link</span>
                            <div>
                              <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-1">Social</p>
                              <p className="font-bold text-slate-800 break-all">{event.social_links}</p>
                            </div>
                            <span className="material-symbols-outlined text-slate-400 ml-auto text-lg">open_in_new</span>
                          </button>
                        )}
                        
                        {event.registration_link && (
                          <button 
                            onClick={() => window.open(event.registration_link!, '_blank')}
                            className="w-full p-5 rounded-2xl bg-(--primary)/5 border border-(--primary)/20 flex items-center gap-4 hover:bg-(--primary)/10 transition-colors text-left"
                          >
                            <span className="material-symbols-outlined text-(--primary) text-2xl">app_registration</span>
                            <div>
                              <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-1">Registration</p>
                              <p className="font-bold text-(--primary) break-all">{event.registration_link}</p>
                            </div>
                            <span className="material-symbols-outlined text-(--primary) ml-auto text-lg">open_in_new</span>
                          </button>
                        )}

                        {!event.contact_info && !event.social_links && !event.registration_link && (
                          <div className="text-center py-12 text-slate-400">
                            <span className="material-symbols-outlined text-4xl mb-3 block">info</span>
                            <p className="font-bold">No contact information provided for this event.</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      
      {/* Sticky Bottom Bar - Feedback / Rating */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 shadow-2xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-5 flex items-center justify-between gap-3 sm:gap-4">
          {event.is_feedback_enabled ? (
            <>
              <div className="hidden sm:block">
                <p className="font-bold text-slate-800">{hasSubmittedFeedback ? 'Thanks for your feedback!' : 'Did you participate in this event?'}</p>
                <p className="text-xs text-slate-500">{hasSubmittedFeedback ? 'Your response has been recorded.' : 'Rate your experience to help future participants.'}</p>
              </div>
              <div className="flex items-center gap-4 w-full sm:w-auto">
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map(star => (
                    <button 
                      key={star}
                      onMouseEnter={() => !hasSubmittedFeedback && setHoveredStar(star)}
                      onMouseLeave={() => !hasSubmittedFeedback && setHoveredStar(0)}
                      onClick={() => { if (!hasSubmittedFeedback) setSelectedStar(star); }}
                      disabled={hasSubmittedFeedback}
                      className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all ${
                        hasSubmittedFeedback ? 'cursor-default' : 'hover:scale-110 cursor-pointer'
                      }`}
                    >
                      <span 
                        className="material-symbols-outlined"
                        style={{
                          fontVariationSettings: (hoveredStar >= star || selectedStar >= star) ? "'FILL' 1" : "'FILL' 0",
                          color: (hoveredStar >= star || selectedStar >= star) ? '#f59e0b' : undefined,
                        }}
                      >star</span>
                    </button>
                  ))}
                </div>
                
                {hasSubmittedFeedback ? (
                  <span className="editorial-gradient text-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-full font-bold text-xs sm:text-sm shadow-lg flex items-center gap-2">
                    <span className="material-symbols-outlined text-lg">check_circle</span>
                    Submitted
                  </span>
                ) : (
                  <button 
                    onClick={() => { if (selectedStar > 0) setIsFeedbackModalOpen(true); }}
                    disabled={selectedStar === 0}
                    className="editorial-gradient text-white px-4 sm:px-8 py-2.5 sm:py-3 rounded-full font-bold text-xs sm:text-sm shadow-lg active:scale-95 transition-all grow sm:grow-0 text-center disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <span className="hidden sm:inline">Share Your Experience</span>
                    <span className="sm:hidden">Rate Event</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3 w-full justify-center sm:justify-start">
              <span className="material-symbols-outlined text-slate-400 text-xl">comments_disabled</span>
              <div>
                <p className="font-bold text-slate-500 text-sm">Feedback is not available</p>
                <p className="text-xs text-slate-400">The event organizer hasn&apos;t enabled feedback for this event.</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Feedback Modal */}
      <Portal>
        {isFeedbackModalOpen && (
          <EventFeedbackModal 
            isOpen={isFeedbackModalOpen}
            onClose={() => setIsFeedbackModalOpen(false)}
            eventId={event.id}
            eventTitle={event.title}
            onSuccess={() => { setHasSubmittedFeedback(true); setIsFeedbackModalOpen(false); }}
          />
        )}
      </Portal>
    </div>
  );
}

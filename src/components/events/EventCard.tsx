'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import clsx from 'clsx';
import EventFeedbackModal from './EventFeedbackModal';
import ViewFeedbackModal from './ViewFeedbackModal';
import Portal from '../ui/Portal';

interface Event {
  id: number;
  title: string;
  event_type: string;
  description: string;
  date_time: string;
  location: string;
  pricing: string;
  entry_fee?: string;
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
  requires_team?: boolean;
  itinerary?: string;
  end_date_time?: string;
  is_feedback_enabled?: boolean;
  created_by?: number;
}

interface EventCardProps {
  event: Event;
  currentUserRole: string;
  currentUserId?: number;
  onDelete?: (id: number) => void;
  onEdit?: () => void;
}

export default function EventCard({ event, currentUserRole, currentUserId, onDelete, onEdit }: EventCardProps) {
  const router = useRouter();
  const [isCopied, setIsCopied] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState<string | null>(null);
  
  // Feedback states
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [isViewFeedbackOpen, setIsViewFeedbackOpen] = useState(false);
  const [isFeedbackEnabledLocal, setIsFeedbackEnabledLocal] = useState(!!event.is_feedback_enabled);
  const [togglingFeedback, setTogglingFeedback] = useState(false);
  const [hasSubmittedFeedback, setHasSubmittedFeedback] = useState(false);

  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const isCreatorOrAdmin = currentUserRole === 'ADMIN' || (currentUserId && event.created_by === currentUserId);
  const showFeedbackButtonForStudent = !isCreatorOrAdmin && isFeedbackEnabledLocal;

  useEffect(() => {
    // Check if the student has already submitted feedback
    const checkFeedbackStatus = async () => {
      if (!isCreatorOrAdmin && isFeedbackEnabledLocal) {
        try {
          const res = await fetch(`/api/events/${event.id}/feedback`);
          if (res.ok) {
             const data = await res.json();
             if (data.myFeedback) {
                setHasSubmittedFeedback(true);
             }
          }
        } catch (e) {
          console.error(e);
        }
      }
    };
    checkFeedbackStatus();
  }, [isCreatorOrAdmin, isFeedbackEnabledLocal, event.id]);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/events/${event.id}`, { method: 'DELETE' });
      if (res.ok) {
        onDelete?.(event.id);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleToggleFeedback = async () => {
    setTogglingFeedback(true);
    try {
      const res = await fetch(`/api/events/${event.id}/toggle-feedback`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_feedback_enabled: !isFeedbackEnabledLocal })
      });
      if (res.ok) {
        setIsFeedbackEnabledLocal(!isFeedbackEnabledLocal);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setTogglingFeedback(false);
    }
  };

  useEffect(() => {
    if (!event.date_time) return;
    
    const evtDate = new Date(event.date_time);
    if (isNaN(evtDate.getTime())) return;
    
    const endDate = event.end_date_time ? new Date(event.end_date_time) : null;
    const hasValidEnd = endDate && !isNaN(endDate.getTime());

    const updateTimer = () => {
      const now = new Date();
      const diff = evtDate.getTime() - now.getTime();
      
      if (diff > 0) {
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((diff / 1000 / 60) % 60);
        
        if (days > 0) {
          setTimeRemaining(`Starts in ${days}d ${hours}h`);
        } else if (hours > 0) {
          setTimeRemaining(`Starts in ${hours}h ${minutes}m`);
        } else {
          setTimeRemaining(`Starts in ${minutes}m`);
        }
      } else {
        if (hasValidEnd) {
          const endDiff = endDate.getTime() - now.getTime();
          if (endDiff > 0) {
            setTimeRemaining(`Live Now`);
          } else {
            setTimeRemaining(`Ended`);
          }
        } else {
          if (diff > -2 * 60 * 60 * 1000) { 
            setTimeRemaining(`Live Now`);
          } else {
            setTimeRemaining(`Ended`);
          }
        }
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 60000);
    return () => clearInterval(interval);
  }, [event.date_time, event.end_date_time]);
  
  const eventDate = new Date(event.date_time);
  const isValidDate = !isNaN(eventDate.getTime());
  
  const endEventDate = event.end_date_time ? new Date(event.end_date_time) : null;
  const isValidEndDate = endEventDate && !isNaN(endEventDate.getTime());

  const formattedDate = isValidDate ? eventDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : 'TBA';
  const formattedTime = isValidDate ? eventDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : 'TBA';

  const handleShare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({
        title: event.title,
        text: `Check out ${event.title}!`,
        url: url
      }).catch(console.error);
    } else {
      navigator.clipboard.writeText(`${event.title} at ${url}`);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  const getGradient = (type?: string) => {
    switch ((type || '').toLowerCase()) {
      case 'hackathon': return 'linear-gradient(135deg, #0050d4 0%, #702ae1 100%)';
      case 'workshop': return 'linear-gradient(135deg, #006947 0%, #69f6b8 100%)';
      case 'guest lecture': return 'linear-gradient(135deg, #9f0519 0%, #fb5151 100%)';
      case 'cultural': return 'linear-gradient(135deg, #6514d6 0%, #d0b8ff 100%)';
      default: return 'linear-gradient(135deg, #0046bb 0%, #7b9cff 100%)';
    }
  };

  const hasExtraDetails = !!(
    event.hostel_accommodations || event.contact_info || 
    event.food_provided || event.social_links || 
    event.eligibility_criteria || event.selection_process || 
    event.prize_pool || event.itinerary || event.transport_provided || event.certificates_provided
  );

  return (
    <Link href={`/events/${event.id}`}>
      <article className="bg-white overflow-hidden rounded-4xl flex flex-col h-full shadow-lg hover:shadow-2xl border border-slate-200 transform hover:-translate-y-2 transition-all duration-300 group cursor-pointer relative w-full max-w-sm mx-auto">
        
        {/* Media / Banner Section */}
        <div className="relative h-56 w-full shrink-0 overflow-hidden bg-slate-200">
          {event.cover_image ? (
            <Image 
              src={event.cover_image} 
              alt={event.title} 
              fill 
              className="object-cover group-hover:scale-110 transition-transform duration-700 ease-in-out opacity-90 group-hover:opacity-100"
            />
          ) : (
            <div className="absolute inset-0 opacity-80 group-hover:opacity-100 transition-opacity" style={{ background: getGradient(event.event_type) }} />
          )}
          
          <div className="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-transparent z-0"></div>
          
          {/* Overlay Badges */}
          <div className="absolute top-4 left-4 right-4 flex justify-between items-start z-10">
            <div className="flex flex-col gap-2 items-start">
              {!!event.is_external && (
                 <span className="px-3 py-1 text-[10px] font-bold uppercase tracking-widest bg-emerald-500/90 text-white rounded-full shadow-md backdrop-blur-md">
                   External
                 </span>
              )}
              {event.external_organizer && (
                 <span className="px-3 py-1 text-[10px] font-bold uppercase tracking-widest bg-black/60 text-white border border-white/20 rounded-full shadow-md backdrop-blur-md max-w-[200px] truncate">
                   By: {event.external_organizer}
                 </span>
              )}
              <span className="px-3 py-1 text-[10px] font-bold uppercase tracking-widest bg-white/20 text-white border border-white/30 rounded-full shadow-md backdrop-blur-md">
                {event.event_type}
              </span>
            </div>

            <div className="shrink-0 flex flex-col items-end gap-2">
              <span className={clsx(
                "px-3 py-1 text-[10px] font-bold uppercase tracking-widest rounded-full shadow-md backdrop-blur-md border",
                (event.entry_fee || (event.pricing ?? '')).toLowerCase().includes('free') 
                  ? 'bg-emerald-500/90 text-white border-emerald-400/50' 
                  : 'bg-black/70 text-white border-white/20'
              )}>
                {event.entry_fee || event.pricing || 'TBA'}
              </span>
            </div>
          </div>

          <div className="absolute bottom-4 left-4 right-4 z-10 flex items-center justify-between">
            <div className="flex -space-x-3 items-center">
               <div className="w-10 h-10 rounded-full bg-white border-2 border-white overflow-hidden">
                 <img src={event.author_avatar || `https://api.dicebear.com/9.x/notionists/svg?seed=${event.author_name}`} className="w-full h-full object-cover" alt={event.author_name} />
               </div>
               {Number(event.max_team_size) > 1 && (
                 <div className="w-10 h-10 rounded-full bg-(--primary) border-2 border-white flex items-center justify-center text-white font-bold text-xs shadow-sm">
                   +{Number(event.max_team_size) - 1}
                 </div>
               )}
            </div>
            
            {timeRemaining && (
              <span className={clsx(
                "px-3 py-1 text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5 rounded-full shadow-md backdrop-blur-md border",
                timeRemaining === 'Live Now' 
                  ? "bg-red-500/90 text-white border-red-400/50 animate-pulse"
                  : timeRemaining === 'Ended'
                    ? "bg-black/50 text-white/80 border-white/10"
                    : "bg-(--primary)/90 text-white border-white/20"
              )}>
                <span className="material-symbols-outlined text-sm">schedule</span>
                {timeRemaining}
              </span>
            )}
          </div>
        </div>

        {/* Content Section */}
        <div className="p-6 flex flex-col grow relative z-0">
          <h3 className="text-2xl font-black font-headline text-slate-800 mb-3 line-clamp-2 leading-tight group-hover:text-(--primary) transition-colors">
            {event.title}
          </h3>
          
          <p className="text-sm text-slate-500 mb-6 line-clamp-2 leading-relaxed font-medium">
            {event.description}
          </p>

          <div className="space-y-3 mb-6 mt-auto">
            <div className="flex items-start gap-3 text-sm text-slate-700">
              <span className="material-symbols-outlined text-(--primary) text-xl shrink-0">calendar_month</span>
              <span className="font-bold pt-0.5">{formattedDate} • {formattedTime}</span>
            </div>
            <div className="flex items-start gap-3 text-sm text-slate-700">
              <span className="material-symbols-outlined text-pink-600 text-xl shrink-0">location_on</span>
              <span className="font-bold line-clamp-1 pt-0.5">{event.location}</span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold text-(--primary) uppercase tracking-widest hover:underline flex items-center gap-1">
              View Event <span className="material-symbols-outlined text-sm">arrow_outward</span>
            </span>

            {/* Quick Actions for Creator */}
            {isCreatorOrAdmin && (
              <div className="flex gap-2">
                <button
                  onClick={e => { e.preventDefault(); e.stopPropagation(); router.push(`/events/${event.id}/edit`); }}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-(--primary) transition-colors"
                >
                  <span className="material-symbols-outlined text-sm">edit</span>
                </button>
                <button
                  onClick={e => { e.preventDefault(); e.stopPropagation(); setShowDeleteConfirm(true); }}
                  className="w-8 h-8 rounded-full bg-red-50 hover:bg-red-100 flex items-center justify-center text-red-500 transition-colors"
                >
                  <span className="material-symbols-outlined text-sm">delete</span>
                </button>
              </div>
            )}
            
            {/* Quick RSVP/Rate for Students */}
             {!isCreatorOrAdmin && (
               <div className="flex gap-2">
                 <button 
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleShare(e); }}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-(--primary) transition-colors"
                 >
                   <span className="material-symbols-outlined text-sm">{isCopied ? 'check' : 'share'}</span>
                 </button>
               </div>
             )}
          </div>
        </div>
        
        {/* Creator Settings Bar */}
        {isCreatorOrAdmin && (
          <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs font-bold shadow-inner z-10 shrink-0" onClick={e => e.preventDefault()}>
            <div className="flex items-center gap-2 text-slate-600">
               <span className="material-symbols-outlined text-[1rem]">tune</span>
               Enable Feedback
            </div>
            
            <div className="flex items-center gap-3">
               <button 
                 onClick={(e) => { e.preventDefault(); handleToggleFeedback(); }}
                 disabled={togglingFeedback}
                 className={clsx(
                   "relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none disabled:opacity-50",
                   isFeedbackEnabledLocal ? 'bg-(--primary)' : 'bg-slate-300'
                 )}
               >
                 <span 
                   className={clsx(
                     "inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform",
                     isFeedbackEnabledLocal ? 'translate-x-4.5' : 'translate-x-1'
                   )} 
                 />
               </button>
               
               {isFeedbackEnabledLocal && (
                 <button 
                   onClick={(e) => { e.preventDefault(); setIsViewFeedbackOpen(true); }}
                   className="flex items-center gap-1 px-2 py-1 bg-white border border-slate-200 rounded-md text-(--primary) hover:bg-(--primary)/5 transition-colors shadow-sm"
                 >
                   <span className="material-symbols-outlined text-[1rem]">bar_chart</span> View
                 </button>
               )}
            </div>
          </div>
        )}
        
        {/* Modals */}
        <Portal>
          {isFeedbackModalOpen && (
            <EventFeedbackModal 
              isOpen={isFeedbackModalOpen}
              onClose={() => setIsFeedbackModalOpen(false)}
              eventId={event.id}
              eventTitle={event.title}
              onSuccess={() => setHasSubmittedFeedback(true)}
            />
          )}
        </Portal>
        
        <Portal>
          {isViewFeedbackOpen && (
            <ViewFeedbackModal
              isOpen={isViewFeedbackOpen}
              onClose={() => setIsViewFeedbackOpen(false)}
              eventId={event.id}
              eventTitle={event.title}
            />
          )}
        </Portal>



        {/* Delete Confirm */ }
        <Portal>
          {showDeleteConfirm && (
            <div className="fixed inset-0 z-60 flex items-center justify-center p-4 fade-in" onClick={e => e.preventDefault()}>
              <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowDeleteConfirm(false)} />
              <div className="relative bg-white border border-slate-200 rounded-3xl p-6 max-w-sm w-full shadow-2xl slide-up">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-red-500 text-2xl">delete_forever</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-lg font-headline">Delete Event?</h3>
                    <p className="text-sm text-slate-500 font-medium">This action cannot be undone.</p>
                  </div>
                </div>
                <p className="text-sm text-slate-500 mb-6 bg-slate-50 p-4 rounded-xl border border-slate-200 font-bold">
                  Delete &ldquo;{event.title}&rdquo; permanently?
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    className="flex-1 px-4 py-3 rounded-xl font-bold text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDelete}
                    disabled={isDeleting}
                    className="flex-1 px-4 py-3 rounded-xl bg-red-500 text-white font-bold tracking-wide hover:opacity-90 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isDeleting ? <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span> : 'Delete'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </Portal>
      </article>
    </Link>
  );
}

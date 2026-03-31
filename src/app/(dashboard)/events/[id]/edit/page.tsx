'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

const EVENT_TYPES = [
  { value: 'WORKSHOP', label: 'Workshop', icon: 'build' },
  { value: 'HACKATHON', label: 'Hackathon', icon: 'code' },
  { value: 'SEMINAR', label: 'Guest Lecture', icon: 'school' },
  { value: 'CULTURAL', label: 'Cultural', icon: 'palette' },
  { value: 'COMPETITION', label: 'Competition', icon: 'emoji_events' },
  { value: 'SPORTS', label: 'Sports', icon: 'sports_soccer' },
  { value: 'WEBINAR', label: 'Webinar', icon: 'videocam' },
  { value: 'CONFERENCE', label: 'Conference', icon: 'groups' },
  { value: 'MEETUP', label: 'Meetup', icon: 'handshake' },
  { value: 'OTHER', label: 'Other', icon: 'category' },
];

interface FormData {
  title: string;
  event_type: string;
  description: string;
  cover_image: string;
  date_time: string;
  end_date_time: string;
  location: string;
  pricing: string;
  entry_fee: string;
  capacity: string;
  registration_link: string;
  registration_deadline: string;
  is_external: boolean;
  external_organizer: string;
  requires_team: boolean;
  max_team_size: string;
  eligibility_criteria: string;
  selection_process: string;
  prerequisites: string;
  prize_pool: string;
  speakers: string;
  food_provided: string;
  transport_provided: boolean;
  certificates_provided: boolean;
  hostel_accommodations: string;
  requires_approval: boolean;
  contact_info: string;
  social_links: string;
  perks: string;
  itinerary: string;
}

function toDatetimeLocal(val?: string | null): string {
  if (!val) return '';
  try {
    const d = new Date(val);
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0') + 'T' +
      String(d.getHours()).padStart(2, '0') + ':' +
      String(d.getMinutes()).padStart(2, '0');
  } catch { return ''; }
}

export default function EditEventPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.id;

  const [formData, setFormData] = useState<FormData | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [coverPreview, setCoverPreview] = useState('');

  // Fetch existing event data
  useEffect(() => {
    async function fetchEvent() {
      try {
        const res = await fetch(`/api/events/${eventId}`);
        if (!res.ok) {
          setError('Failed to load event');
          setLoading(false);
          return;
        }
        const data = await res.json();
        const e = data.event;
        setFormData({
          title: e.title || '',
          event_type: e.event_type || 'WORKSHOP',
          description: e.description || '',
          cover_image: e.cover_image || '',
          date_time: toDatetimeLocal(e.date_time),
          end_date_time: toDatetimeLocal(e.end_date_time),
          location: e.location || '',
          pricing: e.pricing || 'Free',
          entry_fee: e.entry_fee || '',
          capacity: e.capacity ? String(e.capacity) : '',
          registration_link: e.registration_link || '',
          registration_deadline: toDatetimeLocal(e.registration_deadline),
          is_external: !!e.is_external,
          external_organizer: e.external_organizer || '',
          requires_team: !!e.requires_team,
          max_team_size: e.max_team_size || '',
          eligibility_criteria: e.eligibility_criteria || '',
          selection_process: e.selection_process || '',
          prerequisites: e.prerequisites || '',
          prize_pool: e.prize_pool || '',
          speakers: e.speakers || '',
          food_provided: e.food_provided || '',
          transport_provided: !!e.transport_provided,
          certificates_provided: !!e.certificates_provided,
          hostel_accommodations: e.hostel_accommodations || '',
          requires_approval: !!e.requires_approval,
          contact_info: e.contact_info || '',
          social_links: e.social_links || '',
          perks: e.perks || '',
          itinerary: e.itinerary || '',
        });
        if (e.cover_image) setCoverPreview(e.cover_image);
      } catch {
        setError('Failed to load event');
      } finally {
        setLoading(false);
      }
    }
    fetchEvent();
  }, [eventId]);

  const update = (field: keyof FormData, value: string | boolean) => {
    setFormData(prev => prev ? { ...prev, [field]: value } : prev);
  };

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      setCoverPreview(result);
      update('cover_image', result);
    };
    reader.readAsDataURL(file);
  };

  const canProceed = (): boolean => {
    if (!formData) return false;
    if (step === 1) return !!(formData.title.trim() && formData.description.trim() && formData.external_organizer.trim());
    if (step === 2) return !!(formData.date_time && formData.location.trim() && formData.pricing.trim());
    return true;
  };

  const handleNext = () => {
    if (step < 4 && canProceed()) setStep(step + 1);
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
    else router.push(`/events/${eventId}`);
  };

  const handleSubmit = async () => {
    if (submitting || !formData) return;
    setSubmitting(true);
    setError('');

    try {
      const payload = {
        title: formData.title,
        event_type: formData.event_type,
        description: formData.description,
        cover_image: formData.cover_image || null,
        date_time: new Date(formData.date_time).toISOString(),
        end_date_time: formData.end_date_time ? new Date(formData.end_date_time).toISOString() : null,
        location: formData.location,
        pricing: formData.pricing,
        entry_fee: formData.entry_fee || null,
        capacity: formData.capacity ? Number(formData.capacity) : null,
        registration_link: formData.registration_link || null,
        registration_deadline: formData.registration_deadline ? new Date(formData.registration_deadline).toISOString() : null,
        is_external: formData.is_external,
        external_organizer: formData.external_organizer || null,
        requires_team: formData.requires_team,
        max_team_size: formData.max_team_size || null,
        eligibility_criteria: formData.eligibility_criteria || null,
        selection_process: formData.selection_process || null,
        prerequisites: formData.prerequisites || null,
        prize_pool: formData.prize_pool || null,
        speakers: formData.speakers || null,
        food_provided: formData.food_provided || null,
        transport_provided: formData.transport_provided,
        certificates_provided: formData.certificates_provided,
        hostel_accommodations: formData.hostel_accommodations || null,
        requires_approval: formData.requires_approval,
        contact_info: formData.contact_info || null,
        social_links: formData.social_links || null,
        perks: formData.perks || null,
        itinerary: formData.itinerary || null,
      };

      const res = await fetch(`/api/events/${eventId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to update event');
      }

      router.push(`/events/${eventId}`);
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  const stepLabels = ['Core Info', 'Logistics', 'Reqs & Prizes', 'Perks'];
  const stepIcons = ['info', 'location_on', 'emoji_events', 'celebration'];

  const inputCls = "w-full bg-slate-100 border-none rounded-2xl py-4 px-5 text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-(--primary)/20 transition-all text-sm";
  const labelCls = "text-xs uppercase tracking-widest text-slate-500 font-bold ml-1 block mb-2";
  const toggleCls = (active: boolean) => `relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${active ? 'bg-(--primary)' : 'bg-slate-300'}`;
  const toggleDotCls = (active: boolean) => `inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm ${active ? 'translate-x-6' : 'translate-x-1'}`;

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

  if (!formData) {
    return (
      <div className="min-h-full flex items-center justify-center p-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="material-symbols-outlined text-5xl text-red-500">error</span>
          <p className="text-slate-800 font-bold text-lg">Event not found</p>
          <button onClick={() => router.push('/events')} className="editorial-gradient text-white px-6 py-3 rounded-xl font-bold">
            Back to Events
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full">
      <main>
        {/* Progress Header */}
        <div className="mb-8 px-4">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm uppercase tracking-widest text-(--primary) font-black">Editing &bull; Step {step} of 4</span>
            <span className="font-headline font-bold text-slate-800">{stepLabels[step - 1]}</span>
          </div>
          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
            <div className="h-full bg-(--primary) transition-all duration-500 rounded-full" style={{ width: `${(step / 4) * 100}%` }} />
          </div>
        </div>

        <div className="relative overflow-hidden rounded-[2.5rem] bg-white shadow-2xl flex flex-col min-h-[700px] border border-slate-200">
          {/* Step Navigation Tabs */}
          <div className="bg-slate-50 p-6 flex flex-wrap items-center justify-center gap-2 md:gap-4 border-b border-slate-200">
            {stepLabels.map((label, i) => (
              <div key={label} className="flex items-center gap-0">
                <button
                  onClick={() => { if (i + 1 <= step) setStep(i + 1); }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all ${
                    step === i + 1 ? 'bg-(--primary) text-white shadow-md' : 
                    i + 1 < step ? 'text-slate-800 cursor-pointer hover:bg-slate-200' : 
                    'text-slate-400 cursor-default'
                  }`}
                >
                  <span className="material-symbols-outlined text-base">{stepIcons[i]}</span>
                  <span className="text-xs font-bold uppercase tracking-wider hidden sm:inline">{label}</span>
                </button>
                {i < 3 && <div className="w-4 md:w-8 h-px bg-slate-300 mx-1" />}
              </div>
            ))}
          </div>

          {/* Form Content Area */}
          <section className="flex-1 p-8 md:p-16 custom-scrollbar overflow-y-auto">
            <div className="max-w-3xl mx-auto">
              
              {/* === STEP 1: Core Info === */}
              {step === 1 && (
                <>
                  <div className="mb-12 text-center">
                    <h1 className="font-headline text-3xl md:text-4xl font-black tracking-tighter text-slate-800 mb-4">Update the essentials</h1>
                    <p className="text-slate-500 text-base leading-relaxed max-w-xl mx-auto">Edit the fundamental details of your event.</p>
                  </div>

                  <div className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="md:col-span-2">
                        <label className={labelCls}>Event Title *</label>
                        <input className={inputCls} placeholder="e.g., Quantum Computing 101" type="text" value={formData.title} onChange={e => update('title', e.target.value)} />
                      </div>
                      <div>
                        <label className={labelCls}>Type *</label>
                        <div className="relative">
                          <select className={`${inputCls} appearance-none pr-12`} value={formData.event_type} onChange={e => update('event_type', e.target.value)}>
                            {EVENT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                          </select>
                          <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">expand_more</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className={labelCls}>Organized By *</label>
                      <input className={inputCls} placeholder="e.g., Computer Science Dept, Tech Club, or External GenAI Inc." type="text" value={formData.external_organizer} onChange={e => update('external_organizer', e.target.value)} />
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className={labelCls}>Description *</label>
                        <span className="text-[10px] text-slate-400 font-medium uppercase tracking-tighter">{formData.description.length} / 2000</span>
                      </div>
                      <textarea className={`${inputCls} resize-none rounded-3xl`} placeholder="Tell the campus why they shouldn't miss this..." rows={5} maxLength={2000} value={formData.description} onChange={e => update('description', e.target.value)} />
                    </div>

                    <div>
                      <label className={labelCls}>Cover Image</label>
                      <div 
                        className="relative group h-56 w-full rounded-4xl overflow-hidden bg-slate-100 flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-(--primary)/50 transition-all cursor-pointer"
                        onClick={() => document.getElementById('coverImageUploadEdit')?.click()}
                      >
                        {coverPreview ? (
                          <img className="absolute inset-0 w-full h-full object-cover" src={coverPreview} alt="Cover" />
                        ) : null}
                        <div className="relative z-10 flex flex-col items-center gap-3 text-slate-400 group-hover:text-(--primary) transition-colors bg-white/60 backdrop-blur-sm p-6 rounded-3xl border border-slate-200">
                          <span className="material-symbols-outlined text-4xl">add_photo_alternate</span>
                          <span className="font-headline font-bold text-sm">{coverPreview ? 'Change Cover Art' : 'Upload Event Cover Art'}</span>
                          <span className="text-[10px] uppercase tracking-widest font-bold opacity-60">Recommended: 1600 x 900 px</span>
                        </div>
                        <input id="coverImageUploadEdit" type="file" className="hidden" accept="image/*" onChange={handleCoverUpload} />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* === STEP 2: Logistics === */}
              {step === 2 && (
                <>
                  <div className="mb-12 text-center">
                    <h1 className="font-headline text-3xl md:text-4xl font-black tracking-tighter text-slate-800 mb-4">Update logistics</h1>
                    <p className="text-slate-500 text-base leading-relaxed max-w-xl mx-auto">Modify the when, where, and how for your attendees.</p>
                  </div>

                  <div className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className={labelCls}>Start Date & Time *</label>
                        <input className={inputCls} type="datetime-local" value={formData.date_time} onChange={e => update('date_time', e.target.value)} />
                      </div>
                      <div>
                        <label className={labelCls}>End Date & Time</label>
                        <input className={inputCls} type="datetime-local" value={formData.end_date_time} onChange={e => update('end_date_time', e.target.value)} />
                      </div>
                    </div>

                    <div>
                      <label className={labelCls}>Location / Venue *</label>
                      <input className={inputCls} placeholder="e.g., Main Auditorium, Block A" value={formData.location} onChange={e => update('location', e.target.value)} />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div>
                        <label className={labelCls}>Pricing *</label>
                        <input className={inputCls} placeholder="e.g., Free or ₹200" value={formData.pricing} onChange={e => update('pricing', e.target.value)} />
                      </div>
                      <div>
                        <label className={labelCls}>Entry Fee</label>
                        <input className={inputCls} placeholder="e.g., ₹100 per head" value={formData.entry_fee} onChange={e => update('entry_fee', e.target.value)} />
                      </div>
                      <div>
                        <label className={labelCls}>Max Capacity</label>
                        <input className={inputCls} type="number" placeholder="e.g., 200" value={formData.capacity} onChange={e => update('capacity', e.target.value)} />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className={labelCls}>Registration Link</label>
                        <input className={inputCls} type="url" placeholder="https://forms.google.com/..." value={formData.registration_link} onChange={e => update('registration_link', e.target.value)} />
                      </div>
                      <div>
                        <label className={labelCls}>Registration Deadline</label>
                        <input className={inputCls} type="datetime-local" value={formData.registration_deadline} onChange={e => update('registration_deadline', e.target.value)} />
                      </div>
                    </div>

                    <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="material-symbols-outlined text-slate-400 text-xl">public</span>
                          <div>
                            <p className="font-bold text-sm">External Event</p>
                            <p className="text-xs text-slate-400">Hosted by another university or organization (adds an External badge)</p>
                          </div>
                        </div>
                        <button type="button" className={toggleCls(formData.is_external)} onClick={() => update('is_external', !formData.is_external)}>
                          <span className={toggleDotCls(formData.is_external)} />
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* === STEP 3: Requirements & Prizes === */}
              {step === 3 && (
                <>
                  <div className="mb-12 text-center">
                    <h1 className="font-headline text-3xl md:text-4xl font-black tracking-tighter text-slate-800 mb-4">Requirements & Rewards</h1>
                    <p className="text-slate-500 text-base leading-relaxed max-w-xl mx-auto">Update selection criteria, team rules, and prizes.</p>
                  </div>

                  <div className="space-y-8">
                    <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="material-symbols-outlined text-slate-400 text-xl">group_add</span>
                          <div>
                            <p className="font-bold text-sm">Team-Based Event</p>
                            <p className="text-xs text-slate-400">Participants register as a team</p>
                          </div>
                        </div>
                        <button type="button" className={toggleCls(formData.requires_team)} onClick={() => update('requires_team', !formData.requires_team)}>
                          <span className={toggleDotCls(formData.requires_team)} />
                        </button>
                      </div>
                      {formData.requires_team && (
                        <div className="mt-4">
                          <label className={labelCls}>Max Team Size</label>
                          <input className={inputCls} type="number" placeholder="e.g., 4" value={formData.max_team_size} onChange={e => update('max_team_size', e.target.value)} />
                        </div>
                      )}
                    </div>

                    <div>
                      <label className={labelCls}>Eligibility Criteria</label>
                      <textarea className={`${inputCls} resize-none rounded-3xl`} rows={3} placeholder="e.g., Open to all 2nd and 3rd year CS students" value={formData.eligibility_criteria} onChange={e => update('eligibility_criteria', e.target.value)} />
                    </div>

                    <div>
                      <label className={labelCls}>Selection Process</label>
                      <textarea className={`${inputCls} resize-none rounded-3xl`} rows={3} placeholder="e.g., Round 1: Online quiz, Round 2: On-site hackathon" value={formData.selection_process} onChange={e => update('selection_process', e.target.value)} />
                    </div>

                    <div>
                      <label className={labelCls}>Prerequisites</label>
                      <textarea className={`${inputCls} resize-none rounded-3xl`} rows={2} placeholder="e.g., Basic Python knowledge required" value={formData.prerequisites} onChange={e => update('prerequisites', e.target.value)} />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className={labelCls}>Prize Pool</label>
                        <input className={inputCls} placeholder="e.g., ₹50,000 + goodies" value={formData.prize_pool} onChange={e => update('prize_pool', e.target.value)} />
                      </div>
                      <div>
                        <label className={labelCls}>Featured Speakers / Judges</label>
                        <input className={inputCls} placeholder="e.g., Dr. Sharma, Prof. Iyer" value={formData.speakers} onChange={e => update('speakers', e.target.value)} />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* === STEP 4: Perks & Contact === */}
              {step === 4 && (
                <>
                  <div className="mb-12 text-center">
                    <h1 className="font-headline text-3xl md:text-4xl font-black tracking-tighter text-slate-800 mb-4">Final touches & perks</h1>
                    <p className="text-slate-500 text-base leading-relaxed max-w-xl mx-auto">Update the finishing details for your attendees.</p>
                  </div>

                  <div className="space-y-8">
                    <div className="space-y-4">
                      {[
                        { key: 'certificates_provided' as const, icon: 'military_tech', label: 'Certificates Provided', desc: 'Participants receive official certificates' },
                        { key: 'transport_provided' as const, icon: 'directions_bus', label: 'Transport Provided', desc: 'Shuttle/bus for attendees' },
                        { key: 'requires_approval' as const, icon: 'verified_user', label: 'Requires Approval', desc: 'Manually approve each registration' },
                      ].map(item => (
                        <div key={item.key} className="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="material-symbols-outlined text-slate-400 text-xl">{item.icon}</span>
                            <div>
                              <p className="font-bold text-sm">{item.label}</p>
                              <p className="text-xs text-slate-400">{item.desc}</p>
                            </div>
                          </div>
                          <button type="button" className={toggleCls(formData[item.key] as boolean)} onClick={() => update(item.key, !formData[item.key])}>
                            <span className={toggleDotCls(formData[item.key] as boolean)} />
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className={labelCls}>Food & Beverages</label>
                        <input className={inputCls} placeholder="e.g., Lunch + Snacks provided" value={formData.food_provided} onChange={e => update('food_provided', e.target.value)} />
                      </div>
                      <div>
                        <label className={labelCls}>Hostel / Accommodation</label>
                        <input className={inputCls} placeholder="e.g., Hostel Block C available" value={formData.hostel_accommodations} onChange={e => update('hostel_accommodations', e.target.value)} />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className={labelCls}>Contact Info</label>
                        <input className={inputCls} placeholder="e.g., +91 98765 43210" value={formData.contact_info} onChange={e => update('contact_info', e.target.value)} />
                      </div>
                      <div>
                        <label className={labelCls}>Social Links</label>
                        <input className={inputCls} placeholder="e.g., instagram.com/techfest" value={formData.social_links} onChange={e => update('social_links', e.target.value)} />
                      </div>
                    </div>

                    <div>
                      <label className={labelCls}>Additional Perks</label>
                      <textarea className={`${inputCls} resize-none rounded-3xl`} rows={2} placeholder="e.g., Free T-shirts, Swag bags, Networking dinner" value={formData.perks} onChange={e => update('perks', e.target.value)} />
                    </div>

                    <div>
                      <label className={labelCls}>Itinerary / Schedule</label>
                      <textarea className={`${inputCls} resize-none rounded-3xl`} rows={4} placeholder={"9:00 AM - Registration\n10:00 AM - Inauguration\n11:00 AM - Round 1\n..."} value={formData.itinerary} onChange={e => update('itinerary', e.target.value)} />
                    </div>
                  </div>
                </>
              )}
            </div>
          </section>

          {/* Error Banner */}
          {error && (
            <div className="px-8 md:px-16 py-4 bg-red-50 border-t border-red-200 flex items-center gap-3">
              <span className="material-symbols-outlined text-red-500 text-xl">error</span>
              <p className="text-sm font-bold text-red-500">{error}</p>
              <button onClick={() => setError('')} className="ml-auto text-red-500 hover:text-slate-800 transition-colors">
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="p-8 md:px-16 md:py-10 bg-slate-50 border-t border-slate-200 flex items-center justify-between flex-wrap gap-4">
            <button onClick={handleBack} className="px-8 py-4 font-bold flex items-center gap-2 text-slate-500 hover:text-slate-800 transition-colors" type="button">
              <span className="material-symbols-outlined text-lg">arrow_back</span>
              {step === 1 ? 'Cancel' : 'Previous Step'}
            </button>
            <div className="flex items-center gap-4 flex-wrap w-full sm:w-auto justify-end">
              {step === 4 ? (
                <button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="gradient-button px-10 py-5 rounded-full text-white font-headline font-extrabold text-lg flex items-center gap-3 transition-all active:scale-95 group w-full sm:w-auto justify-center disabled:opacity-60 disabled:cursor-not-allowed"
                  type="button"
                >
                  {submitting ? (
                    <>
                      <span className="material-symbols-outlined animate-spin text-xl">progress_activity</span>
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <span>Save Changes</span>
                      <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">check_circle</span>
                    </>
                  )}
                </button>
              ) : (
                <button
                  onClick={handleNext}
                  disabled={!canProceed()}
                  className="gradient-button px-10 py-5 rounded-full text-white font-headline font-extrabold text-lg flex items-center gap-3 transition-all active:scale-95 group w-full sm:w-auto justify-center disabled:opacity-40 disabled:cursor-not-allowed"
                  type="button"
                >
                  <span>Next Step</span>
                  <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">arrow_forward</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Pro Tip */}
        <div className="mt-8 max-w-3xl mx-auto p-6 rounded-3xl bg-(--primary)/5 border border-(--primary)/10 flex items-center gap-4">
          <span className="material-symbols-outlined text-(--primary) text-3xl">lightbulb</span>
          <div className="flex-1">
            <p className="text-xs font-bold text-(--primary) uppercase tracking-widest mb-1">Editing Tip</p>
            <p className="text-sm text-slate-500 leading-relaxed font-medium">
              {step === 1 && "A detailed description increases engagement by 45%. Spend time on your copy!"}
              {step === 2 && "Make sure date and venue are accurate — attendees rely on this info!"}
              {step === 3 && "Events with a prize pool get 60% more registrations. Add one if you can!"}
              {step === 4 && "Providing food and certificates makes your event irresistible to students."}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

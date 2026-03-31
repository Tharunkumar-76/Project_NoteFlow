'use client';

import { useState, useCallback, useRef } from 'react';

interface EventData {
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
}

interface EditEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  event: EventData;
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

export default function EditEventModal({ isOpen, onClose, onSuccess, event }: EditEventModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'core' | 'logistics' | 'requirements' | 'perks'>('core');

  const [formData, setFormData] = useState({
    title: event.title || '',
    event_type: event.event_type || 'WORKSHOP',
    description: event.description || '',
    date_time: toDatetimeLocal(event.date_time),
    end_date_time: toDatetimeLocal(event.end_date_time),
    location: event.location || '',
    pricing: event.pricing || 'Free',
    perks: event.perks || '',
    prerequisites: event.prerequisites || '',
    speakers: event.speakers || '',
    max_team_size: event.max_team_size || '',
    registration_link: event.registration_link || '',
    cover_image: event.cover_image || '',
    capacity: event.capacity || '',
    is_external: !!event.is_external,
    external_organizer: event.external_organizer || '',
    hostel_accommodations: event.hostel_accommodations || '',
    contact_info: event.contact_info || '',
    registration_deadline: toDatetimeLocal(event.registration_deadline),
    transport_provided: !!event.transport_provided,
    requires_approval: !!event.requires_approval,
    food_provided: event.food_provided || '',
    certificates_provided: !!event.certificates_provided,
    social_links: event.social_links || '',
    eligibility_criteria: event.eligibility_criteria || '',
    selection_process: event.selection_process || '',
    prize_pool: event.prize_pool || '',
    entry_fee: event.entry_fee || '',
    requires_team: !!event.requires_team,
    itinerary: event.itinerary || '',
  });

  const [imageUploading, setImageUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const finalValue = type === 'checkbox'
      ? (e.target as HTMLInputElement).checked
      : value;
    setFormData(prev => ({ ...prev, [name]: finalValue }));
  };

  const uploadFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) { setError('Please upload an image file.'); return; }
    if (file.size > 10 * 1024 * 1024) { setError('Image must be under 10MB.'); return; }
    setImageUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok) setFormData(prev => ({ ...prev, cover_image: data.url }));
      else setError(data.error || 'Upload failed');
    } catch { setError('Upload failed.'); }
    finally { setImageUploading(false); }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) uploadFile(file);
  }, [uploadFile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const submitData = {
        ...formData,
        pricing: formData.entry_fee || formData.pricing || 'Free',
        date_time: formData.date_time ? new Date(formData.date_time).toISOString() : '',
        end_date_time: formData.end_date_time ? new Date(formData.end_date_time).toISOString() : null,
        registration_deadline: formData.registration_deadline ? new Date(formData.registration_deadline).toISOString() : null,
      };

      const res = await fetch(`/api/events/${event.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submitData),
      });
      if (res.ok) { onSuccess(); onClose(); }
      else {
        const data = await res.json();
        setError(data.error || 'Failed to update event');
      }
    } catch { setError('An error occurred while updating.'); }
    finally { setLoading(false); }
  };

  if (!isOpen) return null;

  const tabs = [
    { id: 'core' as const, label: 'Core Info', icon: 'info' },
    { id: 'logistics' as const, label: 'Logistics', icon: 'location_on' },
    { id: 'requirements' as const, label: 'Reqs & Prizes', icon: 'emoji_events' },
    { id: 'perks' as const, label: 'Perks & Extra', icon: 'celebration' },
  ];

  const inputCls = "w-full bg-slate-100 border border-slate-200 rounded-xl px-4 py-3 text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-(--primary)/20 focus:border-(--primary)/50 outline-none transition-all text-sm";
  const labelCls = "block text-xs uppercase tracking-widest text-slate-500 font-bold mb-1.5";
  const toggleCls = (active: boolean) => `relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${active ? 'bg-(--primary)' : 'bg-slate-300'}`;
  const toggleDotCls = (active: boolean) => `inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm ${active ? 'translate-x-6' : 'translate-x-1'}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 fade-in">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-5xl h-[90vh] bg-white border border-slate-200 rounded-3xl shadow-2xl flex flex-col slide-up overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200 bg-slate-50 shrink-0">
          <div>
            <h2 className="text-xl font-black text-slate-800">Edit Event</h2>
            <p className="text-xs text-slate-500 mt-0.5">Update the details for &quot;{event.title}&quot;</p>
          </div>
          <button onClick={onClose} className="w-10 h-10 rounded-full hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-colors">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="flex flex-col md:flex-row overflow-hidden grow">
          {/* Sidebar Tabs */}
          <div className="w-full md:w-56 border-b md:border-b-0 md:border-r border-slate-200 bg-slate-50/50 p-3 shrink-0 flex flex-row md:flex-col gap-1.5 overflow-x-auto md:overflow-y-auto">
            {tabs.map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-bold transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-(--primary) text-white shadow-md'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                <span className="material-symbols-outlined text-lg">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Form Content */}
          <div className="p-6 md:p-8 overflow-y-auto grow">
            {error && (
              <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm flex items-center gap-2">
                <span className="material-symbols-outlined text-lg">error</span>
                <span className="font-medium">{error}</span>
                <button onClick={() => setError('')} className="ml-auto">
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              </div>
            )}

            <form id="edit-event-form" onSubmit={handleSubmit} className="space-y-6">

              {/* CORE */}
              <div className={activeTab === 'core' ? 'block' : 'hidden'}>
                <div className="space-y-5">
                  <div>
                    <label className={labelCls}>Event Title <span className="text-red-500">*</span></label>
                    <input type="text" name="title" required value={formData.title} onChange={handleChange} className={inputCls} placeholder="e.g., Quantum Computing 101" />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className={labelCls}>Event Type <span className="text-red-500">*</span></label>
                      <div className="relative">
                        <select name="event_type" required value={formData.event_type} onChange={handleChange} className={`${inputCls} appearance-none pr-10`}>
                          <option value="WORKSHOP">Workshop</option>
                          <option value="HACKATHON">Hackathon</option>
                          <option value="SEMINAR">Guest Lecture</option>
                          <option value="CULTURAL">Cultural</option>
                          <option value="COMPETITION">Competition</option>
                          <option value="SPORTS">Sports</option>
                          <option value="WEBINAR">Webinar</option>
                          <option value="CONFERENCE">Conference</option>
                          <option value="MEETUP">Meetup</option>
                          <option value="OTHER">Other</option>
                        </select>
                        <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 text-lg">expand_more</span>
                      </div>
                    </div>
                    <div>
                      <label className={labelCls}>Max Capacity</label>
                      <input type="number" name="capacity" value={formData.capacity} onChange={handleChange} className={inputCls} placeholder="e.g., 200" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className={labelCls}>Start Date & Time <span className="text-red-500">*</span></label>
                      <input type="datetime-local" name="date_time" required value={formData.date_time} onChange={handleChange} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>End Date & Time</label>
                      <input type="datetime-local" name="end_date_time" value={formData.end_date_time} onChange={handleChange} className={inputCls} />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Description <span className="text-red-500">*</span></label>
                    <textarea name="description" required value={formData.description} onChange={handleChange} rows={4} className={`${inputCls} resize-y rounded-2xl`} placeholder="Tell everyone why they shouldn't miss this..." />
                  </div>

                  {/* Cover Image */}
                  <div>
                    <label className={labelCls}>Cover Image</label>
                    <div
                      onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={handleDrop}
                      onClick={() => !imageUploading && fileInputRef.current?.click()}
                      className={`relative border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all duration-200 ${
                        isDragging ? 'border-(--primary) bg-(--primary)/5 scale-[1.01]' :
                        formData.cover_image ? 'border-emerald-400 bg-emerald-50' :
                        'border-slate-300 bg-slate-50 hover:border-slate-400 hover:bg-slate-100'
                      }`}
                    >
                      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) uploadFile(f); }} />
                      {imageUploading ? (
                        <div className="flex flex-col items-center gap-2 py-2">
                          <span className="material-symbols-outlined text-3xl text-(--primary) animate-spin">progress_activity</span>
                          <p className="text-sm text-slate-500">Uploading...</p>
                        </div>
                      ) : formData.cover_image ? (
                        <div className="space-y-3">
                          <img src={formData.cover_image} alt="Cover preview" className="w-full h-36 object-cover rounded-xl border border-slate-200" />
                          <p className="text-xs text-emerald-600 font-bold flex items-center justify-center gap-1">
                            <span className="material-symbols-outlined text-sm">check_circle</span>
                            Image set. Click or drag to change.
                          </p>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-3 py-2">
                          <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center">
                            <span className="material-symbols-outlined text-2xl text-slate-400">cloud_upload</span>
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-600">Drag & drop or click to upload</p>
                            <p className="text-xs text-slate-400 mt-1">PNG, JPG, WEBP up to 10MB</p>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="mt-3 relative">
                      <input type="text" name="cover_image" value={formData.cover_image} onChange={handleChange} placeholder="Or paste an image URL..." className={`${inputCls} pl-10`} />
                      <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg">image</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* LOGISTICS */}
              <div className={activeTab === 'logistics' ? 'block' : 'hidden'}>
                <div className="space-y-6">
                  {/* External Event Toggle */}
                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="material-symbols-outlined text-slate-400 text-xl">public</span>
                        <div>
                          <p className="font-bold text-sm text-slate-800">External Event</p>
                          <p className="text-xs text-slate-400">Hosted by another organization</p>
                        </div>
                      </div>
                      <button type="button" className={toggleCls(formData.is_external)} onClick={() => setFormData(prev => ({ ...prev, is_external: !prev.is_external }))}>
                        <span className={toggleDotCls(formData.is_external)} />
                      </button>
                    </div>
                    {formData.is_external && (
                      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className={labelCls}>External Organizer</label>
                          <input type="text" name="external_organizer" value={formData.external_organizer} onChange={handleChange} className={inputCls} placeholder="e.g., TechFest Mumbai" />
                        </div>
                        <div>
                          <label className={labelCls}>Hostel / Accommodations</label>
                          <input type="text" name="hostel_accommodations" value={formData.hostel_accommodations} onChange={handleChange} className={inputCls} />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className={labelCls}>Location <span className="text-red-500">*</span></label>
                      <input type="text" name="location" required value={formData.location} onChange={handleChange} className={inputCls} placeholder="e.g., Main Auditorium, Block A" />
                    </div>
                    <div>
                      <label className={labelCls}>Contact Info</label>
                      <input type="text" name="contact_info" value={formData.contact_info} onChange={handleChange} className={inputCls} placeholder="e.g., +91 98765 43210" />
                    </div>
                    <div>
                      <label className={labelCls}>Registration Deadline</label>
                      <input type="datetime-local" name="registration_deadline" value={formData.registration_deadline} onChange={handleChange} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Registration Link</label>
                      <div className="relative">
                        <input type="url" name="registration_link" value={formData.registration_link} onChange={handleChange} className={`${inputCls} pl-10`} placeholder="https://forms.google.com/..." />
                        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg">link</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className={labelCls}>Pricing <span className="text-red-500">*</span></label>
                      <input type="text" name="pricing" required value={formData.pricing} onChange={handleChange} className={inputCls} placeholder="e.g., Free or ₹200" />
                    </div>
                    <div>
                      <label className={labelCls}>Entry Fee</label>
                      <input type="text" name="entry_fee" value={formData.entry_fee} onChange={handleChange} className={inputCls} placeholder="e.g., ₹100 per head" />
                    </div>
                  </div>

                  {/* Toggle row */}
                  <div className="flex flex-wrap gap-4">
                    {[
                      { key: 'transport_provided' as const, icon: 'directions_bus', label: 'Transport Provided' },
                      { key: 'requires_approval' as const, icon: 'verified_user', label: 'Requires Approval' },
                    ].map(item => (
                      <div key={item.key} className="flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200">
                        <span className="material-symbols-outlined text-slate-400 text-lg">{item.icon}</span>
                        <span className="text-sm font-bold text-slate-700">{item.label}</span>
                        <button type="button" className={toggleCls(formData[item.key] as boolean)} onClick={() => setFormData(prev => ({ ...prev, [item.key]: !prev[item.key] }))}>
                          <span className={toggleDotCls(formData[item.key] as boolean)} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* REQUIREMENTS */}
              <div className={activeTab === 'requirements' ? 'block' : 'hidden'}>
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className={labelCls}>Entry Fee</label>
                      <input type="text" name="entry_fee" value={formData.entry_fee} onChange={handleChange} className={inputCls} placeholder="e.g., ₹100" />
                    </div>
                    <div>
                      <label className={labelCls}>Prize Pool</label>
                      <input type="text" name="prize_pool" value={formData.prize_pool} onChange={handleChange} className={inputCls} placeholder="e.g., ₹50,000 + goodies" />
                    </div>
                  </div>

                  {/* Team Toggle */}
                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="material-symbols-outlined text-slate-400 text-xl">group_add</span>
                        <div>
                          <p className="font-bold text-sm text-slate-800">Team-Based Event</p>
                          <p className="text-xs text-slate-400">Participants register as a team</p>
                        </div>
                      </div>
                      <button type="button" className={toggleCls(formData.requires_team)} onClick={() => setFormData(prev => ({ ...prev, requires_team: !prev.requires_team }))}>
                        <span className={toggleDotCls(formData.requires_team)} />
                      </button>
                    </div>
                    {formData.requires_team && (
                      <div className="mt-4">
                        <label className={labelCls}>Max Team Size</label>
                        <input type="text" name="max_team_size" value={formData.max_team_size} onChange={handleChange} className={inputCls} placeholder="e.g., 4" />
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className={labelCls}>Eligibility Criteria</label>
                      <textarea name="eligibility_criteria" value={formData.eligibility_criteria} onChange={handleChange} rows={3} className={`${inputCls} resize-none rounded-2xl`} placeholder="e.g., Open to all 2nd and 3rd year CS students" />
                    </div>
                    <div>
                      <label className={labelCls}>Selection Process</label>
                      <textarea name="selection_process" value={formData.selection_process} onChange={handleChange} rows={3} className={`${inputCls} resize-none rounded-2xl`} placeholder="e.g., Round 1: Online quiz, Round 2: Hackathon" />
                    </div>
                  </div>

                  <div>
                    <label className={labelCls}>Prerequisites</label>
                    <textarea name="prerequisites" value={formData.prerequisites} onChange={handleChange} rows={2} className={`${inputCls} resize-none rounded-2xl`} placeholder="e.g., Basic Python knowledge required" />
                  </div>
                </div>
              </div>

              {/* PERKS */}
              <div className={activeTab === 'perks' ? 'block' : 'hidden'}>
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className={labelCls}>Food & Beverages</label>
                      <input type="text" name="food_provided" value={formData.food_provided} onChange={handleChange} className={inputCls} placeholder="e.g., Lunch + Snacks provided" />
                    </div>
                    <div>
                      <label className={labelCls}>General Perks & Swag</label>
                      <input type="text" name="perks" value={formData.perks} onChange={handleChange} className={inputCls} placeholder="e.g., Free T-shirts, Swag bags" />
                    </div>
                    <div>
                      <label className={labelCls}>Speakers / Guests</label>
                      <input type="text" name="speakers" value={formData.speakers} onChange={handleChange} className={inputCls} placeholder="e.g., Dr. Sharma, Prof. Iyer" />
                    </div>
                    <div>
                      <label className={labelCls}>Social Links</label>
                      <input type="text" name="social_links" value={formData.social_links} onChange={handleChange} className={inputCls} placeholder="e.g., instagram.com/techfest" />
                    </div>
                  </div>

                  <div>
                    <label className={labelCls}>Itinerary / Schedule</label>
                    <textarea name="itinerary" value={formData.itinerary} onChange={handleChange} rows={4} className={`${inputCls} resize-y rounded-2xl`} placeholder={"9:00 AM - Registration\n10:00 AM - Inauguration\n..."} />
                  </div>

                  {/* Certificates Toggle */}
                  <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="material-symbols-outlined text-amber-500 text-lg">military_tech</span>
                    <span className="text-sm font-bold text-slate-700">Certificates Provided</span>
                    <button type="button" className={toggleCls(formData.certificates_provided)} onClick={() => setFormData(prev => ({ ...prev, certificates_provided: !prev.certificates_provided }))}>
                      <span className={toggleDotCls(formData.certificates_provided)} />
                    </button>
                  </div>
                </div>
              </div>

            </form>
          </div>
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
          <p className="text-xs text-slate-400 font-medium hidden sm:block">
            Fields marked with <span className="text-red-500">*</span> are required.
          </p>
          <div className="flex gap-3 w-full sm:w-auto">
            <button type="button" onClick={onClose} className="px-6 py-3 rounded-xl font-bold text-slate-600 hover:bg-slate-200 transition-colors w-full sm:w-auto">
              Cancel
            </button>
            <button
              type="submit"
              form="edit-event-form"
              disabled={loading || imageUploading}
              className="editorial-gradient text-white px-8 py-3 rounded-xl font-bold hover:opacity-90 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2 w-full sm:w-auto"
            >
              {loading ? (
                <span className="material-symbols-outlined animate-spin text-lg">progress_activity</span>
              ) : (
                <>
                  <span className="material-symbols-outlined text-lg">check</span>
                  Save Changes
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';

import { useState, useCallback, useRef } from 'react';
import { 
  X, Calendar, MapPin, Tag, Users, Type, Link as LinkIcon, Image as ImageIcon,
  CheckCircle2, AlertCircle, Building, Clock, Bus, Award, Pizza, Globe,
  Upload, Loader2
} from 'lucide-react';

interface CreateEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const emptyForm = {
  title: '', event_type: 'WORKSHOP', description: '', date_time: '',
  location: '', pricing: 'Free for everyone', perks: '', prerequisites: '',
  speakers: '', max_team_size: '', registration_link: '', cover_image: '', capacity: '',
  is_external: false, external_organizer: '', hostel_accommodations: '', contact_info: '',
  registration_deadline: '', transport_provided: false, requires_approval: false,
  food_provided: '', certificates_provided: false, social_links: '',
  eligibility_criteria: '', selection_process: '', prize_pool: '',
  entry_fee: '', requires_team: false, itinerary: '', end_date_time: ''
};

export default function CreateEventModal({ isOpen, onClose, onSuccess }: CreateEventModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'core' | 'logistics' | 'requirements' | 'perks'>('core');
  const [formData, setFormData] = useState({ ...emptyForm });

  // Image upload states
  const [imageUploading, setImageUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const finalValue = type === 'checkbox'
      ? (e.target as HTMLInputElement).checked
      : value;
    setFormData({ ...formData, [name]: finalValue });
  };

  const uploadFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Image must be less than 10MB.');
      return;
    }
    setImageUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok) {
        setFormData(prev => ({ ...prev, cover_image: data.url }));
      } else {
        setError(data.error || 'Upload failed');
      }
    } catch {
      setError('Upload failed. Please try again.');
    } finally {
      setImageUploading(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) uploadFile(file);
  }, [uploadFile]);

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = () => setIsDragging(false);
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const submitData = { ...formData, pricing: formData.entry_fee || formData.pricing || 'Free' };
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submitData),
      });
      if (res.ok) {
        onSuccess();
        onClose();
        setFormData({ ...emptyForm });
        setActiveTab('core');
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to create event');
      }
    } catch {
      setError('An error occurred while creating the event.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const tabs = [
    { id: 'core', label: 'Core Info', icon: <Type className="w-4 h-4" /> },
    { id: 'logistics', label: 'Logistics', icon: <MapPin className="w-4 h-4" /> },
    { id: 'requirements', label: 'Reqs & Prizes', icon: <Award className="w-4 h-4" /> },
    { id: 'perks', label: 'Perks & Extra', icon: <Pizza className="w-4 h-4" /> }
  ] as const;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 fade-in">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={onClose} />
      
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-zinc-900/90 border border-white/10 rounded-3xl shadow-2xl flex flex-col slide-up overflow-hidden backdrop-blur-xl">
        {/* Header */}
        <div className="flex items-start sm:items-center justify-between p-4 sm:p-6 border-b border-white/10 bg-black/20">
          <div className="pr-4">
            <h2 className="text-2xl sm:text-3xl font-bold bg-clip-text text-transparent bg-linear-to-r from-blue-400 to-indigo-400">Launch an Event</h2>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1">Provide comprehensive details to engage students.</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="flex flex-col md:flex-row overflow-hidden grow">
          
          {/* Sidebar Tabs */}
          <div className="w-full md:w-64 border-r border-white/10 bg-black/20 p-4 shrink-0 flex flex-row md:flex-col gap-2 overflow-x-auto md:overflow-y-auto scrollbar-hide">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
                  activeTab === tab.id 
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' 
                    : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-6 md:p-8 overflow-y-auto scrollbar-thin grow bg-white/5 relative">
            {error && (
              <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form id="create-event-form" onSubmit={handleSubmit} className="space-y-6">
              
              {/* === TAB 1: CORE INFO === */}
              <div className={`${activeTab === 'core' ? 'block slide-up' : 'hidden'}`}>
                <div className="space-y-5">
                  <div>
                    <label className="text-sm font-semibold text-zinc-200 mb-1.5 flex items-center gap-2">
                        Event Title <span className="text-red-500">*</span>
                    </label>
                    <input type="text" name="title" required value={formData.title} onChange={handleChange} placeholder="e.g. Next-Gen AI Hackathon" className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all placeholder:text-zinc-600" />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="text-sm font-semibold text-zinc-200 mb-1.5 flex items-center gap-2">
                        Event Type <span className="text-red-500">*</span>
                      </label>
                      <select name="event_type" required value={formData.event_type} onChange={handleChange} className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all appearance-none cursor-pointer">
                        <option value="WORKSHOP">Workshop</option>
                        <option value="HACKATHON">Hackathon</option>
                        <option value="SEMINAR">Seminar</option>
                        <option value="COMPETITION">Competition</option>
                        <option value="CULTURAL">Cultural</option>
                        <option value="SPORTS">Sports</option>
                        <option value="WEBINAR">Webinar</option>
                        <option value="CONFERENCE">Conference</option>
                        <option value="MEETUP">Meetup</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="text-sm font-semibold text-zinc-200 mb-1.5 flex items-center gap-2">
                        Start Date & Time <span className="text-red-500">*</span>
                      </label>
                      <div className="relative text-white">
                        <input type="datetime-local" name="date_time" required value={formData.date_time} onChange={handleChange} className="w-full bg-black/30 border border-white/10 rounded-xl pl-11 pr-4 py-3 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all color-scheme-dark" />
                        <Calendar className="absolute left-4 top-3.5 w-4 h-4 text-zinc-400" />
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-semibold text-zinc-200 mb-1.5 flex items-center gap-2">
                        End Date / Time <span className="text-zinc-500 font-normal text-xs">(Optional)</span>
                      </label>
                      <div className="relative text-white">
                        <input type="datetime-local" name="end_date_time" value={formData.end_date_time} onChange={handleChange} className="w-full bg-black/30 border border-white/10 rounded-xl pl-11 pr-4 py-3 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all color-scheme-dark" />
                        <Calendar className="absolute left-4 top-3.5 w-4 h-4 text-zinc-400" />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-semibold text-zinc-200 mb-1.5 flex items-center gap-2">
                      Description <span className="text-red-500">*</span>
                    </label>
                    <textarea name="description" required value={formData.description} onChange={handleChange} rows={4} placeholder="Give a comprehensive overview of why students must attend..." className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all resize-y placeholder:text-zinc-600" />
                  </div>
                  
                  {/* Cover Image - Drag & Drop */}
                  <div>
                    <label className="block text-sm font-semibold text-zinc-200 mb-2">
                      Cover Image
                    </label>
                    
                    {/* Drag & Drop Zone */}
                    <div
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      onClick={() => !imageUploading && fileInputRef.current?.click()}
                      className={`relative border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all duration-200 ${
                        isDragging 
                          ? 'border-blue-400 bg-blue-500/10 scale-[1.01]' 
                          : formData.cover_image 
                            ? 'border-emerald-500/50 bg-emerald-500/5'
                            : 'border-white/10 bg-black/20 hover:border-white/30 hover:bg-white/5'
                      }`}
                    >
                      <input 
                        ref={fileInputRef}
                        type="file" 
                        accept="image/*" 
                        className="hidden"
                        onChange={handleFileSelect}
                      />

                      {imageUploading ? (
                        <div className="flex flex-col items-center gap-2 py-2">
                          <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
                          <p className="text-sm text-zinc-400">Uploading...</p>
                        </div>
                      ) : formData.cover_image ? (
                        <div className="space-y-3">
                          <img 
                            src={formData.cover_image} 
                            alt="Cover preview" 
                            className="w-full h-36 object-cover rounded-xl border border-white/10"
                          />
                          <p className="text-xs text-emerald-400 font-medium">✓ Image uploaded. Click to change.</p>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-3 py-2">
                          <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center">
                            <Upload className="w-6 h-6 text-zinc-400" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-zinc-300">Drag & drop your cover image</p>
                            <p className="text-xs text-zinc-500 mt-1">or <span className="text-blue-400 underline">click to browse</span> · PNG, JPG, WEBP up to 10MB</p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Optional URL fallback */}
                    <div className="mt-3 relative">
                      <input 
                        type="text" 
                        name="cover_image" 
                        value={formData.cover_image} 
                        onChange={handleChange} 
                        placeholder="Or paste an image URL directly..." 
                        className="w-full bg-black/30 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-white focus:border-blue-500 outline-none transition-all placeholder:text-zinc-600 text-sm" 
                      />
                      <ImageIcon className="absolute left-4 top-3.5 w-4 h-4 text-zinc-400" />
                    </div>
                  </div>
                </div>
              </div>


              {/* === TAB 2: LOGISTICS === */}
              <div className={`${activeTab === 'logistics' ? 'block slide-up' : 'hidden'}`}>
                <div className="space-y-6">
                  
                  <div className="p-5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <div className="relative flex items-center">
                        <input type="checkbox" name="is_external" checked={formData.is_external} onChange={handleChange} className="peer sr-only" />
                        <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                      </div>
                      <span className="font-semibold text-indigo-300 flex items-center gap-2"><Globe className="w-4 h-4"/> This is an External Event (Different University)</span>
                    </label>
                  </div>

                  {formData.is_external && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-5 rounded-2xl bg-black/20 border border-white/5 animate-in fade-in zoom-in-95 duration-200">
                      <div>
                        <label className="block text-sm font-semibold text-zinc-200 mb-1.5">External Organizer / University</label>
                        <input type="text" name="external_organizer" value={formData.external_organizer} onChange={handleChange} placeholder="e.g. Stanford University" className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none" />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-zinc-200 mb-1.5">Hostel / Accommodations</label>
                        <input type="text" name="hostel_accommodations" value={formData.hostel_accommodations} onChange={handleChange} placeholder="e.g. Free dorm stay for 2 nights" className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none" />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-zinc-200 mb-1.5">Location / Link <span className="text-red-500">*</span></label>
                      <input type="text" name="location" required value={formData.location} onChange={handleChange} placeholder="e.g. Main Auditorium" className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-zinc-200 mb-1.5">Contact Info</label>
                      <input type="text" name="contact_info" value={formData.contact_info} onChange={handleChange} placeholder="e.g. +1 234 567 8900" className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-zinc-200 mb-1.5">Registration Deadline</label>
                      <input type="datetime-local" name="registration_deadline" value={formData.registration_deadline} onChange={handleChange} className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none color-scheme-dark" />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-zinc-200 mb-1.5">Registration Link (External Form)</label>
                      <div className="relative">
                        <input type="url" name="registration_link" value={formData.registration_link} onChange={handleChange} placeholder="https://lu.ma/..." className="w-full bg-black/30 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-white focus:border-blue-500 outline-none" />
                        <LinkIcon className="absolute left-4 top-3.5 w-4 h-4 text-zinc-400" />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-6 pt-2">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input type="checkbox" name="transport_provided" checked={formData.transport_provided} onChange={handleChange} className="w-5 h-5 rounded border-gray-600 bg-gray-700 text-blue-500 focus:ring-blue-500" />
                      <span className="text-sm font-medium text-zinc-300 flex items-center gap-2"><Bus className="w-4 h-4 text-emerald-400"/> Transport Provided</span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input type="checkbox" name="requires_approval" checked={formData.requires_approval} onChange={handleChange} className="w-5 h-5 rounded border-gray-600 bg-gray-700 text-blue-500 focus:ring-blue-500" />
                      <span className="text-sm font-medium text-zinc-300 flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-amber-400"/> Requires Organizer Approval</span>
                    </label>
                  </div>
                </div>
              </div>


              {/* === TAB 3: REQS & PRIZES === */}
              <div className={`${activeTab === 'requirements' ? 'block slide-up' : 'hidden'}`}>
                <div className="space-y-6">
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-zinc-200 mb-1.5">Entry Fee / Pricing</label>
                      <input type="text" name="entry_fee" value={formData.entry_fee} onChange={handleChange} placeholder="e.g. Free, $15, Rs.500" className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-zinc-200 mb-1.5">Prize Pool / Rewards</label>
                      <input type="text" name="prize_pool" value={formData.prize_pool} onChange={handleChange} placeholder="e.g. $10,000 Total, Swag" className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none" />
                    </div>
                  </div>

                  <div className="p-5 rounded-2xl bg-zinc-800/50 border border-white/5 space-y-5">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input type="checkbox" name="requires_team" checked={formData.requires_team} onChange={handleChange} className="w-5 h-5 rounded border-gray-600 bg-gray-700 text-blue-500 focus:ring-blue-500" />
                      <span className="text-sm font-bold text-zinc-200 flex items-center gap-2"><Users className="w-4 h-4 text-purple-400"/> Requires a Team</span>
                    </label>
                    {formData.requires_team && (
                       <div className="animate-in fade-in zoom-in-95 duration-200">
                         <label className="block text-sm font-semibold text-zinc-200 mb-1.5">Max Team Size</label>
                         <input type="text" name="max_team_size" value={formData.max_team_size} onChange={handleChange} placeholder="e.g. 2-4 Members" className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none" />
                       </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-zinc-200 mb-1.5">Eligibility Criteria</label>
                      <textarea name="eligibility_criteria" value={formData.eligibility_criteria} onChange={handleChange} rows={3} placeholder="e.g. Only 3rd Year CS Students" className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none resize-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-zinc-200 mb-1.5">Selection Process</label>
                      <textarea name="selection_process" value={formData.selection_process} onChange={handleChange} rows={3} placeholder="e.g. First come serve, or Resume Screening" className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none resize-none" />
                    </div>
                  </div>
                </div>
              </div>


              {/* === TAB 4: PERKS & EXTRA === */}
              <div className={`${activeTab === 'perks' ? 'block slide-up' : 'hidden'}`}>
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                     <div>
                      <label className="block text-sm font-semibold text-zinc-200 mb-1.5">Food & Beverages</label>
                      <input type="text" name="food_provided" value={formData.food_provided} onChange={handleChange} placeholder="e.g. Free Lunch & Energy Drinks" className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-zinc-200 mb-1.5">General Perks & Swag</label>
                      <input type="text" name="perks" value={formData.perks} onChange={handleChange} placeholder="e.g. T-Shirts, Stickers" className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-zinc-200 mb-1.5">Speakers / Guests</label>
                      <input type="text" name="speakers" value={formData.speakers} onChange={handleChange} placeholder="e.g. Sam Altman" className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-zinc-200 mb-1.5">Social Links (Comma separated)</label>
                      <input type="text" name="social_links" value={formData.social_links} onChange={handleChange} placeholder="e.g. instagram.com/event, discord.gg/abc" className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-zinc-200 mb-1.5">Itinerary / Schedule</label>
                    <textarea name="itinerary" value={formData.itinerary} onChange={handleChange} rows={4} placeholder="e.g. 9AM: Opening, 10AM: Hacking starts..." className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none resize-y" />
                  </div>

                  <div className="pt-2">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input type="checkbox" name="certificates_provided" checked={formData.certificates_provided} onChange={handleChange} className="w-5 h-5 rounded border-gray-600 bg-gray-700 text-blue-500 focus:ring-blue-500" />
                      <span className="text-sm font-bold text-zinc-200 flex items-center gap-2"><Award className="w-4 h-4 text-yellow-400"/> Certificates Provided to Attendees</span>
                    </label>
                  </div>
                </div>
              </div>

            </form>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-white/10 bg-black/40 flex justify-between gap-3 shrink-0 rounded-b-3xl">
          <div className="hidden sm:block">
            <p className="text-xs text-zinc-500 font-medium tracking-wide">Fields marked with <span className="text-red-500">*</span> are essential.</p>
          </div>
          <div className="flex flex-col-reverse sm:flex-row gap-3 w-full sm:w-auto">
            <button type="button" onClick={onClose} className="px-6 py-3 rounded-xl font-bold text-zinc-300 hover:bg-white/10 transition-colors w-full sm:w-auto">
              Cancel
            </button>
            <button type="submit" form="create-event-form" disabled={loading || imageUploading} className="px-8 py-3 rounded-xl bg-linear-to-r from-blue-600 to-indigo-600 text-white font-bold hover:shadow-[0_0_20px_rgba(79,70,229,0.4)] hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 w-full sm:w-auto overflow-hidden relative group">
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
              {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <span className="relative z-10">Launch Event 🚀</span>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

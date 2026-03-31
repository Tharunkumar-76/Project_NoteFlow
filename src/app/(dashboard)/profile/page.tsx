'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Trophy, BookOpen, Activity, Calendar, ShieldCheck, 
  Lightbulb, MessageCircleQuestion, Sparkles, LogOut, 
  Github, Linkedin, Twitter, Globe, Edit3, X, Save, 
  CheckCircle2, AlertCircle, Share2, Flame, Users, Grid, List, PlaySquare, Compass,
  Heart, Award, Clock, Lock, Star, Zap, Medal, Target,
  GraduationCap, Briefcase, FlaskConical, BookMarked, Quote, Building2, Mic2, FileText, ExternalLink, Copy, ChevronRight, MapPin, Microscope, FileDigit, Brain, Code
} from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils';
import Link from 'next/link';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import PortfolioDocument from '@/components/profile/PortfolioDocument';

interface ProfileBadge {
  id: string;
  name: string;
  icon: string;
}

interface ProfileData {
  id: number;
  name: string;
  role: 'STUDENT' | 'TEACHER';
  department: string | null;
  section?: string | null;
  reputation_points: number;
  created_at: string;
  bio: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  twitter_url: string | null;
  website_url: string | null;
  avatar_url: string | null;
  skills: string | null;
  study_goal: string | null;
  office_hours: string | null;
  endorsements: number;
  current_streak: number;
  mentorship_status: 'AVAILABLE' | 'SEEKING' | 'NONE';

  // Teacher Fields
  scopus_id?: string | null;
  google_scholar_url?: string | null;
  publications?: string | null;
  research_interests?: string | null;
  ongoing_projects?: string | null;
  education_background?: string | null;
  awards_recognitions?: string | null;
  teaching_philosophy?: string | null;
  availability_status?: string | null;
  patents?: string | null;
  speaking_engagements?: string | null;
  professional_memberships?: string | null;
  consultancy_work?: string | null;
  subjects_taught_historically?: string | null;

  // Student Fields
  projects?: string | null;
  certifications?: string | null;
  achievements?: string | null;
  resume_url?: string | null;
  portfolio_url?: string | null;
  current_semester?: number | null;
  career_goals?: string | null;
  extracurriculars?: string | null;
  preferred_roles?: string | null;
  internship_experience?: string | null;
  competitions?: string | null;
  languages?: string | null;
  volunteer_work?: string | null;
  study_preferences?: string | null;
  
  enrollments: { id: number; course_code: string; name: string; section: string }[];
  recentActivity: { id: number; title: string; type: 'DOUBT' | 'IDEA' | 'NOTE' | 'VIDEO'; created_at: string }[];
  heatmapData: Record<string, number>;
  impact_metrics: {
    students_helped: number;
    total_resources: number;
    total_doubts: number;
    thanks_received: number;
  };
  badges: ProfileBadge[];
  showcase: { id: number; title: string; type: 'DOUBT' | 'IDEA' | 'NOTE' | 'VIDEO'; created_at: string }[];
  profileAnimationsEnabled?: boolean;
}

// Helper to render lucide icons from strings
const renderIcon = (iconName: string, className: string) => {
  const icons: any = { Trophy, MessageCircleQuestion, Share2, Sparkles };
  const Icon = icons[iconName] || Sparkles;
  return <Icon className={className} />;
};

export default function ProfilePage() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('OVERVIEW');
  const [rankData, setRankData] = useState<{ rank: number, percentile: number } | null>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const tabPanelRef = useRef<HTMLDivElement>(null);
  
  const [editForm, setEditForm] = useState({
    name: '', bio: '', github_url: '', linkedin_url: '', twitter_url: '', website_url: '', avatar_url: '',
    skills: '', study_goal: '', office_hours: '', mentorship_status: 'NONE' as any,
    scopus_id: '', google_scholar_url: '', publications: '', research_interests: '', ongoing_projects: '',
    education_background: '', awards_recognitions: '', teaching_philosophy: '', availability_status: '',
    patents: '', speaking_engagements: '', professional_memberships: '', consultancy_work: '', subjects_taught_historically: '',
    projects: '', certifications: '', achievements: '', resume_url: '', portfolio_url: '',
    current_semester: '', career_goals: '', extracurriculars: '', preferred_roles: '',
    internship_experience: '', competitions: '', languages: '', volunteer_work: '', study_preferences: ''
  });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const handleExportPortfolio = async () => {
    setIsExporting(true);
    try {
      const element = document.getElementById('portfolio-document');
      if (!element) return;
      
      const canvas = await html2canvas(element, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${profile?.name?.replace(/\s+/g, '_')}_Portfolio.pdf`);
    } catch (error) {
      console.error('Failed to export PDF', error);
      alert('Failed to generate PDF. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { alert('Please select an image file'); return; }
    if (file.size > 5 * 1024 * 1024) { alert('File must be less than 5MB'); return; }
    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch('/api/users/avatar', { method: 'POST', body: formData });
      const data = await res.json();
      if (res.ok && data.url) { setEditForm(prev => ({ ...prev, avatar_url: data.url })); }
      else { alert(data.error || 'Upload failed'); }
    } catch (err) { console.error('Failed to upload avatar', err); alert('Upload failed'); }
    finally { setIsUploading(false); }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters');
      return;
    }

    setIsSavingPassword(true);
    try {
      const res = await fetch('/api/users/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(passwordForm)
      });
      const data = await res.json();
      if (res.ok) {
        setPasswordSuccess('Password changed successfully');
        setTimeout(() => {
          setShowPasswordModal(false);
          setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
          setPasswordSuccess('');
        }, 2000);
      } else {
        setPasswordError(data.error || 'Failed to update password');
      }
    } catch (err) {
      setPasswordError('Something went wrong');
    } finally {
      setIsSavingPassword(false);
    }
  };
  
  const fetchProfile = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/users/profile');
      if (!res.ok) throw new Error(`Failed to load profile (Status: ${res.status})`);
      const data = await res.json();
      if (data.profile) {
        setProfile(data.profile);
        setEditForm({
          name: data.profile.name || '',
          bio: data.profile.bio || '',
          github_url: data.profile.github_url || '',
          linkedin_url: data.profile.linkedin_url || '',
          twitter_url: data.profile.twitter_url || '',
          website_url: data.profile.website_url || '',
          avatar_url: data.profile.avatar_url || '',
          skills: data.profile.skills || '',
          study_goal: data.profile.study_goal || '',
          office_hours: data.profile.office_hours || '',
          mentorship_status: data.profile.mentorship_status || 'NONE',
          scopus_id: data.profile.scopus_id || '',
          google_scholar_url: data.profile.google_scholar_url || '',
          publications: data.profile.publications || '',
          research_interests: data.profile.research_interests || '',
          ongoing_projects: data.profile.ongoing_projects || '',
          education_background: data.profile.education_background || '',
          awards_recognitions: data.profile.awards_recognitions || '',
          teaching_philosophy: data.profile.teaching_philosophy || '',
          availability_status: data.profile.availability_status || '',
          patents: data.profile.patents || '',
          speaking_engagements: data.profile.speaking_engagements || '',
          professional_memberships: data.profile.professional_memberships || '',
          consultancy_work: data.profile.consultancy_work || '',
          subjects_taught_historically: data.profile.subjects_taught_historically || '',
          projects: data.profile.projects || '',
          certifications: data.profile.certifications || '',
          achievements: data.profile.achievements || '',
          resume_url: data.profile.resume_url || '',
          portfolio_url: data.profile.portfolio_url || '',
          current_semester: data.profile.current_semester ? String(data.profile.current_semester) : '',
          career_goals: data.profile.career_goals || '',
          extracurriculars: data.profile.extracurriculars || '',
          preferred_roles: data.profile.preferred_roles || '',
          internship_experience: data.profile.internship_experience || '',
          competitions: data.profile.competitions || '',
          languages: data.profile.languages || '',
          volunteer_work: data.profile.volunteer_work || '',
          study_preferences: data.profile.study_preferences || '',
        });
      } else { throw new Error(data.error || 'Profile data missing'); }
    } catch (err: any) { setError(err.message || 'Something went wrong'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchProfile(); }, []);

  useEffect(() => {
    async function fetchRank() {
      try {
        const res = await fetch('/api/leaderboard?period=all&role=ALL');
        if (res.ok) {
          const data = await res.json();
          if (data.myRank) {
            setRankData({ rank: data.myRank.rank, percentile: data.myRank.percentile });
          }
        }
      } catch (e) { console.error("Failed to fetch rank", e); }
    }
    fetchRank();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch('/api/users/profile/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm)
      });
      if (res.ok) {
        await fetchProfile();
        setShowEditModal(false);
      }
    } catch (err) { console.error('Failed to update profile', err); }
    finally { setIsSaving(false); }
  };

  if (loading) {
    return (
      <div className="fade-in space-y-6 max-w-5xl mx-auto">
        <div className="glass-card p-8 h-64 flex flex-col md:flex-row items-center gap-6">
           <div className="w-32 h-32 rounded-2rem skeleton-pulse shrink-0" />
           <div className="space-y-4 flex-1 w-full">
              <div className="skeleton-pulse h-10 w-1/3 rounded-xl" />
              <div className="skeleton-pulse h-5 w-1/4 rounded-lg" />
              <div className="skeleton-pulse h-4 w-2/3 mt-6 rounded-lg" />
              <div className="skeleton-pulse h-4 w-1/2 rounded-lg" />
           </div>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="fade-in flex flex-col items-center justify-center py-20 text-center max-w-md mx-auto">
        <div className="w-20 h-20 rounded-3xl bg-red-500/10 text-red-500 flex items-center justify-center mb-6">
          <AlertCircle className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-bold text-(--fg) mb-3">Unable to load profile</h2>
        <p className="text-(--muted-fg) mb-8">{error}</p>
        <button onClick={() => fetchProfile()} className="px-8 py-3 bg-(--primary) text-white rounded-xl font-bold shadow-lg hover:opacity-90 transition-all btn-press">
          Try Again
        </button>
      </div>
    );
  }

  const socialLinks = [
    { icon: Github, url: profile.github_url, label: 'GitHub', color: 'hover:text-gray-900 dark:hover:text-white' },
    { icon: Linkedin, url: profile.linkedin_url, label: 'LinkedIn', color: 'hover:text-blue-600' },
    { icon: Twitter, url: profile.twitter_url, label: 'Twitter', color: 'hover:text-sky-500' },
    { icon: Globe, url: profile.website_url, label: 'Website', color: 'hover:text-emerald-500' },
  ].filter(link => link.url);

  const isPlaceholderBio = !profile.bio || profile.bio.toLowerCase().trim() === 'bio' || profile.bio.trim().length === 0;
  const isPlaceholderSkills = !profile.skills || profile.skills.toLowerCase().trim() === 'skills' || profile.skills.trim().length === 0;
  const skillsList = !isPlaceholderSkills ? profile.skills!.split(',').map((s: string) => s.trim()).filter(Boolean) : [];

  // Heatmap generation logic (last 90 days)
  const heatmapDays: { date: string; count: number }[] = [];
  const today = new Date();
  for (let i = 89; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const count = profile.heatmapData?.[dateStr] || 0;
    heatmapDays.push({ date: dateStr, count });
  }

  // Determine Premium Profile Animation Tier based on highest earned badge / reputation
  let premiumAnimationClass = '';
  let pageThemeClass = ''; // Added to control full page transformations

  if (profile.profileAnimationsEnabled) {
    const rep = profile.reputation_points || 0;
    
    // Calculate Avatar border rings
    if (rep >= 10000) premiumAnimationClass = 'badge-animate-god';
    else if (rep >= 5000) premiumAnimationClass = 'badge-animate-mythic';
    else if (rep >= 1000) premiumAnimationClass = 'badge-animate-legend';
    else if (rep >= 500) premiumAnimationClass = 'badge-animate-expert';
    else if (rep >= 150) premiumAnimationClass = 'badge-animate-star';

    // Calculate full-page ecosystems for top tiers
    if (rep >= 10000) pageThemeClass = 'page-theme-god';
    else if (rep >= 5000) pageThemeClass = 'page-theme-mythic';
  }

  return (
    <div className={`min-h-screen py-8 sm:py-12 ${pageThemeClass} transition-colors duration-1000 relative z-10`}>
      {/* Ultra-Wide Full Bleed Background Fix that breaks past max-w-7xl parent constraints */}
      {pageThemeClass && (
         <div className={`${pageThemeClass}-fixed-bg fixed inset-0 w-screen h-screen m-0 p-0 pointer-events-none transition-colors duration-1000 z-[-5]`}></div>
      )}
      
      {/* The Ultimate Banner */}
      <div className="fade-in space-y-6 sm:space-y-8 max-w-6xl mx-auto px-2 sm:px-0 md:px-4 pb-24 relative font-sans">

      
      {/* 🚀 1. NEXT-GEN PREMIUM HERO SECTION (Adaptive Theme) */}
      <div className="relative rounded-2xl sm:rounded-[2.5rem] overflow-hidden bg-(--card) border border-(--border-color) shadow-[0_8px_40px_rgba(0,0,0,0.06)] dark:shadow-[0_8px_40px_rgba(0,0,0,0.4)] mb-6 sm:mb-8">
        {/* Abstract Animated Background */}
        <div id="hero-animated-bg" className="absolute inset-0 z-0 opacity-80 dark:opacity-40">
           <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[70%] bg-blue-500/20 blur-[100px] rounded-full mix-blend-multiply dark:mix-blend-screen animate-pulse" style={{ animationDuration: '10s' }}></div>
           <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[70%] bg-purple-500/20 blur-[120px] rounded-full mix-blend-multiply dark:mix-blend-screen animate-pulse delay-1000" style={{ animationDuration: '7s' }}></div>
           <div className="absolute top-[20%] right-[20%] w-[30%] h-[40%] bg-emerald-500/20 blur-[90px] rounded-full mix-blend-multiply dark:mix-blend-screen animate-pulse delay-500" style={{ animationDuration: '8s' }}></div>
           {/* Subtle Grid Pattern overlay */}
           <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_center,var(--tw-gradient-stops))] from-(--fg) via-transparent to-transparent mix-blend-overlay"></div>
           <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080801a_1px,transparent_1px),linear-gradient(to_bottom,#8080801a_1px,transparent_1px)] bg-size-[24px_24px]"></div>
           <div className="absolute inset-0 bg-linear-to-t from-(--card) via-(--card)/90 to-transparent"></div>
        </div>

        {/* Top actions */}
        <div className="absolute top-4 right-4 sm:top-6 sm:right-6 flex gap-2 sm:gap-3 z-20 flex-wrap justify-end">
          {profile.role === 'STUDENT' && (
             <button onClick={handleExportPortfolio} disabled={isExporting} className="flex items-center gap-1 sm:gap-2 px-3 sm:px-5 py-2 sm:py-2.5 bg-blue-500/10 hover:bg-blue-500/20 transition-all duration-300 text-[13px] sm:text-sm font-bold rounded-xl sm:rounded-2xl border border-blue-500/20 text-blue-600 dark:text-blue-400 shadow-md backdrop-blur-xl hover:scale-105 active:scale-95 disabled:opacity-50">
               <FileText className="w-4 h-4" /> <span className="hidden sm:inline">{isExporting ? 'Generating...' : 'Export PDF Portfolio'}</span>
             </button>
          )}
          <button onClick={() => setShowPasswordModal(true)} className="flex items-center gap-1 sm:gap-2 px-3 sm:px-5 py-2 sm:py-2.5 bg-(--muted)/60 hover:bg-(--muted) transition-all duration-300 text-[13px] sm:text-sm font-medium rounded-xl sm:rounded-2xl border border-(--border-color) text-(--fg) shadow-md backdrop-blur-xl hover:scale-105 active:scale-95">
            <Lock className="w-4 h-4" /> <span className="hidden sm:inline">Change Password</span>
          </button>
          <button onClick={() => setShowEditModal(true)} className="flex items-center gap-1 sm:gap-2 px-3 sm:px-5 py-2 sm:py-2.5 bg-(--muted)/60 hover:bg-(--muted) transition-all duration-300 text-[13px] sm:text-sm font-medium rounded-xl sm:rounded-2xl border border-(--border-color) text-(--fg) shadow-md backdrop-blur-xl hover:scale-105 active:scale-95">
            <Edit3 className="w-4 h-4" /> <span className="hidden sm:inline">Edit Profile</span>
          </button>
          <button onClick={handleLogout} className="flex items-center gap-1 sm:gap-2 px-3 sm:px-5 py-2 sm:py-2.5 bg-red-500/10 hover:bg-red-500/20 transition-all duration-300 text-[13px] sm:text-sm font-medium rounded-xl sm:rounded-2xl border border-red-500/20 text-red-600 dark:text-red-400 shadow-md backdrop-blur-xl hover:scale-105 active:scale-95">
            <LogOut className="w-4 h-4" /> <span className="hidden sm:inline">Logout</span>
          </button>
        </div>

        <div className="relative z-10 px-4 sm:px-8 md:px-12 py-8 sm:py-12 md:py-16 flex flex-col lg:flex-row items-center lg:items-start gap-6 sm:gap-8 md:gap-10 w-full mt-14 sm:mt-6">
          {/* Avatar Area - Glowing Orb */}
          <div className={`relative shrink-0 group ${premiumAnimationClass} ${premiumAnimationClass ? 'premium-shadow' : ''}`} style={{ borderRadius: '2.8rem' }}>
            
            {/* Maximum Potential Holographic Aura Ecosystem */}
            {premiumAnimationClass && (
               <>
                  {/* Deep Cosmic Aura Breathing */}
                  <div className="ultimate-aura absolute -inset-[60px] sm:-inset-[80px] rounded-[5rem] opacity-70 z-0 pointer-events-none transition-all duration-[2s]"></div>
                  
                  {/* Outer Energy Shockwave Ring */}
                  <div className="shockwave-ring absolute -inset-6 rounded-[3.5rem] border-2 border-white/30 mix-blend-overlay z-0 pointer-events-none"></div>

                  {/* Deep glowing border shadow-track for depth */}
                  <div className="absolute inset-[-4px] sm:inset-[-6px] rounded-[2.8rem] bg-(--background)/80 backdrop-blur-3xl z-0 shadow-2xl border border-white/10"></div>

                  {/* Border masking container - The "Core Scanner" */}
                  <div className="absolute inset-[-8px] sm:inset-[-12px] z-0 overflow-hidden pointer-events-none isolate rounded-[3rem]" style={{ transform: 'translateZ(0)', boxShadow: 'inset 0 0 30px rgba(0,0,0,0.8)' }}>
                     
                     {/* Layer 1 - Sharp Metallic Blade Spinner (Multi-stop Conic) */}
                     <div className="absolute top-1/2 left-1/2 w-[300%] h-[300%] ultimate-blade layer-1 opacity-100 mix-blend-normal"></div>
                     
                     {/* Layer 2 - Plasma Core Reverse Spinner */}
                     <div className="absolute top-1/2 left-1/2 w-[300%] h-[300%] ultimate-plasma layer-2 opacity-90 mix-blend-color-dodge"></div>
                     
                     {/* Holographic Scanline sweeping vertically over the border block */}
                     <div className="scanline absolute top-0 left-0"></div>

                     {/* Inner Tech Geometry Ring (Dashed, Fast Reverse) */}
                     <div className="absolute inset-2 sm:inset-3 rounded-[2.8rem] border-[3px] border-white/40 border-dashed animate-[border-spin-centered_10s_linear_infinite_reverse]"></div>
                     
                     {/* Inner Tech Geometry Ring (Dotted, Slow Forward) */}
                     <div className="absolute inset-4 sm:inset-5 rounded-[2.5rem] border-2 border-white/60 border-dotted animate-[border-spin-centered_6s_linear_infinite]"></div>
                  </div>

                  {/* Advanced Multi-directional Floating Particles with glowing tails */}
                  <div className="absolute inset-[-30px] z-30 pointer-events-none overflow-visible">
                     {[...Array(20)].map((_, i) => (
                        <div key={i} className="ultimate-particle" style={{ 
                           left: `${Math.random() * 100}%`, 
                           top: `${20 + Math.random() * 80}%`, 
                           animationDelay: `${Math.random() * 3}s`,
                           animationDuration: `${2 + Math.random() * 3}s`
                        }}></div>
                     ))}
                  </div>
               </>
            )}
            
            {/* Avatar Actual Image Container - 3D Hover & Glass effects */}
            <div className={`relative w-28 h-28 sm:w-44 sm:h-44 rounded-4xl sm:rounded-[2.5rem] flex items-center justify-center overflow-hidden z-10 box-border transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)]
                  ${premiumAnimationClass ? 'bg-black/20 border-4 border-white/20 backdrop-blur-xl shadow-2xl group-hover:scale-105 group-hover:-translate-y-2 group-hover:rotate-x-12 group-hover:-rotate-y-12' : 'bg-white dark:bg-zinc-900 border-4 border-white dark:border-zinc-800 shadow-2xl group-hover:scale-105'}
               `}
               style={premiumAnimationClass ? { transformStyle: 'preserve-3d', perspective: '1000px' } : {}}
            >
               {/* Inner glow & 3D Lighting Sheen on hover */}
               <div className="absolute inset-0 bg-linear-to-b from-(--primary)/10 to-transparent mix-blend-overlay pointer-events-none z-20"></div>
               {premiumAnimationClass && (
                  <div className="absolute inset-[-150%] bg-linear-to-tr from-transparent via-white/30 to-transparent mix-blend-overlay pointer-events-none z-30 opacity-0 group-hover:opacity-100 group-hover:translate-x-[60%] transition-all duration-[1.2s] ease-out" style={{ transform: 'translateZ(50px)' }}></div>
               )}
               
               {profile.avatar_url ? (
                  <img src={profile.avatar_url} alt={`${profile.name} avatar`} className="w-full h-full object-cover relative z-10 group-hover:scale-110 transition-transform duration-700 ease-out" />
               ) : (
                  <span className="relative z-10 font-sans font-black text-5xl sm:text-7xl tracking-tighter text-(--primary) drop-shadow-md group-hover:scale-110 transition-transform duration-700 ease-out">{profile.name.charAt(0).toUpperCase()}</span>
               )}
            </div>
            
            {/* Status Floating Badge */}
            {profile.mentorship_status === 'AVAILABLE' && (
              <div className="absolute bottom-[-10px] right-[-10px] bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 p-3.5 rounded-full border border-emerald-200 dark:border-emerald-800 shadow-xl backdrop-blur-md z-20 animate-bounce" style={{ animationDuration: '3s' }} title="Open to Mentoring">
                <Compass className="w-7 h-7" />
              </div>
            )}
            {profile.mentorship_status === 'SEEKING' && (
              <div className="absolute bottom-[-10px] right-[-10px] bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400 p-3.5 rounded-full border border-amber-200 dark:border-amber-800 shadow-xl backdrop-blur-md z-20 animate-bounce" style={{ animationDuration: '3s' }} title="Seeking Mentorship">
                <Lightbulb className="w-7 h-7" />
              </div>
            )}
          </div>
          
          {/* Main Info */}
          <div className="flex-1 text-center lg:text-left w-full relative z-10 space-y-6 lg:mt-2">
              
              <div className="flex flex-col lg:flex-row lg:items-center gap-3 sm:gap-4">
                <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-(--fg) tracking-tight drop-shadow-sm filter">
                  {profile.name}
                </h1>
                <div className="flex justify-center lg:justify-start">
                  <div className={`px-4 py-1.5 text-xs font-bold tracking-widest uppercase rounded-full flex items-center gap-2 shadow-sm backdrop-blur-md border ${profile.role === 'TEACHER' ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-500/20' : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20'}`}>
                    {profile.role === 'TEACHER' ? <ShieldCheck className="w-4 h-4" /> : <BookOpen className="w-4 h-4" />}
                    {profile.role}
                  </div>
                </div>
              </div>
              
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 mt-2">
                <div className="flex items-center gap-2 text-[15px] font-semibold text-(--muted-fg) bg-(--muted)/40 px-4 py-2 rounded-xl border border-(--border-color) backdrop-blur-sm transition-all hover:bg-(--muted)/60 cursor-default">
                  <BookOpen className="w-4 h-4 text-blue-500" /> {profile.department || 'General'}
                </div>
                {profile.section && (
                  <div className="flex items-center gap-2 text-[15px] font-semibold text-(--muted-fg) bg-(--muted)/40 px-4 py-2 rounded-xl border border-(--border-color) backdrop-blur-sm transition-all hover:bg-(--muted)/60 cursor-default">
                    <Users className="w-4 h-4 text-purple-500" /> Section {profile.section}
                  </div>
                )}
                <div className="flex items-center gap-2 text-[15px] font-semibold text-(--muted-fg) bg-(--muted)/40 px-4 py-2 rounded-xl border border-(--border-color) backdrop-blur-sm transition-all hover:bg-(--muted)/60 cursor-default">
                  <Calendar className="w-4 h-4 text-emerald-500" /> Joined {new Date(profile.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                </div>
              </div>

              {profile.study_goal && (
                <div className="inline-flex items-center justify-center lg:justify-start gap-3 text-sm font-bold text-amber-700 dark:text-amber-400 bg-linear-to-r from-amber-100 to-orange-50 dark:from-amber-500/10 dark:to-orange-500/5 hover:from-amber-200 hover:to-orange-100 dark:hover:from-amber-500/20 dark:hover:to-orange-500/10 px-5 py-2.5 rounded-xl border border-amber-200 dark:border-amber-500/20 shadow-sm backdrop-blur-md mt-2 w-fit mx-auto lg:mx-0 transition-all cursor-default">
                  <Flame className="w-5 h-5 text-amber-500 animate-pulse" /> 
                  <span className="tracking-wide">Goal: {profile.study_goal}</span>
                </div>
              )}

              {!isPlaceholderBio ? (
                  <p className="text-(--muted-fg) max-w-2xl text-[16px] leading-relaxed font-medium mx-auto lg:mx-0 mt-4 border-l-4 border-(--primary)/30 pl-4 py-0.5">
                    {profile.bio}
                  </p>
              ) : (
                  <p className="text-(--muted-fg)/40 italic max-w-2xl text-[15px] leading-relaxed font-medium mx-auto lg:mx-0 mt-4 border-l-4 border-(--border-color) pl-4 py-0.5">
                    Add your bio...
                  </p>
              )}

              <div className="flex flex-col sm:flex-row items-center justify-between w-full gap-6 pt-6 mt-8 border-t border-(--border-color)/80">
                {skillsList.length > 0 ? (
                  <div className="flex flex-wrap justify-center lg:justify-start gap-2.5">
                    {skillsList.map((skill: string, idx: number) => (
                      <span key={idx} className="px-4 py-1.5 bg-(--background) text-(--fg) border border-(--border-color) shadow-sm rounded-lg text-[13px] font-bold tracking-wide transition-all cursor-default hover:border-(--primary)/50">
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-wrap justify-center lg:justify-start gap-2.5">
                    <span className="px-4 py-1.5 bg-(--muted)/30 text-(--muted-fg)/40 italic border border-dashed border-(--border-color) rounded-lg text-[13px] font-medium">
                      Add your skills...
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap justify-center lg:justify-end gap-3 sm:ms-auto">
                  {socialLinks.map((link, i) => (
                      <a key={i} href={link.url?.startsWith('http') ? link.url : `https://${link.url}`} target="_blank" rel="noopener noreferrer"
                        className={`p-3 rounded-xl bg-(--background) border border-(--border-color) text-(--muted-fg) hover:bg-(--primary) hover:text-white hover:-translate-y-1 shadow-sm hover:shadow-md transition-all duration-300`}
                        title={link.label}>
                        <link.icon className="w-5 h-5" />
                      </a>
                  ))}
                </div>
              </div>

          </div>
        </div>
      </div>

      {/* 📊 2. SUPERCHARGED IMPACT METRICS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6 px-2 sm:px-0 md:px-4">
        {[
          { icon: Trophy, label: "Reputation", value: profile.reputation_points, color: "text-amber-500 bg-amber-500/10" },
          { icon: Heart, label: "Thanks Received", value: profile.impact_metrics?.thanks_received || 0, color: "text-pink-500 bg-pink-500/10" },
          { icon: BookOpen, label: "Resources Shared", value: profile.impact_metrics?.total_resources || 0, color: "text-(--primary) bg-(--primary)/10" },
          profile.role === 'TEACHER' 
            ? { icon: Users, label: "Students Helped", value: profile.impact_metrics?.students_helped || 0, color: "text-emerald-500 bg-emerald-500/10" }
            : { icon: Calendar, label: "Study Streak", value: `${profile.current_streak} Days`, color: "text-emerald-500 bg-emerald-500/10" },
        ].map((stat, idx) => (
          <div key={idx} className="glass-card relative p-4 sm:p-5 md:p-7 transition-all hover:-translate-y-1 hover:border-(--primary)/50 group">
             
             <div className="flex justify-between items-start mb-3 sm:mb-4 md:mb-6 relative z-10">
                <div className={`p-3 rounded-full ${stat.color} transition-transform duration-300 group-hover:scale-110 shadow-sm`}>
                  <stat.icon className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
             </div>
             <div className="relative z-10">
                <div className="text-2xl sm:text-3xl md:text-[2.5rem] font-bold mb-1.5 tracking-tight text-(--fg) leading-none">{stat.value}</div>
                <div className="text-[10px] sm:text-xs font-bold text-(--muted-fg) uppercase tracking-wide">{stat.label}</div>
             </div>
          </div>
        ))}
      </div>



      {/* Skip-to-content for accessibility */}
      <a href="#profile-tab-content" className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-100 focus:px-4 focus:py-2 focus:bg-(--primary) focus:text-white focus:rounded-xl focus:text-sm focus:font-bold">
        Skip to profile content
      </a>

      <div className="flex flex-col gap-8">
        
        {/* 📑 4. ROLE-ADAPTIVE PREMIUM TABS */}
        {(() => {
          const STUDENT_TABS = [
            { id: 'OVERVIEW', icon: Activity, label: 'Overview', emoji: '📊' },
            { id: 'BADGES', icon: Award, label: 'Badges', emoji: '🏆' },
            { id: 'LEADERBOARD', icon: Trophy, label: 'Leaderboard', emoji: '🏆' },
            { id: 'ACTIVITY', icon: Activity, label: 'Recent Activity', emoji: '⚡' },
            { id: 'ACADEMIC_JOURNEY', icon: GraduationCap, label: 'Academic Journey', emoji: '🎓' },
            { id: 'CAREER_PROJECTS', icon: Briefcase, label: 'Career & Projects', emoji: '🚀' },
            { id: 'RESOURCES', icon: BookOpen, label: 'Enrolled', emoji: '📚' },
          ];
          const TEACHER_TABS = [
            { id: 'OVERVIEW', icon: Activity, label: 'Overview', emoji: '📊' },
            { id: 'BADGES', icon: Award, label: 'Badges', emoji: '🏆' },
            { id: 'LEADERBOARD', icon: Trophy, label: 'Leaderboard', emoji: '🏆' },
            { id: 'ACTIVITY', icon: Activity, label: 'Recent Activity', emoji: '⚡' },
            { id: 'RESEARCH_PUBS', icon: FlaskConical, label: 'Research & Pubs', emoji: '🔬' },
            { id: 'TEACHING_PORTFOLIO', icon: BookMarked, label: 'Teaching Portfolio', emoji: '📖' },
            { id: 'RESOURCES', icon: BookOpen, label: 'Subjects Taught', emoji: '🏫' },
          ];
          const tabs = profile.role === 'TEACHER' ? TEACHER_TABS : STUDENT_TABS;

          const handleTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
            const currentIdx = tabs.findIndex(t => t.id === activeTab);
            let newIdx = currentIdx;
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
              e.preventDefault();
              newIdx = (currentIdx + 1) % tabs.length;
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
              e.preventDefault();
              newIdx = (currentIdx - 1 + tabs.length) % tabs.length;
            } else if (e.key === 'Home') {
              e.preventDefault();
              newIdx = 0;
            } else if (e.key === 'End') {
              e.preventDefault();
              newIdx = tabs.length - 1;
            }
            if (newIdx !== currentIdx) {
              setActiveTab(tabs[newIdx].id);
              const tabEl = tabsRef.current?.querySelector(`[data-tab-id="${tabs[newIdx].id}"]`) as HTMLElement;
              tabEl?.focus();
            }
          };

          return (
        <div className="w-full space-y-6">
          
          {/* Tabs Navigation */}
          <nav aria-label="Profile sections">
          <div
            ref={tabsRef}
            role="tablist"
            aria-label={`${profile.role === 'TEACHER' ? 'Teacher' : 'Student'} profile tabs`}
            onKeyDown={handleTabKeyDown}
            className="flex w-full bg-(--muted)/30 p-1.5 rounded-2xl border border-(--border-color) relative shadow-sm overflow-x-auto scrollbar-hide"
          >
            {tabs.map((tab, idx) => (
              <button
                key={tab.id}
                data-tab-id={tab.id}
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={activeTab === tab.id}
                aria-controls={`tabpanel-${tab.id}`}
                tabIndex={activeTab === tab.id ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 sm:py-2.5 sm:px-4 text-xs sm:text-sm font-medium rounded-xl transition-all duration-300 relative min-w-max focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--primary) focus-visible:ring-offset-1
                  ${activeTab === tab.id 
                    ? 'bg-(--bg) text-(--fg) shadow-sm border border-(--border-color)' 
                    : 'text-(--muted-fg) hover:text-(--fg) hover:bg-(--muted)/50'}
                `}
              >
                <span className="text-base hidden sm:inline" aria-hidden="true">{tab.emoji}</span>
                <tab.icon className="w-4 h-4 sm:hidden opacity-70" aria-hidden="true" />
                <span>{tab.label}</span>
                {activeTab === tab.id && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-(--primary) rounded-full tab-indicator" />
                )}
              </button>
            ))}
          </div>
          </nav>

        {/* --- TAB CONTENT --- */}
        <div className="animate-in slide-in-from-bottom-4 duration-500">
          
          {/* TAB: OVERVIEW */}
          {activeTab === 'OVERVIEW' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Heatmap (2 cols) */}
              <div className="lg:col-span-2 space-y-6">
                <div className="glass-card p-6 sm:p-8">
                  <div className="flex items-center justify-between mb-8">
                    <h2 className="text-lg font-bold flex items-center gap-2 text-(--fg) tracking-tight">
                       <Activity className="w-5 h-5 text-emerald-500" /> Consistency Heatmap
                    </h2>
                    <span className="text-xs font-semibold text-(--muted-fg) uppercase tracking-wider bg-(--muted)/50 px-3 py-1 rounded-full border border-(--border-color)">Last 90 Days</span>
                  </div>
                  
                  <div className="flex flex-wrap gap-1.5 justify-start">
                    {heatmapDays.map((day, i) => {
                       let colorClass = 'bg-(--muted)/30 border border-(--border-color)'; // 0
                       if (day.count === 1) colorClass = 'bg-emerald-100 border-emerald-200 dark:bg-emerald-900/40 dark:border-emerald-800/50';
                       if (day.count > 1 && day.count <= 3) colorClass = 'bg-emerald-300 border-emerald-400 dark:bg-emerald-700/60 dark:border-emerald-600';
                       if (day.count > 3) colorClass = 'bg-emerald-500 border-emerald-600 dark:bg-emerald-500 dark:border-emerald-400';
                       
                       return (
                         <div 
                           key={i} 
                           className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-[4px] transition-transform hover:scale-125 cursor-help ${colorClass}`}
                           title={`${day.count} contributions on ${day.date}`}
                         />
                       );
                    })}
                  </div>
                  <div className="mt-6 flex items-center justify-end gap-2 text-[11px] font-semibold text-(--muted-fg) uppercase tracking-widest">
                     <span>Less</span>
                     <div className="w-3.5 h-3.5 rounded-[4px] bg-(--muted)/30 border border-(--border-color)"></div>
                     <div className="w-3.5 h-3.5 rounded-[4px] bg-emerald-100 border-emerald-200 dark:bg-emerald-900/40 dark:border-emerald-800/50"></div>
                     <div className="w-3.5 h-3.5 rounded-[4px] bg-emerald-300 border-emerald-400 dark:bg-emerald-700/60 dark:border-emerald-600"></div>
                     <div className="w-3.5 h-3.5 rounded-[4px] bg-emerald-500 border-emerald-600 dark:bg-emerald-500 dark:border-emerald-400"></div>
                     <span>More</span>
                  </div>
                </div>

                {/* PINNED SHOWCASE */}
                {profile.showcase?.length > 0 && (
                  <div>
                    <h3 className="text-lg font-bold flex items-center gap-2 mb-4 px-1 text-(--fg) tracking-tight">
                      <Sparkles className="w-5 h-5 text-amber-500" /> Pinned Showcase
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      {profile.showcase.map((item, idx) => (
                        <div key={`${item.type}-${item.id}-${idx}`} className="glass-card p-5 hover:border-(--primary)/50 transition-all hover:shadow-md hover:-translate-y-1 cursor-pointer group flex flex-col items-start text-left shrink-0">
                          <div className={`text-[10px] font-bold uppercase tracking-widest inline-block px-2.5 py-1 rounded-md mb-3 ${
                              item.type === 'IDEA' ? 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-500/10' : 
                              item.type === 'DOUBT' ? 'text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-500/10' :
                              'text-sky-600 bg-sky-50 dark:text-sky-400 dark:bg-sky-500/10'
                          }`}>
                            {item.type}
                          </div>
                          <h4 className="font-semibold text-[15px] line-clamp-2 text-(--fg) group-hover:text-(--primary) transition-colors">{item.title}</h4>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Sidebar (1 col) */}
              <div className="space-y-6">
                 {profile.role === 'TEACHER' && profile.office_hours && (
                   <div className="glass-card bg-(--primary)/5 p-6 border border-(--primary)/20 rounded-2xl">
                     <h3 className="text-xs font-bold uppercase tracking-widest text-(--primary) mb-3 flex items-center gap-2">
                       <Calendar className="w-4 h-4" /> Office Hours
                     </h3>
                     <p className="font-semibold text-(--fg) text-lg mb-1">{profile.office_hours}</p>
                     <p className="text-xs font-medium text-(--muted-fg)">Available for student doubts.</p>
                   </div>
                 )}

                  <div className="glass-card p-6">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-(--muted-fg) mb-5">Focus Areas</h3>
                    {skillsList.length > 0 ? (
                       <ul className="space-y-4">
                         {skillsList.map((skill: string, i: number) => (
                           <li key={i} className="flex items-center gap-3">
                             <div className="w-1.5 h-1.5 rounded-full bg-(--primary)" />
                             <span className="font-medium text-[15px] text-(--fg)">{skill}</span>
                           </li>
                         ))}
                       </ul>
                    ) : (
                      <p className="text-sm text-(--muted-fg) font-medium italic p-4 text-center">No focus areas defined yet.</p>
                    )}
                 </div>

                 {/* Teacher Specific Overview */}
                 {profile.role === 'TEACHER' && (
                     <div className="glass-card p-6 border-t-4 border-indigo-500/50 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl transition-transform group-hover:scale-150 duration-700"></div>
                        <h3 className="text-xs font-bold uppercase tracking-widest text-indigo-500 mb-5 flex items-center gap-2 relative z-10">
                           <FlaskConical className="w-4 h-4" /> Research & Impact
                        </h3>
                        <div className="space-y-6 relative z-10">
                           <div className="flex items-center gap-4 p-4 bg-(--background)/50 rounded-xl border border-(--border-color)">
                             <div className="w-12 h-12 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-500 shrink-0">
                               <FileText className="w-6 h-6" />
                             </div>
                             <div>
                               <div className="text-2xl font-black text-(--fg)">
                                 {profile.publications ? profile.publications.split('\n').filter(Boolean).length : 0}
                               </div>
                               <div className="text-[11px] font-bold text-(--muted-fg) uppercase tracking-wider">Publications</div>
                             </div>
                           </div>

                           {profile.research_interests && (
                              <div>
                                 <span className="text-xs font-bold text-(--muted-fg) uppercase tracking-wider block mb-3">Research Focus</span>
                                 <div className="flex flex-wrap gap-2 research-tag-cloud">
                                   {profile.research_interests.split(',').map((interest, i) => (
                                     <span key={i} className="px-3 py-1.5 text-[13px] font-medium rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/20 hover:scale-105 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 transition-all cursor-default shadow-sm">
                                       {interest.trim()}
                                     </span>
                                   ))}
                                 </div>
                              </div>
                           )}

                           {(profile.scopus_id || profile.google_scholar_url) && (
                              <div className="pt-2 flex flex-col gap-3 border-t border-(--border-color)/50 mt-2">
                                 {profile.scopus_id && (
                                    <div className="flex items-center justify-between p-3 rounded-xl bg-(--muted)/30 border border-(--border-color) hover:border-indigo-500/30 transition-colors">
                                       <div className="flex items-center gap-3">
                                         <div className="w-8 h-8 rounded-lg bg-orange-500/10 flex items-center justify-center text-orange-600 font-bold text-xs">SC</div>
                                         <div className="flex flex-col">
                                           <span className="text-[10px] font-bold text-(--muted-fg) uppercase tracking-wider">Scopus ID</span>
                                           <span className="text-sm font-semibold text-(--fg)">{profile.scopus_id}</span>
                                         </div>
                                       </div>
                                       <button className="p-2 text-(--muted-fg) hover:text-(--fg) hover:bg-(--muted) rounded-lg transition-colors" title="Copy ID" onClick={(e) => { e.preventDefault(); navigator.clipboard.writeText(profile.scopus_id!); }}>
                                         <Copy className="w-4 h-4" />
                                       </button>
                                    </div>
                                 )}
                                 {profile.google_scholar_url && (
                                    <a href={profile.google_scholar_url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-3 rounded-xl bg-(--muted)/30 border border-(--border-color) hover:border-blue-500/30 hover:bg-blue-500/5 transition-all group">
                                       <div className="flex items-center gap-3">
                                         <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-600 font-bold text-xs">GS</div>
                                         <div className="flex flex-col">
                                           <span className="text-[10px] font-bold text-(--muted-fg) uppercase tracking-wider">Scholar Profile</span>
                                           <span className="text-sm font-semibold text-(--fg) group-hover:text-blue-500 transition-colors">View Citations</span>
                                         </div>
                                       </div>
                                       <ExternalLink className="w-4 h-4 text-(--muted-fg) group-hover:text-blue-500 transition-colors" />
                                    </a>
                                 )}
                              </div>
                           )}
                        </div>
                     </div>
                 )}

                 {/* Student Specific Overview */}
                 {profile.role === 'STUDENT' && (
                     <div className="glass-card p-6 border-t-4 border-emerald-500/50 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl transition-transform group-hover:scale-150 duration-700"></div>
                        <h3 className="text-xs font-bold uppercase tracking-widest text-emerald-500 mb-6 flex items-center gap-2 relative z-10">
                           <Target className="w-4 h-4" /> Academic Snapshot
                        </h3>
                        
                        <div className="space-y-8 relative z-10">
                           {/* Semester Progress Ring & Tracker */}
                           {profile.current_semester && (
                              <div className="flex flex-col items-center gap-4">
                                <div className="relative w-24 h-24 flex items-center justify-center">
                                  <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 100 100">
                                    <circle cx="50" cy="50" r="45" fill="none" className="stroke-(--muted) stroke-[8px]" />
                                    <circle cx="50" cy="50" r="45" fill="none" className="stroke-emerald-500 stroke-[8px] transition-all duration-1000 ease-out" 
                                      strokeDasharray={`${(profile.current_semester / 8) * 283} 283`} strokeLinecap="round" />
                                  </svg>
                                  <div className="flex flex-col items-center justify-center bg-(--card) w-[74px] h-[74px] rounded-full shadow-inner z-10 border border-(--border-color)">
                                    <span className="text-2xl font-black text-emerald-500 leading-none">{profile.current_semester}</span>
                                    <span className="text-[9px] font-bold text-(--muted-fg) uppercase tracking-widest mt-0.5">Sem</span>
                                  </div>
                                </div>
                                
                                <div className="w-full mt-2">
                                  <div className="flex justify-between text-[10px] font-bold text-(--muted-fg) mb-2 px-1">
                                    <span>START</span>
                                    <span className="text-emerald-500">{(profile.current_semester / 8) * 100}% B.Tech</span>
                                    <span>GRAD</span>
                                  </div>
                               </div>
                            </div>
                            )}
                         </div>
                      </div>
                  )}
              </div>
            </div>
          )}

          {/* TAB: BADGES */}
          {activeTab === 'BADGES' && (() => {

              const commonBadges: any[] = [
                { name: 'First Post', icon: MessageCircleQuestion, bgColor: 'bg-amber-100 dark:bg-amber-500/20', iconColor: 'text-amber-600 dark:text-amber-400', glowBg: 'bg-amber-500/30', shadowColor: 'hover:shadow-amber-200/30 dark:hover:shadow-amber-500/10', borderColor: 'border-amber-400', mult: (profile.impact_metrics?.total_doubts || 0) >= 1 ? 1 : 0, lockedReq: 'Post your first doubt or idea' },
                { name: 'Helper', icon: Heart, bgColor: 'bg-pink-100 dark:bg-pink-500/20', iconColor: 'text-pink-600 dark:text-pink-400', glowBg: 'bg-pink-500/30', shadowColor: 'hover:shadow-pink-200/30 dark:hover:shadow-pink-500/10', borderColor: 'border-pink-400', mult: Math.floor((profile.impact_metrics?.thanks_received || 0) / 5), lockedReq: 'Receive 5 thanks from others' },
                { name: 'Streak Master', icon: Flame, bgColor: 'bg-orange-100 dark:bg-orange-500/20', iconColor: 'text-orange-600 dark:text-orange-400', glowBg: 'bg-orange-500/30', shadowColor: 'hover:shadow-orange-200/30 dark:hover:shadow-orange-500/10', borderColor: 'border-orange-400', mult: Math.floor((profile.current_streak || 0) / 7), lockedReq: 'Maintain a 7-day streak' },
                { name: 'Centurion', icon: Trophy, bgColor: 'bg-yellow-100 dark:bg-yellow-500/20', iconColor: 'text-yellow-600 dark:text-yellow-400', glowBg: 'bg-yellow-500/30', shadowColor: 'hover:shadow-yellow-200/30 dark:hover:shadow-yellow-500/10', borderColor: 'border-yellow-400', mult: Math.floor((profile.reputation_points || 0) / 100), lockedReq: 'Reach 100 reputation points' },
                { name: 'Legend', icon: Star, bgColor: 'bg-purple-100 dark:bg-purple-500/20', iconColor: 'text-purple-600 dark:text-purple-400', glowBg: 'bg-purple-500/30', shadowColor: 'hover:shadow-purple-200/30 dark:hover:shadow-purple-500/10', borderColor: 'border-purple-400', mult: Math.floor((profile.reputation_points || 0) / 1000), lockedReq: 'Reach 1000 reputation points' },
                { name: 'Networker', icon: Share2, bgColor: 'bg-indigo-100 dark:bg-indigo-500/20', iconColor: 'text-indigo-600 dark:text-indigo-400', glowBg: 'bg-indigo-500/30', shadowColor: 'hover:shadow-indigo-200/30 dark:hover:shadow-indigo-500/10', borderColor: 'border-indigo-400', mult: Math.floor(socialLinks.length / 3), lockedReq: 'Add 3+ social links' },
                { name: 'Early Adopter', icon: Clock, bgColor: 'bg-rose-100 dark:bg-rose-500/20', iconColor: 'text-rose-600 dark:text-rose-400', glowBg: 'bg-rose-500/30', shadowColor: 'hover:shadow-rose-200/30 dark:hover:shadow-rose-500/10', borderColor: 'border-rose-400', mult: profile.created_at ? Math.floor(((new Date().getTime() - new Date(profile.created_at).getTime()) / (1000 * 3600 * 24)) / 180) : 0, lockedReq: 'Be active for 6 months' },
                { name: 'Consistent', icon: Calendar, bgColor: 'bg-emerald-100 dark:bg-emerald-500/20', iconColor: 'text-emerald-600 dark:text-emerald-400', glowBg: 'bg-emerald-500/30', shadowColor: 'hover:shadow-emerald-200/30 dark:hover:shadow-emerald-500/10', borderColor: 'border-emerald-400', mult: Math.floor(Object.values(profile.heatmapData || {}).filter(count => (count as number) > 0).length / 30), lockedReq: '30 active days in heatmap' },
              ];

              const studentBadges: any[] = [
                { name: 'Scholar', icon: BookOpen, bgColor: 'bg-sky-100 dark:bg-sky-500/20', iconColor: 'text-sky-600 dark:text-sky-400', glowBg: 'bg-sky-500/30', shadowColor: 'hover:shadow-sky-200/30 dark:hover:shadow-sky-500/10', borderColor: 'border-sky-400', mult: Math.floor((profile.impact_metrics?.total_resources || 0) / 3), lockedReq: 'Share 3 notes or resources' },
                { name: 'Builder', icon: Code, bgColor: 'bg-fuchsia-100 dark:bg-fuchsia-500/20', iconColor: 'text-fuchsia-600 dark:text-fuchsia-400', glowBg: 'bg-fuchsia-500/30', shadowColor: 'hover:shadow-fuchsia-200/30 dark:hover:shadow-fuchsia-500/10', borderColor: 'border-fuchsia-400', mult: profile.projects ? profile.projects.split('\n\n').filter(Boolean).length : 0, lockedReq: 'Add at least one project' },
                { name: 'Achiever', icon: Medal, bgColor: 'bg-lime-100 dark:bg-lime-500/20', iconColor: 'text-lime-600 dark:text-lime-400', glowBg: 'bg-lime-500/30', shadowColor: 'hover:shadow-lime-200/30 dark:hover:shadow-lime-500/10', borderColor: 'border-lime-400', mult: profile.certifications ? profile.certifications.split('\n').filter(Boolean).length : 0, lockedReq: 'Add a certification' },
                { name: 'Polyglot', icon: Globe, bgColor: 'bg-blue-100 dark:bg-blue-500/20', iconColor: 'text-blue-600 dark:text-blue-400', glowBg: 'bg-blue-500/30', shadowColor: 'hover:shadow-blue-200/30 dark:hover:shadow-blue-500/10', borderColor: 'border-blue-400', mult: profile.languages ? Math.floor(profile.languages.split(',').filter(Boolean).length / 3) : 0, lockedReq: 'Add 3+ languages' },
                { name: 'Club Member', icon: Users, bgColor: 'bg-indigo-100 dark:bg-indigo-500/20', iconColor: 'text-indigo-600 dark:text-indigo-400', glowBg: 'bg-indigo-500/30', shadowColor: 'hover:shadow-indigo-200/30 dark:hover:shadow-indigo-500/10', borderColor: 'border-indigo-400', mult: profile.extracurriculars ? profile.extracurriculars.split('\n').filter(Boolean).length : 0, lockedReq: 'Add extracurriculars' },
              ];

              const teacherBadges: any[] = [
                { name: 'Educator', icon: BookOpen, bgColor: 'bg-sky-100 dark:bg-sky-500/20', iconColor: 'text-sky-600 dark:text-sky-400', glowBg: 'bg-sky-500/30', shadowColor: 'hover:shadow-sky-200/30 dark:hover:shadow-sky-500/10', borderColor: 'border-sky-400', mult: Math.floor((profile.impact_metrics?.total_resources || 0) / 10), lockedReq: 'Share 10 learning resources' },
                { name: 'Mentor', icon: Users, bgColor: 'bg-teal-100 dark:bg-teal-500/20', iconColor: 'text-teal-600 dark:text-teal-400', glowBg: 'bg-teal-500/30', shadowColor: 'hover:shadow-teal-200/30 dark:hover:shadow-teal-500/10', borderColor: 'border-teal-400', mult: profile.mentorship_status === 'AVAILABLE' ? 1 : 0, lockedReq: 'Set mentorship status to Available' },
                { name: 'Researcher', icon: FlaskConical, bgColor: 'bg-violet-100 dark:bg-violet-500/20', iconColor: 'text-violet-600 dark:text-violet-400', glowBg: 'bg-violet-500/30', shadowColor: 'hover:shadow-violet-200/30 dark:hover:shadow-violet-500/10', borderColor: 'border-violet-400', mult: profile.publications ? profile.publications.split('\n\n').filter(Boolean).length : 0, lockedReq: 'Add a research publication' },
                { name: 'Inventor', icon: Lightbulb, bgColor: 'bg-rose-100 dark:bg-rose-500/20', iconColor: 'text-rose-600 dark:text-rose-400', glowBg: 'bg-rose-500/30', shadowColor: 'hover:shadow-rose-200/30 dark:hover:shadow-rose-500/10', borderColor: 'border-rose-400', mult: profile.patents ? profile.patents.split('\n\n').filter(Boolean).length : 0, lockedReq: 'Add a patent' },
                { name: 'Expert', icon: Briefcase, bgColor: 'bg-cyan-100 dark:bg-cyan-500/20', iconColor: 'text-cyan-600 dark:text-cyan-400', glowBg: 'bg-cyan-500/30', shadowColor: 'hover:shadow-cyan-200/30 dark:hover:shadow-cyan-500/10', borderColor: 'border-cyan-400', mult: profile.consultancy_work ? profile.consultancy_work.split('\n\n').filter(Boolean).length : 0, lockedReq: 'Add industry consultancy' },
                { name: 'Distinguished', icon: Award, bgColor: 'bg-yellow-100 dark:bg-yellow-500/20', iconColor: 'text-yellow-600 dark:text-yellow-400', glowBg: 'bg-yellow-500/30', shadowColor: 'hover:shadow-yellow-200/30 dark:hover:shadow-yellow-500/10', borderColor: 'border-yellow-400', mult: profile.awards_recognitions ? profile.awards_recognitions.split('\n').filter(Boolean).length : 0, lockedReq: 'Add awards & recognitions' },
              ];

              const badgeDefs: { name: string; icon: any; bgColor: string; iconColor: string; glowBg: string; shadowColor: string; borderColor: string; mult: number; lockedReq: string }[] = profile.role === 'TEACHER' ? [...commonBadges, ...teacherBadges] : [...commonBadges, ...studentBadges];
              const activeBadges = [...badgeDefs].sort((a, b) => (b.mult > 0 ? 1 : 0) - (a.mult > 0 ? 1 : 0));
              const unlockedCount = activeBadges.filter((b: { mult: number }) => b.mult > 0).length;

              return (
               <div className="glass-card p-8 sm:p-10 relative overflow-hidden">
                  <div className="absolute top-0 right-0 -mt-20 -mr-20 w-64 h-64 bg-(--primary)/10 rounded-full blur-3xl pointer-events-none"></div>
                  
                  <div className="flex items-center justify-between mb-8 relative z-10">
                    <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-3 text-(--fg) tracking-tight">
                      <div className="p-2.5 bg-(--primary)/10 rounded-xl text-(--primary) border border-(--primary)/20"><Award className="w-6 h-6" /></div>
                      Showcase Badges
                    </h2>
                    <span className="px-4 py-2 bg-(--muted)/30 text-(--fg) text-xs font-semibold uppercase tracking-wider rounded-xl border border-(--border-color)">
                      {unlockedCount} / {activeBadges.length} Unlocked
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 relative z-10 pt-4">
                     {activeBadges.map((badge: any, idx: number) => {
                       const isUnlocked = badge.mult > 0;
                       return (
                         <div key={idx} className={`relative w-full rounded-[1.5rem] p-5 sm:p-6 flex flex-col items-center justify-center text-center transition-all duration-500 group border ${
                           isUnlocked 
                             ? `bg-(--card) border-(--border-color) hover:-translate-y-2 shadow-[0_8px_20px_rgb(0,0,0,0.04)] hover:shadow-xl ${badge.shadowColor}`
                             : 'bg-(--muted)/10 border-(--border-color)/60 opacity-60 hover:opacity-100 grayscale hover:grayscale-[0.5]'
                         }`}>
                           {isUnlocked && <div className="absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-white dark:via-white/10 to-transparent"></div>}
  
                           <div className="relative mb-5 mt-2">
                             {isUnlocked && <div className={`absolute -inset-3 rounded-full blur-xl opacity-0 group-hover:opacity-40 transition-opacity duration-700 pointer-events-none ${badge.glowBg}`}></div>}
                             <div className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center transition-all duration-500 z-10 ${
                               isUnlocked 
                                 ? `${badge.bgColor} ${badge.iconColor} shadow-inner group-hover:scale-110 group-hover:-rotate-3 border border-white/50 dark:border-white/5` 
                                 : 'bg-(--muted)/40 border border-(--border-color) text-(--muted-fg)'
                             }`}>
                               {isUnlocked && <div className={`absolute inset-0 rounded-full border border-dashed ${badge.borderColor} opacity-50 animate-[spin_10s_linear_infinite] pointer-events-none`}></div>}
                               <badge.icon className={`w-8 h-8 sm:w-10 sm:h-10 transition-transform duration-500 relative z-10 ${isUnlocked ? 'group-hover:scale-110 group-hover:drop-shadow-sm' : 'opacity-40 group-hover:opacity-80'}`} />
                               {!isUnlocked && (
                                 <div className="absolute -top-1 -right-1 bg-(--bg) border border-(--border-color) shadow-sm rounded-full p-2 transform group-hover:scale-110 transition-transform z-20">
                                   <Lock className="w-3.5 h-3.5 text-(--muted-fg)" />
                                 </div>
                               )}
                               {badge.mult > 1 && (
                                 <div className="absolute -top-1.5 -right-1.5 bg-slate-900 border-2 border-(--card) shadow-md rounded-full px-2 py-0.5 transform group-hover:scale-110 transition-transform z-20 flex items-center justify-center text-white text-[10px] font-black tracking-widest">
                                   {badge.mult}x
                                 </div>
                               )}
                             </div>
                           </div>
                           <div className="relative flex flex-col items-center mt-auto transition-transform duration-300 group-hover:-translate-y-2 z-10 w-full text-center">
                             <h3 className={`font-black text-[12px] sm:text-[13px] leading-tight transition-colors uppercase tracking-widest ${
                               isUnlocked ? 'text-(--fg)' : 'text-(--muted-fg)'
                             }`}>{badge.name}</h3>
                             
                             {isUnlocked && (
                               <span className="absolute top-full pt-1.5 text-[10px] font-bold uppercase text-(--muted-fg) opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-1 group-hover:translate-y-0 text-center font-sans tracking-[0.2em]">Earned</span>
                             )}
                           </div>
  
                           {!isUnlocked && (
                             <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-max max-w-[200px] bg-slate-900 text-slate-200 text-xs py-2 px-3.5 rounded-xl opacity-0 group-hover:opacity-100 transition-all duration-300 transform group-hover:-translate-y-2 pointer-events-none z-100 shadow-2xl border border-slate-700 font-medium whitespace-normal text-center">
                               <span className="flex items-center gap-1.5 justify-center"><Lock className="w-3.5 h-3.5 text-amber-500"/>To Unlock:</span>
                               <span className="block mt-1 text-slate-400 font-normal leading-relaxed">{badge.lockedReq}</span>
                               <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-slate-900 border-b border-r border-slate-700 transform rotate-45"></div>
                             </div>
                           )}
                         </div>
                       );
                     })}
                  </div>
               </div>
              );
          })()}

                    {/* TAB: ACADEMIC_JOURNEY (Student) */}
          {activeTab === 'ACADEMIC_JOURNEY' && profile.role === 'STUDENT' && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                {/* Education Timeline */}
                <section aria-labelledby="academic-timeline-heading" className="glass-card p-6 sm:p-8 border-l-4 border-emerald-500">
                  <h3 id="academic-timeline-heading" className="text-xl font-bold text-(--fg) mb-6 flex items-center gap-3 tracking-tight">
                    <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-500"><GraduationCap className="w-5 h-5" /></div>
                    Educational Background
                  </h3>
                  {profile.education_background ? (
                    <div className="prose prose-sm dark:prose-invert max-w-none">
                      <p className="text-(--muted-fg) whitespace-pre-line leading-relaxed text-[15px]">{profile.education_background}</p>
                    </div>
                  ) : (
                    <div className="py-8 text-center bg-(--muted)/20 rounded-xl border border-dashed border-(--border-color)">
                      <GraduationCap className="w-8 h-8 mx-auto text-(--muted-fg) mb-3 opacity-50" />
                      <p className="text-sm text-(--muted-fg) font-medium">No educational background added yet.</p>
                    </div>
                  )}
                </section>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Certifications Showcase */}
                  <section aria-labelledby="certs-heading" className="glass-card p-6 sm:p-8 border-t-4 border-blue-500">
                    <h3 id="certs-heading" className="text-lg font-bold text-(--fg) mb-5 flex items-center gap-2">
                       <Award className="w-5 h-5 text-blue-500" /> Certifications & Licenses
                    </h3>
                    {profile.certifications ? (
                       <ul className="space-y-4">
                         {profile.certifications.split('\n').filter(Boolean).map((cert, i) => (
                           <li key={i} className="flex gap-4 p-4 rounded-xl bg-(--muted)/20 border border-(--border-color) hover:border-blue-500/30 transition-colors">
                             <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-600 shrink-0"><FileText className="w-5 h-5" /></div>
                             <span className="text-sm font-medium text-(--fg) leading-snug">{cert.trim()}</span>
                           </li>
                         ))}
                       </ul>
                    ) : (
                       <p className="text-sm text-(--muted-fg) italic">No certifications listed yet.</p>
                    )}
                  </section>

                  {/* Achievements Wall */}
                  <section aria-labelledby="achievements-heading" className="glass-card p-6 sm:p-8 border-t-4 border-yellow-500">
                    <h3 id="achievements-heading" className="text-lg font-bold text-(--fg) mb-5 flex items-center gap-2">
                       <Trophy className="w-5 h-5 text-yellow-500" /> Achievements & Honours
                    </h3>
                    <div className="space-y-5">
                      {profile.achievements ? (
                         <div className="pl-4 border-l-2 border-yellow-500/30">
                            <p className="text-(--fg) text-sm whitespace-pre-line leading-relaxed">{profile.achievements}</p>
                         </div>
                      ) : (
                         <p className="text-sm text-(--muted-fg) italic">No achievements listed yet.</p>
                      )}
                      
                      {profile.competitions && (
                         <div className="pt-4 border-t border-(--border-color)/50">
                            <h4 className="text-[11px] font-bold text-yellow-500 uppercase tracking-widest mb-3 flex items-center gap-2"><Target className="w-3.5 h-3.5" /> Competitions</h4>
                            <div className="pl-4 border-l-2 border-yellow-500/30">
                              <p className="text-(--fg) text-sm whitespace-pre-line leading-relaxed">{profile.competitions}</p>
                            </div>
                         </div>
                      )}
                    </div>
                  </section>
                </div>

                {/* Additional Study Info */}
                {(profile.languages || profile.study_preferences) && (
                   <section aria-label="Additional Information" className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 rounded-2xl bg-(--primary)/5 border border-(--primary)/20">
                      {profile.languages && (
                         <div>
                            <h4 className="text-[10px] font-bold text-(--primary) uppercase tracking-widest mb-2 flex items-center gap-1.5"><Globe className="w-3.5 h-3.5" /> Languages Known</h4>
                            <div className="flex flex-wrap gap-2">
                              {profile.languages.split(',').map((lang, i) => (
                                <span key={i} className="px-3 py-1.5 bg-(--background) border border-(--border-color) rounded-lg text-[13px] font-semibold text-(--fg) shadow-sm">{lang.trim()}</span>
                              ))}
                            </div>
                         </div>
                      )}
                      {profile.study_preferences && (
                         <div>
                            <h4 className="text-[10px] font-bold text-(--primary) uppercase tracking-widest mb-2 flex items-center gap-1.5"><Brain className="w-3.5 h-3.5" /> Learning Style</h4>
                            <p className="text-(--fg) text-[13px] font-medium leading-relaxed bg-(--background)/50 p-3 rounded-xl border border-(--border-color)/50">{profile.study_preferences}</p>
                         </div>
                      )}
                   </section>
                )}
              </div>
          )}

          {/* TAB: CAREER_PROJECTS (Student) */}
          {activeTab === 'CAREER_PROJECTS' && profile.role === 'STUDENT' && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                {/* Projects Showcase */}
                <section aria-labelledby="projects-heading" className="glass-card p-6 sm:p-8 border-l-4 border-sky-500">
                  <h3 id="projects-heading" className="text-xl font-bold text-(--fg) mb-6 flex items-center gap-3 tracking-tight">
                    <div className="p-2 bg-sky-500/10 rounded-lg text-sky-500"><Code className="w-5 h-5" /></div>
                    Featured Projects
                  </h3>
                  {profile.projects ? (
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                       {profile.projects.split('\n\n').filter(Boolean).map((project, i) => (
                         <div key={i} className="p-5 rounded-2xl bg-(--muted)/30 border border-(--border-color) hover:border-sky-500/50 hover:bg-sky-500/5 transition-all group shadow-sm hover:shadow-md">
                           <div className="flex items-start justify-between mb-3">
                             <div className="w-8 h-8 rounded-lg bg-sky-500/20 text-sky-600 flex items-center justify-center font-bold text-sm">{i + 1}</div>
                             <ExternalLink className="w-4 h-4 text-(--muted-fg) group-hover:text-sky-500 transition-colors" />
                           </div>
                           <p className="text-(--fg) text-[14px] leading-relaxed whitespace-pre-wrap">{project}</p>
                         </div>
                       ))}
                     </div>
                  ) : (
                     <div className="py-8 text-center bg-(--muted)/20 rounded-xl border border-dashed border-(--border-color)">
                       <Code className="w-8 h-8 mx-auto text-(--muted-fg) mb-3 opacity-50" />
                       <p className="text-sm text-(--muted-fg) font-medium">Your project portfolio is empty.</p>
                     </div>
                  )}
                </section>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Internship Experience */}
                  <section aria-labelledby="internships-heading" className="glass-card p-6 sm:p-8 border-t-4 border-teal-500">
                    <h3 id="internships-heading" className="text-lg font-bold text-(--fg) mb-5 flex items-center gap-2">
                       <Briefcase className="w-5 h-5 text-teal-500" /> Professional Experience
                    </h3>
                    {profile.internship_experience ? (
                       <div className="relative border-l-2 border-teal-500/20 pl-6 pb-2">
                         {profile.internship_experience.split('\n\n').filter(Boolean).map((exp, i) => (
                           <div key={i} className="mb-6 last:mb-0 relative">
                             <div className="absolute -left-[31px] top-1 w-3.5 h-3.5 rounded-full bg-teal-500 ring-4 ring-teal-500/20"></div>
                             <p className="text-[14px] text-(--fg) whitespace-pre-line leading-relaxed">{exp}</p>
                           </div>
                         ))}
                       </div>
                    ) : (
                       <p className="text-sm text-(--muted-fg) italic">No professional experience listed.</p>
                    )}
                  </section>

                  {/* Extracurriculars */}
                  <section aria-labelledby="extra-heading" className="glass-card p-6 sm:p-8 border-t-4 border-fuchsia-500">
                    <h3 id="extra-heading" className="text-lg font-bold text-(--fg) mb-5 flex items-center gap-2">
                       <Users className="w-5 h-5 text-fuchsia-500" /> Extracurriculars & Clubs
                    </h3>
                    {profile.extracurriculars ? (
                       <ul className="space-y-4">
                         {profile.extracurriculars.split('\n').filter(Boolean).map((activity, i) => (
                           <li key={i} className="flex gap-3 items-start">
                             <div className="mt-1 w-2 h-2 rounded-full bg-fuchsia-500 shrink-0"></div>
                             <span className="text-[14px] text-(--fg) leading-relaxed">{activity}</span>
                           </li>
                         ))}
                       </ul>
                    ) : (
                       <p className="text-sm text-(--muted-fg) italic">No extracurricular activities added.</p>
                    )}
                  </section>
                </div>
              </div>
          )}

          {/* TAB: RESEARCH_PUBS (Teacher) */}
          {activeTab === 'RESEARCH_PUBS' && profile.role === 'TEACHER' && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                {/* Publications Gallery */}
                <section aria-labelledby="pubs-heading" className="glass-card p-6 sm:p-8 border-l-4 border-indigo-500">
                  <h3 id="pubs-heading" className="text-xl font-bold text-(--fg) mb-6 flex items-center gap-3 tracking-tight">
                    <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-500"><BookOpen className="w-5 h-5" /></div>
                    Publications & Papers
                  </h3>
                  {profile.publications ? (
                     <div className="space-y-4">
                       {profile.publications.split('\n\n').filter(Boolean).map((pub, i) => (
                         <article key={i} className="p-5 rounded-xl bg-(--background) border border-(--border-color) shadow-sm hover:shadow-md hover:border-indigo-500/40 transition-all pl-6 relative">
                           <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-500/20 rounded-l-xl"></div>
                           <p className="text-(--fg) text-[15px] leading-relaxed font-serif">{pub}</p>
                         </article>
                       ))}
                     </div>
                  ) : (
                     <div className="py-8 text-center bg-(--muted)/20 rounded-xl border border-dashed border-(--border-color)">
                       <BookOpen className="w-8 h-8 mx-auto text-(--muted-fg) mb-3 opacity-50" />
                       <p className="text-sm text-(--muted-fg) font-medium">No publications added yet.</p>
                     </div>
                  )}
                </section>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Patents */}
                  <section aria-labelledby="patents-heading" className="glass-card p-6 sm:p-8 border-t-4 border-amber-500 h-full">
                    <h3 id="patents-heading" className="text-lg font-bold text-(--fg) mb-5 flex items-center gap-2">
                       <Lightbulb className="w-5 h-5 text-amber-500" /> Patents & Innovations
                    </h3>
                    {profile.patents ? (
                       <div className="space-y-4">
                         {profile.patents.split('\n\n').filter(Boolean).map((patent, i) => (
                           <div key={i} className="flex gap-4 p-4 rounded-xl bg-amber-50 dark:bg-amber-500/5 border border-amber-200 dark:border-amber-500/20">
                             <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-600 shrink-0"><FileDigit className="w-5 h-5" /></div>
                             <p className="text-[14px] font-medium text-(--fg) leading-relaxed">{patent}</p>
                           </div>
                         ))}
                       </div>
                    ) : (
                       <p className="text-sm text-(--muted-fg) italic">No patents or innovations listed.</p>
                    )}
                  </section>

                  {/* Ongoing Projects (Research) */}
                  <section aria-labelledby="ongoing-req-heading" className="glass-card p-6 sm:p-8 border-t-4 border-purple-500 h-full">
                    <h3 id="ongoing-req-heading" className="text-lg font-bold text-(--fg) mb-5 flex items-center gap-2">
                       <Microscope className="w-5 h-5 text-purple-500" /> Ongoing Research Projects
                    </h3>
                    {profile.ongoing_projects ? (
                       <div className="prose prose-sm dark:prose-invert max-w-none">
                          <p className="text-(--fg) whitespace-pre-line leading-relaxed text-[15px]">{profile.ongoing_projects}</p>
                       </div>
                    ) : (
                       <p className="text-sm text-(--muted-fg) italic">No ongoing projects currently listed.</p>
                    )}
                  </section>
                </div>
              </div>
          )}

          {/* TAB: TEACHING_PORTFOLIO (Teacher) */}
          {activeTab === 'TEACHING_PORTFOLIO' && profile.role === 'TEACHER' && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Awards */}
                  <section aria-labelledby="teacher-awards-heading" className="glass-card p-6 sm:p-8 border-t-4 border-yellow-500">
                    <h3 id="teacher-awards-heading" className="text-lg font-bold text-(--fg) mb-5 flex items-center gap-2">
                       <Award className="w-5 h-5 text-yellow-500" /> Awards & Recognitions
                    </h3>
                    {profile.awards_recognitions ? (
                       <div className="space-y-4">
                         {profile.awards_recognitions.split('\n').filter(Boolean).map((award, i) => (
                           <div key={i} className="flex gap-4 items-start pb-4 border-b border-(--border-color)/50 last:border-0 last:pb-0">
                             <div className="mt-0.5"><Trophy className="w-5 h-5 text-yellow-500/80" /></div>
                             <p className="text-[14px] text-(--fg) leading-relaxed">{award}</p>
                           </div>
                         ))}
                       </div>
                    ) : (
                       <p className="text-sm text-(--muted-fg) italic">No awards listed yet.</p>
                    )}
                  </section>

                  {/* Consultancy */}
                  <section aria-labelledby="consultancy-heading" className="glass-card p-6 sm:p-8 border-t-4 border-emerald-500">
                    <h3 id="consultancy-heading" className="text-lg font-bold text-(--fg) mb-5 flex items-center gap-2">
                       <Briefcase className="w-5 h-5 text-emerald-500" /> Industry Consultancy
                    </h3>
                    {profile.consultancy_work ? (
                       <div className="prose prose-sm dark:prose-invert max-w-none">
                          <p className="text-(--fg) whitespace-pre-line leading-relaxed text-[15px] border-l-2 border-emerald-500/30 pl-4">{profile.consultancy_work}</p>
                       </div>
                    ) : (
                       <p className="text-sm text-(--muted-fg) italic">No consultancy work listed.</p>
                    )}
                  </section>
                </div>

                {/* Professional Memberships */}
                <section aria-labelledby="memberships-heading" className="glass-card p-6 sm:p-8 border-l-4 border-sky-500">
                  <h3 id="memberships-heading" className="text-xl font-bold text-(--fg) mb-6 flex items-center gap-3 tracking-tight">
                    <div className="p-2 bg-sky-500/10 rounded-lg text-sky-500"><ShieldCheck className="w-5 h-5" /></div>
                    Professional Memberships & Boards
                  </h3>
                  {profile.professional_memberships ? (
                     <div className="flex flex-wrap gap-3">
                       {profile.professional_memberships.split('\n').filter(Boolean).map((membership, i) => (
                         <div key={i} className="px-4 py-3 rounded-xl bg-(--background) border border-(--border-color) shadow-sm flex items-center gap-3">
                           <div className="w-2 h-2 rounded-full bg-sky-500"></div>
                           <span className="text-[14px] font-semibold text-(--fg)">{membership.trim()}</span>
                         </div>
                       ))}
                     </div>
                  ) : (
                     <div className="py-8 text-center bg-(--muted)/20 rounded-xl border border-dashed border-(--border-color)">
                       <ShieldCheck className="w-8 h-8 mx-auto text-(--muted-fg) mb-3 opacity-50" />
                       <p className="text-sm text-(--muted-fg) font-medium">No professional memberships added.</p>
                     </div>
                  )}
                </section>
              </div>
          )}

          {/* TAB: LEADERBOARD CONTENT (New) */}
          {activeTab === 'LEADERBOARD' && (
             <div className="glass-card p-4 sm:p-8 animate-in fade-in slide-in-from-bottom-4 duration-700 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none -mr-32 -mt-32"></div>
                
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10 pb-6 border-b border-(--border-color)">
                   <div className="space-y-2">
                      <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-3 text-(--fg) tracking-tight">
                         <div className="p-2.5 bg-amber-500/10 rounded-xl text-amber-600 border border-amber-500/20"><Trophy className="w-5 h-5 md:w-6 md:h-6" /></div>
                         Your Standings
                      </h2>
                      <p className="text-sm text-(--muted-fg) font-medium">See how you rank against the rest of the campus.</p>
                   </div>
                   
                   <Link href="/leaderboard" className="flex items-center gap-2 group text-sm font-bold text-(--primary) bg-(--primary)/5 px-5 py-3 rounded-2xl border border-(--primary)/20 whitespace-nowrap hover:bg-(--primary) hover:text-white transition-all shadow-sm">
                      Full Leaderboard <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                   </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                   <div className="glass-card p-6 bg-linear-to-br from-amber-500/10 to-orange-500/5 border-amber-200/40 relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-20 h-20 bg-amber-400/10 rounded-full blur-xl group-hover:scale-150 transition-transform duration-700"></div>
                      <div className="relative z-10">
                        <p className="text-[10px] font-black uppercase tracking-widest text-amber-600 mb-4 flex items-center gap-2">
                           <Award className="w-4 h-4" /> Global Rank
                        </p>
                        <div className="flex items-baseline gap-1">
                           <span className="text-4xl font-black text-(--fg)">#{rankData?.rank || '---'}</span>
                           <span className="text-xs font-bold text-(--muted-fg) ml-1">{rankData ? 'Rank' : 'Loading...'}</span>
                        </div>
                      </div>
                   </div>
                   
                   <div className="glass-card p-6 bg-linear-to-br from-blue-500/10 to-indigo-500/5 border-blue-200/40 relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-20 h-20 bg-blue-400/10 rounded-full blur-xl group-hover:scale-150 transition-transform duration-700"></div>
                      <div className="relative z-10">
                        <p className="text-[10px] font-black uppercase tracking-widest text-blue-600 mb-4 flex items-center gap-2">
                           <Trophy className="w-4 h-4" /> Reputation
                        </p>
                        <div className="flex items-baseline gap-1">
                           <span className="text-4xl font-black text-(--fg)">{profile.reputation_points}</span>
                           <span className="text-xs font-bold text-(--muted-fg) ml-1">pts</span>
                        </div>
                      </div>
                   </div>

                   <div className="glass-card p-6 bg-linear-to-br from-emerald-500/10 to-teal-500/5 border-emerald-200/40 relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-20 h-20 bg-emerald-400/10 rounded-full blur-xl group-hover:scale-150 transition-transform duration-700"></div>
                      <div className="relative z-10">
                        <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600 mb-4 flex items-center gap-2">
                           <Activity className="w-4 h-4" /> Percentile
                        </p>
                        <div className="flex items-baseline gap-1">
                           <span className="text-4xl font-black text-(--fg)">{rankData ? `${rankData.percentile}%` : '--%'}</span>
                           <span className="text-xs font-bold text-(--muted-fg) ml-1">Top</span>
                        </div>
                      </div>
                   </div>
                </div>

                <div className="text-center py-10 bg-(--muted)/20 border border-dashed border-(--border-color) rounded-3xl">
                   <p className="text-sm font-medium text-(--muted-fg)">Tip: Help others by answering doubts to earn more reputation!</p>
                   <Link href="/doubts" className="mt-4 inline-block text-xs font-bold bg-white dark:bg-zinc-800 border border-(--border-color) px-5 py-2.5 rounded-xl hover:shadow-md transition-all">Explore Doubts</Link>
                </div>
             </div>
          )}

          {/* TAB: ACTIVITY */}
          {activeTab === 'ACTIVITY' && (
            <div className="glass-card p-8 sm:p-10 max-w-4xl mx-auto">
              {profile.recentActivity?.length === 0 ? (
                <div className="py-24 flex flex-col items-center justify-center text-center">
                   <div className="w-20 h-20 bg-(--muted)/30 rounded-full flex items-center justify-center mb-6 border border-(--border-color)">
                     <Activity className="w-8 h-8 text-(--muted-fg)" />
                   </div>
                   <h3 className="text-xl font-bold mb-2 text-(--fg) tracking-tight">Quiet in here...</h3>
                   <p className="text-(--muted-fg) text-[15px]">Start participating to build up your feed!</p>
                </div>
              ) : (
                <div className="space-y-0 relative before:absolute before:inset-0 before:ml-6 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-[2px] before:bg-(--border-color)">
                  {profile.recentActivity?.map((activity, i) => {
                     const isIdea = activity.type === 'IDEA';
                     const isResource = activity.type === 'NOTE' || activity.type === 'VIDEO';
                     
                     let colors = 'bg-amber-50 text-amber-500 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20';
                     let tagColors = 'text-amber-600 bg-amber-100 dark:text-amber-400 dark:bg-amber-500/20';
                     let Icon = MessageCircleQuestion;
                     if (isIdea) { colors = 'bg-emerald-50 text-emerald-500 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20'; tagColors = 'text-emerald-600 bg-emerald-100 dark:text-emerald-400 dark:bg-emerald-500/20'; Icon = Lightbulb; }
                     if (isResource) { colors = 'bg-sky-50 text-sky-500 border-sky-200 dark:bg-sky-500/10 dark:text-sky-400 dark:border-sky-500/20'; tagColors = 'text-sky-600 bg-sky-100 dark:text-sky-400 dark:bg-sky-500/10'; Icon = activity.type === 'NOTE' ? BookOpen : PlaySquare; }

                     return (
                        <div key={i} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group py-6 animate-in fade-in slide-in-from-bottom-4" style={{ animationDelay: `${i * 100}ms`, animationFillMode: 'both' }}>
                          {/* Timeline Node */}
                          <div className={`flex items-center justify-center w-12 h-12 rounded-full border-[3px] shadow-sm shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10 transition-transform duration-300 group-hover:scale-110 ${colors}`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          {/* Content Card */}
                          <div className="w-[calc(100%-4rem)] md:w-[calc(50%-3rem)] py-2">
                             <div className="bg-(--muted)/20 p-6 rounded-2xl border border-(--border-color) hover:bg-(--muted)/40 transition-all duration-300 cursor-pointer text-left w-full block hover:-translate-y-1">
                               <div className="flex flex-wrap sm:flex-nowrap sm:items-center justify-between gap-3 mb-3">
                                  <span className={`text-[10px] uppercase font-bold tracking-widest px-2.5 py-1.5 rounded-md ${tagColors}`}>
                                    {activity.type}
                                  </span>
                                  <span className="text-[11px] font-semibold tracking-wide uppercase text-(--muted-fg)">{formatRelativeTime(activity.created_at)}</span>
                               </div>
                               <h4 className="font-semibold text-[15px] text-(--fg) line-clamp-2 leading-relaxed">{activity.title}</h4>
                             </div>
                           </div>
                         </div>
                      );
                   })}
                 </div>
               )}
             </div>
          )}

          {/* TAB: RESOURCES / ENROLLMENTS */}
          {activeTab === 'RESOURCES' && (
             <div className="glass-card p-8 sm:p-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
               <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-(--border-color) pb-6 mb-8 gap-4">
                 <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-3 text-(--fg) tracking-tight">
                    <div className="p-2.5 bg-(--primary)/10 rounded-xl text-(--primary) border border-(--primary)/20"><BookOpen className="w-6 h-6" /></div>
                    {profile.role === 'TEACHER' ? 'Subjects Taught' : 'Enrolled Courses'}
                 </h2>
                 <span className="px-4 py-2 bg-(--muted)/30 text-(--fg) text-xs font-semibold uppercase tracking-wider rounded-xl border border-(--border-color) flex items-center gap-2">
                   <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                   {profile.enrollments.length} Active
                 </span>
               </div>
               
               {profile.enrollments.length === 0 ? (
                  <div className="py-20 flex flex-col items-center justify-center text-center bg-(--muted)/10 border border-dashed border-(--border-color) rounded-3xl">
                    <div className="w-20 h-20 bg-(--primary)/5 rounded-full flex items-center justify-center mb-6 border border-(--primary)/20">
                      <BookOpen className="w-8 h-8 text-(--primary)/60" />
                    </div>
                    <h3 className="text-xl font-bold mb-2 text-(--fg) tracking-tight">No Courses Yet</h3>
                    <p className="text-(--muted-fg) max-w-sm">You haven't been mapped to any subjects. Reach out to the admin if this is a mistake.</p>
                  </div>
               ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                     {profile.enrollments.map((course, idx) => (
                       <Link href={`/courses/${course.id}`} key={course.id}>
                         <div className="bg-(--card) p-6 rounded-3xl border border-(--border-color) hover:border-(--primary)/50 hover:bg-(--primary)/5 transition-all duration-500 group flex flex-col h-full shadow-sm hover:shadow-xl hover:-translate-y-2 relative overflow-hidden" style={{ animationDelay: `${idx * 100}ms` }} >
                            <div className="absolute top-0 right-0 w-32 h-32 bg-(--primary)/5 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-(--primary)/10 transition-colors"></div>
                            
                            <div className="flex items-start justify-between mb-8 relative z-10">
                              <span className="text-xs font-black tracking-widest bg-(--primary)/10 text-(--primary) px-3 py-1.5 rounded-xl border border-(--primary)/20 shadow-sm">
                                {course.course_code}
                              </span>
                              {course.section && (
                                <span className="text-[10px] font-bold uppercase tracking-widest text-(--muted-fg) bg-(--bg) px-2.5 py-1.5 rounded-lg border border-(--border-color) shadow-sm flex items-center gap-1.5">
                                  <Users className="w-3 h-3 text-(--muted-fg)/70" /> SEC {course.section}
                                </span>
                              )}
                            </div>
                            
                            <h3 className="font-bold text-[18px] leading-snug transition-colors mt-auto text-(--fg) group-hover:text-(--primary) relative z-10">{course.name}</h3>
                            
                            <div className="mt-6 pt-6 border-t border-(--border-color)/50 flex items-center justify-between relative z-10">
                               <span className="text-[12px] font-bold uppercase tracking-wider text-(--primary) group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">
                                 View Details <ChevronRight className="w-3.5 h-3.5" />
                               </span>
                               <div className="w-8 h-8 rounded-full bg-(--bg) flex items-center justify-center border border-(--border-color) text-(--primary) group-hover:bg-(--primary) group-hover:text-white group-hover:border-(--primary) transition-all shadow-sm">
                                 <BookOpen className="w-4 h-4" />
                               </div>
                            </div>
                         </div>
                       </Link>
                     ))}
                  </div>
               )}
             </div>
          )}

          </div>
        </div>
        );
      })()}
      </div>
      </div>

      {/* ✨ MINIMALIST EDIT PROFILE MODAL */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 animate-in fade-in zoom-in-95 duration-200">
           {/* Soft blur backdrop */}
           <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowEditModal(false)}></div>
           
           <div id="profile-edit-modal" className="relative glass-card bg-(--card) w-full max-w-3xl rounded-[2.5rem]! flex flex-col max-h-[90vh]">
              
              <div className="relative border-b border-(--border-color) p-6 sm:p-10 shrink-0">
                <button onClick={() => setShowEditModal(false)} className="absolute top-6 right-6 p-2 rounded-full hover:bg-(--muted) text-(--muted-fg) transition-colors z-10">
                  <X className="w-5 h-5" />
                </button>
                <div className="relative z-10">
                  <h2 className="text-2xl sm:text-3xl font-bold flex items-center gap-3 mb-2 text-(--fg) tracking-tight">
                    <Edit3 className="w-6 h-6 text-(--primary)" /> Customize Profile
                  </h2>
                  <p className="text-(--muted-fg) font-medium text-sm ml-9">Shape how the community sees you.</p>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="flex-1 overflow-y-auto custom-scrollbar p-6 sm:p-10 space-y-8 sm:space-y-10">
                {/* Basic Info */}
                <div className="space-y-6">
                  <h3 className="text-xs font-bold text-(--muted-fg) uppercase tracking-widest flex items-center gap-2">
                    <Users className="w-4 h-4" /> Identity & Bio
                  </h3>
                  
                  {/* Avatar Upload */}
                  <div className="flex flex-col items-center sm:items-start gap-4 mb-6">
                    <label className="text-xs font-semibold text-(--muted-fg) ml-1 w-full sm:w-auto">Profile Picture</label>
                    <div className="flex items-center gap-6">
                      <div className="relative w-24 h-24 rounded-full bg-(--muted)/10 border-2 border-dashed border-(--border-color) flex justify-center items-center overflow-hidden shrink-0">
                         {editForm.avatar_url ? (
                           <img src={editForm.avatar_url} alt="Preview" className="w-full h-full object-cover" />
                         ) : profile?.avatar_url ? (
                            <img src={profile.avatar_url} alt="Current Avatar" className="w-full h-full object-cover" />
                         ) : (
                           <Users className="w-8 h-8 text-(--muted-fg)/50" />
                         )}
                         {isUploading && (
                           <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center">
                             <Activity className="w-6 h-6 text-white animate-spin" />
                           </div>
                         )}
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="cursor-pointer px-4 py-2 bg-(--primary)/10 text-(--primary) hover:bg-(--primary)/20 font-semibold rounded-lg text-sm transition-colors border border-(--primary)/20 inline-flex items-center justify-center">
                          {isUploading ? 'Uploading...' : 'Upload Image'}
                          <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} disabled={isUploading} />
                        </label>
                        <p className="text-[11px] text-(--muted-fg) font-medium">Recommended: Square, JPG/PNG, Max 5MB.</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-(--muted-fg) ml-1">Display Name</label>
                      <input type="text" value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} className="w-full px-5 py-3.5 rounded-xl bg-(--muted)/10 border border-(--border-color) outline-none text-[15px] text-(--fg) shadow-sm disabled:opacity-60 disabled:cursor-not-allowed" required disabled />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-(--muted-fg) ml-1">Mentorship Status</label>
                      <select value={editForm.mentorship_status} onChange={e => setEditForm({...editForm, mentorship_status: e.target.value})} className="w-full px-5 py-3.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-(--primary) focus:ring-1 focus:ring-(--primary) outline-none text-[15px] text-(--fg) transition-all shadow-sm appearance-none cursor-pointer">
                        <option value="NONE">Not Specified</option>
                        <option value="AVAILABLE">💪 Open to Mentoring</option>
                        <option value="SEEKING">💡 Seeking Mentorship</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-(--muted-fg) ml-1">Bio</label>
                    <textarea value={editForm.bio} onChange={e => setEditForm({...editForm, bio: e.target.value})} className="w-full px-5 py-3.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-(--primary) focus:ring-1 focus:ring-(--primary) outline-none text-[15px] text-(--fg) transition-all shadow-sm min-h-[120px] resize-none" placeholder="Tell your story..." />
                  </div>
                </div>

                {/* Focus */}
                <div className="space-y-6">
                  <h3 className="text-xs font-bold text-amber-500 uppercase tracking-widest flex items-center gap-2">
                    <Flame className="w-4 h-4" /> Study & Focus
                  </h3>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-(--muted-fg) ml-1">Current Study Goal</label>
                    <input type="text" value={editForm.study_goal} onChange={e => setEditForm({...editForm, study_goal: e.target.value})} className="w-full px-5 py-3.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none text-[15px] text-(--fg) transition-all shadow-sm" placeholder="e.g. Acing the Advanced Databases final" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-(--muted-fg) ml-1">Skills / Focus Areas</label>
                    <input type="text" value={editForm.skills} onChange={e => setEditForm({...editForm, skills: e.target.value})} className="w-full px-5 py-3.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none text-[15px] text-(--fg) transition-all shadow-sm" placeholder="Comma separated: React, Python, UI/UX" />
                  </div>

                  {profile.role === 'TEACHER' && (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-(--muted-fg) ml-1">Office Hours</label>
                        <input type="text" value={editForm.office_hours} onChange={e => setEditForm({...editForm, office_hours: e.target.value})} className="w-full px-5 py-3.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-(--primary) focus:ring-1 focus:ring-(--primary) outline-none text-[15px] text-(--fg) transition-all shadow-sm" placeholder="E.g. Monday 2-4 PM in Room 302" />
                      </div>

                      <h4 className="text-[11px] font-bold text-indigo-500 uppercase tracking-widest pt-4 border-t border-(--border-color)/50">Research & Publications</h4>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-xs font-semibold text-(--muted-fg) ml-1">Scopus Author ID</label>
                          <input type="text" value={editForm.scopus_id} onChange={e => setEditForm({...editForm, scopus_id: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none text-[14px] text-(--fg) transition-all shadow-sm" placeholder="E.g. 56041300000" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-semibold text-(--muted-fg) ml-1">Google Scholar URL</label>
                          <input type="text" value={editForm.google_scholar_url} onChange={e => setEditForm({...editForm, google_scholar_url: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none text-[14px] text-(--fg) transition-all shadow-sm" placeholder="scholar.google.com/citations?user=..." />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-(--muted-fg) ml-1">Research Interests</label>
                        <input type="text" value={editForm.research_interests} onChange={e => setEditForm({...editForm, research_interests: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none text-[14px] text-(--fg) transition-all shadow-sm" placeholder="Machine Learning, IoT, Cybersecurity" />
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-(--muted-fg) ml-1">Education Background</label>
                        <textarea value={editForm.education_background} onChange={e => setEditForm({...editForm, education_background: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-indigo-500 hover:border-indigo-500/50 outline-none text-[14px] text-(--fg) transition-all shadow-sm min-h-[80px]" placeholder="Ph.D. in Computer Science - University Name (Year)" />
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-(--muted-fg) ml-1">Publications</label>
                        <textarea value={editForm.publications} onChange={e => setEditForm({...editForm, publications: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-indigo-500 hover:border-indigo-500/50 outline-none text-[14px] text-(--fg) transition-all shadow-sm min-h-[80px]" placeholder="List key papers, articles, and journals..." />
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-(--muted-fg) ml-1">Ongoing Projects</label>
                        <textarea value={editForm.ongoing_projects} onChange={e => setEditForm({...editForm, ongoing_projects: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-indigo-500 hover:border-indigo-500/50 outline-none text-[14px] text-(--fg) transition-all shadow-sm min-h-[80px]" placeholder="Current research or institutional projects..." />
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-(--muted-fg) ml-1">Patents</label>
                        <textarea value={editForm.patents} onChange={e => setEditForm({...editForm, patents: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-indigo-500 hover:border-indigo-500/50 outline-none text-[14px] text-(--fg) transition-all shadow-sm min-h-[80px]" placeholder="Granted and pending patents..." />
                      </div>

                      <h4 className="text-[11px] font-bold text-indigo-500 uppercase tracking-widest pt-4 border-t border-(--border-color)/50 mt-6">Teaching Portfolio</h4>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-(--muted-fg) ml-1">Awards & Recognitions</label>
                        <textarea value={editForm.awards_recognitions} onChange={e => setEditForm({...editForm, awards_recognitions: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-indigo-500 hover:border-indigo-500/50 outline-none text-[14px] text-(--fg) transition-all shadow-sm min-h-[80px]" placeholder="Best Teacher Award, Research Grants..." />
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-(--muted-fg) ml-1">Teaching Philosophy</label>
                        <textarea value={editForm.teaching_philosophy} onChange={e => setEditForm({...editForm, teaching_philosophy: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-indigo-500 hover:border-indigo-500/50 outline-none text-[14px] text-(--fg) transition-all shadow-sm min-h-[80px]" placeholder="Brief approach to engaging student learning." />
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-(--muted-fg) ml-1">Subjects Taught Historically</label>
                        <textarea value={editForm.subjects_taught_historically} onChange={e => setEditForm({...editForm, subjects_taught_historically: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-indigo-500 hover:border-indigo-500/50 outline-none text-[14px] text-(--fg) transition-all shadow-sm min-h-[80px]" placeholder="Beyond current mapped subjects..." />
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-(--muted-fg) ml-1">Availability Status</label>
                        <input type="text" value={editForm.availability_status} onChange={e => setEditForm({...editForm, availability_status: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none text-[14px] text-(--fg) transition-all shadow-sm" placeholder="E.g. Available for Ph.D. guidance until Fall" />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-xs font-semibold text-(--muted-fg) ml-1">Consultancy Work</label>
                          <textarea value={editForm.consultancy_work} onChange={e => setEditForm({...editForm, consultancy_work: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-indigo-500 hover:border-indigo-500/50 outline-none text-[14px] text-(--fg) transition-all shadow-sm min-h-[80px]" placeholder="Industry collaborations..." />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-semibold text-(--muted-fg) ml-1">Professional Memberships</label>
                          <textarea value={editForm.professional_memberships} onChange={e => setEditForm({...editForm, professional_memberships: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-indigo-500 hover:border-indigo-500/50 outline-none text-[14px] text-(--fg) transition-all shadow-sm min-h-[80px]" placeholder="IEEE Fellow, ACM Member..." />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-(--muted-fg) ml-1">Speaking Engagements</label>
                        <textarea value={editForm.speaking_engagements} onChange={e => setEditForm({...editForm, speaking_engagements: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-indigo-500 hover:border-indigo-500/50 outline-none text-[14px] text-(--fg) transition-all shadow-sm min-h-[80px]" placeholder="Conferences, Guest Lectures..." />
                      </div>
                    </div>
                  )}

                  {profile.role === 'STUDENT' && (
                    <div className="space-y-4">

                      <h4 className="text-[11px] font-bold text-emerald-500 uppercase tracking-widest pt-4 border-t border-(--border-color)/50">Academic Journey</h4>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-(--muted-fg) ml-1">Education Background</label>
                        <textarea value={editForm.education_background} onChange={e => setEditForm({...editForm, education_background: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-emerald-500 hover:border-emerald-500/50 outline-none text-[14px] text-(--fg) transition-all shadow-sm min-h-[80px]" placeholder="High School/Previous Degrees details..." />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-xs font-semibold text-(--muted-fg) ml-1">Certifications</label>
                          <textarea value={editForm.certifications} onChange={e => setEditForm({...editForm, certifications: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-emerald-500 hover:border-emerald-500/50 outline-none text-[14px] text-(--fg) transition-all shadow-sm min-h-[80px]" placeholder="AWS Cloud Practitioner, Coursera ML..." />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-semibold text-(--muted-fg) ml-1">Achievements & Awards</label>
                          <textarea value={editForm.achievements} onChange={e => setEditForm({...editForm, achievements: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-emerald-500 hover:border-emerald-500/50 outline-none text-[14px] text-(--fg) transition-all shadow-sm min-h-[80px]" placeholder="Hackathon Winner, Dean's List..." />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-(--muted-fg) ml-1">Competitions</label>
                        <textarea value={editForm.competitions} onChange={e => setEditForm({...editForm, competitions: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-emerald-500 hover:border-emerald-500/50 outline-none text-[14px] text-(--fg) transition-all shadow-sm min-h-[80px]" placeholder="SIH finalist, Codeforces..." />
                      </div>

                      <h4 className="text-[11px] font-bold text-emerald-500 uppercase tracking-widest pt-4 border-t border-(--border-color)/50 mt-6">Experience & Portfolio</h4>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-xs font-semibold text-(--muted-fg) ml-1">Current Semester</label>
                          <select value={editForm.current_semester} onChange={e => setEditForm({...editForm, current_semester: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none text-[14px] text-(--fg) transition-all shadow-sm appearance-none cursor-pointer">
                            <option value="">Select Semester</option>
                            {[1,2,3,4,5,6,7,8].map(sem => (
                               <option key={sem} value={String(sem)}>Semester {sem}</option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-semibold text-(--muted-fg) ml-1">Preferred Roles (Career)</label>
                          <input type="text" value={editForm.preferred_roles} onChange={e => setEditForm({...editForm, preferred_roles: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none text-[14px] text-(--fg) transition-all shadow-sm" placeholder="Frontend Dev, Data Analyst, UI/UX" />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-xs font-semibold text-(--muted-fg) ml-1">Resume Link</label>
                          <input type="text" value={editForm.resume_url} onChange={e => setEditForm({...editForm, resume_url: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none text-[14px] text-(--fg) transition-all shadow-sm" placeholder="Google Drive or Website link" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-semibold text-(--muted-fg) ml-1">Portfolio Website</label>
                          <input type="text" value={editForm.portfolio_url} onChange={e => setEditForm({...editForm, portfolio_url: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none text-[14px] text-(--fg) transition-all shadow-sm" placeholder="yourportfolio.com" />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-(--muted-fg) ml-1">Projects</label>
                        <textarea value={editForm.projects} onChange={e => setEditForm({...editForm, projects: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-emerald-500 hover:border-emerald-500/50 outline-none text-[14px] text-(--fg) transition-all shadow-sm min-h-[80px]" placeholder="List your key academic or side projects..." />
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-(--muted-fg) ml-1">Internship Experience</label>
                        <textarea value={editForm.internship_experience} onChange={e => setEditForm({...editForm, internship_experience: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-emerald-500 hover:border-emerald-500/50 outline-none text-[14px] text-(--fg) transition-all shadow-sm min-h-[80px]" placeholder="Summer Analyst at X, Web Dev Intern at Y..." />
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-(--muted-fg) ml-1">Extracurriculars & Clubs</label>
                        <textarea value={editForm.extracurriculars} onChange={e => setEditForm({...editForm, extracurriculars: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-emerald-500 hover:border-emerald-500/50 outline-none text-[14px] text-(--fg) transition-all shadow-sm min-h-[60px]" placeholder="NSS Member, Coding Club Core..." />
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-(--muted-fg) ml-1">Volunteer Work</label>
                        <textarea value={editForm.volunteer_work} onChange={e => setEditForm({...editForm, volunteer_work: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-emerald-500 hover:border-emerald-500/50 outline-none text-[14px] text-(--fg) transition-all shadow-sm min-h-[60px]" placeholder="NGO teaching, Campus cleanups..." />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-xs font-semibold text-(--muted-fg) ml-1">Languages Known</label>
                          <input type="text" value={editForm.languages} onChange={e => setEditForm({...editForm, languages: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-emerald-500 outline-none text-[14px] text-(--fg) transition-all shadow-sm" placeholder="English, Hindi, Python, C++" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-semibold text-(--muted-fg) ml-1">Study Preferences</label>
                          <input type="text" value={editForm.study_preferences} onChange={e => setEditForm({...editForm, study_preferences: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-emerald-500 outline-none text-[14px] text-(--fg) transition-all shadow-sm" placeholder="E.g. Group Study, Visual Learner" />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-(--muted-fg) ml-1">Career Goals</label>
                        <textarea value={editForm.career_goals} onChange={e => setEditForm({...editForm, career_goals: e.target.value})} className="w-full px-4 py-2.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-emerald-500 hover:border-emerald-500/50 outline-none text-[14px] text-(--fg) transition-all shadow-sm min-h-[60px]" placeholder="Where do you see yourself in 3 years?" />
                      </div>
                    </div>
                  )}
                </div>

                {/* Social Hub */}
                <div className="space-y-6 pb-4">
                  <h3 className="text-xs font-bold text-sky-500 uppercase tracking-widest flex items-center gap-2">
                    <Globe className="w-4 h-4" /> Social Hub
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Github className="text-(--muted-fg) w-4 h-4" />
                      </div>
                      <input type="text" value={editForm.github_url} onChange={e => setEditForm({...editForm, github_url: e.target.value})} className="w-full pl-11 pr-5 py-3.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none text-[14px] text-(--fg) transition-all shadow-sm" placeholder="github.com/username" />
                    </div>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Linkedin className="text-(--muted-fg) w-4 h-4" />
                      </div>
                      <input type="text" value={editForm.linkedin_url} onChange={e => setEditForm({...editForm, linkedin_url: e.target.value})} className="w-full pl-11 pr-5 py-3.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none text-[14px] text-(--fg) transition-all shadow-sm" placeholder="linkedin.com/in/username" />
                    </div>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Twitter className="text-(--muted-fg) w-4 h-4" />
                      </div>
                      <input type="text" value={editForm.twitter_url} onChange={e => setEditForm({...editForm, twitter_url: e.target.value})} className="w-full pl-11 pr-5 py-3.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none text-[14px] text-(--fg) transition-all shadow-sm" placeholder="twitter.com/username" />
                    </div>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Globe className="text-(--muted-fg) w-4 h-4" />
                      </div>
                      <input type="text" value={editForm.website_url} onChange={e => setEditForm({...editForm, website_url: e.target.value})} className="w-full pl-11 pr-5 py-3.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none text-[14px] text-(--fg) transition-all shadow-sm" placeholder="yourportfolio.dev" />
                    </div>
                  </div>
                </div>

              <div className="p-6 sm:px-10 sm:py-6 border-t border-(--border-color) bg-(--muted)/30 flex gap-4 shrink-0 justify-end">
                <button type="button" onClick={() => setShowEditModal(false)} className="px-6 py-2.5 font-medium rounded-xl hover:bg-(--muted)/50 text-(--muted-fg) transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={isSaving} className="px-8 py-2.5 bg-(--primary) hover:opacity-90 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50">
                  {isSaving ? <Activity className="w-4 h-4 animate-pulse" /> : <Save className="w-4 h-4" />}
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
              </form>

            </div>
        </div>
      )}

      {/* ✨ CHANGE PASSWORD MODAL */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 animate-in fade-in zoom-in-95 duration-200">
           {/* Soft blur backdrop */}
           <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowPasswordModal(false)}></div>
           
           <div id="password-edit-modal" className="relative glass-card bg-(--card) w-full max-w-md rounded-[2.5rem]! flex flex-col">
              
              <div className="relative border-b border-(--border-color) p-6 sm:p-8 shrink-0">
                <button onClick={() => setShowPasswordModal(false)} className="absolute top-6 right-6 p-2 rounded-full hover:bg-(--muted) text-(--muted-fg) transition-colors z-10">
                  <X className="w-5 h-5" />
                </button>
                <div className="relative z-10">
                  <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-3 mb-2 text-(--fg) tracking-tight">
                    <Lock className="w-6 h-6 text-amber-500" /> Change Password
                  </h2>
                  <p className="text-(--muted-fg) font-medium text-sm ml-9">Update your security credentials.</p>
                </div>
              </div>

              <form onSubmit={handleSavePassword} className="flex-1 p-6 sm:p-8 space-y-5 sm:space-y-6">
                {passwordError && (
                  <div className="p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-xl text-red-600 dark:text-red-400 text-sm font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" /> {passwordError}
                  </div>
                )}
                {passwordSuccess && (
                  <div className="p-4 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-xl text-emerald-600 dark:text-emerald-400 text-sm font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" /> {passwordSuccess}
                  </div>
                )}

                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-(--muted-fg) ml-1">Current Password</label>
                    <input type="password" value={passwordForm.currentPassword} onChange={e => setPasswordForm({...passwordForm, currentPassword: e.target.value})} className="w-full px-5 py-3.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-(--primary) focus:ring-1 focus:ring-(--primary) outline-none text-[15px] text-(--fg) transition-all shadow-sm" required />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-(--muted-fg) ml-1">New Password</label>
                    <input type="password" value={passwordForm.newPassword} onChange={e => setPasswordForm({...passwordForm, newPassword: e.target.value})} className="w-full px-5 py-3.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none text-[15px] text-(--fg) transition-all shadow-sm" required minLength={8} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-(--muted-fg) ml-1">Confirm New Password</label>
                    <input type="password" value={passwordForm.confirmPassword} onChange={e => setPasswordForm({...passwordForm, confirmPassword: e.target.value})} className="w-full px-5 py-3.5 rounded-xl bg-(--muted)/10 border border-(--border-color) focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none text-[15px] text-(--fg) transition-all shadow-sm" required minLength={8} />
                  </div>
                </div>

                <div className="pt-6 border-t border-(--border-color) flex gap-4 mt-8 justify-end">
                  <button type="button" onClick={() => setShowPasswordModal(false)} className="px-5 py-2.5 font-medium rounded-xl hover:bg-(--muted)/50 text-(--muted-fg) transition-colors">
                    Cancel
                  </button>
                  <button type="submit" disabled={isSavingPassword || !!passwordSuccess} className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50">
                    {isSavingPassword ? <Activity className="w-4 h-4 animate-pulse" /> : <Save className="w-4 h-4" />}
                    {isSavingPassword ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            </div>
        </div>
      )}

      {/* Hidden Portfolio Layout for PDF Export */}
      <PortfolioDocument profile={profile} />
    </div>
  );
}

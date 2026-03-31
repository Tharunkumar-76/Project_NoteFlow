'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  Trophy, Heart, BookOpen, Calendar, Award, Activity, Star, 
  Github, Linkedin, Twitter, Globe, ShieldCheck, Flame, 
  ArrowLeft, Compass, Lightbulb, Users, MapPin, ExternalLink,
  GraduationCap, FlaskConical, Loader2, Zap, MessageSquare,
  Clock, FileText, PlayCircle, HelpCircle, Brain, Target,
  Briefcase, Code, BookMarked, Sparkles, MessageCircleQuestion, Share2, Lock
} from 'lucide-react';

type TabType = 'OVERVIEW' | 'BADGES' | 'COURSES' | 'ACTIVITY';

export default function PublicProfilePage() {
  const params = useParams();
  const router = useRouter();
  const userId = params.id as string;

  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<TabType>('OVERVIEW');

  useEffect(() => {
    if (!userId) return;
    const fetchProfile = async () => {
      try {
        const res = await fetch(`/api/users/${userId}`);
        if (!res.ok) {
          if (res.status === 404) setError('User not found');
          else setError('Failed to load profile');
          return;
        }
        const data = await res.json();
        if (data.success) setProfile(data.profile);
        else setError('Failed to load profile');
      } catch {
        setError('Something went wrong');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [userId]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 md:px-8 py-12 space-y-8 w-full">
        <div className="h-[400px] rounded-[2.5rem] bg-(--muted)/30 animate-pulse border border-(--border-color)" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="h-28 bg-(--muted)/30 animate-pulse rounded-2xl border border-(--border-color)" />)}
        </div>
        <div className="h-64 bg-(--muted)/20 animate-pulse rounded-2xl border border-(--border-color)" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-20 text-center space-y-6">
        <div className="w-20 h-20 mx-auto rounded-full bg-(--muted)/30 flex items-center justify-center border border-(--border-color)">
          <Users className="w-10 h-10 text-(--muted-fg)" />
        </div>
        <h1 className="text-2xl font-bold text-(--fg)">{error || 'User not found'}</h1>
        <p className="text-(--muted-fg)">The profile you&apos;re looking for doesn&apos;t exist or isn&apos;t accessible.</p>
        <button onClick={() => router.back()} className="inline-flex items-center gap-2 px-6 py-3 bg-(--primary) text-white font-semibold rounded-xl hover:opacity-90 transition-opacity">
          <ArrowLeft className="w-4 h-4" /> Go Back
        </button>
      </div>
    );
  }

  const skillsList = profile.skills ? profile.skills.split(',').map((s: string) => s.trim()).filter(Boolean) : [];

  const socialLinks = [
    { icon: Github, url: profile.github_url, label: 'GitHub', color: 'hover:text-gray-900 dark:hover:text-white' },
    { icon: Linkedin, url: profile.linkedin_url, label: 'LinkedIn', color: 'hover:text-blue-600' },
    { icon: Twitter, url: profile.twitter_url, label: 'Twitter', color: 'hover:text-sky-500' },
    { icon: Globe, url: profile.website_url, label: 'Website', color: 'hover:text-emerald-500' },
  ].filter(link => link.url);

  const tabs: { id: TabType; label: string; icon: any }[] = [
    { id: 'OVERVIEW', label: 'Overview', icon: Activity },
    { id: 'BADGES', label: 'Badges', icon: Award },
    ...(profile.role === 'STUDENT' ? [{ id: 'COURSES' as TabType, label: 'Courses', icon: BookOpen }] : []),
    ...(profile.role === 'TEACHER' ? [{ id: 'COURSES' as TabType, label: 'Subjects', icon: BookOpen }] : []),
    { id: 'ACTIVITY', label: 'Activity', icon: Clock },
  ];

  const activityIcons: Record<string, any> = {
    VIEW_NOTE: FileText,
    WATCH_VIDEO: PlayCircle,
    ASK_DOUBT: HelpCircle,
    ANSWER_DOUBT: MessageSquare,
    TAKE_QUIZ: Brain,
    POMODORO: Clock,
  };

  return (
    <div className="min-h-screen py-8 sm:py-12 relative z-10">
      <div className="fade-in space-y-8 max-w-5xl mx-auto px-4 md:px-8 pb-24 font-sans">

        {/* Back Button */}
        <button onClick={() => router.back()} className="inline-flex items-center gap-2 text-sm font-semibold text-(--muted-fg) hover:text-(--fg) transition-colors group">
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> Back
        </button>

        {/* ==================== HERO CARD ==================== */}
        <div className="relative rounded-[2.5rem] overflow-hidden bg-(--card) border border-(--border-color) shadow-[0_8px_40px_rgba(0,0,0,0.06)] dark:shadow-[0_8px_40px_rgba(0,0,0,0.4)]">
          {/* Animated Background */}
          <div className="absolute inset-0 z-0 opacity-80 dark:opacity-40">
            <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[70%] bg-blue-500/20 blur-[100px] rounded-full mix-blend-multiply dark:mix-blend-screen animate-pulse" style={{ animationDuration: '10s' }}></div>
            <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[70%] bg-purple-500/20 blur-[120px] rounded-full mix-blend-multiply dark:mix-blend-screen animate-pulse" style={{ animationDuration: '7s' }}></div>
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080801a_1px,transparent_1px),linear-gradient(to_bottom,#8080801a_1px,transparent_1px)] bg-size-[24px_24px]"></div>
            <div className="absolute inset-0 bg-linear-to-t from-(--card) via-(--card)/90 to-transparent"></div>
          </div>

          <div className="relative z-10 px-6 sm:px-12 py-12 sm:py-16 flex flex-col lg:flex-row items-center lg:items-start gap-10 w-full">
            {/* Avatar */}
            <div className="relative shrink-0">
              <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-[2.5rem] bg-white dark:bg-zinc-900 border-4 border-white dark:border-zinc-800 shadow-2xl flex items-center justify-center overflow-hidden">
                {profile.avatar_url ? (
                  <img src={profile.avatar_url} alt={profile.name} className="w-full h-full object-cover" />
                ) : (
                  <span className="font-black text-6xl sm:text-7xl text-(--primary) drop-shadow-md">{profile.name.charAt(0).toUpperCase()}</span>
                )}
              </div>
              {profile.mentorship_status === 'AVAILABLE' && (
                <div className="absolute bottom-[-10px] right-[-10px] bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 p-3 rounded-full border border-emerald-200 dark:border-emerald-800 shadow-lg z-20" title="Open to Mentoring">
                  <Compass className="w-6 h-6" />
                </div>
              )}
              {profile.mentorship_status === 'SEEKING' && (
                <div className="absolute bottom-[-10px] right-[-10px] bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400 p-3 rounded-full border border-amber-200 dark:border-amber-800 shadow-lg z-20" title="Seeking Mentorship">
                  <Lightbulb className="w-6 h-6" />
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 text-center lg:text-left space-y-5 lg:mt-2">
              <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                <h1 className="text-4xl sm:text-5xl font-black text-(--fg) tracking-tight">{profile.name}</h1>
                <div className={`inline-flex items-center gap-2 px-4 py-1.5 text-xs font-bold uppercase tracking-widest rounded-full shadow-sm border ${
                  profile.role === 'TEACHER' 
                    ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-500/20' 
                    : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20'
                }`}>
                  {profile.role === 'TEACHER' ? <ShieldCheck className="w-4 h-4" /> : <GraduationCap className="w-4 h-4" />}
                  {profile.role}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3">
                {profile.department && (
                  <div className="flex items-center gap-2 text-sm font-semibold text-(--muted-fg) bg-(--muted)/40 px-4 py-2 rounded-xl border border-(--border-color)">
                    <BookOpen className="w-4 h-4 text-blue-500" /> {profile.department}
                  </div>
                )}
                <div className="flex items-center gap-2 text-sm font-semibold text-(--muted-fg) bg-(--muted)/40 px-4 py-2 rounded-xl border border-(--border-color)">
                  <Calendar className="w-4 h-4 text-emerald-500" /> Joined {new Date(profile.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                </div>
                {profile.rank && (
                  <div className="flex items-center gap-2 text-sm font-bold text-amber-600 bg-amber-500/10 px-4 py-2 rounded-xl border border-amber-500/20">
                    <Trophy className="w-4 h-4" /> Rank #{profile.rank}
                  </div>
                )}
              </div>

              {profile.study_goal && (
                <div className="inline-flex items-center gap-3 text-sm font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 px-5 py-2.5 rounded-xl border border-amber-200 dark:border-amber-500/20 w-fit mx-auto lg:mx-0">
                  <Flame className="w-5 h-5 text-amber-500 animate-pulse" />
                  Goal: {profile.study_goal}
                </div>
              )}

              {profile.bio && (
                <p className="text-(--muted-fg) max-w-2xl text-base leading-relaxed font-medium mx-auto lg:mx-0 border-l-4 border-(--primary)/30 pl-4">
                  {profile.bio}
                </p>
              )}

              {/* Skills & Social */}
              <div className="flex flex-col sm:flex-row items-center justify-between w-full gap-6 pt-6 mt-4 border-t border-(--border-color)/80">
                {skillsList.length > 0 && (
                  <div className="flex flex-wrap justify-center lg:justify-start gap-2">
                    {skillsList.map((skill: string, i: number) => (
                      <span key={i} className="px-3 py-1.5 bg-(--background) text-(--fg) border border-(--border-color) shadow-sm rounded-lg text-xs font-bold tracking-wide">
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
                {socialLinks.length > 0 && (
                  <div className="flex gap-3 sm:ms-auto">
                    {socialLinks.map((link, i) => (
                      <a key={i} href={link.url?.startsWith('http') ? link.url : `https://${link.url}`} target="_blank" rel="noopener noreferrer"
                        className={`p-3 rounded-xl bg-(--background) border border-(--border-color) text-(--muted-fg) ${link.color} hover:-translate-y-1 shadow-sm hover:shadow-md transition-all duration-300`}
                        title={link.label}>
                        <link.icon className="w-5 h-5" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ==================== IMPACT METRICS ==================== */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {[
            { icon: Trophy, label: "Reputation", value: profile.reputation_points, color: "text-amber-500 bg-amber-500/10" },
            { icon: Heart, label: "Thanks Received", value: profile.impact_metrics?.thanks_received || 0, color: "text-pink-500 bg-pink-500/10" },
            { icon: MessageSquare, label: "Answers Given", value: profile.impact_metrics?.answers_given || 0, color: "text-blue-500 bg-blue-500/10" },
            { icon: BookOpen, label: "Resources Shared", value: profile.impact_metrics?.total_resources || 0, color: "text-emerald-500 bg-emerald-500/10" },
          ].map((stat, idx) => (
            <div key={idx} className="glass-card relative p-6 transition-all hover:-translate-y-1 hover:border-(--primary)/50 group">
              <div className="flex justify-between items-start mb-5">
                <div className={`p-3 rounded-full ${stat.color} transition-transform duration-300 group-hover:scale-110 shadow-sm`}>
                  <stat.icon className="w-5 h-5" />
                </div>
              </div>
              <div className="text-3xl font-bold mb-1 tracking-tight text-(--fg) leading-none">{stat.value}</div>
              <div className="text-xs font-bold text-(--muted-fg) uppercase tracking-wide">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* ==================== TABS ==================== */}
        <div className="flex gap-1.5 sm:gap-2 border-b border-(--border-color) overflow-x-auto pb-px scrollbar-hide">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-bold rounded-t-xl transition-all whitespace-nowrap border-b-2 ${
                activeTab === tab.id
                  ? 'text-(--primary) border-(--primary) bg-(--primary)/5'
                  : 'text-(--muted-fg) border-transparent hover:text-(--fg) hover:bg-(--muted)/20'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* ==================== TAB CONTENT ==================== */}
        <div className="space-y-6 animate-in fade-in duration-300">

          {/* ---- OVERVIEW TAB ---- */}
          {activeTab === 'OVERVIEW' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Rank Card */}
              {profile.rank && (
                <div className="glass-card p-8 border-t-4 border-amber-500/50 relative overflow-hidden">
                  <div className="absolute top-0 right-0 -mr-12 -mt-12 w-40 h-40 bg-amber-500/10 rounded-full blur-3xl"></div>
                  <h3 className="text-xs font-bold uppercase tracking-widest text-amber-600 mb-6 flex items-center gap-2 relative z-10">
                    <Trophy className="w-4 h-4" /> Leaderboard Standing
                  </h3>
                  <div className="flex items-center gap-8 relative z-10">
                    <div className="text-center">
                      <div className="text-5xl font-black text-amber-600">#{profile.rank}</div>
                      <div className="text-xs font-bold text-(--muted-fg) uppercase tracking-wider mt-1">Rank</div>
                    </div>
                    <div className="w-px h-16 bg-(--border-color)"></div>
                    <div className="text-center">
                      <div className="text-5xl font-black text-emerald-600">Top {Math.max(1, 100 - profile.percentile)}%</div>
                      <div className="text-xs font-bold text-(--muted-fg) uppercase tracking-wider mt-1">Percentile</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Streak & Endorsements */}
              <div className="glass-card p-8 border-t-4 border-emerald-500/50">
                <h3 className="text-xs font-bold uppercase tracking-widest text-emerald-600 mb-6 flex items-center gap-2">
                  <Flame className="w-4 h-4" /> Engagement
                </h3>
                <div className="flex items-center gap-8">
                  <div className="text-center">
                    <div className="text-4xl font-black text-orange-500">{profile.current_streak || 0}</div>
                    <div className="text-xs font-bold text-(--muted-fg) uppercase tracking-wider mt-1">Day Streak</div>
                  </div>
                  <div className="w-px h-14 bg-(--border-color)"></div>
                  <div className="text-center">
                    <div className="text-4xl font-black text-blue-500">{profile.endorsements || 0}</div>
                    <div className="text-xs font-bold text-(--muted-fg) uppercase tracking-wider mt-1">Endorsements</div>
                  </div>
                  <div className="w-px h-14 bg-(--border-color)"></div>
                  <div className="text-center">
                    <div className="text-4xl font-black text-(--primary)">{profile.reputation_points}</div>
                    <div className="text-xs font-bold text-(--muted-fg) uppercase tracking-wider mt-1">Reputation</div>
                  </div>
                </div>
              </div>

              {/* Skills */}
              {skillsList.length > 0 && (
                <div className="glass-card p-8">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-(--muted-fg) mb-5 flex items-center gap-2">
                    <Code className="w-4 h-4" /> Skills & Expertise
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {skillsList.map((skill: string, i: number) => (
                      <span key={i} className="px-4 py-2 rounded-xl text-sm font-semibold bg-(--primary)/8 text-(--primary) border border-(--primary)/20">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Teacher: Research Interests */}
              {profile.role === 'TEACHER' && profile.research_interests && (
                <div className="glass-card p-8 border-t-4 border-indigo-500/50">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-indigo-500 mb-5 flex items-center gap-2">
                    <FlaskConical className="w-4 h-4" /> Research Interests
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {profile.research_interests.split(',').map((interest: string, i: number) => (
                      <span key={i} className="px-3 py-1.5 text-sm font-medium rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/20">
                        {interest.trim()}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Teacher: Publications */}
              {profile.role === 'TEACHER' && profile.publications && (
                <div className="glass-card p-8">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-(--muted-fg) mb-5 flex items-center gap-2">
                    <BookMarked className="w-4 h-4" /> Publications
                  </h3>
                  <p className="text-sm text-(--fg) leading-relaxed whitespace-pre-line">{profile.publications}</p>
                </div>
              )}

              {/* Teacher: Office Hours */}
              {profile.role === 'TEACHER' && profile.office_hours && (
                <div className="glass-card bg-(--primary)/5 p-8 border border-(--primary)/20">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-(--primary) mb-3 flex items-center gap-2">
                    <Calendar className="w-4 h-4" /> Office Hours
                  </h3>
                  <p className="font-semibold text-(--fg) text-lg">{profile.office_hours}</p>
                  <p className="text-xs font-medium text-(--muted-fg) mt-1">Available for student discussions.</p>
                </div>
              )}

              {/* Teacher: Awards */}
              {profile.role === 'TEACHER' && profile.awards_recognitions && (
                <div className="glass-card p-8 border-t-4 border-amber-500/50">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-amber-600 mb-5 flex items-center gap-2">
                    <Award className="w-4 h-4" /> Awards & Recognitions
                  </h3>
                  <p className="text-sm text-(--fg) leading-relaxed whitespace-pre-line">{profile.awards_recognitions}</p>
                </div>
              )}

              {/* Teacher: Teaching Philosophy */}
              {profile.role === 'TEACHER' && profile.teaching_philosophy && (
                <div className="glass-card p-8">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-(--muted-fg) mb-5 flex items-center gap-2">
                    <Sparkles className="w-4 h-4" /> Teaching Philosophy
                  </h3>
                  <p className="text-sm text-(--fg) leading-relaxed italic border-l-4 border-(--primary)/30 pl-4">&ldquo;{profile.teaching_philosophy}&rdquo;</p>
                </div>
              )}

              {/* Student: Academic Info */}
              {profile.role === 'STUDENT' && profile.current_semester && (
                <div className="glass-card p-8 border-t-4 border-emerald-500/50">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-emerald-500 mb-5 flex items-center gap-2">
                    <GraduationCap className="w-4 h-4" /> Academic Info
                  </h3>
                  <div className="flex items-center gap-6">
                    <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
                      <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r="45" fill="none" className="stroke-(--muted)" strokeWidth="8" />
                        <circle cx="50" cy="50" r="45" fill="none" className="stroke-emerald-500" strokeWidth="8" 
                          strokeDasharray={`${(profile.current_semester / 8) * 283} 283`} strokeLinecap="round" />
                      </svg>
                      <div className="flex flex-col items-center z-10">
                        <span className="text-2xl font-black text-emerald-500">{profile.current_semester}</span>
                        <span className="text-[9px] font-bold text-(--muted-fg) uppercase">Sem</span>
                      </div>
                    </div>
                    <div className="flex-1 space-y-2">
                      {profile.career_goals && (
                        <div>
                          <span className="text-xs font-bold text-(--muted-fg) uppercase block mb-1">Career Goal</span>
                          <p className="text-sm text-(--fg) font-medium">{profile.career_goals}</p>
                        </div>
                      )}
                      {profile.languages && (
                        <div>
                          <span className="text-xs font-bold text-(--muted-fg) uppercase block mb-1">Languages</span>
                          <p className="text-sm text-(--fg) font-medium">{profile.languages}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Student: Projects */}
              {profile.role === 'STUDENT' && profile.projects && (
                <div className="glass-card p-8">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-(--muted-fg) mb-5 flex items-center gap-2">
                    <Briefcase className="w-4 h-4" /> Projects
                  </h3>
                  <p className="text-sm text-(--fg) leading-relaxed whitespace-pre-line">{profile.projects}</p>
                </div>
              )}

              {/* Student: Achievements */}
              {profile.role === 'STUDENT' && profile.achievements && (
                <div className="glass-card p-8 border-t-4 border-amber-500/50">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-amber-600 mb-5 flex items-center gap-2">
                    <Star className="w-4 h-4" /> Achievements
                  </h3>
                  <p className="text-sm text-(--fg) leading-relaxed whitespace-pre-line">{profile.achievements}</p>
                </div>
              )}

              {/* Student: Certifications */}
              {profile.role === 'STUDENT' && profile.certifications && (
                <div className="glass-card p-8">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-(--muted-fg) mb-5 flex items-center gap-2">
                    <Award className="w-4 h-4" /> Certifications
                  </h3>
                  <p className="text-sm text-(--fg) leading-relaxed whitespace-pre-line">{profile.certifications}</p>
                </div>
              )}

              {/* Student: Extracurriculars */}
              {profile.role === 'STUDENT' && profile.extracurriculars && (
                <div className="glass-card p-8">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-(--muted-fg) mb-5 flex items-center gap-2">
                    <Zap className="w-4 h-4" /> Extracurriculars
                  </h3>
                  <p className="text-sm text-(--fg) leading-relaxed whitespace-pre-line">{profile.extracurriculars}</p>
                </div>
              )}

              {/* Student: Internship Experience */}
              {profile.role === 'STUDENT' && profile.internship_experience && (
                <div className="glass-card p-8 border-t-4 border-blue-500/50">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-blue-500 mb-5 flex items-center gap-2">
                    <Briefcase className="w-4 h-4" /> Internship Experience
                  </h3>
                  <p className="text-sm text-(--fg) leading-relaxed whitespace-pre-line">{profile.internship_experience}</p>
                </div>
              )}
            </div>
          )}

          {/* ---- BADGES TAB ---- */}
          {activeTab === 'BADGES' && (() => {
              const badgeDefs: { name: string; icon: any; bgColor: string; iconColor: string; glowBg: string; shadowColor: string; borderColor: string; mult: number; lockedReq: string }[] = [
                { name: 'First Post', icon: MessageCircleQuestion, bgColor: 'bg-amber-100 dark:bg-amber-500/20', iconColor: 'text-amber-600 dark:text-amber-400', glowBg: 'bg-amber-500/30', shadowColor: 'hover:shadow-amber-200/30 dark:hover:shadow-amber-500/10', borderColor: 'border-amber-400', mult: (profile.impact_metrics?.total_doubts || 0) >= 1 ? 1 : 0, lockedReq: 'Post your first doubt or idea' },
                { name: 'Helper', icon: Heart, bgColor: 'bg-pink-100 dark:bg-pink-500/20', iconColor: 'text-pink-600 dark:text-pink-400', glowBg: 'bg-pink-500/30', shadowColor: 'hover:shadow-pink-200/30 dark:hover:shadow-pink-500/10', borderColor: 'border-pink-400', mult: Math.min(Math.floor((profile.impact_metrics?.thanks_received || 0) / 5), 5), lockedReq: 'Receive 5 thanks from others' },
                { name: 'Scholar', icon: BookOpen, bgColor: 'bg-sky-100 dark:bg-sky-500/20', iconColor: 'text-sky-600 dark:text-sky-400', glowBg: 'bg-sky-500/30', shadowColor: 'hover:shadow-sky-200/30 dark:hover:shadow-sky-500/10', borderColor: 'border-sky-400', mult: Math.min(Math.floor((profile.impact_metrics?.total_resources || 0) / 3), 5), lockedReq: 'Share 3 notes or resources' },
                { name: 'Streak Master', icon: Flame, bgColor: 'bg-orange-100 dark:bg-orange-500/20', iconColor: 'text-orange-600 dark:text-orange-400', glowBg: 'bg-orange-500/30', shadowColor: 'hover:shadow-orange-200/30 dark:hover:shadow-orange-500/10', borderColor: 'border-orange-400', mult: (profile.current_streak || 0) >= 7 ? Math.min(Math.floor((profile.current_streak || 0) / 7), 5) : 0, lockedReq: 'Maintain a 7-day streak' },
                { name: 'Centurion', icon: Trophy, bgColor: 'bg-yellow-100 dark:bg-yellow-500/20', iconColor: 'text-yellow-600 dark:text-yellow-400', glowBg: 'bg-yellow-500/30', shadowColor: 'hover:shadow-yellow-200/30 dark:hover:shadow-yellow-500/10', borderColor: 'border-yellow-400', mult: (profile.reputation_points || 0) >= 100 ? 1 : 0, lockedReq: 'Reach 100 reputation points' },
                { name: 'Legend', icon: Star, bgColor: 'bg-purple-100 dark:bg-purple-500/20', iconColor: 'text-purple-600 dark:text-purple-400', glowBg: 'bg-purple-500/30', shadowColor: 'hover:shadow-purple-200/30 dark:hover:shadow-purple-500/10', borderColor: 'border-purple-400', mult: (profile.reputation_points || 0) >= 1000 ? 1 : 0, lockedReq: 'Reach 1000 reputation points' },
                { name: 'Mentor', icon: Users, bgColor: 'bg-teal-100 dark:bg-teal-500/20', iconColor: 'text-teal-600 dark:text-teal-400', glowBg: 'bg-teal-500/30', shadowColor: 'hover:shadow-teal-200/30 dark:hover:shadow-teal-500/10', borderColor: 'border-teal-400', mult: profile.mentorship_status === 'AVAILABLE' ? 1 : 0, lockedReq: 'Set mentorship status to Available' },
                { name: 'Networker', icon: Share2, bgColor: 'bg-indigo-100 dark:bg-indigo-500/20', iconColor: 'text-indigo-600 dark:text-indigo-400', glowBg: 'bg-indigo-500/30', shadowColor: 'hover:shadow-indigo-200/30 dark:hover:shadow-indigo-500/10', borderColor: 'border-indigo-400', mult: socialLinks.length >= 3 ? 1 : 0, lockedReq: 'Add 3+ social links' },
              ];
              const activeBadges = badgeDefs;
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

          {/* ---- COURSES TAB ---- */}
          {activeTab === 'COURSES' && (
            <div className="glass-card p-8">
              <h3 className="text-xs font-bold uppercase tracking-widest text-(--muted-fg) mb-6 flex items-center gap-2">
                <BookOpen className="w-4 h-4" /> {profile.role === 'TEACHER' ? 'Subjects Taught' : 'Enrolled Courses'}
              </h3>
              {profile.role === 'STUDENT' && profile.enrolledCourses && profile.enrolledCourses.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {profile.enrolledCourses.map((course: any) => (
                    <div key={course.id} className="p-5 rounded-xl bg-(--muted)/20 border border-(--border-color) hover:border-(--primary)/50 hover:bg-(--muted)/30 transition-all group">
                      <div className="flex items-start justify-between mb-2">
                        <span className="text-xs font-bold text-(--primary) bg-(--primary)/10 px-2.5 py-1 rounded-md uppercase">{course.course_code}</span>
                      </div>
                      <h4 className="font-bold text-(--fg) text-base mb-1 group-hover:text-(--primary) transition-colors">{course.name}</h4>
                      <p className="text-xs text-(--muted-fg)">{course.department} · Prof. {course.faculty_name}</p>
                    </div>
                  ))}
                </div>
              ) : profile.role === 'TEACHER' && profile.subjectsTaught && profile.subjectsTaught.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {profile.subjectsTaught.map((subject: any) => (
                    <div key={subject.id} className="p-5 rounded-xl bg-(--muted)/20 border border-(--border-color) hover:border-(--primary)/50 hover:bg-(--muted)/30 transition-all group">
                      <div className="flex items-start justify-between mb-2">
                        <span className="text-xs font-bold text-(--primary) bg-(--primary)/10 px-2.5 py-1 rounded-md uppercase">{subject.course_code}</span>
                        <span className="text-xs font-semibold text-(--muted-fg)">
                          <Users className="w-3 h-3 inline mr-1" />{subject.student_count} students
                        </span>
                      </div>
                      <h4 className="font-bold text-(--fg) text-base mb-1 group-hover:text-(--primary) transition-colors">{subject.name}</h4>
                      <p className="text-xs text-(--muted-fg)">{subject.department}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-16 text-center">
                  <BookOpen className="w-12 h-12 text-(--muted-fg)/30 mx-auto mb-4" />
                  <p className="text-(--muted-fg) font-medium">No courses to display.</p>
                </div>
              )}
            </div>
          )}

          {/* ---- ACTIVITY TAB ---- */}
          {activeTab === 'ACTIVITY' && (
            <div className="glass-card p-8">
              <h3 className="text-xs font-bold uppercase tracking-widest text-(--muted-fg) mb-6 flex items-center gap-2">
                <Clock className="w-4 h-4" /> Recent Activity
              </h3>
              {profile.recentActivity && profile.recentActivity.length > 0 ? (
                <div className="relative pl-8 space-y-0">
                  <div className="absolute left-3.5 top-2 bottom-2 w-px bg-(--border-color)"></div>
                  {profile.recentActivity.map((act: any, i: number) => {
                    const Icon = activityIcons[act.action_type] || Activity;
                    const labels: Record<string, string> = {
                      VIEW_NOTE: 'Viewed a note',
                      WATCH_VIDEO: 'Watched a video',
                      ASK_DOUBT: 'Asked a doubt',
                      ANSWER_DOUBT: 'Answered a doubt',
                      TAKE_QUIZ: 'Took a quiz',
                      POMODORO: 'Pomodoro session',
                    };
                    return (
                      <div key={i} className="relative flex items-center gap-4 py-4">
                        <div className="absolute -left-8 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-(--card) border-2 border-(--border-color) flex items-center justify-center z-10">
                          <Icon className="w-3.5 h-3.5 text-(--primary)" />
                        </div>
                        <div className="flex-1 flex items-center justify-between">
                          <span className="text-sm font-semibold text-(--fg)">{labels[act.action_type] || act.action_type}</span>
                          <span className="text-xs text-(--muted-fg)">
                            {new Date(act.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-16 text-center">
                  <Activity className="w-12 h-12 text-(--muted-fg)/30 mx-auto mb-4" />
                  <p className="text-(--muted-fg) font-medium">No recent activity to show.</p>
                </div>
              )}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

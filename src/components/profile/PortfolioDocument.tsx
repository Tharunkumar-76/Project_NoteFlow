import React from 'react';
import { Award, BookOpen, Briefcase, GraduationCap, Heart, MapPin, Trophy } from 'lucide-react';

interface ProfileData {
  name: string;
  role: string;
  department: string | null;
  bio: string | null;
  skills: string | null;
  projects?: string | null;
  certifications?: string | null;
  achievements?: string | null;
  reputation_points: number;
  avatar_url: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  website_url: string | null;
  impact_metrics?: {
    total_doubts?: number;
    thanks_received?: number;
  };
}

// Ensure html2canvas doesn't fail on oklch/lab default colors by injecting exact hex styles.
const forceHexStyles = `
  #portfolio-document, #portfolio-document * {
    border-color: #e5e7eb !important;
    background-color: transparent;
  }
  #portfolio-document { background-color: #ffffff !important; }
`;

export default function PortfolioDocument({ profile }: { profile: ProfileData }) {
  if (!profile) return null;

  const skillsList = profile.skills ? profile.skills.split(',').map(s => s.trim()).filter(Boolean) : [];

  return (
    <div 
      id="portfolio-document" 
      className="p-10 w-[800px] absolute top-[-9999px] left-[-9999px] z-[-1]"
      style={{ fontFamily: 'sans-serif', backgroundColor: '#ffffff', color: '#000000' }}
    >
      <style>{forceHexStyles}</style>
      
      <div className="pb-6 mb-8 flex items-end justify-between" style={{ borderBottom: '4px solid #2563eb' }}>
        <div className="flex gap-6 items-center">
            {profile.avatar_url && (
                <img src={profile.avatar_url} alt="Avatar" className="w-24 h-24 rounded-full" style={{ border: '1px solid #e5e7eb' }} crossOrigin="anonymous" />
            )}
            <div>
                <h1 className="text-4xl font-black m-0 leading-none" style={{ color: '#111827' }}>{profile.name}</h1>
                <p className="text-xl font-bold mt-2" style={{ color: '#2563eb' }}>{profile.department || 'Student'}</p>
                <div className="flex gap-3 text-sm mt-2" style={{ color: '#6b7280' }}>
                    {profile.linkedin_url && <span>LinkedIn: {profile.linkedin_url}</span>}
                    {profile.github_url && <span>GitHub: {profile.github_url}</span>}
                </div>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-8">
        <div className="col-span-2 space-y-8">
            {profile.bio && (
                <section>
                    <h2 className="text-xl font-bold pb-2 mb-4 flex items-center gap-2" style={{ borderBottom: '2px solid #e5e7eb', color: '#1f2937' }}>
                        <Award className="w-5 h-5" style={{ color: '#1f2937' }}/> About Me
                    </h2>
                    <p className="leading-relaxed text-sm" style={{ color: '#374151' }}>{profile.bio}</p>
                </section>
            )}

            {profile.projects && (
                <section>
                    <h2 className="text-xl font-bold pb-2 mb-4 flex items-center gap-2" style={{ borderBottom: '2px solid #e5e7eb', color: '#1f2937' }}>
                        <Briefcase className="w-5 h-5" style={{ color: '#1f2937' }}/> Key Projects
                    </h2>
                    <div className="leading-relaxed text-sm whitespace-pre-wrap" style={{ color: '#374151' }}>
                        {profile.projects}
                    </div>
                </section>
            )}

            {profile.achievements && (
                <section>
                    <h2 className="text-xl font-bold pb-2 mb-4 flex items-center gap-2" style={{ borderBottom: '2px solid #e5e7eb', color: '#1f2937' }}>
                        <Trophy className="w-5 h-5" style={{ color: '#1f2937' }}/> Achievements & Verified Solutions
                    </h2>
                    <div className="leading-relaxed text-sm whitespace-pre-wrap" style={{ color: '#374151' }}>
                        {profile.achievements}
                    </div>
                </section>
            )}
        </div>

        <div className="col-span-1 space-y-8">
            <section>
                <h2 className="text-lg font-bold pb-2 mb-4" style={{ borderBottom: '2px solid #e5e7eb', color: '#1f2937' }}>
                    Community Impact
                </h2>
                <div className="p-4 rounded-xl space-y-3" style={{ backgroundColor: '#eff6ff' }}>
                    <div className="flex justify-between items-center text-sm">
                        <span className="font-semibold" style={{ color: '#4b5563' }}>Karma Points</span>
                        <span className="font-black" style={{ color: '#2563eb' }}>{profile.reputation_points}</span>
                    </div>
                    {profile.impact_metrics?.total_doubts !== undefined && (
                        <div className="flex justify-between items-center text-sm">
                            <span className="font-semibold" style={{ color: '#4b5563' }}>Doubts Solved</span>
                            <span className="font-bold" style={{ color: '#111827' }}>{profile.impact_metrics.total_doubts}</span>
                        </div>
                    )}
                    {profile.impact_metrics?.thanks_received !== undefined && (
                        <div className="flex justify-between items-center text-sm">
                            <span className="font-semibold" style={{ color: '#4b5563' }}>Thanks Received</span>
                            <span className="font-bold" style={{ color: '#111827' }}>{profile.impact_metrics.thanks_received}</span>
                        </div>
                    )}
                </div>
            </section>

            {skillsList.length > 0 && (
                <section>
                    <h2 className="text-lg font-bold pb-2 mb-4" style={{ borderBottom: '2px solid #e5e7eb', color: '#1f2937' }}>
                        Technical Skills
                    </h2>
                    <div className="flex flex-wrap gap-2">
                        {skillsList.map((skill, i) => (
                            <span key={i} className="px-2 py-1 rounded text-xs font-semibold" style={{ backgroundColor: '#f3f4f6', border: '1px solid #e5e7eb', color: '#374151' }}>
                                {skill}
                            </span>
                        ))}
                    </div>
                </section>
            )}
            
            {profile.certifications && (
                <section>
                    <h2 className="text-lg font-bold pb-2 mb-4" style={{ borderBottom: '2px solid #e5e7eb', color: '#1f2937' }}>
                        Certifications
                    </h2>
                    <div className="leading-relaxed text-sm whitespace-pre-wrap" style={{ color: '#374151' }}>
                        {profile.certifications}
                    </div>
                </section>
            )}
        </div>
      </div>
      
      <div className="mt-12 pt-6 text-center text-xs font-medium" style={{ borderTop: '1px solid #e5e7eb', color: '#9ca3af' }}>
        Generated by NoteFlow • Academic Portfolio • {new Date().toLocaleDateString()}
      </div>
    </div>
  );
}

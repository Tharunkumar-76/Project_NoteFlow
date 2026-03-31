import { NextResponse } from 'next/server';
import { getSession, createSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const userId = session.id;
    const body = await req.json();
    const { 
      name, bio, github_url, linkedin_url, twitter_url, website_url, 
      skills, study_goal, office_hours, mentorship_status, avatar_url,
      scopus_id, google_scholar_url, publications, research_interests, ongoing_projects,
      education_background, awards_recognitions, teaching_philosophy, availability_status,
      patents, speaking_engagements, professional_memberships, consultancy_work, subjects_taught_historically,
      projects, certifications, achievements, resume_url, portfolio_url,
      current_semester, career_goals, extracurriculars, preferred_roles,
      internship_experience, competitions, languages, volunteer_work, study_preferences
    } = body;

    // Basic validation
    if (!name || name.trim().length === 0) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    // Update user profile using Prisma
    await prisma.users.update({
      where: { id: userId },
      data: {
        name,
        bio: bio || null,
        github_url: github_url || null,
        linkedin_url: linkedin_url || null,
        twitter_url: twitter_url || null,
        website_url: website_url || null,
        skills: skills || null,
        study_goal: study_goal || null,
        office_hours: office_hours || null,
        mentorship_status: (mentorship_status as any) || 'NONE',
        avatar_url: avatar_url || null,
        scopus_id: scopus_id || null,
        google_scholar_url: google_scholar_url || null,
        publications: publications || null,
        research_interests: research_interests || null,
        ongoing_projects: ongoing_projects || null,
        education_background: education_background || null,
        awards_recognitions: awards_recognitions || null,
        teaching_philosophy: teaching_philosophy || null,
        availability_status: availability_status || null,
        patents: patents || null,
        speaking_engagements: speaking_engagements || null,
        professional_memberships: professional_memberships || null,
        consultancy_work: consultancy_work || null,
        subjects_taught_historically: subjects_taught_historically || null,
        projects: projects || null,
        certifications: certifications || null,
        achievements: achievements || null,
        resume_url: resume_url || null,
        portfolio_url: portfolio_url || null,
        current_semester: current_semester ? parseInt(current_semester) : null,
        career_goals: career_goals || null,
        extracurriculars: extracurriculars || null,
        preferred_roles: preferred_roles || null,
        internship_experience: internship_experience || null,
        competitions: competitions || null,
        languages: languages || null,
        volunteer_work: volunteer_work || null,
        study_preferences: study_preferences || null,
      }
    });

    // Refresh the session token with the potentially updated avatar_url and name
    await createSession({
      ...session,
      name,
      avatar_url: avatar_url || null,
    } as any);


    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully'
    });

  } catch (error: any) {
    console.error('Profile update error:', error.message);
    return NextResponse.json({ error: 'Server error updating profile' }, { status: 500 });
  }
}


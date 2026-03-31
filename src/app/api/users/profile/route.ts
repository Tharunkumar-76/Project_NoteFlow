import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { getSectionForUser } from '@/lib/excel';

interface ActivityItem {
  id: number;
  title: string;
  type: 'DOUBT' | 'IDEA' | 'NOTE' | 'VIDEO';
  created_at: string;
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const userId = session.id;

    // Fetch user details with Prisma
    const userRow = await prisma.users.findUnique({
      where: { id: userId },
      select: {
        id: true,
        user_id: true,
        name: true,
        role: true,
        department: true,
        reputation_points: true,
        created_at: true,
        avatar_url: true,
        bio: true,
        github_url: true,
        linkedin_url: true,
        twitter_url: true,
        website_url: true,
        skills: true,
        study_goal: true,
        office_hours: true,
        endorsements: true,
        current_streak: true,
        mentorship_status: true,
        scopus_id: true,
        google_scholar_url: true,
        publications: true,
        research_interests: true,
        ongoing_projects: true,
        education_background: true,
        awards_recognitions: true,
        teaching_philosophy: true,
        availability_status: true,
        patents: true,
        speaking_engagements: true,
        professional_memberships: true,
        consultancy_work: true,
        subjects_taught_historically: true,
        projects: true,
        certifications: true,
        achievements: true,
        resume_url: true,
        portfolio_url: true,
        current_semester: true,
        career_goals: true,
        extracurriculars: true,
        preferred_roles: true,
        internship_experience: true,
        competitions: true,
        languages: true,
        volunteer_work: true,
        study_preferences: true,
      }
    });

    if (!userRow) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    // Fetch enrollments (courses this student takes, or courses this teacher teaches)
    let enrollments: { id: number; course_code: string; name: string; department: string | null; section: string | null }[] = [];
    if (session.role === 'STUDENT') {
      const dbEnrollments = await prisma.enrollments.findMany({
        where: { student_id: userId },
        include: { subjects: true }
      });
      enrollments = dbEnrollments.filter(e => e.subjects).map(e => ({
        id: e.subjects.id,
        course_code: e.subjects.course_code,
        name: e.subjects.name,
        department: e.subjects.department,
        section: e.subjects.section
      }));
    } else {
      enrollments = await prisma.subjects.findMany({
        where: { faculty_id: userId },
        select: { id: true, course_code: true, name: true, department: true, section: true }
      });
    }

    // Fetch user activity for the Heatmap & Recent Feed
    const [doubts, ideas, notes, videos] = await Promise.all([
      prisma.doubts.findMany({ where: { asked_by: userId }, select: { id: true, title: true, created_at: true }, orderBy: { created_at: 'desc' }, take: 50 }),
      prisma.ideas.findMany({ where: { author_id: userId }, select: { id: true, title: true, created_at: true }, orderBy: { created_at: 'desc' }, take: 50 }),
      prisma.notes.findMany({ where: { uploaded_by: userId }, select: { id: true, title: true, created_at: true }, orderBy: { created_at: 'desc' }, take: 50 }),
      prisma.videos.findMany({ where: { uploaded_by: userId }, select: { id: true, title: true, created_at: true }, orderBy: { created_at: 'desc' }, take: 50 })
    ]);

    const mappedDoubts = doubts.map(d => ({ id: d.id, title: d.title || 'Untitled', type: 'DOUBT' as const, created_at: (d.created_at || new Date()).toISOString() }));
    const mappedIdeas = ideas.map(i => ({ id: i.id, title: i.title || 'Untitled', type: 'IDEA' as const, created_at: (i.created_at || new Date()).toISOString() }));
    const mappedNotes = notes.map(n => ({ id: n.id, title: n.title, type: 'NOTE' as const, created_at: (n.created_at || new Date()).toISOString() }));
    const mappedVideos = videos.map(v => ({ id: v.id, title: v.title, type: 'VIDEO' as const, created_at: (v.created_at || new Date()).toISOString() }));

    const ideasThanksResult = await prisma.ideas.aggregate({ _sum: { upvotes: true }, where: { author_id: userId } });
    const answersThanksResult = await prisma.doubt_answers.aggregate({ _sum: { upvotes: true }, where: { answered_by: userId } });
    const thanks_received = Number(ideasThanksResult._sum.upvotes || 0) + Number(answersThanksResult._sum.upvotes || 0);

    const allActivity: ActivityItem[] = [...mappedDoubts, ...mappedIdeas, ...mappedNotes, ...mappedVideos]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const recentActivity = allActivity.slice(0, 5);

    // Calculate Heatmap Data (count of activities per day)
    const heatmapData: Record<string, number> = {};
    allActivity.forEach(activity => {
      // Extract YYYY-MM-DD
      const dateStr = activity.created_at.split('T')[0];
      heatmapData[dateStr] = (heatmapData[dateStr] || 0) + 1;
    });

    // Calculate Impact Metrics
    // For simplicity, we estimate students helped by (reputation points / 2) + endorsements
    const students_helped = Math.floor((userRow.reputation_points || 0) / 2) + (userRow.endorsements || 0);
    
    // Calculate Dynamic Badges based on thresholds
    const badges = [];
    if ((userRow.reputation_points || 0) > 100) badges.push({ id: 'top-contributor', name: 'Top Contributor', icon: 'Trophy' });
    if (doubts.length >= 5) badges.push({ id: 'curious-mind', name: 'Curious Mind', icon: 'MessageCircleQuestion' });
    if (notes.length + videos.length >= 3) badges.push({ id: 'resource-sharer', name: 'Resource Sharer', icon: 'Share2' });
    if (badges.length === 0) badges.push({ id: 'early-adopter', name: 'Early Adopter', icon: 'Sparkles' }); // Default

    // Showcase Items (simulated: just grab top 3 fastest growing/recent)
    const showcase = allActivity.slice(0, 3);

    const section = getSectionForUser(userRow.user_id);

    const animationsSetting = await prisma.platform_settings.findUnique({
      where: { setting_key: 'profile_animations_enabled' }
    });
    const profileAnimationsEnabled = animationsSetting?.setting_value !== 'false';

    return NextResponse.json({
      success: true,
      profile: {
        ...userRow,
        profileAnimationsEnabled,
        section,
        enrollments,
        recentActivity,
        heatmapData,
        impact_metrics: {
          students_helped,
          total_resources: notes.length + videos.length,
          total_doubts: doubts.length,
          thanks_received,
        },
        badges,
        showcase
      }
    });

  } catch (error: unknown) {
    if (error instanceof Error) {
        console.error('Profile fetch error:', error.message);
    } else {
        console.error('Profile fetch error:', error);
    }
    return NextResponse.json({ error: 'Server error fetching profile' }, { status: 500 });
  }
}


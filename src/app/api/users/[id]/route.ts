import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

// Safely convert BigInt values to Numbers for JSON serialization
const safeStringify = (obj: any) =>
  JSON.parse(
    JSON.stringify(obj, (_key, value) => {
      if (typeof value === 'bigint') return Number(value);
      return value;
    })
  );

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const userId = parseInt(id, 10);
  if (isNaN(userId)) return NextResponse.json({ error: 'Invalid user ID' }, { status: 400 });

  try {
    const PUBLIC_FIELDS = `id, user_id, name, role, department, reputation_points, avatar_url, created_at, bio, github_url, linkedin_url, twitter_url, website_url, skills, study_goal, office_hours, endorsements, current_streak, mentorship_status, scopus_id, google_scholar_url, publications, research_interests, ongoing_projects, education_background, awards_recognitions, teaching_philosophy, availability_status, patents, speaking_engagements, professional_memberships, consultancy_work, subjects_taught_historically, projects, certifications, achievements, resume_url, portfolio_url, current_semester, career_goals, extracurriculars, preferred_roles, internship_experience, competitions, languages, volunteer_work, study_preferences`;
    
    const users: any[] = await query(
      `SELECT ${PUBLIC_FIELDS} FROM users WHERE id = ? LIMIT 1`,
      [userId]
    );

    if (!users || users.length === 0) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const user = users[0];

    // Get impact metrics
    const thanksReceived: any[] = await query(
      `SELECT COUNT(*) as cnt FROM reputation_log WHERE user_id = ? AND reason LIKE '%thank%'`,
      [userId]
    );
    const totalResources: any[] = await query(
      `SELECT 
        (SELECT COUNT(*) FROM notes WHERE uploaded_by = ?) + 
        (SELECT COUNT(*) FROM videos WHERE uploaded_by = ?) as cnt`,
      [userId, userId]
    );
    const answersGiven: any[] = await query(
      `SELECT COUNT(*) as cnt FROM doubt_answers WHERE answered_by = ?`,
      [userId]
    );

    const totalDoubts: any[] = await query(
      `SELECT COUNT(*) as cnt FROM doubts WHERE asked_by = ?`,
      [userId]
    );

    // Get rank
    const countAbove: any[] = await query(
      `SELECT COUNT(*) as cnt FROM users WHERE reputation_points > ? AND role IN ('STUDENT','TEACHER')`,
      [Number(user.reputation_points) || 0]
    );
    const rank = Number(countAbove[0]?.cnt || 0) + 1;

    const totalUsers: any[] = await query(
      `SELECT COUNT(*) as cnt FROM users WHERE role IN ('STUDENT','TEACHER')`,
      []
    );
    const total = Number(totalUsers[0]?.cnt) || 1;
    const percentile = Math.round(((total - rank) / total) * 100);

    // Get enrolled courses (for students)
    let enrolledCourses: any[] = [];
    if (user.role === 'STUDENT') {
      enrolledCourses = await query(
        `SELECT s.id, s.course_code, s.name, s.department, u.name as faculty_name
         FROM enrollments e
         JOIN subjects s ON e.subject_id = s.id
         JOIN users u ON s.faculty_id = u.id
         WHERE e.student_id = ?
         ORDER BY s.name`,
        [userId]
      );
    }

    // Get subjects taught (for teachers)
    let subjectsTaught: any[] = [];
    if (user.role === 'TEACHER') {
      subjectsTaught = await query(
        `SELECT s.id, s.course_code, s.name, s.department,
                (SELECT COUNT(*) FROM enrollments WHERE subject_id = s.id) as student_count
         FROM subjects s WHERE s.faculty_id = ?
         ORDER BY s.name`,
        [userId]
      );
    }

    // Get recent activity
    const recentActivity: any[] = await query(
      `SELECT action_type, created_at FROM activity_log 
       WHERE user_id = ? ORDER BY created_at DESC LIMIT 10`,
      [userId]
    );

    // Get badges (reputation log summary)
    const badgeSummary: any[] = await query(
      `SELECT reason, SUM(points) as total_points, COUNT(*) as count 
       FROM reputation_log WHERE user_id = ?
       GROUP BY reason ORDER BY total_points DESC LIMIT 10`,
      [userId]
    );

    return NextResponse.json(safeStringify({
      success: true,
      profile: {
        ...user,
        reputation_points: user.reputation_points || 0,
        current_streak: user.current_streak || 0,
        endorsements: user.endorsements || 0,
        impact_metrics: {
          thanks_received: Number(thanksReceived[0]?.cnt) || 0,
          total_resources: Number(totalResources[0]?.cnt) || 0,
          answers_given: Number(answersGiven[0]?.cnt) || 0,
          total_doubts: Number(totalDoubts[0]?.cnt) || 0,
        },
        rank,
        percentile,
        enrolledCourses,
        subjectsTaught,
        recentActivity,
        badgeSummary,
      }
    }));
  } catch (error: any) {
    console.error('Public profile error:', error);
    return NextResponse.json({ error: 'Failed to load profile' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch all users with their activity counts
    const allUsers = await prisma.users.findMany({
      select: {
        id: true,
        name: true,
        avatar_url: true,
        reputation_points: true,
        current_streak: true,
        mentorship_status: true,
        github_url: true,
        linkedin_url: true,
        twitter_url: true,
        website_url: true,
      }
    });

    const totalUsers = allUsers.length;
    if (totalUsers === 0) {
      return NextResponse.json({ success: true, badges: [], topHolders: [], totalUsers: 0 });
    }

    // Fetch activity counts per user
    const [doubtCounts, noteCounts, videoCounts, thanksCounts, answersThanksCounts] = await Promise.all([
      prisma.doubts.groupBy({ by: ['asked_by'], _count: { id: true } }),
      prisma.notes.groupBy({ by: ['uploaded_by'], _count: { id: true } }),
      prisma.videos.groupBy({ by: ['uploaded_by'], _count: { id: true } }),
      prisma.ideas.groupBy({ by: ['author_id'], _sum: { upvotes: true } }),
      prisma.doubt_answers.groupBy({ by: ['answered_by'], _sum: { upvotes: true } }),
    ]);

    // Build lookup maps
    const userDoubts = new Map(doubtCounts.map(d => [d.asked_by, d._count.id]));
    const userNotes = new Map(noteCounts.map(n => [n.uploaded_by, n._count.id]));
    const userVideos = new Map(videoCounts.map(v => [v.uploaded_by, v._count.id]));
    const userIdeasThanks = new Map(thanksCounts.map(t => [t.author_id, Number(t._sum.upvotes || 0)]));
    const userAnswersThanks = new Map(answersThanksCounts.map(a => [a.answered_by, Number(a._sum.upvotes || 0)]));

    // Social link count helper
    const getSocialCount = (u: typeof allUsers[0]) => {
      let count = 0;
      if (u.github_url) count++;
      if (u.linkedin_url) count++;
      if (u.twitter_url) count++;
      if (u.website_url) count++;
      return count;
    };

    // Badge definitions with unlock check functions
    const badgeDefs = [
      {
        id: 'first-post',
        name: 'First Post',
        criteria: 'Post your first doubt or idea',
        color: 'amber',
        check: (u: typeof allUsers[0]) => (userDoubts.get(u.id) || 0) >= 1,
      },
      {
        id: 'helper',
        name: 'Helper',
        criteria: 'Receive 5 thanks from others',
        color: 'pink',
        check: (u: typeof allUsers[0]) => {
          const thanks = (userIdeasThanks.get(u.id) || 0) + (userAnswersThanks.get(u.id) || 0);
          return thanks >= 5;
        },
      },
      {
        id: 'scholar',
        name: 'Scholar',
        criteria: 'Share 3 notes or resources',
        color: 'sky',
        check: (u: typeof allUsers[0]) => ((userNotes.get(u.id) || 0) + (userVideos.get(u.id) || 0)) >= 3,
      },
      {
        id: 'streak-master',
        name: 'Streak Master',
        criteria: 'Maintain a 7-day streak',
        color: 'orange',
        check: (u: typeof allUsers[0]) => (u.current_streak || 0) >= 7,
      },
      {
        id: 'centurion',
        name: 'Centurion',
        criteria: 'Reach 100 reputation points',
        color: 'yellow',
        check: (u: typeof allUsers[0]) => (u.reputation_points || 0) >= 100,
      },
      {
        id: 'legend',
        name: 'Legend',
        criteria: 'Reach 1000 reputation points',
        color: 'purple',
        check: (u: typeof allUsers[0]) => (u.reputation_points || 0) >= 1000,
      },
      {
        id: 'mentor',
        name: 'Mentor',
        criteria: 'Set mentorship status to Available',
        color: 'teal',
        check: (u: typeof allUsers[0]) => u.mentorship_status === 'AVAILABLE',
      },
      {
        id: 'networker',
        name: 'Networker',
        criteria: 'Add 3+ social links',
        color: 'indigo',
        check: (u: typeof allUsers[0]) => getSocialCount(u) >= 3,
      },
    ];

    // Calculate per-badge stats
    const badgeStats = badgeDefs.map(badge => {
      const unlockedUsers = allUsers.filter(u => badge.check(u));
      const unlockCount = unlockedUsers.length;
      const unlockPercent = totalUsers > 0 ? Math.round((unlockCount / totalUsers) * 100) : 0;

      // Rarity based on unlock percentage
      let rarity: string;
      if (unlockPercent >= 50) rarity = 'Common';
      else if (unlockPercent >= 25) rarity = 'Uncommon';
      else if (unlockPercent >= 10) rarity = 'Rare';
      else if (unlockPercent >= 5) rarity = 'Epic';
      else rarity = 'Legendary';

      return {
        id: badge.id,
        name: badge.name,
        criteria: badge.criteria,
        color: badge.color,
        unlockCount,
        unlockPercent,
        rarity,
      };
    });

    // Calculate per-user badge counts for top holders
    const userBadgeCounts = allUsers.map(u => {
      const count = badgeDefs.filter(b => b.check(u)).length;
      return { id: u.id, name: u.name, avatar_url: u.avatar_url, badgeCount: count, reputation: u.reputation_points || 0 };
    });

    const topHolders = userBadgeCounts
      .sort((a, b) => b.badgeCount - a.badgeCount || b.reputation - a.reputation)
      .slice(0, 3);

    const totalBadgesEarned = userBadgeCounts.reduce((sum, u) => sum + u.badgeCount, 0);
    const avgBadgesPerUser = totalUsers > 0 ? (totalBadgesEarned / totalUsers).toFixed(1) : '0';
    const rarestBadge = [...badgeStats].sort((a, b) => a.unlockPercent - b.unlockPercent)[0];

    return NextResponse.json({
      success: true,
      badges: badgeStats,
      topHolders,
      totalUsers,
      totalBadgesEarned,
      avgBadgesPerUser,
      rarestBadge: rarestBadge ? { name: rarestBadge.name, percent: rarestBadge.unlockPercent } : null,
    });
  } catch (error) {
    console.error('Badge stats error:', error);
    return NextResponse.json({ error: 'Failed to fetch badge stats' }, { status: 500 });
  }
}

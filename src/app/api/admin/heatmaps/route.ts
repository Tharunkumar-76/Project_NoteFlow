import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { HttpError } from '@/lib/errors';

export async function GET() {
  try {
    await requireAdmin();

    const now = new Date();

    // Daily activity counts for last 365 days
    const yearAgo = new Date(now);
    yearAgo.setFullYear(yearAgo.getFullYear() - 1);
    yearAgo.setHours(0, 0, 0, 0);

    const dailyLogs = await prisma.activity_log.findMany({
      where: { created_at: { gte: yearAgo } },
      select: { created_at: true }
    });

    // Build daily counts map
    const dailyCounts: Record<string, number> = {};
    let totalActivities = 0;
    dailyLogs.forEach(log => {
      if (!log.created_at) return;
      const dateStr = log.created_at.toISOString().split('T')[0];
      dailyCounts[dateStr] = (dailyCounts[dateStr] || 0) + 1;
      totalActivities++;
    });

    // Generate 365-day array
    const dailyData: { date: string; count: number }[] = [];
    for (let i = 364; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      dailyData.push({ date: dateStr, count: dailyCounts[dateStr] || 0 });
    }

    // Hourly heatmap for current week (7 days × 24 hours)
    const weekAgo = new Date(now);
    weekAgo.setDate(weekAgo.getDate() - 7);
    weekAgo.setHours(0, 0, 0, 0);

    const weekLogs = await prisma.activity_log.findMany({
      where: { created_at: { gte: weekAgo } },
      select: { created_at: true }
    });

    // 7×24 grid (day 0=Sun..6=Sat, hour 0..23)
    const hourlyGrid: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0));
    weekLogs.forEach(log => {
      if (!log.created_at) return;
      const d = new Date(log.created_at);
      const day = d.getDay();
      const hour = d.getHours();
      hourlyGrid[day][hour]++;
    });

    // Summary stats
    const counts = dailyData.map(d => d.count);
    const maxDay = dailyData.reduce((a, b) => a.count > b.count ? a : b, { date: '', count: 0 });
    const activeDays = counts.filter(c => c > 0).length;

    // Find busiest hour
    let busiestHour = 0;
    let maxHourCount = 0;
    for (let h = 0; h < 24; h++) {
      let total = 0;
      for (let d = 0; d < 7; d++) total += hourlyGrid[d][h];
      if (total > maxHourCount) { maxHourCount = total; busiestHour = h; }
    }

    return NextResponse.json({
      dailyData,
      hourlyGrid,
      summary: {
        totalActivities,
        activeDays,
        busiestDate: maxDay.date,
        busiestDateCount: maxDay.count,
        busiestHour,
        averageDaily: activeDays > 0 ? Math.round(totalActivities / activeDays) : 0,
        maxDaily: Math.max(...counts),
      }
    });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Heatmaps API Error:', error);
    return NextResponse.json({ error: 'Failed to fetch heatmap data' }, { status: 500 });
  }
}

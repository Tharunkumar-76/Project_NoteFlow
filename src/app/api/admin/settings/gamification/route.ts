import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { HttpError } from '@/lib/errors';
import prisma from '@/lib/prisma';
import { logAdminAction } from '../../audit/route';

export async function GET() {
  try {
    await requireAdmin();

    const keys = [
       'points_note_upload', 
       'points_doubt_ask', 
       'points_doubt_answer', 
       'points_event_attend',
       'points_daily_login',
       'streak_multiplier_enabled',
       'streak_threshold_days',
       'profile_animations_enabled'
    ];
    
    const rows = await prisma.platform_settings.findMany({
      where: { setting_key: { in: keys } }
    });

    const data: Record<string, string> = {};
    rows.forEach(r => {
      data[r.setting_key] = r.setting_value;
    });

    return NextResponse.json(data);
  } catch (err) {
    if (err instanceof HttpError) return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: 'Failed to fetch gamification settings' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json();

    const ops = [];
    for (const [key, value] of Object.entries(body)) {
      if (typeof value === 'string') {
        ops.push(
          prisma.platform_settings.upsert({
            where: { setting_key: key },
            update: { setting_value: value },
            create: { setting_key: key, setting_value: value }
          })
        );
      }
    }

    await prisma.$transaction(ops);
    
    await logAdminAction(admin.id, 'UPDATED_GAMIFICATION', 'Updated economy and rewards rules.');

    return NextResponse.json({ success: true });
  } catch (err) {
    if (err instanceof HttpError) return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: 'Failed to update gamification settings' }, { status: 500 });
  }
}

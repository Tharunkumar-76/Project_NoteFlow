import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { HttpError } from '@/lib/errors';
import prisma from '@/lib/prisma';
import { logAdminAction } from '../../audit/route';

export async function GET() {
  try {
    await requireAdmin();

    const keys = ['moderation_banned_words', 'moderation_ai_guard', 'moderation_auto_ban_threshold'];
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
    return NextResponse.json({ error: 'Failed to fetch' }, { status: 500 });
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
    
    await logAdminAction(admin.id, 'UPDATED_MODERATION_RULES', 'Updated platform AI and moderation filters.');

    return NextResponse.json({ success: true });
  } catch (err) {
    if (err instanceof HttpError) return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: 'Failed to update' }, { status: 500 });
  }
}

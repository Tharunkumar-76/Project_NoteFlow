import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { logAdminAction } from '../audit/route';
import { HttpError } from '@/lib/errors';

export async function GET() {
  try {
    await requireAdmin();

    const row = await prisma.platform_settings.findUnique({
      where: { setting_key: 'automation_rules' }
    });

    let rules = [];
    if (row && row.setting_value) {
       try {
         rules = JSON.parse(row.setting_value);
       } catch (e) {
         rules = [];
       }
    }

    return NextResponse.json({ rules });
  } catch (err) {
    if (err instanceof HttpError) return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const { rules } = await req.json();

    if (!Array.isArray(rules)) {
       return NextResponse.json({ error: 'Rules must be an array' }, { status: 400 });
    }

    await prisma.platform_settings.upsert({
      where: { setting_key: 'automation_rules' },
      update: { setting_value: JSON.stringify(rules) },
      create: { setting_key: 'automation_rules', setting_value: JSON.stringify(rules) }
    });

    await logAdminAction(admin.id, 'UPDATED_AUTOMATIONS', `Saved ${rules.length} notification rules.`);

    return NextResponse.json({ success: true, count: rules.length });
  } catch (err) {
    if (err instanceof HttpError) return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: 'Failed to save rules' }, { status: 500 });
  }
}

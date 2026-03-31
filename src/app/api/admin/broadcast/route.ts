import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { logAdminAction } from '../audit/route';
import { HttpError } from '@/lib/errors';
import { notifications_type } from '@prisma/client';
import { validateString, validateEnum, validateOptionalString, validationError } from '@/lib/validators';

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();

    const body = await req.json();

    // Validate and sanitize title and message
    const titleV = validateString(body.title, 'Title', { minLength: 1, maxLength: 200 });
    if (!titleV.valid) return validationError(titleV.error!);

    const messageV = validateString(body.message, 'Message', { minLength: 1, maxLength: 5000 });
    if (!messageV.valid) return validationError(messageV.error!);

    // Validate targetAudience against allowlist
    const VALID_AUDIENCES = ['EVERYONE', 'STUDENTS', 'TEACHERS'] as const;
    const audienceV = validateEnum(body.targetAudience || 'EVERYONE', 'Target audience', VALID_AUDIENCES);
    if (!audienceV.valid) return validationError(audienceV.error!);

    const title = titleV.value;
    const message = messageV.value;
    const targetAudience = audienceV.value;
    const link = body.link || null;
    const notificationType = body.notificationType || 'SYSTEM';

    // Determine query based on target audience
    let userQuery = {};
    if (targetAudience === 'STUDENTS') {
      userQuery = { role: 'STUDENT' };
    } else if (targetAudience === 'TEACHERS') {
      userQuery = { role: 'TEACHER' };
    }

    // Fetch all applicable user IDs
    const targetUsers = await prisma.users.findMany({
      where: userQuery,
      select: { id: true }
    });

    if (targetUsers.length === 0) {
      return NextResponse.json({ success: true, count: 0 });
    }

    // Map the string to the Prisma generated enum type
    const validTypes: notifications_type[] = ['SYSTEM', 'EVENT', 'DOUBT_REPLY', 'REPUTATION', 'NOTE_UPLOAD'];
    const type: notifications_type = validTypes.includes(notificationType as notifications_type)
      ? (notificationType as notifications_type)
      : 'SYSTEM';

    const payload = targetUsers.map(user => ({
      user_id: user.id,
      type,
      title,
      message,
      link: link || null,
      is_read: false
    }));

    await prisma.notifications.createMany({
      data: payload,
    });

    await logAdminAction(admin.id, 'SENT_GLOBAL_BROADCAST', `Type: "${type}", Target: "${targetAudience}", Title: "${title}", reached ${targetUsers.length} users.`);

    return NextResponse.json({ success: true, count: targetUsers.length, targetAudience });

  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Broadcast Error:', error);
    return NextResponse.json({ error: 'Server error sending broadcast' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { HttpError } from '@/lib/errors';

export async function GET() {
  try {
    await requireAdmin();

    const logs = await prisma.admin_audit_log.findMany({
      orderBy: { created_at: 'desc' },
      take: 200, // Limit to recent 200 for performance
      include: {
        users: { select: { name: true, email: true } }
      }
    });

    return NextResponse.json({ success: true, logs });

  } catch (error) {
    if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error('Audit Log Error:', error);
    return NextResponse.json({ error: 'Server error fetching audit logs' }, { status: 500 });
  }
}

// Internal utility to log admin actions from other API routes
export async function logAdminAction(admin_id: number, action: string, details?: string) {
    try {
        await prisma.admin_audit_log.create({
            data: {
                admin_id,
                action,
                details
            }
        });
    } catch(err) {
        console.error("Failed to append to admin audit log: ", err);
    }
}

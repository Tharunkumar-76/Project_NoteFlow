import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { HttpError } from '@/lib/errors';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    await requireAdmin();

    const reports = await prisma.reports.findMany({
      orderBy: { created_at: 'desc' },
      include: {
        users: { select: { name: true } }
      }
    });

    const enriched = reports.map(r => {
      // Always try to parse JSON from the legacy `reason` column
      let parsedReason: any = {};
      const reasonStr = (r.reason || '').trim();
      if (reasonStr.startsWith('{')) {
        try {
          parsedReason = JSON.parse(reasonStr);
        } catch { /* not valid JSON — ignore */ }
      }

      // Structured DB columns take priority, then parsed JSON, then raw text
      const category = r.category || parsedReason.category || null;
      const severity = r.severity || parsedReason.severity || null;
      const anonymous = r.anonymous ?? parsedReason.anonymous ?? false;
      const evidence_url = r.evidence_url || parsedReason.evidence_url || null;

      // For reason_text: prefer structured `details` column, then parsed details, then raw reason (only if not JSON)
      let reason_text: string | null = null;
      if (r.details) {
        reason_text = r.details;
      } else if (parsedReason.details) {
        reason_text = parsedReason.details;
      } else if (!reasonStr.startsWith('{')) {
        // Raw plain-text reason (not JSON)
        reason_text = reasonStr || null;
      }

      return {
        ...r,
        reporter_name: r.users?.name,
        reason_text,
        category,
        severity,
        anonymous,
        evidence_url
      };
    });

    return NextResponse.json({ success: true, reports: enriched });
  } catch (error: any) {
    if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ error: 'Server error fetching reports' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin();
    const { id, status } = await req.json();

    if (!id || !status) {
      return NextResponse.json({ error: 'Missing id or status' }, { status: 400 });
    }

    await prisma.reports.update({
      where: { id: parseInt(id) },
      data: { status: status as any }
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ error: 'Server error updating report' }, { status: 500 });
  }
}

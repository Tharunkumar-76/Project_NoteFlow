import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { logAdminAction } from '../../audit/route';
import { validateArray, validationError, validateEnum } from '@/lib/validators';

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json();

    const idsV = validateArray<number>(body.reportIds, 'Report IDs', {
      maxLength: 200,
      itemValidator: (it) => typeof it === 'number' && Number.isFinite(it) && it > 0,
    });
    if (!idsV.valid) return validationError(idsV.error!);
    const reportIds = idsV.value;

    const ACTIONS = ['suspend', 'ban', 'resolve', 'dismiss'] as const;
    const actionV = validateEnum(body.action, 'Action', ACTIONS as any);
    if (!actionV.valid) return validationError(actionV.error!);
    const action = actionV.value as typeof ACTIONS[number];

    // Optional duration for suspend in days
    const durationDays = body.durationDays && Number.isFinite(Number(body.durationDays)) ? parseInt(body.durationDays, 10) : null;

    const reports = await prisma.reports.findMany({ where: { id: { in: reportIds } } });
    console.log('[ADMIN_ACTION] Found reports:', reports.length, 'for IDs:', reportIds);
    console.log('[ADMIN_ACTION] Report details:', reports.map(r => ({ id: r.id, item_type: r.item_type, item_id: r.item_id })));

    // Map to owner user ids
    const ownerIds = new Set<number>();
    for (const r of reports) {
      try {
        switch (r.item_type) {
          case 'DOUBT': {
            const d = await prisma.doubts.findUnique({ where: { id: r.item_id }, select: { asked_by: true } });
            console.log(`[ADMIN_ACTION] DOUBT lookup: item_id=${r.item_id}, found=`, d);
            if (d?.asked_by) ownerIds.add(d.asked_by);
            break;
          }
          case 'ANSWER': {
            const a = await prisma.doubt_answers.findUnique({ where: { id: r.item_id }, select: { answered_by: true } });
            console.log(`[ADMIN_ACTION] ANSWER lookup: item_id=${r.item_id}, found=`, a);
            if (a?.answered_by) ownerIds.add(a.answered_by);
            break;
          }
          case 'IDEA': {
            const it = await prisma.ideas.findUnique({ where: { id: r.item_id }, select: { author_id: true } });
            console.log(`[ADMIN_ACTION] IDEA lookup: item_id=${r.item_id}, found=`, it);
            if (it?.author_id) ownerIds.add(it.author_id);
            break;
          }
          case 'GROUP_MESSAGE': {
            const gm = await prisma.group_messages.findUnique({ where: { id: r.item_id }, select: { user_id: true } });
            console.log(`[ADMIN_ACTION] GROUP_MESSAGE lookup: item_id=${r.item_id}, found=`, gm);
            if (gm?.user_id) ownerIds.add(gm.user_id);
            break;
          }
          case 'NOTE': {
            const n = await prisma.notes.findUnique({ where: { id: r.item_id }, select: { uploaded_by: true } });
            console.log(`[ADMIN_ACTION] NOTE lookup: item_id=${r.item_id}, found=`, n);
            if (n?.uploaded_by) ownerIds.add(n.uploaded_by);
            break;
          }
          default:
            console.warn(`[ADMIN_ACTION] Unknown item_type: '${r.item_type}' for report`, r.id);
            break;
        }
      } catch (err) {
        console.warn('Owner lookup failed for report', r.id, err);
      }
    }

    const ownerArray = Array.from(ownerIds);
    console.log('[ADMIN_ACTION] Resolved owner IDs:', ownerArray, 'for action:', action);

    if (action === 'suspend') {
      const customReason = typeof body.reason === 'string' ? body.reason : null;
      let fallbackReason = 'Violation of community guidelines.';
      if (reports.length > 0) {
        const r = reports[0];
        let details = r.details;
        let category = r.category;
        
        if (!details && !category && r.reason && r.reason.trim().startsWith('{')) {
          try {
            const parsed = JSON.parse(r.reason.trim());
            details = parsed.details || details;
            category = parsed.category || category;
          } catch {}
        } else if (!details && r.reason && !r.reason.trim().startsWith('{')) {
          details = r.reason;
        }

        if (category && details) fallbackReason = `Reported for ${category}: ${details}`;
        else if (category) fallbackReason = `Reported for: ${category}`;
        else if (details) fallbackReason = `Violation details: ${details}`;
      }
      
      const finalReason = customReason || fallbackReason;

      const updates: any = { is_suspended: true, suspension_reason: finalReason };
      if (durationDays) {
        const until = new Date();
        until.setDate(until.getDate() + durationDays);
        updates.suspended_until = until;
      }
      if (ownerArray.length) {
        await prisma.users.updateMany({ where: { id: { in: ownerArray } }, data: updates });
      }
      await logAdminAction(admin.id, 'BULK_SUSPEND', `Suspended ${ownerArray.length} users via reports (report ids: ${reportIds.join(', ')})`);
    }

    if (action === 'ban') {
      if (ownerArray.length) {
        await prisma.users.updateMany({ 
          where: { id: { in: ownerArray } }, 
          data: { 
            is_banned: true, 
            is_suspended: true 
          } 
        });
      }
      await logAdminAction(admin.id, 'BULK_BAN', `Banned ${ownerArray.length} users via reports (report ids: ${reportIds.join(', ')})`);
    }

    if (action === 'resolve' || action === 'dismiss') {
      const status = action === 'resolve' ? 'RESOLVED' : 'DISMISSED';
      await prisma.reports.updateMany({ where: { id: { in: reportIds } }, data: { status: status as any } });
      await logAdminAction(admin.id, 'BULK_MARK_REPORTS', `${status} ${reportIds.length} reports`);
    }

    return NextResponse.json({ 
      success: true, 
      actedOnUsers: ownerArray.length,
      debug: {
        reportsFound: reports.length,
        reportDetails: reports.map(r => ({ id: r.id, item_type: r.item_type, item_id: r.item_id })),
        resolvedOwnerIds: ownerArray,
        action,
      }
    });
  } catch (err: any) {
    console.error('Admin reports action error:', err);
    return NextResponse.json({ 
      error: 'Server error performing action', 
      detail: err.message,
      name: err.name,
      stack: err.stack 
    }, { status: 500 });
  }
}

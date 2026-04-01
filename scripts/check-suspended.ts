import dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.join(process.cwd(), '.env.local') });

import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  // Check if any users are suspended
  const suspended = await prisma.users.findMany({
    where: { is_suspended: true },
    select: { id: true, user_id: true, name: true, is_suspended: true, suspended_until: true, suspension_reason: true }
  });
  console.log('=== SUSPENDED USERS ===');
  console.log(JSON.stringify(suspended, null, 2));
  console.log(`Total: ${suspended.length}`);

  // Check reports
  const reports = await prisma.reports.findMany({
    take: 10,
    orderBy: { id: 'desc' },
    select: { id: true, item_type: true, item_id: true, status: true, reporter_id: true }
  });
  console.log('\n=== RECENT REPORTS ===');
  console.log(JSON.stringify(reports, null, 2));

  // For each report, try to resolve the owner
  for (const r of reports) {
    let ownerId: number | null = null;
    try {
      switch (r.item_type) {
        case 'DOUBT': {
          const d = await prisma.doubts.findUnique({ where: { id: r.item_id }, select: { asked_by: true } });
          ownerId = d?.asked_by ?? null;
          break;
        }
        case 'ANSWER': {
          const a = await prisma.doubt_answers.findUnique({ where: { id: r.item_id }, select: { answered_by: true } });
          ownerId = a?.answered_by ?? null;
          break;
        }
        case 'IDEA': {
          const it = await prisma.ideas.findUnique({ where: { id: r.item_id }, select: { author_id: true } });
          ownerId = it?.author_id ?? null;
          break;
        }
        case 'GROUP_MESSAGE': {
          const gm = await prisma.group_messages.findUnique({ where: { id: r.item_id }, select: { user_id: true } });
          ownerId = gm?.user_id ?? null;
          break;
        }
        case 'NOTE': {
          const n = await prisma.notes.findUnique({ where: { id: r.item_id }, select: { uploaded_by: true } });
          ownerId = n?.uploaded_by ?? null;
          break;
        }
      }
    } catch (err: any) {
      console.log(`  Report #${r.id}: LOOKUP ERROR - ${err.message}`);
      continue;
    }
    console.log(`  Report #${r.id}: type=${r.item_type}, item_id=${r.item_id}, owner_id=${ownerId ?? 'NOT FOUND'}`);
  }

  await prisma.$disconnect();
}

main().catch(console.error);

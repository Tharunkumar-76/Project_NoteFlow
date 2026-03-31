import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { HttpError } from '@/lib/errors';

export async function GET() {
  try {
    await requireAdmin();

    const subjects = await prisma.subjects.findMany({
      include: {
        _count: {
          select: { enrollments: true }
        }
      }
    });

    const connections = await prisma.subject_connections.findMany();

    const nodes = subjects.map((s) => ({
      id: s.id,
      name: s.name,
      code: s.course_code,
      group: s.department || 'General',
      val: Math.max(s._count.enrollments, 1) // Node size based on popularity
    }));

    const links = connections.map((c) => ({
      source: c.subject_a_id,
      target: c.subject_b_id,
      type: c.connection_type,
      label: c.description || c.connection_type
    }));

    // Ensure links only point to existing nodes to prevent graph crashes
    const validNodeIds = new Set(nodes.map(n => n.id));
    const validLinks = links.filter(l => validNodeIds.has(l.source) && validNodeIds.has(l.target));

    return NextResponse.json({ nodes, links: validLinks });
  } catch (err) {
    if (err instanceof HttpError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error('Graph Data Error:', err);
    return NextResponse.json({ error: 'Failed to fetch graph data' }, { status: 500 });
  }
}

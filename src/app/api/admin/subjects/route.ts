import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { HttpError } from '@/lib/errors';
import prisma from '@/lib/prisma';
import { logAdminAction } from '../audit/route';

export async function GET() {
  try {
    await requireAdmin();

    const subjects = await prisma.subjects.findMany({
      orderBy: { created_at: 'desc' },
      include: {
        users: { select: { name: true } },
        _count: { select: { enrollments: true, notes: true } }
      }
    });

    const facultyList = await prisma.users.findMany({
      where: { role: 'TEACHER' },
      select: { id: true, name: true, department: true }
    });

    return NextResponse.json({ success: true, subjects, facultyList });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error(error);
    return NextResponse.json({ error: 'Server error fetching subjects' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    
    const body = await req.json();

    // Check if bulk add
    if (body.subjects && Array.isArray(body.subjects)) {
      try {
        await prisma.subjects.createMany({
          data: body.subjects.map((s: any) => ({
             course_code: s.course_code,
             section: s.section || 'A',
             name: s.name,
             department: s.department,
             semester: Number(s.semester) || 1,
             faculty_id: Number(s.faculty_id)
          })),
          skipDuplicates: true
        });
        
        await logAdminAction(admin.id, 'BULK_CREATED_SUBJECTS', `Imported ${body.subjects.length} subjects.`);
        
        return NextResponse.json({ success: true });
      } catch (err) {
        return NextResponse.json({ error: 'Failed during bulk creation' }, { status: 400 });
      }
    }

    // Single add
    const { course_code, section, name, department, semester, faculty_id } = body;
    if (!course_code || !section || !name || !department || !faculty_id) {
       return NextResponse.json({ error: 'Missing required subject fields' }, { status: 400 });
    }

    const existing = await prisma.subjects.findFirst({
       where: { course_code, section }
    });

    if (existing) {
       return NextResponse.json({ error: 'Course code and section already exists' }, { status: 400 });
    }

    const newSubject = await prisma.subjects.create({
      data: {
        course_code, section, name, department, semester: semester || 1, faculty_id: Number(faculty_id)
      }
    });

    await logAdminAction(admin.id, 'CREATED_SUBJECT', `Created subject: ${course_code}-${section} (${name})`);

    return NextResponse.json({ success: true, insertId: newSubject.id });
  } catch (error: any) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Create error:', error);
    return NextResponse.json({ error: 'Server error creating subject' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    
    const { id, course_code, section, name, department, semester, faculty_id } = await req.json();
    if (!id) return NextResponse.json({ error: 'Missing subject ID' }, { status: 400 });

    await prisma.subjects.update({
       where: { id },
       data: {
         course_code, section, name, department, semester: Number(semester), faculty_id: Number(faculty_id)
       }
    });
    
    await logAdminAction(admin.id, 'UPDATED_SUBJECT', `Updated subject ID ${id}: ${course_code}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: 'Server error updating subject' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    
    const body = await req.json();
    const { ids } = body;
    
    if (!ids || !Array.isArray(ids)) {
      return NextResponse.json({ error: 'Invalid IDs provided' }, { status: 400 });
    }

    await prisma.subjects.deleteMany({
      where: { id: { in: ids } }
    });
    
    await logAdminAction(admin.id, 'DELETED_SUBJECTS', `Deleted ${ids.length} subjects (IDs: ${ids.join(', ')})`);

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Delete Error:', error);
    return NextResponse.json({ error: 'Server error deleting subject' }, { status: 500 });
  }
}

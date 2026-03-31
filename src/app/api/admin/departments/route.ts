import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { HttpError } from '@/lib/errors';

export async function GET() {
  try {
    await requireAdmin();

    // Get all departments from subjects
    const subjects = await prisma.subjects.findMany({
      select: {
        department: true,
        faculty_id: true,
        _count: {
          select: {
            notes: true,
            doubts: true,
            videos: true,
            enrollments: true,
          }
        }
      }
    });

    // Get users by department
    const users = await prisma.users.findMany({
      where: { role: { not: 'ADMIN' } },
      select: { department: true, role: true },
    });

    // Aggregate by department
    const deptMap: Record<string, {
      students: number;
      teachers: number;
      subjects: number;
      notes: number;
      doubts: number;
      videos: number;
      enrolled: number;
      facultyIds: Set<number>;
    }> = {};

    users.forEach(u => {
      const dept = u.department || 'Unknown';
      if (!deptMap[dept]) {
        deptMap[dept] = { students: 0, teachers: 0, subjects: 0, notes: 0, doubts: 0, videos: 0, enrolled: 0, facultyIds: new Set() };
      }
      if (u.role === 'STUDENT') deptMap[dept].students++;
      if (u.role === 'TEACHER') deptMap[dept].teachers++;
    });

    subjects.forEach(s => {
      const dept = s.department || 'Unknown';
      if (!deptMap[dept]) {
        deptMap[dept] = { students: 0, teachers: 0, subjects: 0, notes: 0, doubts: 0, videos: 0, enrolled: 0, facultyIds: new Set() };
      }
      deptMap[dept].subjects++;
      deptMap[dept].notes += s._count.notes;
      deptMap[dept].doubts += s._count.doubts;
      deptMap[dept].videos += s._count.videos;
      deptMap[dept].enrolled += s._count.enrollments;
      deptMap[dept].facultyIds.add(s.faculty_id);
    });

    const departments = Object.entries(deptMap).map(([name, data]) => ({
      name,
      students: data.students,
      teachers: data.teachers,
      subjects: data.subjects,
      notes: data.notes,
      doubts: data.doubts,
      videos: data.videos,
      enrolled: data.enrolled,
      uniqueFaculty: data.facultyIds.size,
      subjectsPerFaculty: data.facultyIds.size > 0
        ? (data.subjects / data.facultyIds.size).toFixed(1)
        : '0',
    })).sort((a, b) => b.students - a.students);

    return NextResponse.json({ departments });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Department API Error:', error);
    return NextResponse.json({ error: 'Failed to fetch department data' }, { status: 500 });
  }
}

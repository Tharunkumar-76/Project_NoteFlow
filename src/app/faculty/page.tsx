import React from 'react';
import { getSession } from '@/lib/auth';
import type { SessionPayload } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { redirect } from 'next/navigation';

export default async function FacultyDashboard() {
  const session = await getSession();

  if (!session || session.role !== 'TEACHER') {
    redirect('/');
  }

  // Fetch subjects assigned to this teacher
  const subjects = await prisma.subjects.findMany({
    where: {
      faculty_id: session.id
    },
    include: {
      _count: {
        select: { enrollments: true, notes: true, doubts: true }
      }
    }
  });

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col p-8">
      <div className="max-w-7xl mx-auto w-full">
        
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Educator Dashboard</h1>
          <p className="text-gray-600 mt-2">Welcome back, {session.name}. Here's an overview of your subjects.</p>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {subjects.map(subject => (
            <div key={subject.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex flex-col">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{subject.name}</h3>
                  <span className="text-sm font-medium text-indigo-600 bg-indigo-50 px-2 py-1 rounded-md">{subject.course_code} - {subject.section}</span>
                </div>
              </div>
              
              <div className="mt-4 grid grid-cols-3 gap-4 border-t border-gray-100 pt-4">
                <div className="flex flex-col text-center">
                  <span className="text-2xl font-bold text-gray-900">{subject._count.enrollments}</span>
                  <span className="text-xs text-gray-500 uppercase tracking-wider">Students</span>
                </div>
                <div className="flex flex-col text-center border-l border-r border-gray-100">
                  <span className="text-2xl font-bold text-blue-600">{subject._count.notes}</span>
                  <span className="text-xs text-gray-500 uppercase tracking-wider">Materials</span>
                </div>
                <div className="flex flex-col text-center">
                  <span className="text-2xl font-bold text-orange-500">{subject._count.doubts}</span>
                  <span className="text-xs text-gray-500 uppercase tracking-wider">Doubts</span>
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                 <button className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg py-2 text-sm font-medium transition-colors">
                    Upload Material
                 </button>
                 <button className="flex-1 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-lg py-2 text-sm font-medium transition-colors">
                    Resolve Doubts
                 </button>
              </div>
            </div>
          ))}

          {subjects.length === 0 && (
            <div className="col-span-full bg-white rounded-xl border border-dashed border-gray-300 p-12 text-center">
              <p className="text-gray-500">You do not currently have any subjects assigned to you.</p>
            </div>
          )}
        </section>

      </div>
    </div>
  );
}

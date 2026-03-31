import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import * as xlsx from 'xlsx';
import * as path from 'path';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const filePath = path.join(process.cwd(), 'FME Registrations WS2526.xlsx');
  console.log('Reading:', filePath);
  
  const workbook = xlsx.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  
  // Data output as array of objects
  const data = xlsx.utils.sheet_to_json<any>(worksheet);

  // Statistics
  let newFaculty = 0;
  let newStudents = 0;
  let newSubjects = 0;
  let newEnrollments = 0;

  console.log(`Processing ${data.length} records...`);

  // 1. Process TEACHERS
  const facultyMap = new Map<string, any>();
  for (const row of data) {
    if (row.FacultyID && row.FacultyName) {
      if (!facultyMap.has(row.FacultyID)) {
        facultyMap.set(row.FacultyID, {
          user_id: row.FacultyID.trim(),
          name: row.FacultyName.trim()
        });
      }
    }
  }

  console.log(`Found ${facultyMap.size} unique faculty. Upserting...`);
  for (const [id, faculty] of facultyMap.entries()) {
    const defaultPassword = await bcrypt.hash(faculty.user_id, 10);
    const dbFaculty = await prisma.users.upsert({
      where: { user_id: faculty.user_id },
      update: { name: faculty.name, role: 'TEACHER' },
      create: {
        user_id: faculty.user_id,
        name: faculty.name,
        role: 'TEACHER',
        password_hash: defaultPassword,
      }
    });
    facultyMap.set(id, { ...faculty, dbId: dbFaculty.id });
    newFaculty++;
  }

  // 2. Process STUDENTS
  const studentMap = new Map<string, any>();
  for (const row of data) {
    if (row.StudentID && row.StudentName) {
      if (!studentMap.has(row.StudentID)) {
        studentMap.set(row.StudentID, {
          user_id: row.StudentID.trim(),
          name: row.StudentName.trim(),
          department: row.StudentBranch?.trim(),
          current_semester: row.Semester ? parseInt(String(row.Semester).replace(/[^\d]/g, ''), 10) || null : null
        });
      }
    }
  }

  console.log(`Found ${studentMap.size} unique students. Upserting...`);
  for (const [id, student] of studentMap.entries()) {
    try {
      const defaultPassword = await bcrypt.hash(student.user_id, 10);
      const dbStudent = await prisma.users.upsert({
        where: { user_id: student.user_id },
        update: { 
          name: student.name, 
          role: 'STUDENT',
          department: student.department
        },
        create: {
          user_id: student.user_id,
          name: student.name,
          role: 'STUDENT',
          department: student.department,
          password_hash: defaultPassword,
        }
      });
      studentMap.set(id, { ...student, dbId: dbStudent.id });
      newStudents++;
    } catch (err) {
      console.error(`Error processing student ${id}:`, err);
    }
  }

  // 3. Process SUBJECTS
  const subjectMap = new Map<string, any>();
  for (const row of data) {
    if (row.CourseCode && row.Slot) {
      const key = `${row.CourseCode.trim()}|${row.Slot.trim()}`;
      if (!subjectMap.has(key)) {
        subjectMap.set(key, {
          course_code: row.CourseCode.trim(),
          section: row.Slot.trim(),
          name: row.CourseName?.trim() || 'Unknown Course',
          department: row.CourseCategory?.trim() || 'General',
          semester: row.Semester ? parseInt(String(row.Semester).replace(/[^\d]/g, ''), 10) || null : null,
          FacultyID: row.FacultyID?.trim()
        });
      }
    }
  }

  console.log(`Found ${subjectMap.size} unique subjects. Upserting...`);
  for (const [key, subject] of subjectMap.entries()) {
    try {
      let facultyDbId = null;
      if (subject.FacultyID && facultyMap.has(subject.FacultyID)) {
        facultyDbId = facultyMap.get(subject.FacultyID).dbId;
      }

      if (!facultyDbId) {
        console.warn(`Subject ${key} missing faculty ID ${subject.FacultyID}`);
        continue;
      }

      // Safe fallback if course_code_section constraint exists in DB
      // We will look up first. Unique constraint is @@unique([course_code, section], name: "course_code") check?
      // Wait, let's look at schema.prisma: `@@unique([course_code, section], map: "course_code")`
      // The compound unique index is generated as `course_code_section` OR `course_code` depending on name.
      // Usually it's `course_code_section` unless named explicitly differently in Prisma.
      
      const existing = await prisma.subjects.findFirst({
        where: { course_code: subject.course_code, section: subject.section }
      });

      let dbSubject;
      if (existing) {
        dbSubject = await prisma.subjects.update({
          where: { id: existing.id },
          data: {
            name: subject.name,
            department: subject.department,
            semester: subject.semester,
            faculty_id: facultyDbId
          }
        });
      } else {
        dbSubject = await prisma.subjects.create({
          data: {
            course_code: subject.course_code,
            section: subject.section,
            name: subject.name,
            department: subject.department,
            semester: subject.semester,
            faculty_id: facultyDbId
          }
        });
      }
      subjectMap.set(key, { ...subject, dbId: dbSubject.id });
      newSubjects++;
    } catch (err) {
      console.error(`Error processing subject ${key}:`, err);
    }
  }

  // 4. Process ENROLLMENTS
  console.log(`Mapping enrollments from ${data.length} records...`);
  const enrollmentKeys = new Set<string>();

  for (const row of data) {
    if (row.StudentID && row.CourseCode && row.Slot) {
      const stuID = row.StudentID.trim();
      const subjKey = `${row.CourseCode.trim()}|${row.Slot.trim()}`;

      if (studentMap.has(stuID) && subjectMap.has(subjKey)) {
        const dbStudentId = studentMap.get(stuID).dbId;
        const dbSubjectId = subjectMap.get(subjKey).dbId;
        
        if (!dbStudentId || !dbSubjectId) continue;

        const enrollKey = `${dbStudentId}|${dbSubjectId}`;
        if (!enrollmentKeys.has(enrollKey)) {
          enrollmentKeys.add(enrollKey);

          try {
            const existingEnroll = await prisma.enrollments.findFirst({
              where: { student_id: dbStudentId, subject_id: dbSubjectId }
            });

            if (!existingEnroll) {
              await prisma.enrollments.create({
                data: {
                  student_id: dbStudentId,
                  subject_id: dbSubjectId,
                  enrolled_at: new Date()
                }
              });
              newEnrollments++;
            }
          } catch (err) {
             console.error(`Error enrolling ${stuID} in ${subjKey}:`, err);
          }
        }
      }
    }
  }

  console.log(`\n--- Seed Complete ---`);
  console.log(`Faculty Upserted: ${newFaculty}\nStudents Upserted: ${newStudents}\nSubjects Upserted: ${newSubjects}\nNew Enrollments Created: ${newEnrollments}\n`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import fs from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import XLSX from 'xlsx';

// Load .env.local since tsx doesn't auto-load Next.js env files
const envPath = path.join(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  envContent.split('\n').forEach((line) => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const [key, ...valueParts] = trimmed.split('=');
      if (key && valueParts.length > 0) {
        process.env[key.trim()] = valueParts.join('=').trim();
      }
    }
  });
}

interface ExcelRow {
  CourseCategory: string;
  CourseCode: string;
  CourseName: string;
  CourseType: string;
  Credit: number;
  Semester: string;
  FacultyID: string;
  FacultyName: string;
  Slot: string;
  StudentID: string;
  StudentName: string;
  Stdentdegree: string;
  StudentBranch: string;
}

interface InsertResult {
  insertId: number;
}

async function seedUsers() {
  console.log('🚀 Starting database seed from Excel...\n');

  // Read the Excel file
  const xlsxPath = path.join(process.cwd(), 'FME Registrations WS2526.xlsx');
  if (!fs.existsSync(xlsxPath)) {
    console.error('❌ Excel file not found at:', xlsxPath);
    process.exit(1);
  }

  const workbook = XLSX.readFile(xlsxPath);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const data = XLSX.utils.sheet_to_json<ExcelRow>(sheet);

  console.log(`📊 Read ${data.length} rows from Excel\n`);

  // Extract unique students, teachers, subjects, and enrollments
  const students = new Map<string, { name: string; branch: string; degree: string }>();
  const teachers = new Map<string, { name: string }>();
  const subjects = new Map<string, { code: string; section: string; name: string; dept: string; sem: number; facultyId: string }>();
  // Use a string 'studentId|subjectKey' to ensure unique enrollments
  const enrollments = new Set<string>();

  data.forEach((row) => {
    if (row.StudentID && !students.has(row.StudentID)) {
      students.set(row.StudentID, {
        name: row.StudentName,
        branch: row.StudentBranch,
        degree: row.Stdentdegree,
      });
    }
    if (row.FacultyID && !teachers.has(row.FacultyID)) {
      teachers.set(row.FacultyID, {
        name: row.FacultyName,
      });
    }
    if (row.CourseCode && row.Slot) {
      const subjectKey = `${row.CourseCode}-${row.Slot}`;
      if (!subjects.has(subjectKey)) {
        subjects.set(subjectKey, {
          code: row.CourseCode,
          section: row.Slot,
          name: row.CourseName,
          dept: row.CourseCategory || 'General',
          sem: parseInt(row.Semester, 10) || 1,
          facultyId: row.FacultyID
        });
      }
      if (row.StudentID) {
        enrollments.add(`${row.StudentID}|${subjectKey}`);
      }
    }
  });

  console.log(`👨‍🎓 Found ${students.size} unique students`);
  console.log(`👩‍🏫 Found ${teachers.size} unique teachers`);
  console.log(`📚 Found ${subjects.size} unique subjects (course + section)`);
  console.log(`📝 Found ${enrollments.size} unique enrollments\n`);

  // Connect to database
  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST || 'localhost',
    port: Number(process.env.MYSQL_PORT) || 3306,
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'noteflow',
    // Avoid enabling multipleStatements unless strictly required.
    // Allowing multiple statements can increase SQL injection blast radius
    multipleStatements: false,
  });

  try {
    // First, ensure the user_id column exists
    try {
      await connection.query(
        'ALTER TABLE users ADD COLUMN user_id VARCHAR(50) UNIQUE AFTER id'
      );
      console.log('✅ Added user_id column to users table');
    } catch (e: unknown) {
      const err = e as { code?: string };
      if (err.code === 'ER_DUP_FIELDNAME') {
        console.log('ℹ️  user_id column already exists');
      } else {
        throw e;
      }
    }

    // Make email nullable if it isn't already
    try {
      await connection.query(
        'ALTER TABLE users MODIFY COLUMN email VARCHAR(255) UNIQUE'
      );
      console.log('✅ Made email column nullable\n');
    } catch {
      console.log('ℹ️  email column already nullable\n');
    }

    // Hash passwords in batches for speed
    const SALT_ROUNDS = 10;
    console.log('🔐 Hashing passwords (this may take a moment)...\n');

    // Seed teachers first (they may be referenced by subjects)
    let teacherCount = 0;
    let teacherSkipped = 0;

    for (const [facultyId, info] of teachers) {
      const hash = await bcrypt.hash(facultyId, SALT_ROUNDS);
      const email = `${facultyId.toLowerCase()}@veltech.edu.in`;

      try {
        await connection.query(
          'INSERT INTO users (user_id, email, password_hash, name, role) VALUES (?, ?, ?, ?, ?)',
          [facultyId, email, hash, info.name, 'TEACHER']
        );
        teacherCount++;
      } catch (e: unknown) {
        const err = e as { code?: string };
        if (err.code === 'ER_DUP_ENTRY') {
          teacherSkipped++;
        } else {
          console.error(`  ❌ Error inserting teacher ${facultyId}:`, e);
        }
      }

      if ((teacherCount + teacherSkipped) % 50 === 0) {
        process.stdout.write(`\r  Teachers: ${teacherCount} inserted, ${teacherSkipped} skipped`);
      }
    }
    console.log(`\n✅ Teachers: ${teacherCount} inserted, ${teacherSkipped} already existed\n`);

    // Seed students
    let studentCount = 0;
    let studentSkipped = 0;

    for (const [studentId, info] of students) {
      const hash = await bcrypt.hash(studentId, SALT_ROUNDS);
      const email = `${studentId.toLowerCase()}@veltech.edu.in`;

      try {
        await connection.query(
          'INSERT INTO users (user_id, email, password_hash, name, role, department) VALUES (?, ?, ?, ?, ?, ?)',
          [studentId, email, hash, info.name, 'STUDENT', info.branch]
        );
        studentCount++;
      } catch (e: unknown) {
        const err = e as { code?: string };
        if (err.code === 'ER_DUP_ENTRY') {
          studentSkipped++;
        } else {
          console.error(`  ❌ Error inserting student ${studentId}:`, e);
        }
      }

      if ((studentCount + studentSkipped) % 100 === 0) {
        process.stdout.write(`\r  Students: ${studentCount} inserted, ${studentSkipped} skipped`);
      }
    }
    console.log(`\n✅ Students: ${studentCount} inserted, ${studentSkipped} already existed\n`);

    // Fetch all users to map user_id -> db id
    const [allUsers] = await connection.query('SELECT id, user_id FROM users');
    const userIdToDbId = new Map<string, number>();
    (allUsers as Array<{ id: number; user_id: string }>).forEach((u) => {
      userIdToDbId.set(u.user_id, u.id);
    });

    // Seed Subjects
    console.log('📚 Seeding subjects...\n');
    let subjectCount = 0;
    let subjectSkipped = 0;
    const subjectKeyToDbId = new Map<string, number>();

    for (const [key, info] of subjects) {
      const facultyDbId = userIdToDbId.get(info.facultyId);
      if (!facultyDbId) {
        console.error(`  ❌ Faculty not found in DB: ${info.facultyId} for subject ${key}`);
        continue;
      }
      
      try {
        const [result] = await connection.query(
          'INSERT INTO subjects (course_code, section, name, department, semester, faculty_id) VALUES (?, ?, ?, ?, ?, ?)',
          [info.code, info.section, info.name, info.dept, info.sem, facultyDbId]
        );
        subjectKeyToDbId.set(key, (result as InsertResult).insertId);
        subjectCount++;
      } catch (e: unknown) {
        const err = e as { code?: string };
        if (err.code === 'ER_DUP_ENTRY') {
          // If already exists, fetch its ID
          const [existRes] = await connection.query(
            'SELECT id FROM subjects WHERE course_code = ? AND section = ?',
            [info.code, info.section]
          );
          if ((existRes as { id: number }[]).length > 0) {
            subjectKeyToDbId.set(key, (existRes as { id: number }[])[0].id);
          }
          subjectSkipped++;
        } else {
          console.error(`  ❌ Error inserting subject ${key}:`, e);
        }
      }
    }
    console.log(`✅ Subjects: ${subjectCount} inserted, ${subjectSkipped} already existed\n`);

    // Seed Enrollments
    console.log('📝 Seeding enrollments...\n');
    let enrollmentCount = 0;
    let enrollmentSkipped = 0;

    for (const enr of enrollments) {
      const [studentId] = enr.split('|');
      const studentDbId = userIdToDbId.get(studentId);
      // We know enr is `${studentId}|${subjectKey}` where subjectKey is `${CourseCode}-${Slot}`
      const actualSubjectKey = enr.substring(studentId.length + 1);
      const subjectDbId = subjectKeyToDbId.get(actualSubjectKey);

      if (!studentDbId || !subjectDbId) {
        continue;
      }

      try {
        await connection.query(
          'INSERT INTO enrollments (student_id, subject_id) VALUES (?, ?)',
          [studentDbId, subjectDbId]
        );
        enrollmentCount++;
      } catch (e: unknown) {
        const err = e as { code?: string };
        if (err.code === 'ER_DUP_ENTRY') {
          enrollmentSkipped++;
        } else {
          console.error(`  ❌ Error inserting enrollment ${enr}:`, e);
        }
      }
      
      if ((enrollmentCount + enrollmentSkipped) % 500 === 0) {
        process.stdout.write(`\r  Enrollments: ${enrollmentCount} inserted, ${enrollmentSkipped} skipped`);
      }
    }
    console.log(`\n✅ Enrollments: ${enrollmentCount} inserted, ${enrollmentSkipped} already existed\n`);

    // Verify
    const [countResult] = await connection.query('SELECT COUNT(*) as total FROM users');
    const total = (countResult as Array<{ total: number }>)[0].total;

    const [roleResult] = await connection.query(
      'SELECT role, COUNT(*) as count FROM users GROUP BY role'
    );
    console.log(`📋 Total users in database: ${total}`);
    (roleResult as Array<{ role: string; count: number }>).forEach((r) => {
      console.log(`   → ${r.role}: ${r.count}`);
    });

    console.log('\n🎉 Database seed complete!');
    console.log('\n📝 Login credentials:');
    console.log('   Students: Use StudentID as both username and password (e.g. VTU33253)');
    console.log('   Teachers: Use FacultyID as both username and password (e.g. TTS3506)');
  } catch (error) {
    console.error('\n❌ Seed failed:', error);
    process.exit(1);
  } finally {
    await connection.end();
  }
}

seedUsers();

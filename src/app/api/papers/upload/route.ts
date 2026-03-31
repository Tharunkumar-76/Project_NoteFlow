import { NextRequest, NextResponse } from 'next/server';
import { getSession, requireRole } from '@/lib/auth';
import { query } from '@/lib/db';
import { writeFile, mkdir } from 'fs/promises';
import { enforceApiFeature } from '@/lib/feature-guard';
import path from 'path';
import { validateFileUpload, validateString, validateId, validateEnum, validateInt, sanitizeFileName, validationError } from '@/lib/validators';

const ALLOWED_PAPER_EXTENSIONS = ['.pdf'];
const MAX_PAPER_SIZE = 50 * 1024 * 1024; // 50MB

export const maxDuration = 120; // Allow up to 2 minutes for large files

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!requireRole(session.role, 'TEACHER')) {
      return NextResponse.json({ error: 'Only teachers can upload question papers' }, { status: 403 });
    }

    const featureCheck = await enforceApiFeature('enable_notes');
    if (featureCheck) return featureCheck;

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const rawTitle = formData.get('title') as string;
    const rawExamType = formData.get('examType') as string;
    const rawYear = formData.get('year') as string;
    const hasSolution = formData.get('hasSolution') === 'true';
    const rawSubjectId = formData.get('subjectId') as string;

    if (!file) {
      return validationError('File is required');
    }

    // Validate title
    const titleV = validateString(rawTitle, 'Title', { minLength: 1, maxLength: 200 });
    if (!titleV.valid) return validationError(titleV.error!);

    // Validate exam type against strict allowlist
    const validExamTypes = ['MID_TERM', 'END_SEMESTER', 'UNIT_TEST', 'ASSIGNMENT', 'PRACTICE'] as const;
    const examTypeV = validateEnum(rawExamType, 'Exam type', validExamTypes);
    if (!examTypeV.valid) return validationError(examTypeV.error!);

    // Validate year as integer (1990-2100)
    const yearV = validateInt(rawYear, 'Year', { min: 1990, max: 2100 });
    if (!yearV.valid) return validationError(yearV.error!);

    // Validate subjectId
    const subjectIdV = validateId(rawSubjectId, 'Subject ID');
    if (!subjectIdV.valid) return validationError(subjectIdV.error!);

    // Read file buffer for magic-byte validation
    const buffer = Buffer.from(await file.arrayBuffer());

    // Validate file: extension allowlist, size, and magic bytes
    const fileV = validateFileUpload(file, buffer, {
      allowedExtensions: ALLOWED_PAPER_EXTENSIONS,
      maxSizeBytes: MAX_PAPER_SIZE,
      checkMagicBytes: true,
    });
    if (!fileV.valid) return validationError(fileV.error!);

    // Save the original file
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(uploadsDir, { recursive: true });
    
    // Use sanitized filename
    const safeFileName = `paper-${Date.now()}-${sanitizeFileName(file.name)}`;
    const filePath = path.join(uploadsDir, safeFileName);
    await writeFile(filePath, buffer);

    const fileUrl = `/uploads/${safeFileName}`;

    // Insert paper into database
    const paperResult = await query<{ insertId: number }>(
      'INSERT INTO question_papers (title, exam_type, year, file_url, has_solution, subject_id, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [titleV.value, examTypeV.value, yearV.value, fileUrl, hasSolution, subjectIdV.value, session.id]
    );

    return NextResponse.json({
      success: true,
      paper: {
        id: paperResult.insertId,
        title: titleV.value,
        examType: examTypeV.value,
        year: yearV.value,
      },
    });
  } catch (error) {
    console.error('Upload error:', error);
    const message = error instanceof Error ? error.message : 'Upload failed';
    return NextResponse.json({ error: `Upload failed: ${message}` }, { status: 500 });
  }
}

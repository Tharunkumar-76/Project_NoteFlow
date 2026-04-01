import { NextRequest, NextResponse } from 'next/server';
import { getSession, requireRole } from '@/lib/auth';
import { query } from '@/lib/db';
import { chunkText } from '@/lib/chunker';
import { generateEmbeddings } from '@/lib/embeddings';
import { getPlatformSettings } from '@/lib/settings';
import { parseDocument } from '@/lib/file-parser';
import { writeFile, mkdir } from 'fs/promises';
import { enforceApiFeature } from '@/lib/feature-guard';
import path from 'path';
import { getClientIp, rateLimitByTier, createRateLimitResponse } from '@/lib/rate-limit';
import { securityLog } from '@/lib/security-logger';
import { validateFileUpload, validateString, validateId, validateOptionalString, sanitizeFileName, validationError } from '@/lib/validators';

// Allow large file uploads (50MB)

export const maxDuration = 120; // Allow up to 2 minutes for large files

const ALLOWED_DOC_EXTENSIONS = ['.pdf', '.docx', '.pptx', '.xlsx', '.odt', '.odp', '.rtf'];
const MAX_DOC_SIZE = 50 * 1024 * 1024; // 50MB

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!requireRole(session.role, 'TEACHER')) {
      return NextResponse.json({ error: 'Only teachers can upload notes' }, { status: 403 });
    }

    // Rate limit: 5 uploads per 15 minutes per user
    const ip = getClientIp(req);
    const limiter = await rateLimitByTier('notes-upload', String(session.id), 'UPLOAD');
    if (!limiter.allowed) {
      securityLog.rateLimitHit(ip, '/api/notes/upload');
      return createRateLimitResponse(limiter.retryAfterMs, 'Too many uploads. Please wait before uploading again.');
    }

    const featureCheck = await enforceApiFeature('enable_notes');
    if (featureCheck) return featureCheck;

    const flags = await getPlatformSettings();

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const rawTitle = formData.get('title') as string;
    const rawDescription = formData.get('description') as string;
    const rawSubjectId = formData.get('subjectId') as string;
    
    // Only parse advanced fields if enabled
    const rawDifficulty = formData.get('difficultyLevel') as string;
    const rawImportance = formData.get('importance') as string;
    const tagsStr = formData.get('tags') as string;
    
    // New metadata fields
    const rawUnit = formData.get('unit') as string | null;
    const rawSemester = formData.get('semester') as string | null;
    const topicsCovered = formData.get('topicsCovered') as string | null;
    const examWeightage = formData.get('examWeightage') as string | null;
    const unit = rawUnit && !isNaN(parseInt(rawUnit, 10)) ? parseInt(rawUnit, 10) : null;
    const semester = rawSemester && !isNaN(parseInt(rawSemester, 10)) ? parseInt(rawSemester, 10) : null;

    if (!file) {
      return validationError('File is required');
    }

    // Validate title
    const titleV = validateString(rawTitle, 'Title', { minLength: 1, maxLength: 200 });
    if (!titleV.valid) return validationError(titleV.error!);
    const title = titleV.value;

    // Validate subjectId
    const subjectIdV = validateId(rawSubjectId, 'Subject ID');
    if (!subjectIdV.valid) return validationError(subjectIdV.error!);
    const subjectId = subjectIdV.value;

    // Validate optional description
    const descV = validateOptionalString(rawDescription, 'Description', { maxLength: 2000 });
    if (!descV.valid) return validationError(descV.error!);
    const description = descV.value;

    // Validate optional difficulty & importance
    const DIFFICULTY_VALUES = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as const;
    const IMPORTANCE_VALUES = ['LOW', 'MEDIUM', 'HIGH', 'EXAM_CRITICAL'] as const;
    const normalizedImportance = rawImportance === 'CRITICAL' ? 'EXAM_CRITICAL' : rawImportance;
    const difficultyLevel = rawDifficulty && DIFFICULTY_VALUES.includes(rawDifficulty as any) ? rawDifficulty : 'BEGINNER';
    const importance = normalizedImportance && IMPORTANCE_VALUES.includes(normalizedImportance as any)
      ? normalizedImportance
      : 'MEDIUM';

    // Read file buffer first for magic-byte validation
    const buffer = Buffer.from(await file.arrayBuffer());

    // Validate file: extension allowlist, size, and magic bytes
    const fileV = validateFileUpload(file, buffer, {
      allowedExtensions: ALLOWED_DOC_EXTENSIONS,
      maxSizeBytes: MAX_DOC_SIZE,
      checkMagicBytes: true,
    });
    if (!fileV.valid) return validationError(fileV.error!);

    // Extract text using unified parser (handles PDF, DOCX, PPTX)
    const parsed = await parseDocument(buffer, file.name);
    const extractedText = parsed.text;
    const pageCount = parsed.pageCount;

    const hasText = extractedText && extractedText.trim().length > 0;

    // Save the original file
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(uploadsDir, { recursive: true });
    const safeFileName = `${Date.now()}-${sanitizeFileName(file.name)}`;
    const filePath = path.join(uploadsDir, safeFileName);
    await writeFile(filePath, buffer);

    const fileUrl = `/uploads/${safeFileName}`;

    let noteId: number;

    if (flags.enable_advanced_uploads) {
      let tagsJson = null;
      try {
        if (tagsStr) {
          const tagsArr = tagsStr.split(',').map(t => t.trim()).filter(t => t.length > 0);
          if (tagsArr.length > 0) tagsJson = JSON.stringify(tagsArr);
        }
      } catch { /* ignore JSON error */ }

      const noteResult = await query<{ insertId: number }>(
        'INSERT INTO notes (title, description, file_url, subject_id, uploaded_by, page_count, difficulty_level, importance, tags, unit, semester, topics_covered, exam_weightage) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          title, 
          description || null, 
          fileUrl, 
          subjectId, 
          session.id, 
          pageCount,
          difficultyLevel || 'BEGINNER',
          importance || 'MEDIUM',
          tagsJson,
          unit,
          semester,
          topicsCovered,
          examWeightage
        ]
      );
      noteId = (noteResult as unknown as { insertId: number }).insertId;
    } else {
      const noteResult = await query<{ insertId: number }>(
        'INSERT INTO notes (title, description, file_url, subject_id, uploaded_by, page_count, unit, semester, topics_covered, exam_weightage) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [title, description || null, fileUrl, subjectId, session.id, pageCount, unit, semester, topicsCovered, examWeightage]
      );
      noteId = (noteResult as unknown as { insertId: number }).insertId;
    }

    let chunksCreated = 0;
    let embeddingsGenerated = 0;

    // Only chunk and embed if text was successfully extracted
    if (hasText) {
      const chunks = chunkText(extractedText);
      const chunkIds: number[] = [];

      // Insert chunks into database (kept for future AI/search features)
      for (const chunk of chunks) {
        const chunkResult = await query<{ insertId: number }>(
          'INSERT INTO note_chunks (note_id, chunk_index, content) VALUES (?, ?, ?)',
          [noteId, chunk.index, chunk.content]
        );
        chunkIds.push((chunkResult as unknown as { insertId: number }).insertId);
      }
      chunksCreated = chunks.length;

      // Only generate HuggingFace embeddings if the Global AI Switch is flipped ON
      if (flags.ai_features) {
        try {
          const chunkTexts = chunks.map((c) => c.content);
          const embeddings = await generateEmbeddings(chunkTexts);
          embeddingsGenerated = embeddings.length;
          
          for (let i = 0; i < embeddings.length; i++) {
            await query(
              'INSERT INTO note_embeddings (chunk_id, subject_id, embedding) VALUES (?, ?, ?)',
              [chunkIds[i], subjectId, JSON.stringify(embeddings[i])]
            );
          }
        } catch (e) {
          console.error("Embedding generation failed, but upload succeeded:", e);
        }
      }
    }

    return NextResponse.json({
      success: true,
      note: {
        id: noteId,
        title,
        format: parsed.format.toUpperCase(),
        pageCount,
        chunksCreated,
        embeddingsGenerated,
        textExtracted: hasText,
      },
    });
  } catch (error) {
    console.error('Upload error:', error);
    const message = error instanceof Error ? error.message : 'Upload failed';
    
    // Return 400 for document parsing/validation errors, 500 for truly unexpected failures
    const isParseError = error instanceof Error && (
      message.includes('Could not extract') ||
      message.includes('Failed to parse') ||
      message.includes('Unsupported file format') ||
      message.includes('Invalid PDF') ||
      message.includes('is not a valid PDF')
    );
    
    return NextResponse.json(
      { error: isParseError ? message : `Upload failed: ${message}` },
      { status: isParseError ? 400 : 500 }
    );
  }
}

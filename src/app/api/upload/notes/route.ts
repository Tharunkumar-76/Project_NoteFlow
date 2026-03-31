import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { validateFileUpload, validationError } from '@/lib/validators';

const ALLOWED_DOC_EXTENSIONS = ['.pdf'];
const MAX_MATERIAL_SIZE = 50 * 1024 * 1024; // 50MB

export async function POST(req: Request) {
  try {
    const session = await getSession();
    
    // RBAC Check
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (session.role !== 'TEACHER' && session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden. Only Teachers can upload material.' }, { status: 403 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return validationError('No file provided');
    }

    // Read file buffer for magic-byte validation
    const buffer = Buffer.from(await file.arrayBuffer());

    // Validate file: extension allowlist, size, and magic bytes
    const fileV = validateFileUpload(file, buffer, {
      allowedExtensions: ALLOWED_DOC_EXTENSIONS,
      maxSizeBytes: MAX_MATERIAL_SIZE,
      checkMagicBytes: true,
    });
    if (!fileV.valid) return validationError(fileV.error!);

    // Use validated extension
    const filename = `material-${Date.now()}-${Math.random().toString(36).slice(2)}${fileV.extension}`;

    const uploadDir = join(process.cwd(), 'public', 'uploads', 'notes');
    await mkdir(uploadDir, { recursive: true });
    await writeFile(join(uploadDir, filename), buffer);

    const url = `/uploads/notes/${filename}`;
    return NextResponse.json({ url, success: true });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { validateFileUpload, sanitizeFileName, validationError } from '@/lib/validators';

const ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
const MAX_AVATAR_SIZE = 5 * 1024 * 1024; // 5MB

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return validationError('No file provided');
    }

    // Read file buffer for magic-byte validation
    const buffer = Buffer.from(await file.arrayBuffer());

    // Validate file: image extension allowlist, size, and magic bytes
    const fileV = validateFileUpload(file, buffer, {
      allowedExtensions: ALLOWED_IMAGE_EXTENSIONS,
      maxSizeBytes: MAX_AVATAR_SIZE,
      checkMagicBytes: true,
    });
    if (!fileV.valid) return validationError(fileV.error!);

    // Use validated extension (not user-provided split)
    const filename = `avatar-${session.id}-${Date.now()}-${Math.random().toString(36).slice(2)}${fileV.extension}`;

    const uploadDir = join(process.cwd(), 'public', 'uploads', 'avatars');
    await mkdir(uploadDir, { recursive: true });
    await writeFile(join(uploadDir, filename), buffer);

    const url = `/uploads/avatars/${filename}`;
    return NextResponse.json({ url });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}

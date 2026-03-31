import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { query } from '@/lib/db';
import { validateFileUpload, validationError } from '@/lib/validators';

const ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
const ALLOWED_FILE_EXTENSIONS = ['.pdf'];
const ALL_ALLOWED = [...ALLOWED_IMAGE_EXTENSIONS, ...ALLOWED_FILE_EXTENSIONS];

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;  // 5MB
const MAX_FILE_SIZE = 10 * 1024 * 1024;  // 10MB

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const groupIdStr = formData.get('groupId') as string | null;

    if (!file) return validationError('No file provided');
    if (!groupIdStr) return validationError('Group ID is required');

    const groupId = parseInt(groupIdStr, 10);
    if (isNaN(groupId) || groupId < 1) return validationError('Invalid group ID');

    // Resolve current user ID
    const userResult = await query<any[]>('SELECT id FROM users WHERE user_id = ?', [session.user_id]);
    const currentUserId = userResult[0]?.id || session.id;

    // Verify membership
    const membership = await query<any[]>(
      'SELECT id FROM group_members WHERE group_id = ? AND user_id = ?',
      [groupId, currentUserId]
    );
    if (membership.length === 0) {
      return NextResponse.json({ error: 'Not a member of this group' }, { status: 403 });
    }

    // Read file buffer
    const buffer = Buffer.from(await file.arrayBuffer());

    // Determine file type & limits
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    const isImage = ALLOWED_IMAGE_EXTENSIONS.includes(ext);
    const maxSize = isImage ? MAX_IMAGE_SIZE : MAX_FILE_SIZE;

    const fileV = validateFileUpload(file, buffer, {
      allowedExtensions: ALL_ALLOWED,
      maxSizeBytes: maxSize,
      checkMagicBytes: true,
    });
    if (!fileV.valid) return validationError(fileV.error!);

    // Generate safe filename
    const filename = `group-${groupId}-${Date.now()}-${Math.random().toString(36).slice(2)}${fileV.extension}`;

    // Store in public/uploads/groups/
    const uploadDir = join(process.cwd(), 'public', 'uploads', 'groups');
    await mkdir(uploadDir, { recursive: true });
    await writeFile(join(uploadDir, filename), buffer);

    const url = `/uploads/groups/${filename}`;
    const messageType = isImage ? 'IMAGE' : 'FILE';

    return NextResponse.json({
      success: true,
      url,
      fileName: file.name,
      type: messageType,
    });
  } catch (error) {
    console.error('Group upload error:', error);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}

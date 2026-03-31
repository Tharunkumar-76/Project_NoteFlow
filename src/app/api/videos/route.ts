import { NextRequest, NextResponse } from 'next/server';
import { getSession, requireRole } from '@/lib/auth';
import { query } from '@/lib/db';
import { parseYouTubeUrl } from '@/lib/youtube';
import type { Video } from '@/types';
import { getPlatformSettings } from '@/lib/settings';

// POST — Teacher uploads a video link
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!requireRole(session.role, 'TEACHER')) {
      return NextResponse.json({ error: 'Only teachers can add videos' }, { status: 403 });
    }

    const flags = await getPlatformSettings();

    const body = await req.json();
    const { title, description, youtubeUrl, videoType, subjectId, noteId, difficultyLevel, importance, tags, timestamps } = body;

    if (!title || !youtubeUrl || !subjectId) {
      return NextResponse.json(
        { error: 'Title, YouTube URL, and subject are required' },
        { status: 400 }
      );
    }

    const type = videoType === 'PLAYLIST' ? 'PLAYLIST' : 'SINGLE';
    const parsed = parseYouTubeUrl(youtubeUrl, type);

    if (!parsed) {
      return NextResponse.json(
        { error: 'Invalid YouTube URL. Please paste a valid YouTube video or playlist link.' },
        { status: 400 }
      );
    }

    let result;
    if (flags.enable_advanced_uploads) {
      let tagsJson = null;
      try {
        if (tags) {
          const tagsArr = tags.split(',').map((t: string) => t.trim()).filter((t: string) => t.length > 0);
          if (tagsArr.length > 0) tagsJson = JSON.stringify(tagsArr);
        }
      } catch { /* ignore JSON error */ }

      let timestampsJson = null;
      try {
          if (timestamps && Array.isArray(timestamps) && timestamps.length > 0) {
              timestampsJson = JSON.stringify(timestamps);
          }
      } catch { /* ignore */ }

      result = await query<{ insertId: number }>(
        `INSERT INTO videos (title, description, youtube_url, youtube_id, video_type, thumbnail_url, subject_id, note_id, uploaded_by, difficulty_level, importance, tags, timestamps)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          title,
          description || null,
          youtubeUrl.trim(),
          parsed.id,
          parsed.type,
          parsed.thumbnailUrl,
          parseInt(subjectId),
          noteId ? parseInt(noteId) : null,
          session.id,
          difficultyLevel || 'BEGINNER',
          importance || 'MEDIUM',
          tagsJson,
          timestampsJson
        ]
      );
    } else {
      let timestampsJson = null;
      try {
          if (timestamps && Array.isArray(timestamps) && timestamps.length > 0) {
              timestampsJson = JSON.stringify(timestamps);
          }
      } catch { /* ignore */ }

      result = await query<{ insertId: number }>(
        `INSERT INTO videos (title, description, youtube_url, youtube_id, video_type, thumbnail_url, subject_id, note_id, uploaded_by, timestamps)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          title,
          description || null,
          youtubeUrl.trim(),
          parsed.id,
          parsed.type,
          parsed.thumbnailUrl,
          parseInt(subjectId),
          noteId ? parseInt(noteId) : null,
          session.id,
          timestampsJson
        ]
      );
    }

    const insertId = (result as unknown as { insertId: number }).insertId;

    return NextResponse.json({
      success: true,
      video: {
        id: insertId,
        title,
        videoType: parsed.type,
        youtubeId: parsed.id,
        thumbnailUrl: parsed.thumbnailUrl,
        embedUrl: parsed.embedUrl,
      },
    });
  } catch (error) {
    console.error('Video upload error:', error);
    const message = error instanceof Error ? error.message : 'Failed to add video';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// GET — List videos with optional filters
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const subjectId = searchParams.get('subjectId');
    const courseCode = searchParams.get('courseCode');
    const department = searchParams.get('department');
    const noteId = searchParams.get('noteId');

    let sql = `
      SELECT v.*, s.course_code, s.name as subject_name, u.name as uploader_name
      FROM videos v
      JOIN subjects s ON v.subject_id = s.id
      JOIN users u ON v.uploaded_by = u.id
      WHERE 1=1
    `;
    const params: unknown[] = [];

    if (subjectId) {
      sql += ' AND v.subject_id = ?';
      params.push(parseInt(subjectId));
    }

    if (courseCode) {
      sql += ' AND s.course_code = ?';
      params.push(courseCode);
    }

    if (department) {
      sql += ' AND s.department = ?';
      params.push(department);
    }

    if (noteId) {
      sql += ' AND v.note_id = ?';
      params.push(parseInt(noteId));
    }

    sql += ' ORDER BY v.created_at DESC';

    const videos = await query<Video[]>(sql, params);
    return NextResponse.json({ videos });
  } catch (error) {
    console.error('Videos fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch videos' }, { status: 500 });
  }
}

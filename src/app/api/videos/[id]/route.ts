import { NextRequest, NextResponse } from 'next/server';
import { getSession, requireRole } from '@/lib/auth';
import { query } from '@/lib/db';
import type { Video } from '@/types';

// GET — Fetch single video by ID
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    const videos = await query<Video[]>(
      `SELECT v.*, s.course_code, s.name as subject_name, u.name as uploader_name
       FROM videos v
       JOIN subjects s ON v.subject_id = s.id
       JOIN users u ON v.uploaded_by = u.id
       WHERE v.id = ?`,
      [parseInt(id)]
    );

    if (!videos || videos.length === 0) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    }

    return NextResponse.json({ video: videos[0] });
  } catch (error) {
    console.error('Video fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch video' }, { status: 500 });
  }
}

// PUT — Edit video title/description (owner or admin)
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const videoId = parseInt(id);

    // Check ownership
    const videos = await query<Video[]>(
      'SELECT * FROM videos WHERE id = ?',
      [videoId]
    );

    if (!videos || videos.length === 0) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    }

    const video = videos[0];
    if (video.uploaded_by !== session.id && !requireRole(session.role, 'ADMIN')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const { title, description } = body;

    if (!title?.trim()) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    await query(
      'UPDATE videos SET title = ?, description = ? WHERE id = ?',
      [title.trim(), description?.trim() || null, videoId]
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Video update error:', error);
    return NextResponse.json({ error: 'Failed to update video' }, { status: 500 });
  }
}

// DELETE — Delete video (owner or admin)
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const videoId = parseInt(id);

    const videos = await query<Video[]>(
      'SELECT * FROM videos WHERE id = ?',
      [videoId]
    );

    if (!videos || videos.length === 0) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    }

    const video = videos[0];
    if (video.uploaded_by !== session.id && !requireRole(session.role, 'ADMIN')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await query('DELETE FROM videos WHERE id = ?', [videoId]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Video delete error:', error);
    return NextResponse.json({ error: 'Failed to delete video' }, { status: 500 });
  }
}

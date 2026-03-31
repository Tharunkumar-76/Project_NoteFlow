import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';
import { eventBus } from '@/lib/event-bus';
import { createNotification, broadcastNotification } from '@/lib/notify';
import { validateString, validateId, validateEnum, validateOptionalString, validateOptionalInt, validateColor, sanitizeText, validationError } from '@/lib/validators';

export const dynamic = 'force-dynamic';

// GET — list groups or a specific group
export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const groupIdParam = searchParams.get('id');
  
  // DEBUG: Log the full session to understand what fields exist

  // Fetch fresh role from DB — try BOTH user_id (string) and id (number)
  let userResult = await query<any[]>('SELECT id, role, name FROM users WHERE user_id = ?', [session.user_id]);
  
  if (userResult.length === 0) {
    // Fallback: try by numeric id
    userResult = await query<any[]>('SELECT id, role, name FROM users WHERE id = ?', [session.id]);
  }

  const freshRole = userResult[0]?.role || session.role;
  const freshName = userResult[0]?.name || session.name;
  const currentUserId = userResult[0]?.id || session.id;
  const groupId = groupIdParam ? parseInt(groupIdParam, 10) : null;
  if (groupIdParam && (isNaN(groupId!) || groupId! < 1)) {
    return validationError('Invalid group ID');
  }

  // Helper: normalize bigint values before serializing JSON.
  const sanitizeBigInt = (obj: any): any => {
    if (obj === null || obj === undefined) return obj;
    if (typeof obj === 'bigint') return Number(obj);
    if (obj instanceof Date) return obj;
    if (Array.isArray(obj)) return obj.map(sanitizeBigInt);
    if (typeof obj === 'object') {
      const result: any = {};
      for (const key of Object.keys(obj)) {
        result[key] = sanitizeBigInt(obj[key]);
      }
      return result;
    }
    return obj;
  };

  try {
    if (groupId) {
      // Single group detail
      const groups = await query<any[]>(
        `SELECT sg.*, u.name as creator_name, u.avatar_url as creator_avatar
         FROM study_groups sg
         LEFT JOIN users u ON u.id = sg.created_by
         WHERE sg.id = ?`,
        [groupId]
      );
      if (groups.length === 0) return NextResponse.json({ error: 'Group not found' }, { status: 404 });

      const members = await query<any[]>(
        `SELECT gm.*, u.name, u.avatar_url, u.role as user_role, u.reputation_points
         FROM group_members gm
         LEFT JOIN users u ON u.id = gm.user_id
         WHERE gm.group_id = ?
         ORDER BY gm.joined_at ASC`,
        [groupId]
      );

      const messages = await query<any[]>(
        `SELECT gm.*, u.name, u.avatar_url,
                n.title as note_title, n.file_url as note_file_url,
                s.name as note_subject,
                qp.title as paper_title, qp.file_url as paper_file_url,
                v.title as video_title, v.youtube_url as video_url, v.thumbnail_url as video_thumbnail
         FROM group_messages gm
         LEFT JOIN users u ON u.id = gm.user_id
         LEFT JOIN notes n ON n.id = gm.shared_note_id
         LEFT JOIN subjects s ON s.id = n.subject_id
         LEFT JOIN question_papers qp ON qp.id = gm.shared_paper_id
         LEFT JOIN videos v ON v.id = gm.shared_video_id
         WHERE gm.group_id = ?
         ORDER BY gm.created_at DESC
         LIMIT 100`,
        [groupId]
      );

      const isMember = members.some((m: any) => m.user_id === currentUserId);
      const isAdmin = currentUserId === groups[0].created_by || members.some((m: any) => m.user_id === currentUserId && m.role === 'ADMIN');

      let pendingRequests: any[] = [];
      if (isAdmin) {
        pendingRequests = await query<any[]>(
          `SELECT r.*, u.name, u.avatar_url, u.reputation_points 
           FROM group_join_requests r 
           JOIN users u ON u.id = r.user_id 
           WHERE r.group_id = ? AND r.status = 'PENDING'
           ORDER BY r.created_at ASC`,
          [groupId]
        );
      }

      const requested = await query<any[]>(
        `SELECT id FROM group_join_requests WHERE group_id = ? AND user_id = ? AND status = 'PENDING'`,
        [groupId, currentUserId]
      );
      const isRequested = requested.length > 0;

      return NextResponse.json(sanitizeBigInt({
        success: true,
        group: groups[0],
        members,
        messages: messages.reverse(),
        isMember,
        isRequested,
        isAdmin,
        currentUserRole: freshRole,
        currentUserName: freshName,
        pendingRequests,
        currentUserId: currentUserId
      }));
    }

    // List all groups
    const groups = await query<any[]>(
      `SELECT sg.*, u.name as creator_name,
              (SELECT COUNT(*) FROM group_members WHERE group_id = sg.id) as member_count,
              (SELECT COUNT(*) FROM group_join_requests WHERE group_id = sg.id AND status = 'PENDING') as pending_count
       FROM study_groups sg
       LEFT JOIN users u ON u.id = sg.created_by
       ORDER BY sg.created_at DESC`,
      []
    );

    // Check which groups the user is a member of
    const myGroups = await query<any[]>(
      `SELECT group_id FROM group_members WHERE user_id = ?`,
      [currentUserId]
    );
    const myGroupIds = new Set(myGroups.map((g: any) => g.group_id));

    const requestedGroups = await query<any[]>(
      `SELECT group_id FROM group_join_requests WHERE user_id = ? AND status = 'PENDING'`,
      [currentUserId]
    );
    const requestedGroupIds = new Set(requestedGroups.map((g: any) => g.group_id));

    return NextResponse.json(sanitizeBigInt({
      success: true,
      currentUserRole: freshRole,
      currentUserName: freshName,
      groups: groups.map((g: any) => ({ 
        ...g, 
        isMember: myGroupIds.has(g.id),
        isRequested: requestedGroupIds.has(g.id)
      }))
    }));
  } catch (error) {
    console.error('Groups GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch groups', details: String(error) }, { status: 500 });
  }
}

// POST — create group, join, leave, message, approve_join, reject_join
export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const { action, groupId, message, color, requestId } = body;

    // Fetch fresh role from DB in case session is stale
    const userResult = await query<any[]>('SELECT id, role, name FROM users WHERE user_id = ?', [session.user_id]);
    const freshRole = userResult[0]?.role || session.role;
    const currentUserId = userResult[0]?.id || session.id;

    // Validate action
    const VALID_ACTIONS = ['create', 'join', 'leave', 'message', 'approve_join', 'reject_join', 'share_note', 'share_paper', 'share_video', 'delete_message', 'pin_message'] as const;
    const actionV = validateEnum(action, 'Action', VALID_ACTIONS);
    if (!actionV.valid) return validationError(actionV.error!);

    // Fetch group info if groupId is provided (for notifications)
    let groupName = 'Study Group';
    if (groupId && !isNaN(parseInt(groupId))) {
      const gInfo = await query<any[]>('SELECT name FROM study_groups WHERE id = ?', [groupId]);
      if (gInfo.length > 0) groupName = gInfo[0].name;
    }

    if (action === 'create') {
      if (freshRole !== 'TEACHER' && freshRole !== 'ADMIN') {
        return NextResponse.json({ error: 'Only teachers and admins can create groups' }, { status: 403 });
      }

      // Validate and sanitize name
      const nameV = validateString(body.name, 'Name', { minLength: 1, maxLength: 100 });
      if (!nameV.valid) return validationError(nameV.error!);
      const name = nameV.value;

      const descV = validateOptionalString(body.description, 'Description', { maxLength: 500 });
      if (!descV.valid) return validationError(descV.error!);
      const description = descV.value;

      const subjectV = validateOptionalString(body.subject, 'Subject', { maxLength: 100 });
      if (!subjectV.valid) return validationError(subjectV.error!);
      const subject = subjectV.value;

      const color = body.color ? (validateColor(body.color, 'Color').valid ? body.color : '#3b82f6') : '#3b82f6';
      const maxMembersV = validateOptionalInt(body.maxMembers, 'Max members', { min: 2, max: 100 });
      const maxMembers = maxMembersV.valid && maxMembersV.value ? maxMembersV.value : 20;

      const result = await query<any>(
        `INSERT INTO study_groups (name, description, subject, color, max_members, created_by)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [name, description || null, subject || null, color || '#3b82f6', maxMembers || 20, session.id]
      );

      // Auto-join as admin
      await query(
        `INSERT INTO group_members (group_id, user_id, role) VALUES (?, ?, 'ADMIN')`,
        [result.insertId, session.id]
      );

      return NextResponse.json({ success: true, groupId: result.insertId });
    }

    if (action === 'join') {
      const groupIdV = validateId(body.groupId, 'Group ID');
      if (!groupIdV.valid) return validationError(groupIdV.error!);
      const groupId = groupIdV.value;

      const messageV = validateOptionalString(body.message, 'Message', { maxLength: 500 });
      if (!messageV.valid) return validationError(messageV.error!);
      const reqMessage = messageV.value;

      // Check member count
      const members = await query<any[]>(
        `SELECT COUNT(*) as cnt FROM group_members WHERE group_id = ?`,
        [groupId]
      );
      const groupInfo = await query<any[]>(
        `SELECT name, max_members FROM study_groups WHERE id = ?`,
        [groupId]
      );
      if (members[0]?.cnt >= (groupInfo[0]?.max_members || 20)) {
        return NextResponse.json({ error: 'Group is full' }, { status: 400 });
      }

      // Insert into group_join_requests instead of group_members
      await query(
        `INSERT INTO group_join_requests (group_id, user_id, message, status) VALUES (?, ?, ?, 'PENDING')
         ON DUPLICATE KEY UPDATE status = 'PENDING', message = VALUES(message)`,
        [groupId, session.id, reqMessage || null]
      );

      // 🔴 SSE: Notify admins of new request
      const admins = await query<any[]>(
        `SELECT user_id FROM group_members WHERE group_id = ? AND role = 'ADMIN'
         UNION
         SELECT created_by as user_id FROM study_groups WHERE id = ?`,
        [groupId, groupId]
      );
      
      for (const a of admins) {
        await createNotification(
          a.user_id,
          'SYSTEM',
          `New Join Request`,
          `${userResult[0]?.name || session.name} requested to join "${groupInfo[0]?.name}"`,
          `/groups`
        );
      }

      return NextResponse.json({ success: true, requested: true });
    }

    if (action === 'approve_join') {
      const requestIdV = validateId(body.requestId, 'Request ID');
      if (!requestIdV.valid) return validationError(requestIdV.error!);
      const requestId = requestIdV.value;

      const request = await query<any[]>(
        `SELECT r.*, g.name as groupName 
         FROM group_join_requests r
         JOIN study_groups g ON g.id = r.group_id
         WHERE r.id = ?`,
        [requestId]
      );
      if (request.length === 0) return NextResponse.json({ error: 'Request not found' }, { status: 404 });
      
      const groupId = request[0].group_id;
      const targetUserId = request[0].user_id;

      // Verify admin
      const isAdminCheck = await query<any[]>(
        `SELECT id FROM study_groups WHERE id = ? AND created_by = ?
         UNION
         SELECT id FROM group_members WHERE group_id = ? AND user_id = ? AND role = 'ADMIN'`,
        [groupId, currentUserId, groupId, currentUserId]
      );
      if (isAdminCheck.length === 0) return NextResponse.json({ error: 'Unauthorized to approve' }, { status: 403 });

      // Update request to APPROVED
      await query(`UPDATE group_join_requests SET status = 'APPROVED' WHERE id = ?`, [requestId]);

      // Add to group_members
      await query(`INSERT IGNORE INTO group_members (group_id, user_id, role) VALUES (?, ?, 'MEMBER')`, [groupId, targetUserId]);

      // System message
      const targetUser = await query<any[]>(`SELECT name, avatar_url FROM users WHERE id = ?`, [targetUserId]);
      const sysMsg = `We're happy to have you here, ${targetUser[0]?.name || 'new member'}! 🎉`;
      const msgRes = await query<any>(`INSERT INTO group_messages (group_id, user_id, message) VALUES (?, ?, ?)`, [groupId, currentUserId, sysMsg]);

      // Broadcast new message
      const groupMembers = await query<any[]>(`SELECT user_id FROM group_members WHERE group_id = ?`, [groupId]);
      const memberIds = groupMembers.map((m: any) => m.user_id);
      eventBus.broadcast({
        type: 'group_message',
        data: {
          id: msgRes.insertId,
          group_id: Number(groupId),
          user_id: currentUserId,
          name: userResult[0]?.name || session.name,
          avatar_url: session.avatar_url,
          message: sysMsg,
          created_at: new Date().toISOString(),
        },
        targetUserIds: memberIds,
      });

      // Broadcast join event to everyone
      eventBus.broadcast({
        type: 'group_member_joined',
        data: {
          groupId: Number(groupId),
          userId: targetUserId,
          userName: targetUser[0]?.name,
          avatarUrl: targetUser[0]?.avatar_url,
          groupName: request[0].groupName,
        },
        targetUserIds: memberIds,
      });

      // Send direct notification to user (PERSISTENT + REAL-TIME)
      await createNotification(
        targetUserId,
        'GROUP_JOIN',
        `Request Approved!`,
        `Your request to join "${request[0].groupName}" was approved.`,
        `/groups?id=${groupId}`
      );

      // Notify existing members
      const existingMembers = memberIds.filter((id: number) => id !== targetUserId);
      if (existingMembers.length > 0) {
        await broadcastNotification(
          existingMembers,
          'GROUP_JOIN',
          `New member joined`,
          `${targetUser[0]?.name || 'Someone'} joined "${request[0].groupName}"`,
          `/groups?id=${groupId}`
        );
      }

      return NextResponse.json({ success: true });
    }

    if (action === 'reject_join') {
      const requestIdV = validateId(body.requestId, 'Request ID');
      if (!requestIdV.valid) return validationError(requestIdV.error!);
      const requestId = requestIdV.value;

      const request = await query<any[]>(
        `SELECT r.*, g.name as groupName 
         FROM group_join_requests r
         JOIN study_groups g ON g.id = r.group_id
         WHERE r.id = ?`,
        [requestId]
      );
      if (request.length === 0) return NextResponse.json({ error: 'Request not found' }, { status: 404 });
      
      const groupId = request[0].group_id;
      const targetUserId = request[0].user_id;

      // Verify admin
      const isAdminCheck = await query<any[]>(
        `SELECT id FROM study_groups WHERE id = ? AND created_by = ?
         UNION
         SELECT id FROM group_members WHERE group_id = ? AND user_id = ? AND role = 'ADMIN'`,
        [groupId, currentUserId, groupId, currentUserId]
      );
      if (isAdminCheck.length === 0) return NextResponse.json({ error: 'Unauthorized to reject' }, { status: 403 });

      await query(`UPDATE group_join_requests SET status = 'REJECTED' WHERE id = ?`, [requestId]);
      
      // Optionally notify
      eventBus.sendToUser(targetUserId, 'notification', {
        title: `Request Declined`,
        message: `Your request to join "${request[0].groupName}" was declined.`,
        type: 'SYSTEM',
      });

      return NextResponse.json({ success: true });
    }

    if (action === 'leave') {
      const groupIdV = validateId(body.groupId, 'Group ID');
      if (!groupIdV.valid) return validationError(groupIdV.error!);
      const groupId = groupIdV.value;

      const groupInfo = await query<any[]>(
        `SELECT name FROM study_groups WHERE id = ?`,
        [groupId]
      );

      await query(
        `DELETE FROM group_members WHERE group_id = ? AND user_id = ?`,
        [groupId, currentUserId]
      );

      // 🔴 SSE: Broadcast member left
      const groupMembers = await query<any[]>(
        `SELECT user_id FROM group_members WHERE group_id = ?`,
        [groupId]
      );
      eventBus.broadcast({
        type: 'group_member_left',
        data: {
          groupId: Number(groupId),
          userId: currentUserId,
          userName: userResult[0]?.name || session.name,
          groupName: groupInfo[0]?.name,
        },
        targetUserIds: groupMembers.map((m: any) => m.user_id),
      });

      return NextResponse.json({ success: true });
    }

    if (action === 'message') {
      const groupIdV = validateId(body.groupId, 'Group ID');
      if (!groupIdV.valid) return validationError(groupIdV.error!);
      const groupId = groupIdV.value;

      // Validate and sanitize message (max 2000 chars)
      const messageV = validateString(body.message, 'Message', { minLength: 1, maxLength: 2000 });
      if (!messageV.valid) return validationError(messageV.error!);
      const message = messageV.value;

      // Optional attachment fields
      const messageType = body.messageType || 'TEXT';
      const validTypes = ['TEXT', 'IMAGE', 'FILE'];
      if (!validTypes.includes(messageType)) return validationError('Invalid message type');
      const attachmentUrl = body.attachmentUrl || null;
      const attachmentName = body.attachmentName || null;

      // Verify membership
      const membership = await query<any[]>(
        `SELECT id FROM group_members WHERE group_id = ? AND user_id = ?`,
        [groupId, currentUserId]
      );
      if (membership.length === 0) return NextResponse.json({ error: 'Not a member' }, { status: 403 });

      const result = await query<any>(
        `INSERT INTO group_messages (group_id, user_id, message, message_type, attachment_url, attachment_name) VALUES (?, ?, ?, ?, ?, ?)`,
        [groupId, currentUserId, message.trim(), messageType, attachmentUrl, attachmentName]
      );

      // 🔴 SSE: Broadcast new message to all group members
      const groupMembers = await query<any[]>(
        `SELECT user_id FROM group_members WHERE group_id = ?`,
        [groupId]
      );

      const messageData = {
        id: result.insertId,
        group_id: Number(groupId),
        user_id: session.id,
        name: session.name,
        avatar_url: session.avatar_url,
        message: message.trim(),
        message_type: messageType,
        attachment_url: attachmentUrl,
        attachment_name: attachmentName,
        created_at: new Date().toISOString(),
      };

      eventBus.broadcast({
        type: 'group_message',
        data: messageData,
        targetUserIds: groupMembers.map((m: any) => m.user_id),
      });

      // 🔴 Also send notification SSE to members (except sender)
      const otherMembers = groupMembers.filter((m: any) => m.user_id !== session.id);
      // 🔴 Persistent + Real-time Notification
      if (otherMembers.length > 0) {
        await broadcastNotification(
          otherMembers.map((m: any) => m.user_id),
          'GROUP_MESSAGE',
          `${session.name} sent a message`,
          message.trim().substring(0, 100),
          `/groups?id=${groupId}`
        );
      }

      return NextResponse.json({ success: true });
    }

    if (action === 'share_note') {
      const groupIdV = validateId(body.groupId, 'Group ID');
      if (!groupIdV.valid) return validationError(groupIdV.error!);
      const groupId = groupIdV.value;

      const noteIdV = validateId(body.noteId, 'Note ID');
      if (!noteIdV.valid) return validationError(noteIdV.error!);
      const noteId = noteIdV.value;

      // Verify membership
      const membership = await query<any[]>(
        `SELECT id FROM group_members WHERE group_id = ? AND user_id = ?`,
        [groupId, currentUserId]
      );
      if (membership.length === 0) return NextResponse.json({ error: 'Not a member' }, { status: 403 });

      // Verify note exists
      const noteResult = await query<any[]>(
        `SELECT n.id, n.title, n.file_url, s.name as subject_name
         FROM notes n LEFT JOIN subjects s ON s.id = n.subject_id
         WHERE n.id = ?`,
        [noteId]
      );
      if (noteResult.length === 0) return NextResponse.json({ error: 'Note not found' }, { status: 404 });
      const note = noteResult[0];

      const messageText = `📄 Shared: ${note.title}`;
      const result = await query<any>(
        `INSERT INTO group_messages (group_id, user_id, message, message_type, shared_note_id) VALUES (?, ?, ?, 'NOTE', ?)`,
        [groupId, currentUserId, messageText, noteId]
      );

      // SSE broadcast
      const groupMembers = await query<any[]>(
        `SELECT user_id FROM group_members WHERE group_id = ?`,
        [groupId]
      );

      const messageData = {
        id: result.insertId,
        group_id: Number(groupId),
        user_id: session.id,
        name: session.name,
        avatar_url: session.avatar_url,
        message: messageText,
        message_type: 'NOTE',
        shared_note_id: noteId,
        note_title: note.title,
        note_file_url: note.file_url,
        note_subject: note.subject_name,
        created_at: new Date().toISOString(),
      };

      eventBus.broadcast({
        type: 'group_message',
        data: messageData,
        targetUserIds: groupMembers.map((m: any) => m.user_id),
      });

      const otherMembers = groupMembers.filter((m: any) => m.user_id !== session.id);
      // 🔴 Persistent + Real-time Notification
      if (otherMembers.length > 0) {
        await broadcastNotification(
          otherMembers.map((m: any) => m.user_id),
          'GROUP_MESSAGE',
          `${session.name} shared a note`,
          `📄 ${note.title}`,
          `/groups?id=${groupId}`
        );
      }

      return NextResponse.json({ success: true });
    }

    if (action === 'share_paper') {
      const groupIdV = validateId(body.groupId, 'Group ID');
      if (!groupIdV.valid) return validationError(groupIdV.error!);
      const groupId = groupIdV.value;

      const paperIdV = validateId(body.paperId, 'Paper ID');
      if (!paperIdV.valid) return validationError(paperIdV.error!);
      const paperId = paperIdV.value;

      // Verify membership
      const membership = await query<any[]>(
        `SELECT id FROM group_members WHERE group_id = ? AND user_id = ?`,
        [groupId, currentUserId]
      );
      if (membership.length === 0) return NextResponse.json({ error: 'Not a member' }, { status: 403 });

      // Verify paper exists
      const paperResult = await query<any[]>(
        `SELECT qp.id, qp.title, qp.file_url, s.name as subject_name
         FROM question_papers qp LEFT JOIN subjects s ON s.id = qp.subject_id
         WHERE qp.id = ?`,
        [paperId]
      );
      if (paperResult.length === 0) return NextResponse.json({ error: 'Paper not found' }, { status: 404 });
      const paper = paperResult[0];

      const messageText = `📄 Shared: ${paper.title}`;
      const result = await query<any>(
        `INSERT INTO group_messages (group_id, user_id, message, message_type, shared_paper_id) VALUES (?, ?, ?, 'PAPER', ?)`,
        [groupId, currentUserId, messageText, paperId]
      );

      // SSE broadcast
      const groupMembers = await query<any[]>(
        `SELECT user_id FROM group_members WHERE group_id = ?`,
        [groupId]
      );

      const messageData = {
        id: result.insertId,
        group_id: Number(groupId),
        user_id: session.id,
        name: session.name,
        avatar_url: session.avatar_url,
        message: messageText,
        message_type: 'PAPER',
        shared_paper_id: paperId,
        paper_title: paper.title,
        paper_file_url: paper.file_url,
        paper_subject: paper.subject_name,
        created_at: new Date().toISOString(),
      };

      eventBus.broadcast({
        type: 'group_message',
        data: messageData,
        targetUserIds: groupMembers.map((m: any) => m.user_id),
      });

      const otherMembers = groupMembers.filter((m: any) => m.user_id !== session.id);
      if (otherMembers.length > 0) {
        await broadcastNotification(
          otherMembers.map((m: any) => m.user_id),
          'GROUP_MESSAGE',
          `${session.name} shared a question paper`,
          `📄 ${paper.title}`,
          `/groups?id=${groupId}`
        );
      }

      return NextResponse.json({ success: true });
    }

    if (action === 'share_video') {
      const groupIdV = validateId(body.groupId, 'Group ID');
      if (!groupIdV.valid) return validationError(groupIdV.error!);
      const groupId = groupIdV.value;

      const videoIdV = validateId(body.videoId, 'Video ID');
      if (!videoIdV.valid) return validationError(videoIdV.error!);
      const videoId = videoIdV.value;

      // Verify membership
      const membership = await query<any[]>(
        `SELECT id FROM group_members WHERE group_id = ? AND user_id = ?`,
        [groupId, currentUserId]
      );
      if (membership.length === 0) return NextResponse.json({ error: 'Not a member' }, { status: 403 });

      // Verify video exists
      const videoResult = await query<any[]>(
        `SELECT v.id, v.title, v.youtube_url, v.thumbnail_url, s.name as subject_name
         FROM videos v LEFT JOIN subjects s ON s.id = v.subject_id
         WHERE v.id = ?`,
        [videoId]
      );
      if (videoResult.length === 0) return NextResponse.json({ error: 'Video not found' }, { status: 404 });
      const video = videoResult[0];

      const messageText = `📺 Shared: ${video.title}`;
      const result = await query<any>(
        `INSERT INTO group_messages (group_id, user_id, message, message_type, shared_video_id) VALUES (?, ?, ?, 'VIDEO', ?)`,
        [groupId, currentUserId, messageText, videoId]
      );

      // SSE broadcast
      const groupMembers = await query<any[]>(
        `SELECT user_id FROM group_members WHERE group_id = ?`,
        [groupId]
      );

      const messageData = {
        id: result.insertId,
        group_id: Number(groupId),
        user_id: session.id,
        name: session.name,
        avatar_url: session.avatar_url,
        message: messageText,
        message_type: 'VIDEO',
        shared_video_id: videoId,
        video_title: video.title,
        video_url: video.youtube_url,
        video_thumbnail: video.thumbnail_url,
        video_subject: video.subject_name,
        created_at: new Date().toISOString(),
      };

      eventBus.broadcast({
        type: 'group_message',
        data: messageData,
        targetUserIds: groupMembers.map((m: any) => m.user_id),
      });

      const otherMembers = groupMembers.filter((m: any) => m.user_id !== session.id);
      if (otherMembers.length > 0) {
        await broadcastNotification(
          otherMembers.map((m: any) => m.user_id),
          'GROUP_MESSAGE',
          `${session.name} shared a video`,
          `📺 ${video.title}`,
          `/groups?id=${groupId}`
        );
      }

      return NextResponse.json({ success: true });
    }

    if (action === 'delete_message') {
      const messageIdV = validateId(body.messageId, 'Message ID');
      if (!messageIdV.valid) return validationError(messageIdV.error!);
      const messageId = messageIdV.value;
      const groupIdV = validateId(body.groupId, 'Group ID');
      if (!groupIdV.valid) return validationError(groupIdV.error!);
      const groupId = groupIdV.value;

      // Ensure user is the sender or admin
      const msgResult = await query<any[]>('SELECT user_id FROM group_messages WHERE id = ?', [messageId]);
      if (msgResult.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      if (msgResult[0].user_id !== currentUserId) {
          const membership = await query<any[]>(`SELECT role FROM group_members WHERE group_id = ? AND user_id = ?`, [groupId, currentUserId]);
          if (membership[0]?.role !== 'ADMIN' && freshRole !== 'ADMIN' && freshRole !== 'TEACHER') {
              return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
          }
      }

      await query('UPDATE group_messages SET is_deleted = true, message = "" WHERE id = ?', [messageId]);

      const groupMembers = await query<any[]>('SELECT user_id FROM group_members WHERE group_id = ?', [groupId]);
      eventBus.broadcast({
        type: 'group_message_deleted',
        data: { id: messageId, group_id: groupId },
        targetUserIds: groupMembers.map((m: any) => m.user_id),
      });

      return NextResponse.json({ success: true });
    }

    if (action === 'pin_message') {
      const messageIdV = validateId(body.messageId, 'Message ID');
      if (!messageIdV.valid) return validationError(messageIdV.error!);
      const messageId = messageIdV.value;
      const groupIdV = validateId(body.groupId, 'Group ID');
      if (!groupIdV.valid) return validationError(groupIdV.error!);
      const groupId = groupIdV.value;

      const membership = await query<any[]>(`SELECT role FROM group_members WHERE group_id = ? AND user_id = ?`, [groupId, currentUserId]);
      if (membership[0]?.role !== 'ADMIN' && freshRole !== 'ADMIN' && freshRole !== 'TEACHER') {
          return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
      }

      await query('UPDATE group_messages SET is_pinned = NOT is_pinned WHERE id = ?', [messageId]);
      
      const groupMembers = await query<any[]>('SELECT user_id FROM group_members WHERE group_id = ?', [groupId]);
      eventBus.broadcast({
        type: 'group_message_pinned',
        data: { id: messageId, group_id: groupId },
        targetUserIds: groupMembers.map((m: any) => m.user_id),
      });

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Groups POST error:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

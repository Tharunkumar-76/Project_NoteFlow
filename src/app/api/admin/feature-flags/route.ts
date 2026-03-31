import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { HttpError } from '@/lib/errors';

const DEFAULT_FLAGS = [
  { key: 'feature_flag_focus_mode', label: 'Focus Mode / Pomodoro', description: 'Enable the focus timer and Pomodoro session tracking for students.' },
  { key: 'feature_flag_knowledge_trails', label: 'Knowledge Trails', description: 'Allow users to create and follow learning trails.' },
  { key: 'feature_flag_study_groups', label: 'Study Groups & Chat', description: 'Enable group creation, messaging, and collaboration.' },
  { key: 'feature_flag_quick_notes', label: 'Quick Notes', description: 'Enable the personal quick notes scratchpad feature.' },
  { key: 'feature_flag_polls', label: 'Community Polls', description: 'Allow users to create and vote on polls.' },
  { key: 'feature_flag_leaderboard', label: 'Reputation Leaderboard', description: 'Display the global reputation leaderboard.' },
  { key: 'feature_flag_revision_tracker', label: 'Spaced Revision Tracker', description: 'Enable spaced repetition and revision scheduling.' },
  { key: 'feature_flag_events', label: 'Events & Hackathons', description: 'Enable event listing, registration, and feedback.' },
  { key: 'feature_flag_ideas', label: 'Ideas Hub', description: 'Allow students to share and vote on ideas.' },
  { key: 'feature_flag_bookmarks', label: 'Bookmarks & Collections', description: 'Enable bookmarking content into collections.' },
  { key: 'feature_flag_doubts', label: 'Doubt Resolution', description: 'Enable the doubt asking and answering system.' },
  { key: 'feature_flag_annotations', label: 'Note Annotations', description: 'Allow highlighting and commenting inside notes.' },
];

export async function GET() {
  try {
    await requireAdmin();

    // Load current flag values from platform_settings
    const settings = await prisma.platform_settings.findMany({
      where: { setting_key: { startsWith: 'feature_flag_' } }
    });

    const settingsMap: Record<string, string> = {};
    settings.forEach(s => { settingsMap[s.setting_key] = s.setting_value; });

    const flags = DEFAULT_FLAGS.map(f => ({
      ...f,
      enabled: settingsMap[f.key] !== 'false', // default to true if not set
    }));

    return NextResponse.json({ flags });
  } catch (error) {
    if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error('Feature Flags GET Error:', error);
    return NextResponse.json({ error: 'Failed to fetch feature flags' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();

    const body = await request.json();
    const { flags } = body as { flags: { key: string; enabled: boolean }[] };

    // Upsert each flag into platform_settings
    for (const flag of flags) {
      await prisma.platform_settings.upsert({
        where: { setting_key: flag.key },
        create: { setting_key: flag.key, setting_value: flag.enabled ? 'true' : 'false' },
        update: { setting_value: flag.enabled ? 'true' : 'false' },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error('Feature Flags POST Error:', error);
    return NextResponse.json({ error: 'Failed to save feature flags' }, { status: 500 });
  }
}

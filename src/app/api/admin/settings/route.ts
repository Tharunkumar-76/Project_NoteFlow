import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getPlatformSettings, updatePlatformSetting } from '@/lib/settings';

export async function GET() {
  try {
    // Allow anyone to read settings for client-side feature flags
    const settings = await getPlatformSettings();
    return NextResponse.json(settings);
  } catch (error) {
    console.error('API GET Settings Error:', error);
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { setting_key, setting_value } = await req.json();

    if (typeof setting_key !== 'string' || typeof setting_value !== 'boolean') {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    const success = await updatePlatformSetting(setting_key, setting_value);

    if (success) {
      return NextResponse.json({ success: true, [setting_key]: setting_value });
    } else {
      return NextResponse.json({ error: 'Failed to update setting in database' }, { status: 500 });
    }
  } catch (error) {
    console.error('API POST Settings Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

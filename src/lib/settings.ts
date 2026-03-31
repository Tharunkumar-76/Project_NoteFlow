import prisma from './prisma';

export async function getPlatformSettings(): Promise<Record<string, boolean>> {
  try {
    const rows = await prisma.platform_settings.findMany();
    
    const settings: Record<string, boolean> = {
      maintenance_mode: false,
      phase2_features: true,
      ai_features: true,
      enable_notes: true,
      enable_doubts: true,
      enable_events: true,
      enable_hub: true,
      enable_leaderboard: true,
      enable_timer: true,
      enable_quick_notes: true,
      enable_groups: true,
      enable_bookmarks: true,
      enable_revision: true,
      enable_planner: true,
    };

    if (Array.isArray(rows)) {
      rows.forEach((row) => {
        settings[row.setting_key] = row.setting_value === 'true';
      });
    }

    return settings;
  } catch (error) {
    console.error('Error fetching platform settings:', error);
    // Return defaults if table doesn't exist yet or DB error
    return {
      maintenance_mode: false,
      phase2_features: true,
      ai_features: true,
      enable_notes: true,
      enable_doubts: true,
      enable_events: true,
      enable_hub: true,
      enable_leaderboard: true,
      enable_timer: true,
      enable_quick_notes: true,
      enable_groups: true,
      enable_bookmarks: true,
      enable_revision: true,
      enable_planner: true,
    };
  }
}

export async function updatePlatformSetting(settingKey: string, settingValue: boolean): Promise<boolean> {
  try {
    await prisma.platform_settings.upsert({
      where: { setting_key: settingKey },
      update: { setting_value: settingValue ? 'true' : 'false' },
      create: {
        setting_key: settingKey,
        setting_value: settingValue ? 'true' : 'false'
      }
    });
    return true;
  } catch (error) {
    console.error(`Error updating platform setting ${settingKey}:`, error);
    return false;
  }
}

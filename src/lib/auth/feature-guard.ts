import { NextResponse } from 'next/server';
import { getPlatformSettings } from '@/lib/settings';

/**
 * Validates if a specific feature is enabled in the platform settings.
 * Returns true if the feature is enabled (or if the setting doesn't exist but is assumed true by default),
 * and false if the feature has been explicitly disabled.
 */
export async function isFeatureEnabled(featureKey: string): Promise<boolean> {
  const flags = await getPlatformSettings();
  
  // If the key exists in flags and is explicitly false, it's disabled.
  // Otherwise, default to true.
  if (featureKey in flags && flags[featureKey] === false) {
    return false;
  }
  
  return true;
}

/**
 * Use this in API route handlers. If the feature is disabled, it returns a 403 NextResponse immediately.
 * Otherwise, it returns null, meaning the handler can proceed.
 */
export async function enforceApiFeature(featureKey: string): Promise<NextResponse | null> {
  const enabled = await isFeatureEnabled(featureKey);
  if (!enabled) {
    return NextResponse.json(
      { error: 'This feature is currently disabled by administrators.' },
      { status: 403 }
    );
  }
  return null;
}

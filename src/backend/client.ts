import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? '';

/** Live mode needs both values. Without them the app stays a pure local demo. */
export const liveConfigured = SUPABASE_URL.length > 0 && SUPABASE_KEY.length > 0;

export const supabase = createClient(SUPABASE_URL || 'http://localhost', SUPABASE_KEY || 'missing', {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

/** Whether the project lets people in without an email (Authentication > Sign In / Providers > Anonymous). */
export async function anonymousEnabled(): Promise<boolean> {
  if (!liveConfigured) return false;
  try {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } });
    const j = (await r.json()) as { external?: { anonymous_users?: boolean } };
    return !!j.external?.anonymous_users;
  } catch {
    return false;
  }
}

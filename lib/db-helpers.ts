// Database helper functions
import { createClient } from '@/lib/supabase/server';
import type { Profile, MT5Account, DailyAccountStats } from '@/types/database';

/**
 * Get the current user's profile
 */
export async function getCurrentUserProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return null;

  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  return data;
}

/**
 * Check if current user is admin
 */
export async function isAdmin(): Promise<boolean> {
  const profile = await getCurrentUserProfile();
  return profile?.role === 'admin';
}

/**
 * Get all MT5 accounts for the current user
 */
export async function getUserMT5Accounts(userId?: string): Promise<MT5Account[]> {
  const supabase = await createClient();

  let query = supabase
    .from('mt5_accounts')
    .select('*')
    .order('created_at', { ascending: false });

  if (userId) {
    query = query.eq('user_id', userId);
  }

  const { data } = await query;
  return data || [];
}

/**
 * Get daily stats for an account
 */
export async function getAccountDailyStats(
  accountId: string,
  startDate?: string,
  endDate?: string
): Promise<DailyAccountStats[]> {
  const supabase = await createClient();

  let query = supabase
    .from('daily_account_stats')
    .select('*')
    .eq('account_id', accountId)
    .order('date', { ascending: false });

  if (startDate) {
    query = query.gte('date', startDate);
  }

  if (endDate) {
    query = query.lte('date', endDate);
  }

  const { data } = await query;
  return data || [];
}

/**
 * Get account summary (latest stats and snapshot)
 */
export async function getAccountSummary(accountId: string) {
  const supabase = await createClient();

  const [accountResult, latestStatsResult, latestSnapshotResult] = await Promise.all([
    supabase.from('mt5_accounts').select('*').eq('id', accountId).single(),
    supabase
      .from('daily_account_stats')
      .select('*')
      .eq('account_id', accountId)
      .order('date', { ascending: false })
      .limit(1)
      .single(),
    supabase
      .from('account_snapshots')
      .select('*')
      .eq('account_id', accountId)
      .order('snapshot_time', { ascending: false })
      .limit(1)
      .single(),
  ]);

  return {
    account: accountResult.data,
    latestStats: latestStatsResult.data,
    latestSnapshot: latestSnapshotResult.data,
  };
}

/**
 * Get all accounts for dashboard (admin can see all, clients see only their own)
 */
export async function getDashboardAccounts() {
  const supabase = await createClient();
  const profile = await getCurrentUserProfile();

  if (!profile) return [];

  let query = supabase
    .from('mt5_accounts')
    .select('*')
    .order('created_at', { ascending: false });

  // If not admin, filter to user's own accounts
  if (profile.role !== 'admin') {
    query = query.eq('user_id', profile.id);
  }

  const { data } = await query;
  return data || [];
}

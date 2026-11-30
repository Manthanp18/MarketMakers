'use server';

import { createServiceRoleClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export interface ViewerFeatures {
  accounts: boolean;
  broker: boolean;
  funding: boolean;
  balances: boolean;
  profit_loss: boolean;
  positions: boolean;
  history: boolean;
  performance: boolean;
  reports: boolean;
  connection_status: boolean;
  change_password: boolean;
  payouts: boolean;
}

export interface DashboardSettings {
  viewer_features: ViewerFeatures;
  reporting_timezone: string;
}

const DEFAULT_VIEWER_FEATURES: ViewerFeatures = {
  accounts: true,
  broker: false,
  funding: false,
  balances: true,
  profit_loss: true,
  positions: true,
  history: true,
  performance: true,
  reports: true,
  connection_status: true,
  change_password: false,
  payouts: false,
};

export async function getDashboardSettings(): Promise<DashboardSettings> {
  const supabase = await createServiceRoleClient();

  const { data, error } = await supabase
    .from('dashboard_settings')
    .select('*')
    .eq('id', 1)
    .single();

  if (error || !data) {
    return {
      viewer_features: DEFAULT_VIEWER_FEATURES,
      reporting_timezone: 'UTC',
    };
  }

  return {
    viewer_features: data.viewer_features || DEFAULT_VIEWER_FEATURES,
    reporting_timezone: data.reporting_timezone || 'UTC',
  };
}

export async function saveDashboardSettings(
  viewerFeatures: ViewerFeatures,
  timezone: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createServiceRoleClient();

    // Upsert settings (update if exists, insert if not)
    const { error } = await supabase
      .from('dashboard_settings')
      .upsert({
        id: 1,
        viewer_features: viewerFeatures,
        reporting_timezone: timezone,
        updated_at: new Date().toISOString(),
      });

    if (error) {
      console.error('Error saving settings:', error);
      return { success: false, error: error.message };
    }

    revalidatePath('/admin/settings');
    return { success: true };
  } catch (error) {
    console.error('Error saving settings:', error);
    return { success: false, error: 'Failed to save settings' };
  }
}

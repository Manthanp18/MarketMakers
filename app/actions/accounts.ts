'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient, createServiceRoleClient } from '@/lib/supabase/server';

// Create a new trading account with API key
export async function createTradingAccount(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || user.user_metadata?.role !== 'admin') {
    return { error: 'Unauthorized' };
  }

  const accountNumber = formData.get('account_number') as string;
  const accountName = formData.get('account_name') as string;
  const broker = formData.get('broker') as string;
  const server = formData.get('server') as string;
  const currency = (formData.get('currency') as string) || 'USD';
  const leverage = formData.get('leverage') ? parseInt(formData.get('leverage') as string) : null;

  // Get selected users for access
  const selectedUsers = formData.getAll('users') as string[];

  const adminSupabase = await createServiceRoleClient();

  // Generate API key
  const { data: apiKeyData } = await adminSupabase.rpc('generate_account_api_key');

  if (!apiKeyData) {
    return { error: 'Failed to generate API key' };
  }

  // Create account
  const { data: account, error: accountError } = await adminSupabase
    .from('mt5_accounts')
    .insert({
      account_number: parseInt(accountNumber),
      account_name: accountName,
      broker,
      server,
      currency,
      leverage,
      api_key: apiKeyData,
      api_key_created_at: new Date().toISOString(),
      status: 'pending',
      owner_id: user.id,
      user_id: user.id, // Set both for backward compatibility
    })
    .select()
    .single();

  if (accountError) {
    console.error('Error creating account:', accountError);
    return { error: accountError.message };
  }

  // Assign selected users
  if (selectedUsers.length > 0 && account) {
    for (const userId of selectedUsers) {
      await adminSupabase.rpc('assign_account_to_user', {
        p_account_id: account.id,
        p_user_id: userId,
        p_granted_by: user.id,
      });
    }
  }

  revalidatePath('/admin/accounts');
  return { success: true, account, apiKey: apiKeyData };
}

// Assign account to user
export async function assignAccountToUser(accountId: string, userId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || user.user_metadata?.role !== 'admin') {
    return { error: 'Unauthorized' };
  }

  const { data, error } = await supabase.rpc('assign_account_to_user', {
    p_account_id: accountId,
    p_user_id: userId,
    p_granted_by: user.id,
  });

  if (error) {
    console.error('Error assigning account:', error);
    return { error: error.message };
  }

  if (data && data.error) {
    return { error: data.error };
  }

  revalidatePath(`/admin/accounts/manage/${userId}`);
  return { success: true };
}

// Remove account access from user
export async function removeAccountAccess(accountId: string, userId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || user.user_metadata?.role !== 'admin') {
    return { error: 'Unauthorized' };
  }

  const { data, error } = await supabase.rpc('remove_account_access', {
    p_account_id: accountId,
    p_user_id: userId,
  });

  if (error) {
    console.error('Error removing access:', error);
    return { error: error.message };
  }

  revalidatePath(`/admin/accounts/manage/${userId}`);
  return { success: true };
}

// Get user's assigned accounts
export async function getUserAccounts(userId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc('get_user_accounts', {
    p_user_id: userId,
  });

  if (error) {
    console.error('Error getting user accounts:', error);
    return { error: error.message, accounts: [] };
  }

  return { accounts: data || [] };
}

// Update trading account details
export async function updateTradingAccount(accountId: string, formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || user.user_metadata?.role !== 'admin') {
    return { error: 'Unauthorized' };
  }

  const accountName = formData.get('account_name') as string;
  const broker = formData.get('broker') as string;
  const server = formData.get('server') as string;
  const currency = (formData.get('currency') as string) || 'USD';
  const leverage = formData.get('leverage') ? parseInt(formData.get('leverage') as string) : null;

  const adminSupabase = await createServiceRoleClient();

  const { error } = await adminSupabase
    .from('mt5_accounts')
    .update({
      account_name: accountName,
      broker,
      server,
      currency,
      leverage,
    })
    .eq('id', accountId);

  if (error) {
    console.error('Error updating account:', error);
    return { error: error.message };
  }

  revalidatePath('/admin/accounts');
  return { success: true };
}

// Delete trading account
export async function deleteTradingAccount(accountId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || user.user_metadata?.role !== 'admin') {
    return { error: 'Unauthorized' };
  }

  const adminSupabase = await createServiceRoleClient();

  // Delete all account access first
  await adminSupabase
    .from('account_access')
    .delete()
    .eq('account_id', accountId);

  // Delete the account
  const { error } = await adminSupabase
    .from('mt5_accounts')
    .delete()
    .eq('id', accountId);

  if (error) {
    console.error('Error deleting account:', error);
    return { error: error.message };
  }

  revalidatePath('/admin/accounts');
  return { success: true };
}

// Update account status (for EA monitoring)
export async function updateAccountStatus(
  accountId: string,
  balance: number,
  equity: number,
  margin?: number,
  freeMargin?: number,
  marginLevel?: number,
  profit?: number
) {
  const adminSupabase = await createServiceRoleClient();

  const { error } = await adminSupabase
    .from('mt5_accounts')
    .update({
      balance,
      equity,
      margin,
      free_margin: freeMargin,
      margin_level: marginLevel,
      profit,
      last_seen_at: new Date().toISOString(),
      status: 'connected',
    })
    .eq('id', accountId);

  if (error) {
    console.error('Error updating account status:', error);
    return { error: error.message };
  }

  return { success: true };
}

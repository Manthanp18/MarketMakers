'use server';

import { revalidatePath } from 'next/cache';
import { createClient, createServiceRoleClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';

export async function toggleUserRole(userId: string, currentRole: string) {
  const supabase = await createClient();

  // Verify admin
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { error: 'Not authenticated' };
  }

  const { data: adminProfile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (adminProfile?.role !== 'admin') {
    return { error: 'Unauthorized' };
  }

  // Don't let admin demote themselves
  if (userId === user.id) {
    return { error: 'Cannot change your own role' };
  }

  const newRole = currentRole === 'admin' ? 'client' : 'admin';

  // Use service role client to bypass RLS
  const adminSupabase = await createServiceRoleClient();

  // Update profile
  const { error: profileError } = await adminSupabase
    .from('profiles')
    .update({ role: newRole })
    .eq('id', userId);

  if (profileError) {
    console.error('Error updating profile role:', profileError);
    return { error: profileError.message };
  }

  // Update auth user metadata
  const { error: authError } = await adminSupabase.auth.admin.updateUserById(
    userId,
    { user_metadata: { role: newRole } }
  );

  if (authError) {
    console.error('Error updating auth metadata:', authError);
    // Don't return error if profile was updated successfully
  }

  revalidatePath('/admin/users');
  return { success: true };
}

export async function toggleUserStatus(userId: string, currentStatus: boolean) {
  const supabase = await createClient();

  // Verify admin
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { error: 'Not authenticated' };
  }

  const { data: adminProfile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (adminProfile?.role !== 'admin') {
    return { error: 'Unauthorized' };
  }

  // Don't let admin disable themselves
  if (userId === user.id) {
    return { error: 'Cannot disable your own account' };
  }

  const newStatus = !currentStatus;

  // Use service role client to bypass RLS
  const adminSupabase = await createServiceRoleClient();

  const { error } = await adminSupabase
    .from('profiles')
    .update({ is_active: newStatus })
    .eq('id', userId);

  if (error) {
    console.error('Error updating user status:', error);
    return { error: error.message };
  }

  revalidatePath('/admin/users');
  return { success: true };
}

export async function deleteUser(userId: string) {
  const supabase = await createClient();

  // Verify admin
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { error: 'Not authenticated' };
  }

  const { data: adminProfile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (adminProfile?.role !== 'admin') {
    return { error: 'Unauthorized' };
  }

  // Don't let admin delete themselves
  if (userId === user.id) {
    return { error: 'Cannot delete your own account' };
  }

  // Use service role client for admin operations
  const adminSupabase = await createServiceRoleClient();

  // Delete from auth.users (will cascade to profiles via FK)
  const { error } = await adminSupabase.auth.admin.deleteUser(userId);

  if (error) {
    console.error('Error deleting user:', error);
    return { error: error.message };
  }

  revalidatePath('/admin/users');
  return { success: true };
}

export async function updateUser(userId: string, formData: FormData) {
  const supabase = await createClient();

  // Verify admin
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { error: 'Not authenticated' };
  }

  const { data: adminProfile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (adminProfile?.role !== 'admin') {
    return { error: 'Unauthorized' };
  }

  const full_name = formData.get('full_name') as string;
  const new_password = formData.get('new_password') as string;

  // Use service role client to bypass RLS
  const adminSupabase = await createServiceRoleClient();

  // Update profile
  const { error: profileError } = await adminSupabase
    .from('profiles')
    .update({ full_name: full_name || null })
    .eq('id', userId);

  if (profileError) {
    console.error('Error updating profile:', profileError);
    return { error: profileError.message };
  }

  // Update password if provided
  if (new_password && new_password.length >= 8) {
    const { error: passwordError } = await adminSupabase.auth.admin.updateUserById(
      userId,
      { password: new_password }
    );

    if (passwordError) {
      console.error('Error updating password:', passwordError);
      return { error: 'Profile updated but password change failed: ' + passwordError.message };
    }
  }

  revalidatePath('/admin/users');
  return { success: true };
}

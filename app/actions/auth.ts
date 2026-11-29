'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient, createServiceRoleClient } from '@/lib/supabase/server';

export async function login(formData: FormData) {
  const supabase = await createClient();

  const username = formData.get('username') as string;
  const password = formData.get('password') as string;

  console.log('Login attempt:', { username });

  // Look up email from username using secure function (bypasses RLS)
  const { data: profiles, error: profileError } = await supabase
    .rpc('get_user_for_login', { p_username: username });

  console.log('Profile lookup:', { profiles, profileError });

  if (profileError || !profiles || profiles.length === 0) {
    console.log('Profile not found');
    return { error: 'Invalid username or password' };
  }

  const profile = profiles[0];

  if (!profile.is_active) {
    console.log('Account disabled');
    return { error: 'Account is disabled' };
  }

  console.log('Attempting auth with email:', profile.email);

  // Login with email (internal)
  const { error } = await supabase.auth.signInWithPassword({
    email: profile.email,
    password: password,
  });

  if (error) {
    console.log('Auth error:', error);
    return { error: 'Invalid username or password' };
  }

  console.log('Login successful, role:', profile.role);

  revalidatePath('/', 'layout');

  // Return success with redirect path instead of redirecting
  const redirectPath = profile.role === 'admin' ? '/admin' : '/dashboard';
  return { success: true, redirectTo: redirectPath };
}

// Admin-only: Create new user
export async function createUser(formData: FormData) {
  const supabase = await createClient();

  // Verify admin
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect('/auth/login');
  }

  // Check admin using metadata (avoids RLS issues)
  const userRole = user.user_metadata?.role;

  if (userRole !== 'admin') {
    console.log('Non-admin tried to create user:', user.id, userRole);
    redirect('/dashboard?error=' + encodeURIComponent('Unauthorized'));
  }

  const username = formData.get('username') as string;
  const password = formData.get('password') as string;
  const full_name = formData.get('full_name') as string;
  const role = (formData.get('role') as string) || 'client';

  // Generate internal email
  const email = `${username}@internal.local`;

  // Use service role client for admin operations
  const adminSupabase = await createServiceRoleClient();

  // Create user in Supabase Auth
  const { data: authData, error } = await adminSupabase.auth.admin.createUser({
    email: email,
    password: password,
    email_confirm: true, // Auto-confirm
    user_metadata: {
      username: username,
      full_name: full_name,
      role: role,
    },
  });

  if (error) {
    console.log('Error creating user:', error);
    return { error: error.message };
  }

  console.log('User created successfully:', authData.user.id);

  // Create profile using RPC function that bypasses RLS
  const { error: profileError } = await adminSupabase
    .rpc('create_user_profile', {
      p_user_id: authData.user.id,
      p_username: username,
      p_email: email,
      p_full_name: full_name,
      p_role: role,
      p_created_by: user.id,
    });

  if (profileError) {
    console.log('Error creating profile:', profileError);
    return { error: 'User created but profile failed: ' + profileError.message };
  }

  console.log('Profile created successfully');

  revalidatePath('/admin/users');
  return { success: true, user: authData.user };
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/');
}

export async function getUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return null;

  // Try to get profile from database
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  // If profile query fails (RLS issues), fall back to user metadata
  if (!profile) {
    console.log('Profile query failed, using metadata fallback');
    return {
      id: user.id,
      email: user.email!,
      username: user.user_metadata?.username || user.email?.split('@')[0] || 'user',
      full_name: user.user_metadata?.full_name || '',
      role: user.user_metadata?.role || 'client',
      is_active: true,
      created_at: user.created_at,
      updated_at: user.updated_at,
    };
  }

  return profile;
}

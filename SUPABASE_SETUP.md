# Supabase Setup Guide

This guide will help you set up Supabase for the Market Makers platform.

## Step 1: Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign in
2. Click **New Project**
3. Fill in project details:
   - **Name**: Market Makers Platform
   - **Database Password**: (save this securely!)
   - **Region**: Choose closest to your users
   - **Plan**: Free (or Pro for production)
4. Wait for project creation (~2 minutes)

## Step 2: Configure Authentication

**IMPORTANT**: For development, disable email confirmation to allow immediate login.

1. Go to **Authentication** → **Providers** → **Email**
2. Scroll down to **Email Settings**
3. **Uncheck** "Confirm email"
4. Click **Save**

This allows users to sign up and log in immediately without email verification. For production, you can re-enable this later.

## Step 3: Deploy Database Schema

1. Go to **SQL Editor** in your Supabase dashboard
2. Click **New Query**
3. Copy ALL content from `supabase/schema.sql`
4. Paste into the editor
5. Click **Run** (or press Ctrl+Enter)
6. Verify success (should see "Success. No rows returned")

This will create:
- `profiles` table with user data
- `eas` table for Expert Advisors
- `mt5_accounts` table for client accounts
- `account_snapshots` table for performance data
- `deals` table for trade history
- `api_keys` table for MT5 integration
- `daily_stats` table for aggregated data
- All necessary RLS policies and triggers

## Step 4: Verify Database Trigger

The schema includes a trigger that automatically creates a profile when a user signs up. Verify it exists:

```sql
-- Check if trigger exists
SELECT * FROM pg_trigger WHERE tgname = 'on_auth_user_created';
```

You should see the trigger listed. If not, run this:

```sql
-- Create trigger for automatic profile creation
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
```

## Step 5: Set Up Storage Buckets

1. Go to **Storage** in Supabase dashboard
2. Create two buckets:

### Bucket 1: ea-images
- Name: `ea-images`
- Public bucket: **Yes** ✓
- File size limit: 5 MB
- Allowed MIME types: `image/*`

### Bucket 2: ea-backtests
- Name: `ea-backtests`
- Public bucket: **Yes** ✓
- File size limit: 50 MB
- Allowed MIME types: `application/pdf`, `text/html`

## Step 6: Get API Keys

1. Go to **Settings** → **API**
2. Copy these values to your `.env.local` file:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Note**: Keep the service role key secret! Never commit it to git or expose it to the client.

## Step 7: Create Your First Admin User

1. Start your Next.js app: `npm run dev`
2. Go to `http://localhost:3000`
3. Click **Sign In** → **Sign up**
4. Create an account with your email
5. You should be automatically logged in and redirected to `/dashboard`

6. Go to Supabase dashboard → **SQL Editor**
7. Run this query to make yourself an admin:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'your@email.com';
```

8. Log out and log back in
9. You should now be redirected to `/admin` instead of `/dashboard`

## Step 8: Test the Auth Flow

### Test Signup:
1. Go to `/auth/signup`
2. Fill in the form
3. Click "Create account"
4. You should be redirected to `/dashboard`

### Test Login:
1. Log out
2. Go to `/auth/login`
3. Enter your credentials
4. Click "Sign in"
5. You should be redirected to `/admin` (if admin) or `/dashboard` (if client)

### Test Admin Access:
1. As an admin, go to `/admin`
2. You should see the admin dashboard
3. Try accessing `/dashboard` - you should still have access

### Test Client Access:
1. Create another account (non-admin)
2. Try accessing `/admin`
3. You should be redirected to `/dashboard`

## Troubleshooting

### "Invalid login credentials"
- Make sure you're using the correct email and password
- Check that the user exists in **Authentication** → **Users**

### "Please check your email to confirm"
- Email confirmation is still enabled
- Go back to Step 2 and disable it

### "Could not create profile"
- The database trigger isn't working
- Run the schema again from Step 3
- Manually create a profile:
```sql
INSERT INTO public.profiles (id, email, full_name, role)
VALUES (
  'user-id-from-auth-users',
  'user@example.com',
  'User Name',
  'client'
);
```

### Stuck in redirect loop
- Clear your browser cookies
- Or use an incognito window
- Check middleware.ts for issues

### "Profile not found" after login
- The trigger didn't create a profile
- Check **SQL Editor** for errors
- Manually create the profile (see above)

### RLS policies blocking access
- Verify policies exist:
```sql
SELECT * FROM pg_policies WHERE tablename = 'profiles';
```
- Make sure you're logged in (check cookies)

## Production Checklist

Before deploying to production:

- [ ] Re-enable email confirmation in Auth settings
- [ ] Set up email templates (optional)
- [ ] Configure custom SMTP (optional)
- [ ] Set up password reset flow
- [ ] Add rate limiting to auth endpoints
- [ ] Review RLS policies for security
- [ ] Set up database backups
- [ ] Configure custom domain for Supabase (optional)
- [ ] Monitor auth logs regularly

## Next Steps

Once Supabase is set up:

1. Deploy aggregation functions from `supabase/aggregation.sql`
2. Set up cron jobs (see `DEPLOYMENT.md`)
3. Configure MT5 monitoring EA
4. Test API ingestion endpoint
5. Create your first EA product

## Need Help?

- Check the [Supabase Documentation](https://supabase.com/docs)
- Review the [Supabase Auth Guide](https://supabase.com/docs/guides/auth)
- See `DEPLOYMENT.md` for full deployment instructions

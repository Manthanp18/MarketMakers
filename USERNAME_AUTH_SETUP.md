# Username-Based Authentication Setup Guide

This platform uses **username-based authentication** where:
- Admins create all user accounts manually
- Users login with username and password (no email)
- Admins can promote any user to admin role
- No public signup is allowed

---

## Step 1: Deploy the Schema to Supabase

1. Go to your Supabase dashboard → **SQL Editor**
2. Click **New Query**
3. Copy ALL content from `supabase/schema-username-auth.sql`
4. Paste and click **Run** (or Ctrl+Enter)

**Important**: This script will DROP all existing tables and recreate them. Make sure you have no important data before running!

The schema includes:
- `profiles` table with `username` field
- Automatic profile creation on user signup
- RLS policies for admin and client access
- All MT5 tables and relations

---

## Step 2: Disable Email Confirmation in Supabase

Since users won't be using real emails (we generate `username@internal.local`), we need to disable email confirmation:

1. Go to **Authentication** → **Providers** → **Email**
2. Scroll down to **Email Settings**
3. **Uncheck** "Confirm email"
4. **Uncheck** "Enable email confirmations"
5. Click **Save**

---

## Step 3: Create Your First Admin User

Since there's no signup, we need to create the first admin manually using SQL:

```sql
-- Generate a password hash first (you'll use 'your_password' to login)
-- This creates an admin user with username 'admin'

-- Insert into auth.users (Supabase Auth)
-- You need to do this via Supabase Auth Admin API
```

**Easier method**: Use Supabase Auth Admin to create the first user:

1. Run your Next.js app: `npm run dev`
2. Open a new terminal and create a one-time admin creation script:

```bash
# Create a file: scripts/create-first-admin.js
```

```javascript
// scripts/create-first-admin.js
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY // Use service role key!
);

async function createFirstAdmin() {
  const { data, error } = await supabase.auth.admin.createUser({
    email: 'admin@internal.local',
    password: 'admin123', // Change this!
    email_confirm: true,
    user_metadata: {
      username: 'admin',
      full_name: 'Administrator',
      role: 'admin',
    },
  });

  if (error) {
    console.error('Error:', error);
  } else {
    console.log('Admin created successfully!');
    console.log('Username: admin');
    console.log('Password: admin123');
    console.log('Please change the password after first login!');
  }
}

createFirstAdmin();
```

3. Run the script:
```bash
node scripts/create-first-admin.js
```

**Or use Supabase SQL directly:**

```sql
-- This is a workaround using SQL
-- Note: Supabase Auth API is the recommended way

-- First, create a user via Supabase Dashboard:
-- Go to Authentication → Users → Add User
-- Email: admin@internal.local
-- Password: your_secure_password
-- Auto Confirm User: YES

-- Then update the profile:
UPDATE public.profiles
SET username = 'admin', role = 'admin', full_name = 'Administrator'
WHERE email = 'admin@internal.local';
```

---

## Step 4: Login as Admin

1. Go to `http://localhost:3000/auth/login`
2. Enter:
   - **Username**: `admin`
   - **Password**: (the password you set)
3. Click **Sign in**
4. You should be redirected to `/admin`

---

## Step 5: Create More Users via Admin Panel

Now that you're logged in as admin:

1. Go to **Users** in the admin sidebar
2. Click **Add User** button
3. Fill in the form:
   - **Username**: e.g., `john_doe` (letters, numbers, underscores only)
   - **Full Name**: e.g., `John Doe`
   - **Password**: minimum 8 characters
   - **Role**: `Client` or `Admin`
4. Click **Create User**

The user will be created instantly and can login immediately with their username and password.

---

## Step 6: Manage Users

As an admin, you can:

### Promote User to Admin
1. Go to **Users** page
2. Click the three dots (**⋯**) next to a user
3. Click **Promote to Admin**

### Demote Admin to Client
1. Click the three dots next to an admin user
2. Click **Demote to Client**

### Disable User Account
1. Click the three dots next to a user
2. Click **Disable Account**
3. The user won't be able to login

### Enable Disabled Account
1. Click the three dots next to a disabled user
2. Click **Enable Account**

### Delete User
1. Click the three dots next to a user
2. Click **Delete User**
3. Confirm deletion
4. This will permanently delete the user and all their MT5 accounts, snapshots, and trades

**Note**: You cannot modify your own account (prevent self-lockout).

---

## How It Works Behind the Scenes

1. **Internal Emails**: When you create a user with username `john_doe`, the system creates a Supabase Auth user with email `john_doe@internal.local`

2. **Login Process**:
   - User enters username and password
   - System looks up the internal email from the username
   - Authenticates using Supabase Auth with the internal email
   - Redirects to `/admin` (if admin) or `/dashboard` (if client)

3. **Profile Table**: Stores the actual username, full name, and role

4. **Security**: All RLS policies check the authenticated user's role before allowing access

---

## User Login Experience

When a user logs in:

1. Go to `/auth/login`
2. Enter **Username** (not email)
3. Enter **Password**
4. Click **Sign in**
5. Redirected to:
   - `/admin` if admin
   - `/dashboard` if client

No signup page exists - only admins can create accounts.

---

## Troubleshooting

### "Invalid username or password"
- Check that the username exists in the database:
```sql
SELECT username, email, role, is_active FROM public.profiles;
```
- Verify the account is active (`is_active = true`)
- Try resetting the password via admin panel

### "Account is disabled"
- An admin has disabled this account
- Contact an admin to enable it
- Or enable via SQL:
```sql
UPDATE public.profiles SET is_active = true WHERE username = 'username_here';
```

### "Cannot create user - username already exists"
- The username is taken
- Choose a different username
- Or check for existing user:
```sql
SELECT * FROM public.profiles WHERE username = 'username_here';
```

### "Profile not found" after login
- The database trigger didn't create a profile
- Manually create it:
```sql
INSERT INTO public.profiles (id, username, email, full_name, role)
VALUES (
  'user-id-from-auth-users',
  'username',
  'username@internal.local',
  'Full Name',
  'client'
);
```

### Admin can't access admin panel
- Check their role:
```sql
SELECT username, role FROM public.profiles WHERE username = 'admin';
```
- If role is not 'admin', update it:
```sql
UPDATE public.profiles SET role = 'admin' WHERE username = 'admin';
```

### User list is empty
- No users have been created yet
- Create the first admin using the script above
- Then use the admin panel to create more users

---

## Security Best Practices

1. **Change default admin password** immediately after first login
2. **Use strong passwords** for all users (min 8 chars, mix of letters/numbers/symbols)
3. **Limit admin accounts** - only give admin role to trusted users
4. **Disable unused accounts** instead of deleting (preserves history)
5. **Review user list regularly** to check for unauthorized accounts
6. **Monitor login attempts** via Supabase Auth logs

---

## Production Deployment

Before going to production:

- [ ] Change default admin password
- [ ] Delete test users
- [ ] Review all user accounts
- [ ] Set up password complexity requirements
- [ ] Enable 2FA (if needed)
- [ ] Set up audit logging
- [ ] Configure password reset flow (if needed)
- [ ] Set up account lockout after failed login attempts

---

## Next Steps

After authentication is working:

1. Create EA products in **Admin → Expert Advisors**
2. Set up MT5 monitoring EA
3. Test API ingestion
4. Configure cron jobs for daily aggregation
5. Test client dashboard

---

## Support

If you encounter issues:
1. Check Supabase Auth logs: **Authentication** → **Logs**
2. Check database logs: **Database** → **Logs**
3. Review RLS policies: Run `SELECT * FROM pg_policies;`
4. Test with SQL queries to verify data

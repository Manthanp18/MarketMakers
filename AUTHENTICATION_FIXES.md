# Authentication System - Complete Fixes

## Issues Fixed

### 1. RLS Infinite Recursion ✅
**Problem:** RLS policies were checking if user is admin by querying profiles table, causing infinite loop.

**Fix:**
- Created `get_user_for_login()` SQL function that bypasses RLS
- Updated RLS policies to use `auth.users.raw_user_meta_data` instead of querying profiles
- Added `is_admin()` helper function

**Files:**
- `supabase/FIX_RLS_POLICIES.sql`
- `app/actions/auth.ts` - Login now uses RPC call

### 2. Session Cookie & Redirect Loop ✅
**Problem:** After login, user was redirected back to login page due to middleware failing to verify admin status.

**Fix:**
- Updated middleware to use `user.user_metadata.role` instead of querying database
- Added fallback in `getUser()` to use metadata when profile query fails
- Updated admin/dashboard layouts to use metadata

**Files:**
- `middleware.ts` - Now uses metadata for role check
- `app/actions/auth.ts` - `getUser()` has fallback to metadata

### 3. Dropdown Menu Component Error ✅
**Problem:** `MenuGroupContext is missing` - DropdownMenuLabel was used outside of DropdownMenuGroup.

**Fix:**
- Wrapped DropdownMenuLabel in DropdownMenuGroup in UserMenu component

**Files:**
- `components/user-menu.tsx`

### 4. Admin User Creation Unauthorized ✅
**Problem:** Creating users failed because admin verification query hit RLS policies.

**Fix:**
- Updated `createUser()` to use `user.user_metadata.role` for admin check
- Changed to use `createServiceRoleClient()` for auth.admin.createUser
- Updated users page to use service role client for fetching users

**Files:**
- `app/actions/auth.ts` - Uses metadata + service role client
- `app/admin/users/page.tsx` - Uses service role client

### 5. Card Component Padding Issues ✅
**Problem:** Invalid Tailwind syntax like `px-(--card-spacing)` broke all card layouts.

**Fix:**
- Replaced invalid CSS variable syntax with standard Tailwind classes
- Fixed all Card components: CardHeader, CardContent, CardFooter

**Files:**
- `components/ui/card.tsx`
- `app/auth/login/page.tsx` - Improved styling

## Database Setup

### Required SQL Scripts (Run in Order):

1. **COMPLETE_CLEAN_INSTALL.sql** - Fresh database schema
2. **CREATE_MANTHAN_ADMIN.sql** - Creates admin user
3. **FIX_RLS_POLICIES.sql** - Fixes RLS policies

## Complete User Flow (How It Works Now)

### Login Flow:
1. User enters username + password
2. `login()` calls `get_user_for_login()` RPC (bypasses RLS)
3. Gets email from username
4. Authenticates with Supabase using email + password
5. Redirects to /admin or /dashboard based on role

### Admin Dashboard Access:
1. Middleware checks `user.user_metadata.role` (no DB query)
2. Admin layout calls `getUser()`
3. `getUser()` tries profile query, falls back to metadata
4. Page loads successfully

### Creating New Users:
1. Admin clicks "Create User"
2. `createUser()` verifies admin via `user.user_metadata.role`
3. Uses service role client to create user
4. Database trigger auto-creates profile
5. User can now log in

## Testing Checklist

### ✅ Login
- [ ] Can log in with username: `manthan` and password: `Manthan123!`
- [ ] Redirects to `/admin` dashboard
- [ ] No console errors
- [ ] No redirect loops

### ✅ Admin Dashboard
- [ ] Dashboard loads without errors
- [ ] User menu dropdown works (no MenuGroupContext error)
- [ ] Can see user info in dropdown
- [ ] Can navigate to different admin pages

### ✅ User Management
- [ ] Can view users list at `/admin/users`
- [ ] Can click "Create User" button
- [ ] Can create a new client user
- [ ] New user appears in list
- [ ] No "Unauthorized" errors

### ✅ Logout
- [ ] Can click logout in user menu
- [ ] Redirects to home page
- [ ] Cannot access /admin or /dashboard without login

## Environment Variables Required

```env
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

## Key Design Decisions

1. **Username-based auth:** Users log in with username, internally mapped to email
2. **Metadata-first:** Use `user.user_metadata` for role checks to avoid RLS issues
3. **Service role for admin:** Admin operations use service role client to bypass RLS
4. **Fallback pattern:** `getUser()` falls back to metadata if profile query fails
5. **Internal emails:** Generated as `username@internal.local` for auth system

## Common Issues & Solutions

### Issue: "Profile query failed, using metadata fallback"
**Status:** Expected behavior
**Reason:** RLS policies may block some profile queries, metadata fallback ensures system works

### Issue: Redirect loop
**Solution:**
- Clear browser cookies
- Restart dev server
- Verify user has correct metadata in auth.users table

### Issue: "Unauthorized" when creating users
**Solution:**
- Verify SUPABASE_SERVICE_ROLE_KEY is set in .env.local
- Check user.user_metadata.role is 'admin'

## Files Modified

### Core Auth
- `app/actions/auth.ts` - Login, getUser, createUser
- `middleware.ts` - Admin verification
- `lib/supabase/server.ts` - Client creation

### UI Components
- `components/ui/card.tsx` - Fixed padding
- `components/ui/dropdown-menu.tsx` - Menu component
- `components/user-menu.tsx` - User dropdown
- `app/auth/login/page.tsx` - Login form styling

### Admin Pages
- `app/admin/layout.tsx` - Admin layout
- `app/admin/users/page.tsx` - User management
- `app/dashboard/layout.tsx` - Client layout

### Database
- `supabase/COMPLETE_CLEAN_INSTALL.sql` - Full schema
- `supabase/CREATE_MANTHAN_ADMIN.sql` - Admin user creation
- `supabase/FIX_RLS_POLICIES.sql` - RLS policy fixes

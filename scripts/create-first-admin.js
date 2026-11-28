// Script to create the first admin user
// Run this ONCE after deploying the schema

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

// Disable realtime to avoid WebSocket issues on Node.js 20
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    },
    global: {
      headers: { 'x-my-custom-header': 'admin-script' }
    }
  }
);

async function createFirstAdmin() {
  console.log('Creating first admin user...\n');

  const username = 'admin';
  const password = 'admin123'; // CHANGE THIS!
  const email = `${username}@internal.local`;

  try {
    // Create user in Supabase Auth
    const { data, error } = await supabase.auth.admin.createUser({
      email: email,
      password: password,
      email_confirm: true, // Auto-confirm since we're not using real emails
      user_metadata: {
        username: username,
        full_name: 'Administrator',
        role: 'admin',
      },
    });

    if (error) {
      console.error('❌ Error creating admin:', error.message);
      return;
    }

    console.log('✅ Admin user created successfully!\n');
    console.log('Login credentials:');
    console.log('  Username:', username);
    console.log('  Password:', password);
    console.log('\n⚠️  IMPORTANT: Change this password after first login!\n');
    console.log('You can now login at: http://localhost:3000/auth/login');
  } catch (err) {
    console.error('❌ Unexpected error:', err);
  }
}

createFirstAdmin();

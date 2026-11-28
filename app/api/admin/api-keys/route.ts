import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';
import { getUser } from '@/app/actions/auth';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

function generateApiKey(): string {
  return `mm_${crypto.randomBytes(32).toString('hex')}`;
}

function hashApiKey(apiKey: string): string {
  return crypto.createHash('sha256').update(apiKey).digest('hex');
}

export async function POST(request: NextRequest) {
  try {
    const user = await getUser();

    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, user_id } = body;

    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    // Generate a new API key
    const apiKey = generateApiKey();
    const keyHash = hashApiKey(apiKey);

    // Insert into database
    const { data, error } = await supabase
      .from('api_keys')
      .insert({
        key_hash: keyHash,
        name,
        user_id: user_id || null,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Return the plaintext API key (only shown once!)
    return NextResponse.json({
      success: true,
      api_key: apiKey, // This is the only time the user will see the plaintext key
      key_id: data.id,
      name: data.name,
    });
  } catch (error: any) {
    console.error('API key generation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Use service role client for direct database access (bypasses RLS)
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Rate limiting store (in production, use Redis)
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(apiKey: string): boolean {
  const now = Date.now();
  const limit = rateLimitStore.get(apiKey);

  if (!limit || now > limit.resetAt) {
    // Reset the limit every minute
    rateLimitStore.set(apiKey, {
      count: 1,
      resetAt: now + 60000, // 1 minute
    });
    return true;
  }

  if (limit.count >= 120) {
    // Max 120 requests per minute (every 30 seconds for each EA)
    return false;
  }

  limit.count++;
  return true;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { api_key, snapshot, deals } = body;

    // Validate required fields
    if (!api_key || !snapshot) {
      return NextResponse.json(
        { error: 'Missing required fields (api_key, snapshot)' },
        { status: 400 }
      );
    }

    // Check rate limit
    if (!checkRateLimit(api_key)) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Max 120 requests per minute.' },
        { status: 429 }
      );
    }

    // Find trading account by API key
    const { data: account, error: accountError } = await supabase
      .from('mt5_accounts')
      .select('id, account_number, account_name')
      .eq('api_key', api_key)
      .single();

    if (accountError || !account) {
      console.error('Invalid API key:', api_key.substring(0, 10) + '...');
      return NextResponse.json(
        { error: 'Invalid API key. Please check your EA configuration.' },
        { status: 401 }
      );
    }

    // Update account with latest snapshot data
    const { error: updateError } = await supabase
      .from('mt5_accounts')
      .update({
        balance: snapshot.balance || 0,
        equity: snapshot.equity || 0,
        margin: snapshot.margin || null,
        free_margin: snapshot.free_margin || null,
        margin_level: snapshot.margin_level || null,
        profit: snapshot.profit || 0,
        status: 'connected',
        last_seen_at: new Date().toISOString(),
      })
      .eq('id', account.id);

    if (updateError) {
      console.error('Error updating account:', updateError);
      return NextResponse.json(
        { error: 'Failed to update account data' },
        { status: 500 }
      );
    }

    // Insert account snapshot for historical tracking
    const { error: snapshotError } = await supabase
      .from('account_snapshots')
      .insert({
        account_id: account.id,
        balance: snapshot.balance || 0,
        equity: snapshot.equity || 0,
        margin: snapshot.margin || null,
        free_margin: snapshot.free_margin || null,
        margin_level: snapshot.margin_level || null,
        profit: snapshot.profit || 0,
        snapshot_time: new Date().toISOString(),
      });

    if (snapshotError) {
      console.error('Error inserting snapshot:', snapshotError);
      // Don't fail the request if snapshot insert fails
    }

    // Insert/update deals if provided
    if (deals && Array.isArray(deals) && deals.length > 0) {
      const dealsToInsert = deals.map((deal: any) => ({
        account_id: account.id,
        ticket: deal.ticket,
        order_ticket: deal.order_ticket || null,
        position_id: deal.position_id || null,
        deal_type: deal.deal_type,
        entry_type: deal.entry_type || null,
        symbol: deal.symbol,
        volume: deal.volume,
        open_time: deal.open_time || null,
        close_time: deal.close_time || null,
        open_price: deal.open_price || null,
        close_price: deal.close_price || null,
        profit: deal.profit,
        commission: deal.commission || 0,
        swap: deal.swap || 0,
        stop_loss: deal.stop_loss || null,
        take_profit: deal.take_profit || null,
        comment: deal.comment || null,
        magic_number: deal.magic_number || null,
      }));

      // Upsert deals (on conflict, update existing)
      const { error: dealsError } = await supabase
        .from('deals')
        .upsert(dealsToInsert, {
          onConflict: 'account_id,ticket',
          ignoreDuplicates: false,
        });

      if (dealsError) {
        console.error('Error upserting deals:', dealsError);
        // Don't fail the request if deals insert fails
      }
    }

    return NextResponse.json({
      success: true,
      account_id: account.id,
      account_number: account.account_number,
      account_name: account.account_name,
      timestamp: new Date().toISOString(),
      message: 'Account data updated successfully',
    });
  } catch (error: any) {
    console.error('Ingestion error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

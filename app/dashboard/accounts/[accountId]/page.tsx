import { createClient } from '@/lib/supabase/server';
import { getUser } from '@/app/actions/auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, formatDate } from '@/lib/format';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft, Wallet, TrendingUp, Activity } from 'lucide-react';

interface AccountDetailPageProps {
  params: Promise<{
    accountId: string;
  }>;
}

export default async function AccountDetailPage({ params }: AccountDetailPageProps) {
  const { accountId } = await params;

  const user = await getUser();
  if (!user) redirect('/auth/login');

  const supabase = await createClient();

  // Fetch account details
  const { data: accounts } = await supabase.rpc('get_user_assigned_accounts', {
    p_user_id: user.id
  });

  const account = accounts?.find((a: any) => a.id === accountId);

  if (!account) {
    redirect('/dashboard/accounts');
  }

  // Fetch deposits and withdrawals (balance deals)
  const { data: balanceDeals } = await supabase
    .from('deals')
    .select('*')
    .eq('account_id', accountId)
    .in('deal_type', ['BALANCE', 'CREDIT'])
    .order('deal_time', { ascending: false });

  // Calculate deposits and withdrawals
  let totalDeposited = 0;
  let totalWithdrawn = 0;

  if (balanceDeals) {
    for (const deal of balanceDeals) {
      if (deal.profit > 0) {
        totalDeposited += deal.profit;
      } else {
        totalWithdrawn += Math.abs(deal.profit);
      }
    }
  }

  const netFunding = totalDeposited - totalWithdrawn;

  // Fetch today's P/L details
  const { data: todayDeals } = await supabase
    .from('deals')
    .select('*')
    .eq('account_id', accountId)
    .gte('deal_time', new Date(new Date().setUTCHours(0, 0, 0, 0)).toISOString())
    .not('deal_type', 'in', '(BALANCE,CREDIT)');

  let tradingProfit = 0;
  let commission = 0;
  let swap = 0;
  let fees = 0;

  if (todayDeals) {
    for (const deal of todayDeals) {
      tradingProfit += deal.profit || 0;
      commission += deal.commission || 0;
      swap += deal.swap || 0;
    }
  }

  const netPnL = tradingProfit + commission + swap + fees;

  // Count open positions
  const { data: openPositions, count: openPositionsCount } = await supabase
    .from('deals')
    .select('*', { count: 'exact', head: false })
    .eq('account_id', accountId)
    .is('close_time', null);

  return (
    <div className="container mx-auto px-4 md:px-6 py-6 md:py-8 space-y-6 max-w-7xl">
      {/* Back button and Header */}
      <div className="flex items-center gap-4">
        <Link href="/dashboard/accounts">
          <Button variant="ghost" size="sm" className="gap-2">
            <ChevronLeft className="h-4 w-4" />
            All accounts
          </Button>
        </Link>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-navy">
            {account.account_name || 'Unnamed Account'}
          </h1>
          <p className="text-sm md:text-base text-muted-foreground">
            {account.broker} · {account.server} · #{account.account_number}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href={`/admin/accounts/${account.id}/edit`}>
            <Button variant="outline">Edit account</Button>
          </Link>
          <Link href={`/admin/accounts/${account.id}/manage`}>
            <Button variant="outline">Manage access</Button>
          </Link>
          <Button className="bg-orange hover:bg-orange-600">Connect terminal</Button>
        </div>
      </div>

      {/* Connection Status */}
      <div className="bg-muted/50 rounded-lg px-4 py-3 flex items-center gap-3">
        <div className={`flex items-center gap-2 ${account.status === 'connected' ? 'text-profit' : 'text-muted-foreground'}`}>
          <div className={`w-2 h-2 rounded-full ${account.status === 'connected' ? 'bg-profit' : 'bg-muted-foreground'}`} />
          <span className="font-medium capitalize">{account.status}</span>
        </div>
        <span className="text-muted-foreground">
          Last snapshot {account.last_seen_at ? formatDate(account.last_seen_at, 'long') : 'Never'}
        </span>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total balance</CardTitle>
            <Wallet className="h-4 w-4 text-orange" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(account.balance || 0)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Latest recorded snapshot balances
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total equity</CardTitle>
            <TrendingUp className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(account.equity || 0)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Latest recorded snapshot balances
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Open positions</CardTitle>
            <Activity className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{openPositionsCount || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {openPositionsCount || 0} accounts with open trades
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Net Realized P/L */}
      <Card>
        <CardHeader>
          <CardTitle>Net realized P/L</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Period</label>
              <select className="w-[200px] h-8 px-2.5 py-1 border border-input rounded-lg text-sm">
                <option>Today</option>
                <option>This Week</option>
                <option>This Month</option>
                <option>Last 30 Days</option>
              </select>
            </div>
            <Button className="bg-orange hover:bg-orange-600 mt-7">Apply</Button>
          </div>

          <div>
            <p className="text-sm text-muted-foreground mb-2">
              {new Date().toISOString().split('T')[0]} to {new Date().toISOString().split('T')[0]} · Europe/Athens · {account.currency}
            </p>
            <div className={`text-3xl font-bold ${netPnL >= 0 ? 'text-profit' : 'text-loss'}`}>
              {netPnL >= 0 ? '' : '-'}{formatCurrency(Math.abs(netPnL))}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Trading profit</p>
              <p className={`text-lg font-semibold ${tradingProfit >= 0 ? 'text-profit' : 'text-loss'}`}>
                {tradingProfit >= 0 ? '' : '-'}{formatCurrency(Math.abs(tradingProfit))}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Commission</p>
              <p className="text-lg font-semibold">{formatCurrency(commission)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Swap</p>
              <p className="text-lg font-semibold">{formatCurrency(swap)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Fees</p>
              <p className="text-lg font-semibold">{formatCurrency(fees)}</p>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Trade history synced through {account.last_seen_at ? formatDate(account.last_seen_at, 'long') : 'Never'}.
          </p>
        </CardContent>
      </Card>

      {/* Deposits & Withdrawals */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Deposits & withdrawals</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Synced balance deals in {account.currency}. Brokers may also post transfers or adjustments as balance deals.
            </p>
          </div>
          <Badge variant="outline">Visible to assigned viewers</Badge>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Total deposited</p>
              <p className="text-2xl font-bold text-profit">+{formatCurrency(totalDeposited)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Total withdrawn</p>
              <p className="text-2xl font-bold text-loss">-{formatCurrency(totalWithdrawn)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Net funding</p>
              <p className={`text-2xl font-bold ${netFunding >= 0 ? 'text-profit' : 'text-loss'}`}>
                {netFunding >= 0 ? '+' : ''}{formatCurrency(netFunding)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

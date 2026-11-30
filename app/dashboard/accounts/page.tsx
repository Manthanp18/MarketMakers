import { createClient } from '@/lib/supabase/server';
import { getUser } from '@/app/actions/auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { TrendingUp, TrendingDown, Wallet, Target } from 'lucide-react';
import { ClientNavigation } from '@/components/client-navigation';
import { formatCurrency, formatDate } from '@/lib/format';
import { redirect } from 'next/navigation';
import { ClickableAccountRow } from '@/components/admin/clickable-account-row';

export default async function ClientAccountsPage() {
  const user = await getUser();
  if (!user) redirect('/auth/login');

  const supabase = await createClient();

  // Fetch user's assigned MT5 accounts using the account_access table
  const { data: accounts } = await supabase.rpc('get_user_assigned_accounts', {
    p_user_id: user.id
  });

  // Calculate overall stats
  let totalEquity = 0;
  let totalProfit = 0;
  let total30DayPnL = 0;
  let totalTodayPnL = 0;
  let connectedAccounts = 0;

  if (accounts) {
    for (const account of accounts) {
      totalEquity += Number(account.equity) || 0;
      totalProfit += Number(account.profit) || 0;
      total30DayPnL += Number(account.pnl_30_days) || 0;
      totalTodayPnL += Number(account.pnl_today) || 0;

      if (account.status === 'connected') {
        connectedAccounts++;
      }
    }
  }

  // Get recent deals across all accounts
  const accountIds = accounts?.map((a: any) => a.id) || [];
  const { data: recentDeals } = accountIds.length > 0
    ? await supabase
        .from('deals')
        .select(`
          *,
          mt5_accounts (account_number, account_name)
        `)
        .in('account_id', accountIds)
        .order('deal_time', { ascending: false })
        .limit(10)
    : { data: null };

  return (
    <div className="container mx-auto px-4 md:px-6 py-6 md:py-8 space-y-6 max-w-7xl">
      <div>
        <h1 className="text-2xl md:text-3xl font-display font-bold text-navy">Dashboard</h1>
        <p className="text-sm md:text-base text-muted-foreground">
          Welcome back, {user.full_name || user.email}
        </p>
      </div>

      {/* Client Navigation Tabs */}
      <ClientNavigation />

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Equity</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalEquity)}</div>
            <p className="text-xs text-muted-foreground">
              Across {accounts?.length || 0} accounts
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">30-Day P/L</CardTitle>
            {total30DayPnL >= 0 ? (
              <TrendingUp className="h-4 w-4 text-profit" />
            ) : (
              <TrendingDown className="h-4 w-4 text-loss" />
            )}
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${total30DayPnL >= 0 ? 'text-profit' : 'text-loss'}`}>
              {formatCurrency(total30DayPnL, 'USD', true)}
            </div>
            <p className="text-xs text-muted-foreground">
              Last 30 days performance
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Connected Accounts</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{connectedAccounts}</div>
            <p className="text-xs text-muted-foreground">
              {accounts && accounts.length - connectedAccounts} offline
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today&apos;s P/L</CardTitle>
            {totalTodayPnL >= 0 ? (
              <TrendingUp className="h-4 w-4 text-profit" />
            ) : (
              <TrendingDown className="h-4 w-4 text-loss" />
            )}
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${totalTodayPnL >= 0 ? 'text-profit' : 'text-loss'}`}>
              {formatCurrency(totalTodayPnL, 'USD', true)}
            </div>
            <p className="text-xs text-muted-foreground">
              Today&apos;s performance
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Accounts List */}
      {accounts && accounts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg md:text-xl">Your MT5 Accounts</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <div className="min-w-[900px]">
              <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Account</TableHead>
                  <TableHead>Broker</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                  <TableHead className="text-right">Equity</TableHead>
                  <TableHead className="text-right">30-day P/L</TableHead>
                  <TableHead className="text-right">Today&apos;s P/L</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last Update</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accounts.map((account: any) => (
                  <TableRow
                    key={account.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => window.location.href = `/dashboard/accounts/${account.id}`}
                  >
                    <TableCell>
                      <div>
                        <div className="font-medium">{account.account_name || 'Unnamed'}</div>
                        <div className="text-sm text-muted-foreground font-mono">
                          #{account.account_number}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{account.broker || 'N/A'}</div>
                        <div className="text-sm text-muted-foreground">
                          {account.server || ''}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {formatCurrency(account.balance || 0)}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {formatCurrency(account.equity || 0)}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      <span
                        className={`${
                          (account.pnl_30_days || 0) >= 0 ? 'text-profit' : 'text-loss'
                        }`}
                      >
                        {formatCurrency(account.pnl_30_days || 0, 'USD', true)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      <span
                        className={`${
                          (account.pnl_today || 0) >= 0 ? 'text-profit' : 'text-loss'
                        }`}
                      >
                        {formatCurrency(account.pnl_today || 0, 'USD', true)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          account.status === 'connected'
                            ? 'bg-profit/10 text-profit'
                            : account.status === 'delayed'
                            ? 'bg-status-delayed/10 text-status-delayed'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {account.status}
                      </span>
                    </TableCell>
                    <TableCell>
                      {account.last_seen_at
                        ? formatDate(account.last_seen_at, 'relative')
                        : 'Never'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Trades */}
      {recentDeals && recentDeals.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg md:text-xl">Recent Trades</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <div className="min-w-[700px]">
              <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Account</TableHead>
                  <TableHead>Symbol</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Volume</TableHead>
                  <TableHead>Profit</TableHead>
                  <TableHead>Deal Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentDeals.map((deal) => (
                  <TableRow key={deal.id}>
                    <TableCell className="font-mono text-sm">
                      {(deal.mt5_accounts as any)?.account_number}
                    </TableCell>
                    <TableCell className="font-medium">{deal.symbol}</TableCell>
                    <TableCell>{deal.deal_type}</TableCell>
                    <TableCell>{deal.volume}</TableCell>
                    <TableCell>
                      <span
                        className={`font-semibold ${
                          deal.profit >= 0 ? 'text-profit' : 'text-loss'
                        }`}
                      >
                        {formatCurrency(deal.profit, 'USD', true)}
                      </span>
                    </TableCell>
                    <TableCell>
                      {deal.deal_time ? formatDate(deal.deal_time) : 'Unknown'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {(!accounts || accounts.length === 0) && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Wallet className="w-12 h-12 text-muted-foreground/40 mb-4" />
            <h3 className="text-lg font-semibold mb-2">No MT5 Accounts Yet</h3>
            <p className="text-muted-foreground text-center max-w-md">
              Your MT5 trading accounts will appear here once they are set up and connected.
              Contact your account manager to get started.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

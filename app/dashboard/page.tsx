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
import { Badge } from '@/components/ui/badge';
import { CurrencySummaryCards } from '@/components/admin/currency-summary-cards';
import { EquityPerformanceChart } from '@/components/admin/equity-performance-chart';
import { AccountHealthChart } from '@/components/admin/account-health-chart';
import { AccountAvatar } from '@/components/admin/account-avatar';
import { ClientNavigation } from '@/components/client-navigation';
import { formatCurrency } from '@/lib/format';
import { redirect } from 'next/navigation';

export default async function ClientOverviewPage() {
  const user = await getUser();
  if (!user) redirect('/auth/login');

  const supabase = await createClient();

  // Fetch client overview data by currency
  const { data: currencyData } = await supabase.rpc('get_client_overview_by_currency', {
    p_user_id: user.id
  });

  // Fetch client account health stats
  const { data: healthStats } = await supabase.rpc('get_client_account_health_stats', {
    p_user_id: user.id
  });

  // Fetch equity history for the first currency (default to USD or first available)
  const defaultCurrency = currencyData?.find((c: any) => c.currency === 'USD')?.currency || currencyData?.[0]?.currency || 'USD';
  const { data: equityHistory } = await supabase.rpc('get_client_equity_history', {
    p_user_id: user.id,
    p_currency: defaultCurrency,
    p_days: 90, // Fetch 90 days for all time period options
  });

  // Fetch user's assigned accounts for the table
  const { data: allAccounts } = await supabase.rpc('get_user_assigned_accounts', {
    p_user_id: user.id
  });

  // Calculate current and previous equity for the chart
  const currentCurrencyData = currencyData?.find((c: any) => c.currency === defaultCurrency);
  const currentEquity = currentCurrencyData?.total_equity || 0;

  // Get equity from 30 days ago for percentage calculation
  const equityHistory30DaysAgo = equityHistory && equityHistory.length > 30
    ? equityHistory[equityHistory.length - 30]
    : equityHistory?.[0];
  const previousEquity = equityHistory30DaysAgo?.total_equity || currentEquity;

  return (
    <div className="container mx-auto px-4 md:px-6 py-6 md:py-8 space-y-6 max-w-7xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-display font-bold text-navy">Dashboard</h1>
        <p className="text-sm md:text-base text-muted-foreground">
          Welcome back, {user.full_name || user.email}
        </p>
      </div>

      {/* Client Navigation Tabs */}
      <ClientNavigation />

      {/* Currency Summary Cards */}
      {currencyData && currencyData.length > 0 ? (
        currencyData.map((data: any) => (
          <CurrencySummaryCards key={data.currency} data={data} />
        ))
      ) : (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No account data available yet. Your accounts will appear here once they are connected.
          </CardContent>
        </Card>
      )}

      {/* Equity Performance Chart and Account Health */}
      {currencyData && currencyData.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            {equityHistory && currentCurrencyData && (
              <EquityPerformanceChart
                data={equityHistory}
                currency={defaultCurrency}
                currentEquity={currentEquity}
                previousEquity={previousEquity}
                accountCount={currentCurrencyData.account_count}
              />
            )}
          </div>

          <div>
            {healthStats && healthStats.length > 0 && (
              <AccountHealthChart stats={healthStats[0]} />
            )}
          </div>
        </div>
      )}

      {/* Trading Accounts Table */}
      {allAccounts && allAccounts.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg md:text-xl">Your MT5 Accounts</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <div className="min-w-[800px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Account</TableHead>
                    <TableHead>Broker</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                    <TableHead className="text-right">Equity</TableHead>
                    <TableHead className="text-right">30-day net P/L</TableHead>
                    <TableHead className="text-right">Today&apos;s P/L</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                {allAccounts.slice(0, 5).map((account: any) => (
                  <TableRow key={account.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <AccountAvatar
                          accountName={account.account_name || 'Unnamed'}
                          accountNumber={account.account_number}
                          className="w-10 h-10"
                        />
                        <div>
                          <div className="font-medium">
                            {account.account_name || 'Unnamed'}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            #{account.account_number}
                          </div>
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
                      {account.balance ? formatCurrency(account.balance) : '$0.00'}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {account.equity ? formatCurrency(account.equity) : '$0.00'}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      <span
                        className={
                          account.pnl_30_days && account.pnl_30_days > 0
                            ? 'text-profit'
                            : account.pnl_30_days && account.pnl_30_days < 0
                            ? 'text-loss'
                            : ''
                        }
                      >
                        {account.pnl_30_days
                          ? (account.pnl_30_days > 0 ? '+' : '') + formatCurrency(account.pnl_30_days)
                          : '$0.00'}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      <span
                        className={
                          account.pnl_today && account.pnl_today > 0
                            ? 'text-profit'
                            : account.pnl_today && account.pnl_today < 0
                            ? 'text-loss'
                            : ''
                        }
                      >
                        {account.pnl_today
                          ? (account.pnl_today > 0 ? '+' : '') + formatCurrency(account.pnl_today)
                          : '$0.00'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={
                          account.status === 'connected'
                            ? 'bg-green-100 text-green-700 hover:bg-green-100'
                            : account.status === 'pending'
                            ? 'bg-blue-100 text-blue-700 hover:bg-blue-100'
                            : account.status === 'delayed'
                            ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-100'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-100'
                        }
                      >
                        {account.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

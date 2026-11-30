import { createClient } from '@/lib/supabase/server';
import { Button } from '@/components/ui/button';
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
import { formatCurrency, formatDate } from '@/lib/format';
import { Download, Plus } from 'lucide-react';
import Link from 'next/link';

export default async function AdminOverviewPage() {
  // Admin overview dashboard with charts and statistics
  const supabase = await createClient();


  // Fetch overview data by currency
  const { data: currencyData } = await supabase.rpc('get_overview_by_currency');

  // Fetch account health stats
  const { data: healthStats } = await supabase.rpc('get_account_health_stats');

  // Fetch equity history for the first currency (default to USD or first available)
  const defaultCurrency = currencyData?.find((c: any) => c.currency === 'USD')?.currency || currencyData?.[0]?.currency || 'USD';
  const { data: equityHistory } = await supabase.rpc('get_equity_history', {
    p_currency: defaultCurrency,
    p_days: 90, // Fetch 90 days for all time period options
  });

  // Fetch all trading accounts for the table
  const { data: allAccounts } = await supabase.rpc('get_all_trading_accounts');

  // Calculate current and previous equity for the chart
  const currentCurrencyData = currencyData?.find((c: any) => c.currency === defaultCurrency);
  const currentEquity = currentCurrencyData?.total_equity || 0;

  // Get equity from 30 days ago for percentage calculation
  const equityHistory30DaysAgo = equityHistory && equityHistory.length > 30
    ? equityHistory[equityHistory.length - 30]
    : equityHistory?.[0];
  const previousEquity = equityHistory30DaysAgo?.total_equity || currentEquity;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-navy">Overview</h1>
          <p className="text-sm md:text-base text-muted-foreground">
            Monitor trading activity and account health across your workspace.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Button variant="outline" className="flex items-center gap-2 justify-center">
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Export accounts</span>
            <span className="sm:hidden">Export</span>
          </Button>
          <Link href="/admin/accounts/add">
            <Button className="bg-orange hover:bg-orange-600 flex items-center gap-2 justify-center w-full">
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Add trading account</span>
              <span className="sm:hidden">Add account</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Currency Summary Cards */}
      {currencyData && currencyData.map((data: any) => (
        <CurrencySummaryCards key={data.currency} data={data} />
      ))}

      {/* Equity Performance Chart and Account Health */}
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

      {/* Trading Accounts Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg md:text-xl">Trading accounts</CardTitle>
          <Link href="/admin/accounts">
            <Button variant="link" className="text-orange text-sm md:text-base">
              View all →
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {allAccounts && allAccounts.length > 0 ? (
            <div className="min-w-[1000px]">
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
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allAccounts.slice(0, 10).map((account: any) => (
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
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Link href={`/admin/accounts/${account.id}/access`}>
                          <Button variant="ghost" size="sm">
                            Manage access
                          </Button>
                        </Link>
                        <Link href={`/admin/accounts/${account.id}/edit`}>
                          <Button variant="ghost" size="sm">
                            Edit
                          </Button>
                        </Link>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No trading accounts found. Add your first account to get started.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

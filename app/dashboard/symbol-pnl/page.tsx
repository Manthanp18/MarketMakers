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
import { ClientNavigation } from '@/components/client-navigation';
import { formatCurrency } from '@/lib/format';
import { redirect } from 'next/navigation';

export default async function SymbolPnLPage() {
  const user = await getUser();
  if (!user) redirect('/auth/login');

  const supabase = await createClient();

  // Fetch user's assigned accounts
  const { data: accounts } = await supabase.rpc('get_user_assigned_accounts', {
    p_user_id: user.id
  });

  const accountIds = accounts?.map((a: any) => a.id) || [];

  // Fetch and aggregate deals by symbol
  const { data: deals } = accountIds.length > 0
    ? await supabase
        .from('deals')
        .select('*')
        .in('account_id', accountIds)
        .not('deal_type', 'in', '(BALANCE,CREDIT)')
        .not('symbol', 'is', null)
    : { data: null };

  // Aggregate by symbol
  const symbolStats: { [key: string]: any } = {};

  if (deals) {
    for (const deal of deals) {
      const symbol = deal.symbol;
      if (!symbol) continue;

      if (!symbolStats[symbol]) {
        symbolStats[symbol] = {
          symbol,
          totalTrades: 0,
          winningTrades: 0,
          losingTrades: 0,
          totalProfit: 0,
          totalLoss: 0,
          totalCommission: 0,
          totalSwap: 0,
          totalVolume: 0,
        };
      }

      symbolStats[symbol].totalTrades++;
      symbolStats[symbol].totalVolume += deal.volume || 0;
      symbolStats[symbol].totalCommission += deal.commission || 0;
      symbolStats[symbol].totalSwap += deal.swap || 0;

      const profit = deal.profit || 0;
      if (profit > 0) {
        symbolStats[symbol].winningTrades++;
        symbolStats[symbol].totalProfit += profit;
      } else if (profit < 0) {
        symbolStats[symbol].losingTrades++;
        symbolStats[symbol].totalLoss += Math.abs(profit);
      }
    }
  }

  // Convert to array and sort by net P/L
  const symbolArray = Object.values(symbolStats).map((stat: any) => ({
    ...stat,
    netPnL: stat.totalProfit - stat.totalLoss + stat.totalCommission + stat.totalSwap,
    winRate: stat.totalTrades > 0 ? (stat.winningTrades / stat.totalTrades) * 100 : 0,
  })).sort((a, b) => b.netPnL - a.netPnL);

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

      {/* Symbol P&L */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg md:text-xl">Symbol P&L</CardTitle>
          <p className="text-sm text-muted-foreground">
            Profit and loss breakdown by trading symbol
          </p>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {symbolArray.length > 0 ? (
            <div className="min-w-[1000px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Symbol</TableHead>
                    <TableHead className="text-right">Total Trades</TableHead>
                    <TableHead className="text-right">Winning</TableHead>
                    <TableHead className="text-right">Losing</TableHead>
                    <TableHead className="text-right">Win Rate</TableHead>
                    <TableHead className="text-right">Total Volume</TableHead>
                    <TableHead className="text-right">Gross Profit</TableHead>
                    <TableHead className="text-right">Gross Loss</TableHead>
                    <TableHead className="text-right">Commission</TableHead>
                    <TableHead className="text-right">Swap</TableHead>
                    <TableHead className="text-right">Net P/L</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {symbolArray.map((stat) => (
                    <TableRow key={stat.symbol}>
                      <TableCell className="font-semibold">{stat.symbol}</TableCell>
                      <TableCell className="text-right font-mono">{stat.totalTrades}</TableCell>
                      <TableCell className="text-right font-mono text-profit">{stat.winningTrades}</TableCell>
                      <TableCell className="text-right font-mono text-loss">{stat.losingTrades}</TableCell>
                      <TableCell className="text-right font-mono">
                        <span className={stat.winRate >= 50 ? 'text-profit' : 'text-loss'}>
                          {stat.winRate.toFixed(1)}%
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-mono">{stat.totalVolume.toFixed(2)}</TableCell>
                      <TableCell className="text-right font-mono text-profit">
                        {formatCurrency(stat.totalProfit, 'USD', true)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-loss">
                        -{formatCurrency(stat.totalLoss)}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {formatCurrency(stat.totalCommission, 'USD', true)}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {formatCurrency(stat.totalSwap, 'USD', true)}
                      </TableCell>
                      <TableCell className={`text-right font-mono font-semibold ${stat.netPnL >= 0 ? 'text-profit' : 'text-loss'}`}>
                        {formatCurrency(stat.netPnL, 'USD', true)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No trading data found
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

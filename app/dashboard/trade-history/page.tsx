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
import { formatCurrency, formatDate } from '@/lib/format';
import { redirect } from 'next/navigation';

export default async function TradeHistoryPage() {
  const user = await getUser();
  if (!user) redirect('/auth/login');

  const supabase = await createClient();

  // Fetch user's assigned accounts
  const { data: accounts } = await supabase.rpc('get_user_assigned_accounts', {
    p_user_id: user.id
  });

  const accountIds = accounts?.map((a: any) => a.id) || [];

  // Fetch all deals for user's accounts
  const { data: deals } = accountIds.length > 0
    ? await supabase
        .from('deals')
        .select(`
          *,
          mt5_accounts (account_number, account_name)
        `)
        .in('account_id', accountIds)
        .order('deal_time', { ascending: false })
        .limit(100)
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

      {/* Trade History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg md:text-xl">Trade History</CardTitle>
          <p className="text-sm text-muted-foreground">
            All trades across your assigned accounts
          </p>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {deals && deals.length > 0 ? (
            <div className="min-w-[1000px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Time</TableHead>
                    <TableHead>Account</TableHead>
                    <TableHead>Ticket</TableHead>
                    <TableHead>Symbol</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Volume</TableHead>
                    <TableHead className="text-right">Open Price</TableHead>
                    <TableHead className="text-right">Close Price</TableHead>
                    <TableHead className="text-right">Profit</TableHead>
                    <TableHead className="text-right">Commission</TableHead>
                    <TableHead className="text-right">Swap</TableHead>
                    <TableHead className="text-right">Net P/L</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {deals.map((deal: any) => {
                    const netPnL = (deal.profit || 0) + (deal.commission || 0) + (deal.swap || 0);
                    return (
                      <TableRow key={deal.id}>
                        <TableCell className="font-mono text-sm">
                          {deal.deal_time ? formatDate(deal.deal_time, 'long') : 'N/A'}
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium text-sm">
                              {deal.mt5_accounts?.account_name || 'Unknown'}
                            </div>
                            <div className="text-xs text-muted-foreground font-mono">
                              #{deal.mt5_accounts?.account_number}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-sm">{deal.ticket}</TableCell>
                        <TableCell className="font-semibold">{deal.symbol || 'N/A'}</TableCell>
                        <TableCell>
                          <span className={`text-xs px-2 py-1 rounded ${
                            deal.deal_type === 'BUY' ? 'bg-blue-100 text-blue-700' :
                            deal.deal_type === 'SELL' ? 'bg-purple-100 text-purple-700' :
                            'bg-gray-100 text-gray-700'
                          }`}>
                            {deal.deal_type}
                          </span>
                        </TableCell>
                        <TableCell className="text-right font-mono">{deal.volume?.toFixed(2) || '0.00'}</TableCell>
                        <TableCell className="text-right font-mono">{deal.open_price?.toFixed(5) || '-'}</TableCell>
                        <TableCell className="text-right font-mono">{deal.close_price?.toFixed(5) || '-'}</TableCell>
                        <TableCell className={`text-right font-mono ${(deal.profit || 0) >= 0 ? 'text-profit' : 'text-loss'}`}>
                          {formatCurrency(deal.profit || 0, 'USD', true)}
                        </TableCell>
                        <TableCell className="text-right font-mono">
                          {formatCurrency(deal.commission || 0, 'USD', true)}
                        </TableCell>
                        <TableCell className="text-right font-mono">
                          {formatCurrency(deal.swap || 0, 'USD', true)}
                        </TableCell>
                        <TableCell className={`text-right font-mono font-semibold ${netPnL >= 0 ? 'text-profit' : 'text-loss'}`}>
                          {formatCurrency(netPnL, 'USD', true)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No trade history found
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

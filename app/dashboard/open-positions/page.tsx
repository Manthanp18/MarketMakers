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

export default async function OpenPositionsPage() {
  const user = await getUser();
  if (!user) redirect('/auth/login');

  const supabase = await createClient();

  // Fetch user's assigned accounts
  const { data: accounts } = await supabase.rpc('get_user_assigned_accounts', {
    p_user_id: user.id
  });

  const accountIds = accounts?.map((a: any) => a.id) || [];

  // Fetch open positions (deals without close_time)
  const { data: openPositions } = accountIds.length > 0
    ? await supabase
        .from('deals')
        .select(`
          *,
          mt5_accounts (account_number, account_name)
        `)
        .in('account_id', accountIds)
        .is('close_time', null)
        .order('open_time', { ascending: false })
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

      {/* Open Positions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg md:text-xl">Open Positions</CardTitle>
          <p className="text-sm text-muted-foreground">
            Currently active trades across your accounts
          </p>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {openPositions && openPositions.length > 0 ? (
            <div className="min-w-[1000px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Account</TableHead>
                    <TableHead>Ticket</TableHead>
                    <TableHead>Symbol</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Volume</TableHead>
                    <TableHead className="text-right">Open Price</TableHead>
                    <TableHead className="text-right">Stop Loss</TableHead>
                    <TableHead className="text-right">Take Profit</TableHead>
                    <TableHead className="text-right">Current Profit</TableHead>
                    <TableHead>Open Time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {openPositions.map((position: any) => (
                    <TableRow key={position.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium text-sm">
                            {position.mt5_accounts?.account_name || 'Unknown'}
                          </div>
                          <div className="text-xs text-muted-foreground font-mono">
                            #{position.mt5_accounts?.account_number}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-sm">{position.ticket}</TableCell>
                      <TableCell className="font-semibold">{position.symbol || 'N/A'}</TableCell>
                      <TableCell>
                        <span className={`text-xs px-2 py-1 rounded ${
                          position.deal_type === 'BUY' ? 'bg-blue-100 text-blue-700' :
                          position.deal_type === 'SELL' ? 'bg-purple-100 text-purple-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {position.deal_type}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-mono">{position.volume?.toFixed(2) || '0.00'}</TableCell>
                      <TableCell className="text-right font-mono">{position.open_price?.toFixed(5) || '-'}</TableCell>
                      <TableCell className="text-right font-mono text-loss">
                        {position.stop_loss ? position.stop_loss.toFixed(5) : '-'}
                      </TableCell>
                      <TableCell className="text-right font-mono text-profit">
                        {position.take_profit ? position.take_profit.toFixed(5) : '-'}
                      </TableCell>
                      <TableCell className={`text-right font-mono font-semibold ${(position.profit || 0) >= 0 ? 'text-profit' : 'text-loss'}`}>
                        {formatCurrency(position.profit || 0, 'USD', true)}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {position.open_time ? formatDate(position.open_time, 'long') : 'N/A'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No open positions
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

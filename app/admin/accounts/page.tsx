import { createClient } from '@/lib/supabase/server';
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
import { Button } from '@/components/ui/button';
import { formatDate, formatCurrency, getStatusColor } from '@/lib/format';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { AccountActionsMenu } from '@/components/admin/account-actions-menu';

export default async function AccountsPage() {
  const supabase = await createClient();

  // Use the new function to get all trading accounts
  const { data: accounts, error } = await supabase.rpc('get_all_trading_accounts');

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-navy">Trading Accounts</h1>
          <p className="text-sm md:text-base text-muted-foreground">
            Review balances, equity, and connection status for your trading accounts.
          </p>
        </div>
        <Link href="/admin/accounts/add" className="w-full md:w-auto">
          <Button className="bg-orange hover:bg-orange-600 w-full md:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            Add trading account
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg md:text-xl">Trading accounts</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {accounts && accounts.length > 0 ? (
            <div className="min-w-[1000px]">
              <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Account</TableHead>
                  <TableHead>Broker</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                  <TableHead className="text-right">Equity</TableHead>
                  <TableHead className="text-right">30-day net P/L</TableHead>
                  <TableHead className="text-right">Today&apos;s P&L</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accounts.map((account: any) => (
                  <TableRow
                    key={account.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => window.location.href = `/admin/accounts/${account.id}`}
                  >
                    <TableCell>
                      <div>
                        <div className="font-medium">{account.account_name || 'Unnamed'}</div>
                        <div className="text-sm text-muted-foreground">
                          #{account.account_number}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{account.broker || 'N/A'}</TableCell>
                    <TableCell className="text-right font-mono">
                      {account.balance ? formatCurrency(account.balance) : '$0.00'}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {account.equity ? formatCurrency(account.equity) : '$0.00'}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      <span className={account.pnl_30_days && account.pnl_30_days > 0 ? 'text-profit' : account.pnl_30_days && account.pnl_30_days < 0 ? 'text-loss' : ''}>
                        {account.pnl_30_days ? formatCurrency(account.pnl_30_days) : '$0.00'}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      <span className={account.pnl_today && account.pnl_today > 0 ? 'text-profit' : account.pnl_today && account.pnl_today < 0 ? 'text-loss' : ''}>
                        {account.pnl_today ? formatCurrency(account.pnl_today) : '$0.00'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(account.status)}>
                        {account.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <AccountActionsMenu
                        accountId={account.id}
                        accountName={account.account_name || 'Unnamed'}
                        accountNumber={account.account_number}
                      />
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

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

  console.log('Accounts fetch result:', {
    accountsCount: accounts?.length,
    error: error?.message,
    accounts
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-navy">Trading Accounts</h1>
          <p className="text-muted-foreground">
            Review balances, equity, and connection status for your trading accounts.
          </p>
        </div>
        <Link href="/admin/accounts/add">
          <Button className="bg-blue-600 hover:bg-blue-700">
            <Plus className="mr-2 h-4 w-4" />
            Add trading account
          </Button>
        </Link>
      </div>

      {/* Debug Info */}
      <Card className="border-yellow-200 bg-yellow-50">
        <CardContent className="py-4">
          <p className="text-sm">
            <strong>Debug:</strong> Found {accounts?.length || 0} accounts
            {error && <span className="text-red-600 ml-2">| Error: {error.message}</span>}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Trading accounts</CardTitle>
        </CardHeader>
        <CardContent>
          {accounts && accounts.length > 0 ? (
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
                  <TableRow key={account.id}>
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

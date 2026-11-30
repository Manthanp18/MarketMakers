'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { assignAccountToUser, removeAccountAccess } from '@/app/actions/accounts';
import { useRouter } from 'next/navigation';

interface Account {
  id: string;
  account_number: number;
  account_name: string;
  broker: string;
  server: string;
}

interface ManageAccountsFormProps {
  userId: string;
  allAccounts: Account[];
  assignedAccounts: Account[];
}

export function ManageAccountsForm({
  userId,
  allAccounts,
  assignedAccounts,
}: ManageAccountsFormProps) {
  const router = useRouter();
  const [selectedAccount, setSelectedAccount] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Filter out already assigned accounts from dropdown
  const availableAccounts = allAccounts.filter(
    (account) => !assignedAccounts.some((assigned) => assigned.id === account.id)
  );

  async function handleAssign() {
    if (!selectedAccount) return;

    setLoading(true);
    setError('');

    const result = await assignAccountToUser(selectedAccount, userId);

    if (result.error) {
      setError(result.error);
    } else {
      setSelectedAccount('');
      router.refresh();
    }

    setLoading(false);
  }

  async function handleRemove(accountId: string) {
    setLoading(true);
    setError('');

    const result = await removeAccountAccess(accountId, userId);

    if (result.error) {
      setError(result.error);
    } else {
      router.refresh();
    }

    setLoading(false);
  }

  return (
    <div className="grid grid-cols-2 gap-6">
      {/* Left: Assign Account */}
      <Card>
        <CardHeader>
          <CardTitle>Assign a trading account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium">Trading account</label>
            {availableAccounts.length > 0 ? (
              <Select
                value={selectedAccount}
                onValueChange={(value) => setSelectedAccount(value || '')}
                disabled={loading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a trading account" />
                </SelectTrigger>
                <SelectContent>
                  {availableAccounts.map((account) => (
                    <SelectItem key={account.id} value={account.id}>
                      {account.account_name} - #{account.account_number}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <p className="text-sm text-muted-foreground p-3 border rounded-lg">
                All available accounts are already assigned to this user.
              </p>
            )}
          </div>

          <Button
            onClick={handleAssign}
            disabled={!selectedAccount || loading}
            className="w-full bg-orange hover:bg-orange-600"
          >
            {loading ? 'Assigning...' : 'Assign'}
          </Button>
        </CardContent>
      </Card>

      {/* Right: Assigned Accounts */}
      <Card>
        <CardHeader>
          <CardTitle>Assigned trading accounts</CardTitle>
        </CardHeader>
        <CardContent>
          {assignedAccounts.length > 0 ? (
            <div className="space-y-3">
              {assignedAccounts.map((account) => (
                <div
                  key={account.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div>
                    <div className="font-medium">{account.account_name}</div>
                    <div className="text-sm text-muted-foreground">
                      #{account.account_number} · {account.broker}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleRemove(account.id)}
                    disabled={loading}
                    className="text-red-600 hover:text-red-700 hover:border-red-600"
                  >
                    Remove access
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No accounts assigned yet. Use the form on the left to assign trading accounts.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

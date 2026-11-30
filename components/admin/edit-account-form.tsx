'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { Input } from '@/components/ui/input';
import { updateTradingAccount } from '@/app/actions/accounts';

interface Account {
  id: string;
  account_number: number;
  account_name: string;
  broker: string;
  server: string;
  currency: string;
  leverage: number | null;
}

interface EditAccountFormProps {
  account: Account;
}

export function EditAccountForm({ account }: EditAccountFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError('');
    setSuccess(false);

    const result = await updateTradingAccount(account.id, formData);

    if (result.error) {
      setError(result.error);
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);
    setTimeout(() => {
      router.push('/admin/accounts');
    }, 1000);
  }

  return (
    <form action={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      {success && (
        <div className="p-3 rounded-lg bg-green-50 border border-green-200">
          <p className="text-sm text-green-800">Account updated successfully! Redirecting...</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label htmlFor="account_number" className="text-sm font-medium">
            Account Number
          </label>
          <Input
            id="account_number"
            name="account_number"
            type="text"
            defaultValue={account.account_number}
            disabled
            className="bg-gray-100"
          />
          <p className="text-xs text-muted-foreground">Account number cannot be changed</p>
        </div>

        <div className="space-y-2">
          <label htmlFor="account_name" className="text-sm font-medium">
            Account Name *
          </label>
          <Input
            id="account_name"
            name="account_name"
            type="text"
            defaultValue={account.account_name}
            placeholder="e.g., Main Trading Account"
            required
            disabled={loading}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="broker" className="text-sm font-medium">
            Broker *
          </label>
          <Input
            id="broker"
            name="broker"
            type="text"
            defaultValue={account.broker}
            placeholder="e.g., IC Markets"
            required
            disabled={loading}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="server" className="text-sm font-medium">
            Server *
          </label>
          <Input
            id="server"
            name="server"
            type="text"
            defaultValue={account.server}
            placeholder="e.g., ICMarkets-Demo01"
            required
            disabled={loading}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="currency" className="text-sm font-medium">
            Currency
          </label>
          <Input
            id="currency"
            name="currency"
            type="text"
            defaultValue={account.currency}
            placeholder="USD"
            disabled={loading}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="leverage" className="text-sm font-medium">
            Leverage
          </label>
          <Input
            id="leverage"
            name="leverage"
            type="number"
            defaultValue={account.leverage || ''}
            placeholder="e.g., 100"
            disabled={loading}
          />
        </div>
      </div>

      <div className="flex gap-3 pt-4">
        <LoadingButton
          type="submit"
          className="bg-orange hover:bg-orange-600"
          loading={loading}
          disabled={success}
        >
          Update Account
        </LoadingButton>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push('/admin/accounts')}
          disabled={loading}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}

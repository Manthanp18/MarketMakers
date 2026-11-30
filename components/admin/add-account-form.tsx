'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { createTradingAccount } from '@/app/actions/accounts';
import { Checkbox } from '@/components/ui/checkbox';

interface User {
  id: string;
  username: string;
  email: string;
  full_name: string;
}

interface AddAccountFormProps {
  users: User[];
}

export function AddAccountForm({ users }: AddAccountFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError('');
    setApiKey('');

    const result = await createTradingAccount(formData);

    if (result.error) {
      setError(result.error);
      setLoading(false);
    } else if (result.apiKey) {
      setApiKey(result.apiKey);
      setShowSuccess(true);
      setLoading(false);
    }
  }

  if (showSuccess && apiKey) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-profit">Account Created Successfully!</CardTitle>
          <CardDescription>
            Your trading account has been created. Save the API key below - you&apos;ll need it for your EA.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm font-medium mb-2">API Key:</p>
            <code className="block p-3 bg-white border rounded font-mono text-sm break-all">
              {apiKey}
            </code>
            <p className="text-xs text-muted-foreground mt-2">
              ⚠️ Store this securely - it won&apos;t be shown again!
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => {
                navigator.clipboard.writeText(apiKey);
                alert('API key copied to clipboard!');
              }}
              variant="outline"
            >
              Copy API Key
            </Button>
            <Button onClick={() => router.push('/admin/accounts')}>
              Go to Trading Accounts
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <form action={handleSubmit} className="space-y-6">
      {/* Broker Account Details */}
      <Card>
        <CardHeader>
          <CardTitle>Broker account details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="account_name" className="text-sm font-medium">
                Account nickname *
              </label>
              <Input
                id="account_name"
                name="account_name"
                placeholder="e.g., TT Breakout 1"
                required
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="account_number" className="text-sm font-medium">
                Trading account ID *
              </label>
              <Input
                id="account_number"
                name="account_number"
                placeholder="e.g., 36969720"
                required
                pattern="[0-9]+"
                title="Numbers only"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="broker" className="text-sm font-medium">
                Broker *
              </label>
              <Input
                id="broker"
                name="broker"
                placeholder="e.g., VantageMarkets"
                required
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="server" className="text-sm font-medium">
                Broker server *
              </label>
              <Input
                id="server"
                name="server"
                placeholder="e.g., VantageMarkets-Live 13"
                required
              />
              <p className="text-xs text-muted-foreground">
                Use the server name shown in your trading terminal
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="currency" className="text-sm font-medium">
                Account currency *
              </label>
              <Input
                id="currency"
                name="currency"
                placeholder="USD"
                defaultValue="USD"
                required
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="leverage" className="text-sm font-medium">
                Leverage (optional)
              </label>
              <Input
                id="leverage"
                name="leverage"
                type="number"
                placeholder="e.g., 100"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Grant User Access */}
      <Card>
        <CardHeader>
          <CardTitle>Grant user access (optional)</CardTitle>
          <CardDescription>
            Select the users who can view this account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {users && users.length > 0 ? (
            <div className="grid grid-cols-2 gap-4">
              {users.map((user) => (
                <div key={user.id} className="flex items-center space-x-2 p-3 border rounded-lg">
                  <Checkbox id={`user-${user.id}`} name="users" value={user.id} />
                  <label
                    htmlFor={`user-${user.id}`}
                    className="flex-1 cursor-pointer"
                  >
                    <div className="font-medium">{user.full_name || user.username}</div>
                    <div className="text-sm text-muted-foreground">@{user.username}</div>
                  </label>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No users available</p>
          )}
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          disabled={loading}
        >
          Cancel
        </Button>
        <LoadingButton
          type="submit"
          className="bg-blue-600 hover:bg-blue-700"
          loading={loading}
        >
          Create account
        </LoadingButton>
      </div>
    </form>
  );
}

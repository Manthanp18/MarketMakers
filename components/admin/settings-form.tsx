'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { saveDashboardSettings, type ViewerFeatures, type DashboardSettings } from '@/app/actions/settings';
import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

const VIEWER_FEATURES = [
  { key: 'accounts', label: 'Trading accounts', description: 'Assigned account lists and individual account pages.' },
  { key: 'broker', label: 'Broker details', description: 'Broker names and servers on assigned account pages and in account exports. Requires Trading accounts.' },
  { key: 'funding', label: 'Deposits & withdrawals', description: 'Funding history on assigned trading account pages. Requires Trading accounts.' },
  { key: 'balances', label: 'Balances and equity', description: 'Balance and equity figures in the dashboard and account exports.' },
  { key: 'profit_loss', label: 'P/L figures', description: 'Realized P/L, floating P/L, period filters, and equity-change percentages.' },
  { key: 'positions', label: 'Open positions', description: 'Position lists and counts across the dashboard.' },
  { key: 'history', label: 'Trade history', description: 'Recorded deal details and eligibility for deal exports.' },
  { key: 'performance', label: 'Equity performance', description: 'Historic balance and equity charts. Requires Balances and equity.' },
  { key: 'reports', label: 'Reports and exports', description: 'Downloads for allowed account and trade data.' },
  { key: 'connection_status', label: 'Connection status', description: 'Account connection statuses and the health summary.' },
  { key: 'change_password', label: 'Change own password', description: 'Lets viewers change their password from the account menu.' },
  { key: 'payouts', label: 'Payout statements', description: 'Viewers can see their own approved payouts and payment status.' },
] as const;

const TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Athens',
  'Asia/Dubai',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Hong_Kong',
  'Australia/Sydney',
  'Pacific/Auckland',
];

interface SettingsFormProps {
  initialSettings: DashboardSettings;
}

export function SettingsForm({ initialSettings }: SettingsFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [features, setFeatures] = useState<ViewerFeatures>(initialSettings.viewer_features);
  const [timezone, setTimezone] = useState(initialSettings.reporting_timezone);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleFeatureToggle = (key: keyof ViewerFeatures) => {
    setFeatures(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    const result = await saveDashboardSettings(features, timezone);

    setLoading(false);

    if (result.success) {
      setMessage({ type: 'success', text: 'Settings saved successfully' });
      router.refresh();
    } else {
      setMessage({ type: 'error', text: result.error || 'Failed to save settings' });
    }

    // Clear message after 3 seconds
    setTimeout(() => setMessage(null), 3000);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Viewer Access Section */}
      <Card>
        <CardHeader>
          <CardTitle>Viewer access</CardTitle>
          <CardDescription>
            Changes apply to every Viewer. Viewers can access data only for their assigned accounts.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {VIEWER_FEATURES.map(({ key, label, description }) => (
            <div key={key} className="flex items-start space-x-3 py-2">
              <Checkbox
                id={key}
                checked={features[key as keyof ViewerFeatures]}
                onChange={() => handleFeatureToggle(key as keyof ViewerFeatures)}
              />
              <div className="flex-1">
                <Label
                  htmlFor={key}
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                >
                  {label}
                </Label>
                <p className="text-sm text-muted-foreground mt-1">{description}</p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* P/L Date Boundaries Section */}
      <Card>
        <CardHeader>
          <CardTitle>P/L date boundaries</CardTitle>
          <CardDescription>
            Use the broker&apos;s reporting time zone when comparing calendar-day P/L with your trading terminal. Weeks begin on Monday.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Label htmlFor="timezone">Reporting time zone</Label>
            <Select value={timezone} onValueChange={(value) => setTimezone(value || 'UTC')}>
              <SelectTrigger id="timezone" className="w-full md:w-[400px]">
                <SelectValue placeholder="Select timezone" />
              </SelectTrigger>
              <SelectContent>
                {TIMEZONES.map((tz) => (
                  <SelectItem key={tz} value={tz}>
                    {tz}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Save Button and Messages */}
      <div className="flex flex-col gap-4">
        {message && (
          <div
            className={`px-4 py-3 rounded-lg text-sm font-medium ${
              message.type === 'success'
                ? 'bg-profit/10 text-profit border border-profit/20'
                : 'bg-loss/10 text-loss border border-loss/20'
            }`}
          >
            {message.text}
          </div>
        )}
        <Button
          type="submit"
          className="bg-orange hover:bg-orange-600 w-full md:w-auto"
          disabled={loading}
        >
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save settings
        </Button>
      </div>
    </form>
  );
}

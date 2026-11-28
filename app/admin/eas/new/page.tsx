'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { createClient } from '@/lib/supabase/client';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function NewEAPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError('');

    const formData = new FormData(e.currentTarget);
    const name = formData.get('name') as string;
    const slug = formData.get('slug') as string;
    const description = formData.get('description') as string;
    const longDescription = formData.get('long_description') as string;
    const price = formData.get('price') as string;
    const manualTotalProfit = formData.get('manual_total_profit') as string;
    const manualWinRate = formData.get('manual_win_rate') as string;
    const manualTotalTrades = formData.get('manual_total_trades') as string;

    const supabase = createClient();

    const { error: insertError } = await supabase.from('eas').insert({
      name,
      slug,
      description,
      long_description: longDescription || null,
      price: price ? parseFloat(price) : null,
      manual_total_profit: manualTotalProfit ? parseFloat(manualTotalProfit) : null,
      manual_win_rate: manualWinRate ? parseFloat(manualWinRate) : null,
      manual_total_trades: manualTotalTrades ? parseInt(manualTotalTrades) : null,
      is_published: false,
    });

    if (insertError) {
      setError(insertError.message);
      setLoading(false);
      return;
    }

    router.push('/admin/eas');
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/admin/eas">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-display font-bold text-navy">Add Expert Advisor</h1>
          <p className="text-muted-foreground">
            Create a new EA product listing
          </p>
        </div>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>EA Details</CardTitle>
          <CardDescription>
            Enter the information for the new Expert Advisor
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="p-3 bg-destructive/10 border border-destructive text-destructive rounded-md text-sm">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="name" className="text-sm font-medium">
                Name <span className="text-destructive">*</span>
              </label>
              <Input
                id="name"
                name="name"
                placeholder="e.g., Trend Follower Pro"
                required
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="slug" className="text-sm font-medium">
                Slug <span className="text-destructive">*</span>
              </label>
              <Input
                id="slug"
                name="slug"
                placeholder="e.g., trend-follower-pro"
                required
              />
              <p className="text-xs text-muted-foreground">
                URL-friendly identifier (lowercase, no spaces)
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="description" className="text-sm font-medium">
                Short Description
              </label>
              <Input
                id="description"
                name="description"
                placeholder="Brief description for the product card"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="long_description" className="text-sm font-medium">
                Long Description
              </label>
              <textarea
                id="long_description"
                name="long_description"
                className="w-full min-h-[120px] px-3 py-2 text-sm rounded-md border border-input bg-background"
                placeholder="Detailed description of the EA..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label htmlFor="price" className="text-sm font-medium">
                  Price (USD)
                </label>
                <Input
                  id="price"
                  name="price"
                  type="number"
                  step="0.01"
                  placeholder="499.99"
                />
              </div>
            </div>

            <div className="border-t pt-6">
              <h3 className="text-lg font-semibold mb-4">Performance Metrics</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label htmlFor="manual_total_profit" className="text-sm font-medium">
                    Total Profit (USD)
                  </label>
                  <Input
                    id="manual_total_profit"
                    name="manual_total_profit"
                    type="number"
                    step="0.01"
                    placeholder="12500.00"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="manual_win_rate" className="text-sm font-medium">
                    Win Rate (%)
                  </label>
                  <Input
                    id="manual_win_rate"
                    name="manual_win_rate"
                    type="number"
                    step="0.01"
                    max="100"
                    placeholder="68.5"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="manual_total_trades" className="text-sm font-medium">
                    Total Trades
                  </label>
                  <Input
                    id="manual_total_trades"
                    name="manual_total_trades"
                    type="number"
                    placeholder="1250"
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                These are manually entered performance figures, not from live accounts
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                type="submit"
                disabled={loading}
                className="bg-orange hover:bg-orange-600"
              >
                {loading ? 'Creating...' : 'Create EA'}
              </Button>
              <Link href="/admin/eas">
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

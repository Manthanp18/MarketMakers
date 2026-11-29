'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { formatCurrency } from '@/lib/format';

interface EquityDataPoint {
  snapshot_date: string;
  total_balance: number;
  total_equity: number;
}

interface EquityPerformanceChartProps {
  data: EquityDataPoint[];
  currency: string;
  currentEquity: number;
  previousEquity: number;
  accountCount: number;
}

type TimePeriod = '7D' | '30D' | '90D';

export function EquityPerformanceChart({
  data,
  currency,
  currentEquity,
  previousEquity,
  accountCount,
}: EquityPerformanceChartProps) {
  const [timePeriod, setTimePeriod] = useState<TimePeriod>('30D');

  // Filter data based on selected time period
  const days = timePeriod === '7D' ? 7 : timePeriod === '30D' ? 30 : 90;
  const filteredData = data.slice(-days);

  // Calculate equity change percentage
  const equityChange = previousEquity !== 0
    ? ((currentEquity - previousEquity) / previousEquity) * 100
    : 0;

  const equityChangeSign = equityChange >= 0 ? '+' : '';

  // Format data for recharts
  const chartData = filteredData.map((point) => ({
    date: new Date(point.snapshot_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    Balance: Number(point.total_balance),
    Equity: Number(point.total_equity),
  }));

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <CardTitle className="text-lg md:text-xl">Equity performance</CardTitle>
            <p className="text-xs md:text-sm text-muted-foreground">Daily balance and equity in {currency} · UTC</p>
          </div>
          <Tabs value={timePeriod} onValueChange={(value) => setTimePeriod(value as TimePeriod)}>
            <TabsList>
              <TabsTrigger value="7D" className="text-xs md:text-sm">7D</TabsTrigger>
              <TabsTrigger value="30D" className="text-xs md:text-sm">30D</TabsTrigger>
              <TabsTrigger value="90D" className="text-xs md:text-sm">90D</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>
      <CardContent>
        {/* Current Equity and Change */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
          <div className="text-2xl md:text-3xl font-bold">
            {currency} {formatCurrency(currentEquity, currency, false).replace(/[^0-9,.]/g, '')}
          </div>
          <div className={`text-xs md:text-sm font-medium px-2 py-1 rounded w-fit ${equityChange >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            Equity change {equityChangeSign}{equityChange.toFixed(2)}%
          </div>
          <div className="text-xs md:text-sm text-muted-foreground">
            {new Date(filteredData[filteredData.length - 1]?.snapshot_date || new Date()).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · 1 of {accountCount} accounts
          </div>
        </div>

        {/* Line Chart */}
        {chartData.length > 0 ? (
          <div className="w-full overflow-x-auto">
            <ResponsiveContainer width="100%" height={250} minWidth={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10 }}
                  stroke="#6b7280"
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 10 }}
                  stroke="#6b7280"
                  tickFormatter={(value) => `${(value / 1000).toFixed(1)}K`}
                  width={50}
                />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value, currency, false)}
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="Equity"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="Balance"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-[250px] flex items-center justify-center text-muted-foreground text-sm">
            No data available for the selected period
          </div>
        )}

        <div className="mt-4 text-xs md:text-sm text-muted-foreground">
          Daily totals use each account&apos;s last available snapshot. Equity change includes deposits and withdrawals.
        </div>
      </CardContent>
    </Card>
  );
}

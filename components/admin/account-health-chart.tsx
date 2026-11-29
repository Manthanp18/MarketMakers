'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface AccountHealthStats {
  total_accounts: number;
  connected_count: number;
  delayed_count: number;
  offline_count: number;
  pending_count: number;
}

interface AccountHealthChartProps {
  stats: AccountHealthStats;
}

export function AccountHealthChart({ stats }: AccountHealthChartProps) {
  const {
    total_accounts,
    connected_count,
    delayed_count,
    offline_count,
    pending_count,
  } = stats;

  // Calculate percentages for the circular chart
  const connectedPercentage = total_accounts > 0 ? (connected_count / total_accounts) * 100 : 0;
  const delayedPercentage = total_accounts > 0 ? (delayed_count / total_accounts) * 100 : 0;
  const offlinePercentage = total_accounts > 0 ? (offline_count / total_accounts) * 100 : 0;
  const pendingPercentage = total_accounts > 0 ? (pending_count / total_accounts) * 100 : 0;

  // SVG circle calculation
  const radius = 70;
  const circumference = 2 * Math.PI * radius;

  // Calculate stroke dashoffsets for each segment
  const connectedDash = (connectedPercentage / 100) * circumference;
  const delayedDash = (delayedPercentage / 100) * circumference;
  const offlineDash = (offlinePercentage / 100) * circumference;
  const pendingDash = (pendingPercentage / 100) * circumference;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg md:text-xl">Account health</CardTitle>
        <p className="text-xs md:text-sm text-muted-foreground">Terminal connection status</p>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col md:flex-row items-center gap-6 md:gap-8">
          {/* Circular Chart */}
          <div className="relative flex items-center justify-center flex-shrink-0">
            <svg width="180" height="180" className="transform -rotate-90 md:w-[200px] md:h-[200px]">
              {/* Background circle */}
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke="#e5e7eb"
                strokeWidth="20"
              />

              {/* Connected segment (green) */}
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke="#10b981"
                strokeWidth="20"
                strokeDasharray={`${connectedDash} ${circumference - connectedDash}`}
                strokeDashoffset="0"
                strokeLinecap="round"
              />

              {/* Delayed segment (yellow) */}
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke="#f59e0b"
                strokeWidth="20"
                strokeDasharray={`${delayedDash} ${circumference - delayedDash}`}
                strokeDashoffset={-connectedDash}
                strokeLinecap="round"
              />

              {/* Offline segment (gray) */}
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke="#6b7280"
                strokeWidth="20"
                strokeDasharray={`${offlineDash} ${circumference - offlineDash}`}
                strokeDashoffset={-(connectedDash + delayedDash)}
                strokeLinecap="round"
              />

              {/* Pending segment (blue) */}
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke="#3b82f6"
                strokeWidth="20"
                strokeDasharray={`${pendingDash} ${circumference - pendingDash}`}
                strokeDashoffset={-(connectedDash + delayedDash + offlineDash)}
                strokeLinecap="round"
              />
            </svg>

            {/* Center text */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-3xl md:text-4xl font-bold">{total_accounts}</div>
              <div className="text-xs md:text-sm text-muted-foreground">Accounts</div>
            </div>
          </div>

          {/* Legend */}
          <div className="flex flex-col gap-3 w-full md:w-auto">
            <div className="flex items-center justify-between gap-6 md:gap-8">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-green-500" />
                <span className="text-sm md:text-base">Connected</span>
              </div>
              <span className="text-sm md:text-base font-medium">{connected_count}</span>
            </div>

            <div className="flex items-center justify-between gap-6 md:gap-8">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-amber-500" />
                <span className="text-sm md:text-base">Delayed</span>
              </div>
              <span className="text-sm md:text-base font-medium">{delayed_count}</span>
            </div>

            <div className="flex items-center justify-between gap-6 md:gap-8">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-gray-500" />
                <span className="text-sm md:text-base">Offline</span>
              </div>
              <span className="text-sm md:text-base font-medium">{offline_count}</span>
            </div>

            <div className="flex items-center justify-between gap-6 md:gap-8">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-blue-500" />
                <span className="text-sm md:text-base">Pending</span>
              </div>
              <span className="text-sm md:text-base font-medium">{pending_count}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

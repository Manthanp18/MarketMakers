import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, TrendingUp, Wallet, Activity } from 'lucide-react';
import { formatCurrency } from '@/lib/format';

interface CurrencyData {
  currency: string;
  total_balance: number;
  total_equity: number;
  pnl_30_days: number;
  pnl_today: number;
  account_count: number;
}

interface CurrencySummaryCardsProps {
  data: CurrencyData;
}

export function CurrencySummaryCards({ data }: CurrencySummaryCardsProps) {
  const { currency, total_balance, total_equity, pnl_30_days, pnl_today } = data;

  return (
    <div className="space-y-3">
      <h2 className="text-base md:text-lg font-semibold">{currency}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {/* Total Balance */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs md:text-sm font-medium text-muted-foreground">
              Total balance
            </CardTitle>
            <Wallet className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-xl md:text-2xl font-bold">
              {formatCurrency(total_balance, currency, false)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Latest recorded snapshot balances
            </p>
          </CardContent>
        </Card>

        {/* Total Equity */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs md:text-sm font-medium text-muted-foreground">
              Total equity
            </CardTitle>
            <DollarSign className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-xl md:text-2xl font-bold">
              {formatCurrency(total_equity, currency, false)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Latest recorded snapshot balances
            </p>
          </CardContent>
        </Card>

        {/* Net Realized P/L (30 days) */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs md:text-sm font-medium text-muted-foreground">
              Net realized P/L
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className={`text-xl md:text-2xl font-bold ${pnl_30_days >= 0 ? 'text-profit' : 'text-loss'}`}>
              {pnl_30_days >= 0 ? '+' : ''}{formatCurrency(pnl_30_days, currency, false)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Recorded entries · Last 30 days
            </p>
          </CardContent>
        </Card>

        {/* Today's P&L */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs md:text-sm font-medium text-muted-foreground">
              Today&apos;s P&L
            </CardTitle>
            <Activity className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className={`text-xl md:text-2xl font-bold ${pnl_today >= 0 ? 'text-profit' : 'text-loss'}`}>
              {pnl_today >= 0 ? '+' : ''}{formatCurrency(pnl_today, currency, false)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Net realized · UTC
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

import Image from 'next/image';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TrendingUp, Mail } from 'lucide-react';
import { formatCurrency, formatPercent } from '@/lib/format';
import type { EA } from '@/types/database';

interface EACardProps {
  ea: EA;
}

export function EACard({ ea }: EACardProps) {
  const mailtoLink = `mailto:info@marketmakers.com?subject=Purchase ${ea.name}&body=I would like to purchase ${ea.name} for ${ea.price ? formatCurrency(ea.price) : 'TBD'}.`;

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow">
      {ea.image_url && (
        <div className="aspect-video bg-gradient-to-br from-navy/5 to-orange/5 flex items-center justify-center relative">
          <Image
            src={ea.image_url}
            alt={ea.name}
            fill
            className="object-cover"
          />
        </div>
      )}
      {!ea.image_url && (
        <div className="aspect-video bg-gradient-to-br from-navy/5 to-orange/5 flex items-center justify-center">
          <TrendingUp className="w-16 h-16 text-orange/40" />
        </div>
      )}
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-xl">{ea.name}</CardTitle>
          {ea.price && (
            <Badge variant="outline" className="text-orange border-orange">
              {formatCurrency(ea.price)}
            </Badge>
          )}
        </div>
        {ea.description && (
          <CardDescription>{ea.description}</CardDescription>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {(ea.manual_total_profit || ea.manual_win_rate || ea.manual_total_trades) && (
          <div className="grid grid-cols-3 gap-4 py-4 border-y">
            {ea.manual_total_profit && (
              <div>
                <p className="text-xs text-muted-foreground">Total Profit</p>
                <p className="text-sm font-semibold text-profit">
                  {formatCurrency(ea.manual_total_profit)}
                </p>
              </div>
            )}
            {ea.manual_win_rate && (
              <div>
                <p className="text-xs text-muted-foreground">Win Rate</p>
                <p className="text-sm font-semibold">
                  {formatPercent(ea.manual_win_rate / 100)}
                </p>
              </div>
            )}
            {ea.manual_total_trades && (
              <div>
                <p className="text-xs text-muted-foreground">Total Trades</p>
                <p className="text-sm font-semibold">
                  {ea.manual_total_trades.toLocaleString()}
                </p>
              </div>
            )}
          </div>
        )}
        <a href={mailtoLink}>
          <Button className="w-full bg-orange hover:bg-orange-600">
            <Mail className="mr-2 h-4 w-4" />
            Buy Now
          </Button>
        </a>
      </CardContent>
    </Card>
  );
}

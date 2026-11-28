// Formatting utilities for display

/**
 * Format a number as currency
 * @param value - The number to format
 * @param currency - Currency code (default: USD)
 * @param showSign - Whether to show + for positive numbers
 */
export function formatCurrency(
  value: number,
  currency: string = 'USD',
  showSign: boolean = false
): string {
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(value));

  if (value < 0) {
    return `−${formatted}`;
  }

  if (showSign && value > 0) {
    return `+${formatted}`;
  }

  return formatted;
}

/**
 * Format a number as a percentage
 * @param value - The number to format (0.1234 = 12.34%)
 * @param decimals - Number of decimal places
 */
export function formatPercent(value: number, decimals: number = 2): string {
  return new Intl.NumberFormat('en-US', {
    style: 'percent',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/**
 * Format a large number with K, M, B suffixes
 */
export function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    compactDisplay: 'short',
    maximumFractionDigits: 1,
  }).format(value);
}

/**
 * Format a date string
 */
export function formatDate(date: string | Date, format: 'short' | 'long' | 'relative' = 'short'): string {
  const d = typeof date === 'string' ? new Date(date) : date;

  if (format === 'relative') {
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - d.getTime()) / 1000);

    if (diffInSeconds < 60) return 'just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;

    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  if (format === 'long') {
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Format time only
 */
export function formatTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Calculate win rate from stats
 */
export function calculateWinRate(winningTrades: number, totalTrades: number): number {
  if (totalTrades === 0) return 0;
  return winningTrades / totalTrades;
}

/**
 * Calculate profit factor
 */
export function calculateProfitFactor(totalProfit: number, totalLoss: number): number {
  if (totalLoss === 0) return totalProfit > 0 ? Infinity : 0;
  return Math.abs(totalProfit / totalLoss);
}

/**
 * Get color class for P/L values
 */
export function getProfitColor(value: number): string {
  if (value > 0) return 'text-profit';
  if (value < 0) return 'text-loss';
  return 'text-muted-foreground';
}

/**
 * Get status color
 */
export function getStatusColor(status: string): string {
  switch (status) {
    case 'connected':
      return 'text-status-connected bg-status-connected/10 border-status-connected/20';
    case 'delayed':
      return 'text-status-delayed bg-status-delayed/10 border-status-delayed/20';
    case 'offline':
      return 'text-status-offline bg-status-offline/10 border-status-offline/20';
    case 'pending':
      return 'text-status-pending bg-status-pending/10 border-status-pending/20';
    default:
      return 'text-muted-foreground bg-muted border-border';
  }
}

/**
 * Format account number (hide middle digits)
 */
export function formatAccountNumber(accountNumber: number): string {
  const str = accountNumber.toString();
  if (str.length <= 4) return str;

  const first = str.slice(0, 2);
  const last = str.slice(-2);
  const middle = '*'.repeat(Math.min(str.length - 4, 6));

  return `${first}${middle}${last}`;
}

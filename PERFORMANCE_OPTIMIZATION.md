# Performance Optimization Guide

This document outlines potential performance bottlenecks and optimization strategies for the Market Makers application.

## Completed Improvements ✅

### 1. Loading States
- Added visual loading indicators (spinners) to all buttons and forms
- Users now see immediate feedback when performing actions
- Buttons are properly disabled during operations to prevent duplicate submissions

## Performance Analysis

### Potential Causes of Slowness

#### 1. Database Queries
**Issue**: Multiple RPC function calls on page load can be slow if:
- Database is in a distant region from your users
- Queries are not optimized with proper indexes
- Too many JOIN operations or complex aggregations

**Current Impact Areas**:
- Admin overview page: 4 RPC calls (`get_overview_by_currency`, `get_account_health_stats`, `get_equity_history`, `get_all_trading_accounts`)
- Client dashboard: 4 RPC calls (client-specific versions)
- Users page: 1 RPC call but includes JOIN with account_access

#### 2. Supabase Connection
**Issue**: Cold starts and network latency
- Initial connection to Supabase can be slow
- Region mismatch (if Supabase DB is in US and users are in Asia, etc.)

#### 3. Chart Rendering
**Issue**: Recharts library rendering large datasets
- Equity performance charts with 90 days of data
- Multiple charts on overview page

## Recommended Optimizations

### High Priority

#### 1. Database Indexes
Add indexes to frequently queried columns:

```sql
-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_deals_account_time
  ON deals(account_id, deal_time DESC);

CREATE INDEX IF NOT EXISTS idx_deals_time
  ON deals(deal_time DESC);

CREATE INDEX IF NOT EXISTS idx_account_access_user
  ON account_access(user_id);

CREATE INDEX IF NOT EXISTS idx_snapshots_account_time
  ON account_snapshots(account_id, snapshot_date DESC);

CREATE INDEX IF NOT EXISTS idx_profiles_username
  ON profiles(username);
```

#### 2. Implement Data Caching
Use Next.js built-in caching:

```typescript
// Add revalidation to server components
export const revalidate = 60; // Revalidate every 60 seconds

// Or use unstable_cache for specific queries
import { unstable_cache } from 'next/cache';

const getCachedOverview = unstable_cache(
  async (userId) => {
    const { data } = await supabase.rpc('get_overview_by_currency');
    return data;
  },
  ['overview-data'],
  { revalidate: 30 }
);
```

#### 3. Reduce Initial Data Load
**Option A**: Pagination
- Load only first 10 accounts on overview
- Add "Load More" button

**Option B**: Lazy Loading
- Load charts after initial page render
- Use React Suspense for progressive loading

```typescript
// Example: Lazy load charts
<Suspense fallback={<ChartSkeleton />}>
  <EquityPerformanceChart data={equityHistory} />
</Suspense>
```

### Medium Priority

#### 4. Optimize RPC Functions
Combine multiple queries into single functions:

```sql
-- Instead of calling 4 separate functions, create one that returns all data
CREATE OR REPLACE FUNCTION get_admin_overview_all(p_currency text)
RETURNS json AS $$
DECLARE
  result json;
BEGIN
  SELECT json_build_object(
    'currency_data', (SELECT row_to_json(r) FROM get_overview_by_currency() r WHERE currency = p_currency),
    'health_stats', (SELECT row_to_json(r) FROM get_account_health_stats() r),
    'equity_history', (SELECT array_agg(row_to_json(r)) FROM get_equity_history(p_currency, 90) r),
    'accounts', (SELECT array_agg(row_to_json(r)) FROM get_all_trading_accounts() r LIMIT 10)
  ) INTO result;

  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

#### 5. Enable Supabase Connection Pooling
Check your Supabase project settings:
- Enable connection pooling (Supabase Dashboard → Database → Connection Pooling)
- Use session mode for better performance

#### 6. Add Loading Skeletons
Improve perceived performance with skeleton screens:

```typescript
// Create skeleton component
export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        {[1,2,3,4].map(i => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="h-4 bg-gray-200 rounded w-24 mb-2 animate-pulse" />
              <div className="h-8 bg-gray-200 rounded w-32 animate-pulse" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

// Use in page
<Suspense fallback={<DashboardSkeleton />}>
  <DashboardContent />
</Suspense>
```

### Low Priority

#### 7. Optimize Chart Data
Reduce data points for charts:

```typescript
// Downsample data for 90-day view
const downsampleData = (data: any[], maxPoints: number = 30) => {
  if (data.length <= maxPoints) return data;
  const step = Math.ceil(data.length / maxPoints);
  return data.filter((_, index) => index % step === 0);
};
```

#### 8. Compress API Responses
Enable compression in Next.js config:

```javascript
// next.config.js
module.exports = {
  compress: true,
  // ... other config
};
```

## Monitoring Performance

### 1. Measure Database Query Time
Add timing logs to RPC calls:

```typescript
const startTime = Date.now();
const { data } = await supabase.rpc('get_overview_by_currency');
console.log(`Query took ${Date.now() - startTime}ms`);
```

### 2. Use Supabase Dashboard
- Check query performance in Supabase Dashboard → Database → Query Performance
- Identify slow queries
- Look for missing indexes

### 3. Next.js Analytics
Consider adding Vercel Analytics:
```bash
npm install @vercel/analytics
```

Then add to `app/layout.tsx`:
```typescript
import { Analytics } from '@vercel/analytics/react';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
```

## Quick Wins

If the app feels slow immediately after these changes, try these quick fixes first:

1. **Clear Supabase Connection Pool**: Restart your Supabase project
2. **Clear Next.js Cache**: Run `rm -rf .next` and rebuild
3. **Check Network**: Open browser DevTools → Network tab to see which requests are slow
4. **Verify Database Region**: Ensure Supabase database is in the same region as Vercel deployment

## Testing Performance

1. Use Chrome DevTools Lighthouse to audit performance
2. Check "Network" tab to identify slow requests
3. Use "Performance" tab to identify rendering bottlenecks

## Next Steps

Priority order for implementation:
1. ✅ Add loading states (COMPLETED)
2. Add database indexes (5 minutes)
3. Implement caching for overview data (15 minutes)
4. Add loading skeletons (30 minutes)
5. Optimize RPC functions to reduce round trips (1 hour)

By implementing these optimizations, you should see significant performance improvements, especially for users with slower internet connections or when accessing from different geographical regions.

// Database types matching Supabase schema
// Auto-generated types can be created with: npx supabase gen types typescript --local

export type UserRole = 'admin' | 'client';

export type AccountStatus = 'connected' | 'delayed' | 'offline' | 'pending';

export type DealType = 'BUY' | 'SELL' | 'BALANCE' | 'CREDIT' | 'CHARGE' | 'CORRECTION' | 'BONUS' | 'COMMISSION' | 'COMMISSION_DAILY' | 'COMMISSION_MONTHLY' | 'COMMISSION_AGENT_DAILY' | 'COMMISSION_AGENT_MONTHLY' | 'INTEREST' | 'BUY_CANCELED' | 'SELL_CANCELED' | 'DIVIDEND' | 'DIVIDEND_FRANKED' | 'TAX';

export type EntryType = 'IN' | 'OUT' | 'INOUT' | 'OUT_BY';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface ApiKey {
  id: string;
  key_hash: string;
  name: string;
  user_id: string | null;
  is_active: boolean;
  last_used_at: string | null;
  created_at: string;
  expires_at: string | null;
}

export interface MT5Account {
  id: string;
  user_id: string;
  account_number: number;
  account_name: string | null;
  broker: string | null;
  server: string | null;
  currency: string;
  leverage: number | null;
  status: AccountStatus;
  last_seen_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Deal {
  id: string;
  account_id: string;
  ticket: number;
  order_ticket: number | null;
  position_id: number | null;
  deal_type: DealType;
  entry_type: EntryType | null;
  symbol: string;
  volume: number;
  open_time: string | null;
  close_time: string | null;
  open_price: number | null;
  close_price: number | null;
  profit: number;
  commission: number;
  swap: number;
  stop_loss: number | null;
  take_profit: number | null;
  comment: string | null;
  magic_number: number | null;
  created_at: string;
}

export interface AccountSnapshot {
  id: string;
  account_id: string;
  balance: number;
  equity: number;
  margin: number | null;
  free_margin: number | null;
  margin_level: number | null;
  profit: number;
  snapshot_time: string;
  created_at: string;
}

export interface DailyAccountStats {
  id: string;
  account_id: string;
  date: string;
  starting_balance: number;
  ending_balance: number;
  starting_equity: number;
  ending_equity: number;
  total_profit: number;
  total_loss: number;
  net_profit: number;
  total_trades: number;
  winning_trades: number;
  losing_trades: number;
  total_commission: number;
  total_swap: number;
  max_drawdown: number | null;
  max_equity: number | null;
  min_equity: number | null;
  created_at: string;
  updated_at: string;
}

export interface EA {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  long_description: string | null;
  price: number | null;
  is_published: boolean;
  manual_total_profit: number | null;
  manual_win_rate: number | null;
  manual_total_trades: number | null;
  manual_backtest_data: Record<string, any> | null;
  image_url: string | null;
  backtest_file_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface EASetting {
  id: string;
  ea_id: string;
  account_id: string | null;
  settings: Record<string, any>;
  created_at: string;
  updated_at: string;
}

// Extended types with relations

export interface MT5AccountWithStats extends MT5Account {
  daily_stats?: DailyAccountStats[];
  latest_snapshot?: AccountSnapshot;
}

export interface DealWithAccount extends Deal {
  account?: MT5Account;
}

export interface DashboardAccountSummary {
  account: MT5Account;
  current_equity: number;
  current_balance: number;
  total_profit: number;
  total_trades: number;
  win_rate: number;
  status: AccountStatus;
}

// API Response types

export interface ApiResponse<T> {
  data?: T;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

// Ingestion API types (from MT5 EA)

export interface IngestAccountDataPayload {
  api_key: string;
  account_number: number;
  broker: string;
  server: string;
  currency: string;
  leverage: number;
  balance: number;
  equity: number;
  margin: number;
  free_margin: number;
  margin_level: number;
  profit: number;
  deals?: IngestDealPayload[];
}

export interface IngestDealPayload {
  ticket: number;
  order_ticket?: number;
  position_id?: number;
  deal_type: DealType;
  entry_type?: EntryType;
  symbol: string;
  volume: number;
  open_time?: string;
  close_time?: string;
  open_price?: number;
  close_price?: number;
  profit: number;
  commission?: number;
  swap?: number;
  stop_loss?: number;
  take_profit?: number;
  comment?: string;
  magic_number?: number;
}

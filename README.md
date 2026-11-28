# Market Makers Platform

A comprehensive web platform for algo-trading services, MT5 account management, and EA (Expert Advisor) sales.

## Overview

The platform consists of three parts:
1. **marketmakers.com** - Public website for EA store and services
2. **dashboard.marketmakers.com** - Client portal for viewing trading performance
3. **admin.marketmakers.com** - Admin panel for managing users, accounts, and products

## Tech Stack

- **Frontend & Backend**: Next.js 15 (App Router, TypeScript)
- **UI**: Tailwind CSS, shadcn/ui, Recharts
- **Database & Auth**: Supabase (PostgreSQL, Auth, Storage)
- **Hosting**: Vercel (app) + Supabase Pro (data)
- **Monitoring**: Telegram bot for alerts

## Getting Started

### Prerequisites

- Node.js 20+ (22+ recommended for full Supabase compatibility)
- npm or yarn
- A Supabase account

### 1. Clone and Install

```bash
git clone <repository-url>
cd Marketmakets
npm install
```

### 2. Set Up Supabase

Follow the instructions in `supabase/README.md`:
1. Create a new Supabase project
2. Run the SQL schema from `supabase/schema.sql`
3. Set up storage buckets for EA images and backtest files
4. Configure pg_cron jobs

### 3. Environment Variables

Create a `.env.local` file in the root directory:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Telegram Bot (optional, for alerts)
TELEGRAM_BOT_TOKEN=your-bot-token
TELEGRAM_CHAT_ID=your-chat-id
```

### 4. Run Development Server

```bash
npm run dev
```

The app will be available at:
- Main site: `http://localhost:3000`
- Dashboard: `http://localhost:3000/dashboard`
- Admin: `http://localhost:3000/admin`

> **Note**: In production, these will be separate subdomains handled by middleware.

### 5. Create Your First Admin User

1. Sign up at `/auth/signup`
2. Go to your Supabase dashboard → SQL Editor
3. Run:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'your-email@example.com';
```

## Project Structure

```
/
├── app/
│   ├── (site)/          # Public site (not implemented yet)
│   ├── admin/           # Admin panel
│   ├── dashboard/       # Client dashboard
│   ├── auth/            # Login/signup pages
│   ├── actions/         # Server actions
│   └── api/             # API routes (ingestion, etc.)
├── components/
│   └── ui/              # shadcn/ui components
├── lib/
│   ├── supabase/        # Supabase clients
│   ├── db-helpers.ts    # Database helper functions
│   └── format.ts        # Formatting utilities
├── types/
│   └── database.ts      # TypeScript types for database
└── supabase/
    ├── schema.sql       # Database schema
    └── README.md        # Supabase setup guide
```

## Features

### ✅ Completed

- [x] Next.js project with TypeScript
- [x] Tailwind CSS + shadcn/ui design system
- [x] Subdomain routing middleware
- [x] Comprehensive database schema
- [x] Supabase Auth with role-based access (admin/client)
- [x] Login/signup pages
- [x] Protected routes

### 🚧 In Progress

- [ ] Public site (EA store, contact page)
- [ ] Client dashboard (P&L, charts, trade history)
- [ ] Admin panel (user management, EA management)
- [ ] MT5 data ingestion API
- [ ] Background aggregation jobs
- [ ] Telegram bot alerts
- [ ] MQL5 Monitoring EA

## Architecture

### Subdomain Routing

The middleware handles subdomain-based routing:
- `marketmakers.com` → public site at `/`
- `dashboard.marketmakers.com` → client portal at `/dashboard`
- `admin.marketmakers.com` → admin panel at `/admin`

### Database Design

The schema is optimized for 1,000-5,000+ MT5 accounts:
- **Pre-aggregation**: Daily stats are pre-computed for fast dashboards
- **Partitioning-ready**: Large tables can be partitioned by date
- **Idempotent writes**: Duplicate data doesn't create duplicates
- **RLS policies**: Users only see their own data
- **Retention**: Old snapshots are auto-deleted after 30 days

### Data Flow

```
MT5 Terminal (Trading EA + Monitoring EA)
     ↓ HTTPS POST with API key
Ingestion API (/api/ingest)
     ↓ Validates & batches
Supabase PostgreSQL
     ↓ RLS policies
Dashboard / Admin views
```

## Design System

### Colors

- **Navy** (`#111B2E`): Primary text, headings
- **Orange** (`#FF6B2C`): Brand accent, buttons, focus
- **Profit Green** (`#16A34A`)
- **Loss Red** (`#DC2626`) - distinct from brand orange
- **Background** (`#F6F7F9`)
- **Card** (`#FFFFFF`)

### Typography

- **Headings**: Space Grotesk (geometric, matches logo)
- **Body**: Inter
- **Numbers**: Tabular figures for alignment

### Brand Patterns

- Stacked rounded bars motif (from logo)
- 12px border radius for cards
- Orange accent bar on key metrics
- Light mode first (dark mode later)

## Development

### Build

```bash
npm run build
```

### Lint

```bash
npm run lint
```

### Type Check

TypeScript is configured with strict mode. All database types are in `types/database.ts`.

## Deployment

### Vercel

1. Connect your repository to Vercel
2. Add environment variables from `.env.local`
3. Deploy

### Domain Setup

Add custom domains in Vercel:
- `marketmakers.com`
- `dashboard.marketmakers.com`
- `admin.marketmakers.com`

The middleware will automatically route based on the hostname.

## Security

- **RLS policies**: Users can only access their own data
- **API key authentication**: MT5 EAs use SHA-256 hashed keys
- **Role-based access**: Admin routes require `role = 'admin'`
- **Rate limiting**: Planned for ingestion API

## Scalability

Designed to handle:
- 1,000-5,000+ MT5 accounts
- Millions of trade records
- 3-17 req/sec ingestion rate
- Fast dashboard queries via pre-aggregation

## Contributing

This is a private project for Market Makers Incorporation.

## License

Proprietary - All rights reserved.

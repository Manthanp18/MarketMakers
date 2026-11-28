# MT5 Data Ingestion API

## Overview

The ingestion API accepts data from MT5 Expert Advisors and stores it in the database. It uses API key authentication and includes rate limiting.

## Endpoint

```
POST /api/ingest
```

## Authentication

Include your API key in the request body:

```json
{
  "api_key": "mm_your_api_key_here",
  ...
}
```

## Rate Limits

- **60 requests per minute** per API key
- Exceeding the limit returns HTTP 429

## Request Format

```json
{
  "api_key": "mm_your_api_key_here",
  "account_number": 12345678,
  "broker": "IC Markets",
  "server": "ICMarkets-Demo01",
  "currency": "USD",
  "leverage": 500,
  "balance": 10000.00,
  "equity": 10125.50,
  "margin": 250.00,
  "free_margin": 9875.50,
  "margin_level": 4050.20,
  "profit": 125.50,
  "deals": [
    {
      "ticket": 123456789,
      "order_ticket": 123456788,
      "position_id": 123456787,
      "deal_type": "BUY",
      "entry_type": "IN",
      "symbol": "EURUSD",
      "volume": 0.10,
      "open_time": "2024-01-15T10:30:00Z",
      "close_time": "2024-01-15T14:30:00Z",
      "open_price": 1.08500,
      "close_price": 1.08650,
      "profit": 15.00,
      "commission": -0.70,
      "swap": 0.00,
      "stop_loss": 1.08300,
      "take_profit": 1.08800,
      "comment": "TP",
      "magic_number": 12345
    }
  ]
}
```

## Required Fields

- `api_key` (string): Your API key
- `account_number` (integer): MT5 account number
- `broker` (string): Broker name
- `currency` (string): Account currency
- `balance` (number): Current balance
- `equity` (number): Current equity
- `profit` (number): Floating profit/loss

## Optional Fields

- `server` (string): MT5 server name
- `leverage` (integer): Account leverage
- `margin` (number): Used margin
- `free_margin` (number): Free margin
- `margin_level` (number): Margin level percentage
- `deals` (array): Array of deal objects (see below)

## Deal Object Fields

### Required
- `ticket` (integer): Deal ticket number
- `deal_type` (string): Type of deal (BUY, SELL, etc.)
- `symbol` (string): Trading symbol
- `volume` (number): Position volume in lots
- `profit` (number): Deal profit/loss

### Optional
- `order_ticket` (integer): Related order ticket
- `position_id` (integer): Position ID
- `entry_type` (string): Entry type (IN, OUT, INOUT, OUT_BY)
- `open_time` (datetime): Position open time (ISO 8601)
- `close_time` (datetime): Position close time (ISO 8601)
- `open_price` (number): Open price
- `close_price` (number): Close price
- `commission` (number): Commission charged
- `swap` (number): Swap charges
- `stop_loss` (number): Stop loss level
- `take_profit` (number): Take profit level
- `comment` (string): Deal comment
- `magic_number` (integer): EA magic number

## Response

### Success (200 OK)

```json
{
  "success": true,
  "account_id": "uuid-here",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### Errors

#### 400 Bad Request
```json
{
  "error": "Missing required fields"
}
```

#### 401 Unauthorized
```json
{
  "error": "Invalid API key"
}
```

#### 429 Too Many Requests
```json
{
  "error": "Rate limit exceeded"
}
```

#### 500 Internal Server Error
```json
{
  "error": "Internal server error",
  "details": "Error message here"
}
```

## Behavior

1. **API Key Validation**: The API key is hashed and checked against active keys in the database
2. **Account Matching**: Accounts are matched by `account_number` + `broker`
3. **Account Creation**: If no account exists, a new one is created automatically
4. **Status Update**: Account status is set to "connected" and `last_seen_at` is updated
5. **Snapshot Storage**: Every request creates a new account snapshot
6. **Deal Upsert**: Deals are upserted based on `(account_id, ticket)` to prevent duplicates
7. **Idempotent**: Resending the same deals won't create duplicates

## Best Practices

### From MT5 EA

1. **Send data every 5 minutes** for active accounts
2. **Include recent closed deals** (last 24 hours or since last sync)
3. **Don't send all historical deals** every time (only new/changed ones)
4. **Handle errors gracefully** (retry with exponential backoff)
5. **Log responses** for debugging

### Example MQL5 Code

```mql5
string api_key = "mm_your_api_key_here";
string url = "https://your-domain.com/api/ingest";

string json = "{"
    + "\"api_key\":\"" + api_key + "\","
    + "\"account_number\":" + IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN)) + ","
    + "\"broker\":\"" + AccountInfoString(ACCOUNT_COMPANY) + "\","
    + "\"server\":\"" + AccountInfoString(ACCOUNT_SERVER) + "\","
    + "\"currency\":\"" + AccountInfoString(ACCOUNT_CURRENCY) + "\","
    + "\"leverage\":" + IntegerToString(AccountInfoInteger(ACCOUNT_LEVERAGE)) + ","
    + "\"balance\":" + DoubleToString(AccountInfoDouble(ACCOUNT_BALANCE), 2) + ","
    + "\"equity\":" + DoubleToString(AccountInfoDouble(ACCOUNT_EQUITY), 2) + ","
    + "\"margin\":" + DoubleToString(AccountInfoDouble(ACCOUNT_MARGIN), 2) + ","
    + "\"free_margin\":" + DoubleToString(AccountInfoDouble(ACCOUNT_MARGIN_FREE), 2) + ","
    + "\"margin_level\":" + DoubleToString(AccountInfoDouble(ACCOUNT_MARGIN_LEVEL), 2) + ","
    + "\"profit\":" + DoubleToString(AccountInfoDouble(ACCOUNT_PROFIT), 2)
    + "}";

char post[];
char result[];
string headers = "Content-Type: application/json\r\n";

StringToCharArray(json, post, 0, StringLen(json));

int res = WebRequest("POST", url, headers, 5000, post, result, headers);

if(res == 200) {
    Print("Data sent successfully");
} else {
    Print("Error sending data: ", res);
}
```

## Security

- API keys are stored as SHA-256 hashes
- Use HTTPS only (enforced in production)
- Rate limiting per API key
- Service role key stored securely in environment variables
- Never log or expose plaintext API keys

## Generating API Keys

API keys can only be generated by admins through:
1. Admin panel UI (coming soon)
2. Direct POST to `/api/admin/api-keys` with admin credentials

The plaintext key is shown **only once** when created.

# Market Makers Monitor EA - Installation Guide

## Overview

The Market Makers Monitor EA is a data collection Expert Advisor that runs on client MT5 terminals and sends account data to the Market Makers platform.

## Important Notes

- **This is a MONITORING EA only** - it does not place trades
- It runs on ONE CHART per MT5 terminal (any symbol, any timeframe)
- It sends data every 5 minutes by default
- **NO MT5 PASSWORDS** are ever transmitted or stored

## Prerequisites

1. MetaTrader 5 terminal
2. API key from Market Makers admin panel
3. Internet connection
4. WebRequest permissions configured

## Installation Steps

### 1. Download the EA

Download `MarketMakersMonitor.mq5` to your computer.

### 2. Copy to MT5

1. Open MetaTrader 5
2. Click **File** → **Open Data Folder**
3. Navigate to **MQL5** → **Experts**
4. Copy `MarketMakersMonitor.mq5` into this folder

### 3. Compile the EA

1. In MT5, open **MetaEditor** (F4 or Tools → MetaQuotes Language Editor)
2. In the Navigator, find **Experts** → **MarketMakersMonitor.mq5**
3. Double-click to open it
4. Click **Compile** (F7) or the Compile button
5. Check for any errors in the Toolbox (should compile successfully)
6. Close MetaEditor

### 4. Enable WebRequest for the API URL

1. In MT5, go to **Tools** → **Options**
2. Click the **Expert Advisors** tab
3. Check **Allow WebRequest for listed URL**
4. Click **Add** and enter your API domain:
   ```
   https://your-domain.vercel.app
   ```
5. Click **OK** to save

### 5. Get Your API Key

1. Contact your account manager or admin
2. They will generate an API key for you from the admin panel
3. The API key will look like: `mm_abc123...` (keep it safe!)

### 6. Attach the EA to a Chart

1. In MT5, open any chart (symbol and timeframe don't matter)
2. In the Navigator panel, find **Expert Advisors** → **MarketMakersMonitor**
3. Drag and drop it onto the chart
4. A settings window will appear

### 7. Configure the EA

Enter these settings:

- **API_KEY**: Your API key from the admin (required)
- **API_URL**: `https://your-domain.vercel.app/api/ingest`
- **UPDATE_INTERVAL**: `300` (5 minutes)
- **MAX_DEALS_PER_REQUEST**: `50`
- **ENABLE_LOGGING**: `true` (for debugging)

Click **OK**.

### 8. Enable AutoTrading

1. Click the **AutoTrading** button in the toolbar (or press Ctrl+E)
2. The button should turn green
3. The EA icon on the chart should have a smiling face ☺

## Verification

### Check the Experts Tab

1. Open the **Toolbox** window (Ctrl+T)
2. Go to the **Experts** tab
3. You should see messages like:
   ```
   Market Makers Monitor EA initialized
   API URL: https://your-domain.vercel.app/api/ingest
   Update interval: 300 seconds
   Account: 12345678
   Broker: Your Broker Name
   Sending data to API...
   Data sent successfully
   ```

### Check the Journal Tab

If you see errors like:
```
WebRequest error. Make sure the URL is added to allowed URLs
```

Go back to Step 4 and ensure the WebRequest URL is correctly added.

### Check Your Dashboard

1. Log in to your client dashboard at `https://dashboard.marketmakers.com`
2. Wait 5-10 minutes
3. Your MT5 account should appear in the list with status "Connected"
4. You should see your equity, balance, and recent trades

## Troubleshooting

### "API_KEY is not set" Error

- Make sure you entered the API key in the EA settings
- Remove any spaces before/after the key
- The key should start with `mm_`

### "Failed to send data. HTTP code: -1"

- WebRequest URL is not configured (see Step 4)
- Check that you added the correct domain
- Restart MT5 after adding the URL

### "Failed to send data. HTTP code: 401"

- Invalid API key
- Contact your admin to verify the key is active
- Make sure you copied the entire key

### "Failed to send data. HTTP code: 429"

- Rate limit exceeded (too many requests)
- This is normal if you're testing frequently
- Wait 1 minute and try again

### No Data Appearing in Dashboard

- Check the Experts tab for successful "Data sent successfully" messages
- Verify your API key is correct
- Contact support if the issue persists

## Best Practices

### For Live Accounts

1. **One EA per terminal** - attach to any chart
2. **Keep MT5 running** - the EA only sends data when MT5 is open
3. **Stable internet** - ensure reliable connection
4. **Don't modify settings** unless instructed
5. **Keep the chart window** - don't close the chart with the EA

### For VPS Deployment

1. Install MT5 on the VPS
2. Follow the same installation steps
3. Keep the VPS running 24/7
4. Ensure the VPS has internet access

## Security

- **API keys are hashed** before storage
- **No passwords** are transmitted
- **HTTPS only** - all communication is encrypted
- **Read-only access** - the EA cannot place trades
- **Rate limited** - maximum 60 requests per minute

## Uninstalling

1. Remove the EA from the chart (right-click chart → Expert Advisors → Remove)
2. Delete the EA file from the Experts folder
3. Optionally, remove the WebRequest URL from settings

## Support

For issues or questions:
- Email: support@marketmakers.com
- Include your account number and error messages from the Experts tab

## Version History

- **1.00** (Initial Release)
  - Basic account monitoring
  - Deal history collection
  - 5-minute update interval
  - WebRequest-based communication

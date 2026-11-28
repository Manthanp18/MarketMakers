//+------------------------------------------------------------------+
//|                                       MarketMakersMonitor.mq5    |
//|                        Market Makers Incorporation               |
//|                        Monitoring EA for Data Collection         |
//+------------------------------------------------------------------+
#property copyright "Market Makers Incorporation"
#property link      "https://marketmakers.com"
#property version   "1.00"
#property description "Monitors MT5 account and sends data to Market Makers platform"

//--- Input parameters
input string API_KEY = "";              // API Key (get from admin panel)
input string API_URL = "https://your-domain.vercel.app/api/ingest";  // API endpoint
input int UPDATE_INTERVAL = 300;       // Update interval in seconds (default: 5 minutes)
input int MAX_DEALS_PER_REQUEST = 50;  // Maximum deals to send per request
input bool ENABLE_LOGGING = true;      // Enable detailed logging

//--- Global variables
datetime g_lastUpdate = 0;
datetime g_lastDealTime = 0;

//+------------------------------------------------------------------+
//| Expert initialization function                                   |
//+------------------------------------------------------------------+
int OnInit()
  {
   if(API_KEY == "")
     {
      Print("ERROR: API_KEY is not set. Please configure the EA with your API key.");
      return(INIT_PARAMETERS_INCORRECT);
     }

   if(API_URL == "")
     {
      Print("ERROR: API_URL is not set.");
      return(INIT_PARAMETERS_INCORRECT);
     }

   // Check if WebRequest is allowed for this URL
   string host = ExtractHost(API_URL);
   if(host == "")
     {
      Print("ERROR: Invalid API_URL format");
      return(INIT_PARAMETERS_INCORRECT);
     }

   Print("Market Makers Monitor EA initialized");
   Print("API URL: ", API_URL);
   Print("Update interval: ", UPDATE_INTERVAL, " seconds");
   Print("Account: ", AccountInfoInteger(ACCOUNT_LOGIN));
   Print("Broker: ", AccountInfoString(ACCOUNT_COMPANY));

   // Send initial data
   SendAccountData();

   return(INIT_SUCCEEDED);
  }

//+------------------------------------------------------------------+
//| Expert tick function                                              |
//+------------------------------------------------------------------+
void OnTick()
  {
   // Check if it's time to update
   datetime currentTime = TimeCurrent();

   if(currentTime - g_lastUpdate >= UPDATE_INTERVAL)
     {
      SendAccountData();
      g_lastUpdate = currentTime;
     }
  }

//+------------------------------------------------------------------+
//| Timer function (alternative to OnTick for non-trading accounts)  |
//+------------------------------------------------------------------+
void OnTimer()
  {
   SendAccountData();
  }

//+------------------------------------------------------------------+
//| Send account data to API                                         |
//+------------------------------------------------------------------+
void SendAccountData()
  {
   // Build JSON payload
   string json = BuildJSONPayload();

   if(ENABLE_LOGGING)
     {
      Print("Sending data to API...");
      Print("Payload size: ", StringLen(json), " bytes");
     }

   // Send HTTP request
   char post[];
   char result[];
   string headers = "Content-Type: application/json\r\n";

   StringToCharArray(json, post, 0, StringLen(json));

   int timeout = 10000; // 10 seconds
   int res = WebRequest("POST", API_URL, headers, timeout, post, result, headers);

   if(res == 200)
     {
      string response = CharArrayToString(result);
      if(ENABLE_LOGGING)
        {
         Print("Data sent successfully");
         Print("Response: ", response);
        }
     }
   else
     {
      Print("ERROR: Failed to send data. HTTP code: ", res);
      Print("Response: ", CharArrayToString(result));

      if(res == -1)
        {
         Print("WebRequest error. Make sure the URL is added to allowed URLs in Tools > Options > Expert Advisors");
         Print("Add this URL: ", ExtractHost(API_URL));
        }
     }
  }

//+------------------------------------------------------------------+
//| Build JSON payload with account data and recent deals            |
//+------------------------------------------------------------------+
string BuildJSONPayload()
  {
   string json = "{";

   // API Key
   json += "\"api_key\":\"" + API_KEY + "\",";

   // Account information
   json += "\"account_number\":" + IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN)) + ",";
   json += "\"broker\":\"" + EscapeJSON(AccountInfoString(ACCOUNT_COMPANY)) + "\",";
   json += "\"server\":\"" + EscapeJSON(AccountInfoString(ACCOUNT_SERVER)) + "\",";
   json += "\"currency\":\"" + AccountInfoString(ACCOUNT_CURRENCY) + "\",";
   json += "\"leverage\":" + IntegerToString(AccountInfoInteger(ACCOUNT_LEVERAGE)) + ",";

   // Account metrics
   json += "\"balance\":" + DoubleToString(AccountInfoDouble(ACCOUNT_BALANCE), 2) + ",";
   json += "\"equity\":" + DoubleToString(AccountInfoDouble(ACCOUNT_EQUITY), 2) + ",";
   json += "\"margin\":" + DoubleToString(AccountInfoDouble(ACCOUNT_MARGIN), 2) + ",";
   json += "\"free_margin\":" + DoubleToString(AccountInfoDouble(ACCOUNT_MARGIN_FREE), 2) + ",";
   json += "\"margin_level\":" + DoubleToString(AccountInfoDouble(ACCOUNT_MARGIN_LEVEL), 2) + ",";
   json += "\"profit\":" + DoubleToString(AccountInfoDouble(ACCOUNT_PROFIT), 2) + ",";

   // Recent deals
   json += "\"deals\":[";
   json += GetRecentDeals();
   json += "]";

   json += "}";

   return json;
  }

//+------------------------------------------------------------------+
//| Get recent closed deals                                          |
//+------------------------------------------------------------------+
string GetRecentDeals()
  {
   string dealsJSON = "";
   int dealsCount = 0;

   // Select deals history
   datetime fromTime = g_lastDealTime > 0 ? g_lastDealTime : TimeCurrent() - 86400; // Last 24h if first run
   datetime toTime = TimeCurrent();

   if(!HistorySelect(fromTime, toTime))
     {
      if(ENABLE_LOGGING)
         Print("No history deals found");
      return "";
     }

   int totalDeals = HistoryDealsTotal();

   for(int i = 0; i < totalDeals && dealsCount < MAX_DEALS_PER_REQUEST; i++)
     {
      ulong ticket = HistoryDealGetTicket(i);

      if(ticket > 0)
        {
         ENUM_DEAL_ENTRY entry = (ENUM_DEAL_ENTRY)HistoryDealGetInteger(ticket, DEAL_ENTRY);
         ENUM_DEAL_TYPE dealType = (ENUM_DEAL_TYPE)HistoryDealGetInteger(ticket, DEAL_TYPE);

         // Skip balance operations, we only want trades
         if(dealType != DEAL_TYPE_BUY && dealType != DEAL_TYPE_SELL)
            continue;

         if(dealsCount > 0)
            dealsJSON += ",";

         dealsJSON += "{";
         dealsJSON += "\"ticket\":" + IntegerToString(ticket) + ",";
         dealsJSON += "\"order_ticket\":" + IntegerToString(HistoryDealGetInteger(ticket, DEAL_ORDER)) + ",";
         dealsJSON += "\"position_id\":" + IntegerToString(HistoryDealGetInteger(ticket, DEAL_POSITION_ID)) + ",";
         dealsJSON += "\"deal_type\":\"" + EnumToString(dealType) + "\",";
         dealsJSON += "\"entry_type\":\"" + EnumToString(entry) + "\",";
         dealsJSON += "\"symbol\":\"" + HistoryDealGetString(ticket, DEAL_SYMBOL) + "\",";
         dealsJSON += "\"volume\":" + DoubleToString(HistoryDealGetDouble(ticket, DEAL_VOLUME), 2) + ",";
         dealsJSON += "\"open_price\":" + DoubleToString(HistoryDealGetDouble(ticket, DEAL_PRICE), 5) + ",";
         dealsJSON += "\"close_time\":\"" + TimeToString(HistoryDealGetInteger(ticket, DEAL_TIME), TIME_DATE|TIME_SECONDS) + "Z\",";
         dealsJSON += "\"profit\":" + DoubleToString(HistoryDealGetDouble(ticket, DEAL_PROFIT), 2) + ",";
         dealsJSON += "\"commission\":" + DoubleToString(HistoryDealGetDouble(ticket, DEAL_COMMISSION), 2) + ",";
         dealsJSON += "\"swap\":" + DoubleToString(HistoryDealGetDouble(ticket, DEAL_SWAP), 2) + ",";
         dealsJSON += "\"comment\":\"" + EscapeJSON(HistoryDealGetString(ticket, DEAL_COMMENT)) + "\",";
         dealsJSON += "\"magic_number\":" + IntegerToString(HistoryDealGetInteger(ticket, DEAL_MAGIC));
         dealsJSON += "}";

         dealsCount++;

         // Update last deal time
         datetime dealTime = (datetime)HistoryDealGetInteger(ticket, DEAL_TIME);
         if(dealTime > g_lastDealTime)
            g_lastDealTime = dealTime;
        }
     }

   if(ENABLE_LOGGING && dealsCount > 0)
      Print("Found ", dealsCount, " new deals");

   return dealsJSON;
  }

//+------------------------------------------------------------------+
//| Escape special characters in JSON strings                        |
//+------------------------------------------------------------------+
string EscapeJSON(string str)
  {
   string result = str;
   StringReplace(result, "\\", "\\\\");
   StringReplace(result, "\"", "\\\"");
   StringReplace(result, "\n", "\\n");
   StringReplace(result, "\r", "\\r");
   StringReplace(result, "\t", "\\t");
   return result;
  }

//+------------------------------------------------------------------+
//| Extract host from URL                                            |
//+------------------------------------------------------------------+
string ExtractHost(string url)
  {
   int start = StringFind(url, "://");
   if(start < 0)
      return "";

   start += 3; // Skip "://"

   int end = StringFind(url, "/", start);
   if(end < 0)
      end = StringLen(url);

   return StringSubstr(url, start, end - start);
  }

//+------------------------------------------------------------------+
//| Expert deinitialization function                                  |
//+------------------------------------------------------------------+
void OnDeinit(const int reason)
  {
   Print("Market Makers Monitor EA stopped. Reason: ", reason);
  }
//+------------------------------------------------------------------+

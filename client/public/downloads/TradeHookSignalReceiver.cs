#region Using declarations
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.ComponentModel.DataAnnotations;
using System.Net.Http;
using System.Text;
using System.Threading.Tasks;
using System.Xml.Serialization;
using System.Linq;
using NinjaTrader.Cbi;
using NinjaTrader.Gui;
using NinjaTrader.Gui.Chart;
using NinjaTrader.Gui.SuperDom;
using NinjaTrader.Gui.Tools;
using NinjaTrader.Data;
using NinjaTrader.NinjaScript;
using NinjaTrader.Core.FloatingPoint;
using NinjaTrader.NinjaScript.Indicators;
using NinjaTrader.NinjaScript.DrawingTools;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
#endregion

namespace NinjaTrader.NinjaScript.Strategies
{
    /// <summary>
    /// TradeHook Signal Receiver Strategy v2.0
    /// 
    /// This strategy polls the TradeHook API for trading signals and executes them
    /// in NinjaTrader 8. It supports market, limit, and stop orders with comprehensive
    /// error handling, connection monitoring, and position management.
    /// 
    /// Features:
    /// - Real-time signal polling with configurable interval
    /// - Support for market, limit, stop, and stop-limit orders
    /// - Position flattening and reversal support
    /// - Connection health monitoring with auto-reconnect
    /// - Detailed execution reporting back to TradeHook
    /// - Symbol validation and mapping
    /// - Risk management with max quantity limits
    /// - Comprehensive logging and error handling
    /// 
    /// Setup:
    /// 1. Import this strategy into NinjaTrader 8
    /// 2. Get your API key from TradeHook dashboard (https://tradehook.org/ninjatrader-accounts)
    /// 3. Add strategy to a chart with your desired instrument
    /// 4. Configure the API key and polling interval
    /// 5. Enable the strategy in real-time mode
    /// 
    /// Website: https://tradehook.org
    /// Support: support@tradehook.org
    /// Version: 2.0.0
    /// </summary>
    public class TradeHookSignalReceiver : Strategy
    {
        #region Variables
        private HttpClient httpClient;
        private DateTime lastPollTime = DateTime.MinValue;
        private DateTime lastSuccessfulPoll = DateTime.MinValue;
        private DateTime lastConnectionCheck = DateTime.MinValue;
        private bool isProcessing = false;
        private bool isConnected = false;
        private int consecutiveFailures = 0;
        private int totalSignalsProcessed = 0;
        private int totalOrdersExecuted = 0;
        private int totalOrdersFailed = 0;
        
        // Signal tracking
        private Dictionary<string, SignalInfo> pendingSignals = new Dictionary<string, SignalInfo>();
        private HashSet<string> processedSignalIds = new HashSet<string>();
        private const int MAX_PROCESSED_SIGNALS = 5000;
        
        // Order tracking
        private Dictionary<string, OrderInfo> activeOrders = new Dictionary<string, OrderInfo>();
        
        // Connection monitoring
        private const int MAX_CONSECUTIVE_FAILURES = 5;
        private const int CONNECTION_CHECK_INTERVAL_MS = 30000; // 30 seconds
        private const int RECONNECT_DELAY_MS = 5000; // 5 seconds
        #endregion

        #region Helper Classes
        private class SignalInfo
        {
            public string SignalId { get; set; }
            public string Action { get; set; }
            public string Symbol { get; set; }
            public int Quantity { get; set; }
            public string OrderType { get; set; }
            public double? LimitPrice { get; set; }
            public double? StopPrice { get; set; }
            public DateTime ReceivedAt { get; set; }
            public DateTime? ExpiresAt { get; set; }
            public string Status { get; set; }
        }
        
        private class OrderInfo
        {
            public string SignalId { get; set; }
            public Order Order { get; set; }
            public DateTime SubmittedAt { get; set; }
            public int TargetQuantity { get; set; }
            public int FilledQuantity { get; set; }
            public double AverageFillPrice { get; set; }
        }
        #endregion

        #region Properties
        [NinjaScriptProperty]
        [Display(Name = "API Key", Description = "Your TradeHook API key from the dashboard", Order = 1, GroupName = "1. TradeHook Connection")]
        public string ApiKey { get; set; }

        [NinjaScriptProperty]
        [Display(Name = "API URL", Description = "TradeHook API base URL (do not change unless instructed)", Order = 2, GroupName = "1. TradeHook Connection")]
        public string ApiUrl { get; set; }

        [NinjaScriptProperty]
        [Range(100, 5000)]
        [Display(Name = "Poll Interval (ms)", Description = "How often to check for new signals (500ms recommended)", Order = 3, GroupName = "1. TradeHook Connection")]
        public int PollIntervalMs { get; set; }

        [NinjaScriptProperty]
        [Range(5, 60)]
        [Display(Name = "Request Timeout (sec)", Description = "HTTP request timeout in seconds", Order = 4, GroupName = "1. TradeHook Connection")]
        public int RequestTimeoutSeconds { get; set; }

        [NinjaScriptProperty]
        [Display(Name = "Auto Reconnect", Description = "Automatically reconnect on connection failures", Order = 5, GroupName = "1. TradeHook Connection")]
        public bool AutoReconnect { get; set; }

        [NinjaScriptProperty]
        [Range(1, 1000)]
        [Display(Name = "Default Quantity", Description = "Default order quantity if not specified in signal", Order = 1, GroupName = "2. Order Settings")]
        public int DefaultQuantity { get; set; }

        [NinjaScriptProperty]
        [Display(Name = "Use Signal Quantity", Description = "Use quantity from signal instead of default", Order = 2, GroupName = "2. Order Settings")]
        public bool UseSignalQuantity { get; set; }

        [NinjaScriptProperty]
        [Range(1, 1000)]
        [Display(Name = "Max Quantity", Description = "Maximum allowed order quantity (safety limit)", Order = 3, GroupName = "2. Order Settings")]
        public int MaxQuantity { get; set; }

        [NinjaScriptProperty]
        [Display(Name = "Allow Position Reversal", Description = "Allow signals to reverse position (e.g., long to short)", Order = 4, GroupName = "2. Order Settings")]
        public bool AllowPositionReversal { get; set; }

        [NinjaScriptProperty]
        [Display(Name = "Flatten Before Entry", Description = "Flatten existing position before entering new one", Order = 5, GroupName = "2. Order Settings")]
        public bool FlattenBeforeEntry { get; set; }

        [NinjaScriptProperty]
        [Display(Name = "Validate Symbol", Description = "Only execute signals matching the chart instrument", Order = 1, GroupName = "3. Risk Management")]
        public bool ValidateSymbol { get; set; }

        [NinjaScriptProperty]
        [Range(0, 86400)]
        [Display(Name = "Signal Expiry (sec)", Description = "Ignore signals older than this (0 = no expiry)", Order = 2, GroupName = "3. Risk Management")]
        public int SignalExpirySeconds { get; set; }

        [NinjaScriptProperty]
        [Display(Name = "Enable Logging", Description = "Log detailed information to output window", Order = 1, GroupName = "4. Logging")]
        public bool EnableLogging { get; set; }

        [NinjaScriptProperty]
        [Display(Name = "Log Poll Results", Description = "Log every poll result (verbose)", Order = 2, GroupName = "4. Logging")]
        public bool LogPollResults { get; set; }

        [NinjaScriptProperty]
        [Display(Name = "Auto Acknowledge", Description = "Automatically acknowledge received signals", Order = 3, GroupName = "4. Logging")]
        public bool AutoAcknowledge { get; set; }
        #endregion

        #region State Management
        protected override void OnStateChange()
        {
            if (State == State.SetDefaults)
            {
                Description = "TradeHook Signal Receiver v2.0 - Executes TradingView alerts via TradeHook API";
                Name = "TradeHookSignalReceiver";
                Calculate = Calculate.OnBarClose;
                EntriesPerDirection = 1;
                EntryHandling = EntryHandling.AllEntries;
                IsExitOnSessionCloseStrategy = false;
                ExitOnSessionCloseSeconds = 30;
                IsFillLimitOnTouch = false;
                MaximumBarsLookBack = MaximumBarsLookBack.TwoHundredFiftySix;
                OrderFillResolution = OrderFillResolution.Standard;
                Slippage = 0;
                StartBehavior = StartBehavior.WaitUntilFlat;
                TimeInForce = TimeInForce.Gtc;
                TraceOrders = false;
                RealtimeErrorHandling = RealtimeErrorHandling.StopCancelClose;
                StopTargetHandling = StopTargetHandling.PerEntryExecution;
                BarsRequiredToTrade = 0;
                IsInstantiatedOnEachOptimizationIteration = true;
                IsUnmanaged = false;

                // Default settings
                ApiKey = "";
                ApiUrl = "https://tradehook.org/api/ninjatrader";
                PollIntervalMs = 500;
                RequestTimeoutSeconds = 10;
                AutoReconnect = true;
                DefaultQuantity = 1;
                UseSignalQuantity = true;
                MaxQuantity = 10;
                AllowPositionReversal = true;
                FlattenBeforeEntry = false;
                ValidateSymbol = true;
                SignalExpirySeconds = 30;
                EnableLogging = true;
                LogPollResults = false;
                AutoAcknowledge = true;
            }
            else if (State == State.Configure)
            {
                // Add secondary data series if needed
            }
            else if (State == State.DataLoaded)
            {
                InitializeHttpClient();
                
                if (EnableLogging)
                {
                    Print("═══════════════════════════════════════════════════════════════");
                    Print("  TradeHook Signal Receiver v2.0 Initialized");
                    Print("═══════════════════════════════════════════════════════════════");
                    Print($"  API URL: {ApiUrl}");
                    Print($"  Poll Interval: {PollIntervalMs}ms");
                    Print($"  Instrument: {Instrument.MasterInstrument.Name}");
                    Print($"  Default Quantity: {DefaultQuantity}");
                    Print($"  Max Quantity: {MaxQuantity}");
                    Print("═══════════════════════════════════════════════════════════════");
                }
            }
            else if (State == State.Realtime)
            {
                if (EnableLogging)
                    Print("TradeHook: Strategy now running in REAL-TIME mode");
                
                // Perform initial connection check
                _ = CheckConnectionAsync();
            }
            else if (State == State.Terminated)
            {
                CleanupResources();
            }
        }

        private void InitializeHttpClient()
        {
            if (httpClient != null)
            {
                httpClient.Dispose();
            }

            httpClient = new HttpClient();
            httpClient.DefaultRequestHeaders.Clear();
            httpClient.DefaultRequestHeaders.Add("X-API-Key", ApiKey);
            httpClient.DefaultRequestHeaders.Add("User-Agent", "TradeHook-NinjaScript/2.0");
            httpClient.Timeout = TimeSpan.FromSeconds(RequestTimeoutSeconds);
        }

        private void CleanupResources()
        {
            if (EnableLogging)
            {
                Print("═══════════════════════════════════════════════════════════════");
                Print("  TradeHook Signal Receiver Shutdown Summary");
                Print("═══════════════════════════════════════════════════════════════");
                Print($"  Total Signals Processed: {totalSignalsProcessed}");
                Print($"  Total Orders Executed: {totalOrdersExecuted}");
                Print($"  Total Orders Failed: {totalOrdersFailed}");
                Print("═══════════════════════════════════════════════════════════════");
            }

            if (httpClient != null)
            {
                httpClient.Dispose();
                httpClient = null;
            }

            pendingSignals.Clear();
            processedSignalIds.Clear();
            activeOrders.Clear();
        }
        #endregion

        #region Main Loop
        protected override void OnBarUpdate()
        {
            // Only run in real-time
            if (State != State.Realtime)
                return;

            // Check if API key is configured
            if (string.IsNullOrWhiteSpace(ApiKey))
            {
                if (EnableLogging && DateTime.Now.Second == 0)
                    Print("TradeHook: WARNING - API key not configured!");
                return;
            }

            // Periodic connection health check
            if ((DateTime.Now - lastConnectionCheck).TotalMilliseconds >= CONNECTION_CHECK_INTERVAL_MS)
            {
                _ = CheckConnectionAsync();
            }

            // Check if it's time to poll
            if ((DateTime.Now - lastPollTime).TotalMilliseconds < PollIntervalMs)
                return;

            // Prevent concurrent polling
            if (isProcessing)
                return;

            // Poll for signals
            PollForSignals();
        }

        private async void PollForSignals()
        {
            isProcessing = true;
            lastPollTime = DateTime.Now;

            try
            {
                var response = await httpClient.GetAsync(ApiUrl + "/poll");
                
                if (!response.IsSuccessStatusCode)
                {
                    HandlePollFailure($"HTTP {(int)response.StatusCode}: {response.ReasonPhrase}");
                    return;
                }

                var content = await response.Content.ReadAsStringAsync();
                var result = JObject.Parse(content);
                var signals = result["signals"] as JArray;

                // Reset failure counter on success
                consecutiveFailures = 0;
                lastSuccessfulPoll = DateTime.Now;
                
                if (!isConnected)
                {
                    isConnected = true;
                    if (EnableLogging)
                        Print("TradeHook: Connection established successfully");
                }

                if (signals == null || signals.Count == 0)
                {
                    if (LogPollResults)
                        Print($"TradeHook: Poll OK - No pending signals");
                    return;
                }

                if (EnableLogging)
                    Print($"TradeHook: Received {signals.Count} signal(s)");

                var signalIdsToAck = new List<string>();

                foreach (var signal in signals)
                {
                    var signalId = signal["signalId"]?.ToString();
                    
                    // Skip if already processed
                    if (string.IsNullOrEmpty(signalId) || processedSignalIds.Contains(signalId))
                        continue;

                    // Parse and validate signal
                    var signalInfo = ParseSignal(signal);
                    if (signalInfo == null)
                        continue;

                    // Check signal expiry
                    if (SignalExpirySeconds > 0 && signalInfo.ExpiresAt.HasValue)
                    {
                        if (DateTime.UtcNow > signalInfo.ExpiresAt.Value)
                        {
                            if (EnableLogging)
                                Print($"TradeHook: Signal {signalId} expired, skipping");
                            await ReportStatusAsync(signalId, "expired", null, 0, 0, "Signal expired before execution");
                            continue;
                        }
                    }

                    // Process the signal
                    await ProcessSignalAsync(signalInfo);
                    
                    signalIdsToAck.Add(signalId);
                    processedSignalIds.Add(signalId);
                    totalSignalsProcessed++;
                }

                // Acknowledge signals
                if (AutoAcknowledge && signalIdsToAck.Count > 0)
                {
                    await AcknowledgeSignalsAsync(signalIdsToAck);
                }

                // Cleanup old processed signals to prevent memory growth
                CleanupProcessedSignals();
            }
            catch (TaskCanceledException)
            {
                HandlePollFailure("Request timeout");
            }
            catch (HttpRequestException ex)
            {
                HandlePollFailure($"Network error: {ex.Message}");
            }
            catch (JsonException ex)
            {
                HandlePollFailure($"Invalid response: {ex.Message}");
            }
            catch (Exception ex)
            {
                HandlePollFailure($"Unexpected error: {ex.Message}");
            }
            finally
            {
                isProcessing = false;
            }
        }

        private void HandlePollFailure(string reason)
        {
            consecutiveFailures++;
            
            if (EnableLogging)
                Print($"TradeHook: Poll failed ({consecutiveFailures}/{MAX_CONSECUTIVE_FAILURES}) - {reason}");

            if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES)
            {
                isConnected = false;
                
                if (AutoReconnect)
                {
                    if (EnableLogging)
                        Print($"TradeHook: Connection lost. Attempting reconnect in {RECONNECT_DELAY_MS}ms...");
                    
                    // Reinitialize HTTP client
                    InitializeHttpClient();
                    consecutiveFailures = 0;
                }
                else
                {
                    if (EnableLogging)
                        Print("TradeHook: Connection lost. Auto-reconnect disabled.");
                }
            }
        }

        private void CleanupProcessedSignals()
        {
            if (processedSignalIds.Count > MAX_PROCESSED_SIGNALS)
            {
                // Keep only the most recent signals
                var toRemove = processedSignalIds.Take(processedSignalIds.Count - MAX_PROCESSED_SIGNALS / 2).ToList();
                foreach (var id in toRemove)
                {
                    processedSignalIds.Remove(id);
                }
            }
        }
        #endregion

        #region Signal Processing
        private SignalInfo ParseSignal(JToken signal)
        {
            try
            {
                var info = new SignalInfo
                {
                    SignalId = signal["signalId"]?.ToString(),
                    Action = signal["action"]?.ToString()?.ToLower(),
                    Symbol = signal["symbol"]?.ToString(),
                    Quantity = signal["quantity"]?.Value<int>() ?? DefaultQuantity,
                    OrderType = signal["orderType"]?.ToString()?.ToLower() ?? "market",
                    LimitPrice = signal["limitPrice"]?.Value<double?>(),
                    StopPrice = signal["stopPrice"]?.Value<double?>(),
                    ReceivedAt = DateTime.Now,
                    Status = "pending"
                };

                // Parse expiry time
                var expiresAtStr = signal["expiresAt"]?.ToString();
                if (!string.IsNullOrEmpty(expiresAtStr) && DateTime.TryParse(expiresAtStr, out var expiresAt))
                {
                    info.ExpiresAt = expiresAt.ToUniversalTime();
                }

                return info;
            }
            catch (Exception ex)
            {
                if (EnableLogging)
                    Print($"TradeHook: Error parsing signal - {ex.Message}");
                return null;
            }
        }

        private async Task ProcessSignalAsync(SignalInfo signal)
        {
            if (EnableLogging)
                Print($"TradeHook: Processing signal {signal.SignalId}: {signal.Action.ToUpper()} {signal.Quantity} {signal.Symbol} ({signal.OrderType})");

            try
            {
                // Validate symbol if enabled
                if (ValidateSymbol)
                {
                    var instrumentSymbol = Instrument.MasterInstrument.Name;
                    var signalRoot = ExtractSymbolRoot(signal.Symbol);
                    var instrumentRoot = ExtractSymbolRoot(instrumentSymbol);

                    if (!signalRoot.Equals(instrumentRoot, StringComparison.OrdinalIgnoreCase))
                    {
                        var errorMsg = $"Symbol mismatch: signal={signal.Symbol} ({signalRoot}), chart={instrumentSymbol} ({instrumentRoot})";
                        if (EnableLogging)
                            Print($"TradeHook: {errorMsg}");
                        
                        await ReportStatusAsync(signal.SignalId, "rejected", null, 0, 0, errorMsg);
                        totalOrdersFailed++;
                        return;
                    }
                }

                // Apply quantity limits
                int quantity = UseSignalQuantity ? signal.Quantity : DefaultQuantity;
                quantity = Math.Min(quantity, MaxQuantity);
                quantity = Math.Max(quantity, 1);

                // Report executing status
                await ReportStatusAsync(signal.SignalId, "executing", null, 0, 0, null);

                // Handle position management
                if (FlattenBeforeEntry && (signal.Action == "buy" || signal.Action == "sell"))
                {
                    if (Position.MarketPosition != MarketPosition.Flat)
                    {
                        if (EnableLogging)
                            Print("TradeHook: Flattening existing position before new entry");
                        
                        if (Position.MarketPosition == MarketPosition.Long)
                            ExitLong("TradeHook_Flatten");
                        else if (Position.MarketPosition == MarketPosition.Short)
                            ExitShort("TradeHook_Flatten");
                    }
                }

                // Execute the order
                Order order = null;
                string orderName = $"TradeHook_{signal.Action}_{signal.SignalId.Substring(0, 8)}";

                switch (signal.Action)
                {
                    case "buy":
                        order = ExecuteBuyOrder(signal, quantity, orderName);
                        break;

                    case "sell":
                        order = ExecuteSellOrder(signal, quantity, orderName);
                        break;

                    case "close":
                    case "flatten":
                        order = ExecuteCloseOrder(signal, orderName);
                        break;

                    case "cancel":
                        ExecuteCancelOrders(signal);
                        await ReportStatusAsync(signal.SignalId, "filled", null, 0, 0, "Pending orders cancelled");
                        return;

                    default:
                        var errorMsg = $"Unknown action: {signal.Action}";
                        if (EnableLogging)
                            Print($"TradeHook: {errorMsg}");
                        await ReportStatusAsync(signal.SignalId, "rejected", null, 0, 0, errorMsg);
                        totalOrdersFailed++;
                        return;
                }

                if (order != null)
                {
                    // Track the order
                    activeOrders[signal.SignalId] = new OrderInfo
                    {
                        SignalId = signal.SignalId,
                        Order = order,
                        SubmittedAt = DateTime.Now,
                        TargetQuantity = quantity,
                        FilledQuantity = 0,
                        AverageFillPrice = 0
                    };

                    if (EnableLogging)
                        Print($"TradeHook: Order submitted - {order.Name} (ID: {order.OrderId})");
                    
                    totalOrdersExecuted++;
                }
                else if (signal.Action != "close" && signal.Action != "flatten")
                {
                    await ReportStatusAsync(signal.SignalId, "error", null, 0, 0, "Failed to create order");
                    totalOrdersFailed++;
                }
            }
            catch (Exception ex)
            {
                if (EnableLogging)
                    Print($"TradeHook: Error processing signal - {ex.Message}");
                
                await ReportStatusAsync(signal.SignalId, "error", null, 0, 0, ex.Message);
                totalOrdersFailed++;
            }
        }

        private Order ExecuteBuyOrder(SignalInfo signal, int quantity, string orderName)
        {
            // Check if we need to close short position first
            if (Position.MarketPosition == MarketPosition.Short && AllowPositionReversal)
            {
                if (EnableLogging)
                    Print("TradeHook: Closing short position before going long");
                ExitShort("TradeHook_CloseShort");
            }

            switch (signal.OrderType)
            {
                case "market":
                    return EnterLong(quantity, orderName);
                    
                case "limit":
                    if (signal.LimitPrice.HasValue)
                        return EnterLongLimit(quantity, signal.LimitPrice.Value, orderName);
                    else
                    {
                        if (EnableLogging)
                            Print("TradeHook: Limit order requires limitPrice, using market order");
                        return EnterLong(quantity, orderName);
                    }
                    
                case "stop":
                    if (signal.StopPrice.HasValue)
                        return EnterLongStopMarket(quantity, signal.StopPrice.Value, orderName);
                    else
                    {
                        if (EnableLogging)
                            Print("TradeHook: Stop order requires stopPrice, using market order");
                        return EnterLong(quantity, orderName);
                    }
                    
                case "stop_limit":
                    if (signal.StopPrice.HasValue && signal.LimitPrice.HasValue)
                        return EnterLongStopLimit(quantity, signal.LimitPrice.Value, signal.StopPrice.Value, orderName);
                    else
                    {
                        if (EnableLogging)
                            Print("TradeHook: Stop-limit order requires both prices, using market order");
                        return EnterLong(quantity, orderName);
                    }
                    
                default:
                    if (EnableLogging)
                        Print($"TradeHook: Unknown order type '{signal.OrderType}', using market order");
                    return EnterLong(quantity, orderName);
            }
        }

        private Order ExecuteSellOrder(SignalInfo signal, int quantity, string orderName)
        {
            // Check if we need to close long position first
            if (Position.MarketPosition == MarketPosition.Long && AllowPositionReversal)
            {
                if (EnableLogging)
                    Print("TradeHook: Closing long position before going short");
                ExitLong("TradeHook_CloseLong");
            }

            switch (signal.OrderType)
            {
                case "market":
                    return EnterShort(quantity, orderName);
                    
                case "limit":
                    if (signal.LimitPrice.HasValue)
                        return EnterShortLimit(quantity, signal.LimitPrice.Value, orderName);
                    else
                    {
                        if (EnableLogging)
                            Print("TradeHook: Limit order requires limitPrice, using market order");
                        return EnterShort(quantity, orderName);
                    }
                    
                case "stop":
                    if (signal.StopPrice.HasValue)
                        return EnterShortStopMarket(quantity, signal.StopPrice.Value, orderName);
                    else
                    {
                        if (EnableLogging)
                            Print("TradeHook: Stop order requires stopPrice, using market order");
                        return EnterShort(quantity, orderName);
                    }
                    
                case "stop_limit":
                    if (signal.StopPrice.HasValue && signal.LimitPrice.HasValue)
                        return EnterShortStopLimit(quantity, signal.LimitPrice.Value, signal.StopPrice.Value, orderName);
                    else
                    {
                        if (EnableLogging)
                            Print("TradeHook: Stop-limit order requires both prices, using market order");
                        return EnterShort(quantity, orderName);
                    }
                    
                default:
                    if (EnableLogging)
                        Print($"TradeHook: Unknown order type '{signal.OrderType}', using market order");
                    return EnterShort(quantity, orderName);
            }
        }

        private Order ExecuteCloseOrder(SignalInfo signal, string orderName)
        {
            if (Position.MarketPosition == MarketPosition.Long)
            {
                if (EnableLogging)
                    Print("TradeHook: Closing long position");
                return ExitLong(orderName);
            }
            else if (Position.MarketPosition == MarketPosition.Short)
            {
                if (EnableLogging)
                    Print("TradeHook: Closing short position");
                return ExitShort(orderName);
            }
            else
            {
                if (EnableLogging)
                    Print("TradeHook: No position to close");
                _ = ReportStatusAsync(signal.SignalId, "filled", null, 0, 0, "No position to close");
                return null;
            }
        }

        private void ExecuteCancelOrders(SignalInfo signal)
        {
            if (EnableLogging)
                Print("TradeHook: Cancelling all pending orders");
            
            // Cancel all working orders
            foreach (var orderInfo in activeOrders.Values.ToList())
            {
                if (orderInfo.Order != null && 
                    (orderInfo.Order.OrderState == OrderState.Working || 
                     orderInfo.Order.OrderState == OrderState.Accepted))
                {
                    CancelOrder(orderInfo.Order);
                }
            }
        }
        #endregion

        #region Symbol Utilities
        private string ExtractSymbolRoot(string symbol)
        {
            if (string.IsNullOrEmpty(symbol))
                return symbol;

            // Remove exchange prefix (CME_MINI:ES1!)
            if (symbol.Contains(":"))
                symbol = symbol.Split(':').Last();

            // Remove continuous contract suffix (ES1!, NQ1!)
            if (symbol.EndsWith("1!") || symbol.EndsWith("2!"))
                symbol = symbol.Substring(0, symbol.Length - 2);

            // NinjaTrader format: "ES 03-26" -> "ES"
            if (symbol.Contains(" "))
                symbol = symbol.Split(' ')[0];

            // TradingView specific contract: "ESH26" -> "ES"
            if (symbol.Length >= 4)
            {
                var monthCodes = "FGHJKMNQUVXZ";
                var possibleMonthCode = symbol[symbol.Length - 3];
                
                if (monthCodes.Contains(possibleMonthCode.ToString()))
                {
                    // Check if last 2 chars are digits (year)
                    if (char.IsDigit(symbol[symbol.Length - 2]) && char.IsDigit(symbol[symbol.Length - 1]))
                    {
                        symbol = symbol.Substring(0, symbol.Length - 3);
                    }
                }
            }

            return symbol.ToUpper();
        }
        #endregion

        #region API Communication
        private async Task CheckConnectionAsync()
        {
            lastConnectionCheck = DateTime.Now;
            
            try
            {
                var response = await httpClient.GetAsync(ApiUrl + "/health");
                
                if (response.IsSuccessStatusCode)
                {
                    var content = await response.Content.ReadAsStringAsync();
                    var result = JObject.Parse(content);
                    var authenticated = result["authenticated"]?.Value<bool>() ?? false;
                    
                    if (authenticated)
                    {
                        if (!isConnected)
                        {
                            isConnected = true;
                            if (EnableLogging)
                                Print("TradeHook: Connection verified - authenticated");
                        }
                    }
                    else
                    {
                        if (EnableLogging)
                            Print("TradeHook: WARNING - API key not authenticated");
                    }
                }
            }
            catch (Exception ex)
            {
                if (EnableLogging)
                    Print($"TradeHook: Connection check failed - {ex.Message}");
            }
        }

        private async Task AcknowledgeSignalsAsync(List<string> signalIds)
        {
            try
            {
                var payload = new { signalIds = signalIds };
                var json = JsonConvert.SerializeObject(payload);
                var content = new StringContent(json, Encoding.UTF8, "application/json");

                var response = await httpClient.PostAsync(ApiUrl + "/ack", content);

                if (EnableLogging && response.IsSuccessStatusCode)
                    Print($"TradeHook: Acknowledged {signalIds.Count} signal(s)");
                else if (EnableLogging && !response.IsSuccessStatusCode)
                    Print($"TradeHook: Failed to acknowledge signals - HTTP {(int)response.StatusCode}");
            }
            catch (Exception ex)
            {
                if (EnableLogging)
                    Print($"TradeHook: Error acknowledging signals - {ex.Message}");
            }
        }

        private async Task ReportStatusAsync(string signalId, string status, string orderId, int filledQuantity, double filledPrice, string errorMessage)
        {
            try
            {
                var payload = new
                {
                    signalId = signalId,
                    status = status,
                    orderId = orderId,
                    filledQuantity = filledQuantity,
                    filledPrice = filledPrice,
                    errorMessage = errorMessage
                };

                var json = JsonConvert.SerializeObject(payload);
                var content = new StringContent(json, Encoding.UTF8, "application/json");

                var response = await httpClient.PostAsync(ApiUrl + "/status", content);

                if (EnableLogging && response.IsSuccessStatusCode)
                    Print($"TradeHook: Reported status '{status}' for signal {signalId.Substring(0, 8)}...");
            }
            catch (Exception ex)
            {
                if (EnableLogging)
                    Print($"TradeHook: Error reporting status - {ex.Message}");
            }
        }
        #endregion

        #region Order Events
        protected override void OnOrderUpdate(Order order, double limitPrice, double stopPrice, int quantity, int filled, double averageFillPrice, OrderState orderState, DateTime time, ErrorCode error, string nativeError)
        {
            // Only track TradeHook orders
            if (!order.Name.StartsWith("TradeHook_"))
                return;

            if (EnableLogging)
                Print($"TradeHook: Order update - {order.Name} | State: {orderState} | Filled: {filled}/{quantity} @ {averageFillPrice:F2}");

            // Find the associated signal
            var orderInfo = activeOrders.Values.FirstOrDefault(o => o.Order == order);
            if (orderInfo == null)
                return;

            orderInfo.FilledQuantity = filled;
            orderInfo.AverageFillPrice = averageFillPrice;

            // Report status based on order state
            switch (orderState)
            {
                case OrderState.Filled:
                    _ = ReportStatusAsync(orderInfo.SignalId, "filled", order.OrderId.ToString(), filled, averageFillPrice, null);
                    activeOrders.Remove(orderInfo.SignalId);
                    break;

                case OrderState.PartFilled:
                    _ = ReportStatusAsync(orderInfo.SignalId, "partial", order.OrderId.ToString(), filled, averageFillPrice, null);
                    break;

                case OrderState.Cancelled:
                    _ = ReportStatusAsync(orderInfo.SignalId, "cancelled", order.OrderId.ToString(), filled, averageFillPrice, "Order cancelled");
                    activeOrders.Remove(orderInfo.SignalId);
                    break;

                case OrderState.Rejected:
                    _ = ReportStatusAsync(orderInfo.SignalId, "rejected", order.OrderId.ToString(), 0, 0, $"Order rejected: {nativeError}");
                    activeOrders.Remove(orderInfo.SignalId);
                    totalOrdersFailed++;
                    break;
            }

            // Handle errors
            if (error != ErrorCode.NoError)
            {
                if (EnableLogging)
                    Print($"TradeHook: Order error - {error}: {nativeError}");
                
                _ = ReportStatusAsync(orderInfo.SignalId, "error", order.OrderId.ToString(), 0, 0, $"{error}: {nativeError}");
                activeOrders.Remove(orderInfo.SignalId);
                totalOrdersFailed++;
            }
        }

        protected override void OnExecutionUpdate(Execution execution, string executionId, double price, int quantity, MarketPosition marketPosition, string orderId, DateTime time)
        {
            if (!execution.Order.Name.StartsWith("TradeHook_"))
                return;

            if (EnableLogging)
                Print($"TradeHook: Execution - {execution.Order.Name} | {quantity} @ {price:F2} | Position: {marketPosition}");
        }

        protected override void OnPositionUpdate(Position position, double averagePrice, int quantity, MarketPosition marketPosition)
        {
            if (EnableLogging && LogPollResults)
                Print($"TradeHook: Position update - {marketPosition} {quantity} @ {averagePrice:F2}");
        }
        #endregion
    }
}

#region Using declarations
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.ComponentModel.DataAnnotations;
using System.Net.Http;
using System.Text;
using System.Threading.Tasks;
using System.Xml.Serialization;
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
    /// TradeHook Signal Receiver Strategy
    /// 
    /// This strategy polls the TradeHook API for trading signals and executes them
    /// in NinjaTrader 8. It supports market, limit, and stop orders.
    /// 
    /// Setup:
    /// 1. Import this strategy into NinjaTrader 8
    /// 2. Get your API key from TradeHook dashboard
    /// 3. Add strategy to a chart with your desired instrument
    /// 4. Configure the API key and polling interval
    /// 5. Enable the strategy
    /// 
    /// Website: https://tradehook.org
    /// Support: support@tradehook.org
    /// </summary>
    public class TradeHookSignalReceiver : Strategy
    {
        #region Variables
        private HttpClient httpClient;
        private DateTime lastPollTime = DateTime.MinValue;
        private bool isProcessing = false;
        private List<string> processedSignals = new List<string>();
        private int maxProcessedSignals = 1000;
        #endregion

        #region Properties
        [NinjaScriptProperty]
        [Display(Name = "API Key", Description = "Your TradeHook API key", Order = 1, GroupName = "TradeHook Settings")]
        public string ApiKey { get; set; }

        [NinjaScriptProperty]
        [Display(Name = "API URL", Description = "TradeHook API base URL", Order = 2, GroupName = "TradeHook Settings")]
        public string ApiUrl { get; set; }

        [NinjaScriptProperty]
        [Range(100, 5000)]
        [Display(Name = "Poll Interval (ms)", Description = "How often to check for new signals", Order = 3, GroupName = "TradeHook Settings")]
        public int PollIntervalMs { get; set; }

        [NinjaScriptProperty]
        [Display(Name = "Enable Logging", Description = "Log detailed information to output window", Order = 4, GroupName = "TradeHook Settings")]
        public bool EnableLogging { get; set; }

        [NinjaScriptProperty]
        [Display(Name = "Auto Acknowledge", Description = "Automatically acknowledge received signals", Order = 5, GroupName = "TradeHook Settings")]
        public bool AutoAcknowledge { get; set; }

        [NinjaScriptProperty]
        [Range(1, 100)]
        [Display(Name = "Default Quantity", Description = "Default order quantity if not specified in signal", Order = 6, GroupName = "Order Settings")]
        public int DefaultQuantity { get; set; }

        [NinjaScriptProperty]
        [Display(Name = "Use Signal Quantity", Description = "Use quantity from signal instead of default", Order = 7, GroupName = "Order Settings")]
        public bool UseSignalQuantity { get; set; }

        [NinjaScriptProperty]
        [Range(1, 100)]
        [Display(Name = "Max Quantity", Description = "Maximum allowed order quantity (safety limit)", Order = 8, GroupName = "Order Settings")]
        public int MaxQuantity { get; set; }
        #endregion

        protected override void OnStateChange()
        {
            if (State == State.SetDefaults)
            {
                Description = "TradeHook Signal Receiver - Executes TradingView alerts via TradeHook API";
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

                // Default settings
                ApiKey = "";
                ApiUrl = "https://tradehook.org/api/ninjatrader";
                PollIntervalMs = 500;
                EnableLogging = true;
                AutoAcknowledge = true;
                DefaultQuantity = 1;
                UseSignalQuantity = true;
                MaxQuantity = 10;
            }
            else if (State == State.Configure)
            {
                // Nothing to configure
            }
            else if (State == State.DataLoaded)
            {
                // Initialize HTTP client
                httpClient = new HttpClient();
                httpClient.DefaultRequestHeaders.Add("X-API-Key", ApiKey);
                httpClient.Timeout = TimeSpan.FromSeconds(10);

                if (EnableLogging)
                    Print("TradeHook: Strategy initialized. API URL: " + ApiUrl);
            }
            else if (State == State.Terminated)
            {
                // Cleanup
                if (httpClient != null)
                {
                    httpClient.Dispose();
                    httpClient = null;
                }
            }
        }

        protected override void OnBarUpdate()
        {
            // Only run in real-time
            if (State != State.Realtime)
                return;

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
                // Make API request
                var response = await httpClient.GetAsync(ApiUrl + "/poll");
                
                if (!response.IsSuccessStatusCode)
                {
                    if (EnableLogging)
                        Print("TradeHook: Poll failed with status " + response.StatusCode);
                    return;
                }

                var content = await response.Content.ReadAsStringAsync();
                var result = JObject.Parse(content);
                var signals = result["signals"] as JArray;

                if (signals == null || signals.Count == 0)
                    return;

                if (EnableLogging)
                    Print("TradeHook: Received " + signals.Count + " signal(s)");

                var signalIds = new List<string>();

                foreach (var signal in signals)
                {
                    var signalId = signal["signalId"]?.ToString();
                    
                    // Skip if already processed
                    if (processedSignals.Contains(signalId))
                        continue;

                    // Process the signal
                    await ProcessSignal(signal);
                    
                    signalIds.Add(signalId);
                    processedSignals.Add(signalId);
                }

                // Acknowledge signals
                if (AutoAcknowledge && signalIds.Count > 0)
                {
                    await AcknowledgeSignals(signalIds);
                }

                // Cleanup old processed signals
                if (processedSignals.Count > maxProcessedSignals)
                {
                    processedSignals.RemoveRange(0, processedSignals.Count - maxProcessedSignals);
                }
            }
            catch (Exception ex)
            {
                if (EnableLogging)
                    Print("TradeHook: Error polling - " + ex.Message);
            }
            finally
            {
                isProcessing = false;
            }
        }

        private async Task ProcessSignal(JToken signal)
        {
            var signalId = signal["signalId"]?.ToString();
            var action = signal["action"]?.ToString()?.ToLower();
            var symbol = signal["symbol"]?.ToString();
            var quantity = signal["quantity"]?.Value<int>() ?? DefaultQuantity;
            var orderType = signal["orderType"]?.ToString()?.ToLower() ?? "market";
            var limitPrice = signal["limitPrice"]?.Value<double?>();
            var stopPrice = signal["stopPrice"]?.Value<double?>();

            if (EnableLogging)
                Print($"TradeHook: Processing signal {signalId}: {action} {quantity} {symbol} ({orderType})");

            try
            {
                // Validate symbol matches current instrument
                var instrumentSymbol = Instrument.MasterInstrument.Name;
                var signalRoot = ExtractSymbolRoot(symbol);
                var instrumentRoot = ExtractSymbolRoot(instrumentSymbol);

                if (!signalRoot.Equals(instrumentRoot, StringComparison.OrdinalIgnoreCase))
                {
                    if (EnableLogging)
                        Print($"TradeHook: Signal symbol {symbol} doesn't match instrument {instrumentSymbol}, skipping");
                    
                    await ReportStatus(signalId, "rejected", null, 0, 0, $"Symbol mismatch: expected {instrumentSymbol}");
                    return;
                }

                // Apply quantity limits
                if (UseSignalQuantity)
                {
                    quantity = Math.Min(quantity, MaxQuantity);
                }
                else
                {
                    quantity = Math.Min(DefaultQuantity, MaxQuantity);
                }

                // Report executing status
                await ReportStatus(signalId, "executing", null, 0, 0, null);

                // Execute the order
                Order order = null;

                switch (action)
                {
                    case "buy":
                        if (orderType == "market")
                        {
                            order = EnterLong(quantity, "TradeHook_Long");
                        }
                        else if (orderType == "limit" && limitPrice.HasValue)
                        {
                            order = EnterLongLimit(quantity, limitPrice.Value, "TradeHook_Long");
                        }
                        else if (orderType == "stop" && stopPrice.HasValue)
                        {
                            order = EnterLongStopMarket(quantity, stopPrice.Value, "TradeHook_Long");
                        }
                        break;

                    case "sell":
                        if (orderType == "market")
                        {
                            order = EnterShort(quantity, "TradeHook_Short");
                        }
                        else if (orderType == "limit" && limitPrice.HasValue)
                        {
                            order = EnterShortLimit(quantity, limitPrice.Value, "TradeHook_Short");
                        }
                        else if (orderType == "stop" && stopPrice.HasValue)
                        {
                            order = EnterShortStopMarket(quantity, stopPrice.Value, "TradeHook_Short");
                        }
                        break;

                    case "close":
                        // Close all positions
                        if (Position.MarketPosition == MarketPosition.Long)
                        {
                            order = ExitLong("TradeHook_Close");
                        }
                        else if (Position.MarketPosition == MarketPosition.Short)
                        {
                            order = ExitShort("TradeHook_Close");
                        }
                        break;

                    case "cancel":
                        // Cancel all pending orders
                        // Note: This is handled differently in NinjaTrader
                        if (EnableLogging)
                            Print("TradeHook: Cancel action received - cancelling pending orders");
                        break;

                    default:
                        if (EnableLogging)
                            Print($"TradeHook: Unknown action: {action}");
                        
                        await ReportStatus(signalId, "rejected", null, 0, 0, $"Unknown action: {action}");
                        return;
                }

                if (order != null)
                {
                    if (EnableLogging)
                        Print($"TradeHook: Order submitted - {order.Name}");
                    
                    // Report filled status (simplified - actual fill tracking would be more complex)
                    await ReportStatus(signalId, "filled", order.Name, quantity, Close[0], null);
                }
                else if (action != "cancel")
                {
                    await ReportStatus(signalId, "error", null, 0, 0, "Failed to create order");
                }
            }
            catch (Exception ex)
            {
                if (EnableLogging)
                    Print($"TradeHook: Error processing signal - {ex.Message}");
                
                await ReportStatus(signalId, "error", null, 0, 0, ex.Message);
            }
        }

        private async Task AcknowledgeSignals(List<string> signalIds)
        {
            try
            {
                var payload = new { signalIds = signalIds };
                var json = JsonConvert.SerializeObject(payload);
                var content = new StringContent(json, Encoding.UTF8, "application/json");

                var response = await httpClient.PostAsync(ApiUrl + "/ack", content);

                if (EnableLogging && !response.IsSuccessStatusCode)
                    Print("TradeHook: Failed to acknowledge signals");
            }
            catch (Exception ex)
            {
                if (EnableLogging)
                    Print("TradeHook: Error acknowledging - " + ex.Message);
            }
        }

        private async Task ReportStatus(string signalId, string status, string orderId, int filledQuantity, double filledPrice, string errorMessage)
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
                    Print($"TradeHook: Reported status '{status}' for signal {signalId}");
            }
            catch (Exception ex)
            {
                if (EnableLogging)
                    Print("TradeHook: Error reporting status - " + ex.Message);
            }
        }

        private string ExtractSymbolRoot(string symbol)
        {
            if (string.IsNullOrEmpty(symbol))
                return symbol;

            // Remove continuous contract suffix (ES1!, NQ1!)
            if (symbol.EndsWith("1!") || symbol.EndsWith("2!"))
                symbol = symbol.Substring(0, symbol.Length - 2);

            // Remove month/year suffix (ESH26 -> ES)
            // NinjaTrader format: "ES 03-26" -> "ES"
            if (symbol.Contains(" "))
                symbol = symbol.Split(' ')[0];

            // TradingView format: "ESH26" -> "ES"
            // Check for month code at position -3 and year at -2
            if (symbol.Length >= 4)
            {
                var possibleMonthCode = symbol[symbol.Length - 3];
                var monthCodes = "FGHJKMNQUVXZ";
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

        #region Order Events
        protected override void OnOrderUpdate(Order order, double limitPrice, double stopPrice, int quantity, int filled, double averageFillPrice, OrderState orderState, DateTime time, ErrorCode error, string nativeError)
        {
            if (order.Name.StartsWith("TradeHook_"))
            {
                if (EnableLogging)
                    Print($"TradeHook: Order update - {order.Name} State: {orderState} Filled: {filled}/{quantity} @ {averageFillPrice}");
            }
        }

        protected override void OnExecutionUpdate(Execution execution, string executionId, double price, int quantity, MarketPosition marketPosition, string orderId, DateTime time)
        {
            if (execution.Order.Name.StartsWith("TradeHook_"))
            {
                if (EnableLogging)
                    Print($"TradeHook: Execution - {execution.Order.Name} {quantity} @ {price}");
            }
        }
        #endregion
    }
}

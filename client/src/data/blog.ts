// Blog article data structure and content

export interface BlogArticle {
  slug: string;
  title: string;
  description: string;
  keywords: string;
  category: 'pine-script' | 'backtesting' | 'ninjascript' | 'automation' | 'risk-management';
  author: string;
  publishedAt: string;
  updatedAt?: string;
  readingTime: number; // minutes
  featured: boolean;
  image?: string;
  content: string; // Markdown content
}

export const BLOG_CATEGORIES = {
  'pine-script': {
    name: 'Pine Script',
    description: 'Tutorials and guides for TradingView Pine Script development',
    color: 'emerald'
  },
  'backtesting': {
    name: 'Backtesting',
    description: 'Strategy testing, optimization, and validation techniques',
    color: 'blue'
  },
  'ninjascript': {
    name: 'NinjaScript',
    description: 'NinjaTrader strategy development and automation',
    color: 'orange'
  },
  'automation': {
    name: 'Trading Automation',
    description: 'Webhook integration and automated trade execution',
    color: 'purple'
  },
  'risk-management': {
    name: 'Risk Management',
    description: 'Position sizing, risk control, and money management',
    color: 'red'
  }
} as const;

export const blogArticles: BlogArticle[] = [
  {
    slug: 'pine-script-tutorial-complete-beginners-guide',
    title: 'Pine Script Tutorial: Complete Beginner\'s Guide 2026',
    description: 'Learn Pine Script from scratch with this comprehensive tutorial. Create custom indicators, trading strategies, and alerts on TradingView step by step.',
    keywords: 'pine script tutorial, pine script for beginners, tradingview pine script, learn pine script, pine script guide, pine script examples',
    category: 'pine-script',
    author: 'TradeHook Team',
    publishedAt: '2026-01-02',
    readingTime: 15,
    featured: true,
    content: `
## What is Pine Script?

Pine Script is TradingView's proprietary programming language designed specifically for creating custom technical indicators, strategies, and alerts. Whether you're a complete beginner or an experienced trader looking to automate your analysis, Pine Script provides a powerful yet accessible way to bring your trading ideas to life.

### Why Learn Pine Script?

- **Custom Indicators**: Build indicators tailored to your specific trading style
- **Strategy Backtesting**: Test your trading ideas against historical data
- **Automated Alerts**: Set up sophisticated alert conditions
- **Community Sharing**: Share your scripts with millions of TradingView users
- **No Installation Required**: Everything runs in your browser

---

## Getting Started with Pine Script

### Opening the Pine Editor

1. Log in to your TradingView account
2. Open any chart
3. Click on "Pine Editor" at the bottom of the screen
4. You'll see a default script template

### Your First Script

Let's create a simple moving average indicator:

\`\`\`pine
//@version=5
indicator("My First MA", overlay=true)

// Calculate a 20-period simple moving average
sma20 = ta.sma(close, 20)

// Plot the moving average on the chart
plot(sma20, color=color.blue, linewidth=2)
\`\`\`

**Breaking down the code:**

- \`//@version=5\` - Specifies Pine Script version 5 (latest)
- \`indicator()\` - Declares this as an indicator (not a strategy)
- \`overlay=true\` - Plots on the price chart instead of a separate pane
- \`ta.sma()\` - Built-in function for Simple Moving Average
- \`plot()\` - Draws the line on the chart

---

## Pine Script Fundamentals

### Variables and Data Types

Pine Script supports several data types:

\`\`\`pine
//@version=5
indicator("Data Types Demo")

// Integer
myInt = 10

// Float
myFloat = 10.5

// Boolean
myBool = true

// String
myString = "Hello Pine Script"

// Color
myColor = color.red
\`\`\`

### Built-in Variables

Pine Script provides access to price data through built-in variables:

| Variable | Description |
|----------|-------------|
| \`open\` | Opening price of current bar |
| \`high\` | Highest price of current bar |
| \`low\` | Lowest price of current bar |
| \`close\` | Closing price of current bar |
| \`volume\` | Volume of current bar |
| \`time\` | Timestamp of current bar |
| \`bar_index\` | Current bar number |

### Historical Reference Operator

Access previous bar values using square brackets:

\`\`\`pine
//@version=5
indicator("Historical Data")

// Current close
currentClose = close

// Previous bar's close
previousClose = close[1]

// Close from 10 bars ago
close10BarsAgo = close[10]

// Calculate price change
priceChange = close - close[1]
\`\`\`

---

## Creating Custom Indicators

### Moving Average Crossover Indicator

\`\`\`pine
//@version=5
indicator("MA Crossover", overlay=true)

// Input parameters
fastLength = input.int(9, "Fast MA Length", minval=1)
slowLength = input.int(21, "Slow MA Length", minval=1)

// Calculate moving averages
fastMA = ta.sma(close, fastLength)
slowMA = ta.sma(close, slowLength)

// Detect crossovers
bullishCross = ta.crossover(fastMA, slowMA)
bearishCross = ta.crossunder(fastMA, slowMA)

// Plot moving averages
plot(fastMA, "Fast MA", color=color.green, linewidth=2)
plot(slowMA, "Slow MA", color=color.red, linewidth=2)

// Plot crossover signals
plotshape(bullishCross, "Buy Signal", shape.triangleup, 
          location.belowbar, color.green, size=size.small)
plotshape(bearishCross, "Sell Signal", shape.triangledown, 
          location.abovebar, color.red, size=size.small)
\`\`\`

### RSI with Overbought/Oversold Zones

\`\`\`pine
//@version=5
indicator("Custom RSI", overlay=false)

// Inputs
rsiLength = input.int(14, "RSI Length")
overbought = input.int(70, "Overbought Level")
oversold = input.int(30, "Oversold Level")

// Calculate RSI
rsiValue = ta.rsi(close, rsiLength)

// Plot RSI
plot(rsiValue, "RSI", color=color.purple, linewidth=2)

// Plot levels
hline(overbought, "Overbought", color=color.red, linestyle=hline.style_dashed)
hline(oversold, "Oversold", color=color.green, linestyle=hline.style_dashed)
hline(50, "Midline", color=color.gray, linestyle=hline.style_dotted)

// Background coloring
bgcolor(rsiValue > overbought ? color.new(color.red, 90) : 
        rsiValue < oversold ? color.new(color.green, 90) : na)
\`\`\`

---

## Building Trading Strategies

### Strategy vs Indicator

- **Indicator**: Displays visual information on charts
- **Strategy**: Can execute simulated trades and generate performance reports

### Simple Moving Average Strategy

\`\`\`pine
//@version=5
strategy("SMA Strategy", overlay=true, default_qty_type=strategy.percent_of_equity, default_qty_value=100)

// Inputs
fastLength = input.int(10, "Fast SMA")
slowLength = input.int(30, "Slow SMA")

// Calculate SMAs
fastSMA = ta.sma(close, fastLength)
slowSMA = ta.sma(close, slowLength)

// Entry conditions
longCondition = ta.crossover(fastSMA, slowSMA)
shortCondition = ta.crossunder(fastSMA, slowSMA)

// Execute trades
if longCondition
    strategy.entry("Long", strategy.long)

if shortCondition
    strategy.close("Long")

// Plot SMAs
plot(fastSMA, color=color.green)
plot(slowSMA, color=color.red)
\`\`\`

### Adding Stop Loss and Take Profit

\`\`\`pine
//@version=5
strategy("SMA with Risk Management", overlay=true)

// Inputs
fastLength = input.int(10, "Fast SMA")
slowLength = input.int(30, "Slow SMA")
stopLossPercent = input.float(2.0, "Stop Loss %") / 100
takeProfitPercent = input.float(4.0, "Take Profit %") / 100

// Calculate SMAs
fastSMA = ta.sma(close, fastLength)
slowSMA = ta.sma(close, slowLength)

// Entry condition
longCondition = ta.crossover(fastSMA, slowSMA)

// Execute trade with stop loss and take profit
if longCondition
    strategy.entry("Long", strategy.long)
    strategy.exit("Exit", "Long", 
                  stop=close * (1 - stopLossPercent),
                  limit=close * (1 + takeProfitPercent))

// Plot
plot(fastSMA, color=color.green)
plot(slowSMA, color=color.red)
\`\`\`

---

## Setting Up Alerts

### Alert Conditions

\`\`\`pine
//@version=5
indicator("Alert Demo", overlay=true)

// Calculate indicator
sma20 = ta.sma(close, 20)
priceAboveSMA = close > sma20
priceBelowSMA = close < sma20

// Create alert conditions
alertcondition(ta.crossover(close, sma20), 
               title="Price Crosses Above SMA", 
               message="Price crossed above 20 SMA on {{ticker}}")

alertcondition(ta.crossunder(close, sma20), 
               title="Price Crosses Below SMA", 
               message="Price crossed below 20 SMA on {{ticker}}")

plot(sma20)
\`\`\`

### Webhook Alerts for TradeHook

To automate trading with TradeHook, format your alerts as JSON:

\`\`\`pine
//@version=5
strategy("TradeHook Strategy", overlay=true)

// Your strategy logic here
longCondition = ta.crossover(ta.sma(close, 10), ta.sma(close, 30))
shortCondition = ta.crossunder(ta.sma(close, 10), ta.sma(close, 30))

if longCondition
    strategy.entry("Long", strategy.long)
    alert('{"action": "buy", "symbol": "' + syminfo.ticker + '", "qty": 1}', alert.freq_once_per_bar)

if shortCondition
    strategy.close("Long")
    alert('{"action": "sell", "symbol": "' + syminfo.ticker + '", "qty": 1}', alert.freq_once_per_bar)
\`\`\`

---

## Best Practices

### 1. Use Version 5
Always use the latest Pine Script version for access to new features and better performance.

### 2. Add Input Parameters
Make your scripts flexible with \`input()\` functions so users can customize settings.

### 3. Handle Edge Cases
Check for sufficient historical data:

\`\`\`pine
if bar_index >= slowLength
    // Safe to calculate
\`\`\`

### 4. Optimize Performance
- Avoid redundant calculations
- Use built-in functions when available
- Limit the use of \`request.security()\` calls

### 5. Document Your Code
Add comments to explain complex logic:

\`\`\`pine
// Calculate the average true range for volatility-based stops
atrValue = ta.atr(14)
stopDistance = atrValue * 2  // 2x ATR for stop loss
\`\`\`

---

## Next Steps

Now that you understand Pine Script basics, here's what to do next:

1. **Practice**: Modify the examples above and experiment with different parameters
2. **Backtest**: Use TradingView's strategy tester to validate your ideas
3. **Optimize**: Try [PineTest](https://pinetest.manus.space) for advanced backtesting and parameter optimization
4. **Automate**: Connect your strategies to [TradeHook](https://tradehook.org) for live trading automation
5. **Compare**: Interested in NinjaTrader? Read our [NinjaScript vs Pine Script Comparison](/blog/ninjascript-vs-pine-script-comparison) to understand the differences

---

## Frequently Asked Questions

### Is Pine Script free to use?
Yes, Pine Script is free. You can create and use scripts with a free TradingView account, though some features require a paid subscription.

### Can I use Pine Script for live trading?
Pine Script itself only runs on TradingView for backtesting and alerts. To execute real trades, you need to connect alerts to a broker via webhooks using a service like TradeHook.

### How long does it take to learn Pine Script?
Most traders can create basic indicators within a few hours. Building complex strategies typically takes a few weeks of practice.

### What's the difference between Pine Script v4 and v5?
Version 5 introduced significant improvements including better performance, new functions, and cleaner syntax. Always use v5 for new scripts.
`
  },
  {
    slug: 'how-to-backtest-trading-strategy',
    title: 'How to Backtest a Trading Strategy (Step-by-Step Guide)',
    description: 'Learn the complete process of backtesting trading strategies. Avoid common mistakes, interpret results correctly, and validate your edge before risking real capital.',
    keywords: 'backtest trading strategy, how to backtest, strategy backtesting, trading backtest, backtest results, backtesting guide',
    category: 'backtesting',
    author: 'TradeHook Team',
    publishedAt: '2026-01-02',
    readingTime: 12,
    featured: true,
    content: `
## What is Backtesting?

Backtesting is the process of testing a trading strategy against historical market data to evaluate how it would have performed in the past. It's an essential step before risking real capital on any trading system.

### Why Backtest?

- **Validate Your Edge**: Confirm your strategy has a statistical advantage
- **Understand Risk**: See maximum drawdowns and losing streaks
- **Optimize Parameters**: Find the best settings for your strategy
- **Build Confidence**: Trade with conviction based on data, not hope

---

## The Backtesting Process

### Step 1: Define Your Strategy Rules

Before backtesting, clearly define:

- **Entry conditions**: What triggers a trade?
- **Exit conditions**: When do you close the position?
- **Position sizing**: How much capital per trade?
- **Risk management**: Stop loss and take profit levels

**Example Strategy Rules:**
- Entry: Buy when 10 SMA crosses above 30 SMA
- Exit: Sell when 10 SMA crosses below 30 SMA
- Position size: 100% of equity
- Stop loss: 2% below entry

### Step 2: Choose Your Testing Period

Select historical data that includes:

- **Multiple market conditions**: Bull, bear, and sideways markets
- **Sufficient sample size**: At least 100+ trades for statistical significance
- **Recent relevance**: Data from the last 5-10 years

### Step 3: Run the Backtest

Using TradingView's Strategy Tester or PineTest:

\`\`\`pine
//@version=5
strategy("SMA Crossover Backtest", overlay=true)

fastMA = ta.sma(close, 10)
slowMA = ta.sma(close, 30)

if ta.crossover(fastMA, slowMA)
    strategy.entry("Long", strategy.long)

if ta.crossunder(fastMA, slowMA)
    strategy.close("Long")
\`\`\`

### Step 4: Analyze Results

Key metrics to evaluate:

| Metric | What It Tells You | Good Benchmark |
|--------|-------------------|----------------|
| Net Profit | Total P&L | Positive |
| Win Rate | % of winning trades | >50% for trend following |
| Profit Factor | Gross profit / Gross loss | >1.5 |
| Max Drawdown | Largest peak-to-trough decline | <20% |
| Sharpe Ratio | Risk-adjusted returns | >1.0 |

---

## Common Backtesting Mistakes

### 1. Curve Fitting (Overfitting)

**Problem**: Optimizing parameters to fit historical data perfectly, resulting in a strategy that fails in live trading.

**Solution**: 
- Use out-of-sample testing
- Keep strategy rules simple
- Validate with walk-forward analysis

### 2. Survivorship Bias

**Problem**: Only testing on assets that still exist, ignoring delisted stocks.

**Solution**: Use data that includes delisted securities.

### 3. Look-Ahead Bias

**Problem**: Using future information that wouldn't be available at trade time.

**Solution**: Ensure all calculations use only past data.

### 4. Ignoring Transaction Costs

**Problem**: Not accounting for commissions, slippage, and spread.

**Solution**: Include realistic costs in your backtest settings.

---

## Advanced Backtesting Techniques

### Walk-Forward Analysis

Test your strategy on rolling windows of data:

1. Optimize on Period 1 (in-sample)
2. Test on Period 2 (out-of-sample)
3. Roll forward and repeat

### Monte Carlo Simulation

Randomize trade order to understand the range of possible outcomes and worst-case scenarios.

### Multi-Market Testing

Validate your strategy across different:
- Timeframes (1H, 4H, Daily)
- Markets (ES, NQ, CL)
- Time periods

---

## Tools for Backtesting

| Tool | Best For | Cost |
|------|----------|------|
| TradingView | Quick Pine Script backtests | Free - $60/mo |
| PineTest | Advanced optimization, Monte Carlo | Free |
| NinjaTrader | Futures, NinjaScript strategies | Free - $1,499 |
| QuantConnect | Algorithmic trading, multiple assets | Free - $20/mo |

---

## Next Steps

1. **Start Simple**: Backtest a basic moving average strategy
2. **Iterate**: Gradually add complexity based on results
3. **Validate**: Use walk-forward analysis to confirm robustness
4. **Paper Trade**: Test in real-time with simulated money
5. **Go Live**: Start small with real capital

Ready to backtest your strategies? Visit our [PineTest Partner Page](/partners/pinetest) to access free advanced backtesting with Monte Carlo simulation, walk-forward optimization, and parameter sweeps. PineTest supports both Pine Script and NinjaScript strategies.
`
  },
  {
    slug: 'tradingview-alerts-automated-trading-guide',
    title: 'TradingView Alerts to Automated Trading: Complete Guide',
    description: 'Set up TradingView webhook alerts for automated trade execution. Connect Pine Script strategies to your broker and execute trades automatically 24/7.',
    keywords: 'tradingview alerts, tradingview automation, tradingview webhook, automated trading, pine script alerts, tradingview to broker',
    category: 'automation',
    author: 'TradeHook Team',
    publishedAt: '2026-01-02',
    readingTime: 10,
    featured: true,
    content: `
## Introduction to TradingView Automation

TradingView alerts combined with webhooks enable you to automate trade execution based on your Pine Script strategies. This guide shows you how to set up the complete automation pipeline.

### How It Works

1. Your Pine Script strategy generates a signal
2. TradingView sends a webhook to your automation service
3. The service validates and processes the signal
4. A trade is executed on your broker account

---

## Setting Up Webhook Alerts

### Step 1: Create Your Strategy

\`\`\`pine
//@version=5
strategy("Webhook Strategy", overlay=true)

// Strategy logic
longCondition = ta.crossover(ta.sma(close, 10), ta.sma(close, 30))
shortCondition = ta.crossunder(ta.sma(close, 10), ta.sma(close, 30))

if longCondition
    strategy.entry("Long", strategy.long)

if shortCondition
    strategy.close("Long")
\`\`\`

### Step 2: Format Alert Messages

For TradeHook, use this JSON format:

\`\`\`json
{
  "action": "buy",
  "symbol": "{{ticker}}",
  "qty": 1,
  "price": {{close}}
}
\`\`\`

### Step 3: Create the Alert

1. Right-click on your chart
2. Select "Add Alert"
3. Choose your strategy
4. Select "Webhook URL" and paste your TradeHook endpoint
5. Add your JSON message template

---

## Connecting to TradeHook

### Getting Your Webhook URL

1. Log in to [TradeHook](https://tradehook.org)
2. Navigate to Webhooks
3. Create a new webhook for your strategy
4. Copy your unique webhook URL

### Configuring Your Alert

Use these placeholders in your alert message:

| Placeholder | Description |
|-------------|-------------|
| \`{{ticker}}\` | Symbol name |
| \`{{close}}\` | Current price |
| \`{{volume}}\` | Current volume |
| \`{{time}}\` | Alert timestamp |
| \`{{exchange}}\` | Exchange name |

---

## Best Practices

### 1. Test in Demo Mode First
Always test your automation with a demo account before using real money.

### 2. Use Limit Orders When Possible
Reduce slippage by using limit orders instead of market orders.

### 3. Implement Position Limits
Set maximum position sizes to prevent over-leveraging.

### 4. Monitor Your Automation
Check your trade history regularly and set up notifications for errors.

---

## Troubleshooting

### Alert Not Firing
- Check that your strategy conditions are being met
- Verify the alert is active and not expired
- Ensure you have remaining alert credits

### Webhook Not Received
- Confirm the webhook URL is correct
- Check TradeHook logs for incoming requests
- Verify your TradingView plan supports webhooks

### Trade Not Executing
- Check your account has sufficient margin
- Verify the symbol is correct for your broker
- Review TradeHook error logs

---

Ready to automate your trading? [Get started with TradeHook](https://tradehook.org) and connect your TradingView strategies to Tradovate for seamless execution.
`
  },
  {
    slug: 'ninjascript-vs-pine-script-comparison',
    title: 'NinjaScript vs Pine Script: Which Should You Learn in 2026?',
    description: 'Compare NinjaScript and Pine Script for trading automation. Learn which language fits your trading style, platform preference, and automation goals.',
    keywords: 'ninjascript vs pine script, pine script vs ninjascript, tradingview vs ninjatrader, trading script comparison, which trading language to learn, algorithmic trading language',
    category: 'ninjascript',
    author: 'TradeHook Team',
    publishedAt: '2026-01-02',
    readingTime: 14,
    featured: true,
    content: `
## The Choice That Shapes Your Trading Journey

Every algorithmic trader faces a pivotal decision: which scripting language should you invest your time learning? The two dominant options—**Pine Script** for TradingView and **NinjaScript** for NinjaTrader—each offer distinct advantages that can dramatically impact your trading workflow.

This isn't just about syntax preferences. Your choice determines which platform ecosystem you'll operate in, how you'll backtest strategies, and ultimately how you'll execute trades in live markets. By the end of this comprehensive comparison, you'll have a clear understanding of which language aligns with your trading goals.

---

## Quick Comparison: Pine Script vs NinjaScript

Before diving deep, here's a high-level overview of how these two languages stack up:

| Feature | Pine Script | NinjaScript |
|---------|-------------|-------------|
| **Platform** | TradingView | NinjaTrader 8 |
| **Language Base** | Proprietary | C# (.NET) |
| **Learning Curve** | 2-4 weeks | 4-8 weeks |
| **Best For** | Charting, Alerts, Analysis | Futures Execution, Pro Backtesting |
| **Platform Cost** | Free - $60/month | Free - $1,499 (lifetime) |
| **Broker Integration** | Via Webhooks | Native Connections |
| **Community Size** | 50M+ users, 100K+ scripts | Smaller, Professional Focus |
| **Backtesting** | Good | Excellent |
| **Operating System** | Any (Browser-based) | Windows Only |

---

## What is Pine Script?

Pine Script is TradingView's proprietary programming language, purpose-built for creating custom technical indicators, trading strategies, and alert conditions. Launched in 2013 and now in its fifth major version, Pine Script has become the most widely-used trading scripting language in the world.

### Pine Script's Core Strengths

**Accessibility**: Pine Script was designed with traders in mind, not programmers. Its syntax is clean, intuitive, and forgiving. You can create a functional moving average crossover indicator in under 10 lines of code:

\`\`\`pine
//@version=5
indicator("MA Crossover", overlay=true)
fast = ta.sma(close, 10)
slow = ta.sma(close, 30)
plot(fast, color=color.green)
plot(slow, color=color.red)
plotshape(ta.crossover(fast, slow), style=shape.triangleup, location=location.belowbar)
\`\`\`

**Massive Ecosystem**: With over 50 million TradingView users and 100,000+ public scripts, you're never short on examples, inspiration, or community support. The TradingView community actively shares indicators, strategies, and educational content.

**Multi-Asset Coverage**: TradingView provides data for stocks, forex, crypto, futures, and more—all accessible through Pine Script. This makes it ideal for traders who analyze multiple markets.

**Browser-Based**: No installation required. Write, test, and deploy scripts from any device with a web browser.

### Pine Script's Limitations

**No Direct Execution**: Pine Script runs exclusively on TradingView's servers. It cannot directly place trades with a broker. To automate execution, you need a webhook service like TradeHook to bridge alerts to your broker.

**Limited Backtesting**: While TradingView's Strategy Tester is functional, it lacks advanced features like walk-forward optimization, Monte Carlo simulation, and detailed trade-by-trade analysis that professional traders require.

**Platform Dependency**: Your scripts only work within TradingView. If you ever want to migrate to another platform, you'll need to rewrite everything.

---

## What is NinjaScript?

NinjaScript is NinjaTrader's programming framework built on C# and the .NET ecosystem. Unlike Pine Script's proprietary approach, NinjaScript gives you access to a full-featured programming language with decades of development behind it.

### NinjaScript's Core Strengths

**Professional-Grade Backtesting**: NinjaTrader's backtesting engine is among the best in retail trading. Features include:
- Walk-forward optimization
- Monte Carlo simulation
- Market Replay for tick-by-tick analysis
- Multi-instrument testing
- Detailed performance analytics

**Native Broker Integration**: NinjaTrader connects directly to futures brokers like Tradovate, Interactive Brokers, and others. Your strategies can execute trades without any middleware—reducing latency and points of failure.

**C# Power**: Because NinjaScript is C#, you have access to:
- The entire .NET library ecosystem
- Advanced data structures and algorithms
- External API integrations
- Database connectivity
- Machine learning libraries

**Here's the same MA crossover strategy in NinjaScript:**

\`\`\`csharp
protected override void OnBarUpdate()
{
    if (CurrentBar < 30) return;
    
    double fast = SMA(10)[0];
    double slow = SMA(30)[0];
    
    if (CrossAbove(SMA(10), SMA(30), 1))
        EnterLong();
        
    if (CrossBelow(SMA(10), SMA(30), 1))
        ExitLong();
}
\`\`\`

### NinjaScript's Limitations

**Steeper Learning Curve**: If you're new to programming, C# concepts like classes, inheritance, and the .NET framework can be overwhelming. Expect 4-8 weeks to reach proficiency, compared to 2-4 weeks for Pine Script.

**Windows Only**: NinjaTrader is a Windows desktop application. Mac and Linux users need virtualization or Boot Camp.

**Smaller Community**: While the NinjaTrader community is knowledgeable and professional, it's significantly smaller than TradingView's. Finding examples and getting help can take longer.

**Futures Focus**: While NinjaTrader supports stocks and forex, its ecosystem is heavily optimized for futures trading. Stock traders may find TradingView more suitable.

---

## Head-to-Head: Detailed Comparison

### Learning Curve

**Pine Script** wins for beginners. Its syntax reads almost like English, error messages are helpful, and the instant visual feedback in TradingView accelerates learning. Most traders with no programming background can create useful indicators within their first weekend.

**NinjaScript** requires understanding object-oriented programming concepts. However, if you already know C#, Java, or similar languages, you'll find NinjaScript intuitive. The investment pays dividends—C# skills transfer to countless other applications beyond trading.

**Verdict**: Choose Pine Script if you want to start creating immediately. Choose NinjaScript if you're willing to invest more time for greater long-term flexibility.

### Platform & Ecosystem

**TradingView** is a social trading platform first, charting tool second. Features include:
- Real-time collaboration and idea sharing
- Public script library with community ratings
- Multi-device sync
- Clean, modern interface
- Extensive educational content

**NinjaTrader** is a professional trading platform focused on execution:
- Advanced order types (OCO, brackets, trailing stops)
- DOM (Depth of Market) trading
- SuperDOM for scalpers
- Market Analyzer for scanning
- Automated strategy deployment

**Verdict**: TradingView for analysis and community; NinjaTrader for serious futures execution.

### Backtesting Capabilities

This is where NinjaTrader significantly outperforms TradingView.

| Feature | TradingView | NinjaTrader |
|---------|-------------|-------------|
| Basic Backtesting | ✅ | ✅ |
| Parameter Optimization | Limited | ✅ Advanced |
| Walk-Forward Analysis | ❌ | ✅ |
| Monte Carlo Simulation | ❌ | ✅ |
| Market Replay | ❌ | ✅ |
| Multi-Timeframe Testing | Limited | ✅ |
| Commission/Slippage Modeling | Basic | ✅ Detailed |

**Verdict**: For serious strategy development and validation, NinjaTrader's backtesting is superior. For quick idea validation, TradingView is sufficient.

### Live Trading Integration

**Pine Script** requires a webhook intermediary:
1. Strategy generates alert
2. TradingView sends webhook to service (TradeHook)
3. Service validates and forwards to broker
4. Broker executes trade

**NinjaScript** executes directly:
1. Strategy generates signal
2. NinjaTrader sends order to connected broker
3. Broker executes trade

The direct connection in NinjaTrader means lower latency and fewer potential failure points. However, TradeHook's webhook approach offers flexibility—you can run TradingView strategies on any broker that TradeHook supports.

**Verdict**: NinjaScript for lowest latency; Pine Script + TradeHook for flexibility.

### Cost Comparison

**TradingView Pricing:**
- Basic: Free (limited alerts, delayed data)
- Plus: $14.95/month (more alerts, no ads)
- Premium: $29.95/month (more features)
- Ultimate: $59.95/month (maximum everything)

**NinjaTrader Pricing:**
- Free: Simulation and backtesting only
- Lease: $99/month for live trading
- Lifetime: $1,499 one-time purchase

**Data Costs:**
- TradingView includes data in subscription
- NinjaTrader requires separate data feed (Kinetick: $45-77/month)

**Verdict**: TradingView has lower entry cost; NinjaTrader's lifetime license is more economical long-term for active traders.

---

## Code Comparison: Same Strategy, Two Languages

Let's implement a complete RSI mean-reversion strategy in both languages to see the syntactic differences.

### Pine Script Version

\`\`\`pine
//@version=5
strategy("RSI Mean Reversion", overlay=false, default_qty_type=strategy.percent_of_equity, default_qty_value=100)

// Inputs
rsiLength = input.int(14, "RSI Length")
oversold = input.int(30, "Oversold Level")
overbought = input.int(70, "Overbought Level")

// Calculate RSI
rsiValue = ta.rsi(close, rsiLength)

// Entry conditions
longCondition = ta.crossover(rsiValue, oversold)
shortCondition = ta.crossunder(rsiValue, overbought)

// Execute trades
if longCondition
    strategy.entry("Long", strategy.long)

if shortCondition
    strategy.close("Long")

// Plot
plot(rsiValue, "RSI", color=color.purple)
hline(oversold, "Oversold", color=color.green)
hline(overbought, "Overbought", color=color.red)
\`\`\`

### NinjaScript Version

\`\`\`csharp
public class RSIMeanReversion : Strategy
{
    private RSI rsi;
    
    [NinjaScriptProperty]
    public int RsiLength { get; set; } = 14;
    
    [NinjaScriptProperty]
    public int Oversold { get; set; } = 30;
    
    [NinjaScriptProperty]
    public int Overbought { get; set; } = 70;
    
    protected override void OnStateChange()
    {
        if (State == State.SetDefaults)
        {
            Name = "RSI Mean Reversion";
            Calculate = Calculate.OnBarClose;
        }
        else if (State == State.DataLoaded)
        {
            rsi = RSI(RsiLength, 3);
        }
    }
    
    protected override void OnBarUpdate()
    {
        if (CurrentBar < RsiLength) return;
        
        if (CrossAbove(rsi, Oversold, 1))
            EnterLong();
            
        if (CrossBelow(rsi, Overbought, 1))
            ExitLong();
    }
}
\`\`\`

### Key Differences

| Aspect | Pine Script | NinjaScript |
|--------|-------------|-------------|
| Lines of Code | ~20 | ~35 |
| Structure | Linear script | Class-based |
| Inputs | \`input.int()\` | \`[NinjaScriptProperty]\` |
| Indicator Access | \`ta.rsi()\` | \`RSI()\` object |
| State Management | Automatic | Manual (OnStateChange) |
| Readability | More intuitive | More verbose |

---

## Decision Framework: Which Should You Learn?

### Choose Pine Script If:

✅ You're **new to programming** and want quick results

✅ You trade **multiple asset classes** (stocks, crypto, forex)

✅ You value **community and sharing** your work

✅ You prefer **browser-based tools** accessible anywhere

✅ Your primary goal is **charting and analysis**

✅ You want to **prototype ideas quickly** before committing to complex development

### Choose NinjaScript If:

✅ You have **programming experience** (especially C#/Java)

✅ You primarily trade **futures markets**

✅ You need **professional-grade backtesting** with optimization

✅ You want **native broker execution** without middleware

✅ You're building a **serious trading business**

✅ You want skills that **transfer beyond trading** (C# is widely used)

### The Best Answer: Learn Both

Many professional traders don't choose—they use both platforms strategically:

1. **Pine Script for ideation**: Quickly prototype and visualize strategy concepts on TradingView's superior charting

2. **NinjaScript for validation**: Port promising strategies to NinjaTrader for rigorous backtesting and optimization

3. **TradeHook for flexibility**: Use TradeHook to execute Pine Script strategies on Tradovate, or automate NinjaScript strategies via webhooks

This workflow combines TradingView's accessibility with NinjaTrader's execution power.

---

## Migrating Between Languages

If you start with one language and later want to use the other, here are key syntax mappings:

| Concept | Pine Script | NinjaScript |
|---------|-------------|-------------|
| Moving Average | \`ta.sma(close, 14)\` | \`SMA(14)[0]\` |
| RSI | \`ta.rsi(close, 14)\` | \`RSI(14, 3)[0]\` |
| Crossover | \`ta.crossover(a, b)\` | \`CrossAbove(a, b, 1)\` |
| Enter Long | \`strategy.entry("Long", strategy.long)\` | \`EnterLong()\` |
| Exit Long | \`strategy.close("Long")\` | \`ExitLong()\` |
| Previous Bar | \`close[1]\` | \`Close[1]\` |
| Current Bar Check | \`bar_index >= n\` | \`CurrentBar >= n\` |

**Pro Tip**: [PineTest](https://pinetest.manus.space) supports both Pine Script and NinjaScript, making it easy to backtest strategies in either language with the same interface.

---

## The TradeHook Advantage

Regardless of which language you choose, [TradeHook](https://tradehook.org) bridges both platforms to automated execution:

**For Pine Script Users:**
- Convert TradingView alerts to Tradovate orders
- Execute strategies 24/7 without manual intervention
- Manage risk with position limits and IP whitelisting

**For NinjaScript Users:**
- Webhook integration for cloud-based automation
- Redundant execution paths
- Unified dashboard for all your strategies

---

## Frequently Asked Questions

### Can I use Pine Script for live trading?
Not directly. Pine Script runs on TradingView's servers and cannot execute trades. You need a webhook service like TradeHook to send alerts to your broker for execution.

### Is NinjaScript harder than Pine Script?
Yes, NinjaScript has a steeper learning curve because it's based on C#. However, if you already know C# or similar object-oriented languages, you may find NinjaScript's structure more familiar and powerful.

### Can I convert Pine Script to NinjaScript automatically?
There's no reliable automatic converter due to fundamental differences in how the languages work. Manual conversion requires understanding both syntaxes. PineTest can help by letting you backtest both languages in one interface.

### Which has better backtesting?
NinjaTrader offers significantly more advanced backtesting with walk-forward optimization, Monte Carlo simulation, and Market Replay. TradingView's Strategy Tester is simpler but sufficient for basic validation.

### Do professional traders use Pine Script?
Absolutely. Many professionals use Pine Script for analysis, screening, and alert generation, then execute through other platforms. Pine Script's accessibility doesn't diminish its utility for serious traders.

### Can I make money selling scripts?
Both platforms support monetization. TradingView has a large marketplace for indicators. NinjaTrader's ecosystem includes professional vendors. Pine Script's larger audience often means more potential customers.

---

## Conclusion: Start With Pine Script, Grow Into NinjaScript

For most traders, the optimal path is:

1. **Start with Pine Script** to learn trading automation concepts quickly
2. **Build and test strategies** using TradingView's accessible interface
3. **Automate with TradeHook** to execute your Pine Script strategies
4. **Add NinjaScript** when you need advanced backtesting or native futures execution
5. **Use both platforms** strategically based on each one's strengths

The best language is the one that gets you trading profitably. Pine Script's lower barrier to entry means you'll be testing real strategies faster. As your needs grow, NinjaScript's power will be there when you need it.

**Ready to start?**
- Learn Pine Script with our [Complete Beginner's Guide](/blog/pine-script-tutorial-complete-beginners-guide)
- Backtest both languages with [PineTest](https://pinetest.manus.space)
- Automate your strategies with [TradeHook](https://tradehook.org)
`
  },
  {
    slug: 'ninjascript-tutorial-complete-beginners-guide',
    title: 'NinjaScript Tutorial: Complete Beginner\'s Guide 2026',
    description: 'Learn NinjaScript from scratch with this comprehensive tutorial. Build custom indicators and automated trading strategies for NinjaTrader 8 step by step.',
    keywords: 'ninjascript tutorial, ninjascript for beginners, learn ninjascript, ninjatrader programming, ninjascript guide, c# trading',
    category: 'ninjascript',
    author: 'TradeHook Team',
    publishedAt: '2026-01-02',
    readingTime: 18,
    featured: true,
    content: `
## Introduction to NinjaScript

NinjaScript is NinjaTrader's powerful programming framework that allows you to create custom indicators, automated trading strategies, and advanced market analysis tools. Built on Microsoft's C# language and the .NET framework, NinjaScript provides professional-grade capabilities that serious traders demand.

This tutorial will take you from zero to building your first working strategy, even if you've never written a line of code before. By the end, you'll understand NinjaScript's architecture and have the foundation to create sophisticated trading systems.

---

## Setting Up Your Development Environment

### Step 1: Install NinjaTrader 8

Download NinjaTrader 8 from the official website. The platform is free for simulation and backtesting—you only need a license for live trading.

### Step 2: Open the NinjaScript Editor

Once installed, access the editor through:
1. Open NinjaTrader 8
2. Go to **New** → **NinjaScript Editor**
3. The editor opens with syntax highlighting and IntelliSense

### Step 3: Understanding the File Structure

NinjaScript files are organized by type:
- **Indicators**: Custom technical indicators
- **Strategies**: Automated trading systems
- **AddOns**: Platform extensions
- **DrawingTools**: Custom chart drawings

---

## NinjaScript Fundamentals

### The Strategy Lifecycle

Every NinjaScript strategy follows a lifecycle managed by the \`OnStateChange()\` method:

\`\`\`csharp
protected override void OnStateChange()
{
    if (State == State.SetDefaults)
    {
        // Initialize default values
        Name = "My First Strategy";
        Description = "A simple moving average crossover";
        Calculate = Calculate.OnBarClose;
    }
    else if (State == State.Configure)
    {
        // Add data series, set up indicators
    }
    else if (State == State.DataLoaded)
    {
        // Data is ready, initialize indicators
    }
}
\`\`\`

**Key States:**

| State | Purpose | When It Runs |
|-------|---------|---------------|
| SetDefaults | Set initial property values | When script loads |
| Configure | Add data series, configure settings | Before data loads |
| DataLoaded | Initialize indicators with data | After data loads |
| Historical | Processing historical bars | During backtest |
| Realtime | Processing live bars | During live trading |
| Terminated | Cleanup resources | When script stops |

### The OnBarUpdate() Method

This is where your trading logic lives. It's called every time a new bar completes (or on each tick, depending on settings):

\`\`\`csharp
protected override void OnBarUpdate()
{
    // Safety check - ensure enough bars for calculations
    if (CurrentBar < 20) return;
    
    // Your trading logic here
    double currentPrice = Close[0];
    double previousPrice = Close[1];
    
    if (currentPrice > previousPrice)
        Print("Price increased!");
}
\`\`\`

---

## Your First Indicator: Simple Moving Average

Let's create a custom SMA indicator to understand the basics:

\`\`\`csharp
#region Using declarations
using System;
using NinjaTrader.Cbi;
using NinjaTrader.NinjaScript;
using NinjaTrader.NinjaScript.Indicators;
#endregion

namespace NinjaTrader.NinjaScript.Indicators
{
    public class MySMA : Indicator
    {
        private double sum;
        
        [NinjaScriptProperty]
        [Range(1, int.MaxValue)]
        public int Period { get; set; }
        
        protected override void OnStateChange()
        {
            if (State == State.SetDefaults)
            {
                Name = "My SMA";
                Description = "Custom Simple Moving Average";
                Period = 14;
                AddPlot(Brushes.DodgerBlue, "SMA");
            }
        }
        
        protected override void OnBarUpdate()
        {
            if (CurrentBar < Period) return;
            
            sum = 0;
            for (int i = 0; i < Period; i++)
                sum += Close[i];
            
            Value[0] = sum / Period;
        }
    }
}
\`\`\`

### Key Concepts Explained

**\`[NinjaScriptProperty]\`**: Makes the property visible in the indicator settings dialog.

**\`AddPlot()\`**: Creates a visual line on the chart.

**\`Value[0]\`**: Sets the current bar's indicator value.

**\`Close[i]\`**: Accesses the closing price \`i\` bars ago.

---

## Your First Strategy: MA Crossover

Now let's build a complete trading strategy:

\`\`\`csharp
#region Using declarations
using System;
using NinjaTrader.Cbi;
using NinjaTrader.NinjaScript;
using NinjaTrader.NinjaScript.Strategies;
#endregion

namespace NinjaTrader.NinjaScript.Strategies
{
    public class MACrossover : Strategy
    {
        private SMA fastMA;
        private SMA slowMA;
        
        [NinjaScriptProperty]
        public int FastPeriod { get; set; }
        
        [NinjaScriptProperty]
        public int SlowPeriod { get; set; }
        
        protected override void OnStateChange()
        {
            if (State == State.SetDefaults)
            {
                Name = "MA Crossover Strategy";
                Description = "Trades moving average crossovers";
                FastPeriod = 10;
                SlowPeriod = 30;
                Calculate = Calculate.OnBarClose;
            }
            else if (State == State.DataLoaded)
            {
                fastMA = SMA(FastPeriod);
                slowMA = SMA(SlowPeriod);
                
                AddChartIndicator(fastMA);
                AddChartIndicator(slowMA);
            }
        }
        
        protected override void OnBarUpdate()
        {
            if (CurrentBar < SlowPeriod) return;
            
            // Entry Logic
            if (CrossAbove(fastMA, slowMA, 1))
            {
                EnterLong("Long Entry");
            }
            
            // Exit Logic
            if (CrossBelow(fastMA, slowMA, 1))
            {
                ExitLong("Long Exit");
            }
        }
    }
}
\`\`\`

### Understanding Entry and Exit Methods

| Method | Description |
|--------|-------------|
| \`EnterLong()\` | Enter a long position |
| \`EnterShort()\` | Enter a short position |
| \`ExitLong()\` | Close long position |
| \`ExitShort()\` | Close short position |
| \`EnterLongLimit()\` | Enter long with limit order |
| \`EnterLongStop()\` | Enter long with stop order |

---

## Adding Risk Management

Professional strategies need stop losses and profit targets:

\`\`\`csharp
protected override void OnStateChange()
{
    if (State == State.SetDefaults)
    {
        Name = "MA Crossover with Risk Management";
        
        // Risk settings
        StopTargetHandling = StopTargetHandling.PerEntryExecution;
        
        // Set stop loss and profit target (in ticks)
        SetStopLoss(CalculationMode.Ticks, 20);
        SetProfitTarget(CalculationMode.Ticks, 40);
    }
}
\`\`\`

### Dynamic Stop Loss Example

\`\`\`csharp
protected override void OnBarUpdate()
{
    if (CurrentBar < SlowPeriod) return;
    
    // Calculate ATR for dynamic stops
    double atrValue = ATR(14)[0];
    
    if (CrossAbove(fastMA, slowMA, 1))
    {
        EnterLong();
        
        // Set stop 2 ATR below entry
        SetStopLoss(CalculationMode.Price, Close[0] - (2 * atrValue));
        
        // Set target 3 ATR above entry
        SetProfitTarget(CalculationMode.Price, Close[0] + (3 * atrValue));
    }
}
\`\`\`

---

## Working with Multiple Timeframes

NinjaScript excels at multi-timeframe analysis:

\`\`\`csharp
protected override void OnStateChange()
{
    if (State == State.Configure)
    {
        // Add a daily data series to a 5-minute chart
        AddDataSeries(BarsPeriodType.Day, 1);
    }
}

protected override void OnBarUpdate()
{
    // BarsInProgress tells you which data series triggered the update
    if (BarsInProgress == 0) // Primary series (5-min)
    {
        // Check daily trend from secondary series
        if (BarsInProgress == 1 && Closes[1][0] > SMA(Closes[1], 50)[0])
        {
            // Daily trend is bullish, look for long entries on 5-min
        }
    }
}
\`\`\`

---

## Debugging Your Code

### Using Print Statements

\`\`\`csharp
protected override void OnBarUpdate()
{
    Print(Time[0] + " - Close: " + Close[0] + " - FastMA: " + fastMA[0]);
}
\`\`\`

View output in **NinjaTrader → New → Output Window**.

### Common Errors and Solutions

| Error | Cause | Solution |
|-------|-------|----------|
| "Index out of range" | Accessing bars before they exist | Add \`if (CurrentBar < Period) return;\` |
| "Object reference not set" | Indicator not initialized | Initialize in \`State.DataLoaded\` |
| "Strategy not executing" | Calculate mode wrong | Set \`Calculate = Calculate.OnBarClose;\` |

---

## Backtesting Your Strategy

### Running a Backtest

1. Right-click your chart → **Strategies**
2. Select your strategy and configure parameters
3. Click **OK** to run
4. View results in the **Strategy Analyzer**

### Key Metrics to Evaluate

| Metric | What It Means | Target |
|--------|---------------|--------|
| Net Profit | Total P&L | Positive |
| Profit Factor | Gross Profit / Gross Loss | > 1.5 |
| Max Drawdown | Largest peak-to-trough decline | < 20% |
| Sharpe Ratio | Risk-adjusted returns | > 1.0 |
| Win Rate | Percentage of winning trades | Depends on R:R |

---

## Connecting to TradeHook

Once your strategy is ready, connect it to [TradeHook](https://tradehook.org) for enhanced automation:

1. Export signals via webhook
2. Manage multiple accounts from one dashboard
3. Add redundancy to your execution

---

## Next Steps

Now that you understand NinjaScript basics:

1. **Practice**: Modify the examples and experiment
2. **Backtest**: Validate your ideas with historical data using [PineTest](https://pinetest.manus.space)
3. **Optimize**: Use NinjaTrader's optimization tools
4. **Paper Trade**: Test in simulation before going live
5. **Automate**: Connect to [TradeHook](https://tradehook.org) for execution
6. **Learn More**: Visit our [NinjaTrader Partner Page](/partners/ninjatrader) for exclusive resources and ecosystem integration

---

## Frequently Asked Questions

### Do I need to know C# to learn NinjaScript?
Basic programming concepts help, but you can learn C# alongside NinjaScript. Start with simple strategies and build complexity gradually.

### Can I convert Pine Script to NinjaScript?
There's no automatic converter, but the logic translates. See our [comparison guide](/blog/ninjascript-vs-pine-script-comparison) for syntax mappings.

### Is NinjaScript only for futures?
No, NinjaScript works with stocks, forex, and crypto too. However, NinjaTrader's ecosystem is optimized for futures trading.

### How do I get help with NinjaScript?
The NinjaTrader support forum is active, and the official documentation is comprehensive. You can also use [PineTest](https://pinetest.manus.space) to backtest NinjaScript strategies.
`
  },
  {
    slug: 'building-first-ninjatrader-strategy-csharp',
    title: 'Building Your First NinjaTrader Strategy in C#',
    description: 'Step-by-step guide to creating your first automated trading strategy in NinjaTrader 8 using NinjaScript and C#. Includes complete code examples.',
    keywords: 'ninjascript strategy, ninjatrader c# tutorial, ninjascript example, automated trading strategy, ninjatrader programming, c# trading bot',
    category: 'ninjascript',
    author: 'TradeHook Team',
    publishedAt: '2026-01-02',
    readingTime: 15,
    featured: false,
    content: `
## From Concept to Code: Your First NinjaTrader Strategy

Building an automated trading strategy is one of the most rewarding skills a trader can develop. This hands-on tutorial walks you through creating a complete, tradeable strategy in NinjaTrader 8—from initial concept to backtested results.

We'll build an RSI mean-reversion strategy with proper risk management, position sizing, and trade filtering. By the end, you'll have a working strategy template you can adapt for your own trading ideas.

---

## The Strategy Concept

Our strategy will:
- **Buy** when RSI drops below 30 (oversold) and starts recovering
- **Sell** when RSI rises above 70 (overbought) and starts declining
- Use **ATR-based stops** for dynamic risk management
- Filter trades using a **trend filter** (200 SMA)

This combines mean-reversion entries with trend-following filters—a robust approach that avoids fighting strong trends.

---

## Step 1: Create the Strategy File

Open NinjaTrader and navigate to **New → NinjaScript Editor**. Create a new strategy:

1. Right-click in the editor
2. Select **New → Strategy**
3. Name it "RSIMeanReversion"

---

## Step 2: Define Properties and Defaults

\`\`\`csharp
#region Using declarations
using System;
using System.ComponentModel.DataAnnotations;
using NinjaTrader.Cbi;
using NinjaTrader.NinjaScript;
using NinjaTrader.NinjaScript.Indicators;
using NinjaTrader.NinjaScript.Strategies;
#endregion

namespace NinjaTrader.NinjaScript.Strategies
{
    public class RSIMeanReversion : Strategy
    {
        // Indicators
        private RSI rsi;
        private SMA trendFilter;
        private ATR atr;
        
        // Properties with UI controls
        [NinjaScriptProperty]
        [Range(1, 100)]
        [Display(Name = "RSI Period", GroupName = "Parameters", Order = 1)]
        public int RsiPeriod { get; set; }
        
        [NinjaScriptProperty]
        [Range(1, 50)]
        [Display(Name = "Oversold Level", GroupName = "Parameters", Order = 2)]
        public int OversoldLevel { get; set; }
        
        [NinjaScriptProperty]
        [Range(50, 100)]
        [Display(Name = "Overbought Level", GroupName = "Parameters", Order = 3)]
        public int OverboughtLevel { get; set; }
        
        [NinjaScriptProperty]
        [Range(1, 500)]
        [Display(Name = "Trend Filter Period", GroupName = "Parameters", Order = 4)]
        public int TrendFilterPeriod { get; set; }
        
        [NinjaScriptProperty]
        [Range(0.5, 10)]
        [Display(Name = "ATR Stop Multiplier", GroupName = "Risk", Order = 1)]
        public double AtrStopMultiplier { get; set; }
        
        [NinjaScriptProperty]
        [Range(0.5, 10)]
        [Display(Name = "ATR Target Multiplier", GroupName = "Risk", Order = 2)]
        public double AtrTargetMultiplier { get; set; }
\`\`\`

---

## Step 3: Initialize in OnStateChange

\`\`\`csharp
        protected override void OnStateChange()
        {
            if (State == State.SetDefaults)
            {
                Name = "RSI Mean Reversion";
                Description = "Mean reversion strategy using RSI with trend filter";
                Calculate = Calculate.OnBarClose;
                EntriesPerDirection = 1;
                EntryHandling = EntryHandling.AllEntries;
                IsExitOnSessionCloseStrategy = true;
                ExitOnSessionCloseSeconds = 30;
                
                // Default parameter values
                RsiPeriod = 14;
                OversoldLevel = 30;
                OverboughtLevel = 70;
                TrendFilterPeriod = 200;
                AtrStopMultiplier = 2.0;
                AtrTargetMultiplier = 3.0;
            }
            else if (State == State.DataLoaded)
            {
                // Initialize indicators
                rsi = RSI(RsiPeriod, 3);
                trendFilter = SMA(TrendFilterPeriod);
                atr = ATR(14);
                
                // Add to chart for visualization
                AddChartIndicator(rsi);
                AddChartIndicator(trendFilter);
            }
        }
\`\`\`

---

## Step 4: Implement Trading Logic

\`\`\`csharp
        protected override void OnBarUpdate()
        {
            // Ensure enough bars for all indicators
            if (CurrentBar < TrendFilterPeriod) return;
            
            // Calculate current values
            double currentRsi = rsi[0];
            double previousRsi = rsi[1];
            double currentPrice = Close[0];
            double trendLine = trendFilter[0];
            double currentAtr = atr[0];
            
            // Determine trend direction
            bool isUptrend = currentPrice > trendLine;
            bool isDowntrend = currentPrice < trendLine;
            
            // Long Entry Conditions
            bool rsiOversold = previousRsi < OversoldLevel;
            bool rsiRecovering = currentRsi > previousRsi;
            bool longSignal = rsiOversold && rsiRecovering && isUptrend;
            
            // Short Entry Conditions  
            bool rsiOverbought = previousRsi > OverboughtLevel;
            bool rsiDeclining = currentRsi < previousRsi;
            bool shortSignal = rsiOverbought && rsiDeclining && isDowntrend;
            
            // Execute Long Entry
            if (longSignal && Position.MarketPosition == MarketPosition.Flat)
            {
                double stopPrice = currentPrice - (AtrStopMultiplier * currentAtr);
                double targetPrice = currentPrice + (AtrTargetMultiplier * currentAtr);
                
                EnterLong("Long Entry");
                SetStopLoss("Long Entry", CalculationMode.Price, stopPrice, false);
                SetProfitTarget("Long Entry", CalculationMode.Price, targetPrice);
            }
            
            // Execute Short Entry
            if (shortSignal && Position.MarketPosition == MarketPosition.Flat)
            {
                double stopPrice = currentPrice + (AtrStopMultiplier * currentAtr);
                double targetPrice = currentPrice - (AtrTargetMultiplier * currentAtr);
                
                EnterShort("Short Entry");
                SetStopLoss("Short Entry", CalculationMode.Price, stopPrice, false);
                SetProfitTarget("Short Entry", CalculationMode.Price, targetPrice);
            }
        }
    }
}
\`\`\`

---

## Step 5: Compile and Test

### Compiling
1. Press **F5** or click the compile button
2. Fix any errors shown in the output window
3. Green checkmark indicates successful compilation

### Running a Backtest
1. Open a chart (e.g., ES 5-minute)
2. Right-click → **Strategies**
3. Select "RSI Mean Reversion"
4. Configure parameters
5. Click **OK** to run

---

## Step 6: Analyze Results

Open the **Strategy Analyzer** to review:

| Metric | What to Look For |
|--------|------------------|
| Net Profit | Positive overall |
| Profit Factor | Above 1.5 |
| Max Drawdown | Below 20% of account |
| Win Rate | Consistent with your R:R |
| Average Trade | Positive expectancy |

---

## Enhancing the Strategy

### Add Time Filters

\`\`\`csharp
// Only trade during active hours
bool isTradingHours = ToTime(Time[0]) >= 93000 && ToTime(Time[0]) <= 160000;

if (longSignal && isTradingHours && Position.MarketPosition == MarketPosition.Flat)
{
    // Enter trade
}
\`\`\`

### Add Volume Confirmation

\`\`\`csharp
// Require above-average volume
double avgVolume = SMA(Volume, 20)[0];
bool highVolume = Volume[0] > avgVolume * 1.5;

if (longSignal && highVolume)
{
    // Higher probability entry
}
\`\`\`

---

## Common Mistakes to Avoid

1. **Over-optimization**: Don't curve-fit to historical data
2. **Ignoring slippage**: Account for realistic execution costs
3. **No out-of-sample testing**: Always validate on unseen data
4. **Too many parameters**: Keep strategies simple
5. **Skipping paper trading**: Test in simulation first

---

## Deploying to Live Trading

Once validated:

1. **Paper trade** for at least 2-4 weeks
2. **Start small** with minimal position sizes
3. **Monitor closely** during initial live trading
4. **Connect to TradeHook** for enhanced monitoring and redundancy

---

## Next Steps

- **Optimize parameters** using NinjaTrader's optimization tools
- **Add walk-forward analysis** to validate robustness
- **Connect to TradeHook** for automated execution
- **Explore more strategies** in our [blog](/blog)
`
  },
  {
    slug: 'ninjascript-indicator-development',
    title: 'NinjaScript Indicator Development: From Concept to Code',
    description: 'Learn to create custom NinjaTrader indicators with NinjaScript. Build professional indicators with plots, alerts, and user-configurable parameters.',
    keywords: 'ninjascript indicator, custom ninjatrader indicator, ninjascript programming, indicator development, technical indicator code',
    category: 'ninjascript',
    author: 'TradeHook Team',
    publishedAt: '2026-01-02',
    readingTime: 14,
    featured: false,
    content: `
## Creating Professional NinjaTrader Indicators

Custom indicators give you analytical tools tailored to your exact trading methodology. This guide covers everything from basic plots to advanced multi-output indicators with alerts and drawing objects.

---

## Indicator vs Strategy: Key Differences

| Aspect | Indicator | Strategy |
|--------|-----------|----------|
| Purpose | Analysis & visualization | Trade execution |
| Output | Plots, drawings, alerts | Orders, positions |
| Base Class | \`Indicator\` | \`Strategy\` |
| Can Trade | No | Yes |
| Chart Overlay | Yes | Yes |

---

## Basic Indicator Structure

\`\`\`csharp
namespace NinjaTrader.NinjaScript.Indicators
{
    public class MyIndicator : Indicator
    {
        protected override void OnStateChange()
        {
            if (State == State.SetDefaults)
            {
                Name = "My Custom Indicator";
                Description = "Calculates something useful";
                Calculate = Calculate.OnBarClose;
                IsOverlay = true; // Draw on price chart
                
                AddPlot(Brushes.Blue, "MainPlot");
            }
        }
        
        protected override void OnBarUpdate()
        {
            Value[0] = Close[0]; // Set the plot value
        }
    }
}
\`\`\`

---

## Building a Volatility Indicator

Let's create a practical indicator that measures volatility expansion:

\`\`\`csharp
public class VolatilityBands : Indicator
{
    private SMA sma;
    private ATR atr;
    
    [NinjaScriptProperty]
    [Range(1, 100)]
    public int Period { get; set; }
    
    [NinjaScriptProperty]
    [Range(0.5, 5)]
    public double Multiplier { get; set; }
    
    protected override void OnStateChange()
    {
        if (State == State.SetDefaults)
        {
            Name = "Volatility Bands";
            Period = 20;
            Multiplier = 2.0;
            IsOverlay = true;
            
            AddPlot(Brushes.DodgerBlue, "Upper Band");
            AddPlot(Brushes.Orange, "Middle");
            AddPlot(Brushes.DodgerBlue, "Lower Band");
        }
        else if (State == State.DataLoaded)
        {
            sma = SMA(Period);
            atr = ATR(Period);
        }
    }
    
    protected override void OnBarUpdate()
    {
        if (CurrentBar < Period) return;
        
        double middle = sma[0];
        double band = atr[0] * Multiplier;
        
        Values[0][0] = middle + band; // Upper
        Values[1][0] = middle;         // Middle
        Values[2][0] = middle - band;  // Lower
    }
}
\`\`\`

---

## Adding Visual Enhancements

### Colored Plots Based on Conditions

\`\`\`csharp
protected override void OnBarUpdate()
{
    double value = CalculateValue();
    Value[0] = value;
    
    // Color based on direction
    if (value > Value[1])
        PlotBrushes[0][0] = Brushes.Green;
    else if (value < Value[1])
        PlotBrushes[0][0] = Brushes.Red;
    else
        PlotBrushes[0][0] = Brushes.Gray;
}
\`\`\`

### Drawing Objects

\`\`\`csharp
protected override void OnBarUpdate()
{
    // Draw arrow on signal
    if (CrossAbove(fastMA, slowMA, 1))
    {
        Draw.ArrowUp(this, "BuySignal" + CurrentBar, true, 0, Low[0] - TickSize * 2, Brushes.Green);
    }
    
    // Draw horizontal line
    if (IsFirstTickOfBar)
    {
        Draw.HorizontalLine(this, "SupportLevel", Close[0], Brushes.Blue);
    }
}
\`\`\`

---

## Adding Alerts

\`\`\`csharp
[NinjaScriptProperty]
[Display(Name = "Enable Alerts", GroupName = "Alerts")]
public bool EnableAlerts { get; set; }

protected override void OnBarUpdate()
{
    if (CrossAbove(rsi, 30, 1))
    {
        if (EnableAlerts && State == State.Realtime)
        {
            Alert("RSIOversold", Priority.High, "RSI crossed above 30", 
                  NinjaTrader.Core.Globals.InstallDir + @"\sounds\Alert1.wav",
                  10, Brushes.Green, Brushes.White);
        }
    }
}
\`\`\`

---

## Multi-Timeframe Indicators

\`\`\`csharp
protected override void OnStateChange()
{
    if (State == State.Configure)
    {
        AddDataSeries(BarsPeriodType.Day, 1);
    }
}

protected override void OnBarUpdate()
{
    if (BarsInProgress == 1) // Daily series
    {
        // Calculate daily values
        dailyHigh = High[0];
        dailyLow = Low[0];
    }
    
    if (BarsInProgress == 0) // Primary series
    {
        // Use daily values in primary timeframe
        Value[0] = (dailyHigh + dailyLow) / 2;
    }
}
\`\`\`

---

## Best Practices

1. **Always check CurrentBar** before accessing historical data
2. **Initialize indicators in DataLoaded** state
3. **Use meaningful property names** for user clarity
4. **Add descriptions** to help users understand parameters
5. **Test thoroughly** with different symbols and timeframes

---

## Publishing Your Indicator

Once complete, you can:
- Share with the NinjaTrader community
- Sell through the NinjaTrader ecosystem
- Use in your own strategies

For strategy automation, connect your indicators to [TradeHook](https://tradehook.org) for webhook-based execution.
`
  },
  {
    slug: 'advanced-ninjascript-multi-timeframe-analysis',
    title: 'Advanced NinjaScript: Multi-Timeframe Analysis & Data Series',
    description: 'Master advanced NinjaScript techniques including multi-timeframe analysis, secondary data series, and BarsInProgress for sophisticated trading strategies.',
    keywords: 'ninjascript multi timeframe, ninjascript data series, advanced ninjatrader, BarsInProgress, multi-timeframe strategy',
    category: 'ninjascript',
    author: 'TradeHook Team',
    publishedAt: '2026-01-02',
    readingTime: 16,
    featured: false,
    content: `
## Mastering Multi-Timeframe Analysis in NinjaScript

Professional traders rarely make decisions based on a single timeframe. This advanced guide covers NinjaScript's powerful multi-timeframe capabilities, enabling you to build strategies that analyze multiple data series simultaneously.

---

## Understanding Data Series

In NinjaScript, each timeframe or instrument is a separate "data series." Your primary chart is BarsInProgress = 0, and additional series are numbered sequentially.

\`\`\`csharp
protected override void OnStateChange()
{
    if (State == State.Configure)
    {
        // Add 15-minute series (BarsInProgress = 1)
        AddDataSeries(BarsPeriodType.Minute, 15);
        
        // Add daily series (BarsInProgress = 2)
        AddDataSeries(BarsPeriodType.Day, 1);
        
        // Add different instrument (BarsInProgress = 3)
        AddDataSeries("NQ 03-26", BarsPeriodType.Minute, 5);
    }
}
\`\`\`

---

## BarsInProgress Explained

\`OnBarUpdate()\` is called for **each** data series when a new bar completes. Use \`BarsInProgress\` to determine which series triggered the call:

\`\`\`csharp
protected override void OnBarUpdate()
{
    switch (BarsInProgress)
    {
        case 0: // Primary series (e.g., 5-min)
            ProcessPrimaryBars();
            break;
        case 1: // Secondary series (e.g., 15-min)
            ProcessSecondaryBars();
            break;
        case 2: // Tertiary series (e.g., Daily)
            ProcessDailyBars();
            break;
    }
}
\`\`\`

---

## Accessing Data Across Series

Use indexed arrays to access data from different series:

| Array | Description |
|-------|-------------|
| \`Opens[n]\` | Open prices for series n |
| \`Highs[n]\` | High prices for series n |
| \`Lows[n]\` | Low prices for series n |
| \`Closes[n]\` | Close prices for series n |
| \`Volumes[n]\` | Volume for series n |
| \`Times[n]\` | Timestamps for series n |
| \`CurrentBars[n]\` | Current bar index for series n |

\`\`\`csharp
// Access daily close from 5-minute chart
double dailyClose = Closes[2][0]; // Series 2, current bar

// Access yesterday's high
double yesterdayHigh = Highs[2][1]; // Series 2, 1 bar ago
\`\`\`

---

## Practical Example: Daily Bias Strategy

This strategy uses daily trend direction to filter intraday entries:

\`\`\`csharp
public class DailyBiasStrategy : Strategy
{
    private SMA dailySMA;
    private SMA intradaySMA;
    private bool dailyBullish;
    private bool dailyBearish;
    
    protected override void OnStateChange()
    {
        if (State == State.SetDefaults)
        {
            Name = "Daily Bias Intraday";
            Calculate = Calculate.OnBarClose;
        }
        else if (State == State.Configure)
        {
            // Add daily series
            AddDataSeries(BarsPeriodType.Day, 1);
        }
        else if (State == State.DataLoaded)
        {
            // SMA on daily series
            dailySMA = SMA(Closes[1], 50);
            
            // SMA on primary (intraday) series
            intradaySMA = SMA(20);
        }
    }
    
    protected override void OnBarUpdate()
    {
        // Process daily bars to determine bias
        if (BarsInProgress == 1)
        {
            if (CurrentBars[1] < 50) return;
            
            dailyBullish = Closes[1][0] > dailySMA[0];
            dailyBearish = Closes[1][0] < dailySMA[0];
            return;
        }
        
        // Process intraday bars for entries
        if (BarsInProgress == 0)
        {
            if (CurrentBars[0] < 20) return;
            
            // Long entries only in daily uptrend
            if (dailyBullish && CrossAbove(Close, intradaySMA, 1))
            {
                EnterLong("Trend Long");
            }
            
            // Short entries only in daily downtrend
            if (dailyBearish && CrossBelow(Close, intradaySMA, 1))
            {
                EnterShort("Trend Short");
            }
        }
    }
}
\`\`\`

---

## Synchronization Considerations

Different timeframes update at different rates. Handle this carefully:

\`\`\`csharp
protected override void OnBarUpdate()
{
    // Ensure all series have enough bars
    if (CurrentBars[0] < 20 || CurrentBars[1] < 50 || CurrentBars[2] < 10)
        return;
    
    // Now safe to access all series
}
\`\`\`

---

## Performance Optimization

### Cache Indicator Values

\`\`\`csharp
private double cachedDailyTrend;

protected override void OnBarUpdate()
{
    if (BarsInProgress == 1) // Daily
    {
        // Calculate once per day
        cachedDailyTrend = dailySMA[0];
    }
    
    if (BarsInProgress == 0) // Intraday
    {
        // Use cached value instead of recalculating
        if (Close[0] > cachedDailyTrend)
        {
            // Bullish bias
        }
    }
}
\`\`\`

### Limit Calculations

\`\`\`csharp
// Only calculate on primary series close
if (BarsInProgress != 0) return;

// Skip if not first tick of bar (for Calculate.OnEachTick)
if (!IsFirstTickOfBar) return;
\`\`\`

---

## Multi-Instrument Correlation

Analyze relationships between instruments:

\`\`\`csharp
protected override void OnStateChange()
{
    if (State == State.Configure)
    {
        // Add correlated instrument
        AddDataSeries("NQ 03-26", BarsPeriodType.Minute, 5);
    }
}

protected override void OnBarUpdate()
{
    if (BarsInProgress == 0) // ES
    {
        double esChange = (Close[0] - Close[1]) / Close[1];
        double nqChange = (Closes[1][0] - Closes[1][1]) / Closes[1][1];
        
        // Divergence detection
        if (esChange > 0 && nqChange < 0)
        {
            // ES up, NQ down - potential divergence
        }
    }
}
\`\`\`

---

## Best Practices

1. **Always check CurrentBars** for all series before accessing data
2. **Process each series separately** in OnBarUpdate
3. **Cache values** when possible to improve performance
4. **Test thoroughly** with historical data across different market conditions
5. **Document your logic** for future maintenance

---

## Connecting to TradeHook

Multi-timeframe strategies can be automated through [TradeHook](https://tradehook.org):

1. Generate signals from your NinjaScript strategy
2. Send webhooks to TradeHook
3. Execute on Tradovate with redundancy

This adds a layer of reliability to your sophisticated multi-timeframe systems.
`
  },
  {
    slug: 'position-sizing-futures-traders-guide',
    title: 'Position Sizing for Futures Traders: Complete Guide',
    description: 'Master position sizing for futures trading. Learn fixed dollar, percentage, and volatility-based methods to protect your capital and maximize returns.',
    keywords: 'futures position sizing, how to size futures trades, position size calculator, risk per trade, futures risk management',
    category: 'risk-management',
    author: 'TradeHook Team',
    publishedAt: '2026-01-02',
    readingTime: 12,
    featured: true,
    content: `
## Why Position Sizing Matters More Than Entry Timing

Ask any professional trader what separates profitable traders from the rest, and position sizing will be near the top of the list. You can have a winning strategy with a 60% win rate and still blow up your account with poor position sizing. Conversely, a modest 45% win rate strategy can be highly profitable with proper risk management.

This guide covers the essential position sizing methods every futures trader needs to master.

---

## The Mathematics of Ruin

Before diving into methods, understand why position sizing matters:

| Loss | Gain Needed to Recover |
|------|------------------------|
| 10% | 11.1% |
| 20% | 25% |
| 30% | 42.9% |
| 40% | 66.7% |
| 50% | 100% |
| 75% | 300% |

A 50% drawdown requires a 100% gain just to break even. This is why protecting capital is paramount.

---

## Method 1: Fixed Dollar Risk

The simplest approach—risk a fixed dollar amount per trade.

**Formula:**
\`\`\`
Contracts = Dollar Risk / (Stop Distance × Point Value)
\`\`\`

**Example (ES Futures):**
- Account: $50,000
- Risk per trade: $500
- Stop distance: 10 points
- ES point value: $50

\`\`\`
Contracts = $500 / (10 × $50) = $500 / $500 = 1 contract
\`\`\`

**Pros:**
- Simple to calculate
- Consistent dollar risk
- Easy to track

**Cons:**
- Doesn't scale with account growth
- Ignores market volatility

---

## Method 2: Percentage of Equity

Risk a fixed percentage of your account on each trade.

**Formula:**
\`\`\`
Dollar Risk = Account Balance × Risk Percentage
Contracts = Dollar Risk / (Stop Distance × Point Value)
\`\`\`

**Example:**
- Account: $50,000
- Risk percentage: 1%
- Dollar risk: $50,000 × 0.01 = $500
- Stop distance: 8 points (ES)

\`\`\`
Contracts = $500 / (8 × $50) = $500 / $400 = 1.25 → 1 contract
\`\`\`

**The 1-2% Rule:**
Most professionals risk 1-2% per trade. This allows for:
- 10 consecutive losses = 10-20% drawdown (recoverable)
- Room for losing streaks without account destruction
- Psychological sustainability

---

## Method 3: Volatility-Based (ATR Method)

Adjust position size based on current market volatility.

**Formula:**
\`\`\`
Stop Distance = ATR × Multiplier
Contracts = Dollar Risk / (Stop Distance × Point Value)
\`\`\`

**Example:**
- Account: $50,000
- Risk: 1% = $500
- 14-period ATR: 15 points
- ATR multiplier: 2
- Stop distance: 15 × 2 = 30 points

\`\`\`
Contracts = $500 / (30 × $50) = $500 / $1,500 = 0.33 → 0 contracts (too risky)
\`\`\`

In high volatility, this method naturally reduces position size, protecting you during turbulent markets.

---

## Method 4: Kelly Criterion

Mathematically optimal sizing based on your edge:

**Formula:**
\`\`\`
Kelly % = W - [(1-W) / R]

Where:
W = Win rate (decimal)
R = Average win / Average loss
\`\`\`

**Example:**
- Win rate: 55% (0.55)
- Average win: $600
- Average loss: $400
- R = 600/400 = 1.5

\`\`\`
Kelly % = 0.55 - [(1-0.55) / 1.5] = 0.55 - 0.30 = 0.25 = 25%
\`\`\`

**Important:** Full Kelly is extremely aggressive. Most traders use "Half Kelly" or "Quarter Kelly" for more conservative sizing.

---

## Position Sizing by Futures Contract

| Contract | Symbol | Point Value | Tick Size | Tick Value |
|----------|--------|-------------|-----------|------------|
| E-mini S&P 500 | ES | $50 | 0.25 | $12.50 |
| E-mini NASDAQ | NQ | $20 | 0.25 | $5.00 |
| E-mini Dow | YM | $5 | 1.00 | $5.00 |
| Crude Oil | CL | $1,000 | 0.01 | $10.00 |
| Gold | GC | $100 | 0.10 | $10.00 |
| Micro E-mini S&P | MES | $5 | 0.25 | $1.25 |

---

## Common Position Sizing Mistakes

### 1. Risking Too Much Per Trade
Even with a 60% win rate, risking 10% per trade can lead to ruin during inevitable losing streaks.

### 2. Not Adjusting for Volatility
Using the same position size in calm and volatile markets exposes you to outsized risk.

### 3. Ignoring Correlation
Trading multiple correlated positions (ES, NQ, YM simultaneously) multiplies your effective risk.

### 4. Revenge Sizing
Doubling position size after losses to "make it back" is a fast path to account destruction.

---

## Implementing in Your Trading

### Manual Calculation
Use our [Position Calculator](/calculator) before each trade.

### Automated Sizing
Implement position sizing in your NinjaScript or Pine Script strategies:

**NinjaScript:**
\`\`\`csharp
int contracts = (int)Math.Floor(accountRisk / (stopTicks * TickSize * Instrument.MasterInstrument.PointValue));
EnterLong(contracts, "Sized Entry");
\`\`\`

**Pine Script:**
\`\`\`pine
riskAmount = strategy.equity * 0.01
stopDistance = close - stopPrice
qty = math.floor(riskAmount / (stopDistance * syminfo.pointvalue))
strategy.entry("Long", strategy.long, qty=qty)
\`\`\`

---

## Position Sizing Checklist

- [ ] Define maximum risk per trade (1-2% recommended) — see our detailed guide on [The 1% Rule for Trading Risk](/blog/one-percent-rule-trading-risk)
- [ ] Calculate position size BEFORE entering using our [Position Calculator](/calculator)
- [ ] Adjust for current volatility
- [ ] Account for correlated positions
- [ ] Never increase size after losses
- [ ] Review and adjust as account grows

---

## Automate Your Risk Management

[TradeHook](https://tradehook.org) can enforce position limits automatically:
- Set maximum contracts per trade
- Define daily loss limits
- Implement account-wide risk controls

Proper position sizing, combined with automated execution, creates a robust trading system that can weather any market condition.
`
  },
  {
    slug: 'how-to-set-stop-losses-that-work',
    title: 'How to Set Stop Losses That Actually Work',
    description: 'Learn effective stop loss strategies for trading. Discover technical, volatility-based, and time-based stops that protect capital without premature exits.',
    keywords: 'stop loss strategy, where to place stop loss, stop loss trading, stop loss techniques, trailing stop, ATR stop loss',
    category: 'risk-management',
    author: 'TradeHook Team',
    publishedAt: '2026-01-02',
    readingTime: 11,
    featured: true,
    content: `
## The Purpose of a Stop Loss

A stop loss is your predefined exit point that limits losses on a trade. It's not just about cutting losses—it's about defining your risk before you enter, allowing you to size positions appropriately and trade with confidence.

Poorly placed stops get triggered by normal market noise, while well-placed stops protect capital and let winners run.

---

## Stop Loss Placement Methods

### 1. Technical Stop (Support/Resistance)

Place stops beyond key technical levels:

**For Long Positions:**
- Below recent swing low
- Below support level
- Below moving average

**For Short Positions:**
- Above recent swing high
- Above resistance level
- Above moving average

**Example:**
If entering long at $100 with support at $97, place stop at $96.50 (below support with buffer).

---

### 2. Volatility-Based Stop (ATR)

Use Average True Range to set stops based on current volatility:

**Formula:**
\`\`\`
Stop Price = Entry Price - (ATR × Multiplier)
\`\`\`

**Common Multipliers:**
- Conservative: 1.5 × ATR
- Standard: 2.0 × ATR
- Wide: 3.0 × ATR

**Example:**
- Entry: $100
- 14-period ATR: $2.50
- Multiplier: 2.0
- Stop: $100 - ($2.50 × 2) = $95

**Advantages:**
- Adapts to market conditions
- Wider in volatile markets (fewer false stops)
- Tighter in calm markets (protects gains)

---

### 3. Percentage-Based Stop

Simple fixed percentage from entry:

\`\`\`
Stop Price = Entry Price × (1 - Stop Percentage)
\`\`\`

**Common Percentages:**
- Day trading: 0.5-1%
- Swing trading: 2-5%
- Position trading: 5-10%

---

### 4. Time-Based Stop

Exit if the trade doesn't work within a timeframe:

- **Intraday**: Exit if not profitable within 30-60 minutes
- **Swing**: Exit if not profitable within 2-3 days
- **End of day**: Close all positions before market close

Time stops prevent capital from being tied up in stagnant trades.

---

## Trailing Stops

Trailing stops lock in profits as the trade moves in your favor:

### Fixed Trailing Stop
\`\`\`
New Stop = Current Price - Fixed Amount
\`\`\`

### ATR Trailing Stop
\`\`\`
New Stop = Current Price - (ATR × Multiplier)
\`\`\`

### Chandelier Exit
Trails from the highest high:
\`\`\`
Stop = Highest High (N periods) - (ATR × Multiplier)
\`\`\`

---

## Stop Loss Mistakes That Kill Accounts

### 1. Stops Too Tight
**Problem:** Normal market noise triggers stops before the trade can work.
**Solution:** Use ATR-based stops that account for volatility.

### 2. Stops Too Wide
**Problem:** Large losses when stopped out; poor risk/reward.
**Solution:** If your stop requires more risk than your rules allow, skip the trade.

### 3. Moving Stops Further Away
**Problem:** Hoping the trade will recover; losses compound.
**Solution:** Never move stops against your position. Only trail in your favor.

### 4. No Stop at All
**Problem:** "I'll exit manually" leads to emotional decisions and catastrophic losses.
**Solution:** Always use hard stops in the market.

### 5. Round Number Stops
**Problem:** Everyone places stops at $100, $50, etc. Market makers hunt these levels.
**Solution:** Place stops slightly beyond round numbers.

---

## Implementing Stops in Code

### Pine Script
\`\`\`pine
//@version=5
strategy("ATR Stop Strategy", overlay=true)

atrValue = ta.atr(14)
atrMultiplier = 2.0

if ta.crossover(ta.sma(close, 10), ta.sma(close, 30))
    stopPrice = close - (atrValue * atrMultiplier)
    strategy.entry("Long", strategy.long)
    strategy.exit("Stop", "Long", stop=stopPrice)
\`\`\`

### NinjaScript
\`\`\`csharp
protected override void OnBarUpdate()
{
    if (CrossAbove(SMA(10), SMA(30), 1))
    {
        double stopPrice = Close[0] - (ATR(14)[0] * 2.0);
        EnterLong();
        SetStopLoss(CalculationMode.Price, stopPrice);
    }
}
\`\`\`

---

## Stop Loss Checklist

- [ ] Determine stop BEFORE entering the trade
- [ ] Use technical levels or volatility-based methods
- [ ] Ensure stop distance allows proper position sizing
- [ ] Place stops beyond obvious levels (avoid round numbers)
- [ ] Never move stops against your position
- [ ] Consider trailing stops for trend trades
- [ ] Use hard stops, not mental stops

---

## Automate Your Stops

[TradeHook](https://tradehook.org) ensures your stops are always in place:
- Automatic stop loss orders on every entry
- Trailing stop automation
- Bracket orders (stop + target)

Never miss a stop due to internet issues or emotional hesitation.
`
  },
  {
    slug: 'risk-reward-ratio-explained',
    title: 'Risk-Reward Ratio Explained: Finding Your Edge',
    description: 'Understand risk-reward ratio and R-multiples for trading. Learn to calculate expectancy and find the optimal balance for your trading strategy.',
    keywords: 'risk reward ratio, risk to reward trading, r multiple trading, trading expectancy, risk reward calculator',
    category: 'risk-management',
    author: 'TradeHook Team',
    publishedAt: '2026-01-02',
    readingTime: 10,
    featured: false,
    content: `
## What is Risk-Reward Ratio?

Risk-reward ratio (R:R) compares your potential loss to your potential gain on a trade. A 1:3 R:R means you're risking $1 to potentially make $3.

**Formula:**
\`\`\`
R:R = Potential Profit / Potential Loss
\`\`\`

**Example:**
- Entry: $100
- Stop loss: $95 (risk = $5)
- Target: $115 (reward = $15)
- R:R = $15 / $5 = 3:1

---

## Understanding R-Multiples

R-multiples express trade results in terms of initial risk:

| Trade Result | R-Multiple |
|--------------|------------|
| Hit stop loss | -1R |
| Break even | 0R |
| Hit 1:1 target | +1R |
| Hit 1:2 target | +2R |
| Hit 1:3 target | +3R |

Thinking in R-multiples normalizes results across different position sizes and markets.

---

## The Win Rate vs R:R Tradeoff

Higher R:R targets mean lower win rates. Here's what's needed to break even:

| R:R Ratio | Required Win Rate |
|-----------|-------------------|
| 1:1 | 50% |
| 1:2 | 33% |
| 1:3 | 25% |
| 1:4 | 20% |
| 1:5 | 17% |

A 1:3 R:R strategy only needs to win 25% of trades to break even (excluding costs).

---

## Calculating Expectancy

Expectancy tells you how much you'll make per dollar risked over time:

**Formula:**
\`\`\`
Expectancy = (Win Rate × Avg Win) - (Loss Rate × Avg Loss)
\`\`\`

**In R-multiples:**
\`\`\`
Expectancy = (Win Rate × Avg R-Win) - (Loss Rate × 1R)
\`\`\`

**Example:**
- Win rate: 40%
- Average winner: 2.5R
- Loss rate: 60%
- Average loser: 1R

\`\`\`
Expectancy = (0.40 × 2.5R) - (0.60 × 1R) = 1.0R - 0.6R = 0.4R
\`\`\`

This strategy makes 0.4R per trade on average—profitable despite losing more often than winning.

---

## Finding Your Optimal R:R

### For Trend Following Strategies
- Lower win rate (30-45%)
- Higher R:R targets (1:2 to 1:5)
- Let winners run, cut losers quickly

### For Mean Reversion Strategies
- Higher win rate (55-70%)
- Lower R:R targets (1:1 to 1:1.5)
- Quick profits, tight stops

### For Scalping
- Very high win rate (65-80%)
- Low R:R (0.5:1 to 1:1)
- High frequency, small gains

---

## R:R in Practice

### Before Entry Checklist
1. Identify entry price
2. Determine stop loss level
3. Calculate risk in dollars
4. Identify target level
5. Calculate potential reward
6. Verify R:R meets your minimum (typically 1:2+)
7. If R:R is unfavorable, skip the trade

### Example Trade Analysis
\`\`\`
Symbol: ES
Entry: 4500
Stop: 4490 (10 points = $500 risk)
Target: 4530 (30 points = $1,500 reward)
R:R = $1,500 / $500 = 3:1 ✓
\`\`\`

---

## Common R:R Mistakes

### 1. Chasing Unrealistic Targets
Setting 1:10 targets sounds great but rarely gets hit. Be realistic about market movement.

### 2. Ignoring Market Structure
Targets should align with technical levels (resistance, support), not arbitrary numbers.

### 3. Moving Targets
Don't reduce targets because you're nervous. Trust your analysis.

### 4. Not Accounting for Costs
Commissions and slippage reduce effective R:R. Factor them in.

---

## Implementing R:R in Your Strategy

### Pine Script
\`\`\`pine
//@version=5
strategy("2:1 R:R Strategy", overlay=true)

riskRewardRatio = 2.0
stopDistance = ta.atr(14) * 2

if ta.crossover(ta.sma(close, 10), ta.sma(close, 30))
    stopPrice = close - stopDistance
    targetPrice = close + (stopDistance * riskRewardRatio)
    strategy.entry("Long", strategy.long)
    strategy.exit("Exit", "Long", stop=stopPrice, limit=targetPrice)
\`\`\`

---

## Track Your R-Multiples

Keep a trading journal recording:
- Initial risk (1R)
- Actual result in R-multiples
- Running expectancy

This reveals your true edge over time and helps optimize your approach.

Automate your R:R-based exits with [TradeHook](https://tradehook.org) for consistent execution.
`
  },
  {
    slug: 'maximum-drawdown-explained',
    title: 'Maximum Drawdown: What It Is and Why It Matters',
    description: 'Understand maximum drawdown and its impact on trading. Learn to calculate, monitor, and manage drawdowns to protect your trading capital.',
    keywords: 'maximum drawdown, drawdown trading, max drawdown explained, trading drawdown, equity curve drawdown',
    category: 'risk-management',
    author: 'TradeHook Team',
    publishedAt: '2026-01-02',
    readingTime: 9,
    featured: false,
    content: `
## What is Drawdown?

Drawdown measures the decline from a peak in your account equity to a subsequent trough. Maximum drawdown (MDD) is the largest peak-to-trough decline over a specific period.

**Formula:**
\`\`\`
Drawdown % = (Peak - Trough) / Peak × 100
\`\`\`

**Example:**
- Account peaks at $50,000
- Declines to $40,000
- Drawdown = ($50,000 - $40,000) / $50,000 = 20%

---

## Why Maximum Drawdown Matters

### 1. Recovery Mathematics

| Drawdown | Recovery Needed |
|----------|----------------|
| 10% | 11.1% |
| 20% | 25% |
| 30% | 42.9% |
| 40% | 66.7% |
| 50% | 100% |

A 50% drawdown requires doubling your remaining capital just to break even.

### 2. Psychological Impact

Large drawdowns cause:
- Loss of confidence
- Revenge trading
- Abandoning strategies at the worst time
- Emotional decision-making

### 3. Capital Preservation

You can't trade without capital. Limiting drawdowns ensures you survive to trade another day.

---

## Acceptable Drawdown Levels

| Strategy Type | Acceptable MDD |
|---------------|----------------|
| Conservative | 5-10% |
| Moderate | 10-20% |
| Aggressive | 20-30% |
| High-risk | 30-50% |

Most professional traders target maximum drawdowns under 20%.

---

## Calculating Drawdown

### From Equity Curve

\`\`\`python
def calculate_max_drawdown(equity_curve):
    peak = equity_curve[0]
    max_dd = 0
    
    for value in equity_curve:
        if value > peak:
            peak = value
        drawdown = (peak - value) / peak
        if drawdown > max_dd:
            max_dd = drawdown
    
    return max_dd * 100
\`\`\`

### Key Metrics

- **Current Drawdown**: Present decline from most recent peak
- **Maximum Drawdown**: Largest historical decline
- **Average Drawdown**: Mean of all drawdown periods
- **Drawdown Duration**: Time spent in drawdown
- **Recovery Time**: Time to reach new equity high

---

## Reducing Drawdown

### 1. Proper Position Sizing
Risk 1-2% per trade maximum. This mathematically limits drawdown potential.

### 2. Diversification
Trade uncorrelated strategies or instruments to smooth equity curve.

### 3. Stop Losses
Always use stops. A single catastrophic loss can create unrecoverable drawdown.

### 4. Drawdown Limits
Set rules like:
- Reduce size by 50% after 10% drawdown
- Stop trading after 15% drawdown
- Review strategy after 20% drawdown

### 5. Correlation Management
Avoid multiple positions in correlated instruments simultaneously.

---

## Drawdown Circuit Breakers

Implement automatic rules:

\`\`\`
Daily Loss Limit: -2% → Stop trading for the day
Weekly Loss Limit: -5% → Reduce position size 50%
Monthly Loss Limit: -10% → Stop trading, review strategy
\`\`\`

---

## Monitoring Drawdown

### In Backtesting
Always check maximum drawdown in strategy results. A strategy with great returns but 60% drawdown is not tradeable.

### In Live Trading
Track daily equity and calculate running drawdown. [TradeHook](https://tradehook.org) provides real-time equity tracking and drawdown alerts.

---

## Drawdown vs. Other Metrics

| Metric | What It Tells You |
|--------|-------------------|
| Net Profit | Total gains | 
| Win Rate | Frequency of winners |
| Sharpe Ratio | Risk-adjusted returns |
| **Max Drawdown** | Worst-case scenario |
| Recovery Factor | Net profit / Max drawdown |

A strategy with $100K profit and 50% drawdown has Recovery Factor of 2.
A strategy with $50K profit and 10% drawdown has Recovery Factor of 5.

The second strategy is often preferable despite lower absolute returns.

---

## Psychological Preparation

Knowing your strategy's expected drawdown helps you:
- Stay calm during losing periods
- Avoid abandoning strategies prematurely
- Size positions appropriately
- Set realistic expectations

If your backtest shows 25% max drawdown, expect to experience it (or worse) in live trading.
`
  },
  {
    slug: 'one-percent-rule-trading-risk',
    title: 'The 1% Rule: Why Most Traders Risk Too Much',
    description: 'Learn why the 1% rule is essential for trading survival. Understand the mathematics of risk and how proper position sizing protects your capital.',
    keywords: '1 percent rule trading, risk per trade, trading risk management, position sizing rule, how much to risk per trade',
    category: 'risk-management',
    author: 'TradeHook Team',
    publishedAt: '2026-01-02',
    readingTime: 8,
    featured: false,
    content: `
## The 1% Rule Explained

The 1% rule states: **Never risk more than 1% of your trading capital on a single trade.**

With a $50,000 account, your maximum risk per trade is $500. This simple rule has saved countless traders from account destruction.

---

## Why 1%?

### The Mathematics of Survival

With 1% risk per trade:
- 10 consecutive losses = 10% drawdown
- 20 consecutive losses = 18% drawdown
- 50 consecutive losses = 39% drawdown

Even an extraordinarily bad streak leaves you with capital to recover.

### Compare to 5% Risk

With 5% risk per trade:
- 10 consecutive losses = 40% drawdown
- 20 consecutive losses = 64% drawdown

A 64% drawdown requires a 178% gain to recover—nearly impossible.

---

## Implementing the 1% Rule

### Step 1: Calculate Dollar Risk
\`\`\`
Dollar Risk = Account Balance × 0.01
\`\`\`

### Step 2: Determine Stop Distance
Based on technical analysis or ATR.

### Step 3: Calculate Position Size
\`\`\`
Position Size = Dollar Risk / (Stop Distance × Point Value)
\`\`\`

### Example
- Account: $25,000
- Risk: 1% = $250
- Stop: 8 points on ES
- Point value: $50

\`\`\`
Contracts = $250 / (8 × $50) = $250 / $400 = 0.625
\`\`\`

Round down to 0 contracts—this trade is too risky for your account size. Either find a tighter stop or skip the trade.

---

## When to Adjust the 1%

### Reduce to 0.5%
- During drawdowns
- In unfamiliar markets
- When learning new strategies
- High volatility periods

### Increase to 2%
- Proven strategy with long track record
- High-confidence setups
- Experienced traders only

**Never exceed 2% per trade.**

---

## The Compounding Effect

### Scenario: Same Strategy, Different Risk

**Strategy Stats:**
- Win rate: 50%
- Average win: 2R
- Average loss: 1R
- 100 trades

**At 1% Risk:**
- Starting: $50,000
- Expected profit: ~$25,000 (50% gain)
- Max drawdown: ~15%

**At 5% Risk:**
- Starting: $50,000
- Could profit more... or
- Likely blow up during inevitable losing streak

The 1% trader survives and compounds. The 5% trader eventually loses everything.

---

## Common Objections

### "1% is too slow"
Compounding 1% gains builds wealth sustainably. Getting rich slowly beats going broke quickly.

### "My win rate is high"
Even 80% win rates have losing streaks. The 1% rule protects you when they occur.

### "I need bigger gains"
Trade more setups, not bigger sizes. Volume × small edge = consistent profits.

---

## Enforcing the Rule

### Manual Trading
- Calculate position size before every trade
- Use our [Position Calculator](/calculator)
- Never override the calculation

### Automated Trading
- Build position sizing into your strategy
- Use [TradeHook](https://tradehook.org) to enforce maximum position limits
- Set daily loss limits as backup

---

## The 1% Rule Checklist

- [ ] Know your account balance
- [ ] Calculate 1% of account
- [ ] Determine stop loss distance
- [ ] Calculate maximum position size using our [Position Calculator](/calculator)
- [ ] Round down, never up
- [ ] If position size is 0, skip the trade
- [ ] Review and adjust as account changes

The 1% rule isn't exciting, but it's the foundation of professional trading. Master it, and you'll outlast 90% of traders who ignore it.

**Related Articles:**
- [Position Sizing for Futures Traders](/blog/position-sizing-futures-traders-guide)
- [How to Set Stop Losses That Work](/blog/how-to-set-stop-losses-that-work)
- [Maximum Drawdown Explained](/blog/maximum-drawdown-explained)
`
  },
  {
    slug: 'trading-correlation-risk',
    title: 'Correlation Risk: Why Diversification Isn\'t Enough',
    description: 'Understand correlation risk in trading. Learn to identify correlated positions, measure portfolio heat, and manage exposure across related instruments.',
    keywords: 'trading correlation, portfolio correlation, correlated trades, correlation risk, portfolio heat',
    category: 'risk-management',
    author: 'TradeHook Team',
    publishedAt: '2026-01-02',
    readingTime: 10,
    featured: false,
    content: `
## What is Correlation Risk?

Correlation risk occurs when multiple positions move together, amplifying gains or losses beyond what you intended. Trading ES, NQ, and YM simultaneously isn't diversification—it's concentrated exposure to U.S. equity markets.

---

## Understanding Correlation

Correlation ranges from -1 to +1:

| Correlation | Meaning |
|-------------|----------|
| +1.0 | Perfect positive (move together) |
| +0.7 to +0.9 | Strong positive |
| +0.3 to +0.7 | Moderate positive |
| -0.3 to +0.3 | Low/no correlation |
| -0.7 to -0.3 | Moderate negative |
| -1.0 | Perfect negative (move opposite) |

---

## Common Correlated Instruments

### Highly Correlated (0.8+)
- ES, NQ, YM (U.S. stock indices)
- EUR/USD, GBP/USD (major forex pairs)
- Gold, Silver (precious metals)
- CL, RB (energy products)

### Moderately Correlated (0.5-0.8)
- ES and bonds (inverse)
- Gold and USD (inverse)
- Tech stocks within same sector

### Low Correlation (<0.3)
- ES and agricultural commodities
- Forex and grains
- Different sector stocks

---

## Portfolio Heat

Portfolio heat measures your total correlated exposure:

\`\`\`
Portfolio Heat = Sum of correlated position risks
\`\`\`

**Example:**
- Long 2 ES contracts (2% risk)
- Long 1 NQ contract (1% risk)
- Long 1 YM contract (1% risk)

All three are highly correlated. Your effective risk isn't 4%—it's closer to 4% on a single bet on U.S. equities rising.

---

## Managing Correlation Risk

### 1. Limit Correlated Exposure
Set maximum exposure per correlation group:
- Max 3% total in equity indices
- Max 2% total in energy
- Max 2% total in metals

### 2. True Diversification
Trade uncorrelated instruments:
- Equity index + Agricultural
- Energy + Forex
- Metals + Bonds

### 3. Correlation-Adjusted Position Sizing
Reduce size when adding correlated positions:

\`\`\`
Adjusted Size = Normal Size × (1 - Existing Correlation Exposure)
\`\`\`

### 4. Hedge Correlated Risk
Use negatively correlated instruments:
- Long ES + Long bonds (partial hedge)
- Long gold + Short USD

---

## Measuring Correlation

### Historical Correlation
Calculate from price data:

\`\`\`python
import pandas as pd

# Calculate 30-day rolling correlation
correlation = es_returns.rolling(30).corr(nq_returns)
\`\`\`

### Correlation Changes
Correlation isn't static:
- Increases during market stress
- "Correlations go to 1 in a crisis"
- Review correlations regularly

---

## Practical Application

### Before Adding a Position
1. Identify correlation with existing positions
2. Calculate total correlated exposure
3. Reduce size if exposure exceeds limits
4. Consider if trade adds true diversification

### Portfolio Review
Weekly, assess:
- Total exposure by correlation group
- Any hidden correlations
- Rebalance if needed

---

## Correlation During Crises

In market crashes:
- Correlations spike toward 1
- "Diversified" portfolios all drop together
- Only truly uncorrelated assets provide protection

This is why cash and position sizing matter more than diversification during extreme events.

---

## Tools for Correlation Analysis

- **TradingView**: Correlation coefficient indicator
- **NinjaTrader**: Multi-instrument analysis
- **Excel/Python**: Custom correlation matrices
- **TradeHook**: Position monitoring across accounts

Understanding correlation transforms you from a trader taking random bets to a portfolio manager with controlled exposure.
`
  },
  {
    slug: 'trading-risk-management-plan-template',
    title: 'Building a Trading Risk Management Plan (Template Included)',
    description: 'Create a comprehensive trading risk management plan. Includes downloadable template with position limits, drawdown rules, and recovery protocols.',
    keywords: 'trading risk management plan, risk management template, trading plan risk, risk rules trading',
    category: 'risk-management',
    author: 'TradeHook Team',
    publishedAt: '2026-01-02',
    readingTime: 11,
    featured: false,
    content: `
## Why You Need a Written Risk Management Plan

A risk management plan removes emotion from critical decisions. When you're in a drawdown, you won't think clearly. Having predetermined rules ensures you act rationally when it matters most.

---

## Components of a Risk Management Plan

### 1. Position Sizing Rules

**Maximum Risk Per Trade:**
- Standard: 1% of account
- Reduced (during drawdown): 0.5% of account
- Maximum: 2% (high-conviction only)

**Position Size Calculation:**
\`\`\`
Contracts = (Account × Risk%) / (Stop Distance × Point Value)
\`\`\`

### 2. Daily Loss Limits

| Limit | Action |
|-------|--------|
| -2% daily | Stop trading for the day |
| -3% daily | Review all open positions |
| -5% daily | Close all positions, no trading tomorrow |

### 3. Weekly/Monthly Limits

| Limit | Action |
|-------|--------|
| -5% weekly | Reduce position size 50% |
| -10% monthly | Stop trading, full strategy review |
| -15% monthly | Pause trading for 2 weeks minimum |

### 4. Drawdown Circuit Breakers

| Drawdown | Action |
|----------|--------|
| 10% | Reduce size to 0.5% risk |
| 15% | Reduce size to 0.25% risk |
| 20% | Stop trading, mandatory review |
| 25% | Consider strategy abandonment |

---

## Recovery Protocols

### After Hitting Daily Limit
1. Close all positions
2. Log all trades with notes
3. Review what went wrong
4. No trading until next session
5. Start next day at reduced size

### After Hitting Weekly Limit
1. Take 1-2 days off
2. Full journal review
3. Identify pattern in losses
4. Resume at 50% normal size
5. Gradually increase over 1-2 weeks

### After Major Drawdown (15%+)
1. Stop all trading immediately
2. Complete strategy audit
3. Paper trade for minimum 2 weeks
4. Resume at 25% normal size
5. Scale up only after proving profitability

---

## Correlation Limits

**Maximum Exposure by Group:**
- Equity indices (ES, NQ, YM): 4% total
- Energy (CL, NG, RB): 3% total
- Metals (GC, SI): 2% total
- Currencies: 3% total
- Agricultural: 2% total

**Total Portfolio Heat:** Maximum 10% at any time

---

## Risk Management Checklist

### Before Each Trade
- [ ] Calculate position size using formula
- [ ] Verify risk is within daily limit
- [ ] Check correlation with existing positions
- [ ] Confirm stop loss is set
- [ ] Document entry reason

### End of Day
- [ ] Log all trades
- [ ] Calculate daily P&L
- [ ] Check against daily limits
- [ ] Review any mistakes
- [ ] Plan for tomorrow

### Weekly Review
- [ ] Calculate weekly P&L
- [ ] Review win rate and R-multiples
- [ ] Check drawdown status
- [ ] Assess correlation exposure
- [ ] Adjust position sizing if needed

### Monthly Review
- [ ] Full performance analysis
- [ ] Compare to plan expectations
- [ ] Review all circuit breaker events
- [ ] Update plan if needed
- [ ] Set goals for next month

---

## Risk Management Plan Template

\`\`\`markdown
# [Your Name] Trading Risk Management Plan

## Account Information
- Starting Capital: $______
- Current Capital: $______
- Risk Per Trade: ____%

## Position Sizing
- Standard Risk: 1%
- Reduced Risk: 0.5%
- Maximum Risk: 2%

## Daily Limits
- Stop Trading: -2%
- Review Positions: -3%
- Close All: -5%

## Weekly Limits
- Reduce Size: -5%
- Strategy Review: -10%

## Monthly Limits
- Pause Trading: -15%
- Major Review: -20%

## Drawdown Rules
- 10% DD: Reduce to 0.5% risk
- 15% DD: Reduce to 0.25% risk
- 20% DD: Stop trading

## Correlation Limits
- Equity Indices: 4% max
- Energy: 3% max
- Metals: 2% max
- Total Heat: 10% max

## Recovery Protocol
[Document your specific steps]

## Signature: _____________ Date: _______
\`\`\`

---

## Implementing Your Plan

### Manual Enforcement
- Print plan and keep visible
- Check limits before each trade
- Log everything

### Automated Enforcement
[TradeHook](https://tradehook.org) can enforce:
- Maximum position sizes
- Daily loss limits
- Correlation exposure limits
- Automatic position closure

Automation removes the temptation to override your rules during emotional moments.

---

## Final Thoughts

Your risk management plan is a living document. Review and update it as you gain experience. The goal isn't to avoid all losses—it's to ensure no single loss or losing streak can end your trading career.

The traders who survive long-term are those who respect risk. Make your plan, follow it religiously, and you'll outlast the majority who trade without one.
`
  }
];

// Helper function to get article by slug
export function getArticleBySlug(slug: string): BlogArticle | undefined {
  return blogArticles.find(article => article.slug === slug);
}

// Helper function to get articles by category
export function getArticlesByCategory(category: string): BlogArticle[] {
  return blogArticles.filter(article => article.category === category);
}

// Helper function to get featured articles
export function getFeaturedArticles(): BlogArticle[] {
  return blogArticles.filter(article => article.featured);
}

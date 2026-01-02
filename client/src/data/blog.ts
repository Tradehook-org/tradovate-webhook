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

Ready to backtest your strategies? Try [PineTest](https://pinetest.manus.space) for free advanced backtesting with Monte Carlo simulation and parameter optimization.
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

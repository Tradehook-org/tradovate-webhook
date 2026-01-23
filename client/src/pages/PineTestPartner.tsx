import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Shield, 
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  FlaskConical,
  BarChart3,
  LineChart,
  Settings,
  TrendingUp,
  Zap,
  Target,
  Activity
} from "lucide-react";
import { Link } from "wouter";
import Footer from "@/components/Footer";
import LanguageSelector from "@/components/LanguageSelector";
import { useSEO } from "@/hooks/useSEO";

export default function PineTestPartner() {
  // SEO meta tags
  useSEO({
    title: "PineTest | TradeHook - Pine Script & NinjaScript Strategy Backtester",
    description: "Backtest Pine Script and NinjaScript trading strategies with historical data. Analyze performance metrics, optimize parameters, and deploy to TradeHook.",
    keywords: "strategy backtester, Pine Script, NinjaScript, backtesting, trading strategies, performance analytics, parameter optimization, Monte Carlo simulation, TradeHook",
    canonicalPath: "/pinetest",
    ogType: "website"
  });

  const pineTestFeatures = [
    {
      icon: FlaskConical,
      title: "Strategy Backtesting",
      description: "Test Pine Script and NinjaScript strategies against historical data with detailed performance metrics."
    },
    {
      icon: BarChart3,
      title: "Performance Analytics",
      description: "Analyze win rate, profit factor, Sharpe ratio, max drawdown, and 20+ other performance metrics."
    },
    {
      icon: Settings,
      title: "Parameter Optimization",
      description: "Find optimal strategy parameters with grid search, genetic algorithms, and walk-forward analysis."
    },
    {
      icon: Activity,
      title: "Monte Carlo Simulation",
      description: "Stress test your strategy with randomized trade sequences to understand risk profiles."
    }
  ];

  const supportedFeatures = [
    "Pine Script v5 strategies",
    "NinjaScript C# strategies",
    "Historical data for ES, NQ, CL, GC, and more",
    "Equity curve visualization",
    "Trade-by-trade analysis",
    "Walk-forward optimization",
    "Sensitivity analysis",
    "Strategy comparison tools"
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer">
              <img src="/images/partners/tradehook-logo.png" alt="TradeHook" className="h-8 w-8" />
              <span className="text-xl font-bold">TradeHook</span>
            </div>
          </Link>
          <nav className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost">Home</Button>
            </Link>
            <LanguageSelector />
            <Link href="/login">
              <Button>
                Sign In
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </nav>
        </div>
      </header>

      {/* PineTest Badge */}
      <section className="border-b border-border/40 bg-gradient-to-r from-teal-900/20 to-gray-900/20 py-8">
        <div className="container">
          <div className="flex flex-col md:flex-row items-center justify-center gap-6">
            <div className="flex items-center gap-3">
              <img src="/images/partners/pinetest-logo.png" alt="PineTest" className="h-12 w-12" />
              <span className="text-2xl font-bold text-teal-400">PineTest</span>
            </div>
            <div className="text-center md:text-left">
              <p className="text-lg font-semibold text-teal-400">Professional Strategy Backtester</p>
              <p className="text-sm text-muted-foreground">Test before you trade with confidence</p>
            </div>
          </div>
        </div>
      </section>

      {/* Hero Section */}
      <section className="container py-16 md:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-12 md:grid-cols-2 items-center">
            {/* Left - Content */}
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-500/10 border border-teal-500/30 rounded-full text-teal-400 text-sm mb-6">
                <img src="/images/partners/pinetest-logo.png" alt="PineTest" className="w-4 h-4" />
                Strategy Testing Platform
              </div>
              
              <h1 className="text-4xl md:text-5xl font-bold mb-6">
                PineTest
                <span className="block text-teal-400 mt-2">Backtest with Confidence</span>
              </h1>
              
              <p className="text-lg text-muted-foreground mb-6">
                The professional-grade backtesting platform for Pine Script and NinjaScript strategies. 
                Test your algorithms against historical data before risking real capital.
              </p>
              
              <ul className="space-y-3 mb-8">
                {supportedFeatures.slice(0, 4).map((feature, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-col sm:flex-row gap-4">
                <a 
                  href="https://pinetest.tradehook.org" 
                  target="_blank" 
                  rel="noopener noreferrer"
                >
                  <Button size="lg" className="bg-teal-500 hover:bg-teal-600 text-white w-full sm:w-auto">
                    Launch PineTest
                    <ExternalLink className="ml-2 h-5 w-5" />
                  </Button>
                </a>
                <Link href="/login">
                  <Button size="lg" variant="outline" className="w-full sm:w-auto">
                    Connect to TradeHook
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
              </div>
            </div>
            
            {/* Right - Visual */}
            <div className="flex justify-center">
              <div className="relative w-full max-w-lg">
                <div className="absolute inset-0 bg-gradient-to-r from-teal-500/20 to-cyan-500/20 rounded-2xl blur-3xl"></div>
                <div className="relative bg-gray-800/50 border border-gray-700 rounded-2xl p-8">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-gray-900/50 rounded-lg p-4 text-center">
                      <TrendingUp className="w-8 h-8 text-green-400 mx-auto mb-2" />
                      <div className="text-2xl font-bold text-white">67.3%</div>
                      <div className="text-xs text-gray-400">Win Rate</div>
                    </div>
                    <div className="bg-gray-900/50 rounded-lg p-4 text-center">
                      <Target className="w-8 h-8 text-teal-400 mx-auto mb-2" />
                      <div className="text-2xl font-bold text-white">2.14</div>
                      <div className="text-xs text-gray-400">Profit Factor</div>
                    </div>
                    <div className="bg-gray-900/50 rounded-lg p-4 text-center">
                      <BarChart3 className="w-8 h-8 text-blue-400 mx-auto mb-2" />
                      <div className="text-2xl font-bold text-white">1.87</div>
                      <div className="text-xs text-gray-400">Sharpe Ratio</div>
                    </div>
                    <div className="bg-gray-900/50 rounded-lg p-4 text-center">
                      <Activity className="w-8 h-8 text-amber-400 mx-auto mb-2" />
                      <div className="text-2xl font-bold text-white">-8.2%</div>
                      <div className="text-xs text-gray-400">Max Drawdown</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="border-y border-border/40 bg-muted/30 py-16">
        <div className="container">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <h2 className="mb-4 text-3xl font-bold">Powerful Backtesting Tools</h2>
            <p className="text-muted-foreground">
              Everything you need to validate and optimize your trading strategies
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {pineTestFeatures.map((feature, index) => (
              <Card key={index} className="border-border/50 bg-card/50">
                <CardHeader>
                  <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-teal-500/10">
                    <feature.icon className="h-6 w-6 text-teal-500" />
                  </div>
                  <CardTitle className="text-lg">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-sm">
                    {feature.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16">
        <div className="container">
          <div className="mx-auto max-w-4xl">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">From Backtest to Live Trading</h2>
              <p className="text-muted-foreground">
                Validate your strategy, then deploy it with TradeHook
              </p>
            </div>
            
            <div className="grid md:grid-cols-4 gap-6">
              {[
                { step: 1, title: "Write Strategy", desc: "Create your Pine Script or NinjaScript strategy" },
                { step: 2, title: "Backtest", desc: "Test against historical data on PineTest" },
                { step: 3, title: "Optimize", desc: "Fine-tune parameters for best performance" },
                { step: 4, title: "Deploy", desc: "Connect to TradeHook for live execution" }
              ].map((item) => (
                <div key={item.step} className="text-center">
                  <div className="w-12 h-12 rounded-full bg-teal-500/20 border-2 border-teal-500 flex items-center justify-center mx-auto mb-4">
                    <span className="text-teal-400 font-bold">{item.step}</span>
                  </div>
                  <h3 className="text-white font-semibold mb-2">{item.title}</h3>
                  <p className="text-gray-400 text-sm">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Supported Languages */}
      <section className="border-t border-border/40 bg-primary/5 py-16">
        <div className="container">
          <div className="mx-auto max-w-4xl">
            <div className="grid md:grid-cols-2 gap-12">
              {/* Pine Script */}
              <Card className="border-blue-500/20 bg-blue-500/5">
                <CardHeader>
                  <div className="flex items-center gap-3 mb-2">
                    <LineChart className="h-8 w-8 text-blue-400" />
                    <CardTitle>Pine Script</CardTitle>
                  </div>
                  <CardDescription>
                    TradingView's powerful scripting language for indicators and strategies
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    <li className="flex items-center gap-2 text-sm">
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                      Pine Script v5 support
                    </li>
                    <li className="flex items-center gap-2 text-sm">
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                      Built-in indicator functions
                    </li>
                    <li className="flex items-center gap-2 text-sm">
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                      Strategy entry/exit parsing
                    </li>
                    <li className="flex items-center gap-2 text-sm">
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                      Sample strategies included
                    </li>
                  </ul>
                </CardContent>
              </Card>
              
              {/* NinjaScript */}
              <Card className="border-orange-500/20 bg-orange-500/5">
                <CardHeader>
                  <div className="flex items-center gap-3 mb-2">
                    <Zap className="h-8 w-8 text-orange-400" />
                    <CardTitle>NinjaScript</CardTitle>
                  </div>
                  <CardDescription>
                    NinjaTrader's C#-based scripting for professional algorithmic trading
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    <li className="flex items-center gap-2 text-sm">
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                      NinjaTrader 8 compatible
                    </li>
                    <li className="flex items-center gap-2 text-sm">
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                      C# syntax highlighting
                    </li>
                    <li className="flex items-center gap-2 text-sm">
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                      OnBarUpdate execution
                    </li>
                    <li className="flex items-center gap-2 text-sm">
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                      NinjaTrader Ecosystem partner
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="mb-4 text-3xl font-bold">Start Backtesting Today</h2>
            <p className="mb-8 text-muted-foreground">
              Test your strategies for free. When you're ready to go live, 
              connect to TradeHook for automated execution.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a 
                href="https://pinetest.tradehook.org" 
                target="_blank" 
                rel="noopener noreferrer"
              >
                <Button size="lg" className="bg-teal-500 hover:bg-teal-600 text-white w-full sm:w-auto">
                  Launch PineTest
                  <ExternalLink className="ml-2 h-5 w-5" />
                </Button>
              </a>
              <Link href="/pinemart">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  Browse Strategies
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
}

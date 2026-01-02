import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Shield, 
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Radio,
  BarChart3,
  Clock,
  Globe,
  Zap,
  TrendingUp,
  Database,
  Activity
} from "lucide-react";
import { Link } from "wouter";
import Footer from "@/components/Footer";
import LanguageSelector from "@/components/LanguageSelector";
import { useSEO } from "@/hooks/useSEO";

export default function KinetickPartner() {
  // SEO meta tags
  useSEO({
    title: "Kinetick Market Data | TradeHook - Real-Time Futures & Stock Data",
    description: "Get real-time market data for futures, stocks, and forex with Kinetick. Free EOD data for backtesting, seamless NinjaTrader integration for live trading.",
    keywords: "Kinetick, market data, real-time quotes, futures data, stock data, forex data, NinjaTrader, trading data, tick data, CME, NYSE, NASDAQ",
    canonicalPath: "/kinetick",
    ogType: "website"
  });

  const kinetickFeatures = [
    {
      icon: Radio,
      title: "Real-Time Streaming",
      description: "Unfiltered, tick-by-tick market data streaming directly to your trading platform with minimal latency."
    },
    {
      icon: Globe,
      title: "Global Markets",
      description: "Access futures, forex, stocks, and options data from exchanges worldwide including CME, NYSE, NASDAQ, and more."
    },
    {
      icon: Clock,
      title: "Free EOD Data",
      description: "End-of-day historical data included free for backtesting and analysis without additional subscription costs."
    },
    {
      icon: Zap,
      title: "NinjaTrader Native",
      description: "Seamlessly integrated with NinjaTrader platform for instant setup and reliable connectivity."
    }
  ];

  const marketCoverage = [
    { market: "Futures", exchanges: "CME, CBOT, NYMEX, COMEX, ICE", icon: TrendingUp },
    { market: "Stocks", exchanges: "NYSE, NASDAQ, AMEX", icon: BarChart3 },
    { market: "Forex", exchanges: "Major & Minor Pairs", icon: Globe },
    { market: "Options", exchanges: "OPRA (All US Exchanges)", icon: Activity }
  ];

  const pricingTiers = [
    {
      name: "Free EOD",
      price: "$0",
      period: "/month",
      features: [
        "End-of-day historical data",
        "Perfect for backtesting",
        "All futures symbols",
        "NinjaTrader integration"
      ]
    },
    {
      name: "Futures Basic",
      price: "$45",
      period: "/month",
      features: [
        "Real-time futures data",
        "CME, CBOT, NYMEX, COMEX",
        "Tick-by-tick streaming",
        "Level 1 quotes"
      ],
      popular: true
    },
    {
      name: "Full Package",
      price: "$77",
      period: "/month",
      features: [
        "All futures exchanges",
        "NYSE, NASDAQ, AMEX stocks",
        "Forex pairs",
        "Level 2 market depth"
      ]
    }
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

      {/* Kinetick Badge */}
      <section className="border-b border-border/40 bg-gradient-to-r from-green-900/20 to-gray-900/20 py-8">
        <div className="container">
          <div className="flex flex-col md:flex-row items-center justify-center gap-6">
            <div className="flex items-center gap-3">
              <Radio className="h-12 w-12 text-green-400" />
              <span className="text-2xl font-bold text-green-400">Kinetick</span>
            </div>
            <div className="text-center md:text-left">
              <p className="text-lg font-semibold text-green-400">NinjaTrader's Market Data Provider</p>
              <p className="text-sm text-muted-foreground">Real-time quotes for demanding traders</p>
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
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-500/10 border border-green-500/30 rounded-full text-green-400 text-sm mb-6">
                <Radio className="w-4 h-4" />
                Professional Market Data
              </div>
              
              <h1 className="text-4xl md:text-5xl font-bold mb-6">
                Kinetick
                <span className="block text-green-400 mt-2">Real-Time Market Data</span>
              </h1>
              
              <p className="text-lg text-muted-foreground mb-6">
                Unfiltered, real-time quotes for stocks, futures, and forex that exceed the expectations 
                of the world's most demanding traders. Native integration with NinjaTrader.
              </p>
              
              <ul className="space-y-3 mb-8">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Free end-of-day data for backtesting</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Tick-by-tick real-time streaming</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Futures, stocks, forex, and options coverage</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Seamless NinjaTrader integration</span>
                </li>
              </ul>

              <div className="flex flex-col sm:flex-row gap-4">
                <a 
                  href="https://kinetick.com" 
                  target="_blank" 
                  rel="noopener noreferrer"
                >
                  <Button size="lg" className="bg-green-500 hover:bg-green-600 text-white w-full sm:w-auto">
                    Get Kinetick
                    <ExternalLink className="ml-2 h-5 w-5" />
                  </Button>
                </a>
                <Link href="/ninjatrader">
                  <Button size="lg" variant="outline" className="w-full sm:w-auto">
                    NinjaTrader Platform
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
              </div>
            </div>
            
            {/* Right - Visual */}
            <div className="flex justify-center">
              <div className="relative w-full max-w-lg">
                <div className="absolute inset-0 bg-gradient-to-r from-green-500/20 to-emerald-500/20 rounded-2xl blur-3xl"></div>
                <div className="relative bg-gray-800/50 border border-gray-700 rounded-2xl p-6">
                  <div className="space-y-4">
                    {/* Simulated data feed */}
                    <div className="flex items-center justify-between p-3 bg-gray-900/50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                        <span className="font-mono text-sm">ES</span>
                      </div>
                      <span className="font-mono text-green-400">5,892.25</span>
                      <span className="text-xs text-green-400">+12.50</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-gray-900/50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                        <span className="font-mono text-sm">NQ</span>
                      </div>
                      <span className="font-mono text-green-400">20,456.75</span>
                      <span className="text-xs text-green-400">+89.25</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-gray-900/50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                        <span className="font-mono text-sm">CL</span>
                      </div>
                      <span className="font-mono text-red-400">71.82</span>
                      <span className="text-xs text-red-400">-0.45</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-gray-900/50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                        <span className="font-mono text-sm">GC</span>
                      </div>
                      <span className="font-mono text-green-400">2,648.30</span>
                      <span className="text-xs text-green-400">+8.70</span>
                    </div>
                  </div>
                  <div className="mt-4 text-center text-xs text-gray-500">
                    Real-time tick data • &lt;1ms latency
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
            <h2 className="mb-4 text-3xl font-bold">Why Choose Kinetick</h2>
            <p className="text-muted-foreground">
              Professional-grade market data designed for active traders
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {kinetickFeatures.map((feature, index) => (
              <Card key={index} className="border-border/50 bg-card/50">
                <CardHeader>
                  <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-green-500/10">
                    <feature.icon className="h-6 w-6 text-green-500" />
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

      {/* Market Coverage */}
      <section className="py-16">
        <div className="container">
          <div className="mx-auto max-w-4xl">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">Market Coverage</h2>
              <p className="text-muted-foreground">
                Access data from major exchanges worldwide
              </p>
            </div>
            
            <div className="grid md:grid-cols-2 gap-6">
              {marketCoverage.map((item, index) => (
                <Card key={index} className="border-green-500/20 bg-green-500/5">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-3">
                      <item.icon className="h-6 w-6 text-green-400" />
                      {item.market}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{item.exchanges}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="border-t border-border/40 bg-primary/5 py-16">
        <div className="container">
          <div className="mx-auto max-w-5xl">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">Simple Pricing</h2>
              <p className="text-muted-foreground">
                Start free with EOD data, upgrade for real-time streaming
              </p>
            </div>
            
            <div className="grid md:grid-cols-3 gap-6">
              {pricingTiers.map((tier, index) => (
                <Card 
                  key={index} 
                  className={`relative ${tier.popular ? 'border-green-500 bg-green-500/5' : 'border-border/50 bg-card/50'}`}
                >
                  {tier.popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <span className="bg-green-500 text-white text-xs font-semibold px-3 py-1 rounded-full">
                        Most Popular
                      </span>
                    </div>
                  )}
                  <CardHeader className="text-center">
                    <CardTitle>{tier.name}</CardTitle>
                    <div className="mt-4">
                      <span className="text-4xl font-bold">{tier.price}</span>
                      <span className="text-muted-foreground">{tier.period}</span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {tier.features.map((feature, i) => (
                        <li key={i} className="flex items-center gap-2 text-sm">
                          <CheckCircle2 className="h-4 w-4 text-green-500" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                    <a 
                      href="https://kinetick.com" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="block mt-6"
                    >
                      <Button 
                        className={`w-full ${tier.popular ? 'bg-green-500 hover:bg-green-600' : ''}`}
                        variant={tier.popular ? 'default' : 'outline'}
                      >
                        Get Started
                      </Button>
                    </a>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* TradeHook Integration */}
      <section className="py-16">
        <div className="container">
          <div className="mx-auto max-w-4xl">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-3xl font-bold mb-4">Complete Trading Stack</h2>
                <p className="text-muted-foreground mb-6">
                  Kinetick provides the data, NinjaTrader provides the platform, and TradeHook 
                  provides the automation. Together, they create a powerful trading ecosystem.
                </p>
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                      <Database className="w-5 h-5 text-green-400" />
                    </div>
                    <div>
                      <p className="font-medium">Kinetick</p>
                      <p className="text-sm text-muted-foreground">Real-time market data</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-orange-500/10 flex items-center justify-center">
                      <BarChart3 className="w-5 h-5 text-orange-400" />
                    </div>
                    <div>
                      <p className="font-medium">NinjaTrader</p>
                      <p className="text-sm text-muted-foreground">Trading platform & charting</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Shield className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">TradeHook</p>
                      <p className="text-sm text-muted-foreground">Webhook automation & execution</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="text-center">
                <Link href="/login">
                  <Button size="lg">
                    Connect Your Account
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="border-t border-border/40 bg-gradient-to-r from-green-900/20 to-emerald-900/20 py-16">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="mb-4 text-3xl font-bold">Get Started with Kinetick</h2>
            <p className="mb-8 text-muted-foreground">
              Start with free EOD data for backtesting, then upgrade to real-time 
              when you're ready for live trading.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a 
                href="https://kinetick.com" 
                target="_blank" 
                rel="noopener noreferrer"
              >
                <Button size="lg" className="bg-green-500 hover:bg-green-600 text-white w-full sm:w-auto">
                  Get Kinetick
                  <ExternalLink className="ml-2 h-5 w-5" />
                </Button>
              </a>
              <Link href="/ninjatrader">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  Learn About NinjaTrader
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

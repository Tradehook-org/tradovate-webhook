import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Shield, 
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  LineChart,
  BarChart3,
  Bell,
  Code,
  Globe,
  Users,
  Zap
} from "lucide-react";
import { Link } from "wouter";
import Footer from "@/components/Footer";
import LanguageSelector from "@/components/LanguageSelector";
import { useSEO } from "@/hooks/useSEO";

export default function TradingViewPartner() {
  // SEO meta tags
  useSEO({
    title: "TradingView Partner | TradeHook - Pine Script Trading Automation",
    description: "Connect TradingView Pine Script strategies to TradeHook for automated futures trading. Webhook alerts trigger instant execution on your Tradovate account.",
    keywords: "TradingView, Pine Script, trading automation, webhook alerts, futures trading, TradeHook, Tradovate, algorithmic trading, charting platform, trading strategies",
    canonicalPath: "/tradingview",
    ogType: "website"
  });

  const tradingViewFeatures = [
    {
      icon: LineChart,
      title: "Advanced Charting",
      description: "Professional-grade charts with 100+ indicators, drawing tools, and customizable layouts for comprehensive market analysis."
    },
    {
      icon: Code,
      title: "Pine Script",
      description: "Create custom indicators and strategies with TradingView's powerful Pine Script programming language."
    },
    {
      icon: Bell,
      title: "Smart Alerts",
      description: "Set up webhook alerts that trigger TradeHook to automatically execute trades on your Tradovate account."
    },
    {
      icon: Globe,
      title: "Global Markets",
      description: "Access real-time data for stocks, forex, crypto, futures, and more from exchanges worldwide."
    }
  ];

  const integrationSteps = [
    {
      step: 1,
      title: "Create Your Strategy",
      description: "Build or import a Pine Script strategy on TradingView with entry and exit signals."
    },
    {
      step: 2,
      title: "Set Up Webhook Alert",
      description: "Configure a TradingView alert with your TradeHook webhook URL in the notification settings."
    },
    {
      step: 3,
      title: "Connect Tradovate",
      description: "Link your Tradovate account to TradeHook via secure OAuth authentication."
    },
    {
      step: 4,
      title: "Automate Trading",
      description: "When your strategy triggers, TradeHook automatically executes the trade on Tradovate."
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

      {/* TradingView Partner Badge */}
      <section className="border-b border-border/40 bg-gradient-to-r from-blue-900/20 to-gray-900/20 py-8">
        <div className="container">
          <div className="flex flex-col md:flex-row items-center justify-center gap-6">
            <img 
              src="/images/partners/tradingview-logo.png" 
              alt="TradingView" 
              className="h-12 md:h-16 object-contain"
            />
            <div className="text-center md:text-left">
              <p className="text-lg font-semibold text-blue-400">Official TradingView Integration Partner</p>
              <p className="text-sm text-muted-foreground">Seamless webhook automation for Pine Script strategies</p>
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
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/10 border border-blue-500/30 rounded-full text-blue-400 text-sm mb-6">
                <LineChart className="w-4 h-4" />
                World's Most Popular Charting Platform
              </div>
              
              <h1 className="text-4xl md:text-5xl font-bold mb-6">
                TradingView
                <span className="block text-blue-400 mt-2">Pine Script Integration</span>
              </h1>
              
              <p className="text-lg text-muted-foreground mb-6">
                Connect your TradingView strategies directly to TradeHook. When your Pine Script 
                indicators signal a trade, we automatically execute it on your Tradovate account.
              </p>
              
              <ul className="space-y-3 mb-8">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Free charting with professional-grade tools</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>100,000+ community-built indicators and strategies</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Real-time data for futures, forex, stocks, and crypto</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Webhook alerts for automated trading with TradeHook</span>
                </li>
              </ul>

              <div className="flex flex-col sm:flex-row gap-4">
                <a 
                  href="https://www.tradingview.com/?aff_id=160052&aff_sub=MTMGBS&source=Tradehook" 
                  target="_blank" 
                  rel="noopener noreferrer"
                >
                  <Button size="lg" className="bg-blue-500 hover:bg-blue-600 text-white w-full sm:w-auto">
                    Get TradingView Free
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
            
            {/* Right - Image Placeholder */}
            <div className="flex justify-center">
              <div className="relative w-full max-w-lg">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-2xl blur-3xl"></div>
                <div className="relative bg-gray-800/50 border border-gray-700 rounded-2xl p-8 text-center">
                  <LineChart className="w-24 h-24 text-blue-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-white mb-2">TradingView Charts</h3>
                  <p className="text-gray-400">Professional charting for every market</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Platform Stats */}
      <section className="border-y border-border/40 bg-muted/30 py-12">
        <div className="container">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-3xl md:text-4xl font-bold text-blue-400 mb-2">60M+</div>
              <div className="text-sm text-muted-foreground">Active Traders</div>
            </div>
            <div>
              <div className="text-3xl md:text-4xl font-bold text-blue-400 mb-2">100K+</div>
              <div className="text-sm text-muted-foreground">Custom Indicators</div>
            </div>
            <div>
              <div className="text-3xl md:text-4xl font-bold text-blue-400 mb-2">50+</div>
              <div className="text-sm text-muted-foreground">Data Exchanges</div>
            </div>
            <div>
              <div className="text-3xl md:text-4xl font-bold text-blue-400 mb-2">#1</div>
              <div className="text-sm text-muted-foreground">Charting Platform</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-16">
        <div className="container">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <h2 className="mb-4 text-3xl font-bold">Platform Features</h2>
            <p className="text-muted-foreground">
              Everything you need for technical analysis and automated trading
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {tradingViewFeatures.map((feature, index) => (
              <Card key={index} className="border-border/50 bg-card/50">
                <CardHeader>
                  <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-blue-500/10">
                    <feature.icon className="h-6 w-6 text-blue-500" />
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

      {/* Integration Steps */}
      <section className="border-t border-border/40 bg-primary/5 py-16">
        <div className="container">
          <div className="mx-auto max-w-4xl">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">How TradeHook Integration Works</h2>
              <p className="text-muted-foreground">
                Connect TradingView alerts to automated trade execution in four simple steps
              </p>
            </div>
            
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {integrationSteps.map((item) => (
                <Card key={item.step} className="border-blue-500/20 bg-blue-500/5">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500 text-white text-sm font-bold">
                        {item.step}
                      </span>
                      {item.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      {item.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
            
            <div className="text-center mt-12">
              <Link href="/login">
                <Button size="lg">
                  Start Automating Trades
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Pine Script Section */}
      <section className="py-16">
        <div className="container">
          <div className="mx-auto max-w-4xl">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-3xl font-bold mb-4">Pine Script Strategies</h2>
                <p className="text-muted-foreground mb-6">
                  Build powerful trading strategies with TradingView's Pine Script language. 
                  Test them with historical data, then connect to TradeHook for live execution.
                </p>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                    <div>
                      <p className="font-medium">Easy to Learn</p>
                      <p className="text-sm text-muted-foreground">Simple syntax designed for traders, not programmers</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                    <div>
                      <p className="font-medium">Built-in Backtesting</p>
                      <p className="text-sm text-muted-foreground">Test strategies against years of historical data</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                    <div>
                      <p className="font-medium">Community Scripts</p>
                      <p className="text-sm text-muted-foreground">Access thousands of free indicators and strategies</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="bg-gray-900 rounded-lg p-6 font-mono text-sm">
                <div className="text-gray-500 mb-2">// Pine Script Example</div>
                <div className="text-blue-400">//@version=5</div>
                <div className="text-purple-400">strategy</div>
                <div className="text-gray-300">(<span className="text-green-400">"TradeHook Strategy"</span>)</div>
                <div className="mt-2 text-gray-300">
                  <span className="text-purple-400">fast</span> = <span className="text-blue-400">ta.sma</span>(close, <span className="text-orange-400">10</span>)
                </div>
                <div className="text-gray-300">
                  <span className="text-purple-400">slow</span> = <span className="text-blue-400">ta.sma</span>(close, <span className="text-orange-400">30</span>)
                </div>
                <div className="mt-2 text-gray-300">
                  <span className="text-purple-400">if</span> <span className="text-blue-400">ta.crossover</span>(fast, slow)
                </div>
                <div className="text-gray-300 pl-4">
                  <span className="text-blue-400">strategy.entry</span>(<span className="text-green-400">"Long"</span>, <span className="text-blue-400">strategy.long</span>)
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="border-t border-border/40 bg-gradient-to-r from-blue-900/20 to-purple-900/20 py-16">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="mb-4 text-3xl font-bold">Ready to Automate Your Trading?</h2>
            <p className="mb-8 text-muted-foreground">
              Get started with TradingView for free, then connect to TradeHook for seamless 
              automated execution on your Tradovate account.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a 
                href="https://www.tradingview.com/?aff_id=160052&aff_sub=MTMGBS&source=Tradehook" 
                target="_blank" 
                rel="noopener noreferrer"
              >
                <Button size="lg" className="bg-blue-500 hover:bg-blue-600 text-white w-full sm:w-auto">
                  Get TradingView Free
                  <ExternalLink className="ml-2 h-5 w-5" />
                </Button>
              </a>
              <Link href="/pinemart">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  Browse Pine Scripts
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

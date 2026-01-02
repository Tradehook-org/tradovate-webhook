import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Shield, 
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Monitor,
  BarChart3,
  Play,
  Zap
} from "lucide-react";
import { Link } from "wouter";
import Footer from "@/components/Footer";
import { useEffect } from "react";

export default function NinjaTraderPartner() {
  // Set page title for SEO
  useEffect(() => {
    document.title = "NinjaTrader Partner | TradeHook - Secure Trading Automation";
  }, []);

  const ninjaTraderFeatures = [
    {
      icon: Monitor,
      title: "Real-time Futures Data",
      description: "Access live market data for informed trading decisions"
    },
    {
      icon: BarChart3,
      title: "Advanced Charting",
      description: "Professional charting tools with the ability to trade directly from your charts"
    },
    {
      icon: Play,
      title: "Trade Simulator",
      description: "Practice trading strategies risk-free with simulated trading"
    },
    {
      icon: Zap,
      title: "Strategy Development",
      description: "High performance backtesting engine to analyze your trading strategies on historical data"
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer">
              <Shield className="h-8 w-8 text-primary" />
              <span className="text-xl font-bold">TradeHook</span>
            </div>
          </Link>
          <nav className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost">Home</Button>
            </Link>
            <Link href="/login">
              <Button>
                Sign In
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </nav>
        </div>
      </header>

      {/* NinjaTrader Ecosystem Badge */}
      <section className="border-b border-border/40 bg-gradient-to-r from-orange-900/20 to-gray-900/20 py-8">
        <div className="container">
          <div className="flex flex-col md:flex-row items-center justify-center gap-6">
            <img 
              src="/images/partners/NinjaTrader_NTE_OB_RGB-600x100.png" 
              alt="NinjaTrader Ecosystem" 
              className="h-16 md:h-20 object-contain"
            />
            <div className="text-center md:text-left">
              <p className="text-lg font-semibold text-orange-400">Official NinjaTrader Ecosystem Partner</p>
              <p className="text-sm text-muted-foreground">TradeHook is a proud member of the NinjaTrader Ecosystem</p>
            </div>
          </div>
        </div>
      </section>

      {/* Hero Section - Our Recommended Trading Platform */}
      <section className="container py-16 md:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-12 md:grid-cols-2 items-center">
            {/* Left - Platform Image */}
            <div className="flex justify-center">
              <img 
                src="/images/partners/NinjaTrader_Monitor_Image.png" 
                alt="NinjaTrader Trading Platform" 
                className="max-w-full h-auto rounded-lg shadow-2xl"
              />
            </div>
            
            {/* Right - Content */}
            <div>
              <img 
                src="/images/partners/NinjaTrader_Wordmark_color_RGB.png" 
                alt="NinjaTrader" 
                className="h-12 mb-6"
              />
              <h1 className="text-3xl font-bold mb-4">Our Recommended Trading Platform</h1>
              <p className="text-lg text-muted-foreground mb-6">
                NinjaTrader® is our #1 recommended trading platform preferred by traders worldwide 
                including our clients.
              </p>
              
              <p className="font-semibold mb-4">
                <a 
                  href="https://ninjatrader.com" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-orange-400 hover:text-orange-300 underline"
                >
                  Download NinjaTrader
                </a>
                {" "}& receive immediate FREE access to:
              </p>
              
              <ul className="space-y-3 mb-8">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Simulated trading with real-time futures data</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Advanced charting including ability to trade directly from your charts</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>High performance backtesting engine to analyze your trading strategies on historical data</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Advanced Trade Management featuring automatically submitted stop orders, target orders, and trailing stops</span>
                </li>
              </ul>

              <a 
                href="https://ninjatrader.com/GetStarted" 
                target="_blank" 
                rel="noopener noreferrer"
              >
                <Button size="lg" className="bg-orange-500 hover:bg-orange-600 text-white">
                  Get Started for FREE!
                  <ExternalLink className="ml-2 h-5 w-5" />
                </Button>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Platform Description */}
      <section className="border-y border-border/40 bg-muted/30 py-16">
        <div className="container">
          <div className="mx-auto max-w-4xl text-center">
            <p className="text-lg text-muted-foreground mb-6">
              NinjaTrader's award-winning trading platform is consistently voted an industry leader 
              by the trading community. Featuring 1000s of Apps & Add-Ons for unlimited customization, 
              NinjaTrader is used by over <span className="font-bold text-foreground">1.9 million traders</span> for 
              advanced market analysis, professional charting and fast order execution.
            </p>
            <p className="text-muted-foreground">
              For new traders, start preparing for the live markets with a free{" "}
              <a 
                href="https://ninjatrader.com/Simulate" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-orange-400 hover:text-orange-300 underline"
              >
                trading simulator
              </a>
              {" "}featuring real-time market data.
            </p>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-16">
        <div className="container">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <h2 className="mb-4 text-3xl font-bold">Platform Features</h2>
            <p className="text-muted-foreground">
              Everything you need for professional trading
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {ninjaTraderFeatures.map((feature, index) => (
              <Card key={index} className="border-border/50 bg-card/50">
                <CardHeader>
                  <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-orange-500/10">
                    <feature.icon className="h-6 w-6 text-orange-500" />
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

      {/* TradeHook Integration Section */}
      <section className="border-t border-border/40 bg-primary/5 py-16">
        <div className="container">
          <div className="mx-auto max-w-4xl">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">Seamless Integration with TradeHook</h2>
              <p className="text-muted-foreground">
                Connect your NinjaTrader/Tradovate account to TradeHook and automate your 
                TradingView strategies with enterprise-grade security.
              </p>
            </div>
            
            <div className="grid gap-6 md:grid-cols-3">
              <Card className="border-orange-500/20 bg-orange-500/5">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-500 text-white text-sm font-bold">1</span>
                    Connect Account
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Link your Tradovate Demo or Live account securely via OAuth
                  </p>
                </CardContent>
              </Card>
              
              <Card className="border-orange-500/20 bg-orange-500/5">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-500 text-white text-sm font-bold">2</span>
                    Create Webhook
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Generate a unique webhook URL for your trading strategy
                  </p>
                </CardContent>
              </Card>
              
              <Card className="border-orange-500/20 bg-orange-500/5">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-500 text-white text-sm font-bold">3</span>
                    Automate Trades
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    TradingView alerts execute instantly on your Tradovate account
                  </p>
                </CardContent>
              </Card>
            </div>
            
            <div className="text-center mt-12">
              <Link href="/login">
                <Button size="lg">
                  Start Trading with TradeHook
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="mb-4 text-3xl font-bold">Ready to Get Started?</h2>
            <p className="mb-8 text-muted-foreground">
              Download NinjaTrader for free and start your trading journey today.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a 
                href="https://ninjatrader.com" 
                target="_blank" 
                rel="noopener noreferrer"
              >
                <Button size="lg" className="bg-orange-500 hover:bg-orange-600 text-white w-full sm:w-auto">
                  Download NinjaTrader
                  <ExternalLink className="ml-2 h-5 w-5" />
                </Button>
              </a>
              <a 
                href="https://ninjatrader.com/Simulate" 
                target="_blank" 
                rel="noopener noreferrer"
              >
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  Try Trading Simulator
                  <ExternalLink className="ml-2 h-5 w-5" />
                </Button>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
}

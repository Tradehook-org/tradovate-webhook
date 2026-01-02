import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Shield, 
  Webhook, 
  Lock, 
  Zap, 
  Key, 
  Globe,
  ArrowRight,
  CheckCircle2,
  Loader2,
  ExternalLink,
  TrendingUp
} from "lucide-react";
import { Link } from "wouter";
import { useEffect } from "react";
import Footer from "@/components/Footer";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();

  // Set page title for SEO
  useEffect(() => {
    document.title = "TradeHook - Secure TradingView Trade Automation";
  }, []);

  const features = [
    {
      icon: Shield,
      title: "Post-Quantum Security",
      description: "CRYSTALS-Kyber encryption and Dilithium signatures protect your credentials against future quantum threats."
    },
    {
      icon: Lock,
      title: "Two-Factor Authentication",
      description: "Device fingerprinting and TOTP verification codes add an extra layer of security to your account."
    },
    {
      icon: Key,
      title: "Encrypted API Keys",
      description: "Your Tradovate credentials are encrypted at rest using quantum-resistant algorithms."
    },
    {
      icon: Globe,
      title: "IP Whitelisting",
      description: "Restrict webhook access to specific IP addresses for enhanced security control."
    },
    {
      icon: Webhook,
      title: "Unique Webhook URLs",
      description: "Generate unique webhook URLs for each strategy and Tradovate account combination."
    },
    {
      icon: Zap,
      title: "Instant Trade Routing",
      description: "TradingView alerts are parsed and routed to Tradovate in milliseconds."
    }
  ];

  const steps = [
    { step: 1, title: "Connect Account", description: "Link your Tradovate Demo or Live account securely" },
    { step: 2, title: "Create Webhook", description: "Generate a unique webhook URL for your strategy" },
    { step: 3, title: "Configure Alert", description: "Set up TradingView to send alerts to your webhook" },
    { step: 4, title: "Trade Automatically", description: "Watch your trades execute in real-time" }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="h-8 w-8 text-primary" />
            <span className="text-xl font-bold">TradeHook</span>
          </div>
          <nav className="flex items-center gap-4">
            <Link href="/ninjatrader">
              <Button variant="ghost" className="text-orange-400 hover:text-orange-300">
                NinjaTrader
              </Button>
            </Link>
            <Link href="/pinemart">
              <Button variant="ghost" className="text-emerald-400 hover:text-emerald-300">
                <TrendingUp className="mr-2 h-4 w-4" />
                PineMart
              </Button>
            </Link>
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            ) : isAuthenticated ? (
              <Link href="/dashboard">
                <Button>
                  Dashboard
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <Link href="/login">
                <Button>
                  Sign In
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container py-24 md:py-32">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-4 inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary">
            <Shield className="mr-2 h-4 w-4" />
            Quantum-Secure Trading Automation
          </div>
          <h1 className="mb-6 text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
            Route TradingView Alerts to{" "}
            <span className="text-primary">Tradovate</span>
          </h1>
          <p className="mb-8 text-lg text-muted-foreground md:text-xl">
            A secure webhook bridge that connects your TradingView strategies to Tradovate 
            with enterprise-grade post-quantum cryptography, 2FA, and IP whitelisting.
          </p>
          <div className="flex flex-col gap-4 sm:flex-row sm:justify-center">
            {isAuthenticated ? (
              <Link href="/dashboard">
                <Button size="lg" className="w-full sm:w-auto">
                  Go to Dashboard
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            ) : (
              <Link href="/login">
                <Button size="lg" className="w-full sm:w-auto">
                  Sign In with Tradovate
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            )}
            <Button size="lg" variant="outline" className="w-full sm:w-auto">
              View Documentation
            </Button>
          </div>
        </div>
      </section>

      {/* TradingView JSON Format */}
      <section className="border-y border-border/40 bg-muted/30 py-16">
        <div className="container">
          <div className="mx-auto max-w-4xl">
            <h2 className="mb-8 text-center text-2xl font-bold">Supported Alert Format</h2>
            <Card className="bg-background">
              <CardContent className="p-6">
                <pre className="overflow-x-auto rounded-lg bg-muted p-4 text-sm">
{`{
  "ticker": "{{ticker}}",
  "action": "{{strategy.order.action}}",
  "sentiment": "{{strategy.market_position}}",
  "quantity": "{{strategy.order.contracts}}",
  "price": "{{close}}",
  "time": "{{timenow}}"
}`}
                </pre>
                <p className="mt-4 text-sm text-muted-foreground">
                  Copy this JSON template into your TradingView alert message. The webhook will 
                  automatically parse these fields and route the trade to your connected Tradovate account.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-24">
        <div className="container">
          <div className="mx-auto mb-16 max-w-2xl text-center">
            <h2 className="mb-4 text-3xl font-bold">Enterprise-Grade Security</h2>
            <p className="text-muted-foreground">
              Built with the latest cryptographic standards to protect your trading operations.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => (
              <Card key={index} className="border-border/50 bg-card/50">
                <CardHeader>
                  <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                    <feature.icon className="h-6 w-6 text-primary" />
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
      <section className="border-t border-border/40 bg-muted/30 py-24">
        <div className="container">
          <div className="mx-auto mb-16 max-w-2xl text-center">
            <h2 className="mb-4 text-3xl font-bold">How It Works</h2>
            <p className="text-muted-foreground">
              Get started in minutes with our simple four-step process.
            </p>
          </div>
          <div className="mx-auto grid max-w-4xl gap-8 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((item) => (
              <div key={item.step} className="text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
                  {item.step}
                </div>
                <h3 className="mb-2 font-semibold">{item.title}</h3>
                <p className="text-sm text-muted-foreground">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Supported Environments */}
      <section className="py-24">
        <div className="container">
          <div className="mx-auto max-w-4xl">
            <div className="grid gap-8 md:grid-cols-2">
              <Card className="border-green-500/20 bg-green-500/5">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                    Demo Environment
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Test your strategies risk-free with Tradovate's simulation environment. 
                    Perfect for developing and validating your trading systems.
                  </p>
                </CardContent>
              </Card>
              <Card className="border-blue-500/20 bg-blue-500/5">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-blue-500" />
                    Live Environment
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Execute real trades with your funded Tradovate account. 
                    Full support for all order types and risk management features.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* PineMart Section */}
      <section className="border-t border-border/40 bg-gradient-to-r from-emerald-900/20 to-cyan-900/20 py-16">
        <div className="container">
          <div className="mx-auto max-w-4xl">
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="flex-1">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/30 rounded-full text-emerald-400 text-sm mb-4">
                  <TrendingUp className="w-4 h-4" />
                  Strategy Marketplace
                </div>
                <h2 className="text-3xl font-bold mb-4">Discover Trading Strategies on PineMart</h2>
                <p className="text-muted-foreground mb-6">
                  Browse professional Pine Script algorithms, position calculators, and trading tools. 
                  Purchase strategies and connect them directly to TradeHook for automated execution.
                </p>
                <div className="flex flex-col sm:flex-row gap-4">
                  <Link href="/pinemart">
                    <Button className="bg-emerald-600 hover:bg-emerald-700">
                      Explore PineMart
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                  <a href="https://pinemart.manus.space/" target="_blank" rel="noopener noreferrer">
                    <Button variant="outline" className="border-emerald-600/50 text-emerald-400 hover:bg-emerald-600/10">
                      Launch App
                      <ExternalLink className="ml-2 h-4 w-4" />
                    </Button>
                  </a>
                </div>
              </div>
              <div className="flex-shrink-0">
                <div className="w-48 h-48 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
                  <TrendingUp className="w-24 h-24 text-emerald-400" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="border-t border-border/40 bg-primary/5 py-24">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="mb-4 text-3xl font-bold">Ready to Automate Your Trading?</h2>
            <p className="mb-8 text-muted-foreground">
              Join traders who trust our quantum-secure platform for their automated trading needs.
            </p>
            {isAuthenticated ? (
              <Link href="/dashboard">
                <Button size="lg">
                  Go to Dashboard
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            ) : (
              <Link href="/login">
                <Button size="lg">
                  Sign In with Tradovate
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
}

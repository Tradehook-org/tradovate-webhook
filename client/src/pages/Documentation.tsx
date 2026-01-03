import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  ArrowRight,
  Book,
  Code,
  Link2,
  Shield,
  Zap,
  AlertTriangle,
  CheckCircle2,
  Copy,
  ExternalLink,
  Settings,
  Bell,
  BarChart3,
  Calculator
} from "lucide-react";
import { Link } from "wouter";
import Footer from "@/components/Footer";
import LanguageSelector from "@/components/LanguageSelector";
import { useSEO } from "@/hooks/useSEO";
import { useState } from "react";

export default function Documentation() {
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  useSEO({
    title: "Documentation | TradeHook - TradingView to Tradovate Automation Guide",
    description: "Complete guide to setting up TradeHook for automated trading. Learn how to connect TradingView alerts to your Tradovate account with webhooks.",
    keywords: "TradeHook documentation, TradingView webhooks, Tradovate automation, trading guide, webhook setup, Pine Script alerts",
    canonicalPath: "/docs",
    ogType: "article"
  });

  const copyToClipboard = (text: string, section: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(section);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const webhookPayload = `{
  "ticker": "{{ticker}}",
  "action": "{{strategy.order.action}}",
  "sentiment": "{{strategy.market_position}}",
  "quantity": "{{strategy.order.contracts}}",
  "price": "{{close}}",
  "time": "{{timenow}}"
}`;

  const quickStartSteps = [
    {
      step: 1,
      title: "Create Your Account",
      description: "Sign in with your Tradovate credentials using secure OAuth authentication. No passwords are stored on our servers.",
      icon: Shield
    },
    {
      step: 2,
      title: "Connect Tradovate Account",
      description: "Link your Demo or Live Tradovate account. You can connect multiple accounts and switch between them.",
      icon: Link2
    },
    {
      step: 3,
      title: "Generate Webhook URL",
      description: "Create a unique webhook URL for each trading strategy. Each webhook can be configured with custom settings.",
      icon: Code
    },
    {
      step: 4,
      title: "Configure TradingView Alert",
      description: "Set up your TradingView alert with the webhook URL and JSON payload format.",
      icon: Bell
    },
    {
      step: 5,
      title: "Start Automated Trading",
      description: "When your TradingView strategy triggers, TradeHook automatically executes the trade on Tradovate.",
      icon: Zap
    }
  ];

  const features = [
    {
      title: "Risk Management",
      description: "Set maximum position sizes, daily loss limits, and trading hours to protect your account.",
      icon: AlertTriangle,
      path: "/risk"
    },
    {
      title: "Position Calculator",
      description: "Calculate optimal position sizes based on your account balance and risk tolerance.",
      icon: Calculator,
      path: "/calculator"
    },
    {
      title: "Analytics Dashboard",
      description: "Track your trading performance with detailed statistics and visualizations.",
      icon: BarChart3,
      path: "/analytics"
    },
    {
      title: "Trade History",
      description: "Review all executed trades with timestamps, prices, and P&L information.",
      icon: Book,
      path: "/history"
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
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

      {/* Hero Section */}
      <section className="border-b border-border/40 bg-gradient-to-b from-primary/5 to-background py-16">
        <div className="container">
          <div className="mx-auto max-w-4xl text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 border border-primary/30 rounded-full text-primary text-sm mb-6">
              <Book className="w-4 h-4" />
              Documentation
            </div>
            <h1 className="text-4xl md:text-5xl font-bold mb-6">
              Getting Started with
              <span className="block text-primary mt-2">TradeHook</span>
            </h1>
            <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
              Learn how to connect your TradingView strategies to Tradovate for automated trade execution. 
              This guide covers everything from account setup to advanced risk management.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/login">
                <Button size="lg">
                  Get Started
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <a href="https://www.tradingview.com/?aff_id=160052&aff_sub=MTMGBS&source=Tradehook.org" target="_blank" rel="noopener noreferrer">
                <Button size="lg" variant="outline">
                  Get TradingView
                  <ExternalLink className="ml-2 h-5 w-5" />
                </Button>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Start Guide */}
      <section className="py-16">
        <div className="container">
          <div className="mx-auto max-w-4xl">
            <h2 className="text-3xl font-bold mb-4 text-center">Quick Start Guide</h2>
            <p className="text-muted-foreground text-center mb-12">
              Follow these steps to start automated trading in minutes
            </p>
            
            <div className="space-y-6">
              {quickStartSteps.map((item) => (
                <Card key={item.step} className="border-border/50">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary font-bold flex-shrink-0">
                        {item.step}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <item.icon className="h-5 w-5 text-primary" />
                          <h3 className="text-lg font-semibold">{item.title}</h3>
                        </div>
                        <p className="text-muted-foreground">{item.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Webhook Payload Format */}
      <section className="border-y border-border/40 bg-muted/30 py-16">
        <div className="container">
          <div className="mx-auto max-w-4xl">
            <h2 className="text-3xl font-bold mb-4 text-center">TradingView Webhook Format</h2>
            <p className="text-muted-foreground text-center mb-8">
              Use this JSON format in your TradingView alert message
            </p>
            
            <Card className="bg-background">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg">Alert Message Payload</CardTitle>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => copyToClipboard(webhookPayload, 'payload')}
                >
                  {copiedSection === 'payload' ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 mr-2 text-green-500" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 mr-2" />
                      Copy
                    </>
                  )}
                </Button>
              </CardHeader>
              <CardContent>
                <pre className="overflow-x-auto rounded-lg bg-muted p-4 text-sm font-mono">
                  {webhookPayload}
                </pre>
              </CardContent>
            </Card>

            <div className="mt-8 grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Required Fields</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <code className="text-primary">ticker</code>
                    <span className="text-muted-foreground">Symbol (e.g., "ESH2025")</span>
                  </div>
                  <div className="flex justify-between">
                    <code className="text-primary">action</code>
                    <span className="text-muted-foreground">"buy" or "sell"</span>
                  </div>
                  <div className="flex justify-between">
                    <code className="text-primary">quantity</code>
                    <span className="text-muted-foreground">Number of contracts</span>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Optional Fields</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <code className="text-primary">sentiment</code>
                    <span className="text-muted-foreground">"long", "short", or "flat"</span>
                  </div>
                  <div className="flex justify-between">
                    <code className="text-primary">price</code>
                    <span className="text-muted-foreground">Entry price (for logs)</span>
                  </div>
                  <div className="flex justify-between">
                    <code className="text-primary">time</code>
                    <span className="text-muted-foreground">Alert timestamp</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* TradingView Alert Setup */}
      <section className="py-16">
        <div className="container">
          <div className="mx-auto max-w-4xl">
            <h2 className="text-3xl font-bold mb-4 text-center">Setting Up TradingView Alerts</h2>
            <p className="text-muted-foreground text-center mb-8">
              Step-by-step guide to configure your TradingView alerts
            </p>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm">1</span>
                    Open Alert Dialog
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Right-click on your chart or click the "Alert" button in the toolbar. Select "Create Alert" from the menu.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm">2</span>
                    Configure Condition
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Set your alert condition based on your Pine Script strategy or indicator signals. 
                    For strategy alerts, select your strategy from the condition dropdown.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm">3</span>
                    Add Webhook URL
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground mb-4">
                    In the "Notifications" tab, check "Webhook URL" and paste your TradeHook webhook URL. 
                    You can find this in your TradeHook dashboard under "Webhooks".
                  </p>
                  <div className="bg-muted rounded-lg p-4">
                    <code className="text-sm text-primary">
                      https://tradehook.org/api/webhook/YOUR_UNIQUE_ID
                    </code>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm">4</span>
                    Set Alert Message
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    In the "Message" field, paste the JSON payload format shown above. 
                    TradingView will automatically replace the placeholders with actual values when the alert triggers.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Features Overview */}
      <section className="border-t border-border/40 bg-muted/20 py-16">
        <div className="container">
          <div className="mx-auto max-w-4xl">
            <h2 className="text-3xl font-bold mb-4 text-center">Platform Features</h2>
            <p className="text-muted-foreground text-center mb-12">
              Explore all the tools available in your TradeHook dashboard
            </p>

            <div className="grid gap-6 md:grid-cols-2">
              {features.map((feature) => (
                <Link key={feature.path} href={feature.path}>
                  <Card className="h-full cursor-pointer hover:border-primary/50 transition-colors">
                    <CardHeader>
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                          <feature.icon className="h-5 w-5 text-primary" />
                        </div>
                        <CardTitle className="text-lg">{feature.title}</CardTitle>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <CardDescription>{feature.description}</CardDescription>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Security Section */}
      <section className="py-16">
        <div className="container">
          <div className="mx-auto max-w-4xl">
            <h2 className="text-3xl font-bold mb-4 text-center">Security & Privacy</h2>
            <p className="text-muted-foreground text-center mb-8">
              Your security is our top priority
            </p>

            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardContent className="pt-6 text-center">
                  <Shield className="h-10 w-10 text-primary mx-auto mb-4" />
                  <h3 className="font-semibold mb-2">OAuth Authentication</h3>
                  <p className="text-sm text-muted-foreground">
                    We never store your Tradovate password. Authentication is handled securely through OAuth.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6 text-center">
                  <Settings className="h-10 w-10 text-primary mx-auto mb-4" />
                  <h3 className="font-semibold mb-2">Post-Quantum Encryption</h3>
                  <p className="text-sm text-muted-foreground">
                    All data is encrypted using enterprise-grade post-quantum cryptography.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6 text-center">
                  <Link2 className="h-10 w-10 text-primary mx-auto mb-4" />
                  <h3 className="font-semibold mb-2">IP Whitelisting</h3>
                  <p className="text-sm text-muted-foreground">
                    Restrict webhook access to specific IP addresses for additional security.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="border-t border-border/40 bg-primary/5 py-16">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold mb-4">Ready to Automate Your Trading?</h2>
            <p className="text-muted-foreground mb-8">
              Join thousands of traders using TradeHook to execute their TradingView strategies automatically.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/login">
                <Button size="lg">
                  Start Trading Now
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <a href="mailto:support@tradehook.org">
                <Button size="lg" variant="outline">
                  Contact Support
                </Button>
              </a>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

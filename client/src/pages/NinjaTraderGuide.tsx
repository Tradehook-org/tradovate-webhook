import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Shield, 
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Download,
  Copy,
  Settings,
  Zap,
  Server,
  Code,
  FileCode,
  AlertTriangle,
  Info,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { Link } from "wouter";
import Footer from "@/components/Footer";
import LanguageSelector from "@/components/LanguageSelector";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useSEO } from "@/hooks/useSEO";

export default function NinjaTraderGuide() {
  const { t } = useTranslation();
  const [expandedStep, setExpandedStep] = useState<number | null>(1);

  // SEO meta tags
  useSEO({
    title: "NinjaTrader Automation Guide | TradeHook - Setup Tutorial",
    description: "Step-by-step guide to automate NinjaTrader with TradeHook. Learn to set up webhooks, configure strategies, and execute trades automatically on Tradovate.",
    keywords: "NinjaTrader guide, NinjaTrader automation, TradeHook setup, webhook configuration, NinjaScript tutorial, automated trading guide",
    canonicalPath: "/ninjatrader-guide",
    ogType: "article"
  });

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  const toggleStep = (step: number) => {
    setExpandedStep(expandedStep === step ? null : step);
  };

  const sampleNinjaScript = `// TradeHook Signal Strategy for NinjaTrader 8
// This strategy polls TradeHook for signals and executes trades

#region Using declarations
using System;
using System.Net.Http;
using System.Threading.Tasks;
using NinjaTrader.Cbi;
using NinjaTrader.NinjaScript;
using NinjaTrader.NinjaScript.Strategies;
using Newtonsoft.Json;
#endregion

namespace NinjaTrader.NinjaScript.Strategies
{
    public class TradeHookSignalStrategy : Strategy
    {
        private HttpClient httpClient;
        private string lastSignalId = "";
        
        [NinjaScriptProperty]
        [Display(Name = "API Endpoint", Order = 1, GroupName = "TradeHook Settings")]
        public string ApiEndpoint { get; set; }
        
        [NinjaScriptProperty]
        [Display(Name = "API Key", Order = 2, GroupName = "TradeHook Settings")]
        public string ApiKey { get; set; }
        
        [NinjaScriptProperty]
        [Display(Name = "Broker ID", Order = 3, GroupName = "TradeHook Settings")]
        public string BrokerId { get; set; }
        
        [NinjaScriptProperty]
        [Display(Name = "Poll Interval (ms)", Order = 4, GroupName = "TradeHook Settings")]
        public int PollInterval { get; set; }

        protected override void OnStateChange()
        {
            if (State == State.SetDefaults)
            {
                Description = "Receives trading signals from TradeHook";
                Name = "TradeHookSignalStrategy";
                ApiEndpoint = "https://tradehook.org/api/ninjatrader";
                PollInterval = 500;
                IsExitOnSessionCloseStrategy = true;
            }
            else if (State == State.Configure)
            {
                httpClient = new HttpClient();
                httpClient.DefaultRequestHeaders.Add("X-API-Key", ApiKey);
            }
        }

        protected override void OnBarUpdate()
        {
            // Poll for signals on each bar update
            PollForSignals();
        }

        private async void PollForSignals()
        {
            try
            {
                var response = await httpClient.GetAsync(
                    $"{ApiEndpoint}/poll?brokerId={BrokerId}");
                
                if (response.IsSuccessStatusCode)
                {
                    var json = await response.Content.ReadAsStringAsync();
                    var signal = JsonConvert.DeserializeObject<Signal>(json);
                    
                    if (signal != null && signal.Id != lastSignalId)
                    {
                        ExecuteSignal(signal);
                        lastSignalId = signal.Id;
                    }
                }
            }
            catch (Exception ex)
            {
                Print($"TradeHook Error: {ex.Message}");
            }
        }

        private void ExecuteSignal(Signal signal)
        {
            if (signal.Action.ToLower() == "buy")
            {
                EnterLong(signal.Quantity, "TradeHook Buy");
            }
            else if (signal.Action.ToLower() == "sell")
            {
                EnterShort(signal.Quantity, "TradeHook Sell");
            }
            else if (signal.Action.ToLower() == "flatten")
            {
                ExitLong();
                ExitShort();
            }
            
            // Acknowledge signal
            AcknowledgeSignal(signal.Id);
        }

        private async void AcknowledgeSignal(string signalId)
        {
            try
            {
                await httpClient.PostAsync(
                    $"{ApiEndpoint}/ack?signalId={signalId}", null);
            }
            catch { }
        }
    }

    public class Signal
    {
        public string Id { get; set; }
        public string Action { get; set; }
        public int Quantity { get; set; }
        public string Symbol { get; set; }
    }
}`;

  const steps = [
    {
      number: 1,
      title: "Connect Your Tradovate Account",
      description: "Link your Tradovate or prop firm account via secure OAuth",
      icon: Server,
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            First, connect your Tradovate account to TradeHook. This works with:
          </p>
          <ul className="space-y-2">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              <span>Personal Tradovate accounts</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              <span>NinjaTrader accounts (via Tradovate login)</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              <span>Prop firm accounts (Apex, TopStep, My Funded Futures, etc.)</span>
            </li>
          </ul>
          <div className="rounded-lg border border-green-500/30 bg-green-500/10 p-4 mt-4">
            <div className="flex items-start gap-3">
              <Shield className="h-5 w-5 text-green-500 mt-0.5" />
              <div>
                <p className="font-medium text-green-400">Secure OAuth Connection</p>
                <p className="text-sm text-green-400/80 mt-1">
                  You log in directly on Tradovate's website. Your password is never shared with TradeHook.
                </p>
              </div>
            </div>
          </div>
          <Link href="/dashboard/accounts">
            <Button className="mt-4">
              Go to Accounts
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      )
    },
    {
      number: 2,
      title: "Create a Webhook",
      description: "Generate a unique webhook URL for your trading strategy",
      icon: Zap,
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            Create a webhook that will receive signals from TradingView and route them to your connected account.
          </p>
          <div className="rounded-lg bg-muted/50 p-4">
            <p className="font-medium mb-2">Webhook Settings:</p>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• <strong>Strategy Name:</strong> Give your webhook a descriptive name</li>
              <li>• <strong>Target Account:</strong> Select which Tradovate account to trade on</li>
              <li>• <strong>Default Quantity:</strong> Set a default contract size</li>
              <li>• <strong>Max Quantity:</strong> Safety limit to prevent oversized orders</li>
            </ul>
          </div>
          <p className="text-sm text-muted-foreground">
            Each webhook generates a unique URL like:
          </p>
          <code className="block bg-muted p-3 rounded text-sm font-mono break-all">
            https://tradehook.org/api/webhook/abc123xyz
          </code>
          <Link href="/dashboard/webhooks">
            <Button className="mt-4">
              Create Webhook
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      )
    },
    {
      number: 3,
      title: "Configure TradingView Alert",
      description: "Set up your TradingView strategy to send alerts to TradeHook",
      icon: Settings,
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            In TradingView, create an alert on your strategy and configure the webhook:
          </p>
          <div className="space-y-3">
            <div className="rounded-lg bg-muted/50 p-4">
              <p className="font-medium mb-2">Alert Message Format:</p>
              <div className="relative">
                <pre className="bg-background p-3 rounded text-sm font-mono overflow-x-auto">
{`{
  "ticker": "{{ticker}}",
  "action": "{{strategy.order.action}}",
  "sentiment": "{{strategy.market_position}}",
  "quantity": "{{strategy.order.contracts}}",
  "price": "{{close}}",
  "time": "{{timenow}}"
}`}
                </pre>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  className="absolute top-2 right-2"
                  onClick={() => copyToClipboard(`{
  "ticker": "{{ticker}}",
  "action": "{{strategy.order.action}}",
  "sentiment": "{{strategy.market_position}}",
  "quantity": "{{strategy.order.contracts}}",
  "price": "{{close}}",
  "time": "{{timenow}}"
}`, "Alert message")}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-yellow-500 mt-0.5" />
                <div>
                  <p className="font-medium text-yellow-400">Important</p>
                  <p className="text-sm text-yellow-400/80 mt-1">
                    Paste your TradeHook webhook URL in the "Webhook URL" field of the TradingView alert settings.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )
    },
    {
      number: 4,
      title: "Symbol Mapping (NinjaTrader Format)",
      description: "Understand how TradingView symbols map to NinjaTrader/Tradovate",
      icon: Code,
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            TradeHook automatically converts TradingView continuous contract symbols to the correct NinjaTrader format:
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-3">TradingView</th>
                  <th className="text-left py-2 px-3">NinjaTrader</th>
                  <th className="text-left py-2 px-3">Description</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-border/50">
                  <td className="py-2 px-3 font-mono">ES1!</td>
                  <td className="py-2 px-3 font-mono">ES 03-25</td>
                  <td className="py-2 px-3 text-muted-foreground">E-mini S&P 500</td>
                </tr>
                <tr className="border-b border-border/50">
                  <td className="py-2 px-3 font-mono">NQ1!</td>
                  <td className="py-2 px-3 font-mono">NQ 03-25</td>
                  <td className="py-2 px-3 text-muted-foreground">E-mini Nasdaq</td>
                </tr>
                <tr className="border-b border-border/50">
                  <td className="py-2 px-3 font-mono">MES1!</td>
                  <td className="py-2 px-3 font-mono">MES 03-25</td>
                  <td className="py-2 px-3 text-muted-foreground">Micro E-mini S&P</td>
                </tr>
                <tr className="border-b border-border/50">
                  <td className="py-2 px-3 font-mono">MNQ1!</td>
                  <td className="py-2 px-3 font-mono">MNQ 03-25</td>
                  <td className="py-2 px-3 text-muted-foreground">Micro E-mini Nasdaq</td>
                </tr>
                <tr className="border-b border-border/50">
                  <td className="py-2 px-3 font-mono">CL1!</td>
                  <td className="py-2 px-3 font-mono">CL 03-25</td>
                  <td className="py-2 px-3 text-muted-foreground">Crude Oil</td>
                </tr>
                <tr className="border-b border-border/50">
                  <td className="py-2 px-3 font-mono">GC1!</td>
                  <td className="py-2 px-3 font-mono">GC 03-25</td>
                  <td className="py-2 px-3 text-muted-foreground">Gold</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-sm text-muted-foreground">
            Contract months auto-roll: H=March, M=June, U=September, Z=December
          </p>
        </div>
      )
    },
    {
      number: 5,
      title: "Advanced: NinjaScript Integration",
      description: "For direct NinjaTrader 8 integration via polling strategy",
      icon: FileCode,
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            For advanced users who want to execute trades directly in NinjaTrader 8 (instead of through Tradovate), 
            you can use our NinjaScript polling strategy:
          </p>
          <div className="rounded-lg bg-muted/30 p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="font-medium">TradeHookSignalStrategy.cs</span>
              <Button 
                size="sm" 
                variant="outline"
                onClick={() => copyToClipboard(sampleNinjaScript, "NinjaScript")}
              >
                <Copy className="mr-2 h-4 w-4" />
                Copy Code
              </Button>
            </div>
            <pre className="bg-background p-3 rounded text-xs font-mono overflow-x-auto max-h-64 overflow-y-auto">
              {sampleNinjaScript}
            </pre>
          </div>
          <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-4">
            <div className="flex items-start gap-3">
              <Info className="h-5 w-5 text-blue-500 mt-0.5" />
              <div>
                <p className="font-medium text-blue-400">How It Works</p>
                <p className="text-sm text-blue-400/80 mt-1">
                  The NinjaScript strategy polls TradeHook every 500ms for pending signals. 
                  When a signal is received, it executes the trade and acknowledges receipt.
                  No port forwarding or bridge servers required.
                </p>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <p className="font-medium">Installation Steps:</p>
            <ol className="list-decimal list-inside text-sm text-muted-foreground space-y-1">
              <li>Save the code as <code className="bg-muted px-1 rounded">TradeHookSignalStrategy.cs</code></li>
              <li>In NinjaTrader 8: Tools → Import → NinjaScript Add-On</li>
              <li>Select the .cs file and import</li>
              <li>Add the strategy to a chart</li>
              <li>Configure your API Key and Broker ID from TradeHook dashboard</li>
              <li>Enable the strategy</li>
            </ol>
          </div>
        </div>
      )
    },
    {
      number: 6,
      title: "Start Trading",
      description: "Your automation is ready - monitor trades in real-time",
      icon: Zap,
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            Once everything is configured, your TradingView alerts will automatically execute trades on your connected account.
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="border-green-500/20 bg-green-500/5">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Real-time Monitoring</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  View all incoming alerts and trade executions in your TradeHook dashboard.
                </p>
              </CardContent>
            </Card>
            <Card className="border-blue-500/20 bg-blue-500/5">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Trade History</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Full audit trail of every signal received and order placed.
                </p>
              </CardContent>
            </Card>
          </div>
          <Link href="/dashboard">
            <Button size="lg" className="mt-4">
              Go to Dashboard
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      )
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
            <Link href="/ninjatrader">
              <Button variant="ghost" className="text-orange-400">NinjaTrader</Button>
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
      <section className="border-b border-border/40 bg-gradient-to-b from-orange-900/10 to-background py-12">
        <div className="container">
          <div className="mx-auto max-w-3xl text-center">
            <div className="flex justify-center mb-6">
              <img 
                src="/images/partners/NinjaTrader_NTE_OB_RGB-600x100.png" 
                alt="NinjaTrader Ecosystem" 
                className="h-12 object-contain"
              />
            </div>
            <h1 className="text-4xl font-bold mb-4">NinjaTrader Automation Guide</h1>
            <p className="text-xl text-muted-foreground">
              Connect TradingView strategies to NinjaTrader/Tradovate in minutes. 
              No coding required for basic setup.
            </p>
          </div>
        </div>
      </section>

      {/* Architecture Diagram */}
      <section className="py-12 border-b border-border/40">
        <div className="container">
          <div className="mx-auto max-w-4xl">
            <h2 className="text-2xl font-bold text-center mb-8">How It Works</h2>
            <div className="flex flex-col md:flex-row items-center justify-center gap-4 text-center">
              <div className="flex flex-col items-center p-4 rounded-lg bg-blue-500/10 border border-blue-500/30">
                <span className="text-2xl mb-2">📊</span>
                <span className="font-medium">TradingView</span>
                <span className="text-xs text-muted-foreground">Alert Triggered</span>
              </div>
              <ArrowRight className="h-6 w-6 text-muted-foreground rotate-90 md:rotate-0" />
              <div className="flex flex-col items-center p-4 rounded-lg bg-primary/10 border border-primary/30">
                <span className="text-2xl mb-2">🔗</span>
                <span className="font-medium">TradeHook</span>
                <span className="text-xs text-muted-foreground">Webhook Received</span>
              </div>
              <ArrowRight className="h-6 w-6 text-muted-foreground rotate-90 md:rotate-0" />
              <div className="flex flex-col items-center p-4 rounded-lg bg-orange-500/10 border border-orange-500/30">
                <span className="text-2xl mb-2">📈</span>
                <span className="font-medium">Tradovate</span>
                <span className="text-xs text-muted-foreground">Order Executed</span>
              </div>
            </div>
            <p className="text-center text-sm text-muted-foreground mt-6">
              Signals are processed in milliseconds with enterprise-grade security
            </p>
          </div>
        </div>
      </section>

      {/* Step-by-Step Guide */}
      <section className="py-12">
        <div className="container">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-2xl font-bold text-center mb-8">Step-by-Step Setup</h2>
            <div className="space-y-4">
              {steps.map((step) => (
                <Card key={step.number} className="overflow-hidden">
                  <CardHeader 
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => toggleStep(step.number)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-500 text-white font-bold">
                          {step.number}
                        </div>
                        <div>
                          <CardTitle className="text-lg">{step.title}</CardTitle>
                          <CardDescription>{step.description}</CardDescription>
                        </div>
                      </div>
                      {expandedStep === step.number ? (
                        <ChevronUp className="h-5 w-5 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                  </CardHeader>
                  {expandedStep === step.number && (
                    <CardContent className="border-t pt-4">
                      {step.content}
                    </CardContent>
                  )}
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Multi-Account Info */}
      <section className="py-12 border-t border-border/40 bg-muted/30">
        <div className="container">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-2xl font-bold text-center mb-4">Multiple Account Support</h2>
            <p className="text-center text-muted-foreground mb-8">
              Perfect for prop firm traders managing multiple evaluation and funded accounts
            </p>
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Unlimited Accounts</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Connect as many Tradovate accounts as you need - demo, live, or prop firm.
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Separate Webhooks</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Create different webhooks for each account with unique settings.
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Unified Dashboard</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Monitor all your accounts and trades from a single dashboard.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold mb-4">Ready to Automate?</h2>
            <p className="text-muted-foreground mb-8">
              Start automating your TradingView strategies with NinjaTrader/Tradovate today.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/register">
                <Button size="lg">
                  Create Free Account
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link href="/ninjatrader">
                <Button size="lg" variant="outline" className="border-orange-500/50 text-orange-400 hover:bg-orange-500/10">
                  Learn About NinjaTrader
                  <ExternalLink className="ml-2 h-5 w-5" />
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

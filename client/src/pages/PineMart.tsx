import { Link } from "wouter";
import { 
  ArrowLeft, 
  ExternalLink, 
  TrendingUp, 
  Calculator, 
  Calendar, 
  Copy, 
  Shield, 
  BarChart3, 
  Target,
  Zap,
  Users,
  CheckCircle2,
  LineChart,
  Wallet,
  Clock
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Footer from "@/components/Footer";
import { useSEO } from "@/hooks/useSEO";

export default function PineMart() {
  // SEO meta tags
  useSEO({
    title: "PineMart | TradeHook - Pine Script Strategy Marketplace",
    description: "Browse and purchase professional Pine Script trading strategies. Backtest algorithms, connect to TradeHook, and automate execution on your Tradovate account.",
    keywords: "Pine Script marketplace, trading strategies, algorithm marketplace, strategy store, Pine Script indicators, TradeHook, automated trading, futures strategies",
    canonicalPath: "/pinemart",
    ogType: "website"
  });
  const features = [
    {
      icon: LineChart,
      title: "Pine Script Algorithm Marketplace",
      description: "Browse and purchase professional trading strategies built with TradingView's Pine Script. Access backtested algorithms from verified developers.",
      color: "text-emerald-500",
      bgColor: "bg-emerald-500/10"
    },
    {
      icon: Copy,
      title: "Strategy Backtester",
      description: "Test your Pine Script strategies against historical data. Analyze performance metrics before deploying to live markets.",
      color: "text-blue-500",
      bgColor: "bg-blue-500/10"
    },
    {
      icon: Calculator,
      title: "Futures Position Calculator",
      description: "Calculate optimal position sizes based on your account balance, risk tolerance, and stop loss distance. Supports ES, NQ, CL, GC, and more.",
      color: "text-purple-500",
      bgColor: "bg-purple-500/10"
    },
    {
      icon: Target,
      title: "Consistency Calculator",
      description: "Track your best and worst trading days. Monitor total profit, daily averages, profitable days, and consistency score.",
      color: "text-amber-500",
      bgColor: "bg-amber-500/10"
    },
    {
      icon: Calendar,
      title: "Economic Calendar",
      description: "Stay informed with high-impact economic events. Integrated calendars from TradingView, Forex Factory, and Investing.com.",
      color: "text-cyan-500",
      bgColor: "bg-cyan-500/10"
    },
    {
      icon: Shield,
      title: "Compliance Dashboard",
      description: "Built-in regulatory compliance tools including CFTC Rule 4.41 disclosures, risk acknowledgments, and broker verification badges.",
      color: "text-red-500",
      bgColor: "bg-red-500/10"
    }
  ];

  const benefits = [
    {
      icon: Zap,
      title: "Automated Execution",
      description: "Connect your strategies to TradeHook for seamless webhook-based trade execution on Tradovate."
    },
    {
      icon: BarChart3,
      title: "Performance Analytics",
      description: "Track win rates, profit/loss, drawdowns, and consistency metrics across all your strategies."
    },
    {
      icon: Wallet,
      title: "Risk Management",
      description: "Built-in position sizing, daily loss limits, max drawdown monitoring, and kill switch controls."
    },
    {
      icon: Clock,
      title: "Real-Time Monitoring",
      description: "Monitor all your trade executions in real-time with complete audit trail and execution logs."
    }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      {/* Header */}
      <header className="border-b border-gray-700/50 bg-gray-900/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/">
              <a className="flex items-center gap-2 text-cyan-400 hover:text-cyan-300 transition-colors">
                <ArrowLeft className="w-4 h-4" />
                Back to TradeHook
              </a>
            </Link>
            <a 
              href="https://pinemart.tradehook.org/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium transition-colors"
            >
              Launch PineMart
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto text-center max-w-4xl">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/30 rounded-full text-emerald-400 text-sm mb-6">
            <TrendingUp className="w-4 h-4" />
            Pine Script Algorithm Marketplace
          </div>
          
          <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">
            PineMart
            <span className="block text-emerald-400 mt-2">Trading Strategy Marketplace</span>
          </h1>
          
          <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
            Discover, purchase, and deploy professional trading strategies. 
            Connect directly to TradeHook for automated execution on your Tradovate account.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a 
              href="https://pinemart.tradehook.org/" 
              target="_blank" 
              rel="noopener noreferrer"
            >
              <Button size="lg" className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-6 text-lg">
                <ExternalLink className="w-5 h-5 mr-2" />
                Browse Strategies
              </Button>
            </a>
            <Link href="/login">
              <Button size="lg" variant="outline" className="border-gray-600 text-gray-300 hover:bg-gray-800 px-8 py-6 text-lg">
                Connect Broker First
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-16 px-4 bg-gray-800/30">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">Platform Features</h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              Everything you need to find, test, and deploy trading strategies with confidence.
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <Card key={index} className="bg-gray-800/50 border-gray-700 hover:border-gray-600 transition-colors">
                <CardHeader>
                  <div className={`w-12 h-12 rounded-xl ${feature.bgColor} flex items-center justify-center mb-4`}>
                    <feature.icon className={`w-6 h-6 ${feature.color}`} />
                  </div>
                  <CardTitle className="text-white">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-gray-400 text-sm leading-relaxed">
                    {feature.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 px-4">
        <div className="container mx-auto max-w-4xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">How It Works</h2>
            <p className="text-gray-400">Get started in four simple steps</p>
          </div>
          
          <div className="grid md:grid-cols-4 gap-6">
            {[
              { step: 1, title: "Browse Strategies", desc: "Explore verified Pine Script algorithms on PineMart" },
              { step: 2, title: "Purchase & Download", desc: "Buy strategies and get instant access to the code" },
              { step: 3, title: "Connect TradeHook", desc: "Link your Tradovate account via OAuth" },
              { step: 4, title: "Automate Trading", desc: "Set up webhooks and let TradeHook execute trades" }
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 border-2 border-emerald-500 flex items-center justify-center mx-auto mb-4">
                  <span className="text-emerald-400 font-bold">{item.step}</span>
                </div>
                <h3 className="text-white font-semibold mb-2">{item.title}</h3>
                <p className="text-gray-400 text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-16 px-4 bg-gray-800/30">
        <div className="container mx-auto max-w-6xl">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl font-bold text-white mb-6">
                Why Choose PineMart + TradeHook?
              </h2>
              <p className="text-gray-300 mb-8">
                The complete ecosystem for algorithmic trading. From strategy discovery to automated execution, 
                we provide the tools professional traders need to succeed.
              </p>
              
              <div className="space-y-4">
                {benefits.map((benefit, index) => (
                  <div key={index} className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
                      <benefit.icon className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div>
                      <h3 className="text-white font-semibold mb-1">{benefit.title}</h3>
                      <p className="text-gray-400 text-sm">{benefit.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="bg-gray-800/50 border border-gray-700 rounded-2xl p-8">
              <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                Compliance Built-In
              </h3>
              <ul className="space-y-3">
                {[
                  "CFTC Rule 4.41 compliant disclosures",
                  "Mandatory risk acknowledgment before live trading",
                  "Rate limiting on order submissions",
                  "Position size enforcement",
                  "Daily loss limits and kill switch",
                  "Two-factor authentication support",
                  "Broker verification badges",
                  "Complete audit trail logging"
                ].map((item, index) => (
                  <li key={index} className="flex items-center gap-3 text-gray-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Supported Instruments */}
      <section className="py-16 px-4">
        <div className="container mx-auto max-w-4xl text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Supported Instruments</h2>
          <p className="text-gray-400 mb-8">Trade popular futures contracts with precision position sizing</p>
          
          <div className="flex flex-wrap justify-center gap-4">
            {[
              { symbol: "ES", name: "E-mini S&P 500" },
              { symbol: "NQ", name: "E-mini NASDAQ" },
              { symbol: "YM", name: "E-mini Dow" },
              { symbol: "RTY", name: "E-mini Russell" },
              { symbol: "CL", name: "Crude Oil" },
              { symbol: "GC", name: "Gold" },
              { symbol: "SI", name: "Silver" },
              { symbol: "ZB", name: "30-Year Bond" },
              { symbol: "6E", name: "Euro FX" },
              { symbol: "MES", name: "Micro E-mini S&P" },
              { symbol: "MNQ", name: "Micro E-mini NQ" }
            ].map((instrument) => (
              <div 
                key={instrument.symbol}
                className="px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg"
              >
                <span className="text-emerald-400 font-bold">{instrument.symbol}</span>
                <span className="text-gray-400 text-sm ml-2">{instrument.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-gradient-to-r from-emerald-900/30 to-cyan-900/30">
        <div className="container mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to Automate Your Trading?
          </h2>
          <p className="text-gray-300 mb-8">
            Browse professional strategies on PineMart and connect them to TradeHook for seamless execution.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a 
              href="https://pinemart.tradehook.org/" 
              target="_blank" 
              rel="noopener noreferrer"
            >
              <Button size="lg" className="bg-emerald-600 hover:bg-emerald-700 text-white px-8">
                <ExternalLink className="w-5 h-5 mr-2" />
                Visit PineMart
              </Button>
            </a>
            <Link href="/">
              <Button size="lg" variant="outline" className="border-gray-600 text-gray-300 hover:bg-gray-800 px-8">
                <Clock className="w-5 h-5 mr-2" />
                Learn About TradeHook
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
}

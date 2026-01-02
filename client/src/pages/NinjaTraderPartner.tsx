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
import LanguageSelector from "@/components/LanguageSelector";
import { useTranslation } from "react-i18next";
import { useSEO } from "@/hooks/useSEO";

export default function NinjaTraderPartner() {
  const { t } = useTranslation();

  // SEO meta tags
  useSEO({
    title: "NinjaTrader Partner | TradeHook - Futures Trading Platform Integration",
    description: "Trade futures with NinjaTrader and TradeHook automation. Advanced charting, NinjaScript strategies, and seamless webhook execution on Tradovate accounts.",
    keywords: "NinjaTrader, futures trading, NinjaScript, trading platform, Tradovate, algorithmic trading, TradeHook, automated trading, futures broker, CME, ES, NQ",
    canonicalPath: "/ninjatrader",
    ogType: "website"
  });

  const ninjaTraderFeatures = [
    {
      icon: Monitor,
      title: t('ninjaTrader.realTimeData'),
      description: t('ninjaTrader.realTimeDataDesc')
    },
    {
      icon: BarChart3,
      title: t('ninjaTrader.advancedCharting'),
      description: t('ninjaTrader.advancedChartingDesc')
    },
    {
      icon: Play,
      title: t('ninjaTrader.tradeSimulator'),
      description: t('ninjaTrader.tradeSimulatorDesc')
    },
    {
      icon: Zap,
      title: t('ninjaTrader.strategyDev'),
      description: t('ninjaTrader.strategyDevDesc')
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
              <Button variant="ghost">{t('common.home')}</Button>
            </Link>
            <LanguageSelector />
            <Link href="/login">
              <Button>
                {t('common.signIn')}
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
              <p className="text-lg font-semibold text-orange-400">{t('ninjaTrader.partnerBadge')}</p>
              <p className="text-sm text-muted-foreground">{t('ninjaTrader.partnerSubtitle')}</p>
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
              <h1 className="text-3xl font-bold mb-4">{t('ninjaTrader.recommendedPlatform')}</h1>
              <p className="text-lg text-muted-foreground mb-6">
                {t('ninjaTrader.platformDescription')}
              </p>
              
              <p className="font-semibold mb-4">
                <a 
                  href="https://ninjatrader.com" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-orange-400 hover:text-orange-300 underline"
                >
                  {t('ninjaTrader.downloadNinjaTrader')}
                </a>
                {" "}{t('ninjaTrader.downloadAndReceive')}
              </p>
              
              <ul className="space-y-3 mb-8">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>{t('ninjaTrader.feature1')}</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>{t('ninjaTrader.feature2')}</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>{t('ninjaTrader.feature3')}</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>{t('ninjaTrader.feature4')}</span>
                </li>
              </ul>

              <a 
                href="https://ninjatrader.com/GetStarted" 
                target="_blank" 
                rel="noopener noreferrer"
              >
                <Button size="lg" className="bg-orange-500 hover:bg-orange-600 text-white">
                  {t('ninjaTrader.getStartedFree')}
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
              {t('ninjaTrader.platformStats')} <span className="font-bold text-foreground">{t('ninjaTrader.traderCount')}</span> {t('ninjaTrader.platformStatsEnd')}
            </p>
            <p className="text-muted-foreground">
              {t('ninjaTrader.newTraders')}{" "}
              <a 
                href="https://ninjatrader.com/Simulate" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-orange-400 hover:text-orange-300 underline"
              >
                {t('ninjaTrader.tradingSimulator')}
              </a>
              {" "}{t('ninjaTrader.newTradersEnd')}
            </p>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-16">
        <div className="container">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <h2 className="mb-4 text-3xl font-bold">{t('ninjaTrader.platformFeatures')}</h2>
            <p className="text-muted-foreground">
              {t('ninjaTrader.platformFeaturesSubtitle')}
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
              <h2 className="text-3xl font-bold mb-4">{t('ninjaTrader.integrationTitle')}</h2>
              <p className="text-muted-foreground">
                {t('ninjaTrader.integrationSubtitle')}
              </p>
            </div>
            
            <div className="grid gap-6 md:grid-cols-3">
              <Card className="border-orange-500/20 bg-orange-500/5">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-500 text-white text-sm font-bold">1</span>
                    {t('ninjaTrader.connectAccount')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    {t('ninjaTrader.connectAccountDesc')}
                  </p>
                </CardContent>
              </Card>
              
              <Card className="border-orange-500/20 bg-orange-500/5">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-500 text-white text-sm font-bold">2</span>
                    {t('ninjaTrader.createWebhook')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    {t('ninjaTrader.createWebhookDesc')}
                  </p>
                </CardContent>
              </Card>
              
              <Card className="border-orange-500/20 bg-orange-500/5">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-500 text-white text-sm font-bold">3</span>
                    {t('ninjaTrader.automateTrades')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    {t('ninjaTrader.automateTradesDesc')}
                  </p>
                </CardContent>
              </Card>
            </div>
            
            <div className="text-center mt-12">
              <Link href="/login">
                <Button size="lg">
                  {t('ninjaTrader.startTrading')}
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
            <h2 className="mb-4 text-3xl font-bold">{t('ninjaTrader.readyToStart')}</h2>
            <p className="mb-8 text-muted-foreground">
              {t('ninjaTrader.readyToStartSubtitle')}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a 
                href="https://ninjatrader.com" 
                target="_blank" 
                rel="noopener noreferrer"
              >
                <Button size="lg" className="bg-orange-500 hover:bg-orange-600 text-white w-full sm:w-auto">
                  {t('ninjaTrader.downloadNinjaTrader')}
                  <ExternalLink className="ml-2 h-5 w-5" />
                </Button>
              </a>
              <a 
                href="https://ninjatrader.com/Simulate" 
                target="_blank" 
                rel="noopener noreferrer"
              >
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  {t('ninjaTrader.trySimulator')}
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

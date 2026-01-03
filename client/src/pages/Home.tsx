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
import { useTranslation } from "react-i18next";
import Footer from "@/components/Footer";
import LanguageSelector from "@/components/LanguageSelector";
import { useSEO } from "@/hooks/useSEO";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  const { t } = useTranslation();

  // SEO meta tags
  useSEO({
    title: "TradeHook - Secure TradingView & NinjaTrader Trade Automation",
    description: "Automate your futures trading with TradeHook. Connect TradingView Pine Script alerts or NinjaTrader strategies to Tradovate for secure webhook execution.",
    keywords: "TradeHook, trading automation, TradingView webhook, NinjaTrader, Tradovate, futures trading, Pine Script, algorithmic trading, automated trading, webhook alerts",
    canonicalPath: "/",
    ogType: "website"
  });

  const features = [
    {
      icon: Shield,
      title: t('features.postQuantum'),
      description: t('features.postQuantumDesc')
    },
    {
      icon: Lock,
      title: t('features.twoFactor'),
      description: t('features.twoFactorDesc')
    },
    {
      icon: Key,
      title: t('features.encryptedKeys'),
      description: t('features.encryptedKeysDesc')
    },
    {
      icon: Globe,
      title: t('features.ipWhitelist'),
      description: t('features.ipWhitelistDesc')
    },
    {
      icon: Webhook,
      title: t('features.uniqueWebhooks'),
      description: t('features.uniqueWebhooksDesc')
    },
    {
      icon: Zap,
      title: t('features.instantRouting'),
      description: t('features.instantRoutingDesc')
    }
  ];

  const steps = [
    { step: 1, title: t('steps.step1Title'), description: t('steps.step1Desc') },
    { step: 2, title: t('steps.step2Title'), description: t('steps.step2Desc') },
    { step: 3, title: t('steps.step3Title'), description: t('steps.step3Desc') },
    { step: 4, title: t('steps.step4Title'), description: t('steps.step4Desc') }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="/images/partners/tradehook-logo.png" alt="TradeHook" className="h-8 w-8" />
            <span className="text-xl font-bold">TradeHook</span>
          </div>
          <nav className="flex items-center gap-4">
            <Link href="/ninjatrader">
              <Button variant="ghost" className="text-orange-400 hover:text-orange-300">
                {t('nav.ninjaTrader')}
              </Button>
            </Link>
            <Link href="/pinemart">
              <Button variant="ghost" className="text-emerald-400 hover:text-emerald-300">
                <TrendingUp className="mr-2 h-4 w-4" />
                {t('nav.pineMart')}
              </Button>
            </Link>
            <LanguageSelector />
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            ) : isAuthenticated ? (
              <Link href="/dashboard">
                <Button>
                  {t('common.dashboard')}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <Link href="/login">
                <Button>
                  {t('common.signIn')}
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
            <img src="/images/partners/tradehook-logo.png" alt="TradeHook" className="mr-2 h-4 w-4" />
            {t('home.badge')}
          </div>
          <h1 className="mb-6 text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
            {t('home.title')}{" "}
            <span className="text-primary">{t('home.titleHighlight')}</span>
          </h1>
          <p className="mb-8 text-lg text-muted-foreground md:text-xl">
            {t('home.subtitle')}
          </p>
          <div className="flex flex-col gap-4 sm:flex-row sm:justify-center">
            {isAuthenticated ? (
              <Link href="/dashboard">
                <Button size="lg" className="w-full sm:w-auto">
                  {t('home.goToDashboard')}
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            ) : (
              <Link href="/login">
                <Button size="lg" className="w-full sm:w-auto">
                  {t('home.signInWithTradovate')}
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            )}
            <Link href="/docs">
              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                {t('common.viewDocumentation')}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* TradingView JSON Format */}
      <section className="border-y border-border/40 bg-muted/30 py-16">
        <div className="container">
          <div className="mx-auto max-w-4xl">
            <h2 className="mb-8 text-center text-2xl font-bold">{t('home.supportedFormat')}</h2>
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
                  {t('home.formatDescription')}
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
            <h2 className="mb-4 text-3xl font-bold">{t('home.securityTitle')}</h2>
            <p className="text-muted-foreground">
              {t('home.securitySubtitle')}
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
            <h2 className="mb-4 text-3xl font-bold">{t('home.howItWorks')}</h2>
            <p className="text-muted-foreground">
              {t('home.howItWorksSubtitle')}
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
                    {t('environments.demoTitle')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    {t('environments.demoDesc')}
                  </p>
                </CardContent>
              </Card>
              <Card className="border-blue-500/20 bg-blue-500/5">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-blue-500" />
                    {t('environments.liveTitle')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    {t('environments.liveDesc')}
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
                  {t('pineMart.badge')}
                </div>
                <h2 className="text-3xl font-bold mb-4">{t('pineMart.title')}</h2>
                <p className="text-muted-foreground mb-6">
                  {t('pineMart.description')}
                </p>
                <div className="flex flex-col sm:flex-row gap-4">
                  <Link href="/pinemart">
                    <Button className="bg-emerald-600 hover:bg-emerald-700">
                      {t('pineMart.explore')}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                  <a href="https://pinemart.manus.space/" target="_blank" rel="noopener noreferrer">
                    <Button variant="outline" className="border-emerald-600/50 text-emerald-400 hover:bg-emerald-600/10">
                      {t('pineMart.launchApp')}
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
            <h2 className="mb-4 text-3xl font-bold">{t('home.ctaTitle')}</h2>
            <p className="mb-8 text-muted-foreground">
              {t('home.ctaSubtitle')}
            </p>
            {isAuthenticated ? (
              <Link href="/dashboard">
                <Button size="lg">
                  {t('home.goToDashboard')}
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            ) : (
              <Link href="/login">
                <Button size="lg">
                  {t('home.signInWithTradovate')}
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

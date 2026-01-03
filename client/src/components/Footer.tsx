import { Link } from "wouter";
import { useTranslation } from "react-i18next";

export default function Footer() {
  const { t } = useTranslation();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-border/40 bg-background">
      {/* Partners Section */}
      <div className="border-b border-border/40 bg-muted/20">
        <div className="container py-6">
          <div className="flex flex-col items-center gap-4">
            <p className="text-sm text-muted-foreground font-medium">{t('footer.officialPartner')}</p>
            <div className="flex items-center gap-8 flex-wrap justify-center">
              <a href="https://www.tradingview.com/?aff_id=160052&aff_sub=MTMGBS&source=Tradehook.org" target="_blank" rel="noopener noreferrer">
                <img 
                  src="/images/partners/tradingview-logo.png" 
                  alt="TradingView - Charting Platform" 
                  className="h-8 md:h-10 object-contain cursor-pointer hover:opacity-80 transition-opacity"
                />
              </a>
              <Link href="/ninjatrader">
                <img 
                  src="/images/partners/NinjaTrader_NTE_BO_RGB-600x100.png" 
                  alt="NinjaTrader Ecosystem Partner" 
                  className="h-10 md:h-12 object-contain cursor-pointer hover:opacity-80 transition-opacity"
                />
              </Link>
              <Link href="/pinetest">
                <img 
                  src="/images/partners/pinetest-logo.png" 
                  alt="PineTest - Strategy Backtester" 
                  className="h-10 md:h-12 object-contain cursor-pointer hover:opacity-80 transition-opacity"
                />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer */}
      <div className="container py-8">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          <div className="flex items-center gap-2">
            <img src="/images/partners/tradehook-logo.png" alt="TradeHook" className="h-5 w-5" />
            <span className="text-sm text-muted-foreground">
              TradeHook
            </span>
          </div>
          <div className="flex items-center gap-4 flex-wrap justify-center">
            <a href="https://www.tradingview.com/?aff_id=160052&aff_sub=MTMGBS&source=Tradehook.org" target="_blank" rel="noopener noreferrer" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              TradingView
            </a>
            <Link href="/ninjatrader" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              {t('footer.ninjaTraderPartner')}
            </Link>
            <Link href="/pinetest" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              PineTest
            </Link>
            <Link href="/privacy" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              {t('footer.privacyPolicy')}
            </Link>
            <Link href="/terms" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              {t('footer.termsOfService')}
            </Link>
          </div>
          <p className="text-sm text-muted-foreground">
            {t('footer.securedWith')}
          </p>
        </div>
      </div>

      {/* Risk Disclosures */}
      <div className="border-t border-border/40 bg-muted/30">
        <div className="container py-8">
          <div className="space-y-6 text-xs text-muted-foreground">
            {/* Copyright */}
            <p className="text-center font-medium">
              {t('footer.copyright', { year: currentYear })}
            </p>

            {/* Risk Disclosure - NinjaTrader Compliant */}
            <div>
              <p className="font-semibold mb-1">{t('footer.riskDisclosure')}</p>
              <p>
                {t('footer.riskDisclosureText')}
              </p>
            </div>

            {/* Hypothetical Performance Disclosure */}
            <div>
              <p className="font-semibold mb-1">{t('footer.hypotheticalDisclosure')}</p>
              <p>
                {t('footer.hypotheticalDisclosureText')}
              </p>
            </div>

            {/* Live Trade Room Disclosure */}
            <div>
              <p className="font-semibold mb-1">{t('footer.liveTradeDisclosure')}</p>
              <p>
                {t('footer.liveTradeDisclosureText')}
              </p>
            </div>

            {/* Testimonial Disclosure */}
            <div>
              <p className="font-semibold mb-1">{t('footer.testimonialDisclosure')}</p>
              <p>
                {t('footer.testimonialDisclosureText')}
              </p>
            </div>

            {/* NinjaTrader Disclosure */}
            <div className="pt-4 border-t border-border/40">
              <p className="text-center">
                {t('footer.ninjaTraderDisclaimer')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

import { Shield } from "lucide-react";
import { Link } from "wouter";

export default function Footer() {
  return (
    <footer className="border-t border-border/40 bg-background">
      {/* Partners Section */}
      <div className="border-b border-border/40 bg-muted/20">
        <div className="container py-6">
          <div className="flex flex-col items-center gap-4">
            <p className="text-sm text-muted-foreground font-medium">Official Partner</p>
            <Link href="/ninjatrader">
              <img 
                src="/images/partners/NinjaTrader_NTE_BO_RGB-600x100.png" 
                alt="NinjaTrader Ecosystem Partner" 
                className="h-10 md:h-12 object-contain cursor-pointer hover:opacity-80 transition-opacity"
              />
            </Link>
          </div>
        </div>
      </div>

      {/* Main Footer */}
      <div className="container py-8">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              TradeHook
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/ninjatrader" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              NinjaTrader Partner
            </Link>
            <Link href="/privacy" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Terms of Service
            </Link>
          </div>
          <p className="text-sm text-muted-foreground">
            Secured with post-quantum cryptography
          </p>
        </div>
      </div>

      {/* Risk Disclosures */}
      <div className="border-t border-border/40 bg-muted/30">
        <div className="container py-8">
          <div className="space-y-6 text-xs text-muted-foreground">
            {/* Copyright */}
            <p className="text-center font-medium">
              © {new Date().getFullYear()} TradeHook by MTM Global Solutions LLC. All rights reserved.
            </p>

            {/* Risk Disclosure - NinjaTrader Compliant */}
            <div>
              <p className="font-semibold mb-1">Risk Disclosure:</p>
              <p>
                Futures, foreign currency and options trading contains substantial risk and is not for every investor. An investor could potentially lose all or more than the initial investment. Risk capital is money that can be lost without jeopardizing ones' financial security or lifestyle. Only risk capital should be used for trading and only those with sufficient risk capital should consider trading. Past performance is not necessarily indicative of future results.
              </p>
            </div>

            {/* Hypothetical Performance Disclosure */}
            <div>
              <p className="font-semibold mb-1">Hypothetical Performance Disclosure:</p>
              <p>
                Hypothetical performance results have many inherent limitations, some of which are described below. No representation is being made that any account will or is likely to achieve profits or losses similar to those shown; in fact, there are frequently sharp differences between hypothetical performance results and the actual results subsequently achieved by any particular trading program. One of the limitations of hypothetical performance results is that they are generally prepared with the benefit of hindsight. In addition, hypothetical trading does not involve financial risk, and no hypothetical trading record can completely account for the impact of financial risk of actual trading. For example, the ability to withstand losses or to adhere to a particular trading program in spite of trading losses are material points which can also adversely affect actual trading results. There are numerous other factors related to the markets in general or to the implementation of any specific trading program which cannot be fully accounted for in the preparation of hypothetical performance results and all which can adversely affect trading results.
              </p>
            </div>

            {/* Live Trade Room Disclosure */}
            <div>
              <p className="font-semibold mb-1">Live Trade Room Disclosure:</p>
              <p>
                This presentation is for educational purposes only and the opinions expressed are those of the presenter only. All trades presented should be considered hypothetical and should not be expected to be replicated in a live trading account.
              </p>
            </div>

            {/* Testimonial Disclosure */}
            <div>
              <p className="font-semibold mb-1">Testimonial Disclosure:</p>
              <p>
                Testimonials appearing on this website may not be representative of other clients or customers and is not a guarantee of future performance or success.
              </p>
            </div>

            {/* NinjaTrader Disclosure */}
            <div className="pt-4 border-t border-border/40">
              <p className="text-center">
                NinjaTrader® is a registered trademark of NinjaTrader Group, LLC. No NinjaTrader company has any affiliation with the owner, developer, or provider of the products or services described herein, or any interest, ownership or otherwise, in any such product or service, or endorses, recommends or approves any such product or service.
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

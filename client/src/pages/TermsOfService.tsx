import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertTriangle, Shield, FileText, CheckCircle2, Loader2 } from "lucide-react";
import Footer from "@/components/Footer";

export default function TermsOfService() {
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
  const [hasAccepted, setHasAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Check authentication status on mount
  useEffect(() => {
    fetch('/api/auth/session', { credentials: 'include' })
      .then(res => res.json())
      .then(data => {
        setIsAuthenticated(data.authenticated === true);
        if (!data.authenticated) {
          // Not authenticated, redirect to login
          window.location.href = '/login';
        }
      })
      .catch(() => {
        setIsAuthenticated(false);
        window.location.href = '/login';
      });
  }, []);

  // Handle scroll events - with retry logic for when container isn't ready
  useEffect(() => {
    if (isAuthenticated !== true) return; // Wait for auth check
    
    const setupScrollListener = () => {
      const container = scrollContainerRef.current;
      if (!container) {
        // Container not ready, retry in 100ms
        setTimeout(setupScrollListener, 100);
        return;
      }

      const handleScroll = () => {
        const { scrollTop, scrollHeight, clientHeight } = container;
        // More lenient check - within 100px of bottom
        const isAtBottom = scrollTop + clientHeight >= scrollHeight - 100;
        console.log('[TOS] Scroll check:', { scrollTop, scrollHeight, clientHeight, isAtBottom });
        if (isAtBottom && !hasScrolledToBottom) {
          console.log('[TOS] Reached bottom!');
          setHasScrolledToBottom(true);
        }
      };

      // Check if content fits without scrolling (or is very short)
      const checkInitialState = () => {
        if (container.scrollHeight <= container.clientHeight + 100) {
          console.log('[TOS] Content fits without scrolling');
          setHasScrolledToBottom(true);
        }
      };

      // Run initial check after a small delay to ensure content is rendered
      setTimeout(checkInitialState, 200);

      container.addEventListener('scroll', handleScroll, { passive: true });
      
      // Also check on initial load in case user already scrolled
      handleScroll();
      
      return () => container.removeEventListener('scroll', handleScroll);
    };

    const cleanup = setupScrollListener();
    return () => {
      if (typeof cleanup === 'function') cleanup();
    };
  }, [isAuthenticated, hasScrolledToBottom]);

  // Handle accept click using fetch with credentials
  const handleAcceptClick = async () => {
    if (isLoading) return;
    if (!hasAccepted || !hasScrolledToBottom) return;
    
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/accept-tos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // Important: include cookies
        body: JSON.stringify({}),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        // Success - redirect to accounts
        window.location.href = '/accounts';
      } else {
        setError(data.error || 'Failed to accept Terms of Service');
        setIsLoading(false);
      }
    } catch (err) {
      setError('Network error. Please try again.');
      setIsLoading(false);
    }
  };

  const handleDecline = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (e) {
      // Ignore errors
    }
    window.location.href = '/login';
  };

  const canAccept = hasAccepted && hasScrolledToBottom && !isLoading;

  // Show loading while checking authentication
  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
        <div className="text-white flex items-center gap-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <div className="flex-1 flex items-center justify-center p-4">
      <Card className="w-full max-w-4xl bg-gray-800/50 border-gray-700 backdrop-blur-sm">
        <CardHeader className="text-center border-b border-gray-700 pb-6">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-amber-500/20 rounded-full">
              <FileText className="h-8 w-8 text-amber-400" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold text-white">
            Terms of Service - Automated Trading
          </CardTitle>
          <CardDescription className="text-gray-400 mt-2">
            Please read and scroll through the complete Terms of Service before proceeding.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          <div 
            ref={scrollContainerRef}
            className="h-[400px] overflow-y-auto p-6"
          >
            <div className="space-y-6 text-gray-300 text-sm leading-relaxed pr-4">
              {/* Warning Banner */}
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4 flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5" />
                <p className="text-amber-200">
                  <strong>Important:</strong> Automated trading involves significant risks. Please read the following terms carefully before proceeding.
                </p>
              </div>

              {/* Introduction */}
              <p>
                TradeHook offers the powerful ability to fully automate the execution of trades through webhooks connecting your broker and exchange accounts. It's important to keep in mind that doing so may come with certain risks. While experienced traders are likely to possess the requisite knowledge and expertise to use TradeHook safely, it's important to note that not all users may be able to do so effectively. Regardless of your level of expertise, it's essential to exercise caution when automating trades through TradeHook and be aware of any potential risks that may arise.
              </p>

              {/* Risk Acknowledgment */}
              <div className="bg-gray-700/30 rounded-lg p-4">
                <h3 className="text-white font-semibold mb-2">Risk Acknowledgment</h3>
                <p>
                  By using TradeHook, you hereby acknowledge and confirm that you are aware of the inherent risks involved in using TradeHook and willingly accept these risks.
                </p>
              </div>

              {/* Liability Waiver */}
              <p>
                By using TradeHook, you agree to absolve the company, its parent company, affiliated businesses, and employees from any and all claims, demands, suits, causes of action, liabilities, costs, losses, expenses, and damages that may arise from or be related to your use of TradeHook, including but not limited to any issues arising from errors, malfunctions, or downtime in the TradeHook system or those of its vendors. It is your responsibility to monitor your positions and ensure that your signals are being executed effectively at all times. Your use of TradeHook confirms your acceptance of this waiver and confirms that you have read, comprehended, and agree to the TradeHook Terms of Service and Privacy Policy, which includes additional disclaimers and restrictions.
              </p>

              {/* No Liability */}
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
                <h3 className="text-red-300 font-semibold mb-2">Limitation of Liability</h3>
                <p className="text-red-200/80">
                  You acknowledge and agree that TradeHook shall not be liable for any losses, damages, or liabilities of any kind arising from your use of automated trading — including but not limited to misfires, configuration errors, software bugs, strategy logic issues, broker outages, execution delays, or unexpected market behavior. No situation or circumstance shall create any obligation or liability on the part of TradeHook. If you are not fully comfortable with the risks of automated trading, you must not use this feature.
                </p>
              </div>

              {/* Technology Provider */}
              <p>
                TradeHook acts solely as a technology provider and does not hold customer funds, exercise discretionary authority over trades, or provide investment advice. All trade instructions are passed through to your connected broker via secure API integration and are executed under your authorization.
              </p>

              {/* Prop Firm Compliance */}
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
                <h3 className="text-blue-300 font-semibold mb-2">Prop Firm Compliance Responsibility</h3>
                <p className="text-blue-200/80">
                  If you are trading through a proprietary trading firm ("prop firm"), you are solely responsible for ensuring that your trading activity — including the use of automated strategies — complies with the terms, rules, and conditions of that prop firm. TradeHook does not monitor, track, or maintain records of prop firm rules and will not alert you to changes in those rules. Any breach of a prop firm's terms of service, whether due to automated trading or otherwise, is entirely your responsibility, and TradeHook will bear no liability for account terminations, penalties, or loss of trading privileges resulting from such violations.
                </p>
              </div>

              {/* Execution Disclaimer */}
              <p>
                You acknowledge that TradeHook is not responsible for broker-side execution quality, order fill rates, latency, technical outages, or misrouted instructions caused by third-party platforms. Trade execution is not guaranteed.
              </p>

              {/* Risk Controls */}
              <p>
                You are solely responsible for configuring, testing, and maintaining appropriate risk controls including, but not limited to, position limits, stop losses, and kill-switch protocols. TradeHook does not monitor for strategy errors, market volatility, or exposure limits, and will not intervene on your behalf.
              </p>

              {/* Legal Authorization */}
              <p>
                By connecting your broker, you confirm that you are legally authorized to trade, are not subject to any government sanctions or regulatory restrictions, and are operating in compliance with all applicable laws and broker rules.
              </p>

              {/* Third-Party APIs */}
              <p>
                You further acknowledge that TradeHook relies on third-party APIs and infrastructure, which may experience interruptions or changes that impact service functionality.
              </p>

              {/* Security */}
              <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 flex items-start gap-3">
                <Shield className="h-5 w-5 text-green-400 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-green-300 font-semibold mb-1">Security</h3>
                  <p className="text-green-200/80">
                    All credentials, including API keys and tokens, are stored securely and encrypted in accordance with our Privacy Policy.
                  </p>
                </div>
              </div>

              {/* As-Is Disclaimer */}
              <p className="font-medium text-gray-200">
                The service is provided "AS IS," without warranties of any kind, express or implied, including but not limited to merchantability, performance, or fitness for a particular purpose.
              </p>

              {/* Testing Requirement */}
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
                <h3 className="text-amber-300 font-semibold mb-2">Testing Requirement</h3>
                <p className="text-amber-200/80">
                  Before using TradeHook with live funds, you are strongly encouraged to test your strategies thoroughly in a demo or simulation environment. TradeHook is not responsible for losses incurred due to untested or improperly configured strategies.
                </p>
              </div>

              {/* Scroll indicator */}
              {!hasScrolledToBottom && (
                <div className="text-center text-gray-500 py-4">
                  ↓ Please scroll to read the complete terms ↓
                </div>
              )}
              
              {/* End marker */}
              <div className="h-1" />
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-4 border-t border-gray-700 pt-6">
          {/* Error message */}
          {error && (
            <div className="w-full bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-red-300 text-sm">
              {error}
            </div>
          )}

          {/* Checkbox */}
          <div className="flex items-start gap-3 w-full">
            <Checkbox
              id="accept-tos"
              checked={hasAccepted}
              onCheckedChange={(checked) => {
                setHasAccepted(checked === true);
              }}
              disabled={!hasScrolledToBottom}
              className="mt-1"
            />
            <label
              htmlFor="accept-tos"
              className={`text-sm ${hasScrolledToBottom ? 'text-gray-300 cursor-pointer' : 'text-gray-500 cursor-not-allowed'}`}
            >
              I have read, understood, and agree to the Terms of Service. I acknowledge the risks of automated trading and accept full responsibility for my trading activity.
            </label>
          </div>

          {/* Buttons */}
          <div className="flex gap-4 w-full">
            <Button
              type="button"
              variant="outline"
              onClick={handleDecline}
              className="flex-1 border-gray-600 text-gray-300 hover:bg-gray-700"
            >
              Decline & Logout
            </Button>
            <Button
              type="button"
              onClick={handleAcceptClick}
              disabled={!canAccept}
              className={`flex-1 ${canAccept ? 'bg-teal-600 hover:bg-teal-700' : 'bg-teal-600/50 cursor-not-allowed'}`}
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Accept & Continue
                </>
              )}
            </Button>
          </div>

          {!hasScrolledToBottom && (
            <p className="text-xs text-gray-500 text-center">
              Please scroll through the entire Terms of Service to enable the acceptance checkbox.
            </p>
          )}
        </CardFooter>
      </Card>
      </div>
      <Footer />
    </div>
  );
}

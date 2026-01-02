import { useState, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Shield, Loader2, ArrowLeft, AlertCircle, Info, ExternalLink } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import Footer from "@/components/Footer";
import { useSEO } from "@/hooks/useSEO";

export default function Login() {
  // SEO meta tags
  useSEO({
    title: "Login | TradeHook - Connect Your Tradovate Account",
    description: "Sign in to TradeHook with your Tradovate credentials. Securely connect your futures trading account for automated webhook execution.",
    keywords: "TradeHook login, Tradovate login, futures trading account, trading automation login, webhook trading",
    canonicalPath: "/login",
    ogType: "website"
  });
  const [, setLocation] = useLocation();
  const searchString = useSearch();
  const { refetch } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [environment, setEnvironment] = useState<"demo" | "live">("demo");

  // Check for OAuth errors in URL
  useEffect(() => {
    const params = new URLSearchParams(searchString);
    const errorParam = params.get("error");
    if (errorParam) {
      // Decode and display OAuth error
      const errorMessages: Record<string, string> = {
        "invalid_state": "Session expired. Please try again.",
        "no_code": "Authorization was cancelled or failed.",
        "no_token": "Failed to get access token from Tradovate.",
        "no_user_id": "Could not retrieve your Tradovate user ID. Please try again or contact support.",
        "oauth_start_failed": "Failed to start authentication. Please try again.",
        "callback_error": "Authentication callback failed. Please try again.",
        "invalid_response": "Invalid response from Tradovate. Please try again.",
        "token_error": "Token exchange failed. Please try again.",
      };
      setError(errorMessages[errorParam] || decodeURIComponent(errorParam));
      // Clear the error from URL
      window.history.replaceState({}, document.title, "/login");
    }
  }, [searchString]);

  // Handle OAuth redirect to Tradovate
  const handleOAuthLogin = () => {
    setIsLoading(true);
    setError(null);
    // Redirect to our OAuth start endpoint which will redirect to Tradovate
    window.location.href = `/api/auth/tradovate/start?environment=${environment}`;
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="flex-1 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex justify-center mb-8">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer">
              <img src="/images/partners/tradehook-logo.png" alt="TradeHook" className="h-10 w-10" />
              <span className="text-2xl font-bold">TradeHook</span>
            </div>
          </Link>
        </div>

        <Card>
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">
              Connect Your Broker
            </CardTitle>
            <CardDescription className="text-center">
              Sign in securely with your Tradovate account
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <div className="p-3 text-sm rounded-md mb-4 flex items-start gap-2 text-red-500 bg-red-50 dark:bg-red-950/50">
                <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-6">
              {/* Environment Toggle */}
              <div className="space-y-2">
                <Label>Select Environment</Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant={environment === "demo" ? "default" : "outline"}
                    className={`flex-1 ${environment === "demo" ? "bg-primary" : ""}`}
                    onClick={() => setEnvironment("demo")}
                  >
                    Demo (Simulation)
                  </Button>
                  <Button
                    type="button"
                    variant={environment === "live" ? "default" : "outline"}
                    className={`flex-1 ${environment === "live" ? "bg-orange-500 hover:bg-orange-600" : ""}`}
                    onClick={() => setEnvironment("live")}
                  >
                    Live (Real Money)
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  {environment === "demo" 
                    ? "Practice trading with simulated funds - includes prop firm evaluation accounts"
                    : "⚠️ Real money trading - use with caution"
                  }
                </p>
              </div>

              {/* OAuth Login Button */}
              <Button 
                onClick={handleOAuthLogin} 
                className="w-full h-12 text-base"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <ExternalLink className="mr-2 h-5 w-5" />
                    Connect with Tradovate
                  </>
                )}
              </Button>

              {/* Security Notice */}
              <div className="p-4 bg-green-50 dark:bg-green-950/30 rounded-lg border border-green-200 dark:border-green-900">
                <div className="flex items-start gap-2">
                  <Shield className="h-4 w-4 text-green-600 dark:text-green-400 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-medium text-green-700 dark:text-green-300 mb-1">
                      Secure OAuth Login
                    </h3>
                    <p className="text-xs text-green-600 dark:text-green-400">
                      You'll be redirected to Tradovate's official login page. 
                      Your password is never shared with us - you log in directly with Tradovate.
                    </p>
                  </div>
                </div>
              </div>

              {/* Supported Accounts */}
              <div className="p-4 bg-muted/50 rounded-lg border">
                <h3 className="text-sm font-medium mb-2">Supported Accounts</h3>
                <ul className="text-xs text-muted-foreground space-y-1">
                  <li>✓ Personal Tradovate accounts</li>
                  <li>✓ NinjaTrader accounts (via Tradovate login)</li>
                  <li>✓ Prop firm accounts (Apex, TopStep, My Funded Futures, etc.)</li>
                </ul>
              </div>

              {/* Help Section */}
              <div className="p-4 bg-muted/50 rounded-lg border">
                <div className="flex items-start gap-2">
                  <Info className="h-4 w-4 text-primary mt-0.5" />
                  <div>
                    <h3 className="text-sm font-medium text-primary mb-2">Don't have a Tradovate account?</h3>
                    <p className="text-xs text-muted-foreground mb-2">
                      Sign up for a free demo account to practice trading with simulated funds.
                    </p>
                    <a 
                      href="https://trader.tradovate.com" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline inline-flex items-center gap-1"
                    >
                      Create Tradovate Account
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col space-y-4">
            <Link href="/">
              <Button variant="ghost" size="sm" className="w-full">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Home
              </Button>
            </Link>
          </CardFooter>
        </Card>
      </div>
      </div>
      <Footer />
    </div>
  );
}
